// Metres; +x is east, +z is south. A village on a narrow limestone ridge: houses on the level top, a gate and its square on the east side, terraces that step
// down from the square, and the fields at their foot. Scripture names the gate, the well near it, the fields and the threshing floor; it gives no measure and
// no distance, so the plan is ours. Two times share it: the days of Ruth and David, and the night of Luke 2.
import * as THREE from 'three';
import { N } from './voyage-plan.ts';

const ss = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
export type WalkState = 'harvest' | 'evening' | 'night';
export const ORDER: readonly WalkState[] = ['harvest', 'harvest', 'evening', 'harvest', 'harvest', 'harvest', 'night', 'night'];
export const STATE_OF_STOP = (i: number): WalkState => ORDER[Math.max(0, Math.min(7, i))]!;

/** the terrace walls stand where u (x less the bend of the slope) is one of these */
export const EDGES = [31, 38.5, 46, 54.5, 63] as const;
export const DROP = 1.5;
export const bend = (z: number) => 2.6 * Math.sin(z / 19 + 0.6) + 0.9 * Math.sin(z / 7.7 + 2) + 0.0042 * z * z;
/** height across the slope, in steps (k = 0) or worn to one slope (k = 1) */
const steps = (u: number) => { let h = 0; for (const e of EDGES) if (u > e) h -= DROP; return h - 0.035 * Math.max(0, Math.min(u, 120) - 26); };
const worn = (u: number) => -DROP * EDGES.length * ss(u, EDGES[0] - 6, EDGES[4] + 7) - 0.035 * Math.max(0, Math.min(u, 120) - 26);
export const road = (x: number) => 2.4 * Math.sin((x - 20) / 17) * ss(x, 20, 34);
/** how far the steps hold: to the north of them lies open pasture */
export const pasture = (z: number) => ss(-z, 33, 40);
export const FLOOR = { x: 76, z: 36, r: 7.6, y: -8.05 } as const;
export const FOLD = { x: 110, z: 12, r: 6.4 } as const;
export const FIELD = { x0: 74, x1: 101, z0: -33, z1: -9 } as const;
export const WELL = { x: 23.4, z: 9.2 } as const;
export const GATE = { x0: 9.6, x1: 15.6, half: 1.75, top: 5.7 } as const;
export const HOUSE = { x0: -14.6, x1: -6.2, z0: 4.6, z1: 13.4, split: 9.1, up: 0.6, top: 3.05, door: -12.3 } as const;

/** the ground near the village, without the edges being softened; `wall` tells on which side of a terrace edge to measure */
export function ground(x: number, z: number): number {
  const u = x - bend(z), open = Math.max(pasture(z), ss(z, 58, 66)), way = 1 - ss(Math.abs(z - road(x)), 1.9, 3.3), k = Math.max(open, way * ss(x, 24, 28) * (1 - ss(x, 80, 88)));
  let h = k >= 1 ? worn(u) : lerp(steps(u), worn(u), k);
  h += open * (1.1 * N(x * 0.045, z * 0.045, 3) + 0.25 * N(x * 0.17, z * 0.17, 4)) * ss(x, 24, 34);
  // the ridge is long from west to east: it falls away north and south of the houses, and to the west
  h -= 0.30 * Math.max(0, Math.abs(z) - 37) * (1 - ss(x, 24, 50)) + 0.16 * Math.max(0, -x - 44);
  if (x > 62) h += ss(x, 64, 76) * 0.28 * N(x * 0.05, z * 0.05, 5);
  const r = Math.hypot(x - FLOOR.x, z - FLOOR.z); if (r < 17) h = lerp(FLOOR.y, h, ss(r, 9.2, 17));
  const f = Math.hypot(x - FOLD.x, z - FOLD.z); if (f < 14) h = lerp(-10.6, h, ss(f, 9, 14));
  return h;
}
export const LIMIT = { x0: -36, x1: 124, z: 62 } as const;
export const walkFloor = (x: number, z: number) => x < LIMIT.x0 || x > LIMIT.x1 || Math.abs(z) > LIMIT.z ? 90 : ground(x, z);
export const solid = (x: number, base: number, z: number, w: number, h: number, d: number) => new THREE.Box3(new THREE.Vector3(x - w / 2, base, z - d / 2), new THREE.Vector3(x + w / 2, base + h, z + d / 2));
/** barley that still stands: strips that run west to east, each cut up to its reaper (none cut north of them) */
export const STRIPS = [[-9, 92.4], [-11.6, 89.0], [-14.2, 85.4]] as const, STRIP = 2.6;
export const standing = (x: number, z: number) => { if (x < FIELD.x0 || x > FIELD.x1 || z < FIELD.z0 || z > FIELD.z1) return false; for (const [top, at] of STRIPS) if (z <= top && z > top - STRIP) return x > at; return true; };

export type Job = 'reap' | 'glean' | 'toss' | 'sweep' | 'draw' | 'tend' | 'watch';
export interface Hand { x: number; z: number; yaw: number; job: Job; cast: 'young' | 'elder' | 'father' | 'mason' | 'smith' | 'woman' | 'maid' | 'mother'; tall: number; when: WalkState }
/** the few whose hands are at work near the visitor */
export const HANDS: readonly Hand[] = [
  { x: 91.7, z: -10.2, yaw: 1.5, job: 'reap', cast: 'smith', tall: 1.74, when: 'harvest' },
  { x: 88.3, z: -12.8, yaw: 1.65, job: 'reap', cast: 'mason', tall: 1.70, when: 'harvest' },
  { x: 84.7, z: -15.4, yaw: 1.5, job: 'reap', cast: 'young', tall: 1.72, when: 'harvest' },
  { x: 86.4, z: -8.6, yaw: 0.5, job: 'glean', cast: 'maid', tall: 1.60, when: 'harvest' },
  { x: 81.6, z: -11.2, yaw: 0.9, job: 'glean', cast: 'mother', tall: 1.61, when: 'harvest' },
  { x: 75.3, z: 35.9, yaw: 1.9, job: 'toss', cast: 'mason', tall: 1.72, when: 'evening' },
  { x: 76.7, z: 32.2, yaw: 0.35, job: 'toss', cast: 'smith', tall: 1.75, when: 'evening' },
  { x: 80.4, z: 38.9, yaw: -2.1, job: 'sweep', cast: 'young', tall: 1.69, when: 'evening' },
  { x: 24.45, z: 8.35, yaw: -0.89, job: 'draw', cast: 'maid', tall: 1.62, when: 'harvest' },
  { x: 41.4, z: -46.6, yaw: 2.0, job: 'tend', cast: 'young', tall: 1.52, when: 'harvest' },
  { x: 107.9, z: 21.9, yaw: 2.2, job: 'watch', cast: 'mason', tall: 1.73, when: 'night' },
];
export const FIRE = { x: 110.2, z: 22.4 } as const;
/** ten elders (Ruth 4:2) on the two benches by the gate: x, z, facing */
export const ELDERS = [...[0, 1, 2, 3, 4].map((i) => [17.55 + i * 1.02, -8.28, 0.06 * (i - 2)] as const), ...[0, 1, 2, 3, 4].map((i) => [16.22, -7.0 + i * 1.02, Math.PI / 2 + 0.05 * (i - 2)] as const)] as const;
/** others, farther off: x, z, facing, who, doing what, when */
export const OTHERS = [
  [19.4, 3.5, 2.6, 'man', 'listen', 'harvest'], [20.4, 4.3, 2.9, 'woman', 'stand', 'harvest'], [21.2, 3.7, 3.2, 'man', 'stand', 'harvest'], [26.1, 7.3, -0.95, 'woman', 'water-jar', 'harvest'], [20.9, 12.1, 1.2, 'woman', 'stand', 'harvest'],
  [8.2, 0.9, 1.6, 'man', 'carry-basket', 'harvest'], [2.1, -1.2, 1.4, 'woman', 'water-jar', 'harvest'], [44.2, 3.9, 1.4, 'man', 'carry-basket', 'harvest'], [58.5, -1.9, -1.7, 'woman', 'carry-basket', 'harvest'], [79.2, -7.2, 2.1, 'man', 'stand', 'harvest'], [101.5, -4.2, -2.3, 'youth', 'carry-basket', 'harvest'],
  [82.5, 31.2, -2.3, 'man', 'stand', 'evening'], [71.6, 41.6, 1.0, 'youth', 'carry-basket', 'evening'],
] as const;
/** shepherds who sit by the fire (Luke 2:8): x, z, pose, who */
export const WATCH = [[109.5, 20.6, 'side', 'young'], [111.7, 21.5, 'sit', 'elder'], [109.4, 24.0, 'sit', 'young']] as const;
