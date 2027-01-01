// The people of the voyage. Written: 276 in all (Acts 27:37), among them Paul and other prisoners, a centurion and his soldiers (27:1), the pilot,
// the owner and the sailors (27:11, 27). On a wide screen all 276 stand on the ship before daybreak and on the beach; on a phone fewer stand for
// them, and the card says so. No angel is drawn (27:23), nobody is in the deep water, and nobody is named but Paul.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Stage } from './render/stage.ts';
import type { CastName, Dressed } from './render/cast.ts';
import type { Action, FigureSpec, Kind, Prop } from './robed-figures.ts';
import { loadModel } from './render/life.ts';
import { RigCrowd } from './rig-crowd.ts';
import { addStanding, figureBoxes, type Standing } from './stop-people.ts';
import { put, sack as sackForm, turned } from './voyage-kit.ts';
import { BOAT, BREAD, deck, HATCH, HOLD, HOUSE, inside, malta, MAST, rnd, shoreX, STEPS } from './voyage-plan.ts';
import type { WalkState } from './voyage-states.ts';

export const ALL = 276;
type Clear = (x: number, z: number, room: number) => boolean;
/** how many of the five men with hands of their own (below) are there at each time */
const COUNT: Record<WalkState, number> = { harbour: 5, storm: 2, cables: 5, night: 0, dawn: 3, beach: 3 };
export interface PeopleOptions { clear: Record<WalkState, Clear>; still: boolean; blocks: readonly { x: number; z: number; r: number }[] }
/** Paul's place at each time */
export const PAUL: Partial<Record<WalkState, readonly [number, number, number]>> = { harbour: [8.2, 0.55, -1.95], cables: [7.0, 0.5, 1.25], dawn: [BREAD.x, BREAD.z, -1.95], beach: [87.2, -7.2, -2.3] };

const SOLDIERS: Partial<Record<WalkState, readonly (readonly [number, number])[]>> = { harbour: [[9.9, 2.0], [10.6, -0.5], [5.6, -4.1]], cables: [[9.0, -1.2], [4.4, 2.5]], dawn: [[10.2, 1.9], [10.0, -1.3]] };

/** who stands where at each time; `casts`: how many more there are who move by themselves */
export function voyageLists(phone: boolean, o: Pick<PeopleOptions, 'clear' | 'blocks'>) {
  const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z));
  const KIND: Kind[] = ['man', 'youth', 'man', 'elder', 'man', 'man'];
  const taken = (st: WalkState, x: number, z: number) => (x > HATCH.x0 - 0.5 && x < HATCH.x1 + 0.6 && Math.abs(z) < HATCH.z + 0.55) || Math.hypot(x - MAST.x, z) < 0.95 || (x > 13.4 && x < 16 && Math.abs(z) < 0.7) || (x < HOUSE.x1 + 0.35 && x > HOUSE.x0 - 0.3 && Math.abs(z) < HOUSE.half + 0.35) || (x < STEPS.x + STEPS.n * STEPS.tread + 0.3 && x > STEPS.x && z > STEPS.z0 - 0.3 && z < STEPS.z1 + 0.3)
    || ((st === 'cables' || st === 'night') && Math.abs(x - BOAT.x) < 3.5 && Math.abs(z - BOAT.z) < 1.25) || ((st === 'harbour' || st === 'storm' || st === 'cables') && x < -8.4 && x > -12 && Math.abs(z) > 3.1) || (st === 'cables' && x > -1.4 && x < 5.8 && z > 3.4);
  /** people on deck: placed at random, never nearer to each other than `apart`, each turned to what he looks at */
  const aboard = (st: WalkState, n: number, seed: number, x0: number, x1: number, apart: number, look: (x: number, z: number, i: number) => readonly [number, number], keep: readonly (readonly [number, number])[] = []): FigureSpec[] => {
    const out: FigureSpec[] = [], paul = PAUL[st];
    for (let i = 0; out.length < n && i < n * 160; i++) {
      const x = x0 + (x1 - x0) * rnd(seed + i, 1), w = inside(x) - 0.42, z = (rnd(seed + i, 2) * 2 - 1) * w; if (w < 0.3 || taken(st, x, z) || o.clear[st](x, z, 0.75) || Math.hypot(x + 8, z + 1.9) < 1.3 || Math.hypot(x - 9.5, z + 2.6) < 1.0 || (paul && st !== 'beach' && Math.hypot(x - paul[0], z - paul[1]) < 1.7) || SOLDIERS[st]?.some((k) => Math.hypot(k[0] - x, k[1] - z) < 0.95) || keep.some((k) => Math.hypot(k[0] - x, k[1] - z) < 1.0) || out.some((p) => Math.hypot(p.x - x, p.z - z) < apart)) continue;
      const [tx, tz] = look(x, z, i), s = seed + i; out.push({ x, y: deck(x), z, yaw: face(x, z, tx, tz) + 0.35 * (rnd(s, 3) - 0.5), action: rnd(s, 4) < 0.72 ? 'listen' : 'stand', kind: KIND[s % 6], seed: s, fixed: true });
    }
    return out;
  };
  const one = (x: number, z: number, tx: number, tz: number, action: Action, seed: number, props?: Prop[], y = deck(x), kind: Kind = 'man'): FigureSpec => ({ x, y, z, yaw: face(x, z, tx, tz), action, kind, props, seed, fixed: true });

  /** the pilot, the owner, and those who stand nearest to Paul */
  const near: Partial<Record<WalkState, readonly (readonly [number, number, number, number, CastName])[]>> = {
    harbour: [[9.3, 1.25, 8.2, 0.55, 'father'], [6.9, 1.75, 8.2, 0.55, 'young']],
    cables: [[5.3, 1.75, 7, 0.5, 'mason'], [5.1, -0.6, 7, 0.5, 'young'], [6.0, -1.35, 7, 0.5, 'father']],
    dawn: [[9.4, 1.75, BREAD.x, BREAD.z, 'father'], [9.5, -0.45, BREAD.x, BREAD.z, 'mason'], [8.5, 2.55, BREAD.x, BREAD.z, 'young'], [7.7, -1.55, BREAD.x, BREAD.z, 'smith']],
    beach: [[88.2, -1.6, 86.5, -3, 'father'], [85.4, -0.9, 60, 0, 'mason'], [88.0, 3.0, 70, 2, 'smith'], [84.0, 2.4, 60, 2, 'young'], [81.2, -11.8, 84, -10.5, 'mother'], [84.6, -13.0, 83.5, -10.5, 'woman']],
  };
  const spots = (st: WalkState) => (near[st] ?? []).map((q) => [q[0], q[1]] as const);
  const P = PAUL, mid = (st: WalkState) => (x: number, z: number, i: number) => rnd(i, 9) < 0.9 ? [P[st]![0], P[st]![1]] as const : [x + Math.cos(i), z + Math.sin(i)] as const;
  const casts = (st: WalkState) => (near[st]?.length ?? 0) + COUNT[st], helm = (st: WalkState) => st === 'storm' ? [] : [one(-13.0, -1.2, 0, 0, 'stand', 41, undefined, HOUSE.top)];
  const haulers = (x: number, z: number, dx: number, n: number, seed: number) => Array.from({ length: n }, (_, i) => one(x + dx * i, z + 0.12 * (i % 2), x - dx * 3, z, 'haul', seed + i * 7));
  const lists: Record<WalkState, FigureSpec[]> = {
    harbour: [...helm('harbour'), one(-6.9, 2.6, -4, 0, 'carry-stone', 312), one(-0.6, 2.4, -4, 0, 'stand', 317), ...aboard('harbour', phone ? 26 : 52, 4000, -11, 16, 1.25, (x, z, i) => rnd(i, 9) < 0.5 ? [8, 0.5] : [x + 3 * Math.cos(i * 2.4), z + 3 * Math.sin(i * 2.4)], spots('harbour')), one(6.4, -1.0, 0, 0, 'stand', 333, undefined, HOLD.floor), one(-6.0, 1.6, 2, 0.4, 'carry-stone', 339, undefined, HOLD.floor), one(2.8, 1.62, 8, 0.2, 'stand', 345, undefined, HOLD.floor)],
    storm: [...helm('storm'), ...haulers(-1.8, 3.1, -1.0, 4, 351), ...haulers(5.4, -3.0, 1.0, 4, 381), one(3.4, 0.9, 2.2, 0, 'haul', 411), one(3.3, -0.9, 2.2, 0, 'haul', 418), ...aboard('storm', phone ? 20 : 44, 5200, -10.5, 15.5, 1.3, (x, z, i) => rnd(i, 9) < 0.6 ? [-30, z * 3 - 8] : [x + 3, z])],
    cables: [one(3.9, 4.4, 1.2, 5, 'listen', 443), one(-1.3, 4.2, 1.2, 5, 'listen', 449), ...haulers(12.2, -2.4, 0.9, 2, 455), ...aboard('cables', phone ? 56 : 150, 6000, -9.5, 15.5, 0.92, mid('cables'), spots('cables'))],
    night: [one(-14.2, 1.2, -30, 6, 'stand', 461, undefined, HOUSE.top), one(-13.4, -1.0, -30, -6, 'stand', 467, undefined, HOUSE.top), one(-19.0, 1.2, -30, 4, 'haul', 473), one(-18.9, -1.2, -30, -4, 'haul', 479), one(-18.3, 0.2, -30, 0, 'haul', 485), one(-9.6, -4.1, -9.6, -9, 'haul', 491), one(-8.6, -3.9, -9.6, -9, 'stand', 497), ...aboard('night', phone ? 24 : 50, 7000, -11.4, 15, 1.2, (x, z, i) => rnd(i, 9) < 0.7 ? [-30, z] : [x, z * 4])],
    dawn: [], beach: [],
  };
  const total = phone ? 100 : ALL, dawnSet = [...[[-14.8, 1.5], [-15.9, 0.2], [-14.2, -0.9], [-13.2, 0.1], [-13.1, -1.7], [-16.8, -1.4], [-16.6, 1.6]].map(([x, z], i) => one(x!, z!, 7, 0.5, 'stand', 501 + i * 7, undefined, HOUSE.top, KIND[i % 6]))];
  lists.dawn = [...dawnSet, ...aboard('dawn', total - dawnSet.length - casts('dawn') - 6, 8000, -11.6, 17.0, phone ? 1.05 : 0.80, mid('dawn'), spots('dawn'))]; while (lists.dawn.length + casts('dawn') < total) { const i = lists.dawn.length, x = -5 + 1.9 * (i % 8); lists.dawn.push(one(x, (i % 2 || x < -0.5 ? 1 : -1) * (1.4 + 0.25 * rnd(i, 5)), 0, 0, 'stand', 9000 + i, undefined, HOLD.floor, KIND[i % 6])); if (i > total + 20) break; }

  // the beach: some still wade in through the shallows, some walk up, the most stand in groups and round the fire
  const beach = lists.beach, bad = (x: number, z: number, room: number) => o.clear.beach(x, z, room) || Math.hypot(x - FIRE.x, z - FIRE.z) < 1.9 || o.blocks.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 0.6), wading = phone ? 9 : 22;
  for (let i = 0; i < wading; i++) { const z = -11 + 22 * rnd(i, 61), x = shoreX(z) - 8 - 6 * rnd(i, 62), to = shoreX(z) + 8 + 6 * rnd(i, 63), path: [number, number, number][] = []; for (let q = x; q <= to; q += 1.5) path.push([q, malta(q, z), z + 0.3 * Math.sin(q / 3 + i)]); beach.push({ x, y: malta(x, z), z, yaw: 0, action: 'walk', kind: KIND[i % 6], path, pathAt: rnd(i, 64) * (to - x), speed: 0.45 + 0.15 * rnd(i, 65), seed: 700 + i * 7 }); }
  const ring = phone ? 11 : 20; for (let i = 0; i < ring; i++) { const a = i / ring * 6.283 + 0.2, r = 2.5 + 0.8 * (i % 2), x = FIRE.x + r * Math.cos(a), z = FIRE.z + r * Math.sin(a); if (Math.cos(a) * 13.5 - Math.sin(a) * 2.5 < 5) beach.push(one(x, z, FIRE.x, FIRE.z, i % 3 ? 'listen' : 'stand', 900 + i * 5, undefined, malta(x, z), i % 4 === 2 ? 'woman' : KIND[i % 6])); }
  for (let i = 0, homes: [number, number][] = []; beach.length + casts('beach') < total && i < 6000; i++) {
    const z = (rnd(i, 71) - 0.5) * 60, x = shoreX(z) + 3 + 24 * rnd(i, 72); if (homes.some((h) => Math.hypot(h[0] - x, h[1] - z) < 3.4)) continue; homes.push([x, z]); const many = 2 + Math.floor(4 * rnd(i, 73));
    for (let k = 0; k < many && beach.length + casts('beach') < total; k++) { const a = k / many * 6.283 + i, r = 0.6 + 0.16 * many, px = x + r * Math.cos(a), pz = z + r * Math.sin(a) * 0.8; if (bad(px, pz, 0.9) || beach.some((b) => !b.path && Math.hypot(b.x - px, b.z - pz) < 0.75)) continue; const s = 11000 + i * 9 + k, out = rnd(s, 74) < 0.5; beach.push({ x: px, y: malta(px, pz), z: pz, yaw: out ? face(px, pz, 20, 0) + 0.5 * (rnd(s, 75) - 0.5) : face(px, pz, x, z), action: rnd(s, 76) < 0.6 ? 'listen' : 'stand', kind: KIND[s % 6], seed: s, fixed: true }); }
  }
  return { lists, near, casts };
}

export function addVoyagePeople(stage: Stage, o: PeopleOptions) {
  const phone = stage.tier === 'phone', { lists, near, casts } = voyageLists(phone, o);
  const crowds = {} as Record<WalkState, RigCrowd>;
  for (const st of Object.keys(lists) as WalkState[]) { const c = new RigCrowd(lists[st], { unitsPerMetre: 1, phone, keepClear: [], minClear: 0, separation: 0.55, cell: st === 'beach' ? 30 : phone ? 9 : 60, poses: phone ? 2 : 3, animateRadius: 220 }); c.name = `People, ${st} (illustrative)`; stage.scene.add(c); stage.addDynamic(c); crowds[st] = c; c.visible = false; }

  // Paul, two soldiers and two sailors: always the same men, whose hands follow what the verse says of them
  type Pose = 'speak' | 'warn' | 'bread' | 'stand' | 'guard' | 'helm' | 'throw';
  interface Actor { name: string; cast: CastName; tall: number; soldier?: boolean; at: Partial<Record<WalkState, readonly [number, number, number, Pose, number?]>> }
  const RAIL = 4.55, ACTORS: Actor[] = [
    { name: 'Paul (illustrative)', cast: 'paul' as CastName, tall: 1.7, at: { harbour: [...PAUL.harbour!, 'warn'], cables: [...PAUL.cables!, 'speak'], dawn: [...PAUL.dawn!, 'bread'], beach: [...PAUL.beach!, 'stand'] } },
    { name: 'A soldier (27:31)', cast: 'mason', tall: 1.74, soldier: true, at: { harbour: [9.9, 2.0, Math.atan2(-1.7, -1.4), 'guard'], cables: [9.0, -1.2, Math.atan2(-2.4, 1.2), 'guard'], dawn: [10.2, 1.9, Math.atan2(-2.8, -1.3), 'guard'], beach: [89.6, -4.6, -1.2, 'guard'] } },
    { name: 'A soldier (27:31)', cast: 'smith', tall: 1.76, soldier: true, at: { harbour: [10.6, -0.5, Math.atan2(-2.4, 1), 'guard'], cables: [4.4, 2.5, Math.atan2(2.6, -2), 'guard'], dawn: [10.0, -1.3, Math.atan2(-2.6, 1.8), 'guard'], beach: [84.8, 5.2, -1.4, 'guard'] } },
    { name: 'A sailor (27:19)', cast: 'smith', tall: 1.71, at: { storm: [-15.95, 1.45, 1.35, 'helm', HOUSE.top], cables: [0.55, RAIL, 0.25, 'throw'], harbour: [-15.6, 1.3, 1.4, 'stand', HOUSE.top] } },
    { name: 'A sailor (27:19)', cast: 'mason', tall: 1.73, at: { storm: [-15.95, -1.45, 1.75, 'helm', HOUSE.top], cables: [1.75, RAIL, -0.25, 'throw'], harbour: [5.6, -4.1, 2.9, 'stand'] } },
  ];
  const cast = new THREE.Group(); cast.name = 'Paul, soldiers and sailors (illustrative)'; stage.scene.add(cast);
  interface Man { spec: Actor; o: THREE.Group; model: THREE.Object3D; mixer: THREE.AnimationMixer; dressed: Dressed; level: number; clock: number; pose: () => void }
  let state: WalkState = 'harbour', kit: typeof import('./render/cast.ts') | undefined; const men: Man[] = [];
  const iron = new THREE.MeshStandardMaterial({ name: 'Helmet, boss and point', color: '#8b8273', roughness: 0.42, metalness: 0.75 }), wood = new THREE.MeshStandardMaterial({ name: 'Shaft', color: '#6d4a2a', roughness: 0.8 }), hide = new THREE.MeshStandardMaterial({ name: 'Shield', color: '#7d3326', roughness: 0.7, side: THREE.DoubleSide }), flour = new THREE.MeshStandardMaterial({ name: 'Sack', color: '#b79c70', roughness: 0.95 });
  const groups: Partial<Record<WalkState, THREE.Group>> = {}, load = new THREE.Mesh(put(sackForm(1.0, 3, phone), [0, 0, 0], [0, 0, 0]), flour); load.name = 'A sack goes over the rail (27:18)'; load.castShadow = true; load.position.set(1.15, deck(1.15) + 1.28, RAIL + 0.62); load.rotation.set(0.12, 0.06, 0.05); cast.add(load);
  const show = () => {
    for (const st of Object.keys(crowds) as WalkState[]) crowds[st].visible = st === state; for (const st of Object.keys(groups) as WalkState[]) groups[st]!.visible = st === state; load.visible = state === 'cables';
    for (const m of men) { const at = m.spec.at[state]; m.o.visible = !!at; if (at) { m.o.position.set(at[0], at[4] ?? (state === 'beach' ? malta(at[0], at[1]) : deck(at[0])), at[1]); m.o.rotation.y = at[2]; m.pose(); } }
  };
  const castReady = (async () => {
    kit = await import('./render/cast.ts'); const { CAST_FILE, LOOKS, castShadows, dressCast, standUp } = kit;
    // Paul wears a traveller's undyed tunic with a madder edge; how he looked is not written
    (LOOKS as Record<string, (typeof LOOKS)['father']>).paul = { ...LOOKS.father, hair: [0.62, 0.5, 0.42], grey: 0.42, dye: ['#c0a677', '#8a4433', '#6b4a30', '#8a4433', '#ffffff', '#6b4a30'], form: [0.0035, 0.02, 0.004, -0.02, 0.001, -0.003, 0.003, 0.42], age: 0.95 }; (CAST_FILE as Record<string, string>).paul = CAST_FILE.father;
    for (const spec of ACTORS) {
      const source = await loadModel(`/models/walkers/${CAST_FILE[spec.cast]}${phone ? '-s' : ''}.glb`), model = clone(source.scene), dressed = dressCast(model, spec.cast), o = new THREE.Group(); o.name = spec.name; castShadows(stage, dressed); standUp(model, spec.tall); o.add(model); cast.add(o);
      const mixer = new THREE.AnimationMixer(model); mixer.clipAction(source.animations.find((c) => c.name === 'idle')!).play(); mixer.setTime(1.4 + men.length * 1.7);
      const bone = (name: string) => { let b: THREE.Object3D | undefined; model.traverse((x) => { if ((x as THREE.Bone).isBone && new RegExp(`${name}$`).test(x.name)) b ??= x; }); return b; };
      const side = (s: 'Left' | 'Right') => [bone(`${s}Arm`), bone(`${s}ForeArm`), bone(`${s}Hand`)] as const, L = side('Left'), R = side('Right'), head = bone('Head');
      let loaf: THREE.Mesh | undefined, spear: THREE.Group | undefined, helm: THREE.Mesh | undefined;
      if (spec.cast === ('paul' as CastName)) { loaf = new THREE.Mesh(put(turned([[0, 0], [0.10, 0.004], [0.135, 0.028], [0.115, 0.055], [0.05, 0.070], [0, 0.072]], 16), [0, -0.03, 0]), new THREE.MeshStandardMaterial({ name: 'The bread', color: '#b57c3c', roughness: 0.85 })); loaf.castShadow = true; loaf.name = 'The bread (27:35)'; o.add(loaf); }
      if (spec.soldier) {
        // a bronze cap with a neck guard, a spear, and a round shield slung at the back
        helm = new THREE.Mesh(turned([[0.150, -0.045], [0.150, 0.0], [0.132, 0.022], [0.122, 0.070], [0.095, 0.118], [0.052, 0.148], [0.016, 0.158], [0.016, 0.185], [0, 0.188]], phone ? 14 : 22), iron); helm.castShadow = true; o.add(helm);
        spear = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 2.05, 6), wood), point = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.26, 4), iron); shaft.position.y = 1.03; point.position.y = 2.18; shaft.castShadow = true; spear.add(shaft, point); o.add(spear);
        const shield = new THREE.Mesh(turned([[0.40, 0], [0.41, 0.02], [0.30, 0.055], [0.12, 0.085], [0, 0.09]], phone ? 16 : 26), hide); shield.rotation.set(-Math.PI / 2 - 0.10, 0, 0); shield.position.set(0, spec.tall * 0.66, -0.20); shield.castShadow = true; const boss = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 6), iron); boss.position.y = 0.075; shield.add(boss); o.add(shield);
      }
      const A = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), up = new THREE.Quaternion(), dir = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
      // a limb is turned until it points a way that is given from the man himself: right, up, forward
      const aim = (b: THREE.Object3D | undefined, child: THREE.Object3D | undefined, to: readonly [number, number, number]) => { if (!b || !child) return; dir.set(-to[0], to[1], to[2]).normalize().applyAxisAngle(Y, o.rotation.y); b.getWorldPosition(A); child.getWorldPosition(B).sub(A).normalize(); q.setFromUnitVectors(B, dir); b.getWorldQuaternion(w).premultiply(q); b.parent!.getWorldQuaternion(up); b.quaternion.copy(up.invert().multiply(w)); b.updateWorldMatrix(false, true); };
      const arms = (r: readonly [readonly [number, number, number], readonly [number, number, number]] | null, l: readonly [readonly [number, number, number], readonly [number, number, number]] | null) => { if (r) { aim(R[0], R[1], r[0]); aim(R[1], R[2], r[1]); } if (l) { aim(L[0], L[1], [-l[0][0], l[0][1], l[0][2]]); aim(L[1], L[2], [-l[1][0], l[1][1], l[1][2]]); } };
      const pose = () => {
        const how = spec.at[state]?.[3]; if (!how) return; if (loaf) loaf.visible = how === 'bread'; model.rotation.x = how === 'throw' ? 0.10 : how === 'helm' ? 0.06 : 0; o.updateWorldMatrix(true, true);
        if (how === 'bread') { const both = [[0.30, -0.80, 0.52], [-0.42, 0.46, 0.78]] as const; arms(both, both); R[2]!.getWorldPosition(A); L[2]!.getWorldPosition(B); o.worldToLocal(A.add(B).multiplyScalar(0.5)); loaf!.position.copy(A).add(B.set(0, 0.03, 0.085)); }
        else if (how === 'warn') arms([[0.42, -0.62, 0.62], [0.30, 0.55, 0.78]], null);
        else if (how === 'speak') arms([[0.52, -0.42, 0.68], [0.42, 0.66, 0.62]], [[0.30, -0.88, 0.30], [0.22, -0.05, 0.97]]);
        else if (how === 'throw') { const both = [[0.26, -0.18, 0.95], [-0.02, 0.10, 0.99]] as const; arms(both, both); }
        else if (how === 'helm') { const both = [[0.24, -0.72, 0.62], [-0.06, 0.16, 0.98]] as const; arms(both, both); }
        else if (how === 'guard') { arms([[0.34, -0.86, 0.36], [0.20, 0.32, 0.92]], null); if (spear) { R[2]!.getWorldPosition(A); o.worldToLocal(A); spear.position.set(A.x, 0, A.z + 0.07); } }
        if (helm && head) { head.getWorldPosition(A); o.worldToLocal(A); helm.position.set(A.x, A.y + 0.125, A.z + 0.012); }
      };
      o.traverse((x) => { x.userData.dynamic = true; }); men.push({ spec, o, model, mixer, dressed, level: 0, clock: 5 + men.length * 2.3, pose });
    }
    stage.addDynamic(cast); cast.userData.moving = false;
  })();
  const stand = async (st: WalkState, list: readonly (readonly [number, number, number, number, CastName])[]) => { const g = await addStanding(stage, list.map(([x, z, tx, tz, name]): Standing => ({ x, y: st === 'beach' ? malta(x, z) : deck(x), z, yaw: Math.atan2(tx - x, tz - z), name }))); g.userData.dynamic = true; g.visible = false; groups[st] = g; };
  const ready = Promise.all([...Object.values(crowds).map((c) => c.ready), castReady, ...(Object.keys(near) as WalkState[]).map((st) => stand(st, near[st]!))]).then(show);

  const eye = new THREE.Vector3(), at = new THREE.Vector3(), counted = (st: WalkState) => lists[st].length + casts(st); let before = 0;
  return {
    crowds, groups, cast, men, ready, counted, lists,
    setState(s: WalkState) { state = s; show(); },
    solids: (): THREE.Box3[] => [...(groups[state] ? figureBoxes(groups[state]!) : []), ...men.filter((m) => m.o.visible).map((m) => new THREE.Box3(m.o.position.clone().add(new THREE.Vector3(-0.35, 0, -0.35)), m.o.position.clone().add(new THREE.Vector3(0.35, 1.8, 0.35)))), ...lists[state].filter((s) => !s.path).map((s) => new THREE.Box3(new THREE.Vector3(s.x - 0.16, s.y, s.z - 0.16), new THREE.Vector3(s.x + 0.16, s.y + 1.7, s.z + 0.16)))],
    update(now: number, camera: THREE.Camera) {
      const t = o.still ? 0 : now, dt = Math.max(0, Math.min(0.1, now - before)); before = now; crowds[state].update(t, camera); if (!kit) return; camera.getWorldPosition(eye); const half = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)) / 0.47;
      for (const m of men) {
        if (!m.o.visible) continue; const d = m.o.getWorldPosition(at).distanceTo(eye), level = kit.castLevel(d * half, phone, m.level); if (level !== m.level) kit.showLevel(m.dressed, m.level = level);
        if (!o.still && d < 30) { m.clock += dt; m.mixer.update(dt); m.dressed.lid.value = kit.blink(m.clock, 7); kit.flowOn(m.dressed.flow, m.clock, 7, dt, 0, 0, 0, false); m.pose(); }
      }
    },
  };
}
export const FIRE = { x: 83.5, z: -10.5 } as const;
