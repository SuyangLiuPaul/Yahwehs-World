// A few people close to a tour camera for scale (art review 2026-11-23 §3.1): the robed procedural figures stay at
// least 10 m from every camera, and where a stop needs people nearer, these are the lite figure models the tabernacle
// and the ark already use, at 6.5–8.5 m, facing the activity at the stop. Illustrative, unnamed.
import * as THREE from 'three';
import { loadNamed, place } from './figures.ts';
import type { Stage } from './render/stage.ts';

export interface StopPeople {
  /** camera and look-at point, metres */
  cam: [number, number];
  at: [number, number];
  /** [forward m, lateral m (+ right), kind] per person */
  people: [number, number, 'man' | 'woman' | 'priest'][];
}

export async function addStopPeople(stage: Stage, ground: (x: number, z: number) => number, stops: StopPeople[], parent?: THREE.Object3D): Promise<THREE.Group> {
  const group = new THREE.Group();
  group.name = 'People near the tour cameras (illustrative)';
  try {
    const [man, woman, priest] = await Promise.all([loadNamed('man'), loadNamed('woman'), loadNamed('priest')]);
    const t = { man, woman, priest };
    let n = 0;
    for (const s of stops) {
      const dx = s.at[0] - s.cam[0], dz = s.at[1] - s.cam[1], L = Math.hypot(dx, dz) || 1;
      const fx = dx / L, fz = dz / L, rx = -fz, rz = fx;   // forward, and right (camera faces −z: right is +x when forward is −z)
      for (const [f, l, kind] of s.people) {
        const x = s.cam[0] + fx * f + rx * l, z = s.cam[1] + fz * f + rz * l;
        const yaw = Math.atan2(s.at[0] - x, s.at[1] - z) + (kind === 'man' ? -Math.PI / 2 : Math.PI / 2);
        const person = place(t[kind], x, ground(x, z), z, yaw, n);
        person.rotation.y = yaw; // no random turn away from the work
        group.add(person);
        n++;
      }
    }
    group.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    (parent ?? stage.scene).add(group);
    stage.addDynamic(group);
    group.userData.moving = false;
    stage.markShadowsDirty();
  } catch { /* optional dressing: the stop reads without them */ }
  return group;
}
