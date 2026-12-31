// What Herod's temple tells the phone's lighter drawing (phone-lod.ts): its two closed rooms, and what never moves though it is outside the bake.
import * as THREE from 'three';
import type { Lighten } from './phone-lod.ts';
import { LEVEL } from './herod-plan.ts';

export function herodOnPhone(c: number): Lighten {
  const H = LEVEL.house, box = (x0: number, x1: number, h: number) => new THREE.Box3(new THREE.Vector3(x0 * c, (H + 0.1) * c, -9.3 * c), new THREE.Vector3(x1 * c, (H + h) * c, 9.3 * c));
  const near = (p: THREE.Vector3) => p.y > H * c && p.y < (H + 42) * c;
  return {
    rooms: [
      { box: box(-133, -114.4, 38), seen: (p) => near(p) && Math.abs(p.z) < 10 * c && p.x < -112 * c && p.x > -134 * c },
      { box: box(-112.6, -73.6, 38), seen: (p) => near(p) && Math.abs(p.z) < 40 * c && p.x > -115 * c && p.x < -20 * c },
    ],
    still: (m) => /^(Jerusalem hills|City |Whitened graves|Hill scrub|Terrace walls)/.test(m.name) || /^(Woodland|City wall)/.test(m.parent?.name ?? ''),
  };
}
