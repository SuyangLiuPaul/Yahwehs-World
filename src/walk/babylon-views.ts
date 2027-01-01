// What each stop at Babylon shows, in metres: centre x, y, z; width, height, depth. tour-framing.ts fits the camera to these.
type Envelope = readonly [number, number, number, number, number, number];
export const BABYLON_SUBJECTS: readonly Envelope[] = [
  [0, 8, 4, 40, 22, 12],
  [-2.6, 5.6, -1.4, 11, 9, 5],
  [-121, 2.4, 93, 10, 4.6, 5],
  [43, 2.1, -234.6, 9, 4.2, 3],
  [38.6, 1.4, -282, 13, 3.4, 10],
  [290, 1.4, -305, 18, 3.4, 12],
  [-115.4, 2.0, 121.6, 6, 4, 2],
  [51.4, 4.8, 209.0, 4, 2.8, 5],
];
/** An upright phone's own cameras: eye, field of view at 380 × 714, and what is in the middle of the frame. */
export const BABYLON_PHONE: Record<number, { x: number; y: number; z: number; fov: number; box: Envelope }> = {
  0: { x: 5.2, y: 3.3, z: -62, fov: 62, box: [0, 3.0, 4, 24, 22, 10] },
  1: { x: 6.0, y: 1.8, z: -15.5, fov: 66, box: [-3.0, 2.3, -1.4, 6, 9, 4] },
  2: { x: -117.2, y: 1.8, z: 83.4, fov: 60, box: [-121, 1.6, 92, 5, 5, 4] },
  3: { x: 43.8, y: 2.4, z: -243.4, fov: 72, box: [41.1, 1.4, -235.0, 5, 4, 4] },
  4: { x: 39.9, y: 3.1, z: -266.6, fov: 73, box: [39.2, 0.3, -283, 8, 4, 6] },
  5: { x: 262, y: 5.0, z: -285, fov: 50, box: [286, 0.8, -302.4, 8, 4, 8] },
  6: { x: -111, y: 1.85, z: 113.2, fov: 62, box: [-115.2, 1.6, 121.8, 4, 4.4, 2] },
  7: { x: 57.3, y: 5.0, z: 206.2, fov: 66, box: [51.6, 4.45, 209.0, 3, 3, 4] },
};
/** Whether a place lies in what one of the tour's cameras looks over, with `room` metres to spare. */
export function clearFor(stops: readonly { x: number; z: number; y?: number; at: { x: number; z: number } }[], phone: boolean) {
  const eyes = stops.map((s, i) => { const own = phone ? BABYLON_PHONE[i] : undefined; return own ? { ...own, at: { x: own.box[0], z: own.box[2] } } : s; });
  return (x: number, z: number, room: number) => eyes.some((s) => {
    const dx = s.at.x - s.x, dz = s.at.z - s.z, l = Math.hypot(dx, dz) || 1, high = Math.max(0, (s.y ?? 1.7) - 4), u = Math.max(Math.min(high * 0.5, l), Math.min(((x - s.x) * dx + (z - s.z) * dz) / l, l, 13 + high * 2.4));
    return Math.hypot(x - s.x - dx / l * u, z - s.z - dz / l * u) < room + 0.09 * u;
  });
}
/** the width of each stop on a wide screen, in degrees */
export const BABYLON_WIDE: readonly number[] = [54, 56, 54, 54, 56, 44, 54, 58];
