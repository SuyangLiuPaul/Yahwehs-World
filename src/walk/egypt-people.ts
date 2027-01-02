// The people of each time. Those who stand, walk and carry are the site's shared crowd; those whose hands are at work are in egypt-hands.ts; three sit at the
// hearth in Goshen. None of them is Joseph, and none has a name.
import * as THREE from 'three';
import { RigCrowd } from './rig-crowd.ts';
import type { Action, Kind } from './robed-figures.ts';
import type { Stage } from './render/stage.ts';
import type { shipStuffs } from './voyage-kit.ts';
import { ground, HEARTH, OTHERS, WATCH, type WalkState } from './egypt-plan.ts';

export async function folk(stage: Stage, phone: boolean, still: boolean, stuffs: ReturnType<typeof shipStuffs>) {
  const group = new THREE.Group(); group.name = 'The people of the land, and of Goshen';
  const crowdOf = (when: WalkState) => new RigCrowd(OTHERS.filter((p) => p[6] === when).map(([x, y, z, yaw, kind, action], i) => ({ x, y: y ?? ground(x, z), z, yaw: yaw + Math.PI, fixed: true, seed: i * 7 + 311, kind: kind as Kind, action: action as Action, ...(action === 'water-jar' ? { props: ['jar' as const] } : action === 'carry-basket' ? { props: ['basket' as const] } : {}) })), { phone, unitsPerMetre: 1, cell: 24, poses: 2, keepClear: [], minClear: 0 });
  const crowds = (['plenty', 'famine', 'after'] as const).map((s) => [s, crowdOf(s)] as const);
  const [{ addHands }, { addLow }] = await Promise.all([import('./egypt-hands.ts'), import('./babylon-sitters.ts')]);
  const [hands, watch] = await Promise.all([addHands(stage, still, phone, stuffs),
    addLow(stage, WATCH.map(([x, z, pose, model], i) => ({ x, y: ground(x, z), z, yaw: Math.atan2(HEARTH.x - x, HEARTH.z - z), pose, model, seed: i * 11 + 4 })), { level: phone ? 1 : 0, name: 'At the hearth in Goshen (illustrative)' }),
    ...crowds.map(([, c]) => c.ready)]);
  group.add(...crowds.map(([, c]) => c)); group.traverse((o) => { o.userData.dynamic = true; }); watch.userData.keep = true;
  return { group, hands, set(s: WalkState) { watch.visible = s === 'after'; for (const [w, c] of crowds) c.visible = w === s; hands.set(s); },
    update(t: number, camera: THREE.Camera) { for (const [, c] of crowds) if (c.visible) c.update(t, camera); hands.update(t, camera); } };
}
