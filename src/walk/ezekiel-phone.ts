// What this walk tells the phone's lighter drawing (phone-lod.ts): its two rooms, and what never moves though it is outside the bake.
import * as THREE from 'three';
import type { Lighten } from './phone-lod.ts';
import { LEVEL } from './ezekiel-plan.ts';

export function ezekielOnPhone(c: number): Lighten {
  const H = LEVEL.house, box = (x0: number, x1: number) => new THREE.Box3(new THREE.Vector3(x0 * c, (H + 0.1) * c, -9.3 * c), new THREE.Vector3(x1 * c, (H + 29) * c, 9.3 * c));
  const near = (p: THREE.Vector3) => p.y > H * c && p.y < (H + 30) * c;
  return {
    rooms: [
      { box: box(-134.5, -115.5), seen: (p) => near(p) && Math.abs(p.z) < 10 * c && p.x < -73 * c && p.x > -135 * c },
      { box: box(-112.6, -73.6), seen: (p) => near(p) && Math.abs(p.z) < 40 * c && p.x > -135 * c && p.x < -20 * c },
    ],
    still: (m) => /^(Jerusalem hills|Hill scrub|Olive|Fruit|Grass at the water)/.test(m.name),
  };
}
