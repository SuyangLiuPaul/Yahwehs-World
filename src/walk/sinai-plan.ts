// Mount Sinai, Exodus 19–24 and 32–34: where everything is, and the shape of the mountain, as numbers only (no scene).
//
// Metres. The camp lies before the mountain (19:2): the plain on +z, the mountain on −z. +x is on the right hand of one who faces the
// mountain. Where Mount Sinai is, is debated, so this is not a survey of any peak: jointed red granite as it stands in the south of the
// peninsula, in its true size (the front rises some 200 to 330 m straight from the plain, the tops behind to about 570 m).
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { sinaiMassif } from './terrain/sinai.ts';

const noise = new ImprovedNoise();
export const N = (x: number, z: number, s = 0) => noise.noise(x, z, 47.3 + s);
const ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
export const rnd = (n: number, k = 0) => { let h = (n * 374761393 + k * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

/** The way up, as far as the elders went (24:1, 9, 14): x, z, height. It goes up a gully of broken rock between two walls. */
export const PATH: readonly (readonly [number, number, number])[] = [
  [6, -30, 0.2], [7, -46, 1.2], [13, -62, 5.4], [23, -76, 11], [30, -90, 17], [26, -103, 22.5], [14, -112, 27], [1, -119, 31.5], [-9, -129, 36.5], [-11, -141, 42], [-6, -150, 45.6], [-2, -156, 47],
];
/** The shelf where the path ends. */
export const SHELF = { x: 0, z: -163, rx: 13, rz: 8.5, y: 47.2 };
/** The altar and the twelve pillars under the mountain (24:4); the bounds round it (19:12); the broken tablets, the ashes and the brook (32:19–20; Deut 9:21). */
export const ALTAR = { x: 34, z: -20 };
export const BOUNDS_Z = -27;
export const TABLETS = { x: -17, z: -33 };
export const ASHES = { x: -21.5, z: -30.5 };
export const BROOK: readonly (readonly [number, number])[] = [[-52, -78], [-46, -66], [-40, -55], [-33, -46], [-29.5, -39], [-28, -32], [-29, -24], [-33, -15], [-40, -6]];
export const POOL = { x: -27.6, z: -31.6, rx: 2.9, rz: 2.1 };
/** The rock with a cleft in it, above the shelf (33:21–22): the middle of its foot, and how it is turned. */
export const CLEFT = { x: 1.5, z: -173.5 };

const seg = (x: number, z: number, pts: readonly (readonly number[])[]) => {
  let d = Infinity, y = 0, all = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, dx = b[0]! - a[0]!, dz = b[1]! - a[1]!, t = clamp(((x - a[0]!) * dx + (z - a[1]!) * dz) / (dx * dx + dz * dz), 0, 1);
    const e = Math.hypot(x - a[0]! - dx * t, z - a[1]! - dz * t); d = Math.min(d, e); const w = 1 / (e * e + 1e-4) ** 2.5; all += w; y += w * ((a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * t);   // between two legs of the way the slope runs from one to the other, with no crease
  }
  return { d, y: y / all };
};
export const offPath = (x: number, z: number) => seg(x, z, PATH);
export const offBrook = (x: number, z: number) => seg(x, z, BROOK).d;
export const shelfEdge = (x: number, z: number) => Math.hypot((x - SHELF.x) / SHELF.rx, (z - SHELF.z) / SHELF.rz);

/** The plain: level where the camp and the people stand, rising a little toward the mountain and out to the sides. */
export function plain(x: number, z: number): number {
  const d = Math.hypot(x, z);
  let y = 0.16 * N(x * 0.021, z * 0.021, 17) + 0.05 * N(x * 0.09, z * 0.09, 19);
  y += ss(d, 170, 430) * (2.5 + 5 * (0.5 + 0.5 * N(x * 0.004, z * 0.004, 23))) * (0.35 + 0.65 * ss(Math.abs(x) - Math.max(0, z) * 0.35, 20, 260));
  y += 1.1 * ss(-z, 12, 60);
  // a dry runnel or two, and the brook that comes down from the mountain (Deut 9:21)
  const r = Math.abs(N(x * 0.007 + 0.3 * N(x * 0.02, z * 0.02, 3), z * 0.012, 11)); y -= 0.16 * (1 - ss(r, 0, 0.05)) * ss(z, 10, 60);
  const b = offBrook(x, z); if (b < 4) y -= 0.42 * (1 - ss(b, 0.35, 2.1));
  const p = Math.hypot((x - POOL.x) / POOL.rx, (z - POOL.z) / POOL.rz); if (p < 1.7) y -= 0.30 * (1 - ss(p, 0.55, 1.45));
  const a = Math.hypot(x - ALTAR.x, z - ALTAR.z); if (a < 16) y += (0.35 - y) * (1 - ss(a, 9, 16)) * 0.9;
  return y;
}

/** The great masses of granite: middle x, z, half widths, top, turn, how blunt. The joints cut them into walls and buttresses below. */
type Stock = readonly [number, number, number, number, number, number, number];
const STOCKS: Stock[] = [
  [-128, -214, 92, 96, 196, 0.25, 3.0], [-232, -262, 104, 124, 300, -0.1, 2.6], [122, -206, 84, 98, 172, -0.3, 3.0], [216, -274, 108, 134, 322, 0.12, 2.6],
  [-36, -282, 88, 92, 226, 0.35, 3.2], [58, -318, 96, 116, 300, -0.2, 2.6], [330, -272, 100, 116, 214, 0.4, 2.8], [-352, -296, 118, 134, 330, -0.3, 2.5],
  [446, -340, 124, 134, 250, 0.1, 2.4], [-486, -340, 126, 140, 236, 0.2, 2.4], [586, -384, 136, 140, 170, 0, 2.2], [-640, -400, 140, 150, 180, 0, 2.2],
  [-96, -450, 136, 142, 470, 0.3, 2.1], [72, -500, 134, 150, 572, -0.15, 2.0], [236, -470, 136, 142, 430, 0.2, 2.1], [-264, -480, 142, 150, 440, 0.1, 2.1],
  [396, -528, 150, 150, 360, 0, 2.0], [-438, -544, 160, 156, 372, 0, 2.0], [0, -650, 220, 160, 520, 0, 1.9], [-250, -690, 200, 160, 430, 0, 1.9], [260, -680, 200, 160, 410, 0, 1.9],
];
/** The mass before the joints cut it: the stocks run together. */
function mass(x: number, z: number): number {
  let h = -40;
  for (const [cx, cz, rx, rz, top, turn, p] of STOCKS) {
    const ex = x - cx, ez = z - cz; if (Math.abs(ex) > rx + rz || Math.abs(ez) > rx + rz) continue;
    const c = Math.cos(turn), s = Math.sin(turn), q = (Math.abs(ex * c + ez * s) / rx) ** 2.4 + (Math.abs(-ex * s + ez * c) / rz) ** 2.4; if (q > 1.6) continue;
    const y = top * (1 - q ** (p / 2.4)), k = 26, u = clamp(0.5 + 0.5 * (y - h) / k, 0, 1); h = h * (1 - u) + y * u + k * u * (1 - u);
  }
  return h;
}
/** The block of rock a place is in, between upright joints that stand `s` apart in two directions: its middle, and how near its edge. */
const JX = Math.cos(0.38), JZ = Math.sin(0.38);
function block(x: number, z: number, s: number, k: number, out: { x: number; z: number; edge: number; id: number }) {
  const u = (x * JX + z * JZ) / s, v = (-x * JZ + z * JX) / (s * 1.25), iu = Math.floor(u), iv = Math.floor(v); let a = 9, b = 9, bu = 0, bv = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const n = (iu + i) * 7919 + (iv + j) * 104729 + k, pu = iu + i + 0.5 + 0.7 * (rnd(n, 1) - 0.5), pv = iv + j + 0.5 + 0.7 * (rnd(n, 2) - 0.5), d = Math.max(Math.abs(u - pu), Math.abs(v - pv)) * 0.7 + 0.3 * Math.hypot(u - pu, v - pv);
    if (d < a) { b = a; a = d; bu = pu; bv = pv; out.id = n; } else if (d < b) b = d;
  }
  const X = bu * s, Z = bv * s * 1.25; out.x = X * JX - Z * JZ; out.z = X * JZ + Z * JX; out.edge = (b - a) * s;
}
const B1 = { x: 0, z: 0, edge: 0, id: 0 }, B2 = { x: 0, z: 0, edge: 0, id: 0 }, B3 = { x: 0, z: 0, edge: 0, id: 0 };

const foot = (x: number) => -66 + 13 * N(x * 0.011, 3.1, 31) + 6 * N(x * 0.035, 7.7, 33) - 0.02 * Math.max(0, Math.abs(x) - 120);
/** Height of bare rock (metres above the plain's zero; far below it where there is none), and how much of it is fallen stone. */
export function rock(x: number, z: number, out?: { scree: number }): number {
  const calm = ss(offPath(x, z).d, 5, 26), w = 0.35 + 0.65 * calm;
  const wx = x + w * (7 * N(x * 0.012, z * 0.012, 41) + 2.2 * N(x * 0.05, z * 0.05, 43)), wz = z + w * (7 * N(x * 0.012, z * 0.012, 45) + 2.2 * N(x * 0.05, z * 0.05, 47));
  let h = mass(wx, wz);
  if (h > -39) {
    // three sizes of block, each standing at the height the mass has at its middle: buttresses, walls and shoulders with upright sides
    block(wx, wz, 66, 11, B1); block(wx, wz, 30, 23, B2); block(wx, wz, 12, 37, B3);
    const m0 = h, m1 = mass(B1.x, B1.z), m2 = mass(B2.x, B2.z), m3 = mass(B3.x, B3.z), lift = (rnd(B1.id, 3) - 0.5) * 34 + (rnd(B2.id, 3) - 0.5) * 16 + (rnd(B3.id, 3) - 0.5) * 2.0;
    h = m0 * 0.17 + m1 * 0.36 + m2 * 0.37 + m3 * 0.10 + lift * ss(m0, 10, 80);
    // weathered shoulders, and the deep joints between the great blocks
    h -= 13 * (1 - ss(B1.edge, 0, 15)) ** 2 + 26 * (1 - ss(B1.edge, 0, 5)) * rnd(B1.id, 4) + 7 * (1 - ss(B2.edge, 0, 7)) ** 2 + 0.8 * (1 - ss(B3.edge, 0, 3)) ** 2;
    // sheets: the rock parts along level joints too, so a wall goes up in tall steps with ledges, at other heights in each buttress
    if (h > 12) { const step = 20 + 16 * rnd(B2.id, 5), f0 = h / step + rnd(B2.id, 6), n = Math.floor(f0), f = f0 - n, g = f < 0.62 ? f * 0.36 : 0.2232 + (f - 0.62) / 0.38 * 0.7768; h += (g - f) * step * (0.35 + 0.5 * rnd(B2.id, 7)) * w; }
    if (h > 4) h += w * (2.2 * N(x * 0.03, z * 0.03, 61) + 0.5 * N(x * 0.13, z * 0.13, 63));
  }
  // fallen rock leans against the foot of the walls, and fills the gully up to the shelf
  const into = foot(x) - z, gully = 1 - ss(Math.abs(x - 6 - 0.04 * (z + 60)), 30, 56);
  let s = into * (0.40 + 0.10 * N(x * 0.02, z * 0.02, 65) + 0.11 * gully);
  const most = (24 + 14 * N(x * 0.017, 5.5, 67)) * (1 - gully) + 48.5 * gully;
  s = most - Math.log1p(Math.exp((most - s) / 5)) * 5;
  s += w * ss(s, 0, 6) * (1.5 * N(x * 0.06, z * 0.06, 69) + 0.7 * N(x * 0.17, z * 0.17, 71) + 0.25 * N(x * 0.5, z * 0.5, 73));
  if (out) out.scree = ss(s - h, -1.6, 0.1);
  return Math.max(h, s);
}
/** The mountain with the path and the shelf worn into it. */
export function mountain(x: number, z: number, out?: { scree: number }): number {
  let h = rock(x, z, out);
  // the rock at the back of the shelf (sinai-mountain.ts builds its face) is the foot of a spur that goes up into the wall
  if (Math.abs(x) < 50 && z < -178 && z > -250) {
    const side = Math.abs(x - 2 - 5 * N(z * 0.05, 1.7, 111)) + 3 * N(x * 0.12, z * 0.12, 113), up = -178 - z, tall = SHELF.y + 7 + 13 * ss(up, 0, 7) + up * 1.35 + 5 * N(x * 0.07, z * 0.07, 115) - 1.1 * Math.max(0, side - 11 - up * 0.12) ** 1.35;
    if (tall > h) { h = tall; if (out) out.scree = 0; }
  }
  if (Math.abs(x) < 60 && z > -200) {
    const p = offPath(x, z), y = p.y - 0.10 * (1 - ss(p.d, 0.4, 1.4)), wide = 3.2 + Math.abs(h - y) * 0.95;
    if (z < -44 && p.d < wide) { h += (y - h) * (1 - ss(p.d, 1.5, wide)); if (out) out.scree = Math.max(out.scree, 1 - ss(p.d, wide * 0.55, wide)); }
    const e = shelfEdge(x, z); if (e < 1.5) { h += (SHELF.y + 0.18 * N(x * 0.3, z * 0.3, 75) - h) * (1 - ss(e, 0.92, 1.5)); if (out && e < 1.2) out.scree = Math.min(out.scree, 0.55); }
  }
  return h;
}

/** Far hills round the plain: the granite of terrain/sinai.ts, open where the camp's plain runs out (+z). */
export function farHeight(x: number, z: number): number {
  const d = Math.hypot(x, z), m = sinaiMassif(-z, x);
  const near = plain(x, z), k = ss(d, 430, 620);
  // nothing before the mountain itself: it is drawn whole
  return near * (1 - k) + k * Math.max(near * 0.8, m);
}
