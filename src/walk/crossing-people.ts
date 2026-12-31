// Who goes through the sea. Written: men, women and children on foot, a mixed multitude, and flocks and herds (Ex 12:37-38), their dough in
// kneading bowls on their shoulders (12:34); Moses with his hand and staff over the sea (14:16, 21). How many stand here is a small part of
// them all, and who they are is not said, but for Moses, who is seen from behind. No figure is said to be God or his messenger.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Stage } from './render/stage.ts';
import type { CastName, Dressed } from './render/cast.ts';
import type { FigureSpec } from './robed-figures.ts';
import { addAnimals, loadModel } from './render/life.ts';
import { libraryMaterial } from './library/materials.ts';
import { RigCrowd } from './rig-crowd.ts';
import { abroad } from './room-to-see.ts';
import { addStanding, figureBoxes, type Standing } from './stop-people.ts';
import { sack } from './crossing-shore.ts';
import { HALF, hills, ground, MOSES, offshore, part, PILLAR, rnd, routeAt } from './crossing-plan.ts';
import type { WalkState } from './crossing-states.ts';

export interface PeopleOptions { floor: (x: number, z: number) => number; /** cameras and what they look over */ clear: (x: number, z: number, room: number) => boolean; tent: (x: number, z: number, room: number) => boolean; still: boolean }
const FROM = -212, TO = 244, LONG = TO - FROM;

export function addCrossingPeople(stage: Stage, o: PeopleOptions) {
  const phone = stage.tier === 'phone', { floor } = o;
  const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z));   // the crowd's yaw: 0 looks along −z
  const crowd = (specs: FigureSpec[], cell: number, name: string) => { const c = new RigCrowd(specs, { unitsPerMetre: 1, phone, keepClear: [], minClear: 0, separation: 0.9, cell, poses: phone ? 2 : 3, animateRadius: 260 }); c.name = name; stage.scene.add(c); stage.addDynamic(c); return c; };
  /** households: two to six who stand together, some of them children */
  const households = (n: number, seed: number, place: (r: (k: number) => number) => [number, number], look: (x: number, z: number, s: number) => [number, number], apart: number): FigureSpec[] => {
    const out: FigureSpec[] = [], mids: [number, number][] = [], bad = (x: number, z: number, room: number) => o.clear(x, z, room) || o.tent(x, z, 4.4) || offshore(x, z) > -5 || hills(x, z) > ground(x, z);
    for (let i = 0; out.length < n && i < n * 40; i++) {
      const at = place((k) => rnd(seed + i, k)); if (bad(at[0], at[1], 1.6) || Math.hypot(at[0] - MOSES.x, at[1] - MOSES.z) < 4.5 || Math.hypot(at[0] - PILLAR.camp.x, at[1] - PILLAR.camp.z) < 24 || mids.some((m) => Math.hypot(m[0] - at[0], m[1] - at[1]) < apart)) continue; mids.push(at);
      const many = 2 + Math.floor(4.4 * rnd(seed + i, 20));
      for (let j = 0; j < many; j++) {
        const s = seed + i * 8 + j, a = j / many * 6.283 + rnd(s, 21), r = 0.55 + 0.17 * many, x = at[0] + Math.cos(a) * r, z = at[1] + Math.sin(a) * r * 0.7, [tx, tz] = look(x, z, s), q = rnd(s, 22); if (bad(x, z, 1)) continue;
        out.push({ x, y: floor(x, z), z, yaw: face(x, z, tx, tz) + 0.5 * (rnd(s, 23) - 0.5), action: rnd(s, 24) < 0.6 ? 'listen' : 'stand', kind: j > 1 && q < 0.45 ? 'child' : j % 2 ? 'woman' : q < 0.3 ? 'elder' : 'man', seed: s });
      }
    }
    return out;
  };
  // evening: they have lifted up their eyes and seen who is coming after them (14:10); most look back, west
  const camp = crowd(households(phone ? 56 : 130, 10000, (r) => [-252 + 116 * r(1), (r(2) < 0.5 ? -1 : 1) * (1.5 + 46 * r(3) ** 1.4)], (x, z, s) => rnd(s >> 3, 30) < 0.66 ? [x - 80, z * 0.4] : [x + Math.cos(s) * 4, z + Math.sin(s) * 4], 6), 50, 'The camp by the sea (illustrative)');
  // the far shore: they have come up, and look back over the sea (14:30–31)
  const shore = crowd(households(phone ? 62 : 150, 30000, (r) => [HALF + 13 + 58 * r(1) ** 1.2, (r(2) - 0.5) * 92], (x, z) => [HALF - 80, z * 0.5], 4.4), 40, 'On the far shore (illustrative)');
  // the way: families side by side, all night long
  const list: FigureSpec[] = [], n = phone ? 152 : 190, KIND: FigureSpec['kind'][] = ['man', 'woman', 'child', 'elder', 'woman', 'man', 'youth', 'woman'];
  for (let i = 0; i < n; i++) {
    const home = Math.floor(i / 4), lane = Math.max(-0.97, Math.min(0.97, (rnd(home, 40) * 2 - 1) * 0.94 + (rnd(i, 41) - 0.5) * 0.30)), path: [number, number, number][] = [];
    for (let x = FROM; x <= TO; x += 4) { const z = part(x, routeAt(x, lane) + 0.45 * Math.sin(x / 19 + home)); path.push([x, floor(x, z), z]); }
    const kind = KIND[(i * 5 + home) % 8];
    list.push({ x: FROM, y: 0, z: 0, yaw: 0, action: 'walk', kind, path, pathAt: ((home + 0.8 * rnd(home, 42)) / (n / 4) * LONG + (rnd(i, 43) - 0.5) * 3.4 + LONG) % LONG, speed: 0.74 + 0.05 * rnd(home, 44), seed: i * 6 + (i % 6), props: kind !== 'child' && i % 7 === 3 ? ['basket'] : i % 13 === 6 ? ['jar'] : undefined });
  }
  const going = crowd(list, 60, 'Israel on dry ground in the midst of the sea (14:22; illustrative)'); going.userData.radius = 300;
  const crowds = [camp, going, shore];

  // people whose robes and feet move, and the beasts: they go along the same way
  interface Goer { o: THREE.Object3D; from: number; lane: number; pace: number; step?: (t: number) => void }
  const goers: Goer[] = [], herd = new THREE.Group(); herd.name = 'Flocks and herds, and people on foot (12:38)'; herd.userData.radius = 300; stage.scene.add(herd); stage.addDynamic(herd);
  const seat = (g: Goer, t: number) => { const x = FROM + ((g.from - FROM + t * g.pace) % LONG + LONG) % LONG, at = (q: number) => part(q, routeAt(q, g.lane) + 0.3 * Math.sin(q / 17 + g.lane * 7)), z = at(x); g.o.position.set(x, floor(x, z), z); g.o.rotation.y = Math.atan2(0.8, at(x + 0.8) - z); g.step?.(t); };
  const cast: { mixer: THREE.AnimationMixer; walk: THREE.AnimationAction | null; dressed: Dressed; level: number; o: THREE.Object3D; n: number; clock: number }[] = [];
  let kit: typeof import('./render/cast.ts') | undefined; const moses = new THREE.Group(); moses.name = 'Moses (14:16, 21)';
  const walkers = (async () => {
    kit = await import('./render/cast.ts'); const { CAST_FILE, castShadows, dressCast, standUp } = kit;
    const who: [CastName, number, number][] = phone
      ? [['father', -25, 0.42], ['woman', -23.6, 0.60], ['young', -14, -0.86], ['mother', 6, -0.80], ['mason', 46, 0.40], ['maid', 60, -0.92], ['elder', 62, -0.82], ['smith', 90, 0.24]]
      : [['father', -25, 0.42], ['woman', -23.6, 0.60], ['young', -14, -0.86], ['maid', -12.6, 0.30], ['mother', 6, -0.70], ['mason', 7.2, -0.88], ['elder', 26, 0.36], ['smith', 46, 0.40], ['maid', 58, -0.92], ['young', 59.5, -0.74], ['woman', 78, 0.30], ['father', 90, 0.24], ['mother', -108, 0.4], ['smith', -106.4, 0.2]];
    const end = phone ? '-s' : '', files = [...new Set([...who.map(([w]) => CAST_FILE[w]), CAST_FILE.elder])], models = new Map(await Promise.all(files.map(async (f) => [f, await loadModel(`/models/walkers/${f}${end}.glb`)] as const)));
    who.forEach(([name, from, lane], i) => {
      const source = models.get(CAST_FILE[name])!, model = clone(source.scene), dressed = dressCast(model, name), person = new THREE.Group(); castShadows(stage, dressed); standUp(model, (/woman|maid|mother/.test(name) ? 1.62 : 1.72) * (0.97 + 0.06 * rnd(i, 60))); person.add(model);
      const mixer = new THREE.AnimationMixer(model), walk = mixer.clipAction(source.animations.find((c) => c.name === 'walk')!); walk.timeScale = 1.35; walk.play(); mixer.setTime(i * 0.37);
      person.traverse((x) => { x.userData.dynamic = true; }); herd.add(person); abroad.push(person); cast.push({ mixer, walk, dressed, level: 0, o: person, n: i, clock: i * 3.1 }); goers.push({ o: person, from, lane, pace: 0.74 });
    });
    // Moses on the shore beside the way in, seen from behind, his staff held out over the sea
    const source = models.get(CAST_FILE.elder)!, model = clone(source.scene), dressed = dressCast(model, 'elder'); castShadows(stage, dressed); standUp(model, 1.76); moses.add(model); moses.position.set(MOSES.x, floor(MOSES.x, MOSES.z), MOSES.z); moses.rotation.y = 1.92;
    const mixer = new THREE.AnimationMixer(model); mixer.clipAction(source.animations.find((c) => c.name === 'idle')!).play(); mixer.setTime(1.4);
    const bone = (name: string) => { let b: THREE.Object3D | undefined; model.traverse((x) => { if ((x as THREE.Bone).isBone && new RegExp(`${name}$`).test(x.name)) b ??= x; }); return b; }, arm = bone('RightArm'), fore = bone('RightForeArm'), hand = bone('RightHand');
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.023, 1.95, 7, 6), libraryMaterial('olive-wood', { tile: 0.3, albedo: '#6f5236', roughness: [0.7, 0.9], name: 'Staff' })), sp = staff.geometry.attributes.position!; for (let i = 0; i < sp.count; i++) { const y = sp.getY(i); sp.setX(i, sp.getX(i) + 0.018 * Math.sin(y * 3.1)); sp.setZ(i, sp.getZ(i) + 0.012 * Math.sin(y * 4.7 + 1)); } staff.geometry.computeVertexNormals(); staff.name = 'The staff of Moses'; staff.castShadow = true; moses.add(staff);
    // the arm is turned in the world, so the pose does not hang on the rig's own axes: out toward the sea, a little above the shoulder
    const A = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), up = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3(0.80, 0.30, -0.50).normalize(), rise = new THREE.Vector3(0.70, 0.62, -0.36).normalize().applyAxisAngle(Y, -moses.rotation.y);
    const aim = (b: THREE.Object3D, child: THREE.Object3D) => { moses.updateWorldMatrix(true, true); b.getWorldPosition(A); child.getWorldPosition(B).sub(A).normalize(); q.setFromUnitVectors(B, out); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(up); b.quaternion.copy(up.invert().multiply(w)); };
    moses.userData.hold = () => { if (!arm || !fore || !hand) return; aim(arm, fore); aim(fore, hand); moses.updateWorldMatrix(true, true); staff.position.copy(moses.worldToLocal(hand.getWorldPosition(A))).addScaledVector(rise, 0.50); staff.quaternion.setFromUnitVectors(Y, rise); };
    moses.userData.hold(); moses.traverse((x) => { x.userData.dynamic = true; }); stage.scene.add(moses); stage.addDynamic(moses); moses.userData.moving = false; cast.push({ mixer, walk: null, dressed, level: 0, o: moses, n: 90, clock: 5 });
  })();
  const cloth = libraryMaterial('linen-cloth', { tile: 0.5, albedo: '#9a8768', roughness: [0.88, 0.97], name: 'Bundles' }), wool = libraryMaterial('goat-hair-cloth', { tile: 0.35, albedo: '#5d4634', roughness: [0.9, 0.97], name: 'Bundles, dark' });
  const beasts = (async () => {
    const add = async (url: string, name: string, height: number, tint: string, tintAmount: number, list: { from: number; lane: number }[], clips: string[], pace: number, extra?: (c: THREE.Object3D, i: number) => ((t: number) => void) | undefined) => {
      const g = await addAnimals(stage, { url, name, height, tint, tintAmount, clips, spots: list.map((s) => ({ x: s.from, z: 0, y: -99, yaw: Math.PI / 2 })) }); stage.dynamics.splice(stage.dynamics.indexOf(g), 1); herd.add(g);
      [...g.children].forEach((c, i) => { abroad.push(c); goers.push({ o: c, ...list[i]!, pace, step: extra?.(c, i) }); });
    };
    const sheep = Array.from({ length: phone ? 12 : 22 }, (_, i) => ({ from: (i < (phone ? 7 : 12) ? 12 : 94) + rnd(i, 70) * 8, lane: -0.78 + (rnd(i, 71) - 0.5) * 0.36 }));
    await Promise.all([
      // the sheep's file has no walk: its legs are swung here, two and two
      add('/walks/assets/oga-sheep.glb', 'The flock', 0.82, '#b9ae9a', 0.7, sheep, ['Idle'], 0.74, (c, i) => {
        const legs: [THREE.Object3D, THREE.Quaternion, number][] = []; c.traverse((b) => { const m = /^(Front|Back)UpLeg\.?([LR])$/.exec(b.name); if (m) legs.push([b, b.quaternion.clone(), (m[1] === 'Front') === (m[2] === 'L') ? 0 : Math.PI]); });
        const q = new THREE.Quaternion(), axis = new THREE.Vector3(1, 0, 0); return (t) => { for (const [b, rest, ph] of legs) b.quaternion.copy(rest).multiply(q.setFromAxisAngle(axis, 0.34 * Math.sin(t * 5.4 + i * 1.7 + ph))); };
      }),
      add('/walks/assets/qt-donkey.glb', 'Donkeys', 1.3, '#8a7a68', 0.2, [{ from: -6, lane: 0.80 }, { from: 55, lane: 0.74 }], ['Walk'], 0.74, (c) => {
        // two bundles over the back and one on top, tied
        const pack = new THREE.Group(), put = (g: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number], s: [number, number, number]) => { const b = new THREE.Mesh(g, m); b.position.set(...at); b.scale.set(...s); b.castShadow = true; pack.add(b); };
        for (const s of [-1, 1]) put(sack(0.27, 3 + s), s > 0 ? cloth : wool, [s * 0.30, 0.78, -0.02], [0.72, 1.05, 1.25]); put(sack(0.24, 9), cloth, [0, 0.975, -0.02], [1.25, 0.5, 1.2]); pack.name = 'Pack'; pack.scale.setScalar(1 / c.scale.x); c.add(pack); return undefined;
      }),
      add('/walks/assets/qt-ox.glb', 'Oxen', 1.45, '#7a5b42', 0.35, [{ from: 32, lane: 0.72 }, { from: 37, lane: 0.90 }], ['Walk'], 0.74),
    ]);
  })();

  // the ones near a camera who stand
  const near = async (list: [number, number, number, number, Standing['name']][]) => { const g = await addStanding(stage, list.map(([x, z, tx, tz, name]) => ({ x, y: floor(x, z), z, yaw: Math.atan2(tx - x, tz - z), name }))); g.userData.dynamic = true; return g; };
  const groups: Partial<Record<'night' | 'edge' | 'morning', THREE.Group>> = {}; let state: WalkState = 'camp';
  const show = () => {
    const night = state === 'night' || state === 'watch'; camp.visible = state === 'camp'; going.visible = herd.visible = night; shore.visible = state === 'morning' || state === 'watch'; moses.visible = state === 'night';
    if (groups.night) groups.night.visible = groups.edge!.visible = state === 'night'; if (groups.morning) groups.morning.visible = state === 'morning';
  };
  const proxies = Array.from({ length: 6 }, () => { const p = new THREE.Object3D(); p.position.set(0, -999, 0); abroad.push(p); return p; }), eye = new THREE.Vector3(), at = new THREE.Vector3(); let before = 0;
  const ready = Promise.all([
    ...crowds.map((c) => c.ready), walkers, beasts,
    Promise.all([near([[-181, 5.8, -292, 4, 'father'], [-182.1, 5.1, -292, 4, 'mother'], [-180.2, -3.6, -292, 4, 'young'], [-186.5, -5.0, -292, 4, 'elder'], [-185.4, -5.9, -292, 4, 'maid']]), near([[-126.2, 10.4, -60, 0, 'elder'], [-127.4, 11.6, -60, 0, 'father'], [-129.2, -9.6, -60, 0, 'mother'], [-130.4, -10.4, -60, 0, 'maid']])]).then(([a, b]) => { groups.night = a; groups.edge = b; }),
    near([[156.4, 6.2, 60, -6, 'father'], [155.5, 5.2, 60, -6, 'mother'], [159.8, 12.4, 60, 0, 'elder'], [154.6, 10.6, 60, 0, 'mason'], [153.9, 11.8, 60, 0, 'maid'], [151.2, 0.4, 60, -6, 'young']]).then((g) => { groups.morning = g; }),
  ]).then(() => { for (const g of goers) seat(g, 0); show(); });
  return {
    crowds, ready, groups, goers,
    setState(s: WalkState) { state = s; show(); },
    solids: (): THREE.Box3[] => [...Object.values(groups).filter((g) => g.visible).flatMap((g) => figureBoxes(g)), ...(moses.visible ? [new THREE.Box3(new THREE.Vector3(MOSES.x - 0.35, 0, MOSES.z - 0.35), new THREE.Vector3(MOSES.x + 0.35, 5, MOSES.z + 0.35))] : [])],
    update(now: number, camera: THREE.Camera) {
      const t = o.still ? 0 : now, dt = Math.max(0, Math.min(0.1, now - before)); before = now; camera.getWorldPosition(eye);
      for (const c of crowds) if (c.visible) c.update(t, camera);
      if (going.visible) {
        for (const g of goers) seat(g, t);
        // nobody on the way is walked through: the six nearest are in the visitor's way
        const best: [number, number, number, number][] = [];
        for (const s of list) { const x = FROM + ((s.pathAt! + t * s.speed!) % LONG), i = Math.min(s.path!.length - 2, Math.floor((x - FROM) / 4)), a = s.path![i]!, b = s.path![i + 1]!, k = (x - a[0]) / 4, z = a[2] + (b[2] - a[2]) * k, d = (x - eye.x) ** 2 + (z - eye.z) ** 2; if (d < 60) best.push([d, x, a[1] + (b[1] - a[1]) * k, z]); }
        best.sort((a, b) => a[0] - b[0]); proxies.forEach((p, i) => { const q = best[i]; p.position.set(q?.[1] ?? 0, q?.[2] ?? -999, q?.[3] ?? 0); });
      } else { for (const p of proxies) p.position.y = -999; for (const g of goers) g.o.position.y = -999; }
      if (!kit) return;
      for (const c of cast) {
        if (!c.o.visible || !c.o.parent?.visible) continue;
        const d = c.o.getWorldPosition(at).distanceTo(eye), level = kit.castLevel(d * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)) / 0.47, phone, c.level); if (level !== c.level) kit.showLevel(c.dressed, c.level = level);
        if (!o.still && d < 45) { c.clock += dt; c.mixer.update(dt); c.dressed.lid.value = kit.blink(c.clock, c.n + 3); kit.flowOn(c.dressed.flow, c.clock, c.n + 3, dt, 0, c.walk ? 1 : 0, c.walk ? c.walk.time / c.walk.getClip().duration : 0, false); }
        (c.o.userData.hold as (() => void) | undefined)?.();
      }
    },
  };
}
