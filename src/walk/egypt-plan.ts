// Metres; +x is east, +z is south. The river is on the west and flows north. East of it lie the fields, then one of the store cities, and far on to the east the
// pasture of Goshen, with a canal that leaves the river on the south. Scripture names the river with its reeds (Gen 41:2), the cities with the fields round each
// (41:48), the storehouses (41:56) and Goshen (47:1). It gives no measure and names no store city here, so the plan is ours and the distances are drawn in.
import * as THREE from 'three';
import { N } from './voyage-plan.ts';

const ss = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
/** the years of plenty; the years of famine, when Jacob came (45:6, 47:4); the years after it (47:27-28) */
export type WalkState = 'plenty' | 'famine' | 'after';
export const ORDER: readonly WalkState[] = ['plenty', 'plenty', 'plenty', 'plenty', 'famine', 'famine', 'after'];
export const STATE_OF_STOP = (i: number): WalkState => ORDER[Math.max(0, Math.min(ORDER.length - 1, i))]!;

// ── water ──
export const RIVER = { wide: 95 } as const;
export const riverE = (z: number) => -58 + 3 * Math.sin(z / 27) + 1.4 * Math.sin(z / 11 + 1);
/** height of the water, in the good years and in the lean ones (that the river ran low is only likely) */
export const LEVEL = { plenty: -1.35, famine: -2.45, after: -1.35 } as const;
export const canalZ = (x: number) => 80 - 34 * ss(x, 66, 158) + 1.8 * Math.sin(x / 17);
export const CANAL = { half: 4.6, x1: 262 } as const;

// ── the store city ──
/** the walled court of the storehouses */
export const COURT = { x0: 11, x1: 66, z0: -18, z1: 18, wall: 1.1, high: 3.3 } as const;
export const GATE = { z0: 2, z1: 6 } as const;
export const SILO = { r: 3.1, h: 7.2, z: -9.5 } as const;
export const SILOS = [17, 24.2, 31.4, 38.6, 45.8] as const;
/** how far a silo's wall stands from its axis at a part t (0 to 1) of its height */
export const siloR = (t: number) => SILO.r * (1 - Math.min(1, t) ** 2.6) ** 0.55;
/** the brick terrace behind the silos, from which they are filled, and the stair up to it */
export const TERRACE = { x0: 11, x1: 49.4, z0: -18, z1: -11.9, y: 5 } as const;
export const STAIR = { x0: 49.4, x1: 59.9, z0: -18, z1: -14.9, n: 25 } as const;
/** height of the stair as a slope */
export const stairY = (x: number) => TERRACE.y * THREE.MathUtils.clamp((STAIR.x1 - x) / (STAIR.x1 - STAIR.x0), 0, 1);

// ── the fields ──
export const FIELDS = { x0: -44, x1: 5, z0: -66, z1: 66, w: 12.25, d: 16.5 } as const;
/** how far inside a field a place is: negative on its bank */
export const dyke = (x: number, z: number) => { const u = ((x - FIELDS.x0) % FIELDS.w + FIELDS.w) % FIELDS.w, v = ((z - FIELDS.z0) % FIELDS.d + FIELDS.d) % FIELDS.d; return Math.min(u, FIELDS.w - u, v, FIELDS.d - v); };
export const inFields = (x: number, z: number) => x > FIELDS.x0 && x < FIELDS.x1 && z > FIELDS.z0 && z < FIELDS.z1;
/** the plot that is being cut in the good years, and which part of it still stands */
export const CUT = { x0: -43, x1: -20.4, z0: 17.2, z1: 32 } as const;
export const standing = (x: number, z: number) => {
  if (!inFields(x, z) || dyke(x, z) < 0.75) return false;
  if (x > CUT.x0 && x < CUT.x1 && z > CUT.z0 && z < CUT.z1) { for (const [top, at] of STRIPS) if (z <= top && z > top - STRIP) return x > at; return z < STRIPS.at(-1)![0] - STRIP; }
  const i = Math.floor((x - FIELDS.x0) / FIELDS.w), j = Math.floor((z - FIELDS.z0) / FIELDS.d); return (i * 5 + j * 3) % 7 !== 2;
};
/** each strip is cut from west to east up to its reaper: its south edge, and how far it is cut */
export const STRIPS = [[31.6, -24.6], [29.0, -28.4], [26.4, -31.8]] as const, STRIP = 2.6;

// ── Goshen ──
export const CAMP = { x: 200, z: -4 } as const;
/** tents: x, z, turn, length, breadth, height, which of the four shapes */
export const TENTS_AT = [
  [186.5, -14.5, 0.35, 8.2, 4.8, 2.1, 0], [198, -19.5, 0.05, 9.4, 5.2, 2.3, 3], [210.5, -15.5, -0.35, 7.8, 4.6, 2.1, 1], [222, -23, -0.2, 8.4, 4.8, 2.0, 0],
  [176, -26, 0.5, 7.6, 4.4, 2.0, 1], [204, -33, 0.1, 8.0, 4.8, 2.1, 2], [188, -35, 0.25, 7.4, 4.4, 1.9, 3], [232, -36, -0.4, 7.8, 4.6, 2.0, 1],
] as const;
/** houses of mud brick, built in the years after: x, z, breadth, depth, height */
export const HOUSES_AFTER = [[172, -12.5, 7.2, 5.6, 3.0], [223.5, -9.5, 8, 6, 3.1], [236, -14, 6.6, 5.6, 2.9], [162, -22, 6.6, 5.6, 2.9]] as const;
export const HEARTH = { x: 203.4, z: -9.6 } as const;
export const PEN = { x: 226, z: 10, r: 5.4 } as const;
/** the track from the city to Goshen, and on toward Canaan */
export const roadZ = (x: number) => 4 + 9 * ss(x, 66, 120) - 13 * ss(x, 130, 190) + 2 * Math.sin(x / 21);

/** the low noise of the plain */
const plain = (x: number, z: number) => 0.16 * N(x * 0.035, z * 0.035, 3) + 0.05 * N(x * 0.17, z * 0.17, 4);
const town = (x: number, z: number) => ss(-Math.max(8 - x, x - 74, -80 - z, z - 24), -4, 2);
export function ground(x: number, z: number): number {
  const far = ss(Math.abs(z), 100, 121), d = x - riverE(z), w = -d - RIVER.wide; let h = plain(x, z) * (1 - town(x, z));
  // the pasture rises and falls a little
  h += ss(x, 120, 160) * (1 - ss(x, 262, 285)) * 0.55 * N(x * 0.03, z * 0.03, 6);
  if (inFields(x, z)) { const e = dyke(x, z); h += lerp(0.30, -0.18, ss(e, 0.35, 1.0)); }
  else { const o = Math.hypot(Math.max(FIELDS.x0 - x, x - FIELDS.x1, 0), Math.max(FIELDS.z0 - z, z - FIELDS.z1, 0)); if (o < 1) h += 0.30 * (1 - ss(o, 0.1, 1)); }
  // the river: a low bank, a slope of silt, and the bed
  const bank = Math.max(d, w), dip = bank > 0 ? -1.45 * (1 - ss(bank, 0, 8.5)) + 0.35 * Math.exp(-(((bank - 11) / 3.4) ** 2)) : Math.max(-4.6, -1.45 + bank * 0.2);
  if (bank < 24) h = lerp(h * ss(bank, 0, 14) + dip, h, far);
  // the canal, with the earth that was dug out of it along both sides
  if (x > riverE(z) - 6 && x < CANAL.x1 + 8 && z > 30) { const c = Math.abs(z - canalZ(x)) + 9 * ss(x, CANAL.x1 - 6, CANAL.x1 + 8), on = ss(x, riverE(z) + 2, riverE(z) + 16); if (c < 12) h = lerp(h, Math.min(h, -2.7 + 2.7 * ss(c, 1.6, 6.6)) + 0.42 * Math.exp(-(((c - 8) / 1.7) ** 2)), on); }
  return h;
}
export const LIMIT = { x0: -56, x1: 258, z0: -76, z1: 74 } as const;
/** where a walker may stand: dry land inside the limits */
export const walkFloor = (x: number, z: number) => x < LIMIT.x0 || x > LIMIT.x1 || z < LIMIT.z0 || z > LIMIT.z1 || x - riverE(z) < 1.2 || Math.abs(z - canalZ(x)) < 4.2 ? 90 : ground(x, z);
export const solid = (x: number, base: number, z: number, w: number, h: number, d: number) => new THREE.Box3(new THREE.Vector3(x - w / 2, base, z - d / 2), new THREE.Vector3(x + w / 2, base + h, z + d / 2));

// ── people ── none of them is Joseph, and none has a name
export type Job = 'reap' | 'gather' | 'pour' | 'haul' | 'write' | 'scoop' | 'hold' | 'tend';
export interface Hand { x: number; z: number; /** feet; the ground when left out */ y?: number; yaw: number; job: Job; cast: 'young' | 'elder' | 'father' | 'mason' | 'smith' | 'woman' | 'maid' | 'mother'; tall: number; when: readonly WalkState[]; /** haul: where on his round he starts, 0 to 1 */ at?: number; /** cloth of Egypt: pale linen */ linen?: boolean }
const P = ['plenty'] as const, F = ['famine'] as const, A = ['after'] as const, top = TERRACE.y;
export const HANDS: readonly Hand[] = [
  { x: -25.3, z: 30.2, yaw: 1.5, job: 'reap', cast: 'smith', tall: 1.73, when: P, linen: true },
  { x: -29.1, z: 27.7, yaw: 1.6, job: 'reap', cast: 'young', tall: 1.70, when: P, linen: true },
  { x: -32.5, z: 25.1, yaw: 1.5, job: 'reap', cast: 'smith', tall: 1.68, when: P, linen: true },
  { x: -33.3, z: 31.0, yaw: -0.9, job: 'gather', cast: 'maid', tall: 1.60, when: P, linen: true },
  { x: 31.4, z: -12.62, y: top, yaw: 0, job: 'pour', cast: 'young', tall: 1.72, when: P, linen: true },
  { x: 24.2, z: -12.62, y: top, yaw: 0, job: 'pour', cast: 'smith', tall: 1.70, when: P, linen: true },
  { x: 28.1, z: -13.15, y: top, yaw: 1.45, job: 'write', cast: 'young', tall: 1.71, when: P, linen: true },
  { x: 0, z: 0, yaw: 0, job: 'haul', cast: 'smith', tall: 1.72, when: P, at: 0.05, linen: true },
  { x: 0, z: 0, yaw: 0, job: 'haul', cast: 'young', tall: 1.70, when: P, at: 0.38, linen: true },
  { x: 0, z: 0, yaw: 0, job: 'haul', cast: 'smith', tall: 1.69, when: P, at: 0.70, linen: true },
  { x: -51, z: 9.9, yaw: -1.75, job: 'tend', cast: 'young', tall: 1.66, when: P, linen: true },
  { x: 27.05, z: -3.3, yaw: -1.65, job: 'scoop', cast: 'smith', tall: 1.72, when: F, linen: true },
  { x: 26.75, z: -1.95, yaw: 3.05, job: 'hold', cast: 'mother', tall: 1.60, when: F },
  { x: 24.0, z: -2.35, yaw: 1.75, job: 'write', cast: 'young', tall: 1.71, when: F, linen: true },
  { x: 191.2, z: 13.2, yaw: 2.5, job: 'tend', cast: 'mason', tall: 1.72, when: F },
  { x: 200.5, z: 9.6, yaw: 2.9, job: 'tend', cast: 'father', tall: 1.70, when: F },
  { x: 205.2, z: 15.8, yaw: -2.2, job: 'tend', cast: 'smith', tall: 1.72, when: A },
];
/** the round of those who carry: up the stair, along the terrace, and back by its north side: x, y, z */
export const ROUND: readonly (readonly [number, number, number])[] = [[61.6, 0, -13.6], [61.4, 0, -16.1], [59.9, 0, -16.1], [49.4, top, -16.1], [43, top, -15.2], [28.5, top, -15.0], [26.6, top, -16.0], [30, top, -17.0], [44, top, -17.0], [49.4, top, -17.1], [59.9, 0, -17.1], [63.4, 0, -16.4], [63.4, 0, -13.2]];
/** the crowd: x, y (null: the ground), z, facing, who, doing what, when */
export const OTHERS = [
  // about the court and the gate while the grain comes in
  [57.6, null, -9.2, 2.6, 'man', 'stand', 'plenty'], [16.5, null, 2.6, 1.4, 'man', 'carry-basket', 'plenty'], [21.5, null, 5.2, -1.7, 'youth', 'stand', 'plenty'], [39.5, null, 4.4, 0.6, 'man', 'carry-basket', 'plenty'], [47.5, null, 0.5, 1.2, 'man', 'carry-basket', 'plenty'], [5.5, null, 3.2, 1.5, 'man', 'carry-basket', 'plenty'], [-3.5, null, 2.4, 1.5, 'woman', 'carry-basket', 'plenty'], [44.5, top, -16.6, 1.7, 'man', 'stand', 'plenty'],
  [-38.8, null, 14.2, -0.6, 'woman', 'water-jar', 'plenty'], [-22.5, null, 34.8, -0.4, 'man', 'stand', 'plenty'], [33.5, null, 21.8, 1.2, 'woman', 'water-jar', 'plenty'],
  // those who come to buy
  [28.6, null, -0.5, 2.9, 'man', 'listen', 'famine'], [28.0, null, 0.9, 2.7, 'woman', 'stand', 'famine'], [29.7, null, 0.6, 2.6, 'elder', 'stand', 'famine'], [30.9, null, 2.2, 2.5, 'woman', 'stand', 'famine'], [32.7, null, 1.3, 2.4, 'elder', 'stand', 'famine'], [33.9, null, 3.2, 2.5, 'man', 'listen', 'famine'], [35.4, null, 1.9, 2.3, 'woman', 'stand', 'famine'], [36.8, null, 3.7, 2.4, 'man', 'stand', 'famine'], [30.4, null, -2.6, -1.4, 'man', 'stand', 'famine'], [7.2, null, 4.2, 1.5, 'woman', 'stand', 'famine'], [40.6, null, -3.6, -0.4, 'man', 'guard', 'famine'],
  // the company in Goshen
  [196.6, null, 0.4, 2.9, 'woman', 'stand', 'famine'], [198.2, null, -0.6, -2.6, 'woman', 'listen', 'famine'], [197.6, null, 1.6, 2.0, 'child', 'stand', 'famine'], [209.5, null, -2.4, -0.4, 'man', 'carry-basket', 'famine'], [187.4, null, -6.2, 0.9, 'woman', 'carry-basket', 'famine'], [214.8, null, 5.6, -1.6, 'youth', 'stand', 'famine'],
  [207.2, null, -6.4, -0.7, 'woman', 'water-jar', 'after'], [217.5, null, -3.2, 0.5, 'man', 'stand', 'after'], [218.6, null, -2.3, -2.4, 'elder', 'listen', 'after'], [189.4, null, -2.6, 0.7, 'woman', 'carry-basket', 'after'], [193.6, null, 2.2, 1.1, 'child', 'stand', 'after'], [194.7, null, 3.0, -1.9, 'child', 'stand', 'after'], [177.5, null, -6.4, 0.9, 'woman', 'stand', 'after'], [224.6, null, -4.2, -0.5, 'youth', 'carry-basket', 'after'],
] as const;
/** those who sit at the hearth in Goshen in the evening: x, z, pose, who */
export const WATCH = [[201.9, -10.8, 'side', 'woman'], [204.9, -10.6, 'sit', 'elder'], [202.1, -8.4, 'sit', 'young']] as const;
