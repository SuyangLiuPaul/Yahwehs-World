type Envelope = readonly [number, number, number, number, number, number];
export const EGYPT_SUBJECTS: readonly Envelope[] = [
  [22, 1, -4, 56, 12, 40], [-55.6, -0.6, 6.5, 8, 2.6, 11], [-29.4, 0.7, 28, 11, 2.6, 8], [31, 5.9, -13.2, 9, 2.4, 4],
  [26.6, 0.9, -3.2, 9, 2.6, 5], [198.5, 1, 6, 20, 3, 16], [203, 1.2, 1, 20, 4, 18],
];
export const EGYPT_WIDE = [44, 46, 42, 50, 46, 44, 48];
export const EGYPT_PHONE: Record<number, { x: number; y: number; z: number; fov: number; box: Envelope }> = {
  0: { x: 84, y: 18, z: 34, fov: 58, box: [24, -2, -5, 34, 26, 30] },
  1: { x: -46, y: 1.5, z: 22.5, fov: 58, box: [-55.8, -1, 6.6, 6, 5, 6] },
  2: { x: -43.2, y: 1.75, z: 34.2, fov: 56, box: [-31, 0.55, 28.4, 6, 4.4, 4] },
  3: { x: 42.1, y: 7.0, z: -12.7, fov: 60, box: [32.6, 5.5, -13.6, 4, 5, 3] },
  4: { x: 18.6, y: 2.1, z: 6, fov: 60, box: [26.3, 0.9, -2.6, 5.6, 5, 3] },
  5: { x: 184.5, y: 2.7, z: 26.5, fov: 58, box: [197, 0.6, 6, 8, 7, 8] },
  6: { x: 216, y: 2.5, z: 21.5, fov: 60, box: [203.4, 0.8, 1, 9, 8, 8] },
};
