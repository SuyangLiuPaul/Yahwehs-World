// What each walk tells the phone's lighter drawing (phone-lod.ts): its closed rooms, and what never moves though it is outside the bake.
// Kept apart from the pages so a test can hold it against the built walks (tests/gallery/walk-phone-budget.test.ts).
import * as THREE from 'three';
import type { Lighten } from './phone-lod.ts';

const box = (c: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0 * c, y0, z0 * c), new THREE.Vector3(x1 * c, y1 * c, z1 * c));

/** The veil shuts the inner room from every eye but one at the cloth or past it (Ex 26:33). The boxes stop well under the sagging coverings. */
export function tabernacleOnPhone(c: number): Lighten {
  const inTent = (p: THREE.Vector3) => p.x < c * -5 && p.x > c * -35 && Math.abs(p.z) < c * 5 && p.y < c * 10;
  return {
    rooms: [{ box: box(c, -34.85, .05, -4.6, -25.2, 7.5, 4.6), seen: (p) => inTent(p) && p.x < c * -23.5 }, { box: box(c, -24.9, .05, -4.6, -5.6, 7.5, 4.6), seen: (p) => p.x > c * -26 }],
    still: (m) => /^(Ground|Plain to|Hill scrub|Terrace walls|Levite tents|Tribal camps|Guy ropes|Shrubs)/.test(m.name),
  };
}
/** The doors stand open to the east, so the outer room is seen from there and from within; the inner room's veil shuts it from every eye but one at the cloth or past it. */
export function templeOnPhone(c: number, lampstands: THREE.Vector3[]): Lighten {
  const inHouse = (p: THREE.Vector3) => Math.abs(p.z) < c * 10.5 && p.y < c * 30;
  return {
    rooms: [{ box: box(c, -29.8, .05, -9.8, -10.3, 19.8, 9.8), also: /^Cherub/, seen: (p) => inHouse(p) && p.x < c * -8 && p.x > c * -31 },
      { box: box(c, -9.7, .05, -9.8, 29.8, 29.5, 9.8), seen: (p) => p.x > c * 30 || (inHouse(p) && p.x > c * -11.5) }],
    still: (m) => /^(Jerusalem hills|Hill scrub|Terrace walls|Loaves|The sea)/.test(m.name) || /^Trees/.test(m.parent?.name ?? ''),
    sets: { at: lampstands, half: new THREE.Vector3(.75, 2, .75) },
  };
}
export const palaceOnPhone = (): Lighten => ({ still: (m) => /^(Jerusalem hills|Hill scrub|Terrace walls|Gold bucklers|Large gold shields|Throne lions)/.test(m.name) || /^Woodland/.test(m.parent?.name ?? '') });
export const nehemiahOnPhone = (): Lighten => ({ still: (m) => /^(Jerusalem hills|(building|city|dedication) · )/.test(m.name) || /^Woodland|state|city inside/.test(m.parent?.name ?? '') });
