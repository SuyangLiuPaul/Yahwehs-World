// What each stop at Mount Sinai shows, in metres: centre x, y, z; width, height, depth. tour-framing.ts fits the camera to these.
type Envelope = readonly [number, number, number, number, number, number];
export const SINAI_SUBJECTS: readonly Envelope[] = [
  [0, 112, -230, 360, 270, 100],
  [-8, 1.6, -28, 8, 2.4, 5],
  [20, 62, -150, 170, 150, 40],
  [33.5, 1.7, -21.5, 11, 2.8, 8],
  [-2, 50, -166, 10, 5.4, 6],
  [-18.0, 0.5, -32.4, 5, 1.4, 3],
  [1.4, 51.6, -174, 7, 9, 3],
  [13.3, 0.8, -33.5, 2.4, 1.2, 1],
];
/** An upright phone's own cameras: eye, field of view at 380 × 714, and what is in the middle of the frame. */
export const SINAI_PHONE: Record<number, { x: number; y: number; z: number; fov: number; box: Envelope }> = {
  0: { x: -20, y: 22, z: 262, fov: 70, box: [0, 26, -230, 240, 200, 80] },
  1: { x: -20, y: 2.1, z: -13.5, fov: 58, box: [-11.4, 0.2, -23, 5, 3, 4] },
  2: { x: 14, y: 7.2, z: 62, fov: 74, box: [38, 40, -150, 116, 150, 40] },
  3: { x: 45, y: 2.3, z: -9, fov: 58, box: [32.6, 0.6, -21, 8, 3, 6] },
  4: { x: 6.5, y: 49.2, z: -152.5, fov: 64, box: [-1.5, 48.4, -166, 8, 5, 5] },
  5: { x: -12.6, y: 3.0, z: -35.4, fov: 58, box: [-18.8, 0.1, -32.0, 4, 2, 3] },
  6: { x: 3.4, y: 49, z: -160.6, fov: 66, box: [1.4, 50.4, -174, 6, 9, 3] },
  7: { x: 11.6, y: 2.3, z: -29.4, fov: 52, box: [13.3, 0.35, -33.5, 2, 1.4, 1] },
};
/** Whether a place lies in what one of the tour's cameras looks over, with `room` metres to spare. */
export function clearFor(stops: readonly { x: number; z: number; y?: number; at: { x: number; z: number } }[], phone: boolean) {
  const eyes = stops.map((s, i) => ({ ...s, ...(phone ? SINAI_PHONE[i] : undefined) }));
  return (x: number, z: number, room: number) => eyes.some((s) => {
    const dx = s.at.x - s.x, dz = s.at.z - s.z, l = Math.hypot(dx, dz) || 1, high = Math.max(0, (s.y ?? 1.7) - 4), u = Math.max(Math.min(high * 0.5, l), Math.min(((x - s.x) * dx + (z - s.z) * dz) / l, l, 13 + high * 2.4));
    return Math.hypot(x - s.x - dx / l * u, z - s.z - dz / l * u) < room + 0.09 * u;
  });
}
