// The cherubim of the two sanctuaries (round 6 step 15; form approved in api-workers/models-r4/PLAN.md sections 2, 3 and 7).
//
// What the text fixes, and this keeps exactly:
//   - the oracle's pair (1 Kgs 6:23-28; 2 Chr 3:10-13): ten cubits high; each wing five cubits, so ten from tip to tip; the outer tips on the
//     walls and the inner tips touching in the middle of the room; "they stood on their feet, facing the main hall". Since 2026-12-26 they are one
//     carved statue with a level head (loadOracleCherub);
//   - the mercy seat's pair (Ex 25:18-20; 37:7-9): of hammered work, of one piece with the cover, one at each end, facing each other with their
//     faces toward the cover, their wings spread upward and overshadowing it. No height is given.
// What the text does not fix is anatomy. The form ruled for this project: one being in both rooms, upright and human-formed, fully robed, ONE
// face, ONE pair of wings; standing in the temple with a level head, kneeling on the cover with the head bowed to it. No four faces, no animal body, no child,
// no crown, no halo, and nothing that shines: these builders make geometry only. The material is the room's own gold, given by the caller; no
// light, emissive term or glow is made or implied here, and the space above the cover between the two figures is left empty.
//
// The modelled bodies share the original feather wings. The coded bodies remain the load fallback.
import * as THREE from 'three';
import { METAL } from './render/interior-env.ts';
import { loadCherubMesh, loadOracleCherub, shoulderRoot, plateFillet, type CarvedCherub, type ModelledBody } from './cherub-mesh.ts';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** the sculptor's model: y up, facing +x, arms lowered, about 0.98 units high with its feet at y = -0.49 */
export interface FigureSource { position: ArrayLike<number>; normal?: ArrayLike<number>; index: ArrayLike<number> }
/** heights and sections of public/models/man.glb, model units (measured from the file; tests/gallery/cherubim.test.ts re-measures them) */
export const MAN = {
  feet: -0.4907, top: 0.4900, hem: -0.295, ankle: -0.455, belt: 0.07, shoulder: 0.30, neck: [0.345, 0.385] as const, neckPivot: [0.008, 0.365] as const,
  /** beyond this |z| a vertex belongs to an arm or a hand */
  arm: 0.10,
  /** where a wing springs from: the shoulder blade (x back, y, |z|) */
  wingRoot: [-0.082, 0.30, 0.045] as const,
} as const;
type CherubSource = ModelledBody | FigureSource;
export const CHERUB_MODEL_URL = '/models/man.glb';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const lerp = THREE.MathUtils.lerp;

// ── feathers and wings ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The feather's section: SIX vertices per station (two vane edges, two shoulders, a rounded crest, an underside), EIGHT stations and a tip point.
 *  Round 6 B5 K7: the section had four (a peak and two edge points), so the crest was a sharp ridge whose edge vertices carried normals 80 degrees
 *  off the face they bounded; interpolated across one up-facing triangle they swept the reflection through the bright ceiling band: one pixel at 217. */
export const FEATHER_SECTION = { ring: 6, stations: 8, covertStations: 4 } as const;
/** every wing vertex carries at least this recess value: it marks the vertex as a wing's (the body's is exactly 0), for the shader's wing-level cap */
export const WING_MARK = 0.02;

class Soup {
  pos: number[] = []; idx: number[] = [];
  recess: number[] = [];
  /** the face direction of the feather each vertex belongs to, to relax its normal toward */
  face: number[] = [];
  push(p: THREE.Vector3, face?: THREE.Vector3) { this.pos.push(p.x, p.y, p.z); this.face.push(face?.x ?? 0, face?.y ?? 0, face?.z ?? 0); return this.pos.length / 3 - 1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setIndex(this.idx);
    g.setAttribute('featherFace', new THREE.Float32BufferAttribute(this.face, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** Vertex normals of a wing: smooth normals, each relaxed 35 % toward its feather's face (attribute featherFace, removed here when `done`). The section is
 *  a low relief, and an edge vertex's full sideways normal is what glanced (K7). Call again after a deformation. */
export function wingNormals(g: THREE.BufferGeometry, done = true) {
  g.computeVertexNormals();
  const n = g.getAttribute('normal') as THREE.BufferAttribute, f = g.getAttribute('featherFace') as THREE.BufferAttribute | undefined, v = new THREE.Vector3(), w = new THREE.Vector3();
  if (f) for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i).multiplyScalar(.65).add(w.fromBufferAttribute(f, i).multiplyScalar(.35));
    if (v.lengthSq() < 1e-12) v.fromBufferAttribute(n, i);
    n.setXYZ(i, ...v.normalize().toArray());
  }
  if (done) g.deleteAttribute('featherFace');
  return g;
}

/** One feather as a low relief: a lens-section blade with a raised, rounded shaft, rounded at the tip, bowed a little along its length.
 *  root: the quill; dir: along the feather; face: the side it shows (unit); len, width: metres. About 100 triangles (about 50 for a covert, the short feathers over the roots).
 *  The recess value (shader: a feather's overlapped base reads deeper): 1 on the upper face over the first 40 % of its length. */
function feather(out: Soup, root: THREE.Vector3, dir: THREE.Vector3, face: THREE.Vector3, len: number, width: number, bow = 0.04, stations: number = FEATHER_SECTION.stations) {
  const side = new THREE.Vector3().crossVectors(face, dir).normalize();
  const R = FEATHER_SECTION.ring, ring: number[][] = [];
  for (let j = 0; j <= stations; j++) {
    const f = j / stations;
    // the vane: narrow at the quill, widest at two fifths, rounded at the tip
    const w = width * 0.5 * Math.pow(Math.sin(Math.PI * (0.09 + 0.91 * f) * 0.985), 0.62) * (1 - 0.12 * f);
    const c = root.clone().addScaledVector(dir, len * f).addScaledVector(face, bow * len * (f * f - f));   // bowed toward its face in the middle
    const h = width * 0.11 * (1 - 0.55 * f);
    if (j === stations) { ring.push([out.push(c, face)]); out.recess.push(.15); break; }
    const base = f < .4 ? 1 : f < .5 ? .5 : 0;                         // the overlapped base of the upper face
    const at = (sw: number, fh: number) => out.push(c.clone().addScaledVector(side, sw * w).addScaledVector(face, fh * h), face);
    ring.push([at(-1, 0), at(-.55, .62), at(0, 1), at(.55, .62), at(1, 0), at(0, -.45)]);
    out.recess.push(Math.max(WING_MARK, f < .4 ? 1 : .32), Math.max(WING_MARK, base), Math.max(WING_MARK, base), Math.max(WING_MARK, base), Math.max(WING_MARK, f < .4 ? 1 : .32), 1);
  }
  for (let j = 0; j < stations; j++) {
    const a = ring[j]!, b = ring[j + 1]!;
    for (let k = 0; k < R; k++) {
      const a0 = a[k]!, a1 = a[(k + 1) % R]!;
      if (b.length === 1) out.idx.push(a0, a1, b[0]!);
      else { const b0 = b[k]!, b1 = b[(k + 1) % R]!; out.idx.push(a0, a1, b1, a0, b1, b0); }
    }
  }
}

/** where a wing's rounded end begins (share of its length) and how deep the fan may still hang there (share of its length) */
export const TIP_FROM = 0.88, TIP_DEPTH = 0.34;

export interface WingSpec {
  /** where the wing springs from */
  root: THREE.Vector3;
  /** unit vectors: along the span to the tip; the way the secondaries hang; the way the arm arches */
  span: THREE.Vector3; drop: THREE.Vector3; rise: THREE.Vector3;
  /** root to tip along `span`, metres: the outermost primary ends exactly there */
  length: number;
  /** how far the arm arches along `rise`, as a share of `length`; `hold` keeps the height past the wrist (a raised canopy) instead of coming back down */
  arch: number; hold?: boolean;
  /** flight-feather length as a multiple of length / 5 (1 = a bird's proportion; the canopy over the cover uses longer vanes) */
  vane?: number;
  /** the angle of the first secondary from `drop` toward `span`, degrees (negative: swept back), and of the last one at the wrist (default 40) */
  lean?: number; sweep?: number;
  /** every vane this much broader (a fan spread wide needs broader vanes to stay closed; default 1) */
  broad?: number;
}

/** A wing in three tracts. Returns one geometry; the tip of the outermost primary is at root + span x length (to float precision), and no
 *  other vertex lies further along the span. */
export function featherWing(spec: WingSpec): THREE.BufferGeometry {
  const { root, span: S, drop: D, rise: A, length: L } = spec, u = L / 5, vane = spec.vane ?? 1, broad = spec.broad ?? 1, lean0 = THREE.MathUtils.degToRad(spec.lean ?? 8);
  const N = new THREE.Vector3().crossVectors(D, S).normalize();   // the face the tracts are layered on
  const wrist = 0.56 * L, hand = 0.10 * L, sweep = THREE.MathUtils.degToRad(spec.sweep ?? 40);
  /** the leading edge: t in [0, 1] is the arm to the wrist, [1, 1 + hand / wrist] the hand. A plain arch rises over the whole edge and returns to
   *  the root's level at the hand's end; a held one climbs to the wrist and stays. */
  const edge = (t: number) => {
    const along = t * wrist;
    const h = spec.hold ? Math.sin(Math.min(t, 1) * Math.PI / 2) : Math.sin(Math.PI * Math.min(along / (wrist + hand), 1));
    return root.clone().addScaledVector(S, along).addScaledVector(A, spec.arch * L * h);
  };
  const tEnd = 1 + hand / wrist;
  /** the direction a flight feather takes at t: from `lean` off the drop at the shoulder, turning to lie along the span at the hand's end */
  const dirAt = (t: number) => {
    const a = t <= 1 ? lerp(lean0, sweep, t) : lerp(sweep, Math.PI / 2, smooth(1, tEnd, t));
    return D.clone().multiplyScalar(Math.cos(a)).addScaledVector(S, Math.sin(a)).normalize();
  };
  const out = new Soup();
  /** no feather may reach past the tip: its length is cut so its end stays `margin` inside along the span */
  const fit = (p: THREE.Vector3, d: THREE.Vector3, len: number, margin: number) => {
    const s0 = p.clone().sub(root).dot(S), ds = d.dot(S);
    len = ds > 1e-6 ? Math.min(len, (L - margin - s0) / ds) : len;
    // Round 6 B5 K8: the wing's end is rounded, not cut square. Over the last 0.12 of its length a feather's end may hang no deeper below the hand's
    // leading edge than a rounded curve that closes on the tip: depth <= TIP_DEPTH x L x (1 - x^2)^1.5, x = 0 at 0.88 L and 1 at the tip.
    const edgeEnd = edge(tEnd), end = (l: number) => p.clone().addScaledVector(d, l);
    const over = (l: number) => { const e = end(l), x = (e.clone().sub(root).dot(S) - TIP_FROM * L) / ((1 - TIP_FROM) * L); return x > 0 && edgeEnd.clone().sub(e).dot(A) > TIP_DEPTH * L * Math.pow(1 - x * x, 1.5); };
    if (over(len)) { let lo = 0, hi = len; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (over(m)) hi = m; else lo = m; } len = lo; }
    return len;
  };
  // secondaries along the arm, primaries on the hand
  const nSec = 16, nPri = 11;
  for (let i = 0; i < nSec; i++) {
    const t = 0.05 + 0.93 * i / (nSec - 1), p = edge(t).addScaledVector(D, 0.05 * u), d = dirAt(t);
    feather(out, p, d, N, fit(p, d, vane * u * lerp(1.9, 2.35, t), 0.03 * u), 0.46 * u * Math.sqrt(vane) * broad);
  }
  for (let i = 0; i < nPri; i++) {
    const f = i / (nPri - 1), t = lerp(1.0, tEnd, f), p = edge(t).addScaledVector(D, 0.04 * u * (1 - f)), d = dirAt(t);
    const last = i === nPri - 1;
    // the outermost primary lies along the span and ends exactly on the tip
    const len = last ? (L - p.clone().sub(root).dot(S)) / d.dot(S) : fit(p, d, vane * u * lerp(2.35, 1.9, f), 0.02 * u);
    feather(out, p, d, N, len, (last ? 0.30 : 0.40) * u * Math.sqrt(vane) * broad, last ? 0 : 0.04);   // the tip feather is the narrowest: a rounded end
  }
  // coverts in three rows over the flight feathers' roots, each row a layer nearer the face
  const rows: [number, number, number, number][] = [[22, 1.05, 0.34, 1], [24, 0.66, 0.30, 2], [26, 0.38, 0.26, 3]];
  for (const [n, len, w, layer] of rows) for (let i = 0; i < n; i++) {
    const t = 0.02 + (tEnd - 0.05) * i / (n - 1), d = dirAt(t), p = edge(t).addScaledVector(D, 0.02 * u).addScaledVector(N, 0.028 * u * layer);
    feather(out, p, d, N, fit(p, d, Math.sqrt(vane) * u * len * lerp(0.9, 1.0, Math.sin(Math.PI * Math.min(t, 1))), 0.05 * u), w * u * Math.sqrt(vane) * broad, 0.06, FEATHER_SECTION.covertStations);
  }
  // the arm itself: a tapered limb along the leading edge, over the coverts' roots
  const limb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => edge(tEnd * i / 11).addScaledVector(N, 0.06 * u))), 36, 0.085 * u, 8, false);
  { // taper toward the hand
    const p = limb.attributes.position as THREE.BufferAttribute, c = V();
    for (let i = 0; i < p.count; i++) {
      c.fromBufferAttribute(p, i);
      const s = Math.min(Math.max(c.clone().sub(root).dot(S) / (wrist + hand), 0), 1), axis = edge(s * tEnd).addScaledVector(N, 0.06 * u);
      c.sub(axis).multiplyScalar(lerp(1, 0.42, s)).add(axis); p.setXYZ(i, c.x, c.y, c.z);
    }
  }
  const feathers = out.geometry(), arm = strip(limb);
  arm.setAttribute('featherFace', new THREE.Float32BufferAttribute(Array.from({ length: arm.attributes.position!.count }, () => [N.x, N.y, N.z]).flat(), 3));
  const g = mergeGeometries([feathers, arm])!;
  const recess = new Float32Array(g.attributes.position!.count).fill(WING_MARK);   // the arm too is the wing's
  recess.set(out.recess);
  g.setAttribute('featherRecess', new THREE.BufferAttribute(recess,1));
  feathers.dispose(); limb.dispose(); arm.dispose();
  return wingNormals(g, false);
}

/** position and normal only, indexed: what every part here is merged as */
function strip(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', g.attributes.position!.clone());
  if (g.index) o.setIndex(g.index.clone());
  else o.setIndex(Array.from({ length: g.attributes.position!.count }, (_, i) => i));
  o.computeVertexNormals();
  return o;
}

// ── the body ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function sourceGeometry(src: FigureSource, keep?: (x: number, y: number, z: number) => boolean): { position: Float32Array; index: number[] } {
  const position = Float32Array.from(src.position as ArrayLike<number>), index: number[] = [];
  for (let i = 0; i < src.index.length; i += 3) {
    const t = [src.index[i]!, src.index[i + 1]!, src.index[i + 2]!];
    if (!keep || t.every((v) => keep(position[v * 3]!, position[v * 3 + 1]!, position[v * 3 + 2]!))) index.push(...t);
  }
  return { position, index };
}
function toGeometry(position: Float32Array, index: number[], m: THREE.Matrix4): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setIndex(index);
  g.applyMatrix4(m);
  const welded = mergeVertices(g, 1e-5); g.dispose();   // the file splits vertices at its texture seams; a statue has none
  return mergeVertices(toCreasedNormals(welded, Math.PI / 3), 1e-6);
}

/** Hands are the only source triangles. The wrist is inside the sleeve and the fingers emerge below the draped cuff. */
function carvedHands(src: FigureSource) {
  const {position,index} = sourceGeometry(src, (_x,y,z)=>Math.abs(z)>.16 && y<=.008 && y>-.11);
  for (let i=0;i<position.length;i+=3) {
    const side=Math.sign(position[i+2]!);
    position[i]=position[i]!*.59;
    position[i+1]=.527+(position[i+1]!-.008)*.43;
    position[i+2]=side*.144+(position[i+2]!-side*.198)*.60;
  }
  return toGeometry(position,index,new THREE.Matrix4());
}

function bowedHead(angle: number) {
  const parts = sculpt.codedHead();
  for (const part of parts) part.translate(0,-.867,0).rotateZ(-angle*Math.PI/180).translate(0,.867,0);
  return parts;
}

function finishAttributes(parts: THREE.BufferGeometry[]) {
  for (const g of parts) {
    if (!g.hasAttribute('featherRecess')) g.setAttribute('featherRecess',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position!.count),1));
    if (!g.hasAttribute('foldValley')) g.setAttribute('foldValley',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position!.count).fill(-1),1));
  }
}

/** Origin at the soles, face toward +x, wall tips along z. */
function codedStandingBody(src: FigureSource, C: number, seed: number) {
  const skin = carvedHands(src), robe = sculpt.standingRobe(seed), head = bowedHead(0);
  const neckline = strip(new THREE.TorusGeometry(.038,.003,6,48)).rotateX(Math.PI/2).translate(0,.85,0);
  const parts = [skin,robe,...head,neckline,sculpt.sleeve(-1),sculpt.sleeve(1),sculpt.footFront(-1),sculpt.footFront(1)];
  head[1]!.computeBoundingBox();
  const s = 10*C/head[1]!.boundingBox!.max.y;
  for (const part of parts) part.scale(s,s,s);
  return { parts, roots: [-1,1].map(side => V(-.065*s,.80*s,side*.045*s)),
    info: { skinCount: skin.attributes.position!.count, robeCount: robe.attributes.position!.count, wristY: .527*s, neckY: .867*s } };
}

function modelledStandingBody(src: ModelledBody, C: number) {
  const body = src.geometry.clone();
  body.computeBoundingBox();
  const scale = 10*C/body.boundingBox!.max.y;
  const roots = [-1,1].map(side => shoulderRoot(body,'standing',side,scale));
  body.scale(scale,scale,scale);
  return { parts: [body], roots, info: { modelled: true } };
}

/** the finished statue, scaled from cubits to metres: nothing is added to it and its head stays level */
export function carvedCherubGeometry(src: CarvedCherub, C: number): THREE.BufferGeometry {
  const g = src.geometry.clone().scale(C, C, C);
  Object.assign(g.userData, { modelled: true, carved: true, bodyCount: src.bodyCount });
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

export function standingCherubGeometry(src: CherubSource, C: number, seed = 1): THREE.BufferGeometry {
  const {parts, roots, info} = 'pose' in src ? modelledStandingBody(src,C) : codedStandingBody(src,C,seed);
  const bodyCount = parts.reduce((sum,part) => sum+part.getAttribute('position').count,0);
  for (const root of roots) {
    const side = Math.sign(root.z);
    const length = 5*C-Math.abs(root.z);
    const wing = featherWing({root,span:V(0,0,side),drop:V(0,-1,0),rise:V(0,1,0),length,arch:0,lean:6});
    const p=wing.attributes.position!;
    for (let i=0;i<p.count;i++) {
      const t = THREE.MathUtils.clamp((side*p.getZ(i)-Math.abs(root.z))/length,0,1);
      p.setXYZ(i,p.getX(i)+.75*C*Math.sin(Math.PI*t),
        p.getY(i)+.40*C*Math.sin(Math.PI*Math.min(t/.8,1)),p.getZ(i));
    }
    wingNormals(wing); parts.push(wing);
  }
  finishAttributes(parts);
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  Object.assign(g.userData, info, { bodyCount, wingRoots: roots });
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

/** convex hull of 2D points (monotone chain), counter-clockwise */
function hull2(points: readonly (readonly [number, number])[]): [number, number][] {
  const P = points.map(q => [q[0], q[1]] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const half = (list: [number, number][]) => { const out: [number, number][] = []; for (const q of list) { while (out.length >= 2 && cross(out[out.length - 2]!, out[out.length - 1]!, q) <= 0) out.pop(); out.push(q); } out.pop(); return out; };
  return [...half(P), ...half(P.slice().reverse())];
}
/** The smallest axis-aligned ellipse (centre x, z, semi-axes x, z) holding every point: hull vertices only, a search over the centre and the axis ratio. */
export function enclosingEllipse(points: readonly (readonly [number, number])[]): { cx: number; cz: number; a: number; b: number; area: number } {
  const H = hull2(points);
  const xs = H.map(q => q[0]), zs = H.map(q => q[1]);
  const lo = [Math.min(...xs), Math.min(...zs)], hi = [Math.max(...xs), Math.max(...zs)];
  const fit = (cx: number, cz: number) => {
    let best = { area: Infinity, a: 0, b: 0 };
    for (let l = -2; l <= 2; l += .01) {
      const k = Math.exp(l); let m = 0;
      for (const q of H) { const dx = q[0] - cx, dz = q[1] - cz; m = Math.max(m, dx * dx + dz * dz / (k * k)); }
      const a = Math.sqrt(m), area = Math.PI * a * a * k;
      if (area < best.area) best = { area, a, b: a * k };
    }
    return best;
  };
  let cx = (lo[0]! + hi[0]!) / 2, cz = (lo[1]! + hi[1]!) / 2, step = .1 * (hi[0]! - lo[0]!), best = fit(cx, cz);
  for (let it = 0; it < 60 && step > 1e-7; it++) {
    let moved = false;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const t = fit(cx + dx * step, cz + dz * step);
      if (t.area < best.area) { best = t; cx += dx * step; cz += dz * step; moved = true; }
    }
    if (!moved) step /= 2;
  }
  return { cx, cz, a: best.a * (1 + 1e-6), b: best.b * (1 + 1e-6), area: best.area };
}
/** The support ellipse in floor coordinates (x, z, semi-axis x, semi-axis z): the smallest axis-aligned one holding every vertex of the
 *  finished hem and foot fronts below 0.05 cubit (Round 6 B5 K2; it was the bounding box x 0.575, which missed 19 of 370 sole vertices). */
export function figureFootprint(geometry: THREE.BufferGeometry, at: THREE.Vector3, cubit: number) {
  const positions = geometry.getAttribute('position'), sole: [number, number][] = [];
  for (let i = 0; i < geometry.userData.bodyCount; i++) if (positions.getY(i) <= .05 * cubit) sole.push([positions.getX(i), positions.getZ(i)]);
  const e = enclosingEllipse(sole);
  return new THREE.Vector4(e.cx + at.x, e.cz + at.z, e.a, e.b);
}

/** how tall the kneeling figure is to the crown of its bowed head, cubits (the text gives none; the pair with their wings stand about a cubit
 *  over the cover, as the figures they replace did) */
export const KNEELING_HEIGHT = 0.60;
/** The cover's cherub: origin on the cover under the knees' middle, facing +x (toward the other), kneeling upright, torso a little forward and the
 *  head bowed to the cover; its two wings raised and brought forward over the cover, reaching `reach` metres ahead of the origin. The robe flows
 *  into the cover with a fillet: no plinth and no seam (of one piece, Ex 25:19). */
function codedKneelingBody(src: FigureSource, C: number) {
  const head=bowedHead(24), torso=sculpt.standingRobe(1,true);
  const upper=[torso,...head];
  for (const part of upper) part.translate(0,-.60,0).rotateZ(-Math.PI/12);
  head[1]!.computeBoundingBox();
  const upperScale=(KNEELING_HEIGHT-.24)/head[1]!.boundingBox!.max.y;
  for (const part of upper) part.scale(upperScale,upperScale,upperScale).translate(0,.24,0);
  const parts=[sculpt.kneelingLap(),...upper];
  for (const side of [-1,1]) {
    const arm=sculpt.sleeve(side), p=arm.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const t=Math.min(1,Math.max(0,(.822-p.getY(i))/.33));
      p.setXYZ(i,.050+.124*t*t+p.getX(i)*.81,.445-.253*t+.010*p.getX(i),
        side*(.096+.016*Math.sin(Math.PI*t))+(p.getZ(i)-side*(.09+.054*t))*.78);
    }
    arm.computeVertexNormals(); parts.push(arm);
  }
  const hands=carvedHands(src), fingers=hands.getAttribute('position');
  for(let i=0;i<fingers.count;i++){
    const x=fingers.getX(i), z=fingers.getZ(i), side=Math.sign(z);
    fingers.setXYZ(i,.169+(.527-fingers.getY(i))*.90,.191+(z-side*.144)*side*.62,side*.096+x*.74);
  }
  hands.computeVertexNormals(); parts.push(hands);
  for (const part of parts) part.scale(C,C,C);
  return { parts, roots: [-1,1].map(side => V(-.018*C,.449*C,side*.079*C)), info: {} };
}

function modelledKneelingBody(src: ModelledBody, C: number) {
  const scale = KNEELING_HEIGHT*C;
  const roots = [-1,1].map(side => shoulderRoot(src.geometry,'kneeling',side,scale));
  const body = src.geometry.clone().scale(scale,scale,scale);
  const fillet = plateFillet(body,C);
  // Group origins remain 1.04 cubits from the middle. Fit the finished
  // outer hem 0.05 inside the 1.25-cubit plate end, including its fillet.
  fillet.computeBoundingBox();
  body.computeBoundingBox();
  const offset = (1.04-1.25+.05)*C-Math.min(body.boundingBox!.min.x,fillet.boundingBox!.min.x);
  for (const g of [body,fillet]) g.translate(offset,0,0);
  for (const root of roots) root.x += offset;
  return { parts: [body,fillet], roots, info: { modelled: true } };
}

/** the kneeling wing's depth over the head at its root and at 0.2 of its length, in cubits (Round 6 B5 K4) */
export const ROOT_DEPTH = [.24,.28] as const;
export function kneelingCherubGeometry(src: CherubSource, C: number, reach: number, halfWidth: number): THREE.BufferGeometry {
  const {parts, roots, info} = 'pose' in src ? modelledKneelingBody(src,C) : codedKneelingBody(src,C);
  const bodyCount=parts.reduce((n,g)=>n+g.getAttribute('position').count,0);
  for (const root of roots) {
    const side = Math.sign(root.z);
    const wing=featherWing({root,span:V(1,0,0),drop:V(0,0,side),rise:V(0,1,0),
      length:reach-root.x,arch:0,lean:6,sweep:28,vane:1.3,broad:1.4});
    const p=wing.getAttribute('position');
    for (let i=0;i<p.count;i++) {
      const t=THREE.MathUtils.clamp((p.getX(i)-root.x)/(reach-root.x),0,1);
      const height=t<.45 ? lerp(root.y/C,.814,Math.sin(t/.45*Math.PI/2)) : .814-.080*smooth(.45,1,t);
      const vane=side*(p.getZ(i)-root.z);
      // Round 6 B5 K4: the near figure's vane hung 0.44 to 0.49 cubit over the crown at the root, so from the long side it hid the far head
      // entirely. Over the first 20 % of the length the whole depth is 0.24 -> 0.28 cubit (ROOT_DEPTH), then it opens into the old envelope by 0.26.
      const open=(halfWidth-.26*C)*(.86+.14*Math.sin(t*Math.PI));
      const near=(ROOT_DEPTH[0]+(ROOT_DEPTH[1]-ROOT_DEPTH[0])*Math.min(1,t/.2))*C-.17*C*t;
      const z=root.z+side*(.17*C*t+Math.min(vane,near+(open-near)*smooth(.2,.26,t)));
      p.setXYZ(i,Math.min(p.getX(i),reach),height*C+(p.getY(i)-root.y)-.07*vane,z);
    }
    wingNormals(wing); parts.push(wing);
  }
  finishAttributes(parts);
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  Object.assign(g.userData, info, { bodyCount });
  g.userData.lapCount = parts[0]!.getAttribute('position').count;
  g.userData.wingRoots = roots;
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

// ── loading and placing ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** the coded bodies' shapes are only for when both carved figures fail to arrive, so they come with the model they are built on, not with the page */
let sculpt: typeof import('./cherub-sculpt.ts');
export const bringSculpt = async () => sculpt ??= await import('./cherub-sculpt.ts');

let source: Promise<FigureSource> | null = null;
/** the sculptor's model, loaded once (it is already in the walks' published set: the ark's eight) */
export function loadFigureSource(url = CHERUB_MODEL_URL): Promise<FigureSource> {
  source ??= Promise.all([new GLTFLoader().loadAsync(url), bringSculpt()]).then(([gltf]) => {
    let geo: THREE.BufferGeometry | null = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (!geo && (o as THREE.Mesh).isMesh) geo = (o as THREE.Mesh).geometry.clone().applyMatrix4((o as THREE.Mesh).matrixWorld); });
    if (!geo) throw Error('cherubim: no mesh in ' + url);
    const g = geo as THREE.BufferGeometry;
    const index = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position!.count }, (_, i) => i);
    const position = Float32Array.from(g.attributes.position!.array as ArrayLike<number>);
    const box = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute);
    // the builders above are written to this one model's measures: anything else is refused, and the caller keeps what it had
    if (Math.abs(box.min.y - MAN.feet) > 0.01 || Math.abs(box.max.y - MAN.top) > 0.01 || position.length / 3 < 5000) throw Error('cherubim: ' + url + ' is not the figure these measures were taken from');
    return { position, index };
  });
  source.catch(() => { source = null; });
  return source;
}

/** Stand the oracle's two cherubim where the placeholders stood. Each new figure is drawn lit (userData.dynamic: no bake holds it). The
 *  placeholders stay in the scene graph as `ghost` (their batch is in the temple's bake layout, and the temple is not re-baked): once the
 *  figures are in, the ghost's material is switched off; if the model cannot be had, the placeholders stay as they were. */
export function standCherubim(parent: THREE.Object3D, spots: readonly THREE.Vector3[], C: number, gold: THREE.Material, ghost: THREE.Material, from: Promise<CherubSource | CarvedCherub> = loadOracleCherub().catch(() => loadCherubMesh('standing')).catch(() => loadFigureSource())): Promise<boolean> {
  return from.then((src) => {
    const shared = 'carved' in src ? carvedCherubGeometry(src,C) : 'pose' in src ? standingCherubGeometry(src,C) : null;
    for (const [i, at] of spots.entries()) {
      const geo = shared ?? standingCherubGeometry(src as FigureSource,C,i+1);
      const mesh = new THREE.Mesh(geo, gold);
      mesh.name = `Cherub of the oracle ${i + 1} (ten cubits; wings five and five, 1 Kgs 6:23-27; standing, facing the house, 2 Chr 3:13)`;
      mesh.position.copy(at); mesh.userData.dynamic = true; mesh.userData.cherub = 'standing';
      mesh.castShadow = false; mesh.receiveShadow = false;
      parent.add(mesh);
    }
    // the batched and the baked copies of the ghost's material share its userData (lightmap.ts surfaceClone): switch every one of them off
    ghost.visible = false;
    let root: THREE.Object3D = parent; while (root.parent) root = root.parent;
    root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.userData.cherubGhost) m.visible = false; });
    return true;
  }).catch((e: unknown) => { console.warn('cherubim: the figure was not loaded, keeping the coded placeholders', e); return false; });
}

/** the cover's own gold on a chest that applyArkGold has dressed: the material of its bead and mouldings ('crown'), which the figures share */
export function coverGold(chest: THREE.Object3D): THREE.Material {
  let m: THREE.Material | null = null;
  chest.traverse((o) => { const mesh = o as THREE.Mesh; if (!m && mesh.isMesh && mesh.userData.arkPart === 'crown' && !Array.isArray(mesh.material)) m = mesh.material; });
  if (!m) throw Error('cherubim: the chest has no crown part');
  const finish = (m as THREE.MeshStandardMaterial).clone();
  finish.roughness = .52;
  finish.envMapIntensity = METAL.cover;
  finish.defines = {...(m as THREE.MeshStandardMaterial).defines, WALK_FEATHERS: '', WALK_FINISH_MIN: '.45', WALK_FINISH_MAX: '.58'};
  return finish;
}

/** Set the cover's two cherubim in place of the ones structures/ark-chest.ts builds (the chest keeps exactly two children tagged
 *  userData.shimmer: the walks find the chest by them). `gold` is the cover's own material: one piece. */
export function seatCherubim(chest: THREE.Object3D, C: number, gold: THREE.Material, from?: Promise<CherubSource>): Promise<boolean> {
  const old = chest.children.filter((c) => typeof c.userData.shimmer === 'number');
  if (old.length !== 2) return Promise.resolve(false);
  return (from ?? loadCherubMesh('kneeling').catch(() => loadFigureSource())).then((src) => {
    const W = 1.5 * C;
    const kneel = 1.04 * C;
    const geo = kneelingCherubGeometry(src, C, kneel - 0.015 * C, W / 2);
    for (const o of old) {
      const sx = Math.sign(o.position.x) || 1;
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(geo, gold);
      mesh.name = 'Cherub of the cover (of one piece with it, Ex 25:18-20)';
      mesh.userData.dynamic = true; mesh.userData.cherub = 'kneeling'; mesh.userData.arkPart = 'crown';
      g.add(mesh);
      g.position.set(sx * kneel, o.position.y - 0.005 * C, 0);         // on the cover itself (the old ones stood a hair above it)
      g.rotation.y = sx > 0 ? Math.PI : 0;                              // facing the other
      g.userData.shimmer = o.userData.shimmer; g.userData.dynamic = true;
      chest.add(g);
      chest.remove(o);
      o.traverse((q) => { const mm = q as THREE.Mesh; if (mm.isMesh) mm.geometry.dispose(); });
    }
    return true;
  }).catch((e: unknown) => { console.warn('cherubim: the figure was not loaded, keeping the coded cover figures', e); return false; });
}
