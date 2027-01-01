// The few whose hands are at work near the visitor: three reap, two glean, two winnow and one rakes, one draws water, two keep sheep. They are the site's own
// close-up people. The back bends at hip and chest, each arm at shoulder and elbow until the hand is at the thing it holds. Nobody here is named, but the
// boy with the sheep is the youngest of 1 Samuel 16:11.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Stage } from './render/stage.ts';
import type { Dressed } from './render/cast.ts';
import { loadModel } from './render/life.ts';
import { ground, HANDS, type Job, type WalkState } from './bethlehem-plan.ts';
import { rnd } from './voyage-plan.ts';

type At = readonly [number, number, number];
/** right is −x, up y, forward z. `bow`: how far the back leans (degrees); a hand's way is a loop of places, `beat` seconds each */
interface Work { bow: number; sway: number; nod: number; beat: number; right?: readonly At[]; left?: readonly At[] }
const WORK: Record<Job, Work> = {
  reap: { bow: 52, sway: 5, nod: 0.10, beat: 0.62, left: [[0.16, 0.62, 0.66], [0.14, 0.60, 0.70], [0.17, 0.63, 0.62], [0.16, 0.61, 0.64]], right: [[-0.44, 0.40, 0.46], [-0.20, 0.27, 0.84], [0.20, 0.30, 0.74], [-0.14, 0.44, 0.46]] },
  glean: { bow: 62, sway: 7, nod: 0.05, beat: 0.95, left: [[0.26, 0.70, 0.42], [0.25, 0.71, 0.43]], right: [[-0.16, 0.16, 0.70], [-0.05, 0.13, 0.80], [0.08, 0.60, 0.56], [-0.10, 0.34, 0.66]] },
  toss: { bow: 14, sway: 12, nod: 0.02, beat: 1 }, sweep: { bow: 16, sway: 5, nod: 0.22, beat: 1 },
  draw: { bow: 15, sway: 5, nod: 0.30, beat: 0.66, right: [[-0.03, 1.26, 0.40], [-0.03, 0.86, 0.44], [-0.10, 0.96, 0.34], [-0.07, 1.24, 0.34]], left: [[0.04, 0.88, 0.44], [0.10, 0.98, 0.34], [0.07, 1.22, 0.34], [0.03, 1.28, 0.40]] },
  tend: { bow: 0, sway: 0, nod: 0.04, beat: 3, right: [[-0.26, 1.06, 0.26], [-0.26, 1.065, 0.26]] },
  watch: { bow: 0, sway: 0, nod: 0.06, beat: 3, right: [[-0.28, 1.20, 0.26], [-0.28, 1.205, 0.26]] },
};
const D = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0);
const stick = (r: number, l: number) => new THREE.CylinderGeometry(r * 0.82, r, l, 7).translate(0, l / 2, 0);
function tools(wood: THREE.Material, iron: THREE.Material, straw: THREE.Material, rope: THREE.Material) {
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
  return {
    sickle: () => { const g = new THREE.Group(), pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) { const a = -0.5 + 2.7 * i / 10; pts.push(new THREE.Vector3(0.13 - 0.13 * Math.cos(a), 0, 0.10 + 0.14 * Math.sin(a) + 0.05 * i / 10)); } const c = new THREE.CatmullRomCurve3(pts); g.add(mesh(new THREE.TubeGeometry(c, 14, 0.011, 4).scale(1, 0.45, 1), iron), mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 7).rotateX(Math.PI / 2).translate(0, 0, -0.01), wood)); return g; },
    /** a bunch of stalks, from the hand down and up */
    bunch: (n: number, down: number, up: number, spread: number) => { const g = new THREE.Group(), pos: number[] = [], idx: number[] = []; for (let i = 0; i < n; i++) { const a = rnd(i, 221) * 6.283, q = Math.sqrt(rnd(i, 222)), c = Math.cos(a) * q, s = Math.sin(a) * q, w = 0.0055, b = pos.length / 3, l = up * (0.85 + 0.3 * rnd(i, 223)); for (const [y, r, k] of [[-down, 0.05, 1], [0, 0.018, 1], [l * 0.8, spread * 0.7, 1], [l, spread, 2.6]] as const) pos.push(c * r - s * w * k, y, s * r + c * w * k, c * r + s * w * k, y, s * r - c * w * k); for (let j = 0; j < 3; j++) { const k = b + j * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(idx); b.computeVertexNormals(); g.add(mesh(b, straw)); return g; },
    /** the wooden fork: a long handle and five tines; its origin is the butt, it points along +y */
    fork: () => { const g = new THREE.Group(); g.add(mesh(stick(0.017, 1.42), wood)); g.add(mesh(new THREE.BoxGeometry(0.30, 0.028, 0.022).translate(0, 1.42, 0), wood)); for (let i = -2; i <= 2; i++) { const t = new THREE.CatmullRomCurve3([new THREE.Vector3(i * 0.066, 1.40, 0), new THREE.Vector3(i * 0.074, 1.56, 0.012), new THREE.Vector3(i * 0.080, 1.73, 0.060)]); g.add(mesh(new THREE.TubeGeometry(t, 5, 0.0085, 5), wood)); } return g; },
    rake: () => { const g = new THREE.Group(); g.add(mesh(stick(0.016, 1.55), wood), mesh(new THREE.BoxGeometry(0.52, 0.03, 0.03).translate(0, 1.55, 0), wood)); for (let i = -4; i <= 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.10, 5).rotateX(Math.PI / 2).translate(i * 0.06, 1.555, 0.06), wood)); return g; },
    staff: (h: number, crook: boolean) => { const g = new THREE.Group(); g.add(mesh(stick(0.016, h), wood)); if (crook) { const pts = [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = Math.PI * i / 6 * 1.15; return new THREE.Vector3(0, h + 0.075 * Math.sin(a), 0.075 - 0.075 * Math.cos(a)); }); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.013, 6), wood)); } return g; },
    rope: () => mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6).translate(0, 0.5, 0), rope),
  };
}
export async function addHands(stage: Stage, still: boolean, phone: boolean) {
  const kit = await import('./render/cast.ts'), group = new THREE.Group(); group.name = 'People at work (illustrative)'; stage.scene.add(group);
  const std = (name: string, color: string, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ name, color, roughness: 0.85, ...o }); m.userData.noWear = true; return m; };
  const make = tools(std('Worn wood', '#8a6a42'), std('Blade', '#77716a', { roughness: 0.5, metalness: 0.55 }), std('Stalks in hand', '#dcbd70', { side: THREE.DoubleSide }), std('Well rope', '#a08558'));
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), turn = new THREE.Quaternion(), X = new THREE.Vector3();
  const people = await Promise.all(HANDS.map(async (spec, n) => {
    const source = await loadModel(`/models/walkers/${kit.CAST_FILE[spec.cast]}${phone ? '-s' : ''}.glb`), model = clone(source.scene), dressed: Dressed = kit.dressCast(model, spec.cast), o = new THREE.Group(), work = WORK[spec.job];
    o.name = spec.job === 'tend' ? 'The youngest, with the sheep (1 Sam 16:11)' : spec.job === 'watch' ? 'A shepherd who keeps watch (Luke 2:8)' : 'At work (illustrative)'; kit.castShadows(stage, dressed); kit.standUp(model, spec.tall); o.add(model); group.add(o); o.position.set(spec.x, ground(spec.x, spec.z), spec.z); o.rotation.y = spec.yaw;
    const mixer = new THREE.AnimationMixer(model); mixer.clipAction(source.animations.find((c) => c.name === 'idle')!).play(); mixer.setTime(1.1 + n * 1.3);
    const bone = (name: string) => { let b: THREE.Object3D | undefined; model.traverse((x) => { if ((x as THREE.Bone).isBone && new RegExp(`${name}$`).test(x.name)) b ??= x; }); return b!; }, limb = (s: string) => [bone(`${s}Arm`), bone(`${s}ForeArm`), bone(`${s}Hand`)] as const, R = limb('Right'), L = limb('Left'), neck = bone('Neck'), head = bone('Head'), hips = bone('Hips'), chest = bone('Spine2'), hems = [bone('LeftHem'), bone('RightHem')];
    const point = (b: THREE.Object3D, child: THREE.Object3D, to: THREE.Vector3) => { b.getWorldPosition(A); child.getWorldPosition(B).sub(A).normalize(); q.setFromUnitVectors(B, to); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(turn); b.quaternion.copy(turn.invert().multiply(w)); b.updateWorldMatrix(false, true); };
    const tip = (b: THREE.Object3D, by: number, axis: 'x' | 'y' = 'x') => { o.getWorldQuaternion(turn); X.set(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, 0).applyQuaternion(turn); q.setFromAxisAngle(X, by); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(turn); b.quaternion.copy(turn.invert().multiply(w)); b.updateWorldMatrix(false, true); };
    /** shoulder and elbow bend until the palm is at the place */
    const reach = (arm: readonly [THREE.Object3D, THREE.Object3D, THREE.Object3D], local: THREE.Vector3, side: number) => {
      o.localToWorld(T.copy(local)); arm[0].getWorldPosition(A); arm[1].getWorldPosition(B); arm[2].getWorldPosition(C); const a = A.distanceTo(B), b = B.distanceTo(C); o.getWorldQuaternion(turn); pole.set(side * 0.70, -0.45, -0.45).applyQuaternion(turn);
      dir.subVectors(T, A); T.addScaledVector(dir.normalize(), -0.085); dir.subVectors(T, A); const d = Math.min(dir.length(), (a + b) * 0.985); dir.normalize(); const along = (a * a + d * d - b * b) / (2 * d); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      C.copy(dir).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along))).normalize(); point(arm[0], arm[1], C); arm[1].getWorldPosition(B); C.subVectors(T, B).normalize(); point(arm[1], arm[2], C);
    };
    const right = new THREE.Vector3(), left = new THREE.Vector3(), next = new THREE.Vector3(), place = (out: THREE.Vector3, l: readonly At[], t: number) => { const u = t / work.beat, i = Math.floor(u), k = THREE.MathUtils.smoothstep(u - i, 0.08, 0.92); return out.set(...l[((i % l.length) + l.length) % l.length]!).lerp(next.set(...l[(((i + 1) % l.length) + l.length) % l.length]!), k); };
    const held: THREE.Object3D[] = [], hold = (x: THREE.Object3D) => { held.push(x); o.add(x); return x; }, job = spec.job;
    const sickle = job === 'reap' ? hold(make.sickle()) : null, bunch = job === 'reap' ? hold(make.bunch(phone ? 26 : 54, 0.46, 0.42, 0.13)) : job === 'glean' ? hold(make.bunch(phone ? 18 : 38, 0.22, 0.42, 0.10)) : null, pole1 = job === 'toss' ? hold(make.fork()) : job === 'sweep' ? hold(make.rake()) : null, ear = job === 'glean' ? hold(make.bunch(4, 0.18, 0.22, 0.02)) : null;
    if (job === 'tend' || job === 'watch') { const s = hold(make.staff(job === 'tend' ? 1.45 : 1.72, job === 'watch')), at = work.right![0]!; s.position.set(at[0] - 0.005, 0, at[2] + 0.02); s.rotation.set(0.02, 0, 0.02); }
    const ropes = job === 'draw' ? [hold(make.rope()), hold(make.rope())] : [], LIP = new THREE.Vector3(0.0, 0.80, 0.86), DEEP = new THREE.Vector3(0.0, -2.4, 1.02), span = (x: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { x.position.copy(a); C.subVectors(b, a); x.scale.set(1, C.length(), 1); x.quaternion.setFromUnitVectors(UP, C.normalize()); };
    const lean0 = hips.position.clone(), F = new THREE.Vector3(), G = new THREE.Vector3();
    const pose = (t: number) => {
      const beat = t + n * 0.83; let bow = work.bow + work.sway * Math.sin(beat * (job === 'glean' ? 1.1 : 1.6)), twist = 0;
      if (job === 'toss') { // dig, lift, throw up and to the side, let it blow
        const p = (beat / 2.5 % 1 + 1) % 1, s = THREE.MathUtils.smoothstep, up = s(p, 0.22, 0.44) - s(p, 0.66, 0.98), e = s(p, 0.30, 0.46) * (1 - s(p, 0.5, 0.7)); bow = 30 - 27 * up; twist = 0.10 * Math.sin(p * 6.283);
        F.set(0.20 - 0.10 * up, 0.94 - 0.06 * up, 0.16); const pitch = (118 - 66 * up - 18 * e) * D; G.set(-0.16 + 0.05 * up, Math.cos(pitch), Math.sin(pitch)).normalize(); pole1!.position.copy(F).addScaledVector(G, -0.12); pole1!.quaternion.setFromUnitVectors(UP, G); right.copy(F).addScaledVector(G, 0.58); left.copy(F);
      } else if (job === 'sweep') { const k = 0.5 + 0.5 * Math.sin(beat * 1.9), pitch = (122 - 8 * k) * D; F.set(0.18, 1.16 - 0.02 * k, 0.02 + 0.26 * k - 0.10); G.set(-0.14, Math.cos(pitch), Math.sin(pitch)).normalize(); pole1!.position.copy(F).addScaledVector(G, -0.10); pole1!.quaternion.setFromUnitVectors(UP, G); right.copy(F).addScaledVector(G, 0.50); left.copy(F); }
      else { if (work.right) place(right, work.right, beat); if (work.left) place(left, work.left, beat); }
      o.updateWorldMatrix(true, true);
      if (bow > 1) { const a = bow * D; hips.position.copy(lean0); tip(hips, a * 0.42); for (const h of hems) if (h) tip(h, -a * 0.42); tip(chest, a * 0.60); if (twist) tip(chest, twist, 'y'); tip(neck, -a * 0.28); tip(head, -a * 0.18); o.updateWorldMatrix(true, true); }
      tip(neck, work.nod * 0.45); tip(head, work.nod * 0.6);
      if (work.left || pole1) reach(L, left, 1); if (work.right || pole1) reach(R, right, -1);
      if (sickle) { sickle.position.copy(right); sickle.rotation.set(0.12, -0.5 + 1.1 * (right.x + 0.44) / 0.64, 0.2); } if (bunch) { bunch.position.copy(left); bunch.rotation.set(job === 'reap' ? 0.34 : 0.95, 0, job === 'reap' ? 0.05 : -0.5); } if (ear) { ear.position.copy(right); ear.rotation.set(0.5, 0.4, 0.3); }
      if (ropes.length) { const hi = right.y > left.y ? right : left, lo = hi === right ? left : right; F.copy(hi); span(ropes[0]!, F, LIP); G.copy(LIP).add(A.set(0, -0.01, 0)); span(ropes[1]!, LIP, DEEP); void lo; }
    };
    o.traverse((x) => { x.userData.dynamic = true; }); return { o, spec, model, mixer, dressed, pose, level: 0, clock: 3 + n * 2.3, n };
  }));
  const eye = new THREE.Vector3(), at = new THREE.Vector3(); let before = -1, now: WalkState = 'harvest';
  for (const m of people) m.pose(0.4);
  // what the forks throw: the grain falls where the heap is, the chaff goes with the wind
  const THROWS = people.filter((m) => m.spec.job === 'toss'), each = phone ? 260 : 620, grainAt = { value: 0 }, air = (() => {
    const from: number[] = [], toward: number[] = [], seed: number[] = []; THROWS.forEach((m) => { const s = Math.sin(m.spec.yaw), c = Math.cos(m.spec.yaw), y = m.o.position.y; for (let i = 0; i < each; i++) { from.push(m.spec.x + 1.0 * s, y + 2.15, m.spec.z + 1.0 * c); toward.push(s, m.n * 0.83, c); seed.push(rnd(i, 281), rnd(i, 282), rnd(i, 283), i / each); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(from, 3)); g.setAttribute('toward', new THREE.Float32BufferAttribute(toward, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ name: 'Grain and chaff in the air', uniforms: { at: grainAt }, transparent: true, depthWrite: false, vertexShader: /* glsl */`
      attribute vec3 toward; attribute vec4 seed; uniform float at; varying vec4 tint;
      void main() { float cyc = (at + toward.y) / 2.5, chaff = step(0.45, seed.w), age = fract(cyc - 0.41 - 0.05 * seed.x) * 2.5; vec3 p = position, r = seed.xyz - 0.5;
        float up = 1.7 + 0.9 * seed.y, drop = chaff > 0.5 ? 1.5 * (1.0 - exp(-3.0 * age)) * 0.5 - 0.42 * age : up * age - 4.9 * age * age;
        p += vec3(toward.x, 0.0, toward.z) * (0.45 + 0.5 * seed.x) * min(age, 0.9) * (1.0 - 0.5 * chaff) + r * (0.24 + (0.5 + chaff) * 0.5 * age); p.y += drop; p += vec3(0.95, 0.0, -0.22) * chaff * (0.5 + 0.8 * seed.y) * age * (0.6 + 0.5 * age);
        float low = step(position.y - 2.05, p.y), fade = chaff > 0.5 ? smoothstep(2.3, 0.9, age) * 0.7 : 1.0; tint = vec4(mix(vec3(1.05, 0.62, 0.20), vec3(1.35, 1.05, 0.62), chaff) * (0.75 + 0.5 * seed.z), low * fade * smoothstep(0.0, 0.05, age));
        vec4 e = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = clamp((chaff > 0.5 ? 0.024 : 0.013) * projectionMatrix[1][1] * ${(innerHeight * Math.min(2, devicePixelRatio) / 2).toFixed(1)} / -e.z, 1.5, 9.0); }`, fragmentShader: 'varying vec4 tint; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5 || tint.a < 0.01) discard; gl_FragColor = vec4(tint.rgb, tint.a * smoothstep(0.5, 0.3, d)); }' }));
    p.name = 'Grain and chaff from the forks'; p.frustumCulled = false; p.userData = { noCast: true, dynamic: true, bakeIgnore: true }; return p; })();
  stage.scene.add(air); stage.addDynamic(air);
  stage.addDynamic(group);
  return { group, people, set(s: WalkState) { now = s; air.visible = s === 'evening'; for (const m of people) m.o.visible = m.spec.when === s; }, update(t: number, camera: THREE.Camera) {
    const dt = before < 0 ? 0 : Math.max(0, Math.min(0.1, t - before)); before = t; grainAt.value = still ? 1.3 : t; camera.getWorldPosition(eye); const half = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)) / 0.47;
    for (const m of people) { const d = m.o.getWorldPosition(at).distanceTo(eye); m.o.visible = m.spec.when === now && d < 110; if (!m.o.visible) continue; const level = kit.castLevel(d * half, phone, m.level); if (level !== m.level) kit.showLevel(m.dressed, m.level = level); if (!still && d < 34) { m.clock += dt; m.mixer.update(dt); m.dressed.lid.value = kit.blink(m.clock, m.n); kit.flowOn(m.dressed.flow, m.clock, m.n, dt, 0, 0, 0, false); m.pose(t); } }
  } };
}
