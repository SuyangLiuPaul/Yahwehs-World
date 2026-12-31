// Who is at the mountain. Written: all the people led out of the camp to stand at the foot of the mountain (Ex 19:17), young men sent to
// the altar (24:5), the elders told to wait on the way up (24:14), no one anywhere on the mountain for the second tablets (34:3). How
// many stand here is a small part of them all. No figure is named, none is said to be God, and none stands in the cloud.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import type { FigureSpec } from './robed-figures.ts';
import { RigCrowd } from './rig-crowd.ts';
import { addStanding, figureBoxes, type Standing } from './stop-people.ts';
import { ALTAR, offBrook, rnd, SHELF, shelfEdge } from './sinai-plan.ts';
import type { WalkState } from './sinai-states.ts';

export interface PeopleOptions { floor: (x: number, z: number) => number; /** cameras and what they look at */ clear: (x: number, z: number, room: number) => boolean; tent: (x: number, z: number) => boolean }
export function addSinaiPeople(stage: Stage, o: PeopleOptions) {
  const phone = stage.tier === 'phone', { floor } = o;
  const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z));   // figures look along −z at yaw 0
  const crowd = (specs: FigureSpec[], cell = 30) => { const c = new RigCrowd(specs, { unitsPerMetre: 1, phone, keepClear: [], minClear: 0, separation: 0.9, cell, poses: phone ? 2 : 3, animateRadius: 260 }); stage.scene.add(c); stage.addDynamic(c); return c; };
  /** households: two to six who stand together, some of them children */
  const households = (n: number, seed: number, place: (r: (k: number) => number, i: number) => [number, number] | null, look: (x: number, z: number, i: number) => [number, number], apart = 2.5): FigureSpec[] => {
    const out: FigureSpec[] = [], mids: [number, number][] = [];
    for (let i = 0; out.length < n && i < n * 40; i++) {
      const at = place((k) => rnd(seed + i, k), i); if (!at || o.clear(at[0], at[1], 1.5) || offBrook(at[0], at[1]) < 2.5 || o.tent(at[0], at[1]) || mids.some((m) => Math.hypot(m[0] - at[0], m[1] - at[1]) < apart)) continue; mids.push(at);
      const many = 2 + Math.floor(4.4 * rnd(seed + i, 20));
      for (let j = 0; j < many; j++) {
        const s = seed + i * 8 + j, a = j / many * 6.283 + rnd(s, 21), r = 0.55 + 0.17 * many, x = at[0] + Math.cos(a) * r, z = at[1] + Math.sin(a) * r * 0.7, [tx, tz] = look(x, z, s), q = rnd(s, 22);
        if (o.clear(x, z, 1)) continue;
        out.push({ x, y: floor(x, z), z, yaw: face(x, z, tx, tz) + 0.5 * (rnd(s, 23) - 0.5), action: rnd(s, 24) < 0.6 ? 'listen' : 'stand', kind: j > 1 && q < 0.45 ? 'child' : j % 2 ? 'woman' : q < 0.3 ? 'elder' : 'man', seed: s });
      }
    }
    return out;
  };
  // the third morning: all the people at the lower part of the mountain (19:17), looking up
  const assembly = crowd(households(phone ? 135 : 430, 10000, (r) => { const z = -20 + 68 * r(1) ** 0.8, x = 13 + (r(2) - 0.5) * 2 * (9 + 0.95 * (60 - z)); return [x, z]; }, (x) => [x * 0.6, -200], 2.6), 26);
  // the camp by day: people among the tents and on the way between
  const camp = crowd(households(phone ? 54 : 120, 30000, (r) => [(r(1) - 0.5) * 190, 44 + 130 * r(2)], (x, z, i) => [x + Math.cos(rnd(i, 25) * 6.3) * 4, z + Math.sin(rnd(i, 25) * 6.3) * 4], 7), 60);
  // the morning of the altar: people stand off, and look on (24:3–5)
  const witnesses = crowd(households(phone ? 28 : 90, 50000, (r) => { const a = 0.15 + 1.9 * r(1), d = 12 + 22 * r(2); return [ALTAR.x - 4 + Math.cos(a) * d * 1.3 - 10, ALTAR.z + Math.sin(a) * d]; }, () => [ALTAR.x, ALTAR.z], 2.6), 30);
  // the elders wait on the shelf (24:14), some of the seventy (24:1, 9)
  const elders: FigureSpec[] = [];
  for (let i = 0; elders.length < (phone ? 20 : 34) && i < 900; i++) { const a = rnd(i, 31) * 6.283, d = Math.sqrt(rnd(i, 32)) * 0.86, x = SHELF.x + Math.cos(a) * d * SHELF.rx, z = SHELF.z + Math.sin(a) * d * SHELF.rz; if (shelfEdge(x, z) > 0.9 || z < SHELF.z - 5.4 || o.clear(x, z, 1.1) || Math.abs(x - 1.5) < 1.3 || elders.some((e) => Math.hypot(e.x - x, e.z - z) < 1.25)) continue; elders.push({ x, y: floor(x, z), z, yaw: face(x, z, 1.5 + (x - 1.5) * 0.4, -190) + 0.4 * (rnd(i, 33) - 0.5), action: i % 3 ? 'listen' : 'stand', kind: 'elder', seed: 70000 + i }); }
  const waiting = crowd(elders, 40);
  const crowds = [assembly, camp, witnesses, waiting];

  // the ones near a camera are the tailored people of render/cast.ts, each on his own feet
  const near = async (list: [number, number, number, number, Standing['name']][]) => { const g = await addStanding(stage, list.map(([x, z, tx, tz, name]) => ({ x, y: floor(x, z), z, yaw: Math.atan2(tx - x, tz - z), name }))); g.userData.dynamic = true; return g; };
  const groups: Partial<Record<'bounds' | 'altar' | 'shelf' | 'third', THREE.Group>> = {};
  let state: WalkState = 'camp';
  const show = () => {
    assembly.visible = state === 'third'; camp.visible = state === 'camp' || state === 'covenant' || state === 'broken' || state === 'second'; witnesses.visible = state === 'covenant'; waiting.visible = state === 'covered';
    if (groups.bounds) groups.bounds.visible = state === 'camp'; if (groups.altar) groups.altar.visible = state === 'covenant'; if (groups.shelf) groups.shelf.visible = state === 'covered'; if (groups.third) groups.third.visible = state === 'third';
  };
  const ready = Promise.all([
    ...crowds.map((c) => c.ready),
    near([[-12.6, -21.8, -9, -40, 'father'], [-11.5, -21.2, -12.6, -21.8, 'young'], [-3.8, -20.4, 2, -40, 'mother'], [-2.7, -20.9, 0, -40, 'maid']]).then((g) => { groups.bounds = g; }),
    near([[ALTAR.x - 2.4, ALTAR.z + 2.6, ALTAR.x, ALTAR.z, 'young'], [ALTAR.x + 0.9, ALTAR.z + 3.2, ALTAR.x, ALTAR.z, 'smith'], [ALTAR.x - 4.4, ALTAR.z + 4.3, ALTAR.x, ALTAR.z, 'elder']]).then((g) => { groups.altar = g; }),
    near([[-1.6, -158.6, 0, -180, 'elder'], [-3.4, -159.8, -1, -180, 'father'], [3.9, -160.4, 2, -180, 'mason'], [-6.0, -158.2, -2, -180, 'elder']]).then((g) => { groups.shelf = g; }),
    near([[10.5, 47.5, 8, -150, 'father'], [11.8, 47.0, 8, -150, 'mother'], [19.5, 45.5, 10, -150, 'smith'], [6.0, 44.0, 6, -150, 'maid'], [5.0, 44.6, 6, -150, 'mason']]).then((g) => { groups.third = g; }),
  ]).then(show);
  return {
    crowds, ready, groups,
    setState(s: WalkState) { state = s; show(); },
    solids: (): THREE.Box3[] => Object.values(groups).filter((g) => g.visible).flatMap((g) => figureBoxes(g)),
    update(t: number, camera: THREE.Camera) { for (const c of crowds) if (c.visible) c.update(t, camera); },
  };
}
