// The crossing of the sea (Exodus 14): where everything is, as numbers only (no scene). Metres; +x is east, +z south, y the height above the
// sea's own level. The people go from the west shore (x = -HALF) to the far shore (x = HALF); the way between lies along z = 0.
//
// Which sea it was and which place is debated, and the text measures nothing: not how wide it was from shore to shore, how deep, how wide
// the way through or how high the water stood. Written: a camp by the sea, shut in (14:2-3); water divided, a wall on the right and on the
// left, dry ground between them (14:21-22, 29); waters that "stood upright as a heap" (15:8).
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

export const HALF = 120, DEEP = 18;
const noise = new ImprovedNoise();
export const N = (x: number, z: number, s = 0) => noise.noise(x, z, 31.7 + s);
export const rnd = (n: number, k = 0) => { let h = (n * 374761393 + k * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;

/** the two shorelines at z: the sea opens wide to the north and the south */
export const shoreWest = (z: number) => -HALF + 3 * Math.sin(z / 31) + 2 * Math.sin(z / 12.5 + 1) - 2 - Math.min(600, Math.max(0, Math.abs(z) - 64) ** 1.12 * 0.17);
export const shoreEast = (z: number) => HALF + 3.5 * Math.sin(z / 27 + 2) + 2 * Math.sin(z / 11) - 1 + Math.min(1500, Math.max(0, Math.abs(z) - 60) ** 1.18 * 0.3);
/** metres into the sea from the nearer shore (negative on land) */
export const offshore = (x: number, z: number) => Math.min(x - shoreWest(z), shoreEast(z) - x);

/** Half the width of the way through, at the foot of the water. The same sum stands in the ground's shader (crossing-shore.ts). */
export const halfWidth = (x: number) => 11.8 + 1.3 * Math.sin(x / 21 + 2.4) + 0.9 * Math.sin(x / 8.3 + 1.1) + 6 * Math.exp(-Math.max(0, HALF - Math.abs(x)) / 11);
/** How far the water stands over its own level at the edge of the way ("as a heap", 15:8). At the shore it ends in a steep head. */
export const heaped = (x: number) => ss(HALF - Math.abs(x), -2, 21) * (5.2 + 0.7 * Math.sin(x / 13 + 1) + 0.35 * Math.sin(x / 5.1)) + 0.5 * ss(HALF - Math.abs(x), 0, 5) * (1 - ss(HALF - Math.abs(x), 16, 30)) * (Math.sin(x / 1.9) + 0.6 * Math.sin(x / 3.1 + 2));
/** How far to the side the heap lies down again to the level of the sea. */
export const LIE = 62;

/** Bare rock of the hills that shut the camp in (14:3), and of those behind the far shore: far below the ground where there is none. */
export function hills(x: number, z: number, out?: { scree: number }): number {
  const az = Math.abs(z), west = x < 0, inland = -offshore(x, z); if (inland < 6) { if (out) out.scree = 0; return -40; }
  const wx = x + 9 * N(x * 0.014, z * 0.014, 41) + 3 * N(x * 0.05, z * 0.05, 43), wz = az + 9 * N(x * 0.014, z * 0.014, 45) + 3 * N(x * 0.05, z * 0.05, 47);
  // the valley of the camp runs west between the two masses; behind the far shore a wadi goes on east
  const gate = west ? 74 + 10 * Math.sin(x / 47) + 0.05 * Math.max(0, -x - 300) : 62 + 14 * Math.sin(x / 55 + 2) + 0.10 * Math.max(0, x - 150);
  const back = wz - gate, open = ss(inland, west ? 10 : 34, west ? 70 : 150);
  let h = -40;
  if (back > -30) {
    // buttresses at joints in the rock, each with its own height, so that the front is broken up and never one even slope
    const s1 = 58, s2 = 23, iu = Math.floor(wx / s1), iv = Math.floor(wx / s2), f1 = wx / s1 - iu, f2 = wx / s2 - iv, e1 = Math.min(f1, 1 - f1) * s1, e2 = Math.min(f2, 1 - f2) * s2, side = (z > 0 ? 500 : 0) + (west ? 0 : 9000);
    const push = 16 * (rnd(iu + side, 3) - 0.5) + 8 * (rnd(iv + side, 4) - 0.5), top = (west ? 46 : 58) + 40 * rnd(iu + side, 5) + 15 * (rnd(iv + side, 6) - 0.5), t = back + push;
    const rise = 6 + top * (1 - Math.exp(-Math.max(0, t) / 34)) + 0.42 * Math.max(0, t) * (0.6 + 0.6 * (0.5 + 0.5 * N(x * 0.006, z * 0.006, 49)));
    // the skyline: horns and saddles, never one round back
    const horn = 1 - Math.abs(N(wx * 0.013, wz * 0.013, 63)) * 1.9, notch = 1 - Math.abs(N(wx * 0.041, wz * 0.041, 65)) * 2, rib = 1 - Math.abs(N(wx * 0.10, wz * 0.055, 67)) * 2;
    h = t < 0 ? t * 1.6 : rise * ss(t, -6, 26) * (0.72 + 0.42 * horn) + ss(t, 4, 40) * (7.5 * (notch - 0.55) + 3.6 * (rib - 0.5)) - 9 * (1 - ss(e1, 0, 9)) - 5 * (1 - ss(e2, 0, 4));
    // beds of rock: it goes up in tall steps with ledges
    if (h > 6) { const step = 13 + 9 * rnd(iv + side, 7), q = h / step + rnd(iu + side, 8), n = Math.floor(q), f = q - n, g = f < 0.6 ? f * 0.38 : 0.228 + (f - 0.6) / 0.4 * 0.772; h += (g - f) * step * 0.8; h += 1.8 * N(x * 0.035, z * 0.035, 51) + 0.5 * N(x * 0.14, z * 0.14, 53); }
    h = h * open - 12 * (1 - open);
  }
  const s = (back + 24 + 7 * N(x * 0.02, z * 0.02, 55)) * 0.46 * open - 0.4 + 1.2 * N(x * 0.06, z * 0.06, 57) * ss(back, -24, -6), scree = Math.min(s, 17 + 9 * N(x * 0.017, 5.5, 59));
  if (out) out.scree = ss(scree - h, -1.6, 0.1);
  return Math.max(h, scree);
}

/** The ground people walk on: the shores and the bed of the sea. */
export function ground(x: number, z: number): number {
  const d = offshore(x, z), roll = 0.5 + 0.5 * N(x * 0.03, z * 0.03, 11);
  if (d > 0) {
    const s = ss(d, 0, 88);
    return -DEEP * s - 0.06 * d * Math.exp(-d / 13) + 0.34 * s * N(x / 13, z / 24, 13) + 0.9 * ss(Math.abs(z), 14, 40) * N(x / 21, z / 21, 15);
  }
  const inland = -d, west = x < 0, rough = ss(inland, 8, 60);
  let h = (west ? 2.6 : 4.4) * (1 - Math.exp(-inland / (west ? 30 : 28))) + rough * (0.7 * (roll - 0.5) + 0.10 * N(x * 0.21, z * 0.21, 17));
  h += (west ? 0.012 : 0.03) * Math.max(0, inland - 60);
  // a dry runnel comes down through the camp's valley to the shore
  if (west) { const r = Math.abs(z + 27 + 9 * N(x * 0.02, 2.2, 19)); h -= 0.35 * (1 - ss(r, 0.3, 2.6)) * rough; }
  return h;
}
export const height = (x: number, z: number) => Math.max(ground(x, z), hills(x, z));

/** Far off, to the horizon: hills on both sides of an open sea. */
export function farHeight(x: number, z: number): number {
  const d = offshore(x, z); if (d > 0) return -DEEP * ss(d, 0, 88) - 6;
  const inland = -d, near = height(x, z), k = ss(Math.hypot(x, z), 520, 900), west = x < 0, az = Math.abs(z);
  const ridge = (s: number, o: number) => 1 - Math.abs(N(x * s + o, z * s - o, 61 + o)), valley = west ? ss(az, 90, 420) : ss(az, 80, 360);
  const m = ss(inland, 20, 320) * (0.10 + 0.90 * valley) * (west ? 150 : 250) * (0.30 + 0.95 * ridge(0.0021, 3) ** 2 * 0.85 + 0.30 * ridge(0.0063, 7) ** 2 + 0.08 * ridge(0.019, 9)) + (west ? 190 : 420) * ss(Math.abs(x), 1500, 4200) * ridge(0.0009, 5) ** 2;
  return (near - 14) * (1 - k) + k * Math.max(ground(x, z), m);
}

/** Where the pillar stands at each hour. Written: before the camp, then behind it between the two camps (14:19-20). At daybreak its place is not written. */
export const PILLAR = { camp: { x: -146, z: 60 }, night: { x: -292, z: 4 }, watch: { x: -292, z: 4 }, morning: { x: HALF + 262, z: -52 } } as const;
/** Moses on the shore beside the way in (14:16, 21). */
export const MOSES = { x: -128.5, z: 7.2 } as const;
/** The kneading bowls (12:34), beside the lane through the camp. */
export const BOWLS = { x: -182, z: -7.6 } as const;

/** The way the people take, and how wide they spread on it: x, z, half width. */
export const ROUTE: readonly (readonly [number, number, number])[] = [[-218, 0, 3.2], [-160, 0, 3.8], [-126, 0, 6], [-100, 0.4, 7.2], [0, -0.6, 7.6], [102, 0.5, 7.2], [134, 0, 7], [180, -2, 9], [250, -9, 10]];
export function routeAt(x: number, lane: number): number {
  let i = 1; while (i < ROUTE.length - 1 && ROUTE[i]![0] < x) i++;
  const [x0, z0, w0] = ROUTE[i - 1]!, [x1, z1, w1] = ROUTE[i]!, k = clamp((x - x0) / (x1 - x0), 0, 1);
  return z0 + (z1 - z0) * k + lane * (w0 + (w1 - w0) * k);
}

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, Math.min(z0, z1)), new THREE.Vector3(x1, y1, Math.max(z0, z1)));
/** The water is solid: its two walls while it stands, the whole sea when it does not. */
export function waterSolids(divided: boolean): THREE.Box3[] {
  const out: THREE.Box3[] = [];
  if (divided) for (let x = -HALF - 14; x < HALF + 14; x += 2) for (const side of [-1, 1]) { const foot = Math.min(halfWidth(x), halfWidth(x + 2)) - 1.1; if (offshore(x + 1, side * (foot + 3)) > -1.5) out.push(box(x, x + 2, -DEEP - 3, 14, side * foot, side * (foot + 26))); }
  for (let z = -236; z < 236; z += 2) if (!divided || Math.abs(z + 1) > 24) out.push(box(shoreWest(z + 1) + 0.4, 0, -DEEP - 3, 14, z, z + 2), box(0, shoreEast(z + 1) - 0.4, -DEEP - 3, 14, z, z + 2));
  return out;
}

/** The line the tour's own camera takes down the way, x and z, and the places where it stands: the people part round it. */
const LANE: readonly (readonly [number, number, number])[] = [[-206, 2, 1], [-188, 2, 2.8], [-172, 2, 3.4], [-160, 2, 2.4], [-148, 3, 2], [-136, 2.6, 2.2], [-124, 1, 1.8], [-96, -1.2, 1.8], [-46, -3.4, 1.8], [-32, -3.4, 3.2], [-18, -3.4, 2.6], [14, -3.1, 2.8], [30, -2.8, 2.8], [42, -2.8, 3.2], [56, -2.5, 2.8], [72, -2, 3.2], [88, -1.6, 1.4]];
export function part(x: number, z: number): number {
  if (x <= LANE[0]![0] || x >= LANE[LANE.length - 1]![0]) return z;
  let i = 1; while (LANE[i]![0] < x) i++;
  const [x0, z0, r0] = LANE[i - 1]!, [x1, z1, r1] = LANE[i]!, k = (x - x0) / (x1 - x0), ends = Math.min(1, (x - LANE[0]![0]) / 9, (LANE[LANE.length - 1]![0] - x) / 9), at = z0 + (z1 - z0) * k, room = (r0 + (r1 - r0) * k) * ends, off = z - at, side = off < 0 ? -1 : 1;
  return Math.abs(off) < room * 1.9 ? at + side * (room + Math.abs(off) * 0.9 / 1.9) : z;
}
