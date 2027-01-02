// The few whose hands are at work near the visitor: three reap and one gathers, men carry baskets up the stair and two empty them into the silos, a scribe
// counts, and in the lean years one measures grain into a sack that a woman holds; shepherds stand with their flocks. They are the site's own close-up people,
// bent at hip and chest, each arm turned at shoulder and elbow until the hand is at its thing. Men of Egypt are shaven (Gen 41:14) and wear pale linen. Nobody
// here is named, and none of them is Joseph.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Stage } from './render/stage.ts';
import type { CastName, Dressed } from './render/cast.ts';
import { loadModel } from './render/life.ts';
import { Bag, type shipStuffs } from './voyage-kit.ts';
import { rnd } from './voyage-plan.ts';
import { basketOn } from './egypt-kit.ts';
import { ground, HANDS, type Job, ROUND, type WalkState } from './egypt-plan.ts';

type At = readonly [number, number, number];
/** right is −x, up y, forward z. `bow`: how far the back leans (degrees); a hand's way is a loop of places, `beat` seconds each */
interface Work { bow: number; sway: number; nod: number; beat: number; right?: readonly At[]; left?: readonly At[] }
const WORK: Record<Job, Work> = {
  reap: { bow: 50, sway: 5, nod: 0.10, beat: 0.62, left: [[0.16, 0.66, 0.66], [0.14, 0.64, 0.70], [0.17, 0.67, 0.62], [0.16, 0.65, 0.64]], right: [[-0.44, 0.44, 0.46], [-0.20, 0.31, 0.84], [0.20, 0.34, 0.74], [-0.14, 0.48, 0.46]] },
  gather: { bow: 58, sway: 7, nod: 0.05, beat: 0.95, left: [[0.26, 0.70, 0.42], [0.25, 0.71, 0.43]], right: [[-0.16, 0.18, 0.70], [-0.05, 0.15, 0.80], [0.08, 0.60, 0.56], [-0.10, 0.34, 0.66]] },
  scoop: { bow: 40, sway: 4, nod: 0.12, beat: 0.9, right: [[-0.06, 0.52, 0.66], [0.02, 0.46, 0.80], [0.06, 0.84, 0.56], [0.40, 0.92, 0.42], [0.42, 0.90, 0.40], [0.10, 0.86, 0.48]], left: [[0.34, 0.80, 0.34], [0.34, 0.80, 0.34]] },
  hold: { bow: 16, sway: 1.5, nod: 0.22, beat: 2, right: [[-0.19, 0.80, 0.42], [-0.19, 0.81, 0.42]], left: [[0.19, 0.80, 0.42], [0.19, 0.81, 0.42]] },
  write: { bow: 4, sway: 1, nod: 0.34, beat: 0.42, left: [[0.15, 1.05, 0.30], [0.15, 1.052, 0.30]], right: [[-0.09, 1.15, 0.33], [-0.03, 1.15, 0.345], [0.02, 1.15, 0.335], [-0.06, 1.13, 0.325], [0.0, 1.13, 0.33], [-0.11, 1.16, 0.31]] },
  tend: { bow: 0, sway: 0, nod: 0.05, beat: 3, right: [[-0.27, 1.10, 0.26], [-0.27, 1.105, 0.26]] },
  pour: { bow: 8, sway: 0, nod: 0.16, beat: 1 }, haul: { bow: 0, sway: 0, nod: 0.02, beat: 1 },
};
const D = Math.PI / 180, LINEN = [['#dcd3bd', '#c4b596', '#a88f68', '#d2c7ae', '#ffffff', '#a88f68'], ['#cfc4aa', '#b5a482', '#8f7247', '#cabd9f', '#ffffff', '#8f7247'], ['#e0d9c6', '#cbbd9f', '#96805a', '#d9cfb8', '#ffffff', '#96805a']];
/** the way of those who carry, and how far along it each corner lies */
const WAY = ROUND.map(([x, y, z]) => new THREE.Vector3(x, y, z)), RUN = WAY.map(() => 0); for (let i = 1; i < WAY.length; i++) RUN[i] = RUN[i - 1]! + WAY[i]!.distanceTo(WAY[i - 1]!); const WHOLE = RUN.at(-1)! + WAY.at(-1)!.distanceTo(WAY[0]!), UNLOAD = RUN[6]!;
const along = (d: number, out: THREE.Vector3) => { d = ((d % WHOLE) + WHOLE) % WHOLE; let i = 0; while (i < RUN.length - 1 && RUN[i + 1]! < d) i++; const a = WAY[i]!, b = WAY[(i + 1) % WAY.length]!, e = (RUN[i + 1] ?? WHOLE) - RUN[i]!; return out.lerpVectors(a, b, (d - RUN[i]!) / e); };

export async function addHands(stage: Stage, still: boolean, phone: boolean, stuffs: ReturnType<typeof shipStuffs>) {
  const kit = await import('./render/cast.ts'), group = new THREE.Group(); group.name = 'People at work (illustrative)'; stage.scene.add(group);
  const std = (name: string, color: string, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ name, color, roughness: 0.85, ...o }); m.userData.noWear = true; return m; }, mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
  const wood = std('Worn wood', '#8a6a42'), flint = std('Flint edge', '#b9ad97', { roughness: 0.45 }), straw = std('Stalks in hand', '#d3ab55', { side: THREE.DoubleSide }), page = std('Writing board', '#ddd2b6'), cloth = std('Sack in hand', '#ae9265', { side: THREE.DoubleSide }), corn = std('Grain that falls', '#cf9f47', { roughness: 0.9 });
  const basket = (full: boolean) => { const b = new Bag(); basketOn(b, 0, 0, 0, 0.27, phone, full ? '#c99f4f' : undefined); return b.join('A basket', stuffs); };
  const make = {
    /** a sickle of bent wood, its edge set with flints */
    sickle: () => { const g = new THREE.Group(), pts: THREE.Vector3[] = [], edge: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) { const a = -0.5 + 2.5 * i / 10, p = new THREE.Vector3(0.14 - 0.14 * Math.cos(a), 0, 0.10 + 0.15 * Math.sin(a) + 0.05 * i / 10); pts.push(p); if (i > 1) edge.push(p.clone().add(new THREE.Vector3(0.012, 0, -0.012))); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.014, 5), wood), mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 12, 0.009, 4).scale(1, 0.4, 1), flint), mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.15, 7).rotateX(Math.PI / 2).translate(0, 0, -0.01), wood)); return g; },
    bunch: (n: number, down: number, up: number, spread: number) => { const pos: number[] = [], idx: number[] = []; for (let i = 0; i < n; i++) { const a = rnd(i, 221) * 6.283, q = Math.sqrt(rnd(i, 222)), c = Math.cos(a) * q, s = Math.sin(a) * q, w = 0.0055, b = pos.length / 3, l = up * (0.85 + 0.3 * rnd(i, 223)); for (const [y, r, k] of [[-down, 0.05, 1], [0, 0.018, 1], [l * 0.8, spread * 0.7, 1], [l, spread, 2.8]] as const) pos.push(c * r - s * w * k, y, s * r + c * w * k, c * r + s * w * k, y, s * r - c * w * k); for (let j = 0; j < 3; j++) { const k = b + j * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return mesh(g, straw); },
    staff: (h: number) => mesh(new THREE.CylinderGeometry(0.014, 0.018, h, 7).translate(0, h / 2, 0), wood),
    /** a board whitened for writing, and the reed pen */
    board: () => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.24, 0.012, 0.34).translate(-0.10, 0.01, 0.02), page)); const ink = std('Ink', '#3a2a1c'); for (let i = 0; i < 6; i++) { const w = 0.10 + 0.07 * rnd(i, 611); g.add(mesh(new THREE.BoxGeometry(w, 0.001, 0.007).translate(-0.02 - w / 2, 0.0172, 0.13 - i * 0.038), ink)); } return g; }, pen: () => mesh(new THREE.CylinderGeometry(0.0035, 0.002, 0.17, 5).translate(0, 0.055, 0).rotateX(0.5), wood),
    /** a small tub for measuring */
    tub: () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.16, 14, 1, true), std('Measure', '#8d6a3f', { side: THREE.DoubleSide })), mesh(new THREE.CircleGeometry(0.09, 14).rotateX(-Math.PI / 2).translate(0, 0.05, 0), corn), mesh(new THREE.CircleGeometry(0.085, 14).rotateX(Math.PI / 2).translate(0, -0.075, 0), wood)); return g; },
    /** a sack that stands open and is half full */
    open: () => { const g = new THREE.Group(), pts = [[0.0, 0.0], [0.17, 0.0], [0.215, 0.07], [0.225, 0.22], [0.205, 0.40], [0.185, 0.56], [0.195, 0.70], [0.20, 0.77]].map(([r, y]) => new THREE.Vector2(r, y)), l = new THREE.LatheGeometry(pts, phone ? 14 : 24), p = l.attributes.position!; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.06 * Math.sin(a * 5 + y * 9) * Math.min(1, y * 3) + 0.03 * Math.sin(a * 11); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.86); } l.computeVertexNormals(); g.add(mesh(l, cloth), mesh(new THREE.CircleGeometry(0.17, 16).rotateX(-Math.PI / 2).translate(0, 0.52, 0), corn)); return g; },
    stream: () => mesh(new THREE.CylinderGeometry(0.035, 0.085, 1, 8, 1, true).translate(0, -0.5, 0), corn),
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), turn = new THREE.Quaternion(), X = new THREE.Vector3();
  const looks = kit.LOOKS as Record<string, (typeof kit.LOOKS)['young']>;
  const people = await Promise.all(HANDS.map(async (spec, n) => {
    const source = await loadModel(`/models/walkers/${kit.CAST_FILE[spec.cast]}${phone ? '-s' : ''}.glb`), model = clone(source.scene); let as: string = spec.cast;
    if (spec.linen) { as = `${spec.cast}-linen-${n % 3}`; const own = looks[spec.cast]!; looks[as] ??= { ...own, dye: LINEN[n % 3]!, stubble: 0.22 * Math.min(1, own.stubble), tone: own.tone }; }
    const dressed: Dressed = kit.dressCast(model, as as CastName), o = new THREE.Group(), work = WORK[spec.job], job = spec.job;
    if (spec.linen) for (let i = dressed.length; i-- > 0;) { const m = dressed[i]!.mesh; if (m.name === 'beard' || m.name === 'wisps') { m.removeFromParent(); dressed.splice(i, 1); } }
    o.name = 'At work (illustrative)'; kit.castShadows(stage, dressed); kit.standUp(model, spec.tall); o.add(model); group.add(o); o.position.set(spec.x, spec.y ?? ground(spec.x, spec.z), spec.z); o.rotation.y = spec.yaw;
    const mixer = new THREE.AnimationMixer(model), clip = source.animations.find((c) => c.name === (job === 'haul' ? 'walk' : 'idle'))!; mixer.clipAction(clip).play(); mixer.setTime(1.1 + n * 1.3);
    const bone = (name: string) => { let b: THREE.Object3D | undefined; model.traverse((x) => { if ((x as THREE.Bone).isBone && new RegExp(`${name}$`).test(x.name)) b ??= x; }); return b!; }, limb = (s: string) => [bone(`${s}Arm`), bone(`${s}ForeArm`), bone(`${s}Hand`)] as const, R = limb('Right'), L = limb('Left'), neck = bone('Neck'), head = bone('Head'), hips = bone('Hips'), chest = bone('Spine2'), hems = [bone('LeftHem'), bone('RightHem')];
    const point = (b: THREE.Object3D, child: THREE.Object3D, to: THREE.Vector3) => { b.getWorldPosition(A); child.getWorldPosition(B).sub(A).normalize(); q.setFromUnitVectors(B, to); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(turn); b.quaternion.copy(turn.invert().multiply(w)); b.updateWorldMatrix(false, true); };
    const tip = (b: THREE.Object3D, by: number, axis: 'x' | 'y' = 'x') => { o.getWorldQuaternion(turn); X.set(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, 0).applyQuaternion(turn); q.setFromAxisAngle(X, by); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(turn); b.quaternion.copy(turn.invert().multiply(w)); b.updateWorldMatrix(false, true); };
    /** shoulder and elbow bend until the palm is at the place */
    const reach = (arm: readonly [THREE.Object3D, THREE.Object3D, THREE.Object3D], local: THREE.Vector3, side: number, out = 0.70) => {
      o.localToWorld(T.copy(local)); arm[0].getWorldPosition(A); arm[1].getWorldPosition(B); arm[2].getWorldPosition(C); const a = A.distanceTo(B), b = B.distanceTo(C); o.getWorldQuaternion(turn); pole.set(side * out, -0.45, -0.45).applyQuaternion(turn);
      dir.subVectors(T, A); T.addScaledVector(dir.normalize(), -0.085); dir.subVectors(T, A); const d = Math.min(dir.length(), (a + b) * 0.985); dir.normalize(); const far = (a * a + d * d - b * b) / (2 * d); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      C.copy(dir).multiplyScalar(far).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - far * far))).normalize(); point(arm[0], arm[1], C); arm[1].getWorldPosition(B); C.subVectors(T, B).normalize(); point(arm[1], arm[2], C);
    };
    const right = new THREE.Vector3(), left = new THREE.Vector3(), next = new THREE.Vector3(), place = (out: THREE.Vector3, l: readonly At[], t: number) => { const u = t / work.beat, i = Math.floor(u), k = THREE.MathUtils.smoothstep(u - i, 0.08, 0.92); return out.set(...l[((i % l.length) + l.length) % l.length]!).lerp(next.set(...l[(((i + 1) % l.length) + l.length) % l.length]!), k); };
    const hold = <O extends THREE.Object3D>(x: O) => { o.add(x); return x; };
    const sickle = job === 'reap' ? hold(make.sickle()) : null, bunch = job === 'reap' ? hold(make.bunch(phone ? 26 : 54, 0.46, 0.42, 0.13)) : job === 'gather' ? hold(make.bunch(phone ? 18 : 38, 0.22, 0.42, 0.10)) : null, ear = job === 'gather' ? hold(make.bunch(4, 0.18, 0.22, 0.02)) : null;
    const full = job === 'pour' || job === 'haul' ? hold(basket(true)) : null, bare = job === 'pour' || job === 'haul' ? hold(basket(false)) : null, stream = job === 'pour' ? hold(make.stream()) : null, board = job === 'write' ? hold(make.board()) : null, pen = job === 'write' ? hold(make.pen()) : null, tub = job === 'scoop' ? hold(make.tub()) : null;
    if (job === 'hold') { const s = hold(make.open()); s.position.set(0, 0, 0.44); } if (job === 'tend') { const s = hold(make.staff(1.62)), at = work.right![0]!; s.position.set(at[0] - 0.005, 0, at[2] + 0.02); s.rotation.set(0.02, 0, 0.02); }
    const lean0 = hips.position.clone(), here = new THREE.Vector3(), there = new THREE.Vector3(), ss = THREE.MathUtils.smoothstep, PACE = 0.72;
    const pose = (t: number) => {
      const beat = t + n * 0.83; let bow = work.bow + work.sway * Math.sin(beat * (job === 'gather' ? 1.1 : 1.6)), twist = 0, up = 0;
      if (job === 'haul') { // on his round with a full basket on the shoulder, and back with an empty one in his hand
        const d = (spec.at! * WHOLE + t * PACE) % WHOLE; along(d, here); along(d + 0.45, there); along(d - 0.45, A); o.position.copy(here); const y = Math.atan2(there.x - A.x, there.z - A.z); o.rotation.y = y; const loaded = d < UNLOAD; full!.visible = loaded; bare!.visible = !loaded;
        if (loaded) { full!.position.set(-0.27, spec.tall * 0.868, 0.0); full!.rotation.set(0.05, 0, 0.10); right.set(-0.47, spec.tall * 0.90, 0.16); } else { bare!.position.set(-0.36, 0.68, 0.06); bare!.rotation.set(0, 0, 1.25); right.set(-0.27, 0.86, 0.08); } bow = loaded ? 5 : 1;
      } else if (job === 'pour') { // takes a basket up from the floor beside him, tips it into the window, lets it run out, and sets it down
        const p = (beat / 7.5 % 1 + 1) % 1, take = ss(p, 0.02, 0.16), tipIn = ss(p, 0.22, 0.36), back = ss(p, 0.66, 0.80), low = 1 - take + ss(p, 0.82, 0.96); up = Math.min(1, low); const k = tipIn - back, grain = p > 0.14 && p < 0.44; bow = 10 + 40 * up + 6 * k; twist = -0.55 * up;
        const cx = -0.34 * up, cy = THREE.MathUtils.lerp(0.98 + 0.08 * k, 0.34, up), cz = THREE.MathUtils.lerp(0.42 + 0.20 * k, 0.46, up), tiltA = 1.25 * k; full!.visible = grain; bare!.visible = !grain; for (const b of [full!, bare!]) { b.position.set(cx, cy, cz); b.rotation.set(tiltA, 0, 0); } const r = 0.25; right.set(cx - r, cy + 0.16, cz); left.set(cx + r, cy + 0.16, cz);
        const run = ss(p, 0.30, 0.36) * (1 - ss(p, 0.56, 0.62)); stream!.visible = run > 0.02; stream!.scale.set(run, 0.26, run); stream!.position.set(cx, cy + 0.11, cz + 0.27);
      } else { if (work.right) place(right, work.right, beat); if (work.left) place(left, work.left, beat); }
      if (job === 'scoop') { const s = ss(right.x, 0.15, 0.40); twist = 0.30 * s; bow -= 16 * s; tub!.position.copy(right).add(next.set(0.02, -0.03, 0.06)); tub!.rotation.set(0.5 - 0.3 * s, 0, -1.25 * s); }
      o.updateWorldMatrix(true, true);
      if (bow > 1) { const a = bow * D; hips.position.copy(job === 'haul' ? hips.position : lean0); const give = job === 'haul' ? 0.1 : 0.42; tip(hips, a * give); for (const h of hems) if (h) tip(h, -a * give); tip(chest, a * 0.60); if (twist) tip(chest, twist, 'y'); tip(neck, -a * 0.28); tip(head, -a * 0.18); o.updateWorldMatrix(true, true); }
      tip(neck, work.nod * 0.45); tip(head, work.nod * 0.6);
      if (work.left || job === 'pour') reach(L, left, 1); if (work.right || job === 'pour' || job === 'haul') reach(R, right, -1, job === 'haul' ? 1.2 : 0.7);
      if (sickle) { sickle.position.copy(right); sickle.rotation.set(0.12, -0.5 + 1.1 * (right.x + 0.44) / 0.64, 0.2); } if (bunch) { bunch.position.copy(left); bunch.rotation.set(job === 'reap' ? 0.34 : 0.95, 0, job === 'reap' ? 0.05 : -0.5); } if (ear) { ear.position.copy(right); ear.rotation.set(0.5, 0.4, 0.3); }
      if (board) { board.position.copy(left).add(next.set(0.0, 0.035, 0.03)); board.rotation.set(-0.42, 0.10, 0.06); pen!.position.copy(right).add(next.set(0.01, -0.02, 0.03)); }
    };
    o.traverse((x) => { x.userData.dynamic = true; }); return { o, spec, model, mixer, dressed, pose, level: 0, clock: 3 + n * 2.3, n };
  }));
  const eye = new THREE.Vector3(), at = new THREE.Vector3(); let before = -1, now: WalkState = 'plenty';
  for (const m of people) m.pose(0.4);
  stage.addDynamic(group);
  return { group, people, set(s: WalkState) { now = s; for (const m of people) m.o.visible = m.spec.when.includes(s); }, update(t: number, camera: THREE.Camera) {
    const dt = before < 0 ? 0 : Math.max(0, Math.min(0.1, t - before)); before = t; camera.getWorldPosition(eye); const half = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)) / 0.47;
    for (const m of people) { const d = m.o.getWorldPosition(at).distanceTo(eye); m.o.visible = m.spec.when.includes(now) && d < 120; if (!m.o.visible) continue; const level = kit.castLevel(d * half, phone, m.level); if (level !== m.level) kit.showLevel(m.dressed, m.level = level); if (!still && d < (m.spec.job === 'haul' ? 70 : 34)) { m.clock += dt; m.mixer.update(dt * (m.spec.job === 'haul' ? 0.72 : 1)); m.dressed.lid.value = kit.blink(m.clock, m.n); kit.flowOn(m.dressed.flow, m.clock, m.n, dt, 0, m.spec.job === 'haul' ? 0.6 : 0, (m.clock * 0.8) % 1, false); m.pose(t); } }
  } };
}
