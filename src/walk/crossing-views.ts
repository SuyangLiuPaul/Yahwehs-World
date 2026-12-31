// What each stop of the crossing shows, in metres: centre x, y, z; width, height, depth. tour-framing.ts fits the camera to these. They come
// with this walk's own page (bringFraming), so that no other walk loads them. No imports: the tests and the tools read it as it stands.
type Envelope = readonly [number, number, number, number, number, number];
export const CROSSING_SUBJECTS: readonly Envelope[] = [
  [-150, 26, 30, 60, 60, 30],
  [-292, 40, 4, 30, 84, 20],
  [-112, 0.5, 2, 34, 9, 10],
  [10, -8, 0, 26, 21, 10],
  [-10, -4, 0, 24, 28, 10],
  [104, 1, 1, 30, 13, 10],
  [60, 3, -10, 120, 22, 40],
];
/** Wide screens: vertical field of view, degrees. */
export const CROSSING_WIDE: readonly number[] = [54, 58, 52, 62, 56, 58, 50];
/** An upright phone's own cameras: eye, field of view at 380 × 714, and what is in the middle of the frame. */
export const CROSSING_PHONE: Record<number, { x: number; y: number; z: number; fov: number; box: Envelope }> = {
  0: { x: -258, y: 19, z: -8, fov: 66, box: [-146, 12, 46, 40, 66, 30] },
  1: { x: -166, y: 3.7, z: 1.5, fov: 66, box: [-292, 17, 4, 30, 90, 20] },
  2: { x: -139.5, y: 5.6, z: 5, fov: 62, box: [-112, -2.6, 3.6, 20, 20, 10] },
  3: { x: -30, y: -15.6, z: -3.6, fov: 74, box: [10, -16, 1, 18, 24, 10] },
  4: { x: 76, y: -7.4, z: -2, fov: 66, box: [-10, -19, -0.4, 20, 40, 10] },
  5: { x: 20, y: -15.6, z: -2.9, fov: 66, box: [104, -14, 0.6, 20, 40, 10] },
  6: { x: 166, y: 6.4, z: 8, fov: 60, box: [70, -9, -4, 60, 46, 40] },
};
/** Whether a place lies in what one of the tour's cameras looks over, with `room` metres to spare. */
export function clearFor(stops: readonly { x: number; z: number; at: { x: number; z: number } }[], phone: boolean, only?: readonly number[]) {
  const eyes = stops.map((s, i) => ({ ...s, ...(phone ? CROSSING_PHONE[i] : undefined), i })).filter((s) => !only || only.includes(s.i));
  return (x: number, z: number, room: number) => eyes.some((s) => {
    const dx = s.at.x - s.x, dz = s.at.z - s.z, l = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(((x - s.x) * dx + (z - s.z) * dz) / l, 15));
    return Math.hypot(x - s.x - dx / l * u, z - s.z - dz / l * u) < room + 0.12 * u;
  });
}
