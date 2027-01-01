// Metres. The road runs east–west across the forecourt, with the lake on the +z side.
// The settlement is a study of a type of house, not a survey of any one insula.
import * as THREE from 'three';
import { N } from './voyage-plan.ts';

export const SEA = -0.65;
export const ROOF = 3.2;
export const STAIR = { x: 2.9, w: 1.6, front: 1.6, run: 5.6, n: 16 };
export const HALL = { x: 15, z: -12, w: 12, d: 12 };
export const BOATS = [
  { x: -4.9, z: 16.8, yaw: -0.22, rig: false },
  { x: 7.1, z: 17.8, yaw: -0.6, rig: true },
  { x: -15, z: 67, yaw: -0.48, rig: true },
];
export const beach = (x: number) => 11 + THREE.MathUtils.smoothstep(Math.abs(x), 10, 65) * (4 + 11 * Math.sin(x * .067));
export function ground(x: number, z: number) {
  const d = z - beach(x);
  if (d > 0) return -Math.min(5, d * .24);
  const r = Math.max(Math.abs(x) - 39, -z - 26);
  return Math.min(Math.max(0, -z - 26), 34) * .39 + Math.max(0, -z - 60) * .07 + THREE.MathUtils.smoothstep(r, 0, 20) *
    (2.3 * N(x * .05, z * .05) + 6 * N(x * .014, z * .014, 4) + .7);
}
export function walkFloor(x: number, z: number) {
  return Math.abs(x) > 48 || z < -50 || z > beach(x) + 3.4 && !(Math.abs(x - 1) < 1.04 && z < 19.8) ? 60 : ground(x, z);
}
export const solid = (x: number, base: number, z: number, w: number, h: number, d: number) =>
  new THREE.Box3(new THREE.Vector3(x - w/2, base, z - d/2), new THREE.Vector3(x + w/2, base + h, z + d/2));

// Positions are fixed, even while arms work. The same footprints keep the walking lane clear.
export const VILLAGERS = [
  [-6.98, 9.56, 0, 'mend'], [-4.88, 10.44, Math.PI, 'mend'],
  [5.9, 3.55, 0, 'count'], [7.04, 5.13, -2.2, 'basket'],
  [-2.16, -3.08, .45, 'jar'], [16.32, -14.24, -Math.PI / 2, 'lay'],
  [-12.62, -1.13, 1.57, 'sort'], [-8.69, -.55, -1.8, 'basket'],
  [3.3, 10.1, -2.4, 'basket'], [14, 6, -1.2, 'jar'], [-16.4, 5.38, .7, 'basket'],
  [6, -11.5, .18, 'jar'], [-6.8, -10.5, 2, 'basket'], [22.9, -9.6, .7, 'jar'],
] as const;
// On the terraces, by the water and in the lanes farther off: x, height, z, facing, who, doing what.
export const OTHERS = [
  [-10.4, 3, -6.9, .6, 'woman', 'stand'], [-9.6, 3, -7.5, -1.2, 'woman', 'listen'], [-1.6, 3.5, -15.0, .3, 'woman', 'stand'], [21.1, 2.95, .9, 2.7, 'woman', 'stand'], [-20.6, 3.1, 1.1, 2.9, 'woman', 'stand'],
  [13.2, 3.4, -.6, .4, 'man', 'stand'], [-7.6, 3.1, -15.4, -.4, 'elder', 'stand'], [30.4, 3.35, -10.8, .5, 'man', 'stand'], [6.5, 3.2, -21.4, .4, 'youth', 'stand'],
  [-19.6, 0, 9.9, 2.8, 'man', 'haul'], [-19.3, 0, 8.9, 2.8, 'man', 'haul'], [-12.7, 0, 6.5, 1.5, 'youth', 'carry-basket'], [20.4, 0, 9.9, -.5, 'man', 'stand'], [21.3, 0, 10.3, -1.9, 'man', 'listen'],
  [8.6, 0, -8.6, 2.6, 'man', 'stand'], [7.9, 0, -9.2, .5, 'elder', 'listen'], [-15, 0, -13.4, 1.4, 'woman', 'water-jar'], [24.8, 0, -8.9, -1, 'man', 'carry-basket'],
] as const;
/** an ass that has carried a load to the toll table */
export const ASS = { x: 8.62, z: 4.3, yaw: 2.5 };
