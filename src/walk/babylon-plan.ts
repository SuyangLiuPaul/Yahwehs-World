// The plan of Babylon as this walk draws it. Metres; +x east, −z north, y up from the paving of the way. The gate stands at x = 0, z = 0.
//
// From the excavated plan (R. Koldewey, Das wieder erstehende Babylon, 1913, and The Excavations at Babylon, 1914; public domain): the way runs
// north and south, some 20 m broad between walls 7 m thick, about 180 m long before the gate; the gate is double, a lower gatehouse in front of
// a higher one, some 48 m through in all, its opening about 4.5 m; the palace lies on the west of the way, just inside; its throne room opens by
// three doors on the south side of the main court and is 17 m by 52 m, with a niche in the wall opposite the middle door.
// Ours: every height, the number of courts (fewer than were found), the canal and its bridge, the houses, the gardens and the plain.
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

const noise = new ImprovedNoise();
export const N = (x: number, z: number, s = 0) => noise.noise(x, z, 37.7 + s);
export const rnd = (n: number, k = 0) => { let h = (n * 374761393 + k * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const ss = THREE.MathUtils.smoothstep;

export const WAY = { half: 10, north: -180, thick: 7, high: 6.4 };
/** the two gatehouses: z from their fronts to their backs; the towers' outer and inner edges; heights */
export const GATE = { open: 2.3, front: { z0: 0, z1: 8, tower: 7.6, out: 2.4, high: 14.4, arch: 7.6 }, back: { z0: 22, z1: 46, tower: 10.4, out: 3.0, high: 21, arch: 9.6 } };
export const CITY_WALL = { z0: 25, z1: 31.5, high: 13 };
export const PALACE = { x0: -200, x1: -14, z0: 34, z1: 196, high: 11 };
export type Rect = readonly [number, number, number, number];   // x0, x1, z0, z1
export const EAST_COURT: Rect = [-72, -26, 62, 108], MAIN_COURT: Rect = [-152, -97, 44, 100], HALL: Rect = [-150.5, -98.5, 106, 123];
export const DOORS = [-141, -124.5, -108] as const;
/** the ways through the palace's walls, and how high they are */
export const PASSAGES: readonly { r: Rect; high: number }[] = [
  { r: [-26, -14, 82.4, 87.6], high: 6.2 }, { r: [-97, -72, 75.6, 80.4], high: 5.8 },
  ...DOORS.map((x, i) => ({ r: [x - (i === 1 ? 2.8 : 1.9), x + (i === 1 ? 2.8 : 1.9), 100, 106] as Rect, high: i === 1 ? 7.4 : 5.6 })),
];
export const NICHE: Rect = [-127, -122, 123, 124.6];

/** Daniel's house: a solid lower floor, the room on it at the west side, a terrace, and a stair outside on the south. */
export const HOUSE = { x0: 50, x1: 64, z0: 204, z1: 218, floor: 3.4, room: [50, 58.2, 205, 213] as Rect, wall: 0.45, high: 3.1, windows: [207.2, 210.8], sill: 0.85, w: 1.15, h: 1.7 };
export const STAIR = { x0: 53.2, z0: 218, z1: 219.4, steps: 17, tread: 0.46 };
/** Jerusalem lies 875 km from Babylon and a little south of west: the bearing at the start of the straight line there (degrees from north). */
export const TO_JERUSALEM = 269;

export const CANAL = { half: 11, waterY: -1.75 };
export const canalZ = (x: number) => -226 + 5 * Math.sin(x * 0.012 + 0.9) + 2.4 * Math.sin(x * 0.031);
export const offCanal = (x: number, z: number) => Math.abs(z - canalZ(x));
export const RIVER = { x: -352, half: 62 };
export const riverX = (z: number) => RIVER.x + 16 * Math.sin(z * 0.0052 + 0.4);
export const offRiver = (x: number, z: number) => Math.abs(x - riverX(z));
export const BRIDGE = { half: 2.1, z0: -245, z1: -204, y: 0.42 };

/** the plots of the exiles: centre, half size, turn */
export const PLOTS = [[34, -272, 9, 7.5, 0.05], [55, -276, 8.5, 7, -0.04], [76, -270, 9, 7.5, 0.06], [36, -296, 9, 7, 0.02], [98, -276, 9, 8, -0.05], [58, -352, 20, 10, 0.04], [104, -350, 18, 11, -0.06], [12, -352, 16, 11, 0.02]] as const;
export function plot(x: number, z: number): { i: number; u: number; v: number; e: number } {
  let best = { i: -1, u: 0, v: 0, e: -99 };
  PLOTS.forEach(([cx, cz, hx, hz, a], i) => { const dx = x - cx, dz = z - cz, u = dx * Math.cos(a) + dz * Math.sin(a), v = -dx * Math.sin(a) + dz * Math.cos(a), e = Math.min(hx - Math.abs(u), hz - Math.abs(v)); if (e > best.e) best = { i, u, v, e }; });
  return best;
}
/** the lane from the bridge to the houses, and on to the plain */
export const LANE: [number, number][] = [[0, -182], [0, -204], [0, -246], [6, -262], [22, -284], [46, -285], [70, -286], [104, -290], [150, -300], [230, -312]];
export const segDist = (x: number, z: number, pts: readonly (readonly [number, number])[]) => { let d = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!, dx = bx - ax, dz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };

/** Where the people of the plain of Dura are gathered. */
export const DURA = { x: 320, z: -326, rx: 56, rz: 40 };

/** Inside the walls, the way and the palace: level ground. */
export const inCity = (x: number, z: number) => z > CITY_WALL.z0 && x > -300;
export const onWay = (x: number, z: number) => Math.abs(x) < WAY.half + WAY.thick + 2 && z > WAY.north - 6;
/** The ground, before the river and the canal are cut. The plain between the two rivers is flat; it rises and falls by a hand's breadth. */
export function land(x: number, z: number): number {
  const roll = 0.35 * N(x * 0.012, z * 0.012, 1) + 0.12 * N(x * 0.05, z * 0.05, 2);
  const still = Math.max(1 - ss(Math.abs(x), 18, 34) * 1, 0) * +(z > -205), town = +(z > 8) * ss(z, 8, 24);
  return roll * (1 - Math.max(still, town)) - 0.02;
}
export function ground(x: number, z: number): number {
  let y = land(x, z);
  const c = offCanal(x, z), r = offRiver(x, z);
  if (c < 26) { const bank = 1 - ss(c, CANAL.half - 2.5, CANAL.half + 5.5); y = THREE.MathUtils.lerp(y + 0.45 * ss(c, 10, 15) * (1 - ss(c, 17, 25)), CANAL.waterY - 1.3 * (1 - ss(c, 0, CANAL.half)), bank); }
  if (r < 110) { const bank = 1 - ss(r, RIVER.half - 3, RIVER.half + 14); y = THREE.MathUtils.lerp(y, CANAL.waterY - 2.4 * (1 - ss(r, 20, RIVER.half)), bank); }
  // the beds: the earth of each stands a little up between its furrows
  const p = plot(x, z); if (p.e > 0) y += 0.10 * Math.min(1, p.e / 0.8) + 0.05 * Math.sin(p.v * 5.2) * Math.min(1, p.e);
  return y;
}
export const farHeight = (x: number, z: number) => { const r = offRiver(x, z); return 1.6 * N(x * 0.0021, z * 0.0021, 9) + 0.5 * N(x * 0.012, z * 0.012, 8) - 3.2 * (1 - ss(r, RIVER.half - 3, RIVER.half + 14)) - 0.6 + 5 * ss(N(x * 0.0009 + 4, z * 0.0016, 6), 0.25, 0.6); };
