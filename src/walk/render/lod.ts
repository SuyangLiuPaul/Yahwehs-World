// Simpler forms by distance, for the phone tier: a figure, a beast, a sack or a shrub is drawn whole near the eye and with fewer triangles where
// the difference is under half a pixel of the screen. A simpler form is a shorter list of triangles over the same vertices (public/walks/assets/lods.bin,
// scripts/figure-lods.mjs), so it needs no memory to speak of. Shadow maps, which hold an outline 1.6 cm a texel at best, take the shortest list.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { lodKey } from './lod-table.ts';
import type { Stage } from './stage.ts';

/** a simpler form may stray this many device pixels from the full one (a pixel already moved the patches of an ox's hide, eight times enlarged) */
export const PIXELS = 0.5;
/** and is given up only past this much more, so that standing at the line does not flicker */
const SLACK = 1.2;

/** `error` in the geometry's own units */
export interface Level { geometry: THREE.BufferGeometry; error: number }
export interface Levels {
  levels: Level[]; shadow: THREE.BufferGeometry | null;
  /** none of its triangles, never in view; the same vertex data, so that it asks for no shader of its own */
  none: THREE.BufferGeometry;
}
type Head = [string, [number, number, number, 1?][]][];
const lists = new Map<string, { bytes: Uint8Array; triangles: number; error: number; shadow: boolean }[]>();
const made = new WeakMap<THREE.BufferGeometry, Levels>();

export function readLods(file: ArrayBuffer) {
  const n = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, n))) as Head;
  let at = 4 + n;
  for (const [key, levels] of head) lists.set(key, levels.map(([size, triangles, error, shadow]) => { const bytes = new Uint8Array(file, at, size); at += size; return { bytes, triangles, error, shadow: !!shadow }; }));
}
let loading: Promise<void> | null = null;
/** The lists, once a page. Without the file every model is simply drawn whole. */
export const loadLods = () => loading ??= (async () => {
  try { await MeshoptDecoder.ready; const r = await fetch('/walks/assets/lods.bin'); if (r.ok) readLods(await r.arrayBuffer()); } catch { /* whole models */ }
})();

/** The simpler forms of a geometry, finest first; they share its vertices. */
export function levelsOf(g: THREE.BufferGeometry): Levels {
  let out = made.get(g);
  if (!out) {
    const none = new THREE.BufferGeometry();
    // Warm-up adds walkCavity after these forms are made. Only the index differs between levels.
    none.attributes = g.attributes;
    none.setIndex([]); none.boundingSphere = new THREE.Sphere(new THREE.Vector3(), -1e9);
    out = { levels: [], shadow: null, none };
    if (!g.boundingBox) g.computeBoundingBox();
    // the file's error is a share of the longest side
    const side = g.boundingBox!.getSize(new THREE.Vector3()), size = Math.max(side.x, side.y, side.z);
    for (const l of (g.index && lists.get(lodKey(g.attributes.position!.count, g.index.array))) || []) {
      const wide = new Uint32Array(l.triangles * 3);
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(wide.buffer), wide.length, 4, l.bytes);
      const form = new THREE.BufferGeometry();
      form.attributes = g.attributes;
      form.setIndex(new THREE.BufferAttribute(g.attributes.position!.count > 65535 ? wide : new Uint16Array(wide), 1));
      if (!g.boundingSphere) g.computeBoundingSphere();
      form.boundingSphere = g.boundingSphere!.clone();
      out.shadow = form;
      if (!l.shadow) out.levels.push({ geometry: form, error: l.error * size });
    }
    made.set(g, out);
  }
  return out;
}

/** What the eye sees this frame: where it is, its view, and how many device pixels a metre spans one metre away. */
export interface View { eye: THREE.Vector3; frustum: THREE.Frustum; px: number }
const matrix = new THREE.Matrix4();
export function viewOf(stage: Stage, out: View): View {
  const cam = stage.camera;
  cam.updateMatrixWorld();
  out.eye.setFromMatrixPosition(cam.matrixWorld);
  out.frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
  out.px = (stage.height * stage.stats.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
  return out;
}
/** 0 is the whole model; `was` is the form in use. `size` is the error of one unit of the model, in metres. */
export function pick(levels: Level[], size: number, distance: number, px: number, was: number): number {
  const seen = (l: Level) => (l.error * size * px) / Math.max(distance, 0.1);
  let n = 0;
  levels.forEach((l, i) => { if (seen(l) <= PIXELS * (i + 1 <= was ? SLACK : 1)) n = i + 1; });
  return n;
}

export class Lods {
  private figures: { mesh: THREE.Mesh; forms: THREE.BufferGeometry[]; none: THREE.BufferGeometry; levels: Level[]; sphere: THREE.Sphere; at: number; seen?: Seen }[] = [];
  private herds: Herd[] = [];
  readonly view: View = { eye: new THREE.Vector3(), frustum: new THREE.Frustum(), px: 1 };
  readonly stage: Stage;
  constructor(stage: Stage) { this.stage = stage; stage.onFrame(() => this.update()); }

  /** Every single mesh under `root` that has simpler forms, skinned or not. One that is not `seen` still casts. */
  add(root: THREE.Object3D, seen?: Seen) {
    root.updateWorldMatrix(true, true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
      const { levels, shadow, none } = levelsOf(mesh.geometry);
      if (shadow) this.stage.cascades.castWith(mesh, shadow);
      if (levels.length) this.figures.push({ mesh, forms: [mesh.geometry, ...levels.map((l) => l.geometry)], none, levels, sphere: new THREE.Sphere(), at: 0, seen });
    });
  }
  /** An InstancedMesh, drawn from now on by this: only the instances in view, each in the form its distance asks for. */
  herd(source: THREE.InstancedMesh, options: HerdOptions = {}): Herd { const h = new Herd(this.stage, source, options); this.herds.push(h); return h; }

  update() {
    const view = viewOf(this.stage, this.view);
    for (const f of this.figures) {
      if (!f.mesh.parent) continue;
      const skinned = (f.mesh as THREE.SkinnedMesh).isSkinnedMesh, own = skinned ? (f.mesh as THREE.SkinnedMesh).boundingSphere ?? f.forms[0]!.boundingSphere! : f.forms[0]!.boundingSphere!;
      f.sphere.copy(own).applyMatrix4(f.mesh.matrixWorld);
      // the model's units to metres, read off its sphere
      const size = f.sphere.radius / Math.max(f.forms[0]!.boundingSphere!.radius, 1e-9), d = f.sphere.center.distanceTo(view.eye) - f.sphere.radius;
      f.at = pick(f.levels, size, d, view.px, f.at);
      f.mesh.geometry = f.seen && !f.seen(view.eye, centre.copy(f.sphere.center), f.sphere.radius) ? f.none : f.forms[f.at]!;
    }
    for (const h of this.herds) h.update(view);
  }
}

/** may a thing be seen at all from where the eye is? (its middle, its radius) */
export type Seen = (eye: THREE.Vector3, at: THREE.Vector3, radius: number) => boolean;
export interface HerdOptions { seen?: Seen }
const centre = new THREE.Vector3(), sphere = new THREE.Sphere();

/** One kind, many instances. The source mesh keeps every instance's matrix and is never drawn itself. */
export class Herd {
  readonly source: THREE.InstancedMesh;
  readonly parts: THREE.InstancedMesh[];
  private readonly options: HerdOptions;
  private readonly levels: Level[];
  private readonly at: Uint8Array;
  private seen = -1;
  private readonly last = new Float64Array(19);
  constructor(stage: Stage, source: THREE.InstancedMesh, options: HerdOptions) {
    this.source = source; this.options = options;
    const { levels, shadow } = levelsOf(source.geometry), n = source.count, whole = source.geometry;
    this.levels = levels; this.at = new Uint8Array(n);
    if (!whole.boundingSphere) whole.computeBoundingSphere();
    if (!source.boundingBox) source.computeBoundingBox();
    const twin = (g: THREE.BufferGeometry, name: string) => {
      const m = new THREE.InstancedMesh(g, source.material, n);
      m.name = `${source.name} · ${name}`; m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = source.receiveShadow; m.userData = { ...source.userData, noCast: true };
      m.boundingBox = source.boundingBox!.clone();   // of all of them: the stage fits the shadows' depth to it
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (source.instanceColor) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      source.parent!.add(m); return m;
    };
    this.parts = [whole, ...levels.map((l) => l.geometry)].map((g, i) => twin(g, `form ${i}`));
    if (source.castShadow) stage.cascades.lights.forEach((_, i) => {
      const m = twin(shadow ?? whole, `caster ${i}`); m.castShadow = true;
      stage.cascades.castOnly(m, i, (inside, least) => this.cast(m, inside, least));
    });
    source.removeFromParent();
  }
  private sphereOf(i: number, parent: THREE.Matrix4) {
    this.source.getMatrixAt(i, matrix);
    return sphere.copy(this.source.geometry.boundingSphere!).applyMatrix4(matrix.premultiply(parent));
  }
  private cast(m: THREE.InstancedMesh, inside: THREE.Frustum, least: number) {
    let n = 0;
    for (let i = 0; i < this.source.count; i++) {
      const s = this.sphereOf(i, m.matrixWorld);
      if (s.radius * 2 >= least && inside.intersectsSphere(s)) copy(this.source.instanceMatrix, i, m.instanceMatrix, n++, 16);
    }
    m.count = n; m.instanceMatrix.needsUpdate = true;
  }
  update(view: View) {
    // nothing to do while neither the eye nor the instances move
    const e = this.last, p = view.frustum.planes; let same = this.seen === this.source.instanceMatrix.version && e[18] === view.px;
    for (let k = 0; k < 6 && same; k++) same = e[k * 3] === p[k]!.normal.x && e[k * 3 + 1] === p[k]!.normal.z && e[k * 3 + 2] === p[k]!.constant;
    if (same) return;
    this.seen = this.source.instanceMatrix.version; e[18] = view.px;
    for (let k = 0; k < 6; k++) { e[k * 3] = p[k]!.normal.x; e[k * 3 + 1] = p[k]!.normal.z; e[k * 3 + 2] = p[k]!.constant; }
    const world = this.parts[0]!.matrixWorld, unit = this.source.geometry.boundingSphere!.radius, count = this.parts.map(() => 0);
    for (let i = 0; i < this.source.count; i++) {
      const s = this.sphereOf(i, world);
      if (!view.frustum.intersectsSphere(s) || (this.options.seen && !this.options.seen(view.eye, centre.copy(s.center), s.radius))) continue;
      const k = this.at[i] = pick(this.levels, s.radius / unit, s.center.distanceTo(view.eye) - s.radius, view.px, this.at[i]!), m = this.parts[k]!;
      copy(this.source.instanceMatrix, i, m.instanceMatrix, count[k]!, 16);
      if (m.instanceColor) copy(this.source.instanceColor!, i, m.instanceColor, count[k]!, 3);
      count[k]!++;
    }
    this.parts.forEach((m, k) => {
      m.count = count[k]!; m.visible = m.count > 0;
      if (!m.visible) return;
      for (const a of [m.instanceMatrix, m.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; }
    });
  }
}
function copy(from: THREE.InstancedBufferAttribute, i: number, to: THREE.InstancedBufferAttribute, j: number, w: number) {
  const a = from.array, b = to.array;
  for (let k = 0; k < w; k++) b[j * w + k] = a[i * w + k]!;
}
