// Who is in Babylon. Written: captives, craftsmen and smiths among them (2 Kgs 24:14–16); four young men and the steward over them (Dan 1:6–11); those who sat
// and wept by the rivers (Ps 137:1); exiles who build and plant (Jer 29:5–6); all who fell down on the plain of Dura, and the three who did not (Dan 3:7, 12);
// Daniel on his knees (Dan 6:10). A small part stands for the whole each time. No king is shown, no one is hurt, and no fourth figure is drawn with the three.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import type { FigureSpec } from './robed-figures.ts';
import { Cast, type Member } from './jericho-cast.ts';
import { RigCrowd } from './rig-crowd.ts';
import { addStanding, figureBoxes, type Standing } from './stop-people.ts';
import type { LowPerson, Model } from './babylon-sitters.ts';
import type { addWorkers, Worker } from './babylon-workers.ts';
import { TABLE } from './babylon-things.ts';
import { DURA, HOUSE, rnd, WAY } from './babylon-plan.ts';
import type { WalkState } from './babylon-states.ts';

const PACE = 0.62, LOOP = 330;
/** the three on the plain (Dan 3:12); the crowd leaves them a little room */
export const THREE_MEN: readonly [number, number][] = [[283.0, -299.6], [284.5, -300.9], [285.6, -302.5]];
/** toward what the crowd bows: a place outside every picture. Nothing stands there. */
export const TOWARD = { x: 452, z: -262 };
export interface PeopleOptions { floor: (x: number, z: number) => number; clear: (x: number, z: number, room: number) => boolean }
export function addBabylonPeople(stage: Stage, o: PeopleOptions) {
  const phone = stage.tier === 'phone', { floor } = o; let state: WalkState = 'led';
  const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z));     // RigCrowd looks along −z at 0
  const look = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);           // everybody else along +z

  // ── the captives on the way (2 Kgs 24:14–16): two and three abreast, families and craftsmen, a few soldiers beside them ──────────
  const cast = new Cast(phone), led = () => state === 'led';
  // whoever is well behind the visitor, or so far off that he is a few dots, is not drawn, and throws no shadow either
  let now = 0; const here = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, 1), sight = phone ? 120 : 200;
  const seen = (m: Member) => { if (!led()) return false; const q = m.place(now), x = q.x - here.x, z = q.z - here.z, d = Math.hypot(x, z); return d < 14 || (d < sight && x * ahead.x + z * ahead.z > -12); };
  const add = (m: Member) => cast.add2({ ...m, show: seen });
  // companies of them one after another, a short pause between, all round one loop whose ends are out of sight: the way is never empty for long
  const COMPANIES = phone ? 4 : 3, rows = phone ? 21 : 37, step = phone ? 2.75 : 2.35; for (let co = 0; co < COMPANIES; co++) { const along = -co * LOOP / COMPANIES; for (let i = 0; i < rows; i++) { const n = 2 + +(rnd(i, 2) < (phone ? 0.25 : 0.45)); for (let j = 0; j < n; j++) { const k = co * 400 + i * 4 + j, x0 = -0.75 + (j - (n - 1) / 2) * 0.98 + 0.3 * (rnd(k, 3) - 0.5), s0 = along + (phone ? 152 : 130) + i * step - rows * step * 0.49 + 0.7 * rnd(k, 4), kid = j === 1 && rnd(k, 5) < 0.3;
      add({ kind: rnd(k, 6) < 0.42 ? 'woman' : 'man', clip: 'walk', seed: k + 3, scale: kid ? 0.68 : 0.95 + 0.1 * rnd(k, 7), place: (t) => { const gone = s0 + t * PACE, z = WAY.north + 4 + ((gone % LOOP) + LOOP) % LOOP, x = x0 * (z > -12 && z < 50 ? 0.86 : 1); return { x, y: floor(x, z), z, yaw: 0, gone }; } }); } }
    for (let i = 0; i < (phone ? 5 : 7); i++) { const side = i % 2 ? 1 : -1, s0 = along + (phone ? 152 : 130) + (i - 2) * 11.5; add({ kind: 'man', clip: 'walk', seed: 900 + co * 40 + i * 2, scale: 1.05, hold: ['spear', 'shield'], tint: new THREE.Color('#a9553c').multiplyScalar(1.5), place: (t) => { const gone = s0 + t * PACE, z = WAY.north + 4 + ((gone % LOOP) + LOOP) % LOOP, near = THREE.MathUtils.smoothstep(Math.min(Math.abs(z + 12), Math.abs(z - 50)) * +(z < -12 || z > 50), 0, 12), x = side * (1.9 + 0.75 * near) - (side > 0 ? 0.35 : 0.6) * near; return { x: z > -12 && z < 50 ? side * 1.72 : x, y: floor(x, z), z, yaw: 0, gone }; } }); } }
  stage.scene.add(cast); stage.addDynamic(cast);

  const crowd = (specs: FigureSpec[], cell = 40) => { const c = new RigCrowd(specs, { unitsPerMetre: 1, phone, keepClear: [], minClear: 0, separation: 0.9, cell, poses: phone ? 2 : 3, animateRadius: 200 }); stage.scene.add(c); stage.addDynamic(c); return c; };
  const p = (x: number, z: number, tx: number, tz: number, action: FigureSpec['action'], kind: FigureSpec['kind'], seed: number, more: Partial<FigureSpec> = {}): FigureSpec => ({ x, y: floor(x, z), z, yaw: face(x, z, tx, tz), action, kind, seed, ...more });
  // people of the city look on from the sides of the way and go about in its lanes
  const street: FigureSpec[] = []; for (let i = 0; i < (phone ? 22 : 54); i++) { const s = rnd(i, 21) < 0.5 ? -1 : 1, z = -150 + 142 * rnd(i, 22), x = s * (7.2 + 1.6 * rnd(i, 23)); if (o.clear(x, z, 1.8)) continue; street.push(p(x, z, 0, z + 6 * (rnd(i, 24) - 0.5), rnd(i, 25) < 0.6 ? 'stand' : 'listen', rnd(i, 26) < 0.35 ? 'woman' : 'man', 3000 + i)); }
  const onlookers = crowd(street, 45);
  const lanes: FigureSpec[] = []; for (let i = 0; i < (phone ? 16 : 40); i++) { const col = Math.floor(rnd(i, 31) * 5), x = 28.7 + col * 16.5 + (rnd(i, 32) - 0.5), z = 40 + 200 * rnd(i, 33); if (o.clear(x, z, 1.6) || (x > 46 && x < 68 && z > 198 && z < 224)) continue; const walk = rnd(i, 34) < 0.4; lanes.push(p(x, z, x + (rnd(i, 35) - 0.5), z + 5, walk ? 'pass' : 'stand', rnd(i, 36) < 0.5 ? 'woman' : 'man', 3300 + i, walk ? { to: [x, floor(x, z), z + 14] } : {})); }
  const town = crowd(lanes, 60);
  // the king's court: guards by the doors, people of the court standing off (Dan 1:4)
  const courtly: FigureSpec[] = []; for (const [i, x] of [-144.4, -137.6, -128.6, -120.4, -111.4, -104.6].entries()) courtly.push(p(x, 98.6, x, 40, 'guard', 'man', 3500 + i, { props: ['spear'], fixed: true })); for (let i = 0; i < (phone ? 10 : 22); i++) { const x = -148 + 46 * rnd(i, 41), z = 50 + 42 * rnd(i, 42); if (o.clear(x, z, 2) || Math.hypot(x - TABLE.x, z - TABLE.z) < 6) continue; courtly.push(p(x, z, x + 6 * (rnd(i, 43) - 0.5), z + 4 * (rnd(i, 44) - 0.4), 'listen', rnd(i, 45) < 0.3 ? 'elder' : 'man', 3550 + i)); }
  const court = crowd(courtly, 60);
  // building and planting (Jer 29:5)
  const L = floor(39, -288); void L;
  const work = crowd([
    p(35.9, -284.6, 37, -285, 'stand', 'elder', 3602), p(31.0, -261.4, 31.6, -264, 'stand', 'man', 3605),
    p(24.2, -285.6, 60, -286.4, 'water-jar', 'woman', 3606, { props: ['jar'], to: [58, floor(58, -286.2), -286.2] }), p(52.4, -274.6, 52.4, -276, 'listen', 'man', 3607), p(57.6, -277.6, 58, -279, 'listen', 'woman', 3608), p(63, -272.8, 62, -274, 'stand', 'man', 3609), p(72.6, -271.4, 73, -273, 'listen', 'woman', 3610), p(80, -274.6, 80, -276, 'listen', 'man', 3611),
    p(53.6, -288.0, 51, -284, 'stand', 'woman', 3612), p(54.6, -287.6, 53.6, -288.0, 'stand', 'child', 3613), p(49.4, -287.4, 51, -284, 'stand', 'child', 3614), p(75.2, -287.4, 73, -283, 'stand', 'elder', 3615), p(95.4, -288.6, 93, -283, 'stand', 'woman', 3616),
  ], 50);

  const hands: Worker[] = [
    { job: 'lay', x: 38.28, z: -284.18, yaw: 0, model: 'young', seed: 11, wall: 0.82 }, { job: 'lay', x: 43.46, z: -284.35, yaw: -Math.PI / 2, model: 'elder', seed: 14, wall: 0.91 },
    { job: 'mould', x: 34.2, z: -274.6, yaw: -Math.PI / 2, model: 'elder', seed: 21 },
    { job: 'carry', x: 33.6, z: -270.5, to: [44.2, -280.2], yaw: 0, model: 'young', seed: 32 }, { job: 'carry', x: 33.6, z: -270.5, to: [44.2, -280.2], yaw: 0.5, model: 'elder', seed: 37 },
    { job: 'tread', x: 36.5, z: -279.0, yaw: 0, model: 'young', seed: 44 }, { job: 'tread', x: 36.5, z: -279.0, yaw: Math.PI, model: 'young', seed: 49, scale: 0.97 },
  ];
  // those who sit, kneel, bow down and build are not in the first picture: their code comes with their models, not with the page
  const addLow = async (...a: Parameters<typeof import('./babylon-sitters.ts').addLow>) => (await import('./babylon-sitters.ts')).addLow(...a);
  let builders: Awaited<ReturnType<typeof addWorkers>> | null = null;

  // ── by the river (Ps 137:1): they sit in twos and threes under the willows and look at the water ─────────────────────────────────
  const sit: [number, number, number, number, LowPerson['pose'], Model][] = [
    [41.0, -236.0, 47, -230, 'sit', 'elder'], [39.6, -235.2, 40, -222, 'side', 'woman'], [38.3, -234.6, 34, -219, 'sit', 'young'], [42.6, -234.9, 41, -224, 'side', 'woman'], [34.5, -234.7, 33, -220, 'sit', 'young'], [31.2, -235.2, 30, -222, 'sit', 'elder'], [30.0, -235.9, 31, -224, 'side', 'woman'],
    [43.8, -235.5, 38, -231, 'sit', 'young'], [45.6, -236.2, 41, -233.5, 'side', 'woman'], [35.4, -235.6, 34, -222, 'side', 'woman'], [51.4, -234.4, 50, -221, 'sit', 'elder'], [52.6, -235.0, 50, -223, 'side', 'woman'], [25.0, -235.6, 25, -222, 'sit', 'young'], [22.4, -236.2, 24, -224, 'side', 'woman'], [62.4, -232.6, 60, -219, 'sit', 'elder'],
  ];
  const seat = (l: typeof sit, seed: number): LowPerson[] => l.map(([x, z, tx, tz, pose, model], i) => ({ x, z, y: floor(x, z) - 0.02, yaw: look(x, z, tx, tz), pose, model, seed: seed + i * 7 }));

  // ── the plain (Dan 3:7): the crowd on its face, turned toward a place outside the picture ─────────────────────────────────────────
  const low: LowPerson[] = [], many = phone ? 330 : 900; for (let i = 0; low.length < many && i < many * 12; i++) {
    const near = i % 4 === 0, a = rnd(i, 51) * 6.283, r = Math.sqrt(rnd(i, 52)), x = near ? 292 + 24 * (rnd(i, 53) - 0.5) : DURA.x + Math.cos(a) * r * DURA.rx, z = near ? -308 + 24 * (rnd(i, 54) - 0.5) : DURA.z + Math.sin(a) * r * DURA.rz;
    if (o.clear(x, z, 1.9) || THREE_MEN.some(([u, v]) => Math.hypot(u - x, v - z) < 1.75) || low.some((q) => Math.hypot(q.x - x, q.z - z) < 1.55)) continue;
    low.push({ x, z, y: floor(x, z) - 0.02, yaw: look(x, z, TOWARD.x, TOWARD.z) + 0.3 * (rnd(i, 55) - 0.5), pose: 'bow', model: rnd(i, 56) < 0.36 ? 'young' : rnd(i, 57) < 0.6 ? 'elder' : 'woman', seed: 5000 + i * 3 }); }
  const eye = [261, -284], far = (q: LowPerson) => Math.hypot(q.x - eye[0]!, q.z - eye[1]!);

  const standing = async (list: [number, number, number, number, Standing['name']][]) => { const g = await addStanding(stage, list.map(([x, z, tx, tz, name]) => ({ x, y: floor(x, z), z, yaw: look(x, z, tx, tz), name }))); g.userData.dynamic = true; return g; };
  const groups: Partial<Record<'court' | 'river' | 'three' | 'bowedNear' | 'bowedMid' | 'bowedFar' | 'daniel', THREE.Group>> = {};
  const show = () => {
    onlookers.visible = state === 'led'; town.visible = state !== 'feast' && state !== 'dura' && state !== 'settled'; court.visible = state === 'court' || state === 'led'; work.visible = state === 'settled'; if (builders) builders.group.visible = state === 'settled';
    const on: Record<keyof typeof groups, boolean> = { court: state === 'court' || state === 'led', river: state === 'settled', three: state === 'dura', bowedNear: state === 'dura', bowedMid: state === 'dura', bowedFar: state === 'dura', daniel: state === 'late' };
    for (const [k, g] of Object.entries(groups)) g.visible = on[k as keyof typeof on];
  };
  const T = TABLE, ready = Promise.all([
    cast.ready, ...[onlookers, town, court, work].map((c) => c.ready),
    standing([[T.x - 1.25, T.z + 1.05, T.x + 0.6, T.z - 1.6, 'young'], [T.x - 0.35, T.z + 1.2, T.x + 1.0, T.z - 1.6, 'smith'], [T.x + 0.55, T.z + 1.15, T.x + 0.9, T.z - 1.6, 'young'], [T.x + 1.4, T.z + 0.85, T.x + 1.1, T.z - 1.6, 'smith'], [T.x + 1.75, T.z - 1.3, T.x - 0.1, T.z + 1, 'father']]).then((g) => { groups.court = g; }),
    addLow(stage, seat(phone ? sit.slice(0, 10) : sit, 41), { level: 0, name: 'Exiles by the river (Ps 137:1)', phases: phone ? 2 : 4 }).then((g) => { groups.river = g; }),
    standing(THREE_MEN.map(([x, z], i) => [x, z, 262 + i * 2, -300 + i * 5, (['young', 'smith', 'mason'] as const)[i]!])).then((g) => { groups.three = g; }),
    addLow(stage, low.filter((q) => far(q) < 34), { level: phone ? 1 : 0, name: 'All fell down (Dan 3:7)', phases: 2 }).then((g) => { groups.bowedNear = g; }),
    addLow(stage, low.filter((q) => far(q) >= 34 && far(q) < 58), { level: phone ? 3 : 2, name: 'All fell down (Dan 3:7)', phases: 2 }).then((g) => { groups.bowedMid = g; }),
    addLow(stage, low.filter((q) => far(q) >= 58), { level: phone ? 4 : 3, name: 'All fell down (Dan 3:7)', phases: 1 }).then((g) => { groups.bowedFar = g; }),
    addLow(stage, [{ x: 52.1, z: 209.3, y: HOUSE.floor + 0.012, yaw: -Math.PI / 2 + 0.04, pose: 'kneel', model: 'elder', seed: 71, scale: 1, tint: new THREE.Color(1.25, 1.22, 1.10) }], { level: 0, name: 'Daniel (Dan 6:10)' }).then((g) => { groups.daniel = g; }),
    import('./babylon-workers.ts').then((m) => m.addWorkers(hands, { floor, phone })).then((g) => { builders = g; stage.scene.add(g.group); stage.addDynamic(g.group); g.update(0, stage.camera); }),
  ]).then(show);
  return {
    crowds: [cast, onlookers, town, court, work] as THREE.Object3D[], ready, groups, low, cast,
    setState(s: WalkState) { state = s; show(); },
    solids: (): THREE.Box3[] => (['court', 'three'] as const).map((k) => groups[k]).filter((g): g is THREE.Group => !!g?.visible).flatMap((g) => figureBoxes(g)),
    update(t: number, camera: THREE.Camera) { if (state === 'led') { now = t; here.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(ahead).setY(0).normalize(); cast.visible = true; cast.update(t, camera); } else cast.visible = false; for (const c of [onlookers, town, court, work]) if (c.visible) c.update(t, camera); if (state === 'settled') builders?.update(t, camera); },
  };
}
