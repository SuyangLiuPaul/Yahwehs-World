// The lie of the land at Jericho, as numbers: the ring of the city wall, the slope behind it, the plain round it and the hills on the
// horizon. No meshes here, so the tests and the page read one ground. Metres: +x east, +z south, +y up.
//
// Scripture gives no measurement for this city (Joshua 2; 6). The outline is a display choice: an oval mound with a wall at its foot
// and a second wall at the top of a plastered slope, which is what the digs at Tell es-Sultan drew; the size is rounded from that mound.
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { MathUtils } from 'three';

const noise = new ImprovedNoise();
export const N = (x: number, z: number, s = 0) => noise.noise(x, z, 17.3 + s);
const ss = MathUtils.smoothstep;
const lerp = MathUtils.lerp;

/** Half axes of the wall's foot. */
const A = 72, B = 112;
/** Distances inward from the wall's outer foot, and heights above the plain. */
export const W = {
  thick: 2.8, stone: 4.2, walk: 8.6, parapet: 9.7,        // the lower wall: stone footing, brick above, its walk and breastwork
  shelf: 12, shelfIn: 4.5, shelfOut: 5.2,                  // the narrow shelf of houses behind it
  crest: 31, top: 14, upper: 3, upperH: 5.6,               // the slope, and the upper wall at its head
  heap: 10,                                                // how far out the fallen brick runs
} as const;

const M = 1440;
interface RingPoint { x: number; z: number; nx: number; nz: number; s: number }
export const RING: RingPoint[] = [];
function radius(phi: number) {
  const r = A * B / Math.hypot(B * Math.cos(phi), A * Math.sin(phi));
  return r * (1 + 0.026 * Math.sin(3 * phi + 0.8) + 0.014 * Math.sin(5 * phi + 2.1));
}
for (let i = 0; i <= M; i++) {
  const p = i / M * Math.PI * 2, r = radius(p);
  RING.push({ x: Math.cos(p) * r, z: Math.sin(p) * r, nx: 0, nz: 0, s: 0 });
}
for (let i = 0; i <= M; i++) {
  const a = RING[(i - 1 + M) % M]!, b = RING[(i + 1) % M]!, l = Math.hypot(b.x - a.x, b.z - a.z), q = RING[i]!;
  q.nx = (b.z - a.z) / l; q.nz = -(b.x - a.x) / l;
  if (i) q.s = RING[i - 1]!.s + Math.hypot(q.x - RING[i - 1]!.x, q.z - RING[i - 1]!.z);
}
/** The wall's length round, metres. */
export const ROUND = RING[M]!.s;
export const wrapS = (s: number) => ((s % ROUND) + ROUND) % ROUND;

/** The foot of the wall at `s` metres round, counted from due east through south. */
export function ring(s: number): RingPoint {
  s = wrapS(s);
  let lo = 0, hi = M;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (RING[m]!.s <= s) lo = m; else hi = m; }
  const a = RING[lo]!, b = RING[hi]!, t = (s - a.s) / Math.max(1e-6, b.s - a.s);
  const nx = lerp(a.nx, b.nx, t), nz = lerp(a.nz, b.nz, t), l = Math.hypot(nx, nz);
  return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), nx: nx / l, nz: nz / l, s };
}
/** `off` metres outward (negative: inward) from the wall's foot at `s`. */
export function ringAt(s: number, off = 0): { x: number; z: number; nx: number; nz: number } {
  const p = ring(s);
  return { x: p.x + p.nx * off, z: p.z + p.nz * off, nx: p.nx, nz: p.nz };
}
/** Where a point stands against the ring: metres round, and metres outward (negative inside). */
export function ringOf(x: number, z: number): { s: number; off: number } {
  const phi = Math.atan2(z, x), t = (phi < 0 ? phi + Math.PI * 2 : phi) / (Math.PI * 2) * M, i = Math.min(M - 1, Math.floor(t));
  let best = i, bd = Infinity;
  for (let k = i - 90; k <= i + 90; k += 6) { const q = RING[(k + M) % M]!, d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = k; } }
  for (let k = best - 6; k <= best + 6; k++) { const q = RING[(k + M) % M]!, d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = k; } }
  const q = RING[(best + M) % M]!;
  return { s: wrapS(q.s + (x - q.x) * -q.nz + (z - q.z) * q.nx), off: (x - q.x) * q.nx + (z - q.z) * q.nz };
}
const sOf = (phi: number) => RING[Math.round(phi / (Math.PI * 2) * M)]!.s;
/** The gate looks east over the plain; Rahab's house stands on the wall round to the south-east. Both places are display choices. */
export const GATE_S = wrapS(sOf(0) - 9);
export const RAHAB_S = sOf(0.62);
/** Half the length of wall that stands with her house. */
export const RAHAB_HALF = 8.5;
/** Signed distance along the ring, −half…half of the round. */
export const along = (s: number, from: number) => { let d = wrapS(s - from); if (d > ROUND / 2) d -= ROUND; return d; };
export const nearRahab = (s: number, more = 0) => Math.abs(along(s, RAHAB_S)) < RAHAB_HALF + more;

/** Gilgal, on the east border of Jericho (Josh 4:19). Drawn a short walk from the wall; the Bible does not say how far it was. */
export const GILGAL = { x: 262, z: 44 };
export const STONES = { x: 214, z: 30 };

/** The plain, before anything is built on it. */
export function plain(x: number, z: number): number {
  const far = Math.hypot(x, z);
  let h = 0.34 * N(x * 0.013, z * 0.013, 3) + 0.12 * N(x * 0.05, z * 0.05, 5);
  h += (far > 60 ? 1 : 0) * 0.9 * N(x * 0.0042, z * 0.0042, 9) * ss(far, 130, 330);
  h += -0.004 * Math.max(0, x - 80);                             // it falls a little toward the Jordan
  // a dry stream bed in the south
  const w = z + 170 + 26 * N(x * 0.01, 2.2, 21) + x * 0.12;
  h -= 1.5 * Math.exp(-(w * w) / 90);
  return h;
}
/** Under the wall's foot the ground is levelled a little. */
export function ground(x: number, z: number): number {
  const h = plain(x, z);
  if (Math.abs(x) > 130 || Math.abs(z) > 170) return h;
  const { off } = ringOf(x, z);
  return h * (0.35 + 0.65 * ss(off, 2, 34)) + 0.5 * (1 - ss(off, 0, 22));
}

/** The mound's own surface behind the lower wall, `e` metres in from the wall's foot. */
export function mound(e: number, x: number, z: number): number {
  const slope = ss(e, W.shelf - 1.5, W.crest + 0.5);
  const lift = lerp(W.shelfIn, W.shelfOut, MathUtils.clamp((e - W.thick) / (W.shelf - W.thick), 0, 1));
  const gully = 0.5 * N(x * 0.09, z * 0.09, 31) * Math.sin(Math.PI * MathUtils.clamp((e - W.shelf) / (W.crest - W.shelf), 0, 1));
  return lerp(lift, W.top, MathUtils.clamp((slope * 0.35 + 0.65 * MathUtils.clamp((e - W.shelf) / (W.crest - W.shelf), 0, 1)), 0, 1)) + gully
    + 2.6 * ss(e, W.crest + W.upper, 74) + 0.16 * N(x * 0.15, z * 0.15, 33);
}

/** How much of the wall is down here, 0…1: nothing where Rahab's house stands. */
export const downAt = (s: number) => ss(Math.abs(along(s, RAHAB_S)), RAHAB_HALF, RAHAB_HALF + 5);

/** Fallen brick: height above the ground outside (`off` > 0) or above the shelf inside. */
export function heapTop(s: number, off: number, x: number, z: number): number {
  const down = downAt(s);
  const reach = W.heap * (0.82 + 0.34 * N(s * 0.045, 1.5, 41) + 0.16 * N(s * 0.21, 4.5, 43));
  const g = ground(x, z);
  const crest = W.stone + 0.55 + 0.5 * N(s * 0.08, 7.7, 45);
  const rough = 0.42 * N(x * 0.32, z * 0.32, 47) + 0.2 * N(x * 0.9, z * 0.9, 49);
  if (off >= 0) {
    const t = MathUtils.clamp(1 - off / reach, 0, 1);
    return g + down * (crest - g) * (t ** 1.25) + rough * down * Math.min(1, t * 3.2) - (t <= 0 ? 0.25 : 0);
  }
  const e = -off, shelf = mound(Math.max(e, W.thick), x, z), k = 1 - ss(e, 2, W.thick + 5);
  return lerp(shelf, Math.max(shelf, crest + 0.35 * Math.sin(Math.PI * Math.min(1, e / 3)) + rough), k * down) - (1 - k) * 0.3;
}

/** The upper wall, down on the slope and in the first lane: added height at `e` metres in. */
export function upperHeap(s: number, e: number, x: number, z: number): number {
  const t = Math.exp(-(((e - 28.6 - 2 * N(s * 0.05, 2.2, 57)) / 4.4) ** 2));
  return t * (1.35 + 0.8 * N(s * 0.09, 5.5, 59) + 0.7 * N(x * 0.33, z * 0.33, 60)) - 0.10 * (1 - Math.min(1, t * 6));
}

export type WallState = 'standing' | 'fallen';
/** What the feet stand on, wall up or wall down. */
export function floorAt(x: number, z: number, state: WallState): number {
  if (Math.abs(x) > 130 || Math.abs(z) > 170) return plain(x, z);
  const { s, off } = ringOf(x, z);
  if (off > W.heap * 1.5) return ground(x, z);
  if (off > 0) return state === 'fallen' ? Math.max(ground(x, z), heapTop(s, off, x, z)) : ground(x, z);
  const m = mound(Math.max(-off, W.thick), x, z);
  if (state !== 'fallen') return m;
  return -off < W.thick + 5 ? Math.max(m, heapTop(s, off, x, z)) : -off > 17 && -off < 38 ? m + Math.max(0, upperHeap(s, -off, x, z)) : m;
}

/** The floor a visitor walks on. Over the fallen brick it is the mean of 1.5 m round the foot: lump by lump the heap is steeper than the 45°
 *  a walker may climb, and stopped him at one place in four, where "every man" went up "straight in front of him" (Josh 6:20). */
export function walkFloor(x: number, z: number, state: WallState): number {
  if (state !== 'fallen' || Math.abs(x) > 130 || Math.abs(z) > 170) return floorAt(x, z, state);
  let t = floorAt(x, z, state);
  for (const r of [0.75, 1.5]) for (let i = 0; i < 8; i++) t += floorAt(x + Math.cos(i * Math.PI / 4) * r, z + Math.sin(i * Math.PI / 4) * r, state);
  return t / 17;
}

/** The land beyond the plain: the wall of the Judean hills close behind the city in the west, the long flat to the Jordan in the
 *  east with its strip of green, and the hills of Moab along the whole eastern horizon (Deut 34:1–3). */
export function farHeight(x: number, z: number): number {
  const d = Math.hypot(x, z);
  if (d < 430) return plain(x, z);
  const wx = x + 150 * N(x * 0.0013, z * 0.0013, 61), wz = z + 150 * N(x * 0.0013, z * 0.0013, 63);
  const oct = (f: number, k: number) => { let t = 0, a = 1, n = 0; for (let i = 0; i < 5; i++) { t += a * N(wx * f, wz * f, k + i * 4.1); n += a; a *= 0.46; f *= 2.07; } return t / n; };
  // west: the scarp starts about 900 m behind the city
  const w = -x - 0.1 * z, scarp = ss(w + 210 * N(z * 0.0021, 3.3, 65), 640, 1750);
  const cut = Math.abs(N(wx * 0.0006, wz * 0.0024, 67)), ravine = 1 - 0.55 * (1 - ss(cut, 0.0, 0.12));
  let west = scarp * (300 + 190 * oct(0.0015, 71)) * ravine + ss(w, 1700, 4300) * (190 + 150 * oct(0.0009, 73));
  const ledge = west / 34; west -= 8 * ss(ledge - Math.floor(ledge), 0.66, 1) * scarp;
  // east: flat to the river, then the long range of Moab
  const e = x + 0.06 * z, fall = -26 * ss(e, 900, 2700);
  const moab = ss(e + 420 * N(z * 0.0009, 5.1, 75), 3500, 5700) * (520 + 130 * oct(0.0007, 77)) * (0.86 + 0.22 * N(wz * 0.0032, wx * 0.0008, 79));
  const badlands = ss(e, 1700, 2300) * (1 - ss(e, 2500, 2750)) * 12 * Math.max(0, oct(0.006, 81));
  const blend = ss(d, 430, 760);
  return plain(x, z) * (1 - blend) + (fall + badlands + Math.max(0, west) + Math.max(0, moab)) * blend;
}
/** 0…1: the green of the Jordan's banks. */
export const jordan = (x: number, z: number) => { const e = x + 0.06 * z + 180 * N(z * 0.0016, 8.8, 83); return Math.exp(-(((e - 2950) / 190) ** 2)); };

/** The way Israel walked: round the city, outside a bow's easy reach of the wall. How far out they went is not written. */
export const MARCH_OFF = 27;
/** `m` grows from the north past the gate to the south, and round behind. The Bible does not say which way they went. */
export const marchPoint = (m: number, side = 0) => {
  // the marching line is longer than the wall's foot; `m` is metres along the line itself
  const q = MARCH.at(m), a = ringAt(q, MARCH_OFF + side);
  return { x: a.x, z: a.z, tx: -a.nz, tz: a.nx };
};
const MARCH = (() => {
  const s: number[] = [0], K = 720; let was = ringAt(0, MARCH_OFF);
  for (let i = 1; i <= K; i++) { const p = ringAt(i / K * ROUND, MARCH_OFF); s.push(s[i - 1]! + Math.hypot(p.x - was.x, p.z - was.z)); was = p; }
  const total = s[K]!;
  return { total, at(m: number) { m = ((m % total) + total) % total; let lo = 0, hi = K; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (s[c]! <= m) lo = c; else hi = c; } return (lo + (m - s[lo]!) / (s[hi]! - s[lo]!)) / K * ROUND; },
    of(ringS: number) { const f = wrapS(ringS) / ROUND * K, i = Math.min(K - 1, Math.floor(f)); return s[i]! + (s[i + 1]! - s[i]!) * (f - i); } };
})();
export const MARCH_ROUND = MARCH.total;
/** Metres along the marching line opposite a place on the wall. */
export const marchOf = (s: number) => MARCH.of(s);
