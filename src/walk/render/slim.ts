// Slim built timber and stone, for the phone tier (stage.useBake calls it once the bake has been matched and applied).
//
// A bevelBox (craft.ts) is 300 triangles: twelve on its flat faces, the rest on an edge radius of a few millimetres. Batched, three
// decks of them are over a million triangles and 128 MB, drawn whole and again in every shadow cascade. The bake hashes that very
// geometry, so it is still built and matched; batchStatic marks which triangles are the flat middle of which face (`face`), and here
// each marked face is written again twice from its flat middle: `near` with its rounded edge in one step (18 triangles), drawn within
// NEAR metres of the eye, and `far`, the plain rectangle out to the same outline (2). Everything not marked is kept as it is, welded.
// Along the building's long axis the faces are sorted, so near and far are index ranges: four draws a material at most, no copying.
// The shadow maps take the short faces' rectangles, positions only, all materials in one mesh (shadows.ts castOnly).
import * as THREE from 'three';
import { boxRadii } from '../craft.ts';
import { slicer } from '../yield.ts';

/** metres from the eye along the building within which edges are rounded. At 7 m a 1 cm radius is a phone pixel and a half. */
export const NEAR = 7;
/** a face longer than this along the axis is always drawn with its rounded edge: it is near and far at once */
const LONG = 6;
/** a batch with fewer short faces than this (twenty boxes) stays one mesh and changes over as one, when the eye comes within NEAR of its bounds */
const FEW = 120;
const SECTIONS = 8;
const KNOWN = new Set(['position', 'normal', 'uv', 'uv1', 'face']);

interface Run { mesh: THREE.Mesh; near: THREE.Mesh; before: THREE.Mesh; after: THREE.Mesh; at: Float32Array; axis: 0 | 2; inverse: THREE.Matrix4; reach: number; from: number; to: number; lo: THREE.Vector3; hi: THREE.Vector3 }
interface Small { mesh: THREE.Mesh; inverse: THREE.Matrix4; reach: number; near: number; all: number; far: number; on?: boolean }
export interface Slim { runs: Run[]; smalls: Small[]; casters: THREE.Mesh[]; faces: number; update: (eye: THREE.Vector3) => void }

/** Frees an attribute's own memory once the graphics card has it. Nothing may read or change it afterwards. */
export function freeOnUpload(g: THREE.BufferGeometry) {
  if (!g.boundingBox) g.computeBoundingBox();
  if (!g.boundingSphere) g.computeBoundingSphere();
  for (const a of [...Object.values(g.attributes), g.index]) (a as THREE.BufferAttribute | null)?.onUpload(function (this: THREE.BufferAttribute) { this.array = new (this.array.constructor as Float32ArrayConstructor)(0); });
}

export async function slimStatics(roots: THREE.Object3D[], castOnly: (o: THREE.Object3D) => void,
  castWith: (m: THREE.Mesh, shape: THREE.BufferGeometry) => void): Promise<Slim> {
  const slice = slicer(12), meshes: THREE.Mesh[] = [];
  for (const root of roots) root.traverse((o) => {
    const m = o as THREE.Mesh, g = m.geometry as THREE.BufferGeometry | undefined;
    if (!m.isMesh || !g?.attributes.face) return;
    if (g.index || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || Object.keys(g.attributes).some((n) => !KNOWN.has(n))) { g.deleteAttribute('face'); return; }
    meshes.push(m);
  });
  // the bake's interior/exterior split and its texel test cut faces up: a face belongs to the mesh that holds both triangles of its flat middle
  let top = 0;
  for (const m of meshes) { const f = m.geometry.attributes.face!.array; for (let i = 0; i < f.length; i += 3) top = Math.max(top, Math.abs(f[i]!)); }
  const owner = new Int32Array(top + 1).fill(-1);
  meshes.forEach((m, k) => { const f = m.geometry.attributes.face!.array; for (let i = 0; i + 3 < f.length; i += 3) if (f[i]! > 0 && f[i + 3] === f[i]) owner[f[i]!] = k; });

  const runs: Run[] = [], smalls: Small[] = [], cast = new Map<THREE.Object3D, Casting>();
  let faces = 0;
  for (const [k, mesh] of meshes.entries()) {
    const g = mesh.geometry, pos = g.attributes.position!.array as Float32Array, nor = g.attributes.normal!.array as Float32Array, uv = g.attributes.uv!.array as Float32Array;
    const uv1 = g.attributes.uv1?.array as Float32Array | undefined, face = g.attributes.face!.array;
    const box = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute), size = box.getSize(new THREE.Vector3());
    const axis = size.x >= size.z ? 0 : 2, scale = mesh.matrixWorld.getMaxScaleOnAxis();
    const own: number[] = [], long: number[] = [], loose: number[] = [];
    for (let i = 0; i < face.length; i += 3) {
      const f = face[i]!, id = Math.abs(f);
      if (f === 0 || owner[id] === -1 || (f > 0 && owner[id] !== k)) { loose.push(i); continue; }
      if (f < 0 || face[i - 3] === f) continue;
      const a = pos[i * 3 + axis]!, b = pos[i * 3 + 12 + axis]!;   // the flat middle is a·b·d, b·c·d; a and c are opposite corners
      (Math.abs(a - b) * scale > LONG ? long : own).push(i);
    }
    await slice();
    const mid = (i: number) => (pos[i * 3 + axis]! + pos[i * 3 + 12 + axis]!) / 2;
    const few = own.length > 0 && own.length < FEW;
    own.sort((a, b) => mid(a) - mid(b));
    faces += own.length + long.length;

    // vertices: 16 near + 4 far for a face (a long one's far four are for the shadow maps), and what the loose triangles weld to
    const cap = own.length * 20 + long.length * 20 + loose.length * 3;
    const P = new Float32Array(cap * 3), N = new Int16Array(cap * 4), U = new Float32Array(cap * 2), V = uv1 ? new Uint16Array(cap * 2) : null;
    let n = 0;
    const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, s: number, t: number) => {
      P[n * 3] = x; P[n * 3 + 1] = y; P[n * 3 + 2] = z;
      N[n * 4] = Math.round(nx * 32767); N[n * 4 + 1] = Math.round(ny * 32767); N[n * 4 + 2] = Math.round(nz * 32767);
      U[n * 2] = u; U[n * 2 + 1] = v;
      if (V) { V[n * 2] = Math.round(Math.min(1, Math.max(0, s)) * 65535); V[n * 2 + 1] = Math.round(Math.min(1, Math.max(0, t)) * 65535); }
      return n++;
    };
    const always: number[] = [], plain: number[] = [], nearIdx = new Uint32Array(own.length * 54), farIdx = new Uint32Array(own.length * 6), quads = mesh.castShadow && own.length && !few ? new Float32Array(own.length * 18) : null;
    let q = 0;
    const A = [0, 0, 0], E = [0, 0, 0], F = [0, 0, 0], M = [0, 0, 0];
    /** the face whose flat middle starts at vertex i, out to its edges; the far rectangle's first vertex comes back */
    const write = (i: number, near: { push: (v: number) => void }, far: boolean) => {
      const r = boxRadii[Math.floor((face[i]! - 1) / 6)]!, d = i + 2, b = i + 1;
      let eu = 0, ev = 0;
      for (let j = 0; j < 3; j++) { A[j] = pos[i * 3 + j]!; E[j] = pos[d * 3 + j]! - A[j]!; F[j] = pos[b * 3 + j]! - A[j]!; M[j] = nor[i * 3 + j]!; eu += E[j]! ** 2; ev += F[j]! ** 2; }
      eu = Math.sqrt(eu); ev = Math.sqrt(ev);
      const at = (s: number, t: number, c: number, x: number, y: number) => {
        // s, t: along the flat middle; x, y: −1, 0, 1 out over the edge; c: how far out (the radius, or the arc's end)
        const l = Math.sqrt(1 + x * x + y * y), o = c ? r * c : r / l, sink = c ? 0 : r - r / l, a = s + (x * o) / eu, e = t + (y * o) / ev;
        const w = c ? 0 : 1 / l, wx = c ? 0 : (x * w) / eu, wy = c ? 0 : (y * w) / ev, wn = c ? 1 : w;
        return put(A[0]! + E[0]! * a + F[0]! * e - M[0]! * sink, A[1]! + E[1]! * a + F[1]! * e - M[1]! * sink, A[2]! + E[2]! * a + F[2]! * e - M[2]! * sink,
          M[0]! * wn + E[0]! * wx + F[0]! * wy, M[1]! * wn + E[1]! * wx + F[1]! * wy, M[2]! * wn + E[2]! * wx + F[2]! * wy,
          uv[i * 2]! + (uv[d * 2]! - uv[i * 2]!) * a + (uv[b * 2]! - uv[i * 2]!) * e, uv[i * 2 + 1]! + (uv[d * 2 + 1]! - uv[i * 2 + 1]!) * a + (uv[b * 2 + 1]! - uv[i * 2 + 1]!) * e,
          uv1 ? uv1[i * 2]! + (uv1[d * 2]! - uv1[i * 2]!) * a + (uv1[b * 2]! - uv1[i * 2]!) * e : 0, uv1 ? uv1[i * 2 + 1]! + (uv1[d * 2 + 1]! - uv1[i * 2 + 1]!) * a + (uv1[b * 2 + 1]! - uv1[i * 2 + 1]!) * e : 0);
      };
      const n0 = n;
      for (const [t, y] of [[0, -1], [0, 0], [1, 0], [1, 1]] as const) for (const [s, x] of [[0, -1], [0, 0], [1, 0], [1, 1]] as const) at(s, t, 0, x, y);
      for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) { const v = n0 + j * 4 + c; near.push(v); near.push(v + 4); near.push(v + 1); near.push(v + 4); near.push(v + 5); near.push(v + 1); }
      const f0 = n;
      if (far) { at(0, 0, 1, -1, -1); at(0, 1, 1, -1, 1); at(1, 1, 1, 1, 1); at(1, 0, 1, 1, -1); }
      if (quads && near !== always) for (const v of [0, 1, 3, 1, 2, 3]) { quads[q++] = P[(f0 + v) * 3]!; quads[q++] = P[(f0 + v) * 3 + 1]!; quads[q++] = P[(f0 + v) * 3 + 2]!; }
      if (!far) n = f0;
      return f0;
    };
    for (const i of long) { const f = write(i, always, mesh.castShadow); if (mesh.castShadow) plain.push(f, f + 1, f + 3, f + 1, f + 2, f + 3); await slice(); }
    const positions = new Float32Array(own.length);
    let w = 0;
    const sink = { push: (v: number) => { nearIdx[w++] = v; } };
    for (let o = 0; o < own.length; o++) {
      const i = own[o]!, f = write(i, sink, true);
      positions[o] = mid(i);
      farIdx.set([f, f + 1, f + 3, f + 1, f + 2, f + 3], o * 6);
      if ((o & 255) === 0) await slice();
    }
    // the rest, welded: the same vertex once
    const slots = new Int32Array(1 << Math.ceil(Math.log2(Math.max(4, loose.length * 6)))).fill(-1), key = new Float32Array(10), bits = new Int32Array(key.buffer);
    const first = n;
    for (const i of loose) {
      for (let j = i; j < i + 3; j++) {
        key[0] = pos[j * 3]!; key[1] = pos[j * 3 + 1]!; key[2] = pos[j * 3 + 2]!; key[3] = nor[j * 3]!; key[4] = nor[j * 3 + 1]!; key[5] = nor[j * 3 + 2]!; key[6] = uv[j * 2]!; key[7] = uv[j * 2 + 1]!; key[8] = uv1?.[j * 2] ?? 0; key[9] = uv1?.[j * 2 + 1] ?? 0;
        let h = 17; for (let b = 0; b < 10; b++) h = Math.imul(h ^ bits[b]!, 0x9e3779b1) ^ (h >>> 13);
        const old = n, v = put(key[0], key[1], key[2], key[3], key[4], key[5], key[6], key[7], key[8], key[9]);
        for (h &= slots.length - 1; ; h = (h + 1) & (slots.length - 1)) {
          const e = slots[h]!;
          if (e < 0) { slots[h] = v; always.push(v); plain.push(v); break; }
          if (e >= first && P[e * 3] === P[v * 3] && P[e * 3 + 1] === P[v * 3 + 1] && P[e * 3 + 2] === P[v * 3 + 2] && N[e * 4] === N[v * 4] && N[e * 4 + 1] === N[v * 4 + 1] && N[e * 4 + 2] === N[v * 4 + 2]
            && U[e * 2] === U[v * 2] && U[e * 2 + 1] === U[v * 2 + 1] && (!V || (V[e * 2] === V[v * 2] && V[e * 2 + 1] === V[v * 2 + 1]))) { always.push(e); plain.push(e); n = old; break; }
        }
      }
      if ((i & 1023) === 0) await slice();
    }
    if (quads) { const c = cast.get(mesh.parent!) ?? { pos: [], at: null }; if (!cast.has(mesh.parent!)) cast.set(mesh.parent!, c); splitCasters(c, quads, positions, axis); }

    // one set of vertices, four index ranges
    const attrs: Record<string, THREE.BufferAttribute> = { position: new THREE.BufferAttribute(P.slice(0, n * 3), 3), normal: new THREE.BufferAttribute(N.slice(0, n * 4), 4, true), uv: new THREE.BufferAttribute(U.slice(0, n * 2), 2) };
    if (V) attrs.uv1 = new THREE.BufferAttribute(V.slice(0, n * 2), 2, true);
    const Index = n > 65535 ? Uint32Array : Uint16Array;
    const near = new THREE.BufferAttribute(new Index(nearIdx), 1), far = new THREE.BufferAttribute(new Index(farIdx), 1);
    const make = (index: THREE.BufferAttribute) => { const s = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(attrs)) s.setAttribute(name, a); s.setIndex(index); s.boundingBox = box.clone(); s.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return s; };
    const twin = (geometry: THREE.BufferGeometry, name: string) => {
      const m = new THREE.Mesh(geometry, mesh.material); m.name = `${mesh.name} · ${name}`;
      m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale); m.receiveShadow = mesh.receiveShadow; m.castShadow = false; m.renderOrder = mesh.renderOrder;
      m.userData = { ...mesh.userData, noCast: true }; mesh.parent!.add(m); m.updateMatrixWorld(true); return m;
    };
    // (a small batch: its near faces, what is always drawn, its far faces, in one list; either end is left off)
    const whole = make(new THREE.BufferAttribute(few ? new Index([...nearIdx, ...always, ...farIdx]) : new Index(always), 1));
    g.dispose(); mesh.geometry = whole; mesh.visible = few || always.length > 0;
    freeOnUpload(whole);
    if (few) {
      const small: Small = { mesh, inverse: mesh.matrixWorld.clone().invert(), reach: NEAR / scale, near: nearIdx.length, all: always.length, far: farIdx.length };
      smalls.push(small);
    }
    // what is always drawn casts without its rounded edges, a small batch's short faces with it
    if (mesh.castShadow && long.length + (few ? 1 : 0)) { const shape = make(new THREE.BufferAttribute(new Index(few ? [...plain, ...farIdx] : plain), 1)); freeOnUpload(shape); castWith(mesh, shape); }
    if (few || !own.length) continue;
    const run: Run = { mesh, near: twin(make(near), 'near'), before: twin(make(far), 'before'), after: twin(make(far), 'after'), at: positions, axis, inverse: mesh.matrixWorld.clone().invert(), reach: NEAR / scale, from: -1, to: -1, lo: box.min.clone(), hi: box.max.clone() };
    for (const m of [run.near, run.before, run.after]) freeOnUpload(m.geometry);
    runs.push(run);
    await slice();
  }

  const casters: THREE.Mesh[] = [], black = new THREE.MeshBasicMaterial({ name: 'Slim caster', side: THREE.DoubleSide }); black.shadowSide = THREE.DoubleSide;
  for (const [parent, { pos }] of cast) for (const part of pos) {
    if (!part.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(part, 3));
    freeOnUpload(g);
    const m = new THREE.Mesh(g, black); m.name = 'Slim caster'; m.castShadow = true; m.userData.dynamic = true; parent.add(m); m.updateMatrixWorld(true);
    castOnly(m); casters.push(m);
  }

  const p = new THREE.Vector3();
  const range = (m: THREE.Mesh, per: number, a: number, b: number, run: Run, x0: number, x1: number) => {
    m.visible = b > a; if (!m.visible) return;
    m.geometry.setDrawRange(a * per, (b - a) * per);
    // its own bounds, so a stretch behind the eye is culled
    const box3 = m.geometry.boundingBox!.set(run.lo, run.hi); box3.min.setComponent(run.axis, x0); box3.max.setComponent(run.axis, x1);
    box3.getBoundingSphere(m.geometry.boundingSphere!);
  };
  const update = (eye: THREE.Vector3) => {
    for (const s of smalls) {
      const on = s.mesh.geometry.boundingBox!.distanceToPoint(p.copy(eye).applyMatrix4(s.inverse)) < s.reach;
      if (on !== s.on) { s.on = on; s.mesh.geometry.setDrawRange(on ? 0 : s.near, s.all + (on ? s.near : s.far)); }
    }
    for (const run of runs) {
      const c = p.copy(eye).applyMatrix4(run.inverse).getComponent(run.axis), n = run.at.length;
      const a = lower(run.at, c - run.reach), b = lower(run.at, c + run.reach);
      if (a === run.from && b === run.to) continue;
      run.from = a; run.to = b;
      const lo = run.lo.getComponent(run.axis), hi = run.hi.getComponent(run.axis), x = (i: number) => (i < n ? run.at[i]! : hi);
      range(run.before, 6, 0, a, run, lo, Math.min(hi, x(a) + LONG)); range(run.near, 54, a, b, run, Math.max(lo, x(a) - LONG), Math.min(hi, x(b) + LONG)); range(run.after, 6, b, n, run, Math.max(lo, x(b) - LONG), hi);
    }
  };
  update(new THREE.Vector3(1e9, 0, 1e9));
  return { runs, smalls, casters, faces, update };
}

/** first index whose value is not below x */
function lower(a: Float32Array, x: number) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m]! < x) lo = m + 1; else hi = m; } return lo; }

interface Casting { pos: Float32Array[]; at: { axis: 0 | 2; lo: number; step: number } | null }
/** the casting rectangles (18 numbers each, in order along the axis) by stretch of the building, so that a cascade draws only the stretches it covers */
function splitCasters(to: Casting, quads: Float32Array, at: Float32Array, axis: 0 | 2) {
  if (!to.at) { const lo = at[0]!, hi = at[at.length - 1]!; to.at = { axis, lo, step: (hi - lo) / SECTIONS || 1 }; to.pos = Array.from({ length: SECTIONS }, () => new Float32Array(0)); }
  const { lo, step } = to.at, ax = to.at.axis, n = quads.length / 18;
  const bin = (k: number) => Math.min(SECTIONS - 1, Math.max(0, Math.floor(((quads[k * 18 + ax]! + quads[k * 18 + 12 + ax]!) / 2 - lo) / step)));
  const count = new Int32Array(SECTIONS);
  for (let k = 0; k < n; k++) count[bin(k)]! += 18;
  const fill = to.pos.map((p) => p.length);
  to.pos = to.pos.map((p, i) => { const a = new Float32Array(p.length + count[i]!); a.set(p); return a; });
  for (let k = 0; k < n; k++) { const b = bin(k); to.pos[b]!.set(quads.subarray(k * 18, k * 18 + 18), fill[b]!); fill[b]! += 18; }
}
