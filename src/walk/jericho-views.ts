// What each stop at Jericho shows, in metres: centre x, y, z; width, height, depth. tour-framing.ts fits the camera to these.
type Envelope = readonly [number, number, number, number, number, number];
export const JERICHO_SUBJECTS: readonly Envelope[] = [
  [70, 9, 60, 70, 20, 90],
  [213, 1.4, 29, 8, 3.2, 8],
  [73, 6.4, -9, 22, 14.5, 10],
  [64.5, 7.6, 46.6, 11, 12.5, 8],
  [96.5, 2.2, 4, 12, 5, 16],
  [80, 6, 6, 34, 16, 60],
  [78, 4.8, 42, 11, 9.6, 12],
];
/** An upright phone's own cameras: where the eye stands, its field of view at 380 × 714, and what is in the middle of the frame. The box reaches down over the
 *  ground before the subject, because the card covers that part. */
export const JERICHO_PHONE: Record<number, { x: number; y: number; z: number; fov: number; box: Envelope }> = {
  1: { x: 223.5, y: 2.5, z: 36.3, fov: 56, box: [213, -1.6, 29, 8, 7, 8] },        // the twelve stones, above the cards
  2: { x: 101, y: 1.75, z: -21, fov: 62, box: [73, 1.2, -9, 22, 20, 10] },
  4: { x: 106, y: 3.4, z: 22, fov: 56, box: [97, -3, -4, 10, 11, 12] },            // the priests with the horns, and the ark behind them
  5: { x: 146, y: 8.5, z: 66, fov: 50, box: [82, -5, 6, 34, 34, 60] },
  6: { x: 101, y: 2.6, z: 61, fov: 66, box: [77, -1.4, 43.5, 12, 15, 12] },        // the household, and the house they came out of
};
