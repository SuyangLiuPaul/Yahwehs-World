// Room to see. A walker is stopped 32 cm from a wall: fair for a body, but the screen was then one flat texture and nobody could tell where they
// were (playtest 12-31). So when something tall stands close in front, the eye draws back along its own line of sight, as far as what is behind allows.
import type { Box3, Object3D } from 'three';

/** The people walking about: roots of figures that move (render/walkers.ts). They are no colliders, but nobody walks into a face. */
export const abroad: Object3D[] = [];
/** as near as you come to a person, metres */
export const ELBOW_ROOM = 1.25;
/** would a step from (x, z) to (nx, nz) push into someone? Backing away always works. */
export function crowds(x: number, z: number, nx: number, nz: number, feet: number, people: readonly Object3D[] = abroad): boolean {
  return people.some(({ position: p }) => {
    const d = Math.hypot(nx - p.x, nz - p.z);
    return d < ELBOW_ROOM && Math.abs(p.y - feet) < 1.6 && d < Math.hypot(x - p.x, z - p.z);
  });
}

/** Someone is in the way: keep the stride and go round. The step turned as little as does it, on one side until the way has been clear for a
 *  while (or two people abreast would have the walker dither between left and right); `free` says the walls allow it. Every step offered keeps
 *  the same elbow room, so nobody is walked through; with no way round it is the step itself. Past them the walker comes back to the line they
 *  were walking, or a stone further on would be met that they were never heading for. */
const TURNS = [0.4, 0.8, 1.2, 1.57];   // never backwards
let held = 0, clear = 0, aside = 0, hx = 0, hz = 0;   // metres off the line, and the way the line runs
export function around(x: number, z: number, dx: number, dz: number, feet: number, free: (x: number, z: number) => boolean, people: readonly Object3D[] = abroad): [number, number] {
  if (!dx && !dz) return [dx, dz];
  const len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  if (ux * hx + uz * hz < 0.995) { aside = 0; hx = ux; hz = uz; }   // turned away: that line is forgotten
  if (!crowds(x, z, x + dx, z + dz, feet, people)) {
    if (++clear > 30) held = 0;
    const back = Math.max(-len / 2, Math.min(len / 2, aside)), on = Math.sqrt(len * len - back * back), tx = ux * on + uz * back, tz = uz * on - ux * back;
    if (!back || crowds(x, z, x + tx, z + tz, feet, people) || !free(x + tx, z + tz)) return [dx, dz];
    aside -= back; return [tx, tz];
  }
  clear = 0;
  const who = people.find((one) => crowds(x, z, x + dx, z + dz, feet, [one]))!.position, away = held || (dx * (who.z - z) - dz * (who.x - x) > 0 ? -1 : 1);
  for (const side of [away, -away]) for (const turn of TURNS) {
    const c = Math.cos(turn * side), s = Math.sin(turn * side), tx = dx * c - dz * s, tz = dx * s + dz * c;
    if (!crowds(x, z, x + tx, z + tz, feet, people) && free(x + tx, z + tz)) { held = side; aside += tz * ux - tx * uz; return [tx, tz]; }
  }
  return [dx, dz];
}

const SEE = 1.35, MOST = 0.95, BEHIND = 0.22;
/** Metres along (dx, dz) from the eye to the first box that spans its height, or `far`. */
function reach(x: number, y: number, z: number, dx: number, dz: number, boxes: readonly Box3[], far: number): number {
  let best = far;
  for (const b of boxes) {
    if (b.min.y > y || b.max.y < y) continue;
    let t0 = 0, t1 = best;
    for (const [p, d, lo, hi] of [[x, dx, b.min.x, b.max.x], [z, dz, b.min.z, b.max.z]] as const) {
      if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { t1 = -1; break; } continue; }
      const a = (lo - p) / d, c = (hi - p) / d; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
    }
    if (t1 >= t0 && t0 > 0) best = t0;   // t0 of 0: the eye is inside this box already
  }
  return best;
}
/** How far the eye should draw back, metres, facing `yaw` (0 looks down -z). */
export function setback(x: number, y: number, z: number, yaw: number, boxes: readonly Box3[]): number {
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw), front = reach(x, y, z, dx, dz, boxes, SEE);
  if (front >= SEE) return 0;
  return Math.max(0, Math.min(SEE - front, MOST, reach(x, y, z, -dx, -dz, boxes, MOST + BEHIND) - BEHIND));
}

/** Someone on a deck of the ark is hidden by its floors and planks from an eye on another deck or outside the hull (`half`: half its width, metres):
 *  such people need not be drawn. */
export const offDeck = (eye: { y: number; z: number }, feet: number, half: number) => Math.abs(eye.z) > half || Math.abs(eye.y - 1.6 - feet) > 3.6;
