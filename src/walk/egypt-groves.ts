// Where the trees stand. The lists are by themselves because each trunk also stops a walker.
import { N, rnd } from './voyage-plan.ts';
import { canalZ, inFields, riverE, RIVER, roadZ } from './egypt-plan.ts';

type Spot = readonly [x: number, z: number, scale: number];
/** set by hand, where they belong to a picture */
const KEPT: readonly Spot[] = [
  [-46.5, -14, 1.0], [-45.2, -19.5, 0.85], [-47.5, 47, 0.95], [-46, 52, 1.1], [7.6, -24, 1.0], [6.8, -29, 0.82], [21, -34.2, 0.95], [42.6, -34.5, 1.05], [53.4, -34, 0.85], [64.8, -33.6, 1.0], [37, -48.6, 1.0], [24, -48.4, 0.9], [48.9, 24.6, 1.05], [47.4, 29, 0.86], [17.2, 25.4, 0.95], [14.6, 30.8, 1.1], [3.4, 12.6, 0.9], [4.6, 16.2, 1.08],
  [168.5, -32, 1.05], [165.4, -36, 0.9], [170.5, -38.5, 1.0], [214.5, -38, 0.95], [217, -42, 1.1], [241.5, -25, 1.0], [244.8, -29, 0.85], [161.8, 34, 1.0], [158.4, 30.5, 0.85], [222.4, 40.6, 0.95], [226, 42.6, 1.1], [246, 4, 1.0], [181, -45, 0.9],
];
export function PALMS(phone: boolean): Spot[] {
  const out: Spot[] = [...KEPT], far = (x: number, z: number, r: number) => out.every((q) => Math.hypot(q[0] - x, q[1] - z) > r), want = phone ? 96 : 160;
  for (let i = 0; i < 4200 && out.length < want; i++) {
    const k = rnd(i, 591), west = k < 0.42, x = west ? riverE(0) - RIVER.wide - 13 - 34 * rnd(i, 592) ** 1.6 : k < 0.7 ? 60 + 220 * rnd(i, 592) : 64 + 84 * rnd(i, 592), z = west ? 216 * (rnd(i, 593) - 0.5) : k < 0.7 ? canalZ(x) + 13 + 30 * rnd(i, 593) : -112 + 82 * rnd(i, 593);
    if (N(x * 0.021, z * 0.021, 89) < (west ? -0.30 : -0.02) || Math.abs(x) > 290 || Math.abs(z) > 112 || !west && (x < 80 && z > -64 && z < 34 || inFields(x, z) || Math.abs(z - canalZ(x)) < 11 || Math.abs(z - roadZ(x)) < 6) || x > 158 && x < 250 && z > -50 && z < 44 || !far(x, z, 3.4)) continue;
    out.push([x, z, 0.72 + 0.5 * rnd(i, 594)]);
  } return out;
}
export const TREES: readonly (readonly [x: number, z: number, kind: 'fig' | 'thorn', scale: number])[] = [
  [-2.4, -33.4, 'fig', 1.0], [78.6, -6, 'fig', 1.15], [96, 19, 'thorn', 1.1], [112, -2, 'thorn', 1.2], [126, 24, 'thorn', 1.0], [143, -12, 'thorn', 1.15], [88, -31, 'thorn', 1.0], [152, 14, 'fig', 1.1],
  [181.6, -22.4, 'thorn', 1.1], [214.6, 8.6, 'thorn', 1.25], [237.6, -24, 'thorn', 1.1], [160, 2, 'thorn', 1.0], [248, 18, 'thorn', 1.1], [194.5, -42, 'fig', 1.1], [231, 27, 'thorn', 0.95],
];
