// A house of the first century, at night (Luke 2:7): one enters a lower room where the animals stand; two steps up is the room of the household, and along the
// edge between the two are mangers of stone. Houses with a place for beasts under the same roof are known from that country; that the manger of Luke 2:7
// stood in such a one is likely, no more. The room is empty of every person of the story.
import * as THREE from 'three';
import { hang, put, round, sheet, turned, v, type shipStuffs } from './voyage-kit.ts';
import { N, rnd } from './voyage-plan.ts';
import { mudSheet, mudTone, stoneBox, type stoneStuffs } from './bethlehem-stone.ts';
import { joined, masonry } from './bethlehem-kit.ts';
import { HOUSE } from './bethlehem-plan.ts';

export const MANGERS = [-9.3, -7.55] as const;
/** the lamp on its ledge, and a second farther in */
export const LAMPS = [[-8.02, 1.86, 8.78], [-12.9, 2.02, 12.72], [-10.4, 1.74, 5.3]] as const;
export function buildHouse(stuffs: ReturnType<typeof shipStuffs>, stone: ReturnType<typeof stoneStuffs>, phone: boolean) {
  const m = masonry(phone), { bag, block, hewn, wood, pot, hard, earth, cut } = m, { x0, x1, z0, z1, split, up, top, door } = HOUSE, t = 0.55, h = top + 0.32, w = x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = '#fbf3e2';
  // walls with the doorway left open
  block(cx, -0.4, z1 - t / 2, w, top + 0.4, t, c, 0.2); for (const x of [x0 + t / 2, x1 - t / 2]) block(x, -0.4, cz, t, top + 0.4, z1 - z0 - 2 * t, c, x);
  block((x0 + door - 0.62) / 2, -0.4, z0 + t / 2, door - 0.62 - x0, top + 0.4, t, c, 0.4); block((door + 0.62 + x1) / 2, -0.4, z0 + t / 2, x1 - door - 0.62, top + 0.4, t, c, 0.6); block(door, 2.0, z0 + t / 2, 1.24, top - 2.0, t, c, 0.1);
  for (const s of [-1, 1]) for (let y = 0, i = 0; y < 2; i++) { const q = Math.min(2 - y, 0.36 + 0.2 * rnd(i + (s > 0 ? 9 : 0), 261)); hewn(door + s * (0.70 + 0.03 * (i % 2)), y, z0 + 0.1, 0.24 + 0.06 * (i % 2), q - 0.01, 0.56); y += q; } hewn(door, 1.96, z0 + 0.14, 1.9, 0.28, 0.66); hewn(door, -0.06, z0 + 0.1, 1.24, 0.10, 0.8);
  // the leaf stands open against the wall inside
  for (let i = 0; i < 6; i++) wood(door - 0.66, 0.05, z0 + t + 0.10 + i * 0.172, 0.05, 1.86, 0.164, ['#73552f', '#806038', '#6a4d2b'][i % 3]); for (const y of [0.4, 1.5]) wood(door - 0.62, y, z0 + t + 0.53, 0.035, 0.1, 1, '#5f4427');
  for (const [a, b, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x0, z1, -1, 1], [x1, z1, 1, 1]] as const) m.corner(a, b, sx, sz, top - 0.1); m.slot(x1, 1.7, z1 - 2, 1, 'x'); m.slot(x1 - t, 2.05, 7.0, -1, 'x', 0.36, 0.34); m.slot(-8.7, 1.7, z0, -1);
  // the roof: trunks across, a great beam on two pillars of stone, brushwood, mud; the rim and the outer face as on the other houses
  hard(cx, top, cz, w, 0.34, z1 - z0); for (let i = 0; i < 9; i++) { const x = x0 + t + 0.25 + i * (w - 2 * t - 0.5) / 8; bag.add('beam', round([v([x, top - 0.10, z0 + 0.2]), v([x + 0.03, top - 0.12, cz]), v([x, top - 0.10, z1 - 0.2])], 0.085 + 0.02 * rnd(i, 262), 8, true), '#8a6440'); }
  bag.add('beam', round([v([x0 + 0.2, top - 0.30, split]), v([cx, top - 0.33, split + 0.02]), v([x1 - 0.2, top - 0.30, split])], 0.135, 10, true), '#7d5937');
  for (let i = 0, n = phone ? 90 : 210; i < n; i++) { const z = z0 + 0.3 + (z1 - z0 - 0.6) * i / n; bag.add('plain', round([v([x0 + 0.3, top - 0.005 + 0.015 * rnd(i, 263), z]), v([cx, top - 0.01 + 0.02 * rnd(i, 264), z + 0.05 * (rnd(i, 265) - 0.5)]), v([x1 - 0.3, top + 0.015 * rnd(i, 266), z])], 0.021, 3), i % 3 ? '#a58d55' : '#857140'); }
  earth.add('plain', stoneBox(cx, top + 0.025, cz, w + 0.2, 0.25, z1 - z0 + 0.2), mudTone(0.92)); earth.add('plain', mudSheet(x0, x1, z0, z1, h - 0.02, 0.8), mudTone()); m.eaves(x0, x1, z0 - 0.1, top + 0.03, -1);
  for (const [a, b, e, q] of [[x0 + 0.09, cz, 0.18, z1 - z0], [x1 - 0.09, cz, 0.18, z1 - z0], [cx, z0 + 0.09, w - 0.36, 0.18], [cx, z1 - 0.09, w - 0.36, 0.18]] as const) { m.walls.add('plain', stoneBox(a, h, b, e, 0.38, q), c); hard(a, h, b, e, 0.45, q); m.coping(a - e / 2, a + e / 2, b - q / 2, b + q / 2, h + 0.38); }
  // ── the raised room: a wall of worked stone two steps high, its floor of plaster ──
  hard(cx, -0.1, (split + z1) / 2, w - 2 * t, up + 0.1, z1 - split - t); for (let x = x0 + t; x < x1 - t - 0.05;) { const i = Math.round(x * 50), e = Math.min(x1 - t - x, 0.42 + 0.3 * rnd(i, 267)); hewn(x + e / 2, 0, split + 0.1, e - 0.012, up * 0.52, 0.24); hewn(x + e / 2 + 0.0, up * 0.52, split + 0.1, e - 0.012, up * 0.48, 0.26, '#f4ebd8'); x += e; }
  earth.add('plain', mudSheet(x0 + t, x1 - t, split + 0.2, z1 - t, up - 0.012, 0.3, 0.012), (x, _y, z) => { const k = 0.98 + 0.14 * N(x * 0.9, z * 0.9, 82); return [k * 1.16, k * 1.10, k * 0.98]; });
  for (let i = 0; i < 2; i++) { const y = up * (i + 1) / 3, d = 0.62 - i * 0.30; hewn(door + 0.0, 0, split - d / 2 + 0.0, 1.05, y, d, '#e6dbc2'); hard(door, 0, split - d / 2, 1.05, y, d); }
  for (const x of [-10.55, -8.02]) { for (let y = up - 0.02, i = 0; y < top - 0.42; i++) { const q = Math.min(top - 0.42 - y, 0.40 + 0.1 * rnd(i, 268)); hewn(x, y, split + 0.22, 0.38 + 0.03 * (i % 2), q - 0.01, 0.38 + 0.03 * ((i + 1) % 2), '#efe5d0', 0.01 * (rnd(i, 269) - 0.5)); y += q; } hewn(x, top - 0.45, split + 0.16, 0.62, 0.15, 0.5); hard(x, up, split + 0.2, 0.42, top - up, 0.42); }
  // ── the mangers: each a block of limestone hollowed out, filled with fodder ──
  const fodder = (x: number, y: number, z: number, a: number, b: number, n: number, seed: number) => { for (let i = 0; i < n; i++) { const p = (rnd(i + seed, 271) - 0.5) * a, q = (rnd(i + seed, 272) - 0.5) * b, r = rnd(i, 273) * 6.283, l = 0.07 + 0.10 * rnd(i, 274), e = y + 0.02 + 0.07 * rnd(i, 275) * (1 - Math.abs(p / a) - Math.abs(q / b)); bag.add('plain', round([v([x + p - l * Math.cos(r), e, z + q - l * Math.sin(r)]), v([x + p, e + 0.035, z + q]), v([x + p + l * Math.cos(r), e + 0.01, z + q + l * Math.sin(r)])], 0.0042, 3), i % 4 ? '#d9bd78' : '#a8a05c'); } };
  MANGERS.forEach((x, k) => { const z = split - 0.36, a = 1.24, b = 0.62, y = 0.60, e = 0.10; const shell = (g: THREE.BufferGeometry, tone: string) => cut.add('plain', g, tone);
    shell(stoneBox(x, 0, z, a, 0.36, b, 0.8, k), '#e9dfca'); for (const s of [-1, 1]) { shell(stoneBox(x, 0.355, z + s * (b / 2 - e / 2), a, y - 0.355, e, 0.8, k + s, 0.004 * s), '#efe6d3'); shell(stoneBox(x + s * (a / 2 - e / 2), 0.355, z, e, y - 0.36, b - 2 * e, 0.8, k + s * 2), '#ece2cd'); } hard(x, 0, z, a, y + 0.1, b); earth.add('plain', mudSheet(x - a / 2 + e, x + a / 2 - e, z - b / 2 + e, z + b / 2 - e, 0.48, 0.2, 0.03), '#b79a5c'); fodder(x, 0.48, z, 0.98, 0.40, phone ? 90 : 240, k * 300); });
  // straw trodden into the lower floor
  for (let i = 0; i < (phone ? 260 : 760); i++) { const x = x0 + t + 0.1 + (w - 2 * t - 0.2) * rnd(i, 276), z = z0 + t + (split - z0 - t) * rnd(i, 277) ** 0.8, r = rnd(i, 278) * 6.283, l = 0.07 + 0.11 * rnd(i, 279); bag.add('plain', round([v([x - l * Math.cos(r), 0.012, z - l * Math.sin(r)]), v([x + l * Math.cos(r), 0.022, z + l * Math.sin(r)])], 0.004, 3), i % 3 ? '#b79c5f' : '#8f7a48'); }
  earth.add('plain', mudSheet(x0 + t, x1 - t, z0 + t, split, 0.0, 0.3, 0.02), mudTone(0.80));
  // ── what a household has: mats rolled up, a chest, jars and a bin of grain, a loaf-board, a shelf, a cloth on a peg ──
  const back = z1 - t; bag.add('sail', sheet(6, 3, (a, b) => [-9.9 + 1.9 * a, up + 0.012 + 0.006 * Math.sin(a * 12), 10.5 + 0.9 * b], undefined, true), '#a98a5c'); for (const [x, y, k] of [[-7.45, 0.13, '#b9a070'], [-7.45, 0.36, '#9c7a4a'], [-7.15, 0.24, '#8e5a44']] as const) bag.add('sail', round([v([x, up + y, 11.2]), v([x, up + y + 0.01, 12.5])], 0.115, 12, true), k); hard(-7.3, up, 11.85, 0.7, 0.5, 1.4);
  for (const [x, z, s, i] of [[-13.5, 12.3, 0.95, 1], [-13.55, 11.6, 0.78, 2], [-12.9, 12.45, 0.7, 3], [-13.6, 10.95, 0.6, 0]] as const) pot(x, up, z, s, i); earth.add('plain', turned([[0.44, 0], [0.47, 0.2], [0.45, 0.72], [0.38, 0.86], [0.33, 0.87], [0.33, 0.70], [0.001, 0.68]], phone ? 14 : 24).translate(-10.9, up, 12.3), mudTone(1.0)); hard(-10.9, up, 12.3, 0.9, 0.9, 0.9);
  wood(-9.1, up + 0.28, 12.45, 1.1, 0.07, 0.55, '#7d5b36'); for (const s of [-1, 1]) wood(-9.1 + s * 0.45, up, 12.45, 0.07, 0.29, 0.45, '#6b4c2c'); hard(-9.1, up, 12.45, 1.1, 0.4, 0.55); for (const [x, z] of [[-9.35, 12.4], [-9.0, 12.52]] as const) bag.add('plain', put(new THREE.SphereGeometry(0.13, 12, 8), [x, up + 0.39, z], [0, 0, 0], [1, 0.42, 1]), '#a87442'); bag.add('plain', turned([[0.001, 0.01], [0.10, 0.02], [0.15, 0.07], [0.145, 0.075], [0.09, 0.03]], 16).translate(-8.72, up + 0.35, 12.42), '#a5603a');
  wood(-9.2, 2.05, back - 0.14, 1.9, 0.05, 0.26, '#7d5b36'); for (const [x, s, i] of [[-9.9, 0.30, 5], [-9.55, 0.24, 6], [-8.6, 0.28, 7]] as const) pot(x, 2.10, back - 0.14, s, i);
  for (const [x, k, l] of [[-11.9, '#8e5a44', 0.9], [-12.25, '#5d6a78', 0.72]] as const) bag.add('sail', sheet(5, 6, (a, b) => [x + (a - 0.5) * (0.16 + 0.26 * b), 2.25 - b * l, back - 0.05 - 0.03 * Math.sin(a * 14) * b], undefined, true), k);
  bag.add('rope', round(hang([-11.3, 2.45, z0 + t + 0.1], [-10.2, 2.45, z0 + t + 0.1], 0.14, 8), 0.012, 5)); bag.add('beam', round([v([-9.4, 0.04, z0 + t + 0.15]), v([-9.3, 1.5, z0 + t + 0.08])], 0.016, 6, true), '#8a6a42');
  // the lamps: small shells of clay pinched at the spout, on ledges
  for (const [x, y, z] of LAMPS) { hewn(x, y - 0.13, z + (z > 12 ? 0.02 : 0.03), 0.34, 0.08, 0.26); bag.add('plain', put(turned([[0.001, 0], [0.035, 0.004], [0.058, 0.026], [0.052, 0.030], [0.03, 0.012]], 14), [x, y - 0.05, z - 0.02], [0, 0, 0], [1.25, 1, 1]), '#a5603a'); }
  return { house: joined(m, 'The house with the lower room', stuffs, stone), solids: m.solids };
}
