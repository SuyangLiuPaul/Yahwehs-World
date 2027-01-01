// What each stop in the New Jerusalem shows, in cubits: centre x, y, z; width, height, depth (+z south). tour-framing.ts fits the camera to these.
type Envelope = readonly [number, number, number, number, number, number];
export const NEW_JERUSALEM_SUBJECTS: readonly Envelope[] = [
  [-440, 215, -20, 700, 420, 700], [0, 66, 50, 16, 150, 150], [10, 16, 76, 18, 30, 30], [4, 36, 0, 20, 96, 96],
  [-330, 26, -14, 140, 60, 60], [-280, 8, 0, 90, 30, 40], [-286, 13, -13.6, 14, 25, 22], [34, 18, 0, 50, 52, 60],
];
export const NEW_JERUSALEM_PHONE: Record<number, { x: number; y: number; z: number; fov: number; widest?: number; box: Envelope }> = {
  0: { x: 1235, y: 749, z: 330, fov: 79, widest: 90, box: [-480, 60, -75, 700, 1100, 700] },
  3: { x: 112, y: 6, z: 15, fov: 71, box: [4, 41, 0, 20, 110, 96] },
  7: { x: 128, y: 21, z: 44, fov: 78, box: [34, 32, 0, 50, 52, 60] },
};
