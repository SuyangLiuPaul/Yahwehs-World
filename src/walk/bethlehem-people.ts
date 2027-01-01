// The people of Bethlehem at each of its times. Those who stand, walk and carry are the site's shared crowd; the ten elders (Ruth 4:2) sit on their benches;
// those whose hands are at work are in bethlehem-hands.ts; the shepherds by the fire (Luke 2:8) sit on the ground.
import * as THREE from 'three';
import { RigCrowd } from './rig-crowd.ts';
import type { Action, Kind } from './robed-figures.ts';
import type { Stage } from './render/stage.ts';
import { ELDERS, ground, OTHERS, WATCH, type WalkState } from './bethlehem-plan.ts';

export async function villagers(stage: Stage, phone: boolean, still: boolean) {
  const group = new THREE.Group(); group.name = 'The people of Bethlehem';
  const crowdOf = (when: WalkState) => new RigCrowd(OTHERS.filter((p) => p[5] === when).map(([x, z, yaw, kind, action], i) => ({ x, y: ground(x, z), z, yaw: yaw + Math.PI, fixed: true, seed: i * 7 + 211, kind: kind as Kind, action: action as Action, ...(action === 'water-jar' ? { props: ['jar' as const] } : action === 'carry-basket' ? { props: ['basket' as const] } : {}) })), { phone, unitsPerMetre: 1, cell: 24, poses: 2, keepClear: [], minClear: 0 });
  const crowds: [WalkState, RigCrowd][] = [['harvest', crowdOf('harvest')], ['evening', crowdOf('evening')]];
  const [{ addHands }, { addSeated }, { addLow }] = await Promise.all([import('./bethlehem-hands.ts'), import('./capernaum-sitters.ts'), import('./babylon-sitters.ts')]);
  const [hands, elders, watch] = await Promise.all([addHands(stage, still, phone),
    addSeated(ELDERS.map(([x, z, yaw], i) => ({ x, y: 0, z, yaw, model: i % 4 === 2 ? 'young' as const : 'elder' as const, seed: i * 13 + 5 })), phone ? 1 : 0),
    addLow(stage, WATCH.map(([x, z, pose, model], i) => ({ x, y: ground(x, z), z, yaw: Math.atan2(110.2 - x, 22.4 - z), pose, model, seed: i * 11 + 3 })), { level: phone ? 1 : 0, name: 'Shepherds by the fire (Luke 2:8)' }),
    ...crowds.map(([, c]) => c.ready)]);
  elders.name = 'Ten elders at the gate (Ruth 4:2)'; group.add(elders, ...crowds.map(([, c]) => c)); group.traverse((o) => { o.userData.dynamic = true; }); watch.userData.keep = true;
  return { group, hands, set(s: WalkState) { elders.visible = s === 'harvest'; watch.visible = s === 'night'; for (const [w, c] of crowds) c.visible = w === s; hands.set(s); },
    update(t: number, camera: THREE.Camera) { for (const [, c] of crowds) if (c.visible) c.update(t, camera); hands.update(t, camera); } };
}
