// The few whose hands are at work near the visitor: two mend a net, one counts at the toll table, one sorts olives, one lays a scroll on the table in the
// hall, and two boatmen stand in the boat at evening. They are the site's own close-up people; each arm is bent at shoulder and elbow until the
// hand is at the thing it handles. They are villagers and boatmen: nobody here stands for a person named in Scripture.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Stage } from './render/stage.ts';
import type { CastName, Dressed } from './render/cast.ts';
import { loadModel } from './render/life.ts';
import { VILLAGERS } from './capernaum-plan.ts';

type At = readonly [number, number, number];
/** where a hand goes (the man's own right is −x, up y, forward z), as a loop of places with a pause at each */
interface Work { right: readonly At[]; left: readonly At[]; beat: number; nod: number; tool?: 'needle' | 'coin' }
const WORK: Record<'mend' | 'count' | 'sort' | 'lay' | 'mast' | 'bow', Work> = {
  mend: { right: [[-0.05, 1.17, 0.36], [-0.10, 1.24, 0.25], [-0.20, 1.20, 0.26], [-0.07, 1.10, 0.36]], left: [[0.10, 1.17, 0.38], [0.10, 1.18, 0.37]], beat: 0.85, nod: 0.40, tool: 'needle' },
  count: { right: [[-0.10, 1.00, 0.40], [-0.10, 1.10, 0.36], [0.10, 1.11, 0.40], [0.12, 1.01, 0.42]], left: [[0.24, 1.01, 0.40], [0.24, 1.015, 0.39]], beat: 0.95, nod: 0.38, tool: 'coin' },
  sort: { right: [[-0.11, 0.97, 0.44], [-0.05, 1.01, 0.47], [-0.16, 0.985, 0.40]], left: [[0.14, 0.98, 0.42], [0.07, 0.97, 0.47], [0.12, 1.02, 0.44]], beat: 0.7, nod: 0.45 },
  lay: { right: [[-0.17, 1.21, 0.50], [-0.16, 1.22, 0.49]], left: [[0.20, 1.21, 0.50], [0.20, 1.215, 0.51]], beat: 2.6, nod: 0.36 },
  mast: { right: [[-0.02, 1.42, 0.40], [-0.02, 1.38, 0.39]], left: [[0.03, 1.14, 0.40], [0.03, 1.12, 0.40]], beat: 2.2, nod: -0.06 },
  bow: { right: [[-0.06, 1.53, 0.44], [-0.05, 1.52, 0.44]], left: [[0.17, 0.98, 0.20], [0.17, 0.97, 0.21]], beat: 2.8, nod: 0.02 },
};
const CREW: Partial<Record<number, CastName>> = { 0: 'smith', 1: 'mason', 2: 'father', 5: 'smith', 6: 'mason' };
export async function addHands(stage: Stage, boat: THREE.Object3D, still: boolean, phone: boolean) {
  const kit = await import('./render/cast.ts'), group = new THREE.Group(); group.name = 'Villagers at work and boatmen (illustrative)'; stage.scene.add(group);
  const spots: { job: keyof typeof WORK; cast: CastName; tall: number; at: At; yaw: number; on: THREE.Object3D }[] = [];
  VILLAGERS.forEach(([x, z, yaw, job], i) => { const cast = CREW[i]; if (cast && job in WORK) spots.push({ job: job as 'mend', cast, tall: 1.68 + 0.05 * (i % 3), at: [x, 0, z], yaw, on: group }); });
  spots.push({ job: 'mast', cast: 'young', tall: 1.70, at: [0.13, 0.07, 0.03], yaw: Math.PI / 2, on: boat }, { job: 'bow', cast: 'smith', tall: 1.72, at: [2.72, 0.07, 0], yaw: Math.PI / 2, on: boat });
  const wood = new THREE.MeshStandardMaterial({ name: 'Netting needle', color: '#c29b5f', roughness: 0.8 }), silver = new THREE.MeshStandardMaterial({ name: 'Coin in hand', color: '#aaa69c', roughness: 0.45, metalness: 0.6 });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), turn = new THREE.Quaternion(), X = new THREE.Vector3();
  const men = await Promise.all(spots.map(async (spec, n) => {
    const source = await loadModel(`/models/walkers/${kit.CAST_FILE[spec.cast]}${phone ? '-s' : ''}.glb`), model = clone(source.scene), dressed: Dressed = kit.dressCast(model, spec.cast), o = new THREE.Group(); o.name = spec.on === boat ? 'A boatman (illustrative)' : 'A villager at work (illustrative)'; kit.castShadows(stage, dressed); kit.standUp(model, spec.tall); o.add(model); spec.on.add(o); o.position.set(...spec.at); o.rotation.y = spec.yaw;
    const mixer = new THREE.AnimationMixer(model); mixer.clipAction(source.animations.find((c) => c.name === 'idle')!).play(); mixer.setTime(1.1 + n * 1.3);
    const bone = (name: string) => { let b: THREE.Object3D | undefined; model.traverse((x) => { if ((x as THREE.Bone).isBone && new RegExp(`${name}$`).test(x.name)) b ??= x; }); return b!; }, limb = (s: string) => [bone(`${s}Arm`), bone(`${s}ForeArm`), bone(`${s}Hand`)] as const, R = limb('Right'), L = limb('Left'), neck = bone('Neck'), head = bone('Head'), work = WORK[spec.job];
    let tool: THREE.Mesh | undefined; if (work.tool) { tool = new THREE.Mesh(work.tool === 'needle' ? new THREE.CapsuleGeometry(0.006, 0.17, 2, 6).scale(1.5, 1, 0.5) : new THREE.CylinderGeometry(0.0125, 0.0125, 0.0035, 10), work.tool === 'needle' ? wood : silver); tool.castShadow = true; o.add(tool); }
    const point = (b: THREE.Object3D, child: THREE.Object3D, to: THREE.Vector3) => { b.getWorldPosition(A); child.getWorldPosition(B).sub(A).normalize(); q.setFromUnitVectors(B, to); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(turn); b.quaternion.copy(turn.invert().multiply(w)); b.updateWorldMatrix(false, true); };
    const tip = (b: THREE.Object3D, by: number) => { o.getWorldQuaternion(turn); X.set(1, 0, 0).applyQuaternion(turn); q.setFromAxisAngle(X, by); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(turn); b.quaternion.copy(turn.invert().multiply(w)); b.updateWorldMatrix(false, true); };
    /** shoulder and elbow bend until the palm is at the place */
    const reach = (arm: readonly [THREE.Object3D, THREE.Object3D, THREE.Object3D], local: THREE.Vector3, side: number) => {
      o.localToWorld(T.copy(local)); arm[0].getWorldPosition(A); arm[1].getWorldPosition(B); arm[2].getWorldPosition(C); const a = A.distanceTo(B), b = B.distanceTo(C); o.getWorldQuaternion(turn); pole.set(side * 0.62, -0.72, -0.30).applyQuaternion(turn);
      dir.subVectors(T, A); T.addScaledVector(dir.normalize(), -0.085); dir.subVectors(T, A); const d = Math.min(dir.length(), (a + b) * 0.985); dir.normalize(); const along = (a * a + d * d - b * b) / (2 * d); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      C.copy(dir).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along))).normalize(); point(arm[0], arm[1], C); arm[1].getWorldPosition(B); C.subVectors(T, B).normalize(); point(arm[1], arm[2], C);
    };
    const hand = new THREE.Vector3(), next = new THREE.Vector3(), place = (l: readonly At[], t: number) => { const u = t / work.beat, i = Math.floor(u), k = THREE.MathUtils.smoothstep(u - i, 0.12, 0.88); return hand.set(...l[((i % l.length) + l.length) % l.length]!).lerp(next.set(...l[(((i + 1) % l.length) + l.length) % l.length]!), k); };
    const pose = (t: number) => { o.updateWorldMatrix(true, true); tip(neck, work.nod * 0.45); tip(head, work.nod * 0.6); reach(L, place(work.left, t * 0.8 + n), 1); reach(R, place(work.right, t + n * 0.37), -1); if (tool) { tool.position.copy(hand); if (work.tool === 'needle') { tool.position.z += 0.03; tool.rotation.set(1.0, 0.3, 0.9); } } };
    o.traverse((x) => { x.userData.dynamic = true; }); return { o, model, mixer, dressed, pose, level: 0, clock: 3 + n * 2.3, n };
  }));
  const eye = new THREE.Vector3(), at = new THREE.Vector3(); let before = -1;
  for (const m of men) m.pose(0);
  stage.addDynamic(group);
  return { group, men, update(t: number, camera: THREE.Camera) {
    const dt = before < 0 ? 0 : Math.max(0, Math.min(0.1, t - before)); before = t; camera.getWorldPosition(eye); const half = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)) / 0.47;
    for (const m of men) { const d = m.o.getWorldPosition(at).distanceTo(eye); m.o.visible = d < 90; if (d >= 90) continue; const level = kit.castLevel(d * half, phone, m.level); if (level !== m.level) kit.showLevel(m.dressed, m.level = level); if (!still && d < 28) { m.clock += dt; m.mixer.update(dt); m.dressed.lid.value = kit.blink(m.clock, m.n); kit.flowOn(m.dressed.flow, m.clock, m.n, dt, 0, 0, 0, false); m.pose(t); } }
  } };
}
