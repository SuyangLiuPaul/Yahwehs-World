// The two TRELLIS bodies are packed Y-up, facing +Z. All geometry returned
// to the sanctuary builders faces +X, with the soles at the local origin.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

type Pose = 'standing' | 'kneeling';
export interface ModelledBody { pose: Pose; geometry: THREE.BufferGeometry }

const cache = new Map<Pose, Promise<ModelledBody>>();

export function loadCherubMesh(pose: Pose): Promise<ModelledBody> {
  const cached = cache.get(pose);
  if (cached) return cached;
  const url = '/models/cherubim/cherub-' + pose + '.glb';
  const pending = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(({scene}) => {
    const mesh = scene.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
    if (!mesh?.geometry.index) throw Error('Missing indexed body in ' + url);
    mesh.updateWorldMatrix(true, false);
    const g = new THREE.BufferGeometry();
    // Read normalized, interleaved integer attributes before applying the
    // quantization transform. Keep the sculpt's original smooth normals.
    for (const name of ['position','normal']) {
      const attr = mesh.geometry.getAttribute(name);
      const data = new THREE.Float32BufferAttribute(new Float32Array(3 * attr.count), 3);
      for (let i = 0; i < attr.count; i++) data.setXYZ(i, attr.getX(i), attr.getY(i), attr.getZ(i));
      g.setAttribute(name, data);
    }
    g.setIndex(mesh.geometry.index.clone());
    g.applyMatrix4(mesh.matrixWorld);
    g.rotateY(Math.PI / 2);
    g.computeBoundingBox();
    const b = g.boundingBox!, size = b.getSize(new THREE.Vector3());
    const depth = pose === 'standing' ? .237 : .668;
    if (!(Math.abs(b.min.y) < .002 && Math.abs(b.max.y - 1) < .002 && Math.abs(size.x - depth) < .005)) {
      throw Error('Unexpected cherub body axes or dimensions in ' + url);
    }
    return { pose, geometry: g };
  });
  cache.set(pose, pending);
  pending.catch(() => cache.delete(pose));
  return pending;
}

/** The hands of the statue came out of the reduction with long thin triangles whose shading broke into flat facets, seen by a visitor who walks up to one.
 *  The shape stays; the normals of the hands alone (cubits: they hang between 3.9 and 5.7 up, more than .8 from the middle) are eased over their neighbours. */
export function easeHands(pos: Float32Array, nrm: Float32Array, idx: readonly number[]) {
  const n = pos.length / 3, hand = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1]!, z = Math.abs(pos[i * 3 + 2]!); if (y > 3.9 && y < 5.7 && z > .8 && z < 1.95 && pos[i * 3]! > -.35) hand[i] = 1; }
  const near = new Map<number, Set<number>>(), join = (a: number, b: number) => { if (hand[a]) (near.get(a) ?? near.set(a, new Set()).get(a)!).add(b); };
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { join(idx[t + k]!, idx[t + (k + 1) % 3]!); join(idx[t + (k + 1) % 3]!, idx[t + k]!); }
  const sum = new THREE.Vector3(), own = new THREE.Vector3(), other = new THREE.Vector3();
  for (let pass = 0; pass < 4; pass++) {
    const next = new Map<number, [number, number, number]>();
    for (const [i, others] of near) {
      sum.copy(own.fromArray(nrm, i * 3));
      for (const o of others) if (other.fromArray(nrm, o * 3).dot(own) > .2) sum.add(other);   // not across the edge between two fingers
      next.set(i, sum.normalize().toArray());
    }
    for (const [i, v] of next) nrm.set(v, i * 3);
  }
}

/** The oracle's carved cherub (public/models/cherubim/cherub-oracle.glb, scripts/cherub-oracle-pack.mjs): one finished statue in cubits, head level, its
 *  two wings part of it, ten cubits high and ten from tip to tip. Returned facing +x in cubits, body first, wings after `bodyCount`. */
export interface CarvedCherub { carved: true; geometry: THREE.BufferGeometry; bodyCount: number }
const RECESS_MAX = (1 - (1 - .85) * (1 - .26)) / .26;   // the packer's scale of _FEATHERRECESS
let carved: Promise<CarvedCherub> | null = null;
export function loadOracleCherub(): Promise<CarvedCherub> {
  if (carved) return carved;
  const url = '/models/cherubim/cherub-oracle.glb';
  carved = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(({ scene }) => {
    const parts: THREE.Mesh[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) parts.push(o as THREE.Mesh); });
    if (parts.length !== 2) throw Error('Unexpected parts in ' + url);
    const total = parts.reduce((n, m) => n + m.geometry.getAttribute('position').count, 0);
    const pos = new Float32Array(3 * total), nrm = new Float32Array(3 * total), rec = new Float32Array(total), fold = new Float32Array(total), idx: number[] = [];
    const v = new THREE.Vector3(), n3 = new THREE.Matrix3(); let at = 0;
    for (const m of parts) {
      const g = m.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), R = g.getAttribute('_featherrecess'), F = g.getAttribute('_foldvalley');
      if (!R || !F || !g.index) throw Error('Missing attributes in ' + url);
      n3.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < P.count; i++) {
        // +z front to +x front
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); pos.set([v.z, v.y, -v.x], 3 * (at + i));
        v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nrm.set([v.z, v.y, -v.x], 3 * (at + i));
        rec[at + i] = R.getX(i) * RECESS_MAX; fold[at + i] = F.getX(i);
      }
      for (let i = 0; i < g.index.count; i++) idx.push(at + g.index.getX(i));
      at += P.count; g.dispose();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geometry.setAttribute('featherRecess', new THREE.BufferAttribute(rec, 1)); geometry.setAttribute('foldValley', new THREE.BufferAttribute(fold, 1));
    easeHands(pos, nrm, idx);
    geometry.setIndex(idx); geometry.computeBoundingBox();
    const b = geometry.boundingBox!;
    // 1 Kgs 6:23-27: ten cubits high; five cubits from the middle to each wing tip
    if (Math.abs(b.min.y) > .01 || Math.abs(b.max.y - 10) > .01 || Math.abs(b.max.z - 5) > .01 || Math.abs(b.min.z + 5) > .01) throw Error('Unexpected measures in ' + url);
    return { carved: true as const, geometry, bodyCount: parts[0]!.geometry.getAttribute('position').count };
  });
  carved.catch(() => { carved = null; });
  return carved;
}

/** Intersect indexed triangles with a horizontal plane in body coordinates. */
function horizontalSection(body: THREE.BufferGeometry, height: number) {
  const p = body.getAttribute('position'), ids = body.index!;
  const sections: [THREE.Vector2, THREE.Vector2][] = [];
  for (let i = 0; i < ids.count; i += 3) {
    const above = p.getY(ids.getX(i)) > height;
    if ((p.getY(ids.getX(i+1)) > height) === above && (p.getY(ids.getX(i+2)) > height) === above) continue;
    const points: THREE.Vector2[] = [];
    for (let k = 0; k < 3; k++) {
      const a = ids.getX(i+k), b = ids.getX(i+(k+1)%3);
      const ya = p.getY(a), yb = p.getY(b);
      if ((ya > height) === (yb > height)) continue;
      const t = (height-ya)/(yb-ya);
      points.push(new THREE.Vector2(THREE.MathUtils.lerp(p.getX(a),p.getX(b),t),
        THREE.MathUtils.lerp(p.getZ(a),p.getZ(b),t)));
    }
    sections.push([points[0]!,points[1]!]);
  }
  return sections;
}

/** Rear surface on the fore-aft line through each measured scapula.
 * Inset the quill slightly so it intersects the skin of the gold casting. */
export function shoulderRoot(body: THREE.BufferGeometry, pose: Pose, side: number, scale: number) {
  const y = pose === 'standing' ? .78 : .74;
  const z = side * (pose === 'standing' ? .075 : .11);
  let back = Infinity;
  for (const [a,b] of horizontalSection(body,y)) {
    // Section vectors store (x,z). Include a segment lying along the line.
    if (z < Math.min(a.y,b.y) || z > Math.max(a.y,b.y)) continue;
    if (a.y === b.y) {
      back = Math.min(back,a.x,b.x);
    } else {
      back = Math.min(back,THREE.MathUtils.lerp(a.x,b.x,(z-a.y)/(b.y-a.y)));
    }
  }
  if (!Number.isFinite(back)) throw Error('Missing shoulder section on ' + pose);
  return new THREE.Vector3(back+.005, y, z).multiplyScalar(scale);
}

/** Trace the outer robe section one fillet radius above the plate. Roll
 * that irregular outline down and out, tangent to the plate at its foot. */
export function plateFillet(body: THREE.BufferGeometry, C: number): THREE.BufferGeometry {
  const radius = .01*C;
  // The slab was cut by removing faces. At a few angles the first
  // continuous robe surface sits just above the roll. Extend its inner lip.
  const sections = [radius,2*radius].map(h => {
    const height = h + .0005*C;
    return {height, segments: horizontalSection(body,height)};
  });
  const positions: number[] = [], indices: number[] = [];
  const samples = 128, rounds = 5;
  for (let i = 0; i < samples; i++) {
    const angle = 2*Math.PI*i/samples, dx = Math.cos(angle), dz = Math.sin(angle);
    let outline = 0;
    let lipHeight = 0;
    for (const {height,segments} of sections) {
      lipHeight = height;
      for (const [a,b] of segments) {
        const ex = b.x-a.x, ez = b.y-a.y, cross = dx*ez-dz*ex;
        if (Math.abs(cross) < 1e-12) continue;
        const t = (a.x*dz-a.y*dx)/cross;
        if (t >= 0 && t <= 1) outline = Math.max(outline,(a.x*ez-a.y*ex)/cross);
      }
      if (outline) break;
    }
    if (!outline) throw Error('Missing kneeling hem section');
    for (let j = 0; j <= rounds+1; j++) {
      const theta = Math.PI/2*Math.max(j-1,0)/rounds;
      const r = outline - (j === 0 ? .002 : .001)*C + radius*(1-Math.cos(theta));
      positions.push(dx*r,j === 0 ? lipHeight : radius*(1-Math.sin(theta)),dz*r);
      if (j === rounds+1) continue;
      const a = i*(rounds+2)+j, b = ((i+1)%samples)*(rounds+2)+j;
      indices.push(a,b,a+1, b,b+1,a+1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
