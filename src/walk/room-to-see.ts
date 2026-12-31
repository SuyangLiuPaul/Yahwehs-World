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
