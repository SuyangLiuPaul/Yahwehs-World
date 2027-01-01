// The exiles at work on a house (Jer 29:5: build houses and live in them): two lay brick, one fills the mould, two carry, two tread the mud.
// The crowds have no such motion in their clips, and an arm of theirs cannot be aimed without tearing the robe. So each worker is the same tailored
// person taken at a few moments of the work, bent at the hips and knees (babylon-sitters.ts) or in his own step, and the graphics chip carries him from one to the
// next; his own arms are folded away and sleeves and hands are drawn to the work, as with the horns at Jericho. Illustrative; nobody is named.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadModel } from './render/life.ts';
import { bend, lowFinish, type Model, TURN, type Turns } from './babylon-sitters.ts';
import { handForm, sleeveForm } from './jericho-cast.ts';
import { clothTint, poseNormals } from './rig-crowd.ts';
import { crowdShadow, shadowOf } from './figure-motion.ts';
import { rnd } from './babylon-plan.ts';

export type Job = 'lay' | 'mould' | 'carry' | 'tread';
export interface Worker {
  job: Job; x: number; z: number; /** looks along +z at 0 */ yaw: number; model: Model; seed: number; scale?: number;
  /** lay: how high the wall stands before him. */ wall?: number;
  /** carry: where he takes them. */ to?: readonly [number, number];
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), BRICK = [0.33, 0.115, 0.33] as const;
const lerp = THREE.MathUtils.lerp, ease = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

interface Form { geometry: THREE.BufferGeometry; /** the moments of the work */ keys: THREE.BufferGeometry[]; levels: THREE.BufferAttribute[]; /** each moment's shoulders, left and right */ arms: [THREE.Vector3, THREE.Vector3][]; stride: number }
/** the back bent by s, from upright (0) to hands at the ground (1); the knees give with it */
const STOOP = (s: number): Turns => [[0, 0], [0.045, 0], [0.09, 20 * s], [0.235, 20 * s], [0.325, -34 * s], [0.455, -34 * s], [0.565, 62 * s], [0.78, 74 * s], [0.86, 80 * s + 6], [1, 82 * s + 8]];
const KNEEL = (s: number): Turns => [...TURN.kneel.slice(0, 4), [0.315, -14 * s], [0.455, -14 * s], [0.565, 8 + 42 * s], [0.78, 14 + 48 * s], [0.86, 34 + 34 * s], [1, 36 + 34 * s]];
const MOMENTS = 8, /** how far a bricklayer turns from the wall to his pile */ ROUND = 1.75;
async function form(job: Job, model: Model): Promise<Form> {
  const src = await loadModel(`/models/walkers/crowd-${model}.glb`), body = clone(src.scene) as THREE.Group, H = model === 'woman' ? 1.63 : 1.72; body.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(body), c = box.getCenter(V()), k = H / (box.max.y - box.min.y), fit = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  const walks = job === 'carry' || job === 'tread', clip = src.animations.find((a) => a.name === (walks ? 'walk' : 'idle'))!, mixer = new THREE.AnimationMixer(body); mixer.clipAction(clip).play();
  let mesh!: THREE.SkinnedMesh; body.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh ??= o as THREE.SkinnedMesh; });
  const bone = (n: string) => body.getObjectByName('mixamorig' + n)!, at = (n: string) => V().setFromMatrixPosition(bone(n).matrixWorld).applyMatrix4(fit), v = V();
  const keys: { g: THREE.BufferGeometry; arms: [THREE.Vector3, THREE.Vector3]; feet: number[] }[] = [], n = walks ? MOMENTS : 3;
  for (let i = 0; i < n; i++) {
    mixer.setTime(walks ? i / n * clip.duration : 0.2); body.updateMatrixWorld(true);
    let arms: [THREE.Vector3, THREE.Vector3] = [at('LeftArm'), at('RightArm')]; const feet = [at('LeftToeBase').z, at('RightToeBase').z], held = job === 'tread' ? [] : ['LeftForeArm', 'RightForeArm'].map((s) => [bone(s), bone(s).scale.clone()] as const);
    for (const [b] of held) b.scale.setScalar(0.02); body.updateMatrixWorld(true); mesh.skeleton.update();
    const g = mesh.geometry.clone(), m = g.attributes.position!.count, p = new Float32Array(m * 3); for (let j = 0; j < m; j++) { mesh.getVertexPosition(j, v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(fit).toArray(p, j * 3); } for (const [b, s] of held) b.scale.copy(s);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); for (const a of ['skinIndex', 'skinWeight', 'tangent', 'uv', 'normal']) g.deleteAttribute(a); g.morphAttributes = {}; g.setAttribute('figure', mesh.geometry.attributes.color!); g.deleteAttribute('color');
    if (walks) g.setAttribute('stood', g.attributes.position!);
    else { // his feet stay where they are while he bends over them
      const foot = V(0, 0.05, 0), s = i / (n - 1), to = bend(g, H, job === 'mould' ? KNEEL(s) : STOOP(s), { knees: job === 'mould' }), dz = job === 'mould' ? 0 : -to(foot).z, q = g.attributes.position!; for (let j = 0; j < q.count; j++) q.setZ(j, q.getZ(j) + dz); arms = arms.map((a) => to(a).add(V(0, 0, dz))) as typeof arms; }
    poseNormals(g, mesh.geometry); keys.push({ g, arms, feet });
  }
  mixer.stopAllAction(); mixer.uncacheRoot(body);
  const geometry = keys[0]!.g;
  geometry.boundingSphere = new THREE.Sphere(V(0, 0.9, 0.2), 1.5); geometry.boundingBox = new THREE.Box3(V(-0.9, 0, -1), V(0.9, 1.9, 1.2));
  const span = (f: number) => { const l = keys.map((q) => q.feet[f]!); return Math.max(...l) - Math.min(...l); };
  return { geometry, keys: keys.map((q) => q.g), levels: [geometry.index!, ...((mesh.geometry.userData.lodIndex as THREE.BufferAttribute[] | undefined) ?? [])], arms: keys.map((q) => q.arms), stride: span(0) + span(1) || 1.2 };
}

/** the finish of those who sit and kneel, carried from one moment to the next (three's own morphs are left out of this site's build) */
const between = new Map<THREE.Material, THREE.MeshStandardMaterial>(), GO = 'transformed += ( positionB - position ) * moment;';
function finish(bearded: boolean): THREE.MeshStandardMaterial {
  const base = lowFinish(bearded), had = between.get(base); if (had) return had; const m = base.clone(), was = base.onBeforeCompile, key = base.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { was.call(base, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 positionB; attribute vec3 normalB; attribute float moment;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mix( objectNormal, normalB, moment );').replace('#include <begin_vertex>', `#include <begin_vertex>\n${GO}`); };
  m.customProgramCacheKey = () => key + ':work'; m.name = 'People at work'; crowdShadow(m, base.userData.uniforms as Record<string, THREE.IUniform>, ':work', '\nattribute vec3 positionB; attribute float moment;', GO); between.set(base, m); return m;
}

export async function addWorkers(list: readonly Worker[], o: { floor: (x: number, z: number) => number; phone: boolean }): Promise<{ group: THREE.Group; update: (t: number, camera: THREE.Camera) => void }> {
  const group = new THREE.Group(); group.name = 'Building a house (Jer 29:5)'; const forms = new Map<string, Form>();
  const own = (m: THREE.Mesh, name: string) => { m.name = name; m.castShadow = m.receiveShadow = true; m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = m.userData.noWear = true; group.add(m); return m; };
  const many = (g: THREE.BufferGeometry, mat: THREE.Material, n: number, name: string) => { const m = own(new THREE.InstancedMesh(g, mat, n), name) as THREE.InstancedMesh; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; return m; };
  const people: { w: Worker; f: Form; m: THREE.InstancedMesh; level: number; cloth: THREE.Color }[] = [];
  for (const w of list) {
    const key = `${w.job}:${w.model}`; if (!forms.has(key)) forms.set(key, await form(w.job, w.model)); const f = forms.get(key)!;
    const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(f.geometry.attributes)) g.setAttribute(n, a); g.boundingSphere = f.geometry.boundingSphere; g.boundingBox = f.geometry.boundingBox; g.setIndex(f.levels[0]!); g.setAttribute('positionB', g.attributes.position!); g.setAttribute('normalB', g.attributes.normal!); g.setAttribute('moment', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
    const m = new THREE.InstancedMesh(g, finish(w.model === 'elder'), 1), cloth = clothTint({ seed: w.seed, kind: w.model === 'woman' ? 'woman' : 'man' }).clone(); m.setColorAt(0, cloth); m.frustumCulled = false; m.customDepthMaterial = shadowOf(m.material); own(m, 'Exile at work'); people.push({ w, f, m, level: 0, cloth });
  }
  const sleeves = many(sleeveForm(), new THREE.MeshStandardMaterial({ name: 'Sleeves', color: new THREE.Color(0.36, 0.31, 0.24), roughness: 0.94, side: THREE.DoubleSide }), list.length * 4, 'Sleeves at work'), hands = many(handForm(), new THREE.MeshStandardMaterial({ name: 'Hands', color: '#a8714f', roughness: 0.62 }), list.length * 2, 'Hands at work');
  const clay = new THREE.MeshStandardMaterial({ name: 'Bricks in hand', color: '#a98c66', roughness: 0.95 }), bricks = many(new THREE.BoxGeometry(...BRICK), clay, list.length * 18, 'Bricks in hand and laid');
  const lumps = many(new THREE.IcosahedronGeometry(0.1, 2), new THREE.MeshStandardMaterial({ name: 'Wet mud', color: '#54402c', roughness: 0.8 }), 4, 'Mud in hand');

  const M = new THREE.Matrix4(), B = new THREE.Matrix4(), wall = new THREE.Matrix4(), beside = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), eye = V(), one = V(1, 1, 1);
  const put = (m: THREE.InstancedMesh, body: THREE.Matrix4, at: THREE.Vector3, turn: THREE.Quaternion, size = one, c?: THREE.Color) => { if (m.count >= m.instanceMatrix.count) return; m.setMatrixAt(m.count, M.compose(at, turn, size).premultiply(body)); if (c) m.setColorAt(m.count, c); m.count++; };
  /** an arm from the shoulder to the hand, its elbow out and down */
  const arm = (body: THREE.Matrix4, S: THREE.Vector3, H: THREE.Vector3, side: number, cloth: THREE.Color) => {
    const L = 0.30, d = H.clone().sub(S), far = Math.min(d.length(), L * 1.98), dir = d.clone().normalize(), pole = V(side * 0.55, -0.75, -0.35); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = S.clone().addScaledVector(dir, d.length() / 2).addScaledVector(pole, Math.sqrt(Math.max(0, L * L - far * far / 4)));
    const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number, part: number) => { const e = b.clone().sub(a), len = e.length() * part; put(sleeves, body, a, Q.setFromUnitVectors(UP, e.normalize()).clone(), V(r, len, r), cloth); };
    limb(S.clone().add(V(-side * 0.02, 0.012, 0)), elbow, 0.072, 1.08); limb(elbow, H, 0.060, 0.78); put(hands, body, H, Q.setFromUnitVectors(UP, H.clone().sub(elbow).normalize()).clone());
  };
  const flat = (a = 0, x = 0, z = 0) => new THREE.Quaternion().setFromEuler(E.set(x, a, z));

  // ── the place of work: the pit where mud is trodden with straw, the heap and the frame of the man who moulds, and his wet bricks
  { const pit = list.find((w) => w.job === 'tread'), man = list.find((w) => w.job === 'mould'), wet = new THREE.MeshStandardMaterial({ name: 'Trodden mud', color: '#ffffff', vertexColors: true, roughness: 0.5 }), straw = new THREE.MeshStandardMaterial({ name: 'Straw', color: '#c8a75c', roughness: 0.9 });
    if (pit) { const g = new THREE.RingGeometry(0.001, 1.55, 40, 12); g.rotateX(-Math.PI / 2); const p = g.attributes.position!, c: number[] = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), rim = Math.exp(-(((r - 1.28 - 0.06 * Math.sin(a * 5)) / 0.13) ** 2)), foot = Math.sin(x * 9.1 + 1.3 * Math.sin(z * 7)) * Math.sin(z * 8.3 + 1.1 * Math.sin(x * 6)); p.setY(i, o.floor(pit.x + x, pit.z + z) - (r > 1.5 ? 0.04 : -0.016) + 0.11 * rim + 0.022 * foot * +(r < 1.2)); const d = 0.10 + 0.05 * rim + 0.022 * foot; c.push(d * 1.25, d * 0.92, d * 0.62); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = own(new THREE.Mesh(g, wet), 'Mud trodden with straw'); m.position.set(pit.x, 0, pit.z); m.castShadow = false;
      const n = o.phone ? 110 : 220, heap = own(new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.008, 0.34), straw, n), 'Straw') as THREE.InstancedMesh; for (let i = 0; i < n; i++) { const inPit = i % 5 === 0, a = rnd(i, 61) * 6.283, r = inPit ? 1.2 * Math.sqrt(rnd(i, 62)) : 0.55 * Math.sqrt(rnd(i, 62)), x = pit.x + (inPit ? 0 : -2.1) + Math.cos(a) * r, z = pit.z + (inPit ? 0 : 0.5) + Math.sin(a) * r; heap.setMatrixAt(i, M.compose(V(x, o.floor(x, z) + (inPit ? 0.035 : 0.02 + 0.34 * rnd(i, 63) * (1 - r / 0.6)), z), flat(rnd(i, 64) * 6.283, (rnd(i, 65) - 0.5) * 0.7), one)); } }
    if (man) { const T = new THREE.Matrix4().compose(V(man.x, o.floor(man.x, man.z), man.z), flat(man.yaw), one), heap = own(new THREE.Mesh(new THREE.SphereGeometry(0.26, 36, 22), lumps.material), 'Mud for the mould'); { const p = heap.geometry.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + 0.16 * Math.sin(x * 17 + 1.7 * Math.sin(z * 13)) * Math.cos(y * 15 + z * 9); p.setXYZ(i, x * q * 1.15, y * q * 0.72, z * q); } heap.geometry.computeVertexNormals(); } heap.position.copy(V(0.52, 0.03, 0.34).applyMatrix4(T));
      const wood = new THREE.MeshStandardMaterial({ name: 'Brick mould', color: '#6b4a2c', roughness: 0.85 }), frame = own(new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.13, 0.035), wood, 4), 'Brick mould') as THREE.InstancedMesh; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; frame.setMatrixAt(i, M.compose(V(Math.sin(a) * 0.185, 0.065, 0.62 + Math.cos(a) * 0.185), flat(a), one).premultiply(T)); }
      const fresh = own(new THREE.InstancedMesh(new THREE.BoxGeometry(...BRICK), new THREE.MeshStandardMaterial({ name: 'Wet bricks', color: '#6d5439', roughness: 0.6 }), 13), 'Wet bricks') as THREE.InstancedMesh; for (let i = 0; i < 13; i++) { const q = i === 12 ? V(0, 0.05, 0.62) : V(-0.66 - 0.44 * Math.floor(i / 4), 0, 0.10 + 0.44 * (i % 4)); const at = q.applyMatrix4(T); if (i < 12) at.y = o.floor(at.x, at.z) + 0.045; fresh.setMatrixAt(i, M.compose(at, flat(man.yaw + 0.08 * (rnd(i, 66) - 0.5)), one)); } } }
  function update(t: number, camera: THREE.Camera) {
    eye.setFromMatrixPosition(camera.matrixWorld); for (const m of [sleeves, hands, bricks, lumps]) m.count = 0;
    for (const p of people) {
      const { w, f, m } = p, k = w.scale ?? 1, N = f.arms.length; let x = w.x, z = w.z, yaw = w.yaw, sink = 0, at = 0, load = false, go = 0;
      const lay = { s: 0, L: V(), R: V(), brick: null as THREE.Vector3 | null, turn: 0 };
      if (w.job === 'tread') { // round and round in the pit, at the pace of his own feet
        const R = 0.72, pace = 0.42, a = w.yaw + t * pace / R; x += Math.cos(a) * R; z += Math.sin(a) * R; yaw = Math.atan2(-Math.sin(a), Math.cos(a)); at = t * pace / (f.stride * k) * N; sink = 0.10;
      } else if (w.job === 'carry') { // there with a load, back with empty hands, round in a bend at each end
        const dx = w.to![0] - w.x, dz = w.to![1] - w.z, D = Math.hypot(dx, dz), R = 0.5, pace = 0.72, turn = Math.PI * R, round = 2 * (D + turn), d = ((t * pace + w.yaw * round) % round + round) % round, back = d >= D + turn, e = back ? d - D - turn : d, bow = Math.max(0, e - D) / R, s = back ? -1 : 1, fx = dx / D * s, fz = dz / D * s, along = Math.min(e, D) + R * Math.sin(bow), side = R * Math.cos(bow);
        const ox = back ? w.to![0] : w.x, oz = back ? w.to![1] : w.z; x = ox + fx * along + fz * side; z = oz + fz * along - fx * side; yaw = Math.atan2(fx * Math.cos(bow) - fz * Math.sin(bow), fz * Math.cos(bow) + fx * Math.sin(bow)); load = !back; at = (go = t * pace / (f.stride * k)) * N;
      }
      const beat = t / (w.job === 'mould' ? 6 : 7.2) + w.seed * 0.618, turnNo = Math.floor(beat), u = beat - turnNo, here = V(x, o.floor(x, z) - sink, z), size = V(k, k, k);
      if (w.job === 'lay') { wall.compose(here, flat(yaw), size); beside.compose(here, flat(yaw + ROUND), size); yaw += ROUND * ease(0, 0.13, u) * (1 - ease(0.22, 0.40, u)); }
      B.compose(here, flat(yaw), size); m.setMatrixAt(0, B); m.instanceMatrix.needsUpdate = true;
      if (w.job === 'lay') {
        // down to the pile at his side, up with a brick, over to the wall, and pressed home
        const h = w.wall ?? 0.9, step = ((turnNo % 6) + 6) % 6, spot = V(-0.36 + 0.36 * (step % 3), h + 0.065 + 0.118 * Math.floor(step / 3), 0.47), pile = V(0, 0.53, 0.46), chest = V(0, 1.06, 0.40), low = THREE.MathUtils.clamp((1.18 - spot.y) * 1.25, 0.1, 0.8);
        const up = ease(0.16, 0.30, u), over = ease(0.38, 0.52, u), down = 1 - ease(0, 0.14, u), c = V(); lay.s = u < 0.16 ? lerp(0.74, 0.08, down) : u < 0.52 ? lerp(lerp(0.74, 0.08, up), low, over) : lerp(low, 0.08, ease(0.84, 1, u));
        c.copy(pile).lerp(chest, up).lerp(spot, over); if (u < 0.16) c.copy(pile).lerp(chest, down);
        const press = u > 0.54 && u < 0.84 ? Math.abs(Math.sin((u - 0.54) * Math.PI / 0.30 * 3)) : 0, off = ease(0.84, 0.94, u), grip = 0.185 + 0.06 * (u < 0.16 ? down : off);
        lay.L.copy(c).add(V(grip - 0.07 * +(press > 0), 0.02 + 0.06 * press + 0.05 * +(press > 0), 0)); lay.R.copy(c).add(V(-grip + 0.07 * +(press > 0), 0.02 + 0.03 * press + 0.05 * +(press > 0), 0));
        if (u >= 0.84) { const rest = V(0, 1.0, 0.36); lay.L.lerp(rest.clone().add(V(0.2, 0, 0)), off); lay.R.lerp(rest.clone().add(V(-0.2, 0, 0)), off); }
        else if (u < 0.16) { const rest = V(0, 1.0, 0.36); lay.L.lerp(rest.clone().add(V(0.2, 0, 0)), down); lay.R.lerp(rest.clone().add(V(-0.2, 0, 0)), down); }
        for (let i = 0; i < step; i++) put(bricks, wall, V(-0.36 + 0.36 * (i % 3), h + 0.065 + 0.118 * Math.floor(i / 3), 0.47), flat(0.03 * (i % 2)));
        if (u >= 0.15) put(bricks, B, c.add(V(0, u > 0.52 ? 0 : 0.01, 0)), flat(0));
        for (let i = 0; i < 8; i++) put(bricks, beside, V(0.02 * (i % 3) + (i % 2 ? 0.172 : -0.172), 0.06 + 0.118 * Math.floor(i / 2), 0.46), flat(0.06 * (i % 3)));
      } else if (w.job === 'mould') {
        // a lump from the heap at his side, pressed into the frame, smoothed off with the flat of the hand
        const heap = V(0.46, 0.20, 0.34), frame = V(0, 0.14, 0.62), take = 1 - ease(0, 0.14, u), over = ease(0.16, 0.34, u), c = heap.clone().lerp(frame.clone().add(V(0, 0.16 * (1 - ease(0.3, 0.38, u)), 0)), over), rub = u > 0.4 && u < 0.88 ? 1 : 0, go = (u - 0.4) * 30;
        lay.s = u < 0.16 ? lerp(0.9, 0.5, take) : u < 0.88 ? lerp(0.9, 0.95, over) + 0.05 * rub * Math.sin(go) : lerp(0.95, 0.5, ease(0.88, 1, u));
        const idle = V(0, 0.42, 0.44), free = u < 0.16 ? take : ease(0.88, 1, u); lay.L.copy(c).add(V(0.09, 0.02, 0)).add(V(rub * 0.05 * Math.sin(go), 0, rub * 0.05 * Math.cos(go))).lerp(idle.clone().add(V(0.14, 0, 0)), free); lay.R.copy(c).add(V(-0.09, 0.02, 0)).add(V(rub * 0.05 * Math.sin(go + 2), 0, rub * 0.05 * Math.cos(go + 2))).lerp(idle.clone().add(V(-0.14, 0, 0)), free);
        if (u >= 0.15 && u < 0.5) put(lumps, B, c, flat(u * 3), V(1, 1, 1).multiplyScalar(1 - ease(0.36, 0.5, u) * 0.95));
      }
      if (w.job === 'carry') { const b = 0.012 * Math.sin(go * Math.PI * 4); for (let i = 0; load && i < 3; i++) put(bricks, B, V(0.006 * (i % 2), 0.98 + 0.118 * i + b, 0.34), flat(0.05 * (i - 1))); const sw = 0.14 * Math.sin(go * Math.PI * 2); lay.L = load ? V(0.13, 0.92 + b, 0.36) : V(0.27, 0.88, 0.06 - sw); lay.R = load ? V(-0.13, 0.92 + b, 0.36) : V(-0.27, 0.88, 0.06 + sw); }
      if (w.job === 'lay' || w.job === 'mould') at = THREE.MathUtils.clamp(lay.s, 0, 1) * (N - 1);
      const cyc = w.job === 'carry' || w.job === 'tread', i = cyc ? ((Math.floor(at) % N) + N) % N : Math.min(N - 2, Math.floor(at)), j = cyc ? (i + 1) % N : i + 1, mix = cyc ? at - Math.floor(at) : at - i, g = m.geometry, one0 = f.keys[i]!, two = f.keys[j]!; if (g.attributes.position !== one0.attributes.position) { g.setAttribute('position', one0.attributes.position!); g.setAttribute('normal', one0.attributes.normal!); } if (g.attributes.positionB !== two.attributes.position) { g.setAttribute('positionB', two.attributes.position!); g.setAttribute('normalB', two.attributes.normal!); } g.attributes.moment!.setX(0, mix); g.attributes.moment!.needsUpdate = true;
      if (w.job !== 'tread') { const A = f.arms[i]!, C = f.arms[j]!; arm(B, A[0].clone().lerp(C[0], mix), lay.L, 1, p.cloth); arm(B, A[1].clone().lerp(C[1], mix), lay.R, -1, p.cloth); }
      const d = Math.hypot(eye.x - x, eye.z - z) * (o.phone ? 1.4 : 1), level = Math.min(f.levels.length - 1, d < 9 ? 0 : d < 18 ? 1 : d < 36 ? 2 : 3); if (level !== p.level) { p.level = level; m.geometry.setIndex(f.levels[level]!); }
    }
    for (const m of [sleeves, hands, bricks, lumps]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  return { group, update };
}
