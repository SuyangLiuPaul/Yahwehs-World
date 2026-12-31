// Baked global illumination for the walks' static architecture (owner's addendum #1; walks spec §2.3, §5.3).
//
// Blender Cycles path-traces two things for every static mesh of a walk into one 2048² atlas: the diffuse light from
// the sky and from every bounce, sun bounce included but the sun's direct light excluded (the stage draws that live,
// with its shadows), and ambient occlusion. At runtime the lightmap replaces the IBL diffuse term on those surfaces
// (chunks.ts), so interiors are dark where daylight does not reach and nothing is lit twice.
//
// The lightmap UVs are not shipped. The same deterministic packer below runs in the app and in the export, over the
// same generated geometry, so it lands on the same layout; the manifest records each mesh's vertex count and a hash of
// its positions, and a walk whose geometry no longer matches its bake renders without the lightmap (and says so in the
// console) instead of with a wrong one.
//
// Charts: triangles grouped by dominant axis (±x ±y ±z) and edge-connectivity, projected flat in metres, shelf-packed.
// Charts under 0.25 m² (rings, pegs, cords) do not get atlas space: they share one small block per axis, filled after
// the bake with the mean light of that axis's real charts.
//
// Two ways out of the atlas. userData.noLightmap takes a mesh out of the targets: the layout changes, so it needs a
// re-bake. userData.lightmapOff keeps the mesh in the layout (an existing bake still matches) and draws it without the
// atlas, lit by the room's probe like an unbaked prop, and only from inside that room (chunks.ts, LIGHTMAP_OFF). It is
// for small meshes in a baked set whose few texels hold light bled from a neighbouring chart: the palace's pillar drums,
// a 0.17 m torus tube at 3–5 texels a face, sat next to a sky-lit chart and the cedar hall's ×44 gain turned that white
// (review 11-25). A batched mesh (craft.ts batchStatic) carries the flag per vertex; its flagged triangles are split off
// here. Not automatic: after batching, a chart's size says nothing about which small mesh it came from, and a per-chart
// rule would move charts in every walk.
import { AO_INTENSITY } from './illumination.ts';
import * as THREE from 'three';
import { walkProgress } from '../loading-progress.ts';
import { slicer, yieldToUI } from '../yield.ts';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { QUALITY } from '../quality.ts';
import { WALK_ENV } from './chunks.ts';

export const ATLAS = 2048;   // default; a walk with more surface sets stage.bakeAtlas (the ark: 4096)
/** The blue screens (gate and door), by their material's name. Their folds broke the bake into slivers, some baked and some too small to bake: side by side the
 *  two lights drew hard rectangles down the cloth (12-31). When the light is laid on (never when it is baked) such a cloth takes the sun and the sky live, all of it. */
const FOLDED = /^Screen cloth$/;
const PAD = 3;               // texels between charts (Blender's bake margin fills them)
// Charts under this take a neutral block. It was 0.25 m², and the palace's column plinths (0.18 m² a face), the torus
// drums, the window lattices and the balusters all took the per-axis mean of the whole walk — an exterior, sunlit value
// — and glowed white in a dark hall (review 11-23). 0.02 m² keeps a 15 cm face in the atlas.
const MIN_CHART_AREA = 0.02; // m² (bake v2)
const MIN_CHART_AREA_V1 = 0.25; // m²: a v1 bake (the walks not yet rebaked) was packed with this, and must be unpacked with it
const NEUTRAL = 6;           // texels per side of each per-axis neutral block

export type LightmapSet = 'ext' | 'int';

export interface ChartRect { cls: number; x: number; y: number; w: number; h: number }
export interface Layout {
  density: number;
  meshes: { mesh: THREE.Mesh; name: string; vertices: number; hash: string; uv1: Float32Array }[];
  charts: ChartRect[];
  neutral: { cls: number; x: number; y: number }[];
}
export interface BakeManifest {
  walk: string;
  atlas: number;
  density: number;
  meshes: { name: string; vertices: number; hash: string; set?: LightmapSet }[];
  /** linear lightmap value = decoded texel × scale */
  scale: number;
  /** 'cube': texel = cbrt(light / scale); absent/'srgb': the old 8-bit sRGB atlas. */
  encoding?: 'srgb' | 'cube';
  /** Opaque RGB plus a lossless, opaque greyscale sun-visibility atlas. Absent: legacy alpha. */
  vis?: 'separate';
  /** 2: bake v2 (sun visibility, small charts kept, ground not also an atlas target, optional interior set). */
  version?: number;
  /** 3: ten-texel gutters, precise planar chart connectivity, chart-confined dilation. */
  layout?: number;
  /** bake v2: the interior set's own atlas (files light-int / ao-int), packed at its own density */
  int?: { atlas: number; density: number; scale: number };
  /** the planar ground bake: one mesh, uv1 = world xz over a square */
  ground?: { vertices: number; hash: string; x0: number; z0: number; size: number; scale: number };
  aoScale?: number;
  variant?: string | null;
  created?: string;
}

function visibleInWorld(o: THREE.Object3D) { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; }

/** Meshes that take a lightmap, in a stable order. */
/** `v2`: the planar ground mesh is not also an atlas target (in v1 it was both: exported twice, coplanar, it occluded
 *  itself in the bake — the palace court baked black). */
export function lightmapTargets(roots: THREE.Object3D[], v2 = true): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (const root of roots) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      if (m.userData.dynamic || m.userData.noLightmap || !visibleInWorld(m)) return;
      if (v2 && m.userData.lightmapPlanar) return;
      if (Array.isArray(m.material) || !(m.material instanceof THREE.MeshStandardMaterial)) return;
      if (m.material.transparent || m.material.blending !== THREE.NormalBlending) return;
      if (!m.geometry.attributes.position || !m.geometry.attributes.normal) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      // ground-sized meshes take the planar bake or none — measured in world metres: the palace and Nehemiah are built in
      // cubits inside a scaled group, and in local units their batched walls looked 'ground-sized' and went unbaked
      if (m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis() > 250) return;
      out.push(m);
    });
  }
  return out;
}

function fnv(h: number, v: number) { h ^= v; return Math.imul(h, 16777619) >>> 0; }

/** Bake v2 (roadmap §3.1): interiors and exteriors in separate atlases. Each target mesh's triangles are split by whether
 *  their centroid (world metres) is inside one of the walk's interior zones; a mesh with both gets an extra Mesh for the
 *  interior part (same material, same place). Deterministic, so the app and the export land on the same meshes. */
export function splitBySet(meshes: THREE.Mesh[], interior: (p: THREE.Vector3) => boolean): Record<LightmapSet, THREE.Mesh[]> {
  const out: Record<LightmapSet, THREE.Mesh[]> = { ext: [], int: [] };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const mesh of meshes) {
    if (mesh.userData.lightmapSet) { out[mesh.userData.lightmapSet as LightmapSet].push(mesh); continue; }
    if (mesh.geometry.index) { const g = mesh.geometry.toNonIndexed(); mesh.geometry.dispose(); mesh.geometry = g; }
    const geo = mesh.geometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const tri = Math.floor(pos.count / 3);
    const inside = new Uint8Array(tri);
    let nIn = 0;
    for (let t = 0; t < tri; t++) {
      a.fromBufferAttribute(pos, t * 3); b.fromBufferAttribute(pos, t * 3 + 1); c.fromBufferAttribute(pos, t * 3 + 2);
      a.add(b).add(c).multiplyScalar(1 / 3).applyMatrix4(mesh.matrixWorld);
      if (interior(a)) { inside[t] = 1; nIn++; }
    }
    if (nIn === 0) { mesh.userData.lightmapSet = 'ext'; out.ext.push(mesh); continue; }
    if (nIn === tri) { mesh.userData.lightmapSet = 'int'; out.int.push(mesh); continue; }
    const part = (keep: number) => {
      const g = new THREE.BufferGeometry();
      for (const name of Object.keys(geo.attributes)) {
        const src = geo.attributes[name] as THREE.BufferAttribute;
        const n = keep ? nIn : tri - nIn;
        const dst = new Float32Array(n * 3 * src.itemSize);
        let k = 0;
        for (let t = 0; t < tri; t++) {
          if (inside[t] !== keep) continue;
          for (let j = 0; j < 3 * src.itemSize; j++) dst[k++] = (src.array as Float32Array)[t * 3 * src.itemSize + j]!;
        }
        g.setAttribute(name, new THREE.BufferAttribute(dst, src.itemSize));
      }
      return g;
    };
    const intGeo = part(1), extGeo = part(0);
    geo.dispose();
    mesh.geometry = extGeo;
    mesh.userData.lightmapSet = 'ext';
    const im = new THREE.Mesh(intGeo, mesh.material);
    im.name = `${mesh.name} (interior)`;
    im.position.copy(mesh.position); im.quaternion.copy(mesh.quaternion); im.scale.copy(mesh.scale);
    im.castShadow = mesh.castShadow; im.receiveShadow = mesh.receiveShadow;
    im.userData = { ...mesh.userData, lightmapSet: 'int' };
    mesh.parent?.add(im);
    im.updateMatrixWorld(true);
    out.ext.push(mesh);
    out.int.push(im);
  }
  return out;
}

/** Deterministic chart packing over the meshes' world-space triangles. */
/** The chart layout, synchronously (the bake scripts and the tests). */
export function packLayout(meshes: THREE.Mesh[], atlas = ATLAS, minArea = MIN_CHART_AREA, padding = PAD, precise = false): Layout {
  const steps = packLayoutSteps(meshes, atlas, minArea, padding, precise);
  for (;;) { const r = steps.next(); if (r.done) return r.value; }
}
/** The same layout with the main thread given back between meshes: charting a walk's meshes is seconds of work on a
 *  phone, and the loading screen's Cancel has to answer meanwhile (src/walk/yield.ts). */
export async function packLayoutAsync(meshes: THREE.Mesh[], atlas = ATLAS, minArea = MIN_CHART_AREA, padding = PAD, precise = false): Promise<Layout> {
  const steps = packLayoutSteps(meshes, atlas, minArea, padding, precise, true);
  const slice = slicer(12);
  for (;;) { const r = steps.next(); if (r.done) return r.value; await slice(); }
}
function* packLayoutSteps(meshes: THREE.Mesh[], atlas: number, minArea: number, padding: number, precise: boolean, live = false): Generator<void, Layout, void> {
  const ATLAS_ = atlas;
  const PAD = padding; // legacy manifests retain three; layout 3 exports ten (bake margin is eight)
  // Plain numbers in typed arrays: with a string per edge and a vector per triangle this took 5 s of the temple's load on a slow phone (2026-12-26).
  // The arithmetic and the order are the same to the last bit, so every existing bake still fits (tests/gallery/walk-pack-layout.test.ts).
  type Chart = { mesh: number; cls: number; minU: number; minV: number; maxU: number; maxV: number; w: number; h: number; area: number; x?: number; y?: number; neutral?: boolean };
  const charts: Chart[] = [];
  const perMesh: { u: Float32Array; v: Float32Array; tri: Int32Array; live: boolean }[] = [];
  const out: Layout['meshes'] = [];
  const a = new THREE.Vector3();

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
      const { x, y, z } = a;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      hash = fnv(fnv(fnv(hash, Math.round(x * 1000)), Math.round(y * 1000)), Math.round(z * 1000));
    }
    const cls = new Uint8Array(triCount), areas = new Float64Array(triCount);
    const nx = new Float64Array(triCount), ny = new Float64Array(triCount), nz = new Float64Array(triCount), planes = new Float64Array(triCount);
    for (let t = 0; t < triCount; t++) {
      const p = t * 9, x0 = pos[p]!, y0 = pos[p + 1]!, z0 = pos[p + 2]!;
      const ux = pos[p + 3]! - x0, uy = pos[p + 4]! - y0, uz = pos[p + 5]! - z0, vx = pos[p + 6]! - x0, vy = pos[p + 7]! - y0, vz = pos[p + 8]! - z0;
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const length = Math.sqrt(cx * cx + cy * cy + cz * cz), inv = 1 / (length || 1);
      nx[t] = cx * inv; ny[t] = cy * inv; nz[t] = cz * inv; areas[t] = length / 2;
      planes[t] = nx[t]! * x0 + ny[t]! * y0 + nz[t]! * z0;
      const ax = Math.abs(cx), ay = Math.abs(cy), az = Math.abs(cz);
      cls[t] = ax >= ay && ax >= az ? (cx >= 0 ? 0 : 1) : ay >= az ? (cy >= 0 ? 2 : 3) : (cz >= 0 ? 4 : 5);
    }
    // union-find over shared edges within one axis class
    const parent = new Int32Array(triCount);
    for (let t = 0; t < triCount; t++) parent[t] = t;
    const find = (x: number): number => { while (parent[x] !== x) { parent[x] = parent[parent[x]!]!; x = parent[x]!; } return x; };
    // Layout 3 keeps genuinely separate surfaces apart (a coplanar test), but a curved surface (a column's 16-40 flats) is ONE
    // chart per axis class: as a chart per facet each was a sub-texel sliver that Cycles never baked (every palace pillar black).
    const chartable = (t: number, o: number) => {
      const d = nx[t]! * nx[o]! + ny[t]! * ny[o]! + nz[t]! * nz[o]!;
      return d > 0.99999 ? Math.abs(planes[t]! - planes[o]!) < 0.00002 : d > 0.9;
    };
    // one number per distinct corner (equal after rounding), by open addressing
    const precision = precise ? 100000 : 1000;
    let slots = 16; while (slots < count * 2) slots *= 2;
    const mask = slots - 1, table = new Int32Array(slots).fill(-1), corner = new Int32Array(count), q = new Float64Array(count * 3);
    let corners = 0;
    for (let i = 0; i < count; i++) {
      const x = Math.round(pos[i * 3]! * precision) + 0, y = Math.round(pos[i * 3 + 1]! * precision) + 0, z = Math.round(pos[i * 3 + 2]! * precision) + 0;
      let h = Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(z | 0, 83492791);
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = (h ^ (h >>> 13)) & mask;
      for (;;) {
        const id = table[h]!;
        if (id < 0) { table[h] = corners; q[corners * 3] = x; q[corners * 3 + 1] = y; q[corners * 3 + 2] = z; corner[i] = corners++; break; }
        if (q[id * 3] === x && q[id * 3 + 1] === y && q[id * 3 + 2] === z) { corner[i] = id; break; }
        h = (h + 1) & mask;
      }
    }
    // the first triangle at each edge (two corners and the axis class), the same way
    const owner = new Int32Array(slots).fill(-1), eLo = new Int32Array(slots), eHi = new Int32Array(slots);
    for (let t = 0; t < triCount; t++) for (let e = 0; e < 3; e++) {
      const i1 = corner[t * 3 + e]!, i2 = corner[t * 3 + (e + 1) % 3]!, lo = Math.min(i1, i2), hi = Math.max(i1, i2), k = cls[t]!;
      let h = Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663) ^ Math.imul(k + 1, 83492791);
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = (h ^ (h >>> 13)) & mask;
      for (;;) {
        const other = owner[h]!;
        if (other < 0) { owner[h] = t; eLo[h] = lo; eHi[h] = hi; break; }
        if (eLo[h] === lo && eHi[h] === hi && cls[other] === k) {
          if (!precise || chartable(t, other)) { const ra = find(t), rb = find(other); if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb); }
          break;
        }
        h = (h + 1) & mask;
      }
    }
    const u = new Float32Array(count), v = new Float32Array(count);
    const byRoot = new Int32Array(triCount).fill(-1);
    const triChart = new Int32Array(triCount);
    for (let t = 0; t < triCount; t++) {
      const r = find(t);
      let ci = byRoot[r]!;
      if (ci < 0) { ci = charts.length; byRoot[r] = ci; charts.push({ mesh: mi, cls: cls[t]!, minU: Infinity, minV: Infinity, maxU: -Infinity, maxV: -Infinity, w: 0, h: 0, area: 0 }); }
      triChart[t] = ci;
      const ch = charts[ci]!, k = ch.cls >> 1;
      for (let i = t * 3; i < t * 3 + 3; i++) {
        // project onto the plane across the dominant axis
        const pu = pos[i * 3 + (k === 0 ? 2 : 0)]!, pv = pos[i * 3 + (k === 1 ? 2 : 1)]!;
        u[i] = pu; v[i] = pv;
        if (pu < ch.minU) ch.minU = pu; if (pu > ch.maxU) ch.maxU = pu; if (pv < ch.minV) ch.minV = pv; if (pv > ch.maxV) ch.maxV = pv;
      }
      ch.area += areas[t]!;
    }
    perMesh.push({ u, v, tri: triChart, live: live && FOLDED.test((mesh.material as THREE.Material).name ?? '') });
    out.push({ mesh, name: mesh.name || `mesh${mi}`, vertices: count, hash: hash.toString(16), uv1: new Float32Array(count * 2) });
    yield;
  }

  for (const ch of charts) { ch.w = ch.maxU - ch.minU; ch.h = ch.maxV - ch.minV; ch.neutral = ch.area < minArea; }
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

  for (const [mi, pm] of perMesh.entries()) {
    const uv1 = out[mi]!.uv1, geo = out[mi]!.mesh.geometry;
    for (let t = 0; t < pm.tri.length; t++) {
      const ch = charts[pm.tri[t]!]!;
      if (precise && (ch.neutral || pm.live)) {
        // Sub-texel detail takes the room probe, never a shared sunlit UV island.
        if (!geo.attributes.lightmapOff) geo.setAttribute('lightmapOff', new THREE.BufferAttribute(new Uint8Array(geo.attributes.position!.count), 1));
        for (let j = 0; j < 3; j++) geo.attributes.lightmapOff!.setX(t * 3 + j, 1);
      } else if (ch.neutral) {
        const nb = neutral[ch.cls]!;
        for (let i = t * 3; i < t * 3 + 3; i++) { uv1[i * 2] = (nb.x + NEUTRAL / 2) / ATLAS_; uv1[i * 2 + 1] = (nb.y + NEUTRAL / 2) / ATLAS_; }
      } else for (let i = t * 3; i < t * 3 + 3; i++) {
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

/** The ground mesh that takes the planar bake (userData.lightmapPlanar = { x0, z0, size }), if any. */
export function planarTarget(roots: THREE.Object3D[]): THREE.Mesh | null {
  let found: THREE.Mesh | null = null;
  for (const r of roots) r.traverse((o) => { if (!found && (o as THREE.Mesh).isMesh && o.userData.lightmapPlanar) found = o as THREE.Mesh; });
  return found;
}
function planarUv(mesh: THREE.Mesh): { uv1: Float32Array; hash: string; vertices: number } {
  const { x0, z0, size } = mesh.userData.lightmapPlanar as { x0: number; z0: number; size: number };
  mesh.updateMatrixWorld(true);
  const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
  const uv1 = new Float32Array(p.count * 2);
  const v = new THREE.Vector3();
  let hash = 2166136261;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    uv1[i * 2] = THREE.MathUtils.clamp((v.x - x0) / size, 0, 1);
    uv1[i * 2 + 1] = THREE.MathUtils.clamp((v.z - z0) / size, 0, 1);
    hash = fnv(hash, Math.round(v.x * 100)); hash = fnv(hash, Math.round(v.y * 100)); hash = fnv(hash, Math.round(v.z * 100));
  }
  return { uv1, hash: hash.toString(16), vertices: p.count };
}

function setUv1(layout: Layout) {
  // the mesh owns it from here: a later variant only compares the hashes, and the phone rewrites the geometry (slim.ts)
  for (const m of layout.meshes) { m.mesh.geometry.setAttribute('uv1', new THREE.BufferAttribute(m.uv1, 2)); m.uv1 = new Float32Array(0); }
}

// ── atlas loading (tech roadmap §7.3, §7.4): decoded off the main thread, uploaded one per frame, cached for good ──
let lmRenderer: THREE.WebGLRenderer | null = null;
export function setLightmapRenderer(r: THREE.WebGLRenderer) { lmRenderer = r; }
const atlasCache = new WeakMap<THREE.WebGLRenderer, Map<string, Promise<THREE.Texture>>>();
let atlasUploadTail: Promise<void> = Promise.resolve();
function nextAtlasFrame(): Promise<void> {
  return new Promise((resolve) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => resolve()) : resolve()));
}
function uploadAtlas(renderer: THREE.WebGLRenderer, tex: THREE.Texture): Promise<{ uploadMs: number; readyMs: number }> {
  const job = atlasUploadTail.then(async () => {
    await nextAtlasFrame();
    const start = performance.now();
    renderer.initTexture(tex); // also generates the mipmaps used by LinearMipmapLinearFilter
    const uploadMs = performance.now() - start;
    const gl = renderer.getContext();
    if (!('fenceSync' in gl)) { gl.flush(); return { uploadMs, readyMs: performance.now() - start }; }
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) throw new Error('lightmap: unable to fence atlas upload');
    try {
      gl.flush();
      for (;;) {
        const state = gl.clientWaitSync(fence, 0, 0);
        if (state === gl.ALREADY_SIGNALED || state === gl.CONDITION_SATISFIED) break;
        if (state === gl.WAIT_FAILED || gl.isContextLost()) throw new Error('lightmap: atlas upload failed');
        await nextAtlasFrame();
      }
    } finally { gl.deleteSync(fence); }
    return { uploadMs, readyMs: performance.now() - start };
  });
  // A failed upload must not block the rest of this or the next walk's atlases.
  atlasUploadTail = job.then(() => {}, () => {});
  return job;
}
/** the bake's grey atlases, by file name: ao, ao-int, vis, vis-int, ground-ao, ground-vis (and their -half copies) */
const ONE_CHANNEL = /\/(?:ground-)?(?:ao|vis)(?:-int)?(?:-half)?\.webp$/;
function loadAtlas(url: string, srgb = false, clamp = false): Promise<THREE.Texture> {
  const renderer = lmRenderer;
  if (!renderer) return Promise.reject(new Error('lightmap: no renderer for atlas upload'));
  let cache = atlasCache.get(renderer);
  if (!cache) { cache = new Map(); atlasCache.set(renderer, cache); }
  let job = cache.get(url);
  if (!job) {
    job = (async () => {
      let bitmap: ImageBitmap | null = null;
      let decodeMs = 0;
      if (typeof createImageBitmap === 'function') {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`lightmap: cannot fetch ${url} (${response.status})`);
        const blob = await response.blob();
        const start = performance.now();
        // Some older browsers accept the second argument but ignore the options dictionary entirely.
        // Check that every required member was read, as well as catching a rejected options call.
        let read = 0;
        const options: ImageBitmapOptions = {
          get imageOrientation() { read |= 1; return 'none' as const; },
          get premultiplyAlpha() { read |= 2; return 'none' as const; },
          get colorSpaceConversion() { read |= 4; return 'none' as const; },
        };
        try {
          const decoded = await createImageBitmap(blob, options);
          if (read === 7) bitmap = decoded; else decoded.close();
        } catch { /* fall back to the image-element path if bitmap options are unsupported */ }
        decodeMs = performance.now() - start;
      }
      let tex: THREE.Texture;
      if (bitmap) tex = new THREE.Texture(bitmap);
      else {
        const start = performance.now();
        tex = await new THREE.TextureLoader().loadAsync(url);
        const img = tex.image as HTMLImageElement;
        if (typeof img.decode === 'function') await img.decode().catch(() => {});
        decodeMs += performance.now() - start; // fallback includes the image-element load
      }
      // everything that shapes the upload is set before it (changing it afterwards would not re-upload)
      tex.flipY = false; tex.premultiplyAlpha = false; tex.channel = 1; tex.anisotropy = 4;
      tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
      if (clamp) tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.name = url;
      // occlusion and sun visibility are one grey value a texel (the shader reads .r): one byte on a phone's card, not four
      if (QUALITY.tier === 'phone' && ONE_CHANNEL.test(url)) tex.format = THREE.RedFormat;
      tex.needsUpdate = true;
      try {
        // Concurrent decodes share one queue; wait for each upload and its mipmaps on the GPU before the next.
        const { uploadMs, readyMs } = await uploadAtlas(renderer, tex);
        if (import.meta.env.DEV) console.info(`walk-atlas ${url.split('/').slice(-2).join('/')} decode=${decodeMs.toFixed(1)} upload=${uploadMs.toFixed(1)} ready=${readyMs.toFixed(1)}${bitmap ? '' : ' fallback=image'}`);
      } catch (error) {
        tex.dispose();
        bitmap?.close();
        throw error;
      }
      // the decoded picture (2048² is 16 MB) is on the card now, and a lost context reloads the page (lost.ts): let it go
      if (QUALITY.tier === 'phone' && bitmap) { tex.source.data = { width: bitmap.width, height: bitmap.height, freed: true }; bitmap.close(); }
      return tex;
    })();
    const ownCache = cache;
    job.catch(() => ownCache.delete(url));
    cache.set(url, job);
  }
  return job;
}
/** Fetch and upload a walk variant's atlases now, so applying them later costs nothing (Nehemiah's other state). */
export async function preloadBake(walk: string, variant?: string | null): Promise<void> {
  const dir = `/walks/bake/${walk}${variant ? '-' + variant : ''}`;
  try {
    const r = await fetch(`${dir}/manifest.json`);
    if (!r.ok) return;
    const m = await r.json() as BakeManifest;
    const size = QUALITY.tier === 'phone' ? '-half' : '';
    const srgb = m.encoding !== 'cube';
    await loadAtlas(`${dir}/light${size}.webp`, srgb).catch(() => null);
    await loadAtlas(`${dir}/ao${size}.webp`).catch(() => null);
    if (m.int) { await loadAtlas(`${dir}/light-int${size}.webp`, srgb).catch(() => null); await loadAtlas(`${dir}/ao-int${size}.webp`).catch(() => null); }
    if (m.vis === 'separate') {
      for (const name of ['vis', ...(m.int ? ['vis-int'] : []), ...(m.ground ? ['ground-vis'] : [])])
        await loadAtlas(`${dir}/${name}${size}.webp`, false, name === 'ground-vis').catch(() => null);
    }
    if (m.ground) { await loadAtlas(`${dir}/ground${size}.webp`, srgb, true).catch(() => null); await loadAtlas(`${dir}/ground-ao${size}.webp`, false, true).catch(() => null); }
  } catch { /* nothing to preload */ }
}

/** What a walk's first applyLightmap() laid out, so a variant switch (Nehemiah's two states) swaps only the textures. */
const applied = new Map<string, { layouts: Partial<Record<LightmapSet, Layout>>; mats: Partial<Record<LightmapSet, THREE.MeshStandardMaterial[]>>; ground: THREE.MeshStandardMaterial | null; textures: THREE.Texture[] }>();

/** Load the walk's bake and apply it; resolves false (GTAO-only fallback) when there is none or it does not match.
 *  Called again with another variant, it swaps the atlases on the materials it made the first time.
 *  `interior` (bake v2) is the walk's interior test, world metres: the meshes are split into the two sets by it. */
export async function applyLightmap(walk: string, roots: THREE.Object3D[], variant?: string | null, interior?: (p: THREE.Vector3) => boolean): Promise<boolean> {
  const dir = `/walks/bake/${walk}${variant ? '-' + variant : ''}`;
  document.body.dataset.lightmapName = 'none';
  let manifest: BakeManifest;
  try {
    const r = await fetch(`${dir}/manifest.json`);
    if (!r.ok) return false;
    manifest = await r.json();
  } catch { return false; }
  const cube = manifest.encoding === 'cube';
  const v2 = manifest.version === 2;
  const prev = applied.get(walk);
  let layouts = prev?.layouts;
  if (!layouts) {
    const targets = lightmapTargets(roots, v2);
    const sets = manifest.int && interior ? splitBySet(targets, interior) : { ext: targets, int: [] as THREE.Mesh[] };
    const minArea = v2 ? MIN_CHART_AREA : MIN_CHART_AREA_V1;
    await yieldToUI();
    layouts = { ext: await packLayoutAsync(sets.ext, manifest.atlas, minArea, manifest.layout === 3 ? 10 : PAD, manifest.layout === 3) };
    if (manifest.int) layouts.int = await packLayoutAsync(sets.int, manifest.int.atlas, minArea, manifest.layout === 3 ? 10 : PAD, manifest.layout === 3);
    await yieldToUI();
  }
  const mine = [...layouts.ext!.meshes.map((m) => ({ ...m, set: 'ext' as LightmapSet })), ...(layouts.int?.meshes ?? []).map((m) => ({ ...m, set: 'int' as LightmapSet }))];
  const same = mine.length === manifest.meshes.length
    && mine.every((m, i) => m.vertices === manifest.meshes[i]!.vertices && m.hash === manifest.meshes[i]!.hash && (manifest.meshes[i]!.set ?? 'ext') === m.set);
  if (!same) {
    const at = mine.findIndex((m, i) => !manifest.meshes[i] || m.vertices !== manifest.meshes[i]!.vertices || m.hash !== manifest.meshes[i]!.hash || (manifest.meshes[i]!.set ?? 'ext') !== m.set);
    console.warn(`lightmap: manifest mismatch for ${walk} (${mine.length} meshes here, ${manifest.meshes.length} in the bake; first difference at ${at}: ${mine[at]?.name} ${mine[at]?.vertices} vs ${manifest.meshes[at]?.name} ${manifest.meshes[at]?.vertices}) — rendering without the bake (re-run scripts/bake-walk.mjs)`);
    document.body.dataset.lightmap = 'mismatch';
    return false;
  }
  const size = QUALITY.tier === 'phone' ? '-half' : '';
  const separate = manifest.vis === 'separate';
  const required = ['light', 'ao', ...(manifest.int ? ['light-int', 'ao-int'] : []),
    ...(separate ? ['vis', ...(manifest.int ? ['vis-int'] : [])] : [])];
  const markBake = () => {
    document.body.dataset.lightmapName = `${dir}/[${names.filter((_, i) => loaded[i]).map((n) => n + size + '.webp').join(',')}]`;
    document.body.dataset.lightmap = 'ready';
    document.body.dataset.lightmapLayout = String(manifest.layout ?? 'legacy');
  };
  const optional = manifest.ground ? ['ground', 'ground-ao', ...(separate ? ['ground-vis'] : [])] : [];
  const names = [...required, ...optional];
  let completed = 0;
  walkProgress('bake', 0, names.length);
  const load = (n: string) => loadAtlas(`${dir}/${n}${size}.webp`, (n.startsWith('light') || n === 'ground') && !cube, n.startsWith('ground')).then((texture) => {
    walkProgress('bake', ++completed, names.length);
    return texture;
  }).catch(() => null);
  // Ground remains optional: one missing planar atlas must not discard the room/exterior bake.
  const [main, groundTextures] = await Promise.all([Promise.all(required.map(load)), Promise.all(optional.map(load))]);
  if (main.some((tex) => !tex)) return false;
  const loaded = [...main, ...groundTextures];
  const texs = loaded.filter((tex): tex is THREE.Texture => !!tex);
  const texture = (name: string) => loaded[names.indexOf(name)] ?? null;
  const light = texture('light')!, ao = texture('ao')!, lightInt = manifest.int ? texture('light-int') : null, aoInt = manifest.int ? texture('ao-int') : null;
  // Cube-root light is decoded in chunks.ts; visibility is separate, or alpha for a legacy manifest.
  WALK_ENV.lmCube = cube ? 1 : 0;
  WALK_ENV.lmVis = v2 ? 1 : 0;
  const perSet: Record<LightmapSet, { light: THREE.Texture; ao: THREE.Texture; vis: THREE.Texture | null; scale: number } | null> = {
    ext: { light, ao, vis: separate ? texture('vis') : null, scale: manifest.scale },
    int: lightInt && aoInt && manifest.int ? { light: lightInt, ao: aoInt, vis: separate ? texture('vis-int') : null, scale: manifest.int.scale } : null,
  };
  const loadGround = async () => {
    if (!manifest.ground) return null;
    const gl = texture('ground'), ga = texture('ground-ao');
    if (!gl || !ga || (separate && !texture('ground-vis'))) return null;
    return { gl, ga };
  };
  if (prev) {
    for (const set of ['ext', 'int'] as LightmapSet[]) {
      const t = perSet[set];
      if (!t) continue;
      for (const mat of prev.mats[set] ?? []) { mat.lightMap = t.light; mat.aoMap = t.ao; mat.lightMapIntensity = t.scale; setVisibility(mat, t.vis); }
    }
    const textures = texs.slice();
    if (prev.ground && manifest.ground) {
      const g = await loadGround();
      if (g) { prev.ground.lightMap = g.gl; prev.ground.aoMap = g.ga; prev.ground.lightMapIntensity = manifest.ground.scale; setVisibility(prev.ground, separate ? texture('ground-vis') : null); textures.push(g.gl, g.ga); }
    }
    // (the other state's atlases stay cached on the GPU: switching back costs nothing)
    prev.textures = textures;
    markBake();
    return true;
  }
  const record = { layouts, mats: {} as Partial<Record<LightmapSet, THREE.MeshStandardMaterial[]>>, ground: null as THREE.MeshStandardMaterial | null, textures: texs.slice() };
  applied.set(walk, record);
  for (const set of ['ext', 'int'] as LightmapSet[]) {
    const layout = layouts[set], t = perSet[set];
    if (!layout || !t) continue;
    await yieldToUI();
    setUv1(layout);
    record.mats[set] = [];
    for (const { mesh } of layout.meshes) {
      const src = mesh.material as THREE.MeshStandardMaterial;
      if (mesh.userData.lightmapOff) { mesh.material = unbakedSurface(src); continue; }
      const mat = surfaceClone(src);
      mat.lightMap = t.light; mat.lightMapIntensity = t.scale;
      setVisibility(mat, t.vis);
      // the zone's baked-light gain (Zone.bake) lifts the rooms only: with it on the exterior set too, the court seen
      // through a door or window from inside went 8–14× over (a v1 bake has one set, so all of it takes the gain)
      if (set === 'int' || !v2) mat.defines = { ...(mat.defines ?? {}), LIGHTMAP_GAIN: '' };
      mat.aoMap = t.ao; mat.aoMapIntensity = (walk === 'temple' || walk === 'tabernacle') && set === 'int' ? 0.85 : AO_INTENSITY[set];   // gilded rooms: deeper corners and recesses
      mesh.material = mat;
      record.mats[set]!.push(mat);
      if (mesh.geometry.attributes.lightmapOff) detachLightmapOff(mesh, manifest.layout === 3 ? surfaceClone(src) : unbakedSurface(src));
    }
  }
  const ground = planarTarget(roots);
  if (ground && manifest.ground) {
    const pu = planarUv(ground);
    if (pu.vertices === manifest.ground.vertices && pu.hash === manifest.ground.hash) {
      const g = await loadGround();
      if (g) {
        ground.geometry.setAttribute('uv1', new THREE.BufferAttribute(pu.uv1, 2));
        const mat = ground.material as THREE.MeshStandardMaterial;
        mat.lightMap = g.gl; mat.lightMapIntensity = manifest.ground.scale; mat.aoMap = g.ga; mat.aoMapIntensity = AO_INTENSITY.ext;
        mat.defines = { ...mat.defines, WALK_PLANAR_BAKE: '', ...(walk === 'tabernacle' ? { WALK_ROOM_FILL: '0.4' } : {}) };
        setVisibility(mat, separate ? texture('ground-vis') : null);
        mat.needsUpdate = true;
        record.ground = mat; record.textures.push(g.gl, g.ga);
      }
    } else console.warn(`lightmap: ground mismatch for ${walk}`);
  }
  document.body.dataset.lightmap = 'ready';
  markBake();
  return true;
}

// Each material binds its own set (including planar ground). Keep the uniform outside userData:
// Material.clone serializes userData, and these texture objects belong to the renderer cache.
const visibilityUniforms = new WeakMap<THREE.Material, THREE.IUniform<THREE.Texture | null>>();
function setVisibility(mat: THREE.MeshStandardMaterial, texture: THREE.Texture | null) {
  let uniform = visibilityUniforms.get(mat);
  if (!uniform) {
    uniform = { value: texture };
    visibilityUniforms.set(mat, uniform);
    const before = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    const beforeSource = before.toString();
    const ownUniform = uniform;
    mat.onBeforeCompile = function(shader, renderer) {
      before.call(this, shader, renderer);
      shader.uniforms.walkVisibilityMap = ownUniform;
    };
    mat.customProgramCacheKey = function() { return (key === THREE.Material.prototype.customProgramCacheKey ? beforeSource : key.call(this)) + '|walk-visibility'; };
  }
  uniform.value = texture;
  const wasSeparate = 'WALK_SEPARATE_VIS' in (mat.defines ?? {});
  mat.defines = { ...(mat.defines ?? {}) };
  if (texture) mat.defines.WALK_SEPARATE_VIS = '';
  else delete mat.defines.WALK_SEPARATE_VIS;
  if (wasSeparate !== !!texture) mat.needsUpdate = true;
}

/** Material.clone() drops onBeforeCompile and the cache key and deep-copies userData through JSON: a procedural surface
 *  (part B's masonry, timber and plaster write their coursing in onBeforeCompile and keep setCubit in userData) would
 *  come back plain. Carry them across; the patch reads per-vertex data from `uv`, the lightmap reads uv1, no clash. */
function surfaceClone(src: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const mat = src.clone();
  if (src.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) {
    mat.onBeforeCompile = src.onBeforeCompile;
    mat.customProgramCacheKey = src.customProgramCacheKey;
  }
  mat.userData = src.userData;
  // Material.copy() resets `defines` to {STANDARD}: the illumination floors set on the source (illumination.ts) must survive the clone
  const keep = Object.entries(src.defines ?? {}).filter(([k]) => /^(WALK_(INDIRECT_FLOOR|INTERIOR_FILL|CLOTH|RADIANCE_FLOOR|ROUGH_MIN|ROUGH_MAX|LEAF|TIMBER|SPEC_SCALE|AUTHORED_ENV|EVEN_PLANE|ROOM_GOLD|CARVE_SHADE|HAM|HAM_C|HAM_F|HAM_M|HAM_S|SHEET_TILT|SHEET_ROUGH|CAVITY|SCATTER|SCATTER_OWN|GROUND|UPFLOOR|ONE_PIECE|AO_OFF|LINEN_FILL|CAST_BOWL|SHEET_TONE|ORACLE_FINE|LOAF|LID_FLOOR|FEATHERS|SOCKET|OBJ_CEIL|FINISH_MIN|FINISH_MAX|WALL_WEAR|TENT_EARTH)|USE_HULL|HULL_PLANK|HULL_PITCH_K|HULL_PITCH)$/.test(k));
  if ('WALK_CAST_BOWL' in (src.defines ?? {})) {
    for (const key of ['USE_WORLDMAP','WORLDMAP_SCALE']) keep.push([key,src.defines![key]]);
  }
  if (keep.length) mat.defines = { ...(mat.defines ?? {}), ...Object.fromEntries(keep) };
  return mat;
}

/** The material of a userData.lightmapOff surface: no atlas, the environment's light (the room probe) only inside the
 *  probe's room (chunks.ts, LIGHTMAP_OFF). One per source material. */
const unbaked = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
export function unbakedSurface(src: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  let mat = unbaked.get(src);
  if (!mat) {
    mat = surfaceClone(src);
    mat.defines = { ...(mat.defines ?? {}), LIGHTMAP_OFF: '' };
    unbaked.set(src, mat);
  }
  return mat;
}

/** A mesh whose geometry carries a per-vertex `lightmapOff` attribute (a batch holding a userData.lightmapOff mesh):
 *  its flagged triangles move to a new sibling mesh on `plain`, the unbaked material, and leave the baked mesh. Runs after
 *  the layout has been matched to the bake, so changing the geometry here costs the bake nothing. Returns the new mesh. */
export function detachLightmapOff(mesh: THREE.Mesh, plain: THREE.Material): THREE.Mesh | null {
  const geo = mesh.geometry;
  const flag = geo.attributes.lightmapOff as THREE.BufferAttribute | undefined;
  if (!flag) return null;
  geo.deleteAttribute('lightmapOff');
  const tri = Math.floor(flag.count / 3);
  const off = new Uint8Array(tri);
  let nOff = 0;
  for (let t = 0; t < tri; t++) if (flag.getX(t * 3)) { off[t] = 1; nOff++; }
  if (nOff === 0) return null;
  const part = (keep: number, names: string[]) => {
    const g = new THREE.BufferGeometry();
    const n = keep ? nOff : tri - nOff;
    for (const name of names) {
      const src = geo.attributes[name] as THREE.BufferAttribute | undefined;
      if (!src) continue;
      const w = 3 * src.itemSize, from = src.array as ArrayLike<number>;
      const dst = new (src.array.constructor as Float32ArrayConstructor)(n * w);
      let k = 0;
      for (let t = 0; t < tri; t++) {
        if (off[t] !== keep) continue;
        for (let j = 0; j < w; j++) dst[k++] = from[t * w + j]!;
      }
      g.setAttribute(name, new THREE.BufferAttribute(dst, src.itemSize, src.normalized));
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };
  const names = Object.keys(geo.attributes);
  if (nOff === tri) { mesh.material = plain; return mesh; }   // all of it: nothing left to bake
  const plainGeo = part(1, names.filter((name) => name !== 'uv1'));
  mesh.geometry = part(0, names);
  geo.dispose();
  const out = new THREE.Mesh(plainGeo, plain);
  out.name = `${mesh.name} (no lightmap)`;
  out.position.copy(mesh.position); out.quaternion.copy(mesh.quaternion); out.scale.copy(mesh.scale);
  out.castShadow = mesh.castShadow; out.receiveShadow = mesh.receiveShadow;
  out.userData = { ...mesh.userData, lightmapOff: true };
  mesh.parent?.add(out);
  out.updateMatrixWorld(true);
  return out;
}

// ── export for Blender ──
function meanColor(map: THREE.Texture | null): THREE.Color {
  const out = new THREE.Color(1, 1, 1);
  const img = map?.image as CanvasImageSource & { width?: number; height?: number } | undefined;
  if (!img || !img.width) return out;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, 16, 16);
    const d = ctx.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]!; g += d[i + 1]!; b += d[i + 2]!; }
    const k = 1 / (d.length / 4) / 255;
    out.setRGB(r * k, g * k, b * k, THREE.SRGBColorSpace);
  } catch { /* tainted or not ready */ }
  return out;
}

function bakeMaterial(src: THREE.Material | THREE.Material[]): THREE.MeshStandardMaterial {
  const m = (Array.isArray(src) ? src[0] : src) as THREE.MeshStandardMaterial;
  const color = (m.color?.clone() ?? new THREE.Color(1, 1, 1)).multiply(meanColor(m.map ?? null));
  // metalness 0 always: the bake measures the light ARRIVING at a surface (Cycles' colour-free diffuse pass), and a metallic
  // surface has no diffuse pass at all — baked metal would read as 'no light here' and lose its reflections at runtime.
  const out = new THREE.MeshStandardMaterial({ color, roughness: m.roughness ?? 0.8, metalness: 0 });
  // cloth that lets light through (the door screen's warm leak): carried as opacity for Blender
  out.userData.bakeAlpha = m.userData?.bakeAlpha ?? 1;
  out.name = `${m.name || m.type}|alpha=${out.userData.bakeAlpha}`;
  return out;
}

/** GLB of the walk's static scene for Blender: lightmap targets (with TEXCOORD_1) plus occluders, in world space. */
export async function exportBakeScene(roots: THREE.Object3D[], occluders: THREE.Object3D[], walk: string, scale: number, atlas = ATLAS,
  interior?: (p: THREE.Vector3) => boolean, atlasInt = atlas) {
  const targets = lightmapTargets(roots);
  const sets = interior ? splitBySet(targets, interior) : { ext: targets, int: [] as THREE.Mesh[] };
  const layout = packLayout(sets.ext, atlas, MIN_CHART_AREA, 10, true);
  const layoutInt = sets.int.length ? packLayout(sets.int, atlasInt, MIN_CHART_AREA, 10, true) : null;
  setUv1(layout);
  if (layoutInt) setUv1(layoutInt);
  const scene = new THREE.Scene();
  const addTargets = (lay: Layout, tag: string) => lay.meshes.forEach((m, i) => {
    const g = new THREE.BufferGeometry();
    const src = m.mesh.geometry;
    g.setAttribute('position', asFloat(src.attributes.position!).applyMatrix4(m.mesh.matrixWorld));
    g.setAttribute('normal', asFloat(src.attributes.normal!).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m.mesh.matrixWorld)));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(src.attributes.position!.count * 2), 2));
    g.setAttribute('uv1', new THREE.BufferAttribute(m.uv1, 2));
    const flag = src.attributes.lightmapOff;
    if (flag) {
      const baked: number[] = [], detail: number[] = [];
      for (let t = 0; t < flag.count; t += 3) (flag.getX(t) ? detail : baked).push(t, t + 1, t + 2);
      if (detail.length) {
        const dg = g.clone(); dg.setIndex(detail); dg.deleteAttribute('uv'); dg.deleteAttribute('uv1');
        const occluder = new THREE.Mesh(dg, bakeMaterial(m.mesh.material));
        occluder.name = `detail_${tag}_${i}`; scene.add(occluder);
      }
      g.setIndex(baked);
    }
    const mesh = new THREE.Mesh(g, bakeMaterial(m.mesh.material));
    mesh.name = `lm${tag}_${String(i).padStart(4, '0')}`;
    if (!g.index || g.index.count) scene.add(mesh);
  });
  addTargets(layout, '');
  if (layoutInt) addTargets(layoutInt, 'i');
  const ground = planarTarget(roots);
  let groundInfo: BakeManifest['ground'];
  if (ground) {
    const pu = planarUv(ground);
    const { x0, z0, size } = ground.userData.lightmapPlanar as { x0: number; z0: number; size: number };
    groundInfo = { vertices: pu.vertices, hash: pu.hash, x0, z0, size, scale: 1 };
    // crop to the bake square for Blender (the app clamps the rest to the square's edge)
    const src = ground.geometry;
    const P = src.attributes.position as THREE.BufferAttribute;
    const W = P.clone().applyMatrix4(ground.matrixWorld);          // crop in world metres (a ground may sit in a scaled group)
    const at = (t: number) => (src.index ? src.index.getX(t) : t);
    const count = src.index ? src.index.count : P.count;
    const keep: number[] = [];
    const Nw = asFloat(src.attributes.normal!).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(ground.matrixWorld));
    for (let t = 0; t < count; t += 3) {
      // only what looks up: uv1 is world xz, so the underside of a slab would land on the same texels as its top and
      // overwrite it with the dark under the ground (the palace court baked black)
      if (Nw.getY(at(t)) < 0.5) continue;
      let inside = true;
      for (let k = 0; k < 3; k++) {
        const i = at(t + k);
        const x = W.getX(i), z = W.getZ(i);
        if (x < x0 || z < z0 || x > x0 + size || z > z0 + size) { inside = false; break; }
      }
      if (inside) keep.push(at(t), at(t + 1), at(t + 2));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', W);
    g.setAttribute('normal', asFloat(src.attributes.normal!).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(ground.matrixWorld)));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.count * 2), 2));
    g.setAttribute('uv1', new THREE.BufferAttribute(pu.uv1, 2));
    g.setIndex(keep);
    const gm = new THREE.Mesh(g, bakeMaterial(ground.material));
    gm.name = 'lmg_ground';
    scene.add(gm);
  }
  let oi = 0;
  const v = new THREE.Vector3();
  for (const root of occluders) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !visibleInWorld(m) || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      if ((m.material as THREE.ShaderMaterial).isShaderMaterial || m.userData.bakeIgnore) return;
      if (targets.includes(m) || sets.int.includes(m) || m === ground) return;
      const mat = m.material as THREE.Material;
      if (!mat || (mat as THREE.Material).transparent && !(mat as THREE.Material).userData?.bakeAlpha) return;
      if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial || (m as unknown as THREE.Points).isPoints) return;
      const inst = m as THREE.InstancedMesh;
      const n = inst.isInstancedMesh ? inst.count : 1;
      for (let k = 0; k < n; k++) {
        const g = m.geometry.clone();
        for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
        floatAttributes(g);
        const mw = m.matrixWorld.clone();
        if (inst.isInstancedMesh) { const im = new THREE.Matrix4(); inst.getMatrixAt(k, im); mw.multiply(im); }
        g.applyMatrix4(mw);
        g.computeBoundingSphere();
        // the far terrain contributes nothing measurable to a 1.5 m AO ray or to bounce beyond 400 m
        if (g.boundingSphere!.center.distanceTo(v.set(0, g.boundingSphere!.center.y, 0)) - g.boundingSphere!.radius > 400) { g.dispose(); continue; }
        if (!g.attributes.normal) g.computeVertexNormals();
        const om = new THREE.Mesh(g, bakeMaterial(m.material));
        om.name = `occ_${String(oi++).padStart(5, '0')}`;
        scene.add(om);
      }
    });
  }
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true }) as ArrayBuffer;
  const manifest: BakeManifest = {
    walk, atlas, density: layout.density,
    meshes: [
      ...layout.meshes.map(({ name, vertices, hash }) => ({ name, vertices, hash, set: 'ext' as LightmapSet })),
      ...(layoutInt?.meshes ?? []).map(({ name, vertices, hash }) => ({ name, vertices, hash, set: 'int' as LightmapSet })),
    ],
    scale,
    encoding: 'cube',
    version: 2, layout: 3,
    ground: groundInfo,
    int: layoutInt ? { atlas: atlasInt, density: layoutInt.density, scale: 1 } : undefined,
  };
  return { glb, manifest, charts: layout.charts, neutral: layout.neutral, chartsInt: layoutInt?.charts ?? [], neutralInt: layoutInt?.neutral ?? [] };
}

// Quantized assets (KHR_mesh_quantization: the shrubs, some library props) store positions and normals as normalized
// Int16/Int8. applyMatrix4 on such an attribute writes world metres back through the normalization and clamps them
// to ±1, so every vertex landed on a corner of a ±32767 box: huge stray triangles in the bake's occluders, which baked
// square dark patches with nothing casting them (tabernacle s02 / s07, ThreeRT side by side, 11-23). Bake geometry is
// always plain Float32.
function asFloat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): THREE.BufferAttribute {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.BufferAttribute(out, a.itemSize);
}
function floatAttributes(g: THREE.BufferGeometry) {
  for (const name of ['position', 'normal']) {
    const a = g.attributes[name] as THREE.BufferAttribute | undefined;
    if (a && (!(a.array instanceof Float32Array) || (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute)) g.setAttribute(name, asFloat(a));
  }
}
