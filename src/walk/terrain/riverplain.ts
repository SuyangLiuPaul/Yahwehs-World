// The river-plain kit (walks spec §2.5; ark MUST 1): gently rolling ground (± 3 m over 200 m), a river meander 300–400 m
// off catching the sky, low wooded rises, soft distant hills (far cards, not spikes), and a trampled, rutted
// construction yard 40 m round the hull — bare earth grading through patchy grass to full meadow by 60 m.
// Illustrative: the pre-flood landscape is not described anywhere in the text.
import { DISTANCE } from '../render/looks.ts';
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

const noise = new ImprovedNoise();
const N = (x: number, z: number, s = 0) => noise.noise(x, z, 91.3 + s);
const ss = THREE.MathUtils.smoothstep;

export interface RiverPlain {
  /** ground height, metres */
  height: (x: number, z: number) => number;
  /** distance (m) outside the hull's footprint (0 inside it) */
  yardDistance: (x: number, z: number) => number;
  /** the river: distance (m) from its centre line, and the water level */
  river: (x: number, z: number) => number;
  waterY: number;
}

/** `base` is the yard's level (the ark tour's eye heights stand on it); `halfL`, `halfW` the hull's footprint. */
export function riverPlain(base: number, halfL: number, halfW: number): RiverPlain {
  const yardDistance = (x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x) - halfL), Math.max(0, Math.abs(z) - halfW));
  // the meander: a sinuous line running roughly east–west some 330 m south of the hull
  const river = (x: number, z: number) => {
    const cz = -340 + 55 * Math.sin(x * 0.0062 + 0.7) + 24 * Math.sin(x * 0.017 + 2.1);
    return Math.abs(z - cz);
  };
  const waterY = base - 1.9;
  const height = (x: number, z: number) => {
    const yd = yardDistance(x, z);
    const roll = 2.6 * N(x * 0.005, z * 0.005, 1) + 0.9 * N(x * 0.017, z * 0.017, 2) + 0.25 * N(x * 0.06, z * 0.06, 3);
    // low wooded rises to the north and west, the land falling gently toward the river in the south
    const rise = 9 * ss(Math.hypot(x * 0.8, Math.max(0, z)), 220, 480) + 6 * ss(-x, 200, 450);
    const fall = -2.2 * ss(-z, 120, 300);
    let h = base + (roll + rise + fall) * ss(yd, 18, 75);
    // the yard: trampled level with ruts along the hull — but not across the way to the door (x ≈ 0, south side), which
    // feet and the ramp's traffic tread flat (and a visitor walking up to the ramp is not turned aside by a rut)
    if (yd < 75) h += -0.06 * Math.max(0, Math.sin(z * 2.1) * (1 - ss(yd, 4, 30))) * ss(yd, 1, 6) * (z < 0 ? ss(Math.abs(x), 3.5, 6.5) : 1);
    // the channel and its banks
    const rd = river(x, z);
    const bank = 1 - ss(rd, 12, 42);
    h = THREE.MathUtils.lerp(h, waterY - 1.6 * (1 - ss(rd, 0, 14)), bank);
    return h;
  };
  return { height, yardDistance, river, waterY };
}

/** Far hills: soft, wooded, rolling — never spikes. Metres above the plain's base. */
export function riverHills(x: number, z: number, base: number): number {
  const d = Math.hypot(x, z);
  const f = (a: number, s: number) => 0.5 + 0.5 * N(x * a, z * a, s);
  // Broader shoulders at the 217 m scale, with the mean height held fixed.
  const hills = 83 * f(.0015, 11) ** 1.6 + 52 * f(.0046, 13) - 8 + 16 * f(.011, 21) + 6 * f(.027, 24);
  const upland = ss(d, 1650, 3800) * (195 * f(.0009, 17) + 43 * f(.004, 18));
  return base + DISTANCE.hills.meadow * (hills * ss(d, 520, 1460) + upland);
}
