// People who really walk: the same tailored people as every other walk's crowds (public/models/walkers/crowd-*.glb, rig-crowd.ts), taken at a dozen moments of their own clip, and the
// graphics chip carries each figure from one moment to the next. A step is as long as the ground it covers, so no foot slides, and a
// procession of ninety costs no skeletons. Standing people breathe and look about by the same means.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { bindCavity } from './figures.ts';
import { CONTACT } from './quality.ts';
import { loadModel } from './render/life.ts';
import { holdLevel, ownLevels, sameLevels } from './phone-lod.ts';
import { clothTint, crowdFinish } from './rig-crowd.ts';

export type Rig = 'man' | 'woman' | 'priest';
export type Clip = 'walk' | 'idle' | 'look' | 'speak';
/** An arm the clip does not have: its own arm is folded away and a sleeve and a hand are drawn to `reach` instead. */
export type Reach = 'horn' | 'pole';
export interface Place { x: number; y: number; z: number; yaw: number; /** metres walked, for the step */ gone?: number }
export interface Member {
  kind: Rig; clip: Clip; seed: number; scale: number; place: (t: number) => Place;
  reach?: Reach; /** which arm reaches: +1 the figure's left, −1 its right */ arm?: 1 | -1;
  hold?: readonly ('spear' | 'shield' | 'sword' | 'horn')[]; tint?: THREE.Color; show?: () => boolean;
}
interface Joints { hand: [THREE.Vector3, THREE.Vector3]; arm: [THREE.Vector3, THREE.Vector3]; fore: [THREE.Vector3, THREE.Vector3]; head: THREE.Vector3; feet: THREE.Vector3[] }
interface Pose { geometry: THREE.BufferGeometry; joints: Joints }
interface Flip { poses: Pose[]; material: THREE.Material; seconds: number; stride: number }

/** the model a member wears: two men in turn, by the same seed as the pose; the young one for a boy */
type Model = 'young' | 'elder' | 'woman' | 'priest';
const modelOf = (m: Member): Model => m.kind === 'man' ? (m.scale < 0.9 || m.seed % 2 === 0 ? 'young' : 'elder') : m.kind;
const HEIGHT: Record<Model, number> = { young: 1.72, elder: 1.72, woman: 1.63, priest: 1.72 };
/** Points split along a texture seam share one normal, or every seam showed as a crease. */
function seamless(g: THREE.BufferGeometry) {
  const p = g.attributes.position!, n = g.attributes.normal!, sum = new Map<string, THREE.Vector3>(), key = (i: number) => `${Math.round(p.getX(i) * 4000)},${Math.round(p.getY(i) * 4000)},${Math.round(p.getZ(i) * 4000)}`, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k); v.fromBufferAttribute(n, i); if (s) s.add(v); else sum.set(k, v.clone()); }
  for (let i = 0; i < p.count; i++) { v.copy(sum.get(key(i))!); if (v.lengthSq() < 1e-8) continue; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
}
/** one triangle list per model, its lighter levels behind it, shared by every pose */
const lists = new Map<Model, THREE.BufferAttribute>();
const flips = new Map<string, Promise<Flip>>();
async function flip(kind: Model, clipName: Clip, reach: Reach | undefined, arm: 1 | -1, moments: number): Promise<Flip> {
  const src = await loadModel(`/models/walkers/crowd-${kind}.glb`), model = clone(src.scene) as THREE.Group;
  model.updateMatrixWorld(true);
  model.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).computeBoundingBox(); });
  const box = new THREE.Box3().setFromObject(model), c = box.getCenter(new THREE.Vector3()), k = HEIGHT[kind] / (box.max.y - box.min.y);
  const fit = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  const clip = src.animations.find((a) => a.name === clipName)!, mixer = new THREE.AnimationMixer(model); mixer.clipAction(clip).play();
  const bone = (n: string) => model.getObjectByName('mixamorig' + n)!, at = (n: string) => new THREE.Vector3().setFromMatrixPosition(bone(n).matrixWorld).applyMatrix4(fit);
  let mesh!: THREE.SkinnedMesh; model.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh ??= o as THREE.SkinnedMesh; });
  const poses: Pose[] = [], v = new THREE.Vector3(), side = arm > 0 ? 'Left' : 'Right';
  for (let i = 0; i < moments; i++) {
    mixer.setTime(i / moments * clip.duration); model.updateMatrixWorld(true);
    const joints: Joints = { hand: [at('LeftHand'), at('RightHand')], arm: [at('LeftArm'), at('RightArm')], fore: [at('LeftForeArm'), at('RightForeArm')], head: at('Head'), feet: [at('LeftToeBase'), at('RightToeBase')] };
    const held: [THREE.Object3D, THREE.Vector3][] = [];
    if (reach) { const b = bone(side + 'ForeArm'); held.push([b, b.scale.clone()]); b.scale.setScalar(0.02); model.updateMatrixWorld(true); }
    mesh.skeleton.update();
    const g = mesh.geometry.clone(), n = g.attributes.position!.count, p = new Float32Array(n * 3);
    for (let j = 0; j < n; j++) { mesh.getVertexPosition(j, v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(fit).toArray(p, j * 3); }
    for (const [b, s] of held) b.scale.copy(s);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    for (const a of ['skinIndex', 'skinWeight', 'tangent']) g.deleteAttribute(a);
    // the file's own normals are packed in bytes: computing into those rounds nearly every one to nothing, and the cloth had no light on it
    g.morphAttributes = {}; g.deleteAttribute('normal'); g.computeVertexNormals(); seamless(g);
    if (CONTACT.self > 0) g.setAttribute('walkCavity', bindCavity(mesh.geometry));
    g.setAttribute('figure', mesh.geometry.attributes.color!); g.deleteAttribute('color'); g.deleteAttribute('uv');
    const lods = mesh.geometry.userData.lodIndex as THREE.BufferAttribute[] | undefined;
    if (lods && g.index) lists.set(kind, ownLevels(g, [g.index, ...lods].map((l) => l.array), [...NEAR.phone.slice(0, -1)], lists.get(kind)));
    poses.push({ geometry: g, joints });
  }
  mixer.stopAllAction(); mixer.uncacheRoot(model);
  // each moment also knows the next one
  poses.forEach((q, i) => { const next = poses[(i + 1) % moments]!.geometry; q.geometry.setAttribute('positionB', next.attributes.position!); q.geometry.setAttribute('normalB', next.attributes.normal!); q.geometry.computeBoundingSphere(); });
  // the ground one round of the clip covers: two half-strides, each a foot's own excursion (render/walkers.ts clipPace)
  const reachOf = (f: 0 | 1) => { const z = poses.map((q) => q.joints.feet[f]!.z); return Math.max(...z) - Math.min(...z); }, stride = reachOf(0) + reachOf(1);
  const base = crowdFinish(), material = base.clone(), was = base.onBeforeCompile, key = base.customProgramCacheKey();
  material.onBeforeCompile = (sh, r) => {
    was.call(base, sh, r);
    // `centroid`: a triangle smaller than a pixel is otherwise read outside itself, where its paint runs below nothing: black specks on far faces
    sh.vertexShader = sh.vertexShader.replace('varying vec4 vFigure;', 'centroid varying vec4 vFigure;');
    sh.fragmentShader = sh.fragmentShader.replace('varying vec4 vFigure;', 'centroid varying vec4 vFigure;');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 positionB; attribute vec3 normalB; attribute float moment;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mix( objectNormal, normalB, moment );')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += ( positionB - position ) * moment;');
  };
  material.customProgramCacheKey = () => key + ':between'; material.name = `${kind} walking`;
  return { poses, material, seconds: clip.duration, stride: stride || 1.2 };
}

// ── what they carry ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** A ram's horn, 0.55 m round its curve: the mouth end at the origin, going out along +z and turning up, wider and flatter to its open end. */
function hornForm(): THREE.BufferGeometry {
  const p: number[] = [], ix: number[] = [], col: number[] = [], N = 26, S = 10; let y = 0, z = 0, a = -0.16;
  const at = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = 0.011 + 0.034 * t ** 1.25, ridge = 1 + 0.05 * Math.sin(t * 46) * Math.min(1, t * 4) * (1 - t * 0.5);
    for (let j = 0; j <= S; j++) { const q = j / S * Math.PI * 2, u = Math.cos(q) * r * 0.86 * ridge, w = Math.sin(q) * r * ridge * (Math.sin(q) < 0 ? 0.82 : 1); at.set(u + 0.05 * t * t, y + w * Math.cos(a), z - w * Math.sin(a)); p.push(at.x, at.y, at.z); const d = 0.55 + 0.35 * (1 - t) + 0.12 * Math.sin(t * 46); col.push(d * 0.62, d * 0.47, d * 0.31); }
    const st = 0.55 / N; y += Math.sin(a) * st; z += Math.cos(a) * st; a += (0.35 + 2.9 * t * t) / N * 1.55;
    if (i < N) for (let j = 0; j < S; j++) { const b = i * (S + 1) + j; ix.push(b, b + 1, b + S + 1, b + 1, b + S + 2, b + S + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** A sleeve from (0,0,0) down +y for one metre; scaled to each arm's length. Wide at the wrist end, with folds. */
function sleeveForm(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(1, 0.86, 1, 12, 5, true); g.translate(0, 0.5, 0); const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.09 * Math.sin(a * 4 + y * 5) + 0.10 * Math.sin(y * 13 + a); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
const spearForm = () => { const wood = new THREE.CylinderGeometry(0.0125, 0.015, 2.05, 7); wood.translate(0, 1.02, 0); return wood; };
const pointForm = () => { const g = new THREE.ConeGeometry(0.021, 0.20, 6); g.scale(1, 1, 0.32); g.translate(0, 2.14, 0); return g; };
/** A round shield of hide on boards, 0.8 m across: a stitched rim and a boss. */
const shieldForm = () => {
  const row = [[0, 0.075, 0.62], [0.05, 0.072, 0.60], [0.075, 0.046, 0.40], [0.10, 0.040, 0.82], [0.22, 0.030, 0.90], [0.34, 0.012, 0.80], [0.365, 0.004, 0.52], [0.385, 0.010, 0.60], [0.405, 0.002, 0.50], [0.40, -0.012, 0.42], [0.30, 0.004, 0.55], [0, 0.03, 0.50]] as const, N = 28;
  const g = new THREE.LatheGeometry(row.map(([r, y]) => new THREE.Vector2(r, y)), N), c: number[] = [];
  for (let i = 0; i <= N; i++) for (const [, , d] of row) { const v = d * (0.93 + 0.10 * Math.sin(i * 2.4) + 0.04 * Math.sin(i * 5.1)); c.push(v, v, v); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.rotateX(Math.PI / 2); return g;
};
/** A closed hand, 9 cm: a palm along +y, four fingers curled over the front, a thumb across. */
const handForm = () => {
  const parts: THREE.BufferGeometry[] = [], add = (r: number, l: number, x: number, y: number, z: number, rx: number, rz: number) => { const g = new THREE.CapsuleGeometry(r, l, 3, 7); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1))); parts.push(g); };
  const palm = new THREE.SphereGeometry(1, 10, 8); palm.scale(0.040, 0.046, 0.022); palm.translate(0, 0, -0.012); parts.push(palm);
  for (let i = 0; i < 4; i++) { const x = -0.029 + i * 0.0195, y = 0.030 - 0.004 * Math.abs(i - 1.4); add(0.0095, 0.026, x, y, 0.002, 1.15, 0); add(0.0090, 0.022, x, y - 0.018, 0.020, 0.2, 0); }
  add(0.0105, 0.034, -0.026, -0.006, 0.020, 0.5, -0.9); add(0.024, 0.05, 0, -0.050, -0.010, 0, 0);
  return mergeGeometries(parts)!;
};

/** Metres to which each level serves, for the picture: a desktop keeps each about half as far again. (The whole model at
 *  twenty metres is eyes and brows smaller than a pixel.) */
const NEAR = { phone: [5, 12, 25, 50, Infinity], full: [9, 18, 36, 70, Infinity] } as const;
/** Priests' linen a shade under white, so its folds keep their light. */
const dye = (s: Parameters<typeof clothTint>[0]) => { const c = clothTint(s); return s.kind === 'priest' ? c.multiplyScalar(0.84) : c; };
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);

export class Cast extends THREE.Group {
  readonly members: Member[] = [];
  private sets: { key: string; flip: Flip; list: Member[]; whole: THREE.InstancedMesh[]; tiers: THREE.InstancedMesh[][] | null }[] = [];
  private props = new Map<string, THREE.InstancedMesh>();
  private loading: Promise<void> | null = null;
  constructor(private readonly phone: boolean) { super(); this.name = 'Walker-rig crowd (illustrative)'; this.userData.dynamic = this.userData.bakeIgnore = this.userData.noLightmap = true; }
  add2(m: Member) { this.members.push(m); }
  get ready() { return (this.loading ??= this.load()); }
  private async load() {
    const by = new Map<string, Member[]>(); for (const m of this.members) { const k = `${modelOf(m)}:${m.clip}:${m.reach ?? ''}:${m.reach ? m.arm ?? -1 : -1}`, l = by.get(k); if (l) l.push(m); else by.set(k, [m]); }
    for (const [key, list] of by) {
      const m0 = list[0]!, n = m0.clip === 'walk' ? (this.phone ? 8 : 12) : this.phone ? 4 : 7;
      if (!flips.has(key)) flips.set(key, flip(modelOf(m0), m0.clip, m0.reach, m0.arm ?? -1, n));
      const f = await flips.get(key)!;
      const whole = f.poses.map((p) => this.batch(p.geometry, f.material, list.length, key, p.joints));
      this.sets.push({ key, flip: f, list, whole, tiers: null });
    }
    const prop = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => { if (!n) return; const m = new THREE.InstancedMesh(geo, mat, n); m.name = `Carried · ${name}`; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = true; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); this.props.set(name, m); this.add(m); };
    const has = (h: string) => this.members.filter((m) => (m.hold as readonly string[] | undefined)?.includes(h)).length, arms = this.members.filter((m) => m.reach).length;
    const std = (color: string, roughness: number, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
    prop('spear', spearForm(), std('#6f5538', 0.85), has('spear')); prop('point', pointForm(), std('#7b6242', 0.5, { metalness: 0.6 }), has('spear'));
    prop('shield', shieldForm(), std('#8d7355', 0.9, { vertexColors: true, side: THREE.DoubleSide }), has('shield'));
    prop('horn', hornForm(), std('#ffffff', 0.55, { vertexColors: true, side: THREE.DoubleSide }), has('horn'));
    prop('sleeve', sleeveForm(), std('#e4dfd3', 0.94, { side: THREE.DoubleSide }), arms * 2);
    prop('hand', handForm(), std('#b07a5c', 0.62), arms);
    this.update(0);
  }
  private batch(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, name: string, j: Joints) {
    // the pose's own buffers, with this batch's share of the way to the next moment
    const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a); g.setIndex(geo.index); sameLevels(geo, g); g.setDrawRange(geo.drawRange.start, geo.drawRange.count); g.boundingSphere = geo.boundingSphere;
    const mo = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); mo.setUsage(THREE.DynamicDrawUsage); g.setAttribute('moment', mo);
    const m = new THREE.InstancedMesh(g, mat, n); m.name = name; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); m.instanceColor!.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false;
    m.castShadow = m.receiveShadow = true; m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = true; m.userData.contactPerson = true; m.userData.contactFeet = j.feet; this.add(m); return m;
  }
  /** Called when the models have their lighter levels (phone-lod.ts addLevels). */
  thin() {
    const near = this.phone ? NEAR.phone : NEAR.full;
    for (const s of this.sets) {
      if (!s.tiers) {
        s.tiers = [...near.map((_, i) => i), null].map((picture) => s.whole.map((w, i) => {
          const m = this.batch(w.geometry, s.flip.material, s.list.length, s.key, s.flip.poses[i]!.joints); sameLevels(w.geometry, m.geometry); if (picture === null) { delete m.userData.contactPerson; delete m.userData.contactFeet; } return m;
        }));
        // every tier draws from its own copy of the list, so each may hold another range of it
        for (const w of s.whole) w.removeFromParent();
      }
      s.tiers.forEach((t, i) => t.forEach((m) => holdLevel(m, i < near.length ? i : null, i < near.length ? null : this.phone ? 3 : 2)));
    }
  }
  /** How far the closest and the furthest of them are from the camera, in metres. */
  nearest = Infinity; farthest = 0;
  /** The clip's own step, so whoever moves a column knows its pace. */
  update(t: number, camera?: THREE.Camera) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), eye = camera ? new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld) : null, view = new THREE.Vector3(), tint = new THREE.Color();
    const near = this.phone ? NEAR.phone : NEAR.full, lens = camera ? 1.235 / Math.max(camera.projectionMatrix.elements[5]!, 0.1) : 1;
    for (const p of this.props.values()) p.count = 0;
    this.nearest = Infinity; this.farthest = 0;
    for (const s of this.sets) {
      const n = s.flip.poses.length, all = s.tiers ? s.tiers.flat() : s.whole; for (const m of all) m.count = 0;
      for (const who of s.list) {
        if (who.show && !who.show()) continue;
        const at = who.place(t), round = who.clip === 'walk' && at.gone !== undefined ? at.gone / (s.flip.stride * who.scale) + (who.seed * 0.618) % 1 : t / s.flip.seconds + (who.seed * 0.618) % 1;
        const f = (((round % 1) + 1) % 1) * n, i = Math.floor(f) % n, mix = f - Math.floor(f);
        Q.setFromAxisAngle(UP, at.yaw); M.compose(P.set(at.x, at.y, at.z), Q, S.setScalar(who.scale));
        const put = (m: THREE.InstancedMesh) => { const c = m.count++; m.setMatrixAt(c, M); (m.geometry.attributes.moment as THREE.InstancedBufferAttribute).setX(c, mix); m.setColorAt(c, tint.copy(who.tint ?? dye({ seed: who.seed, kind: who.kind === 'woman' ? 'woman' : who.kind === 'priest' ? 'priest' : 'man' }))); };
        let d = 0;
        if (!s.tiers || !eye) put(s.whole[i]!);
        else {
          d = eye.distanceTo(P); this.nearest = Math.min(this.nearest, d); this.farthest = Math.max(this.farthest, d); d *= lens; view.copy(P).applyMatrix4(camera!.matrixWorldInverse); const e = camera!.projectionMatrix.elements;
          put(s.tiers[near.length]![i]!);
          if (view.z < 2 && Math.abs(view.x) < -view.z / e[0]! + 2.5) put(s.tiers[near.findIndex((to) => d < to)]![i]!);
        }
        if ((who.hold?.length || who.reach) && d < 140) this.dress(who, s.flip.poses[i]!.joints, s.flip.poses[(i + 1) % n]!.joints, mix, M, Q);
      }
      for (const m of all) { m.visible = m.count > 0; if (!m.visible) continue; m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = m.geometry.attributes.moment!.needsUpdate = true; m.computeBoundingSphere(); }
    }
    for (const p of this.props.values()) { p.visible = p.count > 0; p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; }
  }
  private put(name: string, m: THREE.Matrix4, c?: THREE.Color) { const p = this.props.get(name)!; p.setMatrixAt(p.count, m); p.setColorAt(p.count, c ?? WHITE); p.count++; }
  private dress(who: Member, a: Joints, b: Joints, mix: number, body: THREE.Matrix4, yaw: THREE.Quaternion) {
    const j = (p: THREE.Vector3, q: THREE.Vector3) => p.clone().lerp(q, mix), L = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); void yaw;
    const place = (name: string, at: THREE.Vector3, turn: THREE.Quaternion, size = one, c?: THREE.Color) => this.put(name, L.compose(at, turn, size).premultiply(body), c);
    if (who.hold?.includes('spear')) { const h = j(a.hand[1], b.hand[1]); q.setFromEuler(new THREE.Euler(0.05, 0, 0.03)); const at = h.clone().add(new THREE.Vector3(-0.02, -1.0, 0.03)); at.y = Math.max(0.03, at.y); place('spear', at, q); place('point', at, q); }
    if (who.hold?.includes('shield')) { const h = j(a.hand[0], b.hand[0]).lerp(j(a.fore[0], b.fore[0]), 0.35); q.setFromEuler(new THREE.Euler(0, 1.25, 0)); place('shield', h.add(new THREE.Vector3(0.15, 0, 0.03)), q, one, new THREE.Color().setHSL(0.07, 0.22, 0.55 + 0.3 * ((who.seed * 0.37) % 1))); }
    if (!who.reach) return;
    const side = (who.arm ?? -1) > 0 ? 0 : 1, sx = side === 0 ? 1 : -1, shoulder = j(a.arm[side], b.arm[side]), head = j(a.head, b.head), size = new THREE.Vector3();
    const mouth = head.clone().add(new THREE.Vector3(0, 0.035, 0.135));
    const hand = who.reach === 'horn' ? mouth.clone().add(new THREE.Vector3(sx * 0.035, -0.035, 0.15)) : new THREE.Vector3(sx * 0.27, POLE / who.scale + 0.015, 0.30);
    // the elbow: below the line from shoulder to hand
    const elbow = shoulder.clone().lerp(hand, 0.46).add(new THREE.Vector3(sx * (who.reach === 'horn' ? 0.13 : 0.07), who.reach === 'horn' ? -0.17 : -0.20, 0.03));
    const cloth = who.tint ?? dye({ seed: who.seed, kind: who.kind === 'priest' ? 'priest' : 'man' });
    const limb = (p: THREE.Vector3, r: THREE.Vector3, w0: number, over: number) => { const d = r.clone().sub(p), len = d.length() * over; q.setFromUnitVectors(UP, d.normalize()); place('sleeve', p, q, size.set(w0, len, w0), cloth); };
    limb(shoulder.clone().add(new THREE.Vector3(-sx * 0.02, 0.015, 0)), elbow, 0.070, 1.08); limb(elbow, hand, 0.062, 0.80);
    q.setFromUnitVectors(UP, hand.clone().sub(elbow).normalize()); place('hand', hand, q);
    if (who.reach === 'horn') { q.setFromEuler(new THREE.Euler(-0.12, sx * 0.10, 0)); place('horn', mouth, q); }
  }
}
const WHITE = new THREE.Color(1, 1, 1);
/** How high the poles of the ark ride: on a grown man's shoulder. */
export const POLE = 1.45;
void FWD;
