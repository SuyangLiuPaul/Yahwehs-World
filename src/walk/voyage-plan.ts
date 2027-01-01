// The measure of the ship of Acts 27 and of the shore of Malta, in metres. She lies along x with her bow toward +x, the water she floats in is
// y = 0, and her starboard side is +z. The text gives a ship of Alexandria (27:6) with grain (27:38), a boat (27:16), a bow and a stern (27:41)
// and 276 people (27:37); it gives no measure. The lines here are those of the great grain ships as reliefs and wrecks show them: round, deep,
// pointed at both ends, with a curved stem, a higher stern and a house before it. The page says that this is only likely.
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

const noise = new ImprovedNoise();
export const N = (x: number, z: number, s = 0) => noise.noise(x, z, 17.3 + s);
export const rnd = (n: number, k = 0) => { let h = (n * 374761393 + k * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;

// ── the lines ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const KEEL = -3.3, BEAM = 6.35;
/** where the stem and the sternpost stand at a height */
export const stem = (y: number) => 12 + 10.4 * Math.max(0, (y - KEEL) / 11.5) ** 0.55;
export const sternpost = (y: number) => -(12 + 10.8 * Math.max(0, (y - KEEL) / 12) ** 0.52);
/** half the breadth amidships at a height: a flat floor, a round bilge, and sides that draw in a little above the wales */
export const girth = (y: number) => { const t = clamp((2 - y) / (2 - KEEL), 0, 1); return BEAM * (0.03 + 0.97 * (1 - t ** 2.5) ** 0.58) - 0.03 * Math.max(0, y - 2) ** 1.6; };
/** half the ship's breadth at station x and height y (0 beyond her ends) */
export function half(x: number, y: number): number {
  const a = sternpost(y), b = stem(y), m = 0.4, u = x > m ? (x - m) / (b - m) : (m - x) / (m - a); if (u >= 1) return 0;
  const low = clamp((1.6 - y) / 4.6, 0, 1), p = (x > m ? 2.7 : 2.9) - 0.9 * low, q = 0.86 + 0.42 * low;
  return girth(y) * (1 - u ** p) ** q;
}
/** the top of the rail: lowest amidships, up to a proud bow and a prouder stern */
export const rail = (x: number) => 4.15 + (x > 0 ? 2.75 * (x / 21.4) ** 2.5 : 3.5 * (-x / 22.4) ** 2.2);
/** the deck runs a man's hip under the rail, and rises with it */
export const deck = (x: number) => rail(x) - 1.1;
export const ENDS = { stern: -19.6, bow: 18.9 } as const;   // the last boards of the deck
/** the inner face of the bulwark, where feet stop */
export const inside = (x: number, y = deck(x) + 0.3) => Math.max(0, half(x, y) - 0.34);

export const HOLD = { floor: -1.35, x0: -8.4, x1: 11.4, half: 4.35 } as const;
export const HATCH = { x0: -6.6, x1: -1.4, z: 1.45 } as const;
/** the house before the stern: its roof is where the steersman and the watch stand */
export const HOUSE = { x0: -17.6, x1: -12.2, half: 2.35, top: 6.75 } as const;
export const MAST = { x: 2.2, y: 24.5 } as const, FORE = { x: 14.2, tx: 20.4, ty: 13.6 } as const;
export const BOAT = { x: 8.4, z: -3.15 } as const;
export const BREAD = { x: 7.4, z: 0.5 } as const;
export const STAIR = { x: HATCH.x1 - 0.05, tread: 0.33, z0: -1.4, z1: -0.1, steps: 14 } as const;
/** the steps from the deck to the roof of the house, on the starboard side of its front */
export const STEPS = { x: HOUSE.x1, z0: 1.05, z1: 2.25, n: 9, tread: 0.3 } as const;

// ── the bay of Malta ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Which bay it was is not known for certain (27:39 names none). The water's edge lies some sixty metres before the bow.
export const SHORE = 76;
export const shoreX = (z: number) => SHORE + 5 * Math.sin(z / 37 + 0.6) + 2.4 * Math.sin(z / 14 + 2) - 0.0052 * z * z * ss(Math.abs(z), 30, 120) * (Math.abs(z) < 150 ? 1 : 0) - (Math.abs(z) >= 150 ? 117 + (Math.abs(z) - 150) * 1.35 : 0);
/** the height of the ground at the beach, below the sea as well */
export function malta(x: number, z: number): number {
  const d = x - shoreX(z), arm = ss(Math.abs(z), 62, 130);   // the arms of the bay are rock, its middle is sand
  if (d < 0) { const bar = 1.5 * Math.exp(-(((x - 19) / 16) ** 2) - (z / 34) ** 2); return Math.max(-14, d * (0.062 + 0.10 * arm) - 0.1 + bar * 0.8 - 1.3 * ss(-d, 30, 70)); }
  const beach = 2.6 * (1 - Math.exp(-d / 21)), dune = 0.35 * N(x / 9, z / 8, 1) * ss(d, 6, 18);
  const back = 34 * ss(d, 34, 190) + 26 * ss(d, 170, 520) + (9 * N(x / 62, z / 55, 2) + 4 * N(x / 23, z / 21, 3) + 1.2 * N(x / 8, z / 9, 4)) * ss(d, 26, 110);
  const head = arm * (9 * ss(d, 0, 14) + 13 * ss(d, 16, 110) + 2.2 * N(x / 11, z / 12, 5) * ss(d, 1, 10));
  return beach + dune + Math.max(0, back) + head;
}

// ── the bay of Fair Havens ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** the hills of Crete round a small bay open toward the south (−z here): bare limestone, low scrub. No real coast is copied. */
export function crete(x: number, z: number): number {
  const a = Math.atan2(x, z), r = Math.hypot(x, z), open = ss(Math.abs(a), 1.75, 2.45);   // a = 0 looks north, inland
  const edge = 118 + 34 * Math.sin(a * 2.3 + 1) + 16 * Math.sin(a * 5.1 + 2) + 7 * Math.sin(a * 11 + 4) + 900 * open, d = r - edge;
  if (d < 0) return Math.max(-20, d * 0.17 - 0.1);
  const big = 46 * ss(d, 0, 130) + 96 * ss(d, 90, 420) + 210 * ss(d, 380, 1500), rough = 17 * N(x / 118, z / 106, 11) + 8 * N(x / 46, z / 43, 12) + 3 * N(x / 17, z / 18, 13) + 1.1 * N(x / 6, z / 7, 14);
  return Math.max(0.2, 5 * ss(d, 0, 7) + big * (0.72 + 0.62 * N(x / 340, z / 330, 15)) + rough * ss(d, 2, 60));
}

/** the walker's floor under everything: the hold, and nothing to stand on outside the ship */
export function boardFloors(broken: boolean): THREE.Box3[] {
  const out: THREE.Box3[] = [], b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { if (z1 - z0 > 0.05) out.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1))); };
  for (let x = broken ? -7 : ENDS.stern; x < ENDS.bow - 0.01; x += 0.4) {
    const a = x, c = x + 0.4, m = x + 0.2, y = deck(m), w = inside(m) + 0.2;
    if (c > HATCH.x0 && a < HATCH.x1) { b(a, c, y - 0.25, y, -w, -HATCH.z); b(a, c, y - 0.25, y, HATCH.z, w); } else b(a, c, y - 0.25, y, -w, w);
  }
  if (!broken) {
    b(HOUSE.x0, HOUSE.x1, HOUSE.top - 0.2, HOUSE.top, -HOUSE.half, HOUSE.half);
    const y0 = deck(HOUSE.x1), h = (HOUSE.top - y0) / STEPS.n; for (let i = 1; i <= STEPS.n; i++) b(HOUSE.x1 + (STEPS.n - i) * STEPS.tread, HOUSE.x1 + (STEPS.n - i + 1) * STEPS.tread, y0 - 0.1, y0 + h * i, STEPS.z0, STEPS.z1);
  }
  const top = deck(STAIR.x), h = (top - HOLD.floor) / STAIR.steps; for (let i = 0; i < STAIR.steps; i++) b(STAIR.x - (i + 1) * STAIR.tread, STAIR.x - i * STAIR.tread, HOLD.floor, top - h * i, STAIR.z0, STAIR.z1);
  return out;
}
/** What stops a walker on board: the bulwarks, the hatch's coaming, the house, the masts, the boat if it stands on deck, and the hold's own sides. */
export function boardWalls(o: { boat: boolean; broken: boolean; yard: boolean }): THREE.Box3[] {
  const out: THREE.Box3[] = [], b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { out.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1))); };
  const from = o.broken ? -7 : ENDS.stern;
  for (let x = from; x < ENDS.bow - 0.01; x += 0.4) for (const s of [-1, 1]) { const w = inside(x + 0.2), y = deck(x + 0.2) - 0.3, z0 = s * w, z1 = s * (w + 0.9); b(x, x + 0.4, y, y + 2.6, Math.min(z0, z1), Math.max(z0, z1)); }
  b(ENDS.bow, ENDS.bow + 1, 4, 9, -3, 3); b(from - 1, from, o.broken ? 1 : 4, 9, -6.4, 6.4);
  // the hatch: open where the stair comes up, at its forward end
  const y = deck(-4); b(HATCH.x0 - 0.12, HATCH.x0, y - 0.3, y + 0.75, -HATCH.z - 0.1, HATCH.z + 0.1); b(HATCH.x0, HATCH.x1, HOLD.floor, y + 0.75, -HATCH.z - 0.14, -HATCH.z);   // down to the floor: the stair goes along it, and a head must not catch under the deck's edge
  b(HATCH.x0, HATCH.x1, y - 0.3, y + 0.75, HATCH.z, HATCH.z + 0.14); b(HATCH.x1, HATCH.x1 + 0.12, y - 0.3, y + 0.75, STAIR.z1, HATCH.z);
  if (!o.broken) { b(HOUSE.x0, HOUSE.x1, 2.5, HOUSE.top - 0.25, -HOUSE.half, HOUSE.half); const r = HOUSE.half, t = HOUSE.top; for (const s of [-1, 1]) b(HOUSE.x0, HOUSE.x1, t, t + 0.9, s > 0 ? r - 0.08 : -r, s > 0 ? r : -r + 0.08); b(HOUSE.x1 - 0.08, HOUSE.x1, t, t + 0.9, -r, STEPS.z0); b(HOUSE.x0, HOUSE.x0 + 0.08, t, t + 0.9, -r, r); }
  b(MAST.x - 0.42, MAST.x + 0.42, HOLD.floor, 12, -0.42, 0.42); b(FORE.x - 0.3, FORE.x + 0.9, 3, 9, -0.3, 0.3);
  if (o.boat) b(BOAT.x - 3.1, BOAT.x + 3.1, 2.8, 4.7, BOAT.z - 0.95, BOAT.z + 0.95);
  // the hold
  const h = HOLD; b(h.x0 - 1, h.x0, h.floor - 0.3, 2.6, -6, 6); b(h.x1, h.x1 + 1, h.floor - 0.3, 2.6, -6, 6); for (const s of [-1, 1]) b(h.x0, h.x1, h.floor - 0.3, 2.6, s > 0 ? 1.95 : -6, s > 0 ? 6 : -1.95);
  return out;
}
