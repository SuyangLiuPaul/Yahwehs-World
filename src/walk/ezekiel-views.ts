// What each stop in Ezekiel's temple shows, in long cubits: centre x, y, z; width, height, depth (+z south). tour-framing.ts fits the camera to these.
type Envelope = readonly [number, number, number, number, number, number];
export const EZEKIEL_SUBJECTS: readonly Envelope[] = [
  [10, 6, 20, 470, 50, 470], [255, 0.6, -20, 10, 9, 14], [218, 6, 0, 26, 12, 14], [218, 4.4, -96, 24, 11, 60],
  [0, 4.4, -102, 26, 12, 16], [3, 9.6, 0, 34, 13, 18], [-54, 23, 0, 14, 32, 34], [-106, 16.6, 0, 16, 13, 15],
  [-131, 15.6, 0, 8, 12, 10], [-130, 16, -10, 130, 34, 90], [-98, 7.6, -75, 70, 14, 12], [170, 7, 0, 120, 14, 12],
  [-55, 24, 0, 14, 34, 40], [225, 3, -238, 26, 7, 8], [-46, 5, 16, 8, 5, 7], [254, 4, 6, 10, 15, 36],
  [500, -11.5, 40, 16, 8, 16], [540, -4, 34, 120, 30, 90],
];
export const EZEKIEL_PHONE: Record<number, { x: number; y: number; z: number; fov: number; box: Envelope }> = {
  0: { x: 860, y: 150, z: 70, fov: 56, box: [330, -30, 10, 60, 250, 60] },    // from the east, so the river runs down the frame from the house (47:1-12)
  1: { x: 267, y: -0.4, z: -27, fov: 58, box: [256.8, -1.6, -17.6, 4, 5, 4] },   // near enough to see the man of 40:3; the reed as high as the wall
  14: { x: -27, y: 9, z: 17, fov: 58, box: [-46, 3.6, 14, 8, 6, 6] },       // the opening, the water and the man beside it
  15: { x: 312, y: 2.4, z: 7, fov: 58, box: [252, 0, 9.5, 8, 20, 10] },      // the shut gate and the water beside it, both above the card
};
