// What each stop of the voyage shows, in metres: centre x, y, z; width, height, depth. tour-framing.ts fits the camera to these. They come with this
// walk's own page (bringFraming), so that no other walk loads them.
import { deck, HOLD } from './voyage-plan.ts';
type Envelope = readonly [number, number, number, number, number, number];
const D = deck(8);
export const VOYAGE_SUBJECTS: readonly Envelope[] = [
  [0, 8, 0, 44, 22, 10],
  [8.3, D + 1.1, 0.7, 3.6, 2.4, 3],
  [-1, HOLD.floor + 1.4, 0, 6, 3, 5],
  [10, 6, 1.4, 16, 7, 12],
  [2, 3.6, 0, 30, 8, 10],
  [1.3, D + 1.0, 4.9, 3.6, 2.4, 2],
  [6.8, D + 1.1, 0.4, 3.6, 2.4, 3],
  [-17, 4.8, 0, 10, 9, 8],
  [7.6, D + 1.1, 0.6, 3.6, 2.4, 3],
  [-5, 4, 0, 40, 12, 12],
  [66, 2.5, 2, 20, 7, 26],
];
/** Wide screens: vertical field of view, degrees. */
export const VOYAGE_WIDE: readonly number[] = [46, 50, 60, 58, 46, 56, 52, 46, 50, 46, 50];
/** An upright phone's own cameras: eye, field of view at 380 × 714, and what is in the middle of the frame. */
export const VOYAGE_PHONE: Record<number, { x: number; y: number; z: number; fov: number; box: Envelope }> = {
  0: { x: -36, y: 8.5, z: -45, fov: 64, box: [-1, 1.5, 0, 34, 36, 10] },
  1: { x: 3.2, y: deck(3.2) + 2.05, z: -2.3, fov: 62, box: [8.2, D + 0.25, 0.6, 2.4, 4, 2] },
  2: { x: 10.6, y: HOLD.floor + 2.0, z: 0.4, fov: 72, box: [-1, HOLD.floor + 0.2, -0.2, 3, 5, 3] },
  3: { x: -18.7, y: 9.2, z: 0, fov: 72, box: [8, 3.4, 1.0, 8, 13, 6] },
  4: { x: 13, y: 7.0, z: 26, fov: 60, box: [0.5, 0.2, 2, 16, 20, 8] },
  5: { x: -3.2, y: deck(-3) + 2.15, z: 0.6, fov: 62, box: [1.2, D + 0.45, 4.8, 2.4, 4, 2] },
  6: { x: 12.4, y: deck(12.2) + 2.0, z: 2.6, fov: 62, box: [6.9, D + 0.1, 0.4, 2.4, 4, 2] },
  7: { x: -42, y: 8.6, z: -16, fov: 58, box: [-17, 2.6, 0, 8, 17, 8] },
  8: { x: 2.9, y: deck(3) + 1.95, z: -2.0, fov: 62, box: [7.4, D + 0.6, 0.5, 2.4, 4, 2] },
  9: { x: -35, y: 8.6, z: -33, fov: 62, box: [-3, 0, 0, 24, 26, 10] },
  10: { x: 99, y: 6.2, z: -13, fov: 64, box: [66, -2, -2.5, 14, 16, 14] },
};
/** Whether a place lies in what one of the tour's cameras looks over, with `room` metres to spare. */
export function clearFor(stops: readonly { x: number; z: number; at: { x: number; z: number } }[], phone: boolean, only: readonly number[], reach = 5) {
  const eyes = stops.map((s, i) => ({ ...s, ...(phone ? VOYAGE_PHONE[i] : undefined), i })).filter((s) => only.includes(s.i));
  return (x: number, z: number, room: number) => eyes.some((s) => {
    const dx = s.at.x - s.x, dz = s.at.z - s.z, l = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(((x - s.x) * dx + (z - s.z) * dz) / l, reach));
    return Math.hypot(x - s.x - dx / l * u, z - s.z - dz / l * u) < room + 0.24 * u;
  });
}
