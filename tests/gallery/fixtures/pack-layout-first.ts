// The first chart packer (src/walk/render/lightmap.ts until 2026-12-26), word for word: the bakes were made with it, so the fast one must land on
// the very same layout. walk-pack-layout.test.ts holds the two together.
import * as THREE from 'three';
import type { Layout } from '../../../src/walk/render/lightmap.ts';
const NEUTRAL = 6;           // texels per side of each per-axis neutral block
function fnv(h: number, v: number) { h ^= v; return Math.imul(h, 16777619) >>> 0; }
export function* packLayoutFirst(meshes: THREE.Mesh[], atlas: number, minArea: number, padding: number, precise: boolean): Generator<void, Layout, void> {
  const ATLAS_ = atlas;
  const PAD = padding; // legacy manifests retain three; layout 3 exports ten (bake margin is eight)
  type Chart = { mesh: number; tris: number[]; cls: number; minU: number; minV: number; w: number; h: number; area: number; x?: number; y?: number; neutral?: boolean };
  const charts: Chart[] = [];
  const perMesh: { pos: Float32Array; cls: Uint8Array; u: Float32Array; v: Float32Array; tri: Int32Array }[] = [];
  const out: Layout['meshes'] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();

  for (const [mi, mesh] of meshes.entries()) {
    if (mesh.geometry.index) {
      const g = mesh.geometry.toNonIndexed();
      mesh.geometry.dispose();
      mesh.geometry = g;
    }
    const geo = mesh.geometry;
    const src = geo.attributes.position as THREE.BufferAttribute;
    const count = src.count, triCount = Math.floor(count / 3);
    const pos = new Float32Array(count * 3);
    let hash = 2166136261;
    for (let i = 0; i < count; i++) {
      a.fromBufferAttribute(src, i).applyMatrix4(mesh.matrixWorld);
      pos[i * 3] = a.x; pos[i * 3 + 1] = a.y; pos[i * 3 + 2] = a.z;
      hash = fnv(hash, Math.round(a.x * 1000)); hash = fnv(hash, Math.round(a.y * 1000)); hash = fnv(hash, Math.round(a.z * 1000));
    }
    const cls = new Uint8Array(triCount);
    const normals: THREE.Vector3[] = [];
    const planes: number[] = [];
    for (let t = 0; t < triCount; t++) {
      a.fromArray(pos, t * 9); b.fromArray(pos, t * 9 + 3); c.fromArray(pos, t * 9 + 6);
      n.subVectors(b, a).cross(c.clone().sub(a));
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      normals.push(n.clone().normalize()); planes.push(normals[t]!.dot(a));
      cls[t] = ax >= ay && ax >= az ? (n.x >= 0 ? 0 : 1) : ay >= az ? (n.y >= 0 ? 2 : 3) : (n.z >= 0 ? 4 : 5);
    }
    // union-find over shared edges within one axis class
    const parent = new Int32Array(triCount).map((_, i) => i);
    const find = (x: number): number => { while (parent[x] !== x) { parent[x] = parent[parent[x]!]!; x = parent[x]!; } return x; };
    // Layout 3 keeps genuinely separate surfaces apart (a coplanar test), but a curved surface (a column's 16-40 flats) is ONE
    // chart per axis class: as a chart per facet each was a sub-texel sliver that Cycles never baked (every palace pillar black).
    const chartable = (t: number, o: number) => {
      const d = normals[t]!.dot(normals[o]!);
      return d > 0.99999 ? Math.abs(planes[t]! - planes[o]!) < 0.00002 : d > 0.9;
    };
    const precision = precise ? 100000 : 1000;
    const key = (i: number) => `${Math.round(pos[i * 3]! * precision)},${Math.round(pos[i * 3 + 1]! * precision)},${Math.round(pos[i * 3 + 2]! * precision)}`;
    const edges = new Map<string, number>();
    for (let t = 0; t < triCount; t++) {
      const k = [key(t * 3), key(t * 3 + 1), key(t * 3 + 2)];
      for (let e = 0; e < 3; e++) {
        const k1 = k[e]!, k2 = k[(e + 1) % 3]!;
        const ek = (k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1) + '#' + cls[t];
        const other = edges.get(ek);
        if (other === undefined) edges.set(ek, t);
        else if (!precise || chartable(t, other)) { const ra = find(t), rb = find(other); if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb); }
      }
    }
    const u = new Float32Array(count), v = new Float32Array(count);
    const byRoot = new Map<number, number>();
    const triChart = new Int32Array(triCount);
    for (let t = 0; t < triCount; t++) {
      const r = find(t);
      let ci = byRoot.get(r);
      if (ci === undefined) { ci = charts.length; byRoot.set(r, ci); charts.push({ mesh: mi, tris: [], cls: cls[t]!, minU: Infinity, minV: Infinity, w: 0, h: 0, area: 0 }); }
      charts[ci]!.tris.push(t);
      triChart[t] = ci;
    }
    for (let t = 0; t < triCount; t++) {
      const ch = charts[triChart[t]!]!;
      const k = ch.cls >> 1;
      for (let j = 0; j < 3; j++) {
        const i = t * 3 + j;
        const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!;
        // project onto the plane across the dominant axis
        u[i] = k === 0 ? z : x;
        v[i] = k === 1 ? z : y;
      }
      a.fromArray(pos, t * 9); b.fromArray(pos, t * 9 + 3); c.fromArray(pos, t * 9 + 6);
      ch.area += n.subVectors(b, a).cross(c.clone().sub(a)).length() / 2;
    }
    perMesh.push({ pos, cls, u, v, tri: triChart });
    out.push({ mesh, name: mesh.name || `mesh${mi}`, vertices: count, hash: hash.toString(16), uv1: new Float32Array(count * 2) });
    yield;
  }

  // chart extents
  for (const ch of charts) {
    const pm = perMesh[ch.mesh]!;
    let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
    for (const t of ch.tris) for (let j = 0; j < 3; j++) {
      const i = t * 3 + j;
      u0 = Math.min(u0, pm.u[i]!); u1 = Math.max(u1, pm.u[i]!); v0 = Math.min(v0, pm.v[i]!); v1 = Math.max(v1, pm.v[i]!);
    }
    ch.minU = u0; ch.minV = v0; ch.w = u1 - u0; ch.h = v1 - v0;
    ch.neutral = ch.area < minArea;
  }
  const real = charts.filter((ch) => !ch.neutral);
  const order = real.map((_, i) => i).sort((i, j) => (real[j]!.h - real[i]!.h) || (real[j]!.w - real[i]!.w) || (i - j));
  const totalArea = real.reduce((s, ch) => s + Math.max(ch.w * ch.h, ch.area), 0);
  let density = Math.sqrt((ATLAS_ * ATLAS_ * 0.6) / Math.max(totalArea, 1e-3));
  const firstShelf = NEUTRAL + PAD * 2;
  let packed = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    let x = 0, y = firstShelf, shelf = 0, ok = true;
    for (const i of order) {
      const ch = real[i]!;
      const w = Math.ceil(ch.w * density) + PAD * 2, h = Math.ceil(ch.h * density) + PAD * 2;
      if (w > ATLAS_) { ok = false; break; }
      if (x + w > ATLAS_) { x = 0; y += shelf; shelf = 0; }
      if (y + h > ATLAS_) { ok = false; break; }
      ch.x = x; ch.y = y; x += w; shelf = Math.max(shelf, h);
    }
    if (ok) { packed = true; break; }
    density *= 0.93;
  }
  if (!packed) throw new Error(`lightmap: charts do not fit ${atlas}²; increase the atlas size`);
  const neutral = (precise ? [] : [0, 1, 2, 3, 4, 5]).map((cls) => ({ cls, x: PAD + cls * (NEUTRAL + PAD * 2), y: PAD }));

  for (const ch of charts) {
    const pm = perMesh[ch.mesh]!, uv1 = out[ch.mesh]!.uv1;
    if (precise && ch.neutral) {
      // Sub-texel detail takes the room probe, never a shared sunlit UV island.
      const geo = out[ch.mesh]!.mesh.geometry;
      if (!geo.attributes.lightmapOff) geo.setAttribute('lightmapOff', new THREE.BufferAttribute(new Uint8Array(geo.attributes.position!.count), 1));
      for (const t of ch.tris) for (let j = 0; j < 3; j++) geo.attributes.lightmapOff!.setX(t * 3 + j, 1);
      continue;
    }
    for (const t of ch.tris) for (let j = 0; j < 3; j++) {
      const i = t * 3 + j;
      if (ch.neutral) {
        const nb = neutral[ch.cls]!;
        uv1[i * 2] = (nb.x + NEUTRAL / 2) / ATLAS_; uv1[i * 2 + 1] = (nb.y + NEUTRAL / 2) / ATLAS_;
      } else {
        uv1[i * 2] = (ch.x! + PAD + (pm.u[i]! - ch.minU) * density) / ATLAS_;
        uv1[i * 2 + 1] = (ch.y! + PAD + (pm.v[i]! - ch.minV) * density) / ATLAS_;
      }
    }
  }
  return {
    density, meshes: out, neutral,
    charts: real.map((ch) => ({ cls: ch.cls, x: ch.x!, y: ch.y!, w: Math.ceil(ch.w * density) + PAD * 2, h: Math.ceil(ch.h * density) + PAD * 2 })),
  };
}

