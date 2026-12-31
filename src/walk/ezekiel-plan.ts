// The measures of the temple Ezekiel was shown (Ezekiel 40-48), in the long cubits of 40:5: +x east, +z NORTH, the altar at 0, 0, the lower pavement of
// the outer court at height 0. herod-compass.ts turns the finished plan into the world's axes.
//
// Where the numbers come from. Every length and width here is the chapter's own, and they close: along the middle line from the outer gate to the wall at
// the back, 50 + 100 + 50 + 100 + 100 + 20 + 80 = 500 (40:15, 19, 47; 41:12-14; 42:20); across, 50 + 100 + 50 + 100 + 50 + 100 + 50 = 500.
// Heights are given for the wall (40:5), the steps' number (40:22, 31, 49), the base of the house (41:8), the altar (43:13-15) and the table (41:22).
// The rest of the heights, and every place the chapters leave open, are ours: the page called Evidence says which.
import { fbm, smoothstep } from './jerusalem-terrain.ts';

/** Metres to the long cubit, "a cubit and a handbreadth" (40:5). Argued between about 0.51 and 0.53 m. */
export const CUBIT = 0.518;
export const REED = 6;
export const LEVEL = { outside: -3.5, outer: 0, inner: 4, house: 10 } as const;
export const HALF = 250;
/** Along the house, from its front to the back of its side rooms (40:48-49; 41:1-9): 5 + 12 + 6 + 40 + 2 + 20 + 6 + 4 + 5 = 100. */
export const HOUSE = { front: -50, porch: -55, wall: -67, nave: -73, screen: -113, inner: -115, back: -135, rooms: -141, wallOut: -145, end: -150 } as const;
/** The building at the back (41:12): seventy by ninety within, walls of five. */
export const WEST = { x0: -250, x1: -170, z: 50 } as const;
/** The line the water keeps: south of the steps and of the altar, and out south of the gate (47:1-2). */
export const STREAM_Z = -17;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The four stretches the man measured, a thousand cubits each (47:3-5): drawn at one eighth. */
export const STATIONS = [381, 506, 631, 756] as const;
export const riverZ = (x: number) => STREAM_Z - smoothstep(262, 420, x) * 12 - Math.sin(Math.max(0, x - 256) / 92) * 15 * smoothstep(262, 420, x);
export const riverHalf = (x: number) => 0.9 + smoothstep(262, 381, x) * 2.6 + smoothstep(381, 506, x) * 3.8 + smoothstep(506, 631, x) * 7.7 + smoothstep(631, 780, x) * 15;
/** The face of the water, going down eastward. */
export const waterY = (x: number) => LEVEL.outside - 0.35 - smoothstep(250, 300, x) * 1.2 - Math.max(0, x - 290) * 0.036 - Math.max(0, x - 640) * 0.03;
export const depthAt = (x: number) => 0.25 + smoothstep(330, 381, x) * 0.1 + smoothstep(400, 506, x) * 0.6 + smoothstep(520, 631, x) * 0.95 + smoothstep(640, 756, x) * 2.4;

/** The mountain (40:2): level ground round the wall, then long slopes; the river's valley opens in its eastern side. */
export function mountainCubits(x: number, z: number): number {
  const ax = Math.abs(x), az = Math.abs(z), edge = Math.max(ax, az) * 0.62 + Math.hypot(ax, az) * 0.38;      // a rounded square
  const wander = (fbm(x * 0.006 + 9, z * 0.006 - 4, 3) - 0.5);
  const t = Math.max(0, edge - 322 - wander * 70);
  let h = LEVEL.outside - 0.42 * t - 26 * smoothstep(0, 150, t) + 0.00013 * t * t;
  h = Math.max(h, -330) + (fbm(x * 0.013, z * 0.013, 4) - 0.5) * 26 * smoothstep(8, 160, t);
  h += (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 1.6 * smoothstep(256, 300, edge);
  if (x > 246) {
    // the eastern side goes down slowly: a broad spur with the river's valley along it, low hills on either hand
    const d = Math.abs(z - riverZ(x)), w = riverHalf(x), y = waterY(x), wide = 26 + smoothstep(290, 700, x) * 74;
    const floor = y + 1.1 + Math.max(0, d - w - 3) * 0.016, rise = smoothstep(wide * 0.7, wide * 2.6, d);
    const spur = floor + rise * (5 + 15 * fbm(x * 0.009 + 3, z * 0.009, 3)) + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 4 * rise;
    h = mix(h, spur, smoothstep(262, 330, x) * (1 - smoothstep(170, 460, d)));
    const bank = 1 - smoothstep(w - 0.2, w + 2.6, d);
    if (bank > 0) h = mix(h, y - depthAt(x) * (1 - smoothstep(0, w + 0.4, d) * 0.75), bank);
  }
  return h;
}

/** The ground under a foot where no floor is laid: the mountain. Inside the wall every step is on a floor (ezekiel-courts.ts lays the courts), and the
 *  ground stays level under them, since a walker is stopped where the ground itself leaps up. */
export const footing = (x: number, z: number): number => (Math.max(Math.abs(x), Math.abs(z)) >= HALF ? mountainCubits(x, z) : LEVEL.outside);
