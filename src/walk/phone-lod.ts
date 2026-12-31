// The phone tier's lighter drawing for the walks: nothing here runs on a tablet or a desktop, and nothing changes what is built,
// baked or collided with. Call it after the bake has been matched (lightmap.ts hashes the static meshes) and before the warm-up draw.
//
//  · addLevels: far figures and beasts, and all their shadows, from fewer triangles of the same model (phone-lod.bin, by
//    scripts/phone-lod-pack.mjs). The level is only another range of one index buffer, chosen as each draw is made.
//  · splitMesh / splitInstances: one big batch becomes pieces near each other, so the camera and each shadow map draw only what
//    they see. The pieces share the batch's buffers.
//  · rooms (lighten): what stands in a closed room is drawn only from where the room can be seen into, and casts no sun shadow.
//  · freeCopies: once a mesh or picture is on the graphics chip, the copy in the page's own memory goes.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { slicer } from './yield.ts';

interface Pack { vertices: number; full: number; hash: number; from: number[]; levels: Uint32Array[] }
let pack: Promise<Pack[]> | null = null;
export async function readPack(buffer: ArrayBuffer): Promise<Pack[]> {
  await MeshoptDecoder.ready;
  const n = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))) as
    { vertices: number; full: number; hash: number; levels: [number, number, number, number, number, number][] }[];
  return head.map((m) => ({ ...m, from: m.levels.map((l) => l[5]), levels: m.levels.map(([count, used, at, a, b]) => {
    const pick = new Uint32Array(used), tri = new Uint32Array(count);
    MeshoptDecoder.decodeIndexSequence(new Uint8Array(pick.buffer), used, 4, new Uint8Array(buffer, 4 + n + at, a));
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(tri.buffer), count, 4, new Uint8Array(buffer, 4 + n + at + a, b));
    return tri.map((i) => pick[i]!);
  }) }));
}
const loadPack = () => (pack ??= fetch('/walks/assets/phone-lod.bin').then(async (r) => (r.ok ? readPack(await r.arrayBuffer()) : [])).catch(() => []));
export function indexHash(a: ArrayLike<number>) { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i]!, 16777619); return h >>> 0; }

/** One index (or vertex list) holding the full model and then its lighter levels: where each lies, and from how many metres it serves. */
interface Levels { at: [start: number, count: number][]; from: number[]; /** for shadow maps alone: near, and past ten metres */ shade?: [start: number, count: number][] }
const levels = new WeakMap<THREE.BufferGeometry, Levels>(), lists = new Map<number, THREE.BufferAttribute>();
/** The full model's triangles followed by its levels, in one index. False when the pack does not know the model. */
export function withLevels(geo: THREE.BufferGeometry, known: Pack[]): boolean {
  if (levels.has(geo)) return true;
  const index = geo.index, n = geo.attributes.position?.count; if (!index || !n || geo.groups.length) return false;
  const maybe = known.filter((k) => k.vertices === n && k.full === index.count); if (!maybe.length) return false;
  const hash = indexHash(index.array), hit = maybe.find((k) => k.hash === hash); if (!hit) return false;
  // every pose of a model is drawn from one list
  const r: Levels = { at: [[0, index.count]], from: hit.from }; let at = index.count;
  for (const l of hit.levels) { r.at.push([at, l.length]); at += l.length; }
  if (!lists.has(hash)) { const all = new (n > 65535 ? Uint32Array : Uint16Array)(at); all.set(index.array); hit.levels.forEach((l, i) => all.set(l, r.at[i + 1]![0])); lists.set(hash, new THREE.BufferAttribute(all, 1)); }
  geo.setIndex(lists.get(hash)!); geo.setDrawRange(...r.at[0]!); levels.set(geo, r);
  return true;
}
/** The same for a model that brings its own lighter lists: `lists[0]` is the full one, list i serves from `from[i - 1]` metres. */
export function ownLevels(geo: THREE.BufferGeometry, lists: ArrayLike<number>[], from: number[], all?: THREE.BufferAttribute): THREE.BufferAttribute {
  const r: Levels = { at: [], from }; let n = 0; for (const l of lists) { r.at.push([n, l.length]); n += l.length; }
  if (!all) { const a = new (geo.attributes.position!.count > 65535 ? Uint32Array : Uint16Array)(n); lists.forEach((l, i) => a.set(l, r.at[i]![0])); all = new THREE.BufferAttribute(a, 1); }
  geo.setIndex(all); geo.setDrawRange(...r.at[0]!); levels.set(geo, r); return all;
}
/** A second geometry over the same points and list takes the same levels. */
export function sameLevels(from: THREE.BufferGeometry, to: THREE.BufferGeometry) { const r = levels.get(from); if (r) { to.setIndex(from.index); levels.set(to, r); } }
/** Several forms of one thing as one geometry with levels: form i serves from `from[i - 1]` metres, form `shade` casts nearby. */
export function joinLevels(built: THREE.BufferGeometry[], from: number[], shade = 1): THREE.BufferGeometry {
  const forms = built.map((g) => (g.index ? g.toNonIndexed() : g)), geo = mergeGeometries(forms)!, r: Levels = { at: [], from }; let at = 0;
  for (const f of forms) { const n = f.attributes.position!.count; r.at.push([at, n]); at += n; f.computeBoundingSphere(); }
  r.shade = [r.at[shade]!, r.at[r.at.length - 1]!];
  geo.setDrawRange(...r.at[0]!); geo.boundingSphere = forms[0]!.boundingSphere!.clone(); levels.set(geo, r);
  return geo;
}
const at = new THREE.Sphere();
/** Metres (world) from the eye to the nearest part of a mesh, as if through the walks' own upright lens: a longer lens brings it nearer. */
function reach(mesh: THREE.Mesh, camera: THREE.Camera, geo: THREE.BufferGeometry) {
  const own = (mesh as THREE.InstancedMesh).boundingSphere;
  if (!own && !geo.boundingSphere) geo.computeBoundingSphere();
  at.copy(own ?? geo.boundingSphere!).applyMatrix4(mesh.matrixWorld);
  const e = camera.matrixWorld.elements, d = Math.hypot(at.center.x - e[12]!, at.center.y - e[13]!, at.center.z - e[14]!) - at.radius;
  return Math.max(0, d) * 1.235 / Math.max(camera.projectionMatrix.elements[5]!, .1);
}
/** Chooses the level as each draw is made. A shadow's texel is far coarser than a pixel: it takes the level of a thing farther off. */
export function useLevels(mesh: THREE.Mesh) {
  const pick = (geo: THREE.BufferGeometry, d: number) => { const r = levels.get(geo); if (r) geo.setDrawRange(...r.at[Math.min(r.from.filter((f) => d > f).length, r.at.length - 1)]!); };
  mesh.onBeforeRender = (_r, _s, camera, geo) => pick(geo as THREE.BufferGeometry, reach(mesh, camera, geo as THREE.BufferGeometry));
  mesh.onBeforeShadow = (_r, _o, camera, _c, geo) => {
    const g = geo as THREE.BufferGeometry, d = reach(mesh, camera, g), shade = levels.get(g)?.shade;
    if (shade) g.setDrawRange(...shade[d > 10 ? 1 : 0]!); else pick(g, Math.max(7.01, d * 2.5));
  };
}
/** Holds a mesh to one level for the picture and one for shadows; null draws nothing there. For a crowd that sorts its own members (rig-crowd.ts). */
export function holdLevel(mesh: THREE.Mesh, picture: number | null, shadow: number | null) {
  const set = (geo: unknown, i: number | null) => { const g = geo as THREE.BufferGeometry, r = levels.get(g); if (i === null) g.setDrawRange(0, 0); else { const [a, n] = r?.at[Math.min(i, r.at.length - 1)] ?? [0, Infinity]; g.setDrawRange(a, n); } };
  mesh.castShadow = shadow !== null;
  mesh.onBeforeRender = (_r, _s, _c, geo) => set(geo, picture); mesh.onBeforeShadow = (_r, _o, _c, _d, geo) => set(geo, shadow);
}
/** A crowd that can sort its members by distance once their models have levels. */
interface Crowd { thin(): void }
/** Gives every model under `root` that the pack knows its levels. Returns how many meshes took them. */
export async function addLevels(root: THREE.Object3D): Promise<number> {
  const known = await loadPack(); let n = 0;
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && withLevels(m.geometry, known)) { useLevels(m); n++; } });
  root.traverse((o) => (o as unknown as Partial<Crowd>).thin?.());
  return n;
}

const v = new THREE.Vector3();
/** Halves a list of points along its longest side until each part holds at most `most` or is smaller than `small`. */
function parts(p: Float32Array, all: Uint32Array, most: number, small: number): Uint32Array[] {
  const out: Uint32Array[] = [], cut = (ids: Uint32Array) => {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], n = ids.length;
    for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) { const x = p[ids[j]! * 3 + k]!; if (x < lo[k]!) lo[k] = x; if (x > hi[k]!) hi[k] = x; }
    const size = hi.map((x, k) => x - lo[k]!), k = size.indexOf(Math.max(...size));
    if (n <= most || size[k]! < small) { out.push(ids); return; }
    // the middle one along that side, without sorting the rest (Hoare's select)
    const h = n >> 1, of = (j: number) => p[ids[j]! * 3 + k]!;
    for (let a = 0, b = n - 1; a < b;) {
      const x = of((a + b) >> 1); let i = a, j = b;
      while (i <= j) { while (of(i) < x) i++; while (of(j) > x) j--; if (i <= j) { const t = ids[i]!; ids[i++] = ids[j]!; ids[j--] = t; } }
      if (h <= j) b = j; else if (h >= i) a = i; else break;
    }
    cut(ids.slice(0, h)); cut(ids.slice(h));
  };
  cut(all); return out;
}
/** One mesh as several, each at most `most` triangles that stand together. Vertices that are the same become one (a batch
 *  carries three per triangle). The mesh itself stays as the first piece, so whoever holds it still holds something drawn. */
export function splitMesh(mesh: THREE.Mesh, most = 6000, small = 1.5, room: (p: THREE.Vector3) => number = () => -1): THREE.Mesh[] {
  const geo = mesh.geometry;
  if (geo.groups.length || Object.keys(geo.morphAttributes).length || Object.values(geo.attributes).some((a) => (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute)) return [mesh];
  if (!geo.index) { const l = weld(geo); geo.setIndex(new THREE.BufferAttribute(geo.attributes.position!.count > 65535 ? new Uint32Array(l) : new Uint16Array(l), 1)); }
  const list = geo.index!.array, tris = list.length / 3;
  const mid = new Float32Array(tris * 3), P = geo.attributes.position as THREE.BufferAttribute, by = new Map<number, number[]>();
  mesh.updateWorldMatrix(true, false);
  for (let t = 0; t < tris; t++) {
    for (let k = 0; k < 3; k++) mid[t * 3 + k] = (P.getComponent(list[t * 3]!, k) + P.getComponent(list[t * 3 + 1]!, k) + P.getComponent(list[t * 3 + 2]!, k)) / 3;
    const r = room(v.fromArray(mid, t * 3).applyMatrix4(mesh.matrixWorld)), l = by.get(r); if (l) l.push(t); else by.set(r, [t]);
  }
  const cells = [...by].flatMap(([r, ids]) => parts(mid, new Uint32Array(ids), most, small / mesh.matrixWorld.getMaxScaleOnAxis()).map((c) => [r, c] as const));
  const thin = tris > 400 && geo.attributes.position!.array instanceof Float32Array && (geo.attributes.normal?.array instanceof Float32Array || geo.attributes.normal?.array instanceof Int16Array), unit = mesh.matrixWorld.getMaxScaleOnAxis(), out: THREE.Mesh[] = [], userData = mesh.userData;
  if (cells.length === 1 && !thin) { mesh.userData = { ...userData, room: cells[0]![0] }; return [mesh]; }
  const runs: Uint32Array[] = [], pieces: { r: number; b: THREE.Box3; lv: Levels }[] = []; let n = 0;
  for (const [r, ids] of cells) {
    const own = new Uint32Array(ids.length * 3), b = new THREE.Box3(), lv: Levels = { at: [], from: [] };
    ids.forEach((t, j) => { for (let k = 0; k < 3; k++) { const i = own[j * 3 + k] = list[t * 3 + k]!; b.expandByPoint(v.fromBufferAttribute(P, i)); } });
    let last: Uint32Array = own; runs.push(own); lv.at.push([n, own.length]); n += own.length;
    if (thin) for (const [from, size] of THIN) { const l = cluster(geo, last, size / unit); if (l.length > last.length * .75) continue; runs.push(last = l); lv.at.push([n, l.length]); lv.from.push(from); n += l.length; }
    if (thin && mesh.castShadow) { last = own; lv.shade = []; for (const size of [.012, .035]) { runs.push(last = cluster(geo, last, size / unit, true)); lv.shade.push([n, last.length]); n += last.length; } }
    pieces.push({ r, b, lv });
  }
  const all = new (P.count > 65535 ? Uint32Array : Uint16Array)(n), index = new THREE.BufferAttribute(all, 1); n = 0;
  for (const l of runs) { all.set(l, n); n += l.length; }
  for (const { r, b, lv } of pieces) {
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(geo.attributes)) g.setAttribute(name, a);
    g.setIndex(index); g.setDrawRange(...lv.at[0]!); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    const m = out.length ? new THREE.Mesh(g, mesh.material) : mesh;
    if (m !== mesh) { likeness(m, mesh); mesh.parent?.add(m); m.updateMatrixWorld(true); } else mesh.geometry = g;
    m.userData = { ...userData, room: r }; if (lv.from.length || lv.shade) { levels.set(g, lv); useLevels(m); } out.push(m);
  }
  return out;
}
const likeness = (m: THREE.Mesh, of: THREE.Mesh) => {
  m.name = of.name; m.position.copy(of.position); m.quaternion.copy(of.quaternion); m.scale.copy(of.scale); m.userData = of.userData;
  m.castShadow = of.castShadow; m.receiveShadow = of.receiveShadow; m.renderOrder = of.renderOrder; m.visible = of.visible; m.layers.mask = of.layers.mask;
};
/** Metres off, and the size in metres a detail must have to be kept from there: about a pixel at the phone's own resolution. */
const THIN: [number, number][] = [[2.5, .006], [7, .016], [13, .03], [26, .06]];
let to = new Int32Array(0), broad = new Uint8Array(0);   // kept between calls, always left clean: a piece touches few of its batch's vertices
/** How far a picture runs over one unit of surface, with room to spare. */
function spread(P: ArrayLike<number>, uv: ArrayLike<number>, tri: ArrayLike<number>) {
  const r: number[] = [];
  for (let t = 0; t + 2 < tri.length; t += 3 * Math.max(1, Math.floor(tri.length / 900))) {
    const a = tri[t]!, b = tri[t + 1]!, d = Math.hypot(P[a * 3]! - P[b * 3]!, P[a * 3 + 1]! - P[b * 3 + 1]!, P[a * 3 + 2]! - P[b * 3 + 2]!); if (d > 0) r.push(Math.hypot(uv[a * 2]! - uv[b * 2]!, uv[a * 2 + 1]! - uv[b * 2 + 1]!) / d);
  }
  return (r.sort((a, b) => a - b)[r.length >> 1] ?? 0) * 3;
}
/** The triangles left when vertices within one `size` cube become one of them. Only vertices that face alike join, and where a hard edge
 *  meets, its sides keep one common point, so no gap opens. `shadow`: only where things are matters. */
export function cluster(geo: THREE.BufferGeometry, tri: ArrayLike<number>, size: number, shadow = false) {
  const P = geo.attributes.position!.array, normal = geo.attributes.normal, N = normal?.array ?? P, w = normal?.itemSize ?? 3, unit = N instanceof Int16Array ? 1 / 32767 : 1, ids: number[] = [], total = geo.attributes.position!.count;
  if (to.length < total) { to = new Int32Array(total).fill(-1); broad = new Uint8Array(total); }
  for (let t = 0; t < tri.length; t++) if (to[tri[t]!]! < 0) { to[tri[t]!] = 0; ids.push(tri[t]!); }
  const bits = Math.ceil(Math.log2(ids.length * 2 + 2)), slots = 1 << bits, keys = [new Float64Array(slots), new Float64Array(slots)], held = [new Int32Array(slots).fill(-1), new Int32Array(slots).fill(-1)];
  const slot = (q: number, key: number) => { let s = Math.imul(key % 2147483647, 0x9E3779B1) >>> (32 - bits); while (held[q]![s]! >= 0 && keys[q]![s] !== key) s = (s + 1) & (slots - 1); keys[q]![s] = key; return s; };
  // exact keys: a piece is under 32768 cubes wide. The cubes stand off zero, where forms have their seams. Past a hand's breadth only the main way a face looks is kept apart.
  const cube = (i: number) => { let h = 0; for (let k = 0; k < 3; k++) h = h * 32768 + (Math.floor(P[i * 3 + k]! / size + .371) & 32767); return h; };
  const face = (i: number) => {
    if (shadow) return 0;
    const x = N[i * w]! * unit, y = N[i * w + 1]! * unit, z = N[i * w + 2]! * unit, X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z);
    return size > .03 ? (X >= Y && X >= Z ? 0 : Y >= Z ? 2 : 4) + +((X >= Y && X >= Z ? x : Y >= Z ? y : z) > 0) : (Math.round(x * 1.2) + 1) * 9 + (Math.round(y * 1.2) + 1) * 3 + Math.round(z * 1.2) + 1;
  };
  const same = (a: number, b: number) => P[a * 3] === P[b * 3] && P[a * 3 + 1] === P[b * 3 + 1] && P[a * 3 + 2] === P[b * 3 + 2];
  // a corner of a broad face keeps that face's own direction, or a flat roof would shade like its rounded edge
  const wide = (8 * size) ** 2;
  if (!shadow) for (let t = 0; t < tri.length; t += 3) for (let j = 0; j < 3; j++) {
    const a = tri[t + j]!, b = tri[t + (j + 1) % 3]!; if ((P[a * 3]! - P[b * 3]!) ** 2 + (P[a * 3 + 1]! - P[b * 3 + 1]!) ** 2 + (P[a * 3 + 2]! - P[b * 3 + 2]!) ** 2 > wide) { broad[tri[t]!] = broad[tri[t + 1]!] = broad[tri[t + 2]!] = 1; break; }
  }
  const turned = (i: number, c: number) => broad[i] === 1 && (N[i * w]! * N[c * w]! + N[i * w + 1]! * N[c * w + 1]! + N[i * w + 2]! * N[c * w + 2]!) * unit * unit < .97;
  const at = new Int32Array(ids.length);
  for (const i of ids) { const s = slot(0, cube(i)); if (held[0]![s]! < 0) held[0]![s] = i; }
  ids.forEach((i, n) => { const h = cube(i), c = held[0]![slot(0, h)]!, s = at[n] = slot(1, h * 27 + face(i)), p = held[1]![s]!; if (p < 0 || (broad[i] ?? 0) > (broad[p] ?? 0) || ((broad[i] ?? 0) === (broad[p] ?? 0) && !same(p, c) && same(i, c))) held[1]![s] = i; });
  // a vertex keeps itself when the one it would join lies elsewhere in a picture (another chart of the baked light, another turn of the weave)
  const maps = (shadow ? [] : ['uv', 'uv1']).flatMap((k) => { const a = geo.attributes[k]?.array; if (!a) return []; const most = spread(P, a, tri) * size; return most > 0 ? [{ a, most }] : []; });
  ids.forEach((i, n) => { const c = held[1]![at[n]!]!; to[i] = turned(i, c) || maps.some(({ a, most }) => Math.abs(a[c * 2]! - a[i * 2]!) > most || Math.abs(a[c * 2 + 1]! - a[i * 2 + 1]!) > most) ? i : c; });
  const out = new Uint32Array(tri.length); let n = 0;
  for (let t = 0; t < tri.length; t += 3) {
    const a = to[tri[t]!]!, b = to[tri[t + 1]!]!, c = to[tri[t + 2]!]!;
    if (same(a, b) || same(b, c) || same(a, c)) continue;
    out[n++] = a; out[n++] = b; out[n++] = c;
  }
  for (const i of ids) { to[i] = -1; broad[i] = 0; }
  return out.slice(0, n);
}
/** Joins vertices whose every attribute is the same, in place; returns the triangle list over what is left. */
export function weld(geo: THREE.BufferGeometry): Uint32Array {
  const n = geo.attributes.position!.count, names = Object.keys(geo.attributes), size = 1 << Math.ceil(Math.log2(n * 1.5 + 2)), table = new Int32Array(size).fill(-1);
  const words = names.map((k) => { const a = (geo.attributes[k] as THREE.BufferAttribute), b = a.array; return { a, bytes: new Uint8Array(b.buffer, b.byteOffset, b.byteLength), w: b.BYTES_PER_ELEMENT * a.itemSize }; });
  const f32 = words.every(({ a }) => a.array instanceof Float32Array) ? words.map(({ a }) => ({ u: new Int32Array(a.array.buffer, a.array.byteOffset, a.array.length), w: a.itemSize })) : words.map(({ bytes, w }) => ({ u: bytes, w }));
  const map = new Uint32Array(n), keep = new Uint32Array(n); let kept = 0;
  for (let i = 0; i < n; i++) {
    let h = 17; for (const { u, w } of f32) for (let k = 0, j = i * w; k < w; k++) h = Math.imul(h ^ u[j + k]!, 0x9E3779B1) ^ (h >>> 15);
    for (let s = (h >>> 0) & (size - 1);; s = (s + 1) & (size - 1)) {
      const c = table[s]!; if (c < 0) { table[s] = kept; keep[kept] = i; map[i] = kept++; break; }
      const o = keep[c]!; let same = true; for (const { u, w } of f32) { for (let k = 0; k < w; k++) if (u[o * w + k] !== u[i * w + k]) { same = false; break; } if (!same) break; }
      if (same) { map[i] = c; break; }
    }
  }
  if (kept < n) for (const [q, { a }] of words.entries()) {
    const w = a.itemSize, src = a.array, to = new (src.constructor as Float32ArrayConstructor)(kept * w);
    for (let i = 0; i < kept; i++) for (let k = 0, j = keep[i]! * w; k < w; k++) to[i * w + k] = src[j + k]!;
    geo.setAttribute(names[q]!, new THREE.BufferAttribute(to, w, a.normalized));
  }
  return map;
}
/** The one model of a field of copies, thinned by distance. `unit`: metres to one of the model's own units, for its largest copy. */
function thinModel(geo: THREE.BufferGeometry, unit: number): THREE.BufferGeometry {
  const m = new THREE.Mesh(geo); m.castShadow = true; m.scale.setScalar(unit); const [one] = splitMesh(m, Infinity); return one!.geometry;
}
/** Sets that stand several times in one batch (ten lampstands): the batch lets them go, and one model is drawn at each place. The places
 *  differ by a move only; a set that is not the same to within a millimetre is kept as a model of its own. */
export function shareSets(mesh: THREE.Mesh, places: THREE.Vector3[], half: THREE.Vector3): THREE.Mesh[] {
  const geo = mesh.geometry, P = geo.attributes.position!.array as Float32Array, tris = P.length / 9; if (geo.index || geo.attributes.uv1 || !(P instanceof Float32Array)) return [];
  const own = new Int32Array(tris).fill(-1), n = places.map(() => 0), c = new THREE.Vector3(); mesh.updateWorldMatrix(true, false);
  for (let t = 0; t < tris; t++) {
    for (let k = 0; k < 3; k++) c.setComponent(k, (P[t * 9 + k]! + P[t * 9 + 3 + k]! + P[t * 9 + 6 + k]!) / 3); c.applyMatrix4(mesh.matrixWorld);
    const i = places.findIndex((p) => Math.abs(c.x - p.x) < half.x && Math.abs(c.y - p.y) < half.y && Math.abs(c.z - p.z) < half.z); if (i >= 0) { own[t] = i; n[i]!++; }
  }
  if (n.reduce((a, b) => a + b, 0) < 2000) return [];
  const take = (i: number, count: number) => {
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(geo.attributes)) {
      const w = a.itemSize * 3, src = a.array, to = new (src.constructor as Float32ArrayConstructor)(count * w); let k = 0;
      for (let t = 0; t < tris; t++) if (own[t] === i) for (let j = 0; j < w; j++) to[k++] = src[t * w + j]!;
      g.setAttribute(name, new THREE.BufferAttribute(to, a.itemSize, a.normalized));
    }
    return g;
  };
  const models: { g: THREE.BufferGeometry; first: THREE.Mesh; at: THREE.Vector3 }[] = [], out: THREE.Mesh[] = [], back = mesh.matrixWorld.clone().invert();
  places.forEach((place, i) => {
    if (!n[i]) return;
    const g = take(i, n[i]!), p = g.attributes.position!.array, d = new THREE.Vector3(), near = .001 / mesh.matrixWorld.getMaxScaleOnAxis();
    const hit = models.find((m) => {
      const q = m.g.attributes.position!.array; if (q.length !== p.length) return false;
      d.copy(place).applyMatrix4(back).sub(c.copy(m.at).applyMatrix4(back));
      for (let k = 0; k < p.length; k++) if (Math.abs(p[k]! - q[k]! - d.getComponent(k % 3)) > near) return false;
      return true;
    });
    const m = new THREE.Mesh(hit?.g ?? g, mesh.material); likeness(m, mesh); m.userData = { ...mesh.userData };
    if (hit) { m.position.add(d); m.userData.same = hit.first; } else models.push({ g, first: m, at: place });
    mesh.parent!.add(m); m.updateMatrixWorld(true); out.push(m);
  });
  const rest = take(-1, tris - n.reduce((a, b) => a + b, 0)); geo.dispose(); mesh.geometry = rest;
  return out;
}
/** A mesh that only casts (positions alone): what stands where no sun comes goes, and the rest keeps no more detail than a shadow holds. */
function castLess(mesh: THREE.Mesh, dark: (p: THREE.Vector3) => boolean) {
  const geo = mesh.geometry; if (geo.index || !(geo.attributes.position?.array instanceof Float32Array)) return;
  const P = geo.attributes.position.array, keep: number[] = []; mesh.updateWorldMatrix(true, false);
  for (let t = 0; t < P.length; t += 9) if (!dark(v.set((P[t]! + P[t + 3]! + P[t + 6]!) / 3, (P[t + 1]! + P[t + 4]! + P[t + 7]!) / 3, (P[t + 2]! + P[t + 5]! + P[t + 8]!) / 3).applyMatrix4(mesh.matrixWorld))) keep.push(t / 3, t / 3 + 1, t / 3 + 2);
  const map = weld(geo), l = cluster(geo, keep.map((i) => map[i]!), .02 / mesh.matrixWorld.getMaxScaleOnAxis(), true);
  geo.setIndex(new THREE.BufferAttribute(geo.attributes.position.count > 65535 ? l : new Uint16Array(l), 1));
}
/** One field of copies as several, each at most `most` triangles of copies that stand together, sharing the one model. */
export function splitInstances(mesh: THREE.InstancedMesh, most = 6000, small = 2.5): THREE.InstancedMesh[] {
  let geo = mesh.geometry; const m4 = new THREE.Matrix4();
  if (!levels.has(geo) && (geo.index?.count ?? geo.attributes.position!.count) > 600) {
    let k = 0; for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m4); k = Math.max(k, m4.getMaxScaleOnAxis()); }
    geo = mesh.geometry = thinModel(geo, k * mesh.matrixWorld.getMaxScaleOnAxis());
  }
  const each = (levels.get(geo)?.at[0]![1] ?? geo.index?.count ?? geo.attributes.position!.count) / 3, p = new Float32Array(mesh.count * 3);
  if (mesh.count * each <= most || mesh.count < 2 || Object.values(geo.attributes).some((a) => (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute)) { useLevels(mesh); return [mesh]; }
  for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m4); p.set(m4.elements.slice(12, 15), i * 3); }
  const cells = parts(p, new Uint32Array(mesh.count).map((_, i) => i), Math.max(1, Math.floor(most / each)), (each > most ? 0 : small) / mesh.matrixWorld.getMaxScaleOnAxis()); if (cells.length < 2) { useLevels(mesh); return [mesh]; }
  const c = new THREE.Color(), out = cells.map((ids) => {
    const m = new THREE.InstancedMesh(geo, mesh.material, ids.length);
    ids.forEach((id, i) => { mesh.getMatrixAt(id, m4); m.setMatrixAt(i, m4); if (mesh.instanceColor) { mesh.getColorAt(id, c); m.setColorAt(i, c); } });
    likeness(m, mesh); m.computeBoundingSphere(); useLevels(m); mesh.parent?.add(m); m.updateMatrixWorld(true); return m;
  });
  mesh.removeFromParent(); mesh.dispose(); return out;
}

export interface Room {
  /** the clear space inside, metres, world: walls, floor and ceiling stand outside it and are always drawn */
  box: THREE.Box3;
  /** can an eye there see into the room? */
  seen: (eye: THREE.Vector3) => boolean;
  /** things of this room too large to pass for its furniture by their size, by name */
  also?: RegExp;
  /** the sun gets in: what stands in it keeps its shadow */
  sun?: boolean;
}
export interface Lighten { rooms?: Room[]; /** things outside the bake that never move all the same (the ground, trees, stones, tents) */ still?: (m: THREE.Mesh) => boolean; most?: number; /** the same set standing in many places of one batch: the places (metres, world) and the half size of its box */ sets?: { at: THREE.Vector3[]; half: THREE.Vector3 } }
/** A small batch of built boxes keeps two edges in one list (render/slim.ts): the rounded ones first (54 numbers a face), then what is
 *  always drawn, then the same faces flat (6 a face), and is drawn without one end. Levels are made from the rounded ones alone, on a
 *  mesh of its own: render/slim.ts goes on switching, and casting with, the one it holds, which is out of the scene. */
export function rounded(mesh: THREE.Mesh): THREE.Mesh {
  const geo = mesh.geometry, { start, count } = geo.drawRange, list = geo.index?.array;
  if (!list || !Number.isFinite(count) || levels.has(geo) || (start ? start % 54 || start + count !== list.length : count >= list.length)) return mesh;
  const g = new THREE.BufferGeometry(), m = new THREE.Mesh(g, mesh.material);
  for (const [name, a] of Object.entries(geo.attributes)) g.setAttribute(name, a);
  g.setIndex(new THREE.BufferAttribute(list.slice(0, start ? list.length - start / 9 : count), 1));
  g.boundingBox = geo.boundingBox?.clone() ?? null; g.boundingSphere = geo.boundingSphere?.clone() ?? null;
  likeness(m, mesh); mesh.parent?.add(m); mesh.removeFromParent(); m.updateMatrixWorld(true);
  return m;
}
/** The whole of it for one walk, once its bake is on. Returns what to run each frame before the draw. */
export async function lighten(scene: THREE.Object3D, camera: THREE.Camera, statics: readonly THREE.Object3D[], o: Lighten = {}): Promise<() => void> {
  await addLevels(scene);
  const rooms = o.rooms ?? [], inside: THREE.Object3D[][] = rooms.map(() => []), slice = slicer(12), fixed = new Set<THREE.Mesh>(), field: THREE.InstancedMesh[] = [], shades: THREE.Mesh[] = [], loose: THREE.Mesh[] = [], same: THREE.Mesh[] = [], done = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  scene.updateMatrixWorld(true);
  const roomOf = (p: THREE.Vector3) => rooms.findIndex((r) => r.box.containsPoint(p));
  const put = (m: THREE.Mesh, r: number) => { if (r < 0 || !m.visible) return; inside[r]!.push(m); if (!rooms[r]!.sun) m.castShadow = false; };
  for (const root of statics) root.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.rest && !m.userData.moving) { if (!m.geometry.attributes.normal) shades.push(m); else if (!/ · (near|before|after)$/.test(m.name)) fixed.add(m); else fixed.delete(m); } });
  for (const m of [...fixed]) { const x = rounded(m); if (x !== m) { fixed.delete(m); fixed.add(x); } }
  // what render/slim.ts made of the built boxes keeps its own ranges; its merged casters, made of everything, are thinned and lose the closed rooms
  for (const m of shades) { castLess(m, (p) => { const r = roomOf(p); return r >= 0 && !rooms[r]!.sun; }); await slice(); }
  scene.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || fixed.has(m) || m.userData.same || shades.includes(m) || / · (near|before|after)$/.test(m.name)) return; if ((m as THREE.InstancedMesh).isInstancedMesh && o.still?.(m)) field.push(m as THREE.InstancedMesh); else loose.push(m); });
  if (o.sets) for (const m of [...fixed]) if (!m.userData.dynamic) for (const x of shareSets(m, o.sets.at, o.sets.half)) if (!x.userData.same) fixed.add(x); else same.push(x);
  for (const m of fixed) {
    // what the walk moves by itself stays one piece; so does a set that is shared
    if (levels.has(m.geometry)) { loose.push(m); continue; }
    if ((m.userData.dynamic && !o.still?.(m)) || same.some((x) => x.userData.same === m)) {
      const was = m.geometry, now = done.get(was); if (now) { m.geometry = now; useLevels(m); } else { splitMesh(m, Infinity); done.set(was, m.geometry); }
      loose.push(m); await slice(); continue;
    }
    for (const piece of splitMesh(m, o.most, undefined, roomOf)) put(piece, piece.userData.room as number ?? -1);
    await slice();
  }
  for (const m of same) { m.geometry = (m.userData.same as THREE.Mesh).geometry; delete m.userData.same; useLevels(m); loose.push(m); }
  for (const m of field) { loose.push(...splitInstances(m, o.most)); await slice(); }
  for (const m of loose) { const b = new THREE.Box3().setFromObject(m); if (!b.isEmpty()) put(m, rooms.findIndex((r) => r.box.containsBox(b) || r.also?.test(m.name))); }
  const eye = new THREE.Vector3(), was: (boolean | null)[] = rooms.map(() => null);
  return () => { eye.setFromMatrixPosition(camera.matrixWorld); rooms.forEach((r, i) => { const on = r.seen(eye); if (on !== was[i]) { was[i] = on; for (const x of inside[i]!) x.visible = on; } }); };
}

/** Lets go of vertex and index arrays as each reaches the graphics chip. Skinned and morphing models, things that move their own
 *  vertices (userData.rest, a dynamic usage) and `keep` stay whole. A lost context reloads the page (render/lost.ts), so nothing is read again. */
export function freeCopies(root: THREE.Object3D, keep: (o: THREE.Object3D) => boolean = () => false): void {
  const spare = new Set<unknown>(), go = new Set<THREE.BufferGeometry>();
  root.traverse((o) => {
    const m = o as THREE.Mesh, g = m.geometry; if (!g?.isBufferGeometry) return;
    if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || m.userData.rest || Object.keys(g.morphAttributes).length || keep(o)) { for (const a of [...Object.values(g.attributes), g.index]) if (a) spare.add(a); } else go.add(g);
  });
  const drop = function (this: THREE.BufferAttribute) { (this as unknown as { array: null }).array = null; };
  for (const g of go) {
    if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
    for (const a of [...Object.values(g.attributes), g.index]) {
      const b = a as THREE.BufferAttribute | null;
      if (b?.isBufferAttribute && !spare.has(b) && b.usage === THREE.StaticDrawUsage && !(b as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) b.onUpload(drop);
    }
  }
}
/** Lets go of decoded pictures that are on the graphics chip already (call after the warm-up): bitmaps are closed, canvases emptied. */
export function freePictures(root: THREE.Object3D, renderer: THREE.WebGLRenderer): number {
  const by = new Map<THREE.Texture['source'], THREE.Texture[]>(); let n = 0;
  const add = (t: unknown) => { const x = t as THREE.Texture | null; if (x?.isTexture && !x.isRenderTargetTexture && x.source) { const l = by.get(x.source) ?? []; if (!l.includes(x)) l.push(x); by.set(x.source, l); } };
  root.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat() as THREE.Material[]) { Object.values(m).forEach(add); for (const u of Object.values((m as THREE.ShaderMaterial).uniforms ?? {})) add(u?.value); } });
  for (const [source, list] of by) {
    const image = source.data as { width: number; height: number; close?: () => void; getContext?: unknown } | null;
    if (!image || list.some((t) => (renderer.properties.get(t) as { __version?: number }).__version !== t.version)) continue;
    if (typeof image.close === 'function') { const { width, height } = image; image.close(); (source as { data: unknown }).data = { width, height }; n++; }
    else if (image.getContext) { const { width, height } = image; (source as { data: unknown }).data = { width, height }; image.width = image.height = 0; n++; }
  }
  return n;
}
