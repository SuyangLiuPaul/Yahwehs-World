import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { bits } from '../../field/bits.ts';
import { WEAR, folkBoxes, type Folk } from '../../field/people.ts';
import { Wild, sized, spin } from '../../field/wild.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';
export { at };
type P2 = [number, number];
/** The wilderness of Sin: pale sand and gravel, bare hills, and a camp of dark goat-hair tents. */
export const COAST: [number, number, number, number] = [-140, -140, 110, 110];
const PLAIN = ['#e0c89a', '#d4bb8a', '#c8ae7b', '#bba06c'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#c9a97c', hillNear: '#b08d62', line: '#9d7b54', mat: 1, margin: 48 };
const tail: [string, number][] = [['#000000', 0], ['#000000', 0]], bank = '#a08a5a', water = ['#3f86a3', '#5aa3bb', '#9fd3dc'];
export const DAY: Ground = { tones: ['#dcc293', '#d2b786', '#e4cd9f'], dry: ['#cfb482', '#c5a976', '#dcc293'], path: ['#e8d5ad', '#ddc99f', '#f0e0bc'], specks: [['#ae9361', .014], ['#f0e2bd', .008], ...tail], water, bank };
export const DAWN: Ground = { tones: ['#d9b495', '#cfa98a', '#e2c0a2'], dry: ['#cca686', '#c29b7b', '#d9b495'], path: ['#e4c5a8', '#d9b99b', '#edd1b6'], specks: [['#ab876b', .014], ['#f2d8c0', .008], ...tail], water, bank };
export const DUSK: Ground = { tones: ['#b98f79', '#af8570', '#c49b85'], dry: ['#ac826c', '#a27863', '#b98f79'], path: ['#c49f89', '#b9937e', '#cfab96'], specks: [['#8d6c5c', .014], ['#d6b49d', .008], ...tail], water, bank };
export const NIGHT: Ground = { tones: ['#5f5f7c', '#575773', '#686887'], dry: ['#565671', '#4e4e69', '#5f5f7c'], path: ['#6b6b88', '#62627f', '#747492'], specks: [['#45455d', .014], ['#7f7f9c', .008], ...tail], water, bank };
export const HOT: Ground = { tones: ['#efd9a2', '#e7ce93', '#f5e2b2'], dry: ['#e5cb8f', '#dcc083', '#efd9a2'], path: ['#f7e8c2', '#f0deb2', '#fbf0d2'], specks: [['#c4a566', .014], ['#fff3cf', .012], ...tail], water, bank };
export const GREEN: Ground = { tones: ['#d3c08d', '#c6b781', '#dccb99'], dry: ['#b9b276', '#aaa96b', '#c6b781'], path: ['#e6d3aa', '#dac79c', '#eedeb9'], specks: [['#8f9a55', .03], ['#7fa04e', .02], ...tail], water, bank };
// ── who is who ─────────────────────────────────────────────────────────────
const wicker = (n: number): Box[] => [[-.75, 1.62, .5, 1.5, .8, 1.3, 'wicker'], [-.85, 2.3, .42, 1.7, .2, 1.46, 'wicker@-1'], ...(n ? [[-.62, 2.42, .6, 1.24, .1 + n * .14, 1.1, 'linen'], [-.36, 2.5 + n * .14, .8, .72, .16, .7, 'wool']] as Box[] : [[-.62, 2.44, .6, 1.24, .05, 1.1, 'post']] as Box[])];
Object.assign(WEAR, { bask0: { body: wicker(0) }, bask1: { body: wicker(1) }, bask2: { body: wicker(3) }, sash: { body: [[-.62, 1.98, -.5, 1.24, .3, 1.02, 'robeRed']] } } satisfies typeof WEAR);
export const MOSES: Folk = { dress: 'tunic', robe: 'linen@-1', cloth: 'robeRed', beard: true, grey: true, tool: 'staff', wear: ['sash'] }, AARON: Folk = { dress: 'tunic', robe: 'purple', cloth: 'tentB', beard: true, grey: true };
/** One household of five: father, mother, son, daughter, grandmother. */
export const FAMILY: Folk[] = [{ dress: 'tunic', robe: 'robeBlue', cloth: 'camel', beard: true }, { dress: 'long', robe: 'robeRed', cloth: 'linen' }, { dress: 'tunic', robe: 'robeOchre', child: true, tall: 1.12 }, { dress: 'long', robe: 'robeGreen', cloth: 'tentB', child: true }, { dress: 'long', robe: 'robeGrey', cloth: 'goat', grey: true, tall: .95 }];
export const NEIGHBOUR: Folk = { dress: 'tunic', robe: 'cedar', cloth: 'robeGreen', beard: true }, LEADERS: Folk[] = [{ dress: 'tunic', robe: 'acacia', cloth: 'linen', beard: true, wear: ['sash'] }, { dress: 'tunic', robe: 'robeOchre', cloth: 'robeGrey', beard: true, grey: true, wear: ['sash'] }, { dress: 'tunic', robe: 'cedar', cloth: 'camel', beard: true, wear: ['sash'] }];
const ROBES = ['robeGrey', 'robeGreen', 'cedar', 'goat', 'robeOchre', 'acacia', 'tentB', 'robeBlue', 'ox', 'purple@1'], one = (i: number, pose?: Folk['pose']): Folk => ({ dress: i % 3 ? 'tunic' : 'long', robe: ROBES[i % 10]!, cloth: ROBES[(i * 3 + 4) % 10]!, beard: i % 3 > 0 && i % 2 > 0, grey: i % 7 === 0, child: i % 5 === 0, pose });
/** An empty pot on three stones, and three or four people round it. */
export const hungryBoxes = (g: number, up = false): Box[] => [...potBoxes(false), ...([[-2.6, -.4], [-.2, -2.6], [2.4, -1.2], [-1.8, 2.2]] as P2[]).flatMap(([x, z], i) => spin(folkBoxes(one(g * 5 + i * 2 + 1, up && i % 2 ? 'raise' : up ? 'give' : i % 2 ? 'sit' : undefined), x < 0 ? 3 : 0), x, z))];
export const potBoxes = (full: boolean, t = 0): Box[] => [...([[-1.1, 0, -.9], [.5, 0, -1], [-.3, 0, .8]] as P3[]).map(([x, y, z]): Box => [x, y, z, .7, .5, .7, 'stone']), [-1.1, .5, -.9, 2.2, 1.2, 1.8, 'iron'], [-.9, .5, -1.1, 1.8, 1.2, 2.2, 'iron'], [-1.05, 1.7, -1.05, 2.1, .22, 2.1, 'iron@1'], [-.8, 1.86, -.8, 1.6, .08, 1.6, full ? 'linen@-1' : 'charcoal'], ...(full ? [[-.5 + t * .3, 1.94, -.4, .3, .08, .3, 'wool'], [.2, 1.94, .1 - t * .3, .34, .1, .34, 'wool']] as Box[] : [])];
// ── the camp ───────────────────────────────────────────────────────────────
const CLOTHS = ['robeBlue', 'scarlet', 'robeOchre', 'robeGreen', 'purple', 'camel'];
const tents = (l: Wild, seed: number, keep: (u: number, v: number) => boolean, box: [number, number, number, number], step = 13) => { const r = rng(seed); let i = 0; for (let x = box[0]; x < box[2]; x += step) for (let z = box[1]; z < box[3]; z += step) { const a = x + r() * 2.6, b = z + r() * 2.6, u = (a + 4 - b - 4) * Math.SQRT1_2, v = (a + b + 8) * Math.SQRT1_2; i++; if (keep(u, v)) l.pitch(a, b, CLOTHS[(i * 5 + seed) % 6]!, .82 + r() * .2); } };
const hills = (l: Wild, v1: number, h = 12) => l.hills(-86, 86, v1 - 34, v1, (u, v) => Math.min(h, (v1 - v) * .55) * (.45 + Math.abs(Math.sin(u * .075 + 1.2)) * .8), { keys: ['camel', 'tentB@-1', 'hide@1', 'camel@-1'], rock: 'cedar@1', cell: 3 });
export const CAMP_VIEW: Subject = { u: [-9.2, 9.2], y: [-10.6, 5.8], max: 28 };
let camp_: Box[] | undefined;
/** Before the tents of one family: three tents close by, and the others of the camp behind them. */
export function camp(): Box[] {
    if (camp_) return camp_; const l = new Wild(); hills(l, -44);
    for (const [u, v, k, s] of [[-7.4, -3.4, 'robeBlue', 1], [4.4, -5.4, 'scarlet', 1], [16.6, 0, 'robeOchre', .95], [-18.4, 3.4, 'robeGreen', .95]] as const) { const [x, z] = at(u, v); l.pitch(x - 4, z - 4, k, s); }
    tents(l, 3, (u, v) => v < -13 && v > -46 || Math.abs(u) > 21 && v < 40 || v > 34, [-62, -62, 60, 60]); l.clearOf(0);
    for (const [u, v] of [[-2, -.6], [10.4, 1.6]] as const) { l.jar(...at(u, v)); } l.basket(...at(-12.4, 7.4)); l.basket(...at(-.6, -1.6));
    bits(l, [['stone', -9, 16.6, .5], ['stone', 9, 12, .6], ['thorn', 9.6, 20.6, .7], ['stone', -4, 23, .5], ['log', 11, 5.6, .7], ['stone', 3.4, 22.6, .45]]); l.scatter(5, 60, 56, 4, 58, (u, v) => Math.abs(u) < 11 && v < 24 || v > 34, 0); camp_ = l.boxes; return camp_;
}
export const CAMP_WAY = [[at(-60, 16), at(-9, 12), at(8, 13), at(60, 20)], [at(-2, 12), at(-1, -12), at(4, -50)]];
let field_: Box[] | undefined;
/** Outside the camp: open gravel in front, the edge of the camp behind. */
export function field(): Box[] {
    if (field_) return field_; const l = new Wild(); tents(l, 8, (u, v) => v < -5 && v > -30 && Math.abs(u) < 60, [-52, -52, 40, 40], 12); hills(l, -34, 14); l.clearOf(0);
    for (const [u, v] of [[-10.6, 3], [11, 1], [2, -2.4]] as const) l.add(...spin(sized([[-1.4, 0, -1, 2.8, 1.8, 2, 'cedar@1'], [-.9, 1.8, -.8, 1.7, .8, 1.5, 'camel']], .8), ...at(u, v)));
    bits(l, [['thorn', -9.6, 20, .8], ['thorn', 10.4, 9, .9], ['stone', 9.8, 21, .5], ['stone', -10.4, 11, .5], ['bush', -11.4, 5.6, .7]]); l.scatter(12, 110, 58, -4, 58, (u, v) => Math.abs(u) < 10.4 && v > 1 && v < 25, 0); field_ = l.boxes; return field_;
}
export const FIELD_WAY = [[at(-60, 0), at(-4, 1), at(8, -1), at(60, 3)]];
export const FIELD_VIEW: Subject = { u: [-9.2, 9.2], y: [-11, 5.4], max: 28 };
export const GRUMBLE: P2[] = [at(-6.2, 6.6), at(.6, 5), at(6.8, 7.4)], MOSES_AT: P2 = at(-1.8, 17), AARON_AT: P2 = at(1.8, 17.6);
// ── evening: the quail ─────────────────────────────────────────────────────
export const quailBoxes = (flap = 0): Box[] => [[-.6, .16, -.44, 1.2, .7, .88, 'hide@1'], [-.4, .7, -.34, .8, .2, .68, 'cedar'], [-1, .62, -.26, .54, .5, .52, 'camel@-1'], [-1.2, .74, -.08, .24, .14, .16, 'iron'], [-.86, .88, .24, .12, .12, .06, 'charcoal'], [.56, .34, -.24, .4, .24, .48, 'hide'], [-.2, 0, -.2, .1, .2, .1, 'iron'], [-.2, 0, .14, .1, .2, .1, 'iron'], ...(flap ? [[-.3, flap === 1 ? .9 : .5, -1.3, .7, .14, 1, 'cedar@1'], [-.3, flap === 1 ? .9 : .5, .3, .7, .14, 1, 'cedar@1']] as Box[] : [[-.3, .3, -.52, .8, .42, .12, 'cedar@1'], [-.3, .3, .42, .8, .42, .12, 'cedar@1']] as Box[])];
export const QUAILS: P2[] = [at(-6.6, 17.6), at(-3, 20), at(1.4, 18), at(5, 20.2), at(7.6, 16.8)], BASKET: P2 = at(0, 13.4);
/** All the others, over the whole camp. */
export const covey = (): Box[] => { const b: Box[] = [], r = rng(8); for (let i = 0; i < 46; i++) { const u = (r() - .5) * 26, v = 1 + r() * 24; if (Math.abs(u) < 2.6 && Math.abs(v - 13) < 3 || QUAILS.some(([x, z]) => { const [a, c] = at(u, v); return Math.hypot(a - x, c - z) < 2.6; })) continue; b.push(...spin(sized(quailBoxes(i % 9 === 0 ? 1 : 0), .85), ...at(u, v))); } return b; };
export const catchBoxes = (n: number): Box[] => [[-1.3, 0, -1.1, 2.6, 1.1, 2.2, 'wicker'], [-1.1, 0, -1.3, 2.2, 1.1, 2.6, 'wicker'], [-1.35, 1.05, -1.35, 2.7, .24, 2.7, 'wicker@-1'], [-1.05, 1.24, -1.05, 2.1, .06, 2.1, 'post'], ...Array.from({ length: n }, (_, i) => spin(sized(quailBoxes(), .7), [-.5, .5, -.4, .5, 0][i]!, [-.4, -.4, .5, .5, 0][i]!, i > 3 ? 1.6 : 1.1)).flat()];
// ── morning: dew, and what lies under it ───────────────────────────────────
export const DEW: P2[] = [at(-5.4, 11), at(.4, 15), at(6, 11.4)], EATS: P2[] = [at(-5.6, 6.4), at(-.4, 5), at(5, 6.2)];
/** A wet, shining layer on the gravel, 4 thick to 0 gone; under it the flakes. */
export const dewBoxes = (n: number, seed: number): Box[] => { const b: Box[] = [], r = rng(seed + 2); for (let i = 0; i < 74; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 3.1, x = Math.cos(a) * d, z = Math.sin(a) * d, w = .5 + r() * .7, thin = r() * 4 < n; if (thin) b.push([x - w / 2, .06, z - w / 2, w, .1, w, i % 4 ? 'silver@1' : i % 3 ? 'blue@2' : 'linen@1']); } return b.length ? b : [[0, 0, 0, .01, .01, .01, 'linen']]; };
/** Thin flakes, white, fine as frost on the ground (16:14, 31). */
const flake = (x: number, z: number, r: () => number, n = 6): Box[] => Array.from({ length: n }, (_, i): Box => { const s = .16 + r() * .2; return [x + (r() - .5) * 1.7, .04, z + (r() - .5) * 1.7, s, .1, s, i % 3 ? 'linen@1' : 'wool']; });
export const frostBoxes = (seed: number): Box[] => { const r = rng(seed), b: Box[] = []; for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 2.8; b.push(...flake(Math.cos(a) * d, Math.sin(a) * d, r, 7)); } return b; };
export const patchBoxes = (spots: readonly P2[], left: readonly boolean[], thin = false): Box[] => { const b: Box[] = [[0, 0, 0, .01, .01, .01, 'linen']]; spots.forEach(([x, z], i) => { if (left[i]) b.push(...flake(x, z, rng(i * 13 + 5), thin ? 4 : 9)); }); return b; };
/** Where it lies to be gathered: a wide piece, and two smaller ones. */
const spots = (u0: number, u1: number, v0: number, v1: number, step: number): P2[] => { const p: P2[] = []; let k = 0; for (let v = v0; v <= v1 + .01; v += step) { const row: P2[] = []; for (let u = u0 + (k % 2) * step * .5; u <= u1 + .01; u += step) row.push(at(u, v)); p.push(...(k++ % 2 ? row.reverse() : row)); } return p; };
export const MUCH = spots(-7.6, .4, 9.6, 19.4, 2.4), LITTLE = spots(4, 7.4, 13.6, 19, 2.6), WIDE = spots(-6.8, 5.4, 9.4, 18.8, 2.6);
// ── the omer ───────────────────────────────────────────────────────────────
const heap = (n: number, w: number, y: number): Box[] => n <= 0 ? [] : [[-w, y, -w, w * 2, .12 + n * .1, w * 2, 'linen'], [-w * .7, y + .12 + n * .1, -w * .7, w * 1.4, .1 + n * .06, w * 1.4, 'wool'], [-w * .35, y + .22 + n * .16, -w * .3, w * .7, .1, w * .6, 'linen@1']];
/** An omer measure: a bowl of clay with a band; `n` how full, 0 to 4. */
export const omerBoxes = (n: number): Box[] => [[-.7, 0, -.7, 1.4, .3, 1.4, 'clay@-1'], [-.85, .3, -.7, 1.7, .7, 1.4, 'clay'], [-.7, .3, -.85, 1.4, .7, 1.7, 'clay'], [-.86, .56, -.71, 1.72, .14, 1.42, 'linen@-1'], [-.71, .56, -.86, 1.42, .14, 1.72, 'linen@-1'], [-.85, 1, -.85, 1.7, .14, 1.7, 'clay@1'], [-.66, 1.1, -.66, 1.32, .06, 1.32, n ? 'linen' : 'post'], ...(n ? heap(n, .6, .7 + n * .11) : [])];
export const heapBasket = (n: number): Box[] => [[-1.4, 0, -1.2, 2.8, 1.1, 2.4, 'wicker'], [-1.2, 0, -1.4, 2.4, 1.1, 2.8, 'wicker'], [-1.45, 1.05, -1.45, 2.9, .24, 2.9, 'wicker@-1'], [-1.15, 1.24, -1.15, 2.3, .06, 2.3, 'post'], ...heap(n, 1.05, 1.24)];
export const ROW: P2[] = [-6.8, -3.4, 0, 3.4, 6.8].map((u, i) => at(u, 15.6 + (i % 2) * .5)), SEATS: P2[] = [at(-7.2, 9.6), at(-3.6, 8.4), at(0, 9.4), at(3.6, 8.4), at(7, 9.6)], BIG: P2 = at(-4.2, 20.4), SMALL: P2 = at(4.2, 20.4), LAP = (i: number): P3 => { const [x, z] = SEATS[i]!; return [x + 1.5, 0, z + 1.5]; };
export const pourBoxes = (t: number): Box[] => Array.from({ length: 9 }, (_, i): Box => [(i * 5 % 3) * .24 - .3, i * .34 + (t % 2) * .16, (i * 7 % 3) * .24 - .3, .2, .22, .2, i % 2 ? 'linen@1' : 'wool']);
// ── what was kept ──────────────────────────────────────────────────────────
export const ROUNDS: P2[] = [at(7, 20), at(6.2, 14), at(2.4, 11), at(-1, 10)], HIDER: P2 = at(-6.6, 7.4), KEPT: P2 = at(-3.4, 13.6), PIT: P2 = at(6.4, 18.6);
export const keptBoxes = (bad: boolean): Box[] => [[-1, 0, -.8, 2, 1.3, 1.6, 'robeOchre@-1'], [-.8, 0, -1, 1.6, 1.3, 2, 'robeOchre@-1'], [-1, 1.25, -1, 2, .2, 2, 'robeOchre'], [-.8, 1.4, -.8, 1.6, .1, 1.6, bad ? 'goat@-1' : 'linen'], ...(bad ? [[-.5, 1.5, -.4, .9, .16, .8, 'acacia@-1'], [-.6, 1.62, .1, .5, .12, .14, 'wool'], [.1, 1.66, -.5, .14, .12, .46, 'wool'], [.2, 1.6, .3, .42, .12, .14, 'tent'], [-.3, 1.7, -.3, .4, .12, .14, 'tent']] as Box[] : [])];
export const clothBoxes = (f: number): Box[] => [[-1.25 - f * 3.4, 1.5 - f * 1.46, -1.25 + f * 1.6, 2.5, .18, 2.5, 'scarlet'], ...(f < .5 ? [[-1.3 - f * 3.4, .8 - f, 1.1 + f * 1.6, 2.6, .8, .16, 'scarlet@-1'], [1.1 - f * 3.4, .8 - f, -1.3 + f * 1.6, .16, .8, 2.6, 'scarlet@-1']] as Box[] : [])];
/** A smell, as one draws it: three crooked wisps. */
export const smellBoxes = (t: number): Box[] => [-.6, .1, .7].flatMap((x, i) => [0, 1, 2, 3].map((k): Box => [x + ((k + t + i) % 2 ? .2 : -.2), 2.3 + k * .62 + i * .2, .2 - i * .3, .14, .34, .14, 'hay@-1'])), pitBoxes = (): Box[] => [[-1.6, .02, -1.2, 3.2, .05, 2.4, 'face@-1'], [-1.2, .02, -1.6, 2.4, .05, 3.2, 'face@-1'], [-2, 0, -1.6, .6, .4, 3, 'camel@-1'], [-1.6, 0, -2, 3, .4, .6, 'camel@-1'], [1.4, 0, -1.4, .5, .3, 2.6, 'camel'], [-1.4, 0, 1.4, 2.6, .3, .5, 'camel']];
// ── the sixth day ──────────────────────────────────────────────────────────
export const EXTRA: P2[] = [-7, -3.6, -.2, 3.2, 6.6].map((u, i) => at(u, 18.4 + (i % 2) * .8)), SECOND = (i: number): P3 => { const [x, z] = SEATS[i]!; return [x + 2.9, 0, z + 2.9]; };
export const TELL: P2[] = [at(5, 19), at(4.2, 15.4), at(1.4, 13.4)], OVEN: P2 = at(-4.4, 11.6), POT: P2 = at(4.6, 13.4), DOUGH: P2[] = [at(-7.4, 18), at(-3.8, 19.2), at(-.2, 18.2)], STUCK: P3[] = [[-1.2, 1.9, 1.42], [.5, 1.2, 1.52], [1.42, 1.9, -.6]], SHELF: P2 = at(0, 13.6);
export const ovenBoxes = (tick = 0): Box[] => [[-1.6, 0, -1.3, 3.2, 3, 2.6, 'clay@-1'], [-1.3, 0, -1.6, 2.6, 3, 3.2, 'clay@-1'], [-1.5, 3, -1.2, 3, .3, 2.4, 'clay'], [-1.2, 3, -1.5, 2.4, .3, 3, 'clay'], [-1, 3.2, -1, 2, .14, 2, 'charcoal'], [-.6, 3.3, -.5, .5, .5 + tick * .2, .5, 'fire@2'], [.1, 3.3, -.2, .5, .7 - tick * .2, .5, 'fire@3'], [-.2, 3.3, .2, .4, .4 + tick * .2, .3, 'flame@3'], [-.4, .1, 1.6, .9, .8, .08, 'charcoal'], [-.2, .1, 1.66, .5, .4, .06, 'fire@2']];
export const cakeBoxes = (baked: boolean): Box[] => [[-.7, 0, -.6, 1.4, .3, 1.2, baked ? 'logEnd' : 'tent'], [-.6, 0, -.7, 1.2, .3, 1.4, baked ? 'logEnd' : 'tent'], [-.4, .28, -.4, .8, .1, .8, baked ? 'hay' : 'linen']], stuckBoxes = (side: boolean): Box[] => side ? [[0, -.4, -.55, .24, 1, 1.1, 'logEnd'], [.1, -.2, -.35, .2, .6, .7, 'hay']] : [[-.55, -.4, 0, 1.1, 1, .24, 'logEnd'], [-.35, -.2, .1, .7, .6, .2, 'hay']];
export const spoonBoxes = (): Box[] => [[-.12, 0, -.12, .24, 3.4, .24, 'gopherDark'], [-.3, -.1, -.3, .6, .3, .6, 'gopherDark']], fireBoxes = (t: number): Box[] => [[-1.2, 0, -.2, 2.4, .3, .3, 'log'], [-.2, 0, -1.2, .3, .3, 2.4, 'trunk'], [-.7, .2, .5, .4, .7 + t * .3, .4, 'fire@2'], [.5, .2, .3, .4, .9 - t * .3, .4, 'fire@3'], [.3, .2, -.9, .4, .6 + t * .2, .4, 'fire@2'], [-.1, .2, .9, .3, .5, .3, 'flame@3']];
export const storeBoxes = (): Box[] => [[-3.2, 0, -1.2, 6.4, .8, 2.4, 'gopherDark'], [-3.4, .8, -1.4, 6.8, .2, 2.8, 'deck'], ...spin(omerBoxes(4), -2, 0, 1), ...spin(omerBoxes(4), 0, .1, 1), ...spin(omerBoxes(4), 2, 0, 1)];
/** A cloth drawn over the bowls from the left, 0 none to 1 all. */
export const coverBoxes = (f: number, morning = false): Box[] => f < .05 ? [[0, 0, 0, .01, .01, .01, 'robeBlue']] : [[-3.3, 2.55, -1.3, 6.4 * f, .16, 2.6, morning ? 'robeBlue@1' : 'robeBlue'], [-3.3, 1.4, 1.2, 6.4 * f, 1.2, .14, 'robeBlue@-1'], [-3.3 + 6.4 * f, 1.2, -1.3, .16, 1.4, 2.6, 'robeBlue@-1'], [-3.3, 2.7, -.4, 6.4 * f, .04, .5, 'linen']];
// ── the seventh day, and after ─────────────────────────────────────────────
export const SEARCH: P2[] = [at(-1, 4), at(-6, 11.4), at(0, 17), at(6, 11.4), at(1, 4)], RESTS: P2[] = [at(-5.4, 11.6), at(-2.8, 13.4), at(-.4, 15.2), at(2.4, 14), at(5.2, 12.2)];
export const PLACE_VIEW: Subject = { u: [-9, 9], y: [-10, 7.4], max: 28 }, JAR_AT: P2 = at(-3, 15.6), OMER_AT: P2 = at(3.6, 17.6), CARRY_JAR: P2[] = [at(1.4, 14.2), [6, 7.4], [3.4, 3.2]], BEFORE: P2 = [-.4, 2.4];
/** The jar for the generations to come. The Russian text, with the Greek, calls it golden; the Hebrew says only a jar. It is drawn as clay. */
export const memoryBoxes = (full: boolean): Box[] => sized([[-.7, 0, -.7, 1.4, .3, 1.4, 'ashlar@-1'], [-.95, .3, -.8, 1.9, 1.3, 1.6, 'ashlar'], [-.8, .3, -.95, 1.6, 1.3, 1.9, 'ashlar'], [-.7, 1.6, -.7, 1.4, .3, 1.4, 'ashlar@1'], [-.5, 1.9, -.5, 1, .4, 1, 'ashlar'], [-.64, 2.24, -.64, 1.28, .18, 1.28, 'ashlar@1'], [-.96, 1, -.81, 1.92, .16, 1.62, 'robeRed'], [-.81, 1, -.96, 1.62, .16, 1.92, 'robeRed'], ...(full ? heap(1, .44, 2.36) : [[-.44, 2.38, -.44, .88, .06, .88, 'post'] as Box])], .95);
/** The same jar in Aaron's arms: carried at his side, so that he is seen behind it. */
export const heldJar = (): Box[] => sized(memoryBoxes(true), .62);
let place_: Box[] | undefined;
/** Later, before the Testimony (16:34): the closed curtain of the tent. What is behind it is not shown. */
export function place(): Box[] {
    if (place_) return place_; const l = new Wild(); tents(l, 21, (u, v) => v < -24 || Math.abs(u) > 22 && v < 40, [-60, -60, 58, 58]); hills(l, -48, 12);
    const K = ['blue', 'purple', 'scarlet', 'linen']; for (let i = 0; i < 16; i++) l.add([-7 + i, 0, -2, 1, 9, .3, K[i % 4]!]); for (let i = 0; i < 5; i++) l.add([-7.3 + i * 3.9, 0, -1.6, .7, 9.2, .7, 'gold@-1'], [-7.5 + i * 3.9, 0, -1.8, 1.1, .7, 1.1, 'bronze'], [-7.4 + i * 3.9, 9, -1.7, .9, .5, .9, 'gold']); l.add([-7.4, 9.2, -2, 16.8, .5, .5, 'gold@-1'], [-7.4, 9.7, -24, 16.8, .5, 22.4, 'robeRed@-1'], [-7.6, 7.4, -24, .3, 2.4, 22.4, 'goatHair'], [9.2, 0, -24, .5, 9.7, 22, 'goatHair'], [9.3, 7, -24, .5, 2.8, 22.2, 'robeRed@-1']); for (let z = -22; z < -3; z += 3) l.add([9.6, 0, z, .24, 7, .4, 'goatHair@1']);
    // the linen fence of the court, far to both sides
    for (let i = 0; i < 9; i++) { l.add([-16 - i * 4, 0, -10, 4, 4.4, .24, 'linen'], [-16 - i * 4, 0, -10.2, .4, 5, .5, 'bronze'], [18 + i * 4, 0, -10, 4, 4.4, .24, 'linen'], [18 + i * 4, 0, -10.2, .4, 5, .5, 'bronze']); } l.clearOf(0);
    l.add([-2.2, .02, -.4, 7, .05, 5, 'tent'], [-2.2, .05, 4.2, 7, .03, .4, 'robeBlue']); bits(l, [['stone', -9, 14, .4], ['stone', 9.4, 13, .4], ['stone', 7.4, 22, .4], ['stone', -6, 22, .4]]); l.scatter(4, 40, 56, 22, 58, (u, v) => Math.abs(u) < 11 && v < 26, 0); place_ = l.boxes; return place_;
}
export const PLACE_WAY = [[at(-50, 30), at(0, 16), [2, 3]], [at(0, 16), at(50, 34)]];
export const EDGE_VIEW: Subject = { u: [-9.4, 9.4], y: [-10.4, 5.6], max: 28 }, JOURNEY: P2[] = [at(-3.8, 17.6), at(-.8, 14.8), at(2.4, 13), at(6.4, 9.4)], WALKS_WITH: [string, number, number][] = [['f1', -1.6, 1.4], ['f2', -.4, 2.6], ['f3', -2.9, 2.6], ['f4', -3.4, .5]];
let edge_: Box[] | undefined;
/** The border of Canaan: gravel on this side, on the other vines, barley, olive trees and a town. */
export function edge(): Box[] {
    if (edge_) return edge_; const l = new Wild(); l.hills(-90, -16, -60, 4, (u, v) => Math.min(12, (-16 - u) * .5, (4 - v) * .5), { keys: ['camel', 'tentB@-1', 'hide@1'], cell: 3 }); l.hills(-10, 90, -60, -20, (u, v) => Math.min(9, (-20 - v) * .5) * (.5 + Math.abs(Math.sin(u * .1)) * .7), { keys: ['acacia', 'acacia@1', 'leafB'], cell: 3 });
    for (const [u, v, k] of [[3, 0, 'ripe'], [15, 5, 'ripe'], [10, -9, 'green'], [22, -4, 'green'], [16, 17, 'green'], [-4, -9, 'ripe'], [26, 9, 'ripe']] as const) { const [x, z] = at(u, v); l.crop(x - 3.6, z - 3.6, x + 3.6, z + 3.6, k, 5); }
    for (const [u, v] of [[8.6, 2.6], [-2.6, 4], [19, 12], [12, 24], [6, -14], [24, 19]] as const) l.olive(...at(u, v), .95); for (const [u, v, h] of [[11, 14, 8], [-1, -4, 9], [20, 0, 9]] as const) l.palm(...at(u, v), h, u + 30); const [x, z] = at(19, -17); for (let i = 0; i < 9; i++) l.house(x + (i % 3) * 7, z + Math.floor(i / 3) * 7, 5.6, 4 + (i * 7) % 4, 5.6, ['ashlar', 'tentB', 'camel'][i % 3]!);
    for (let i = 0; i < 70; i++) l.grass(...at(2 + (i * 7.3) % 26, 1 + (i * 3.7) % 26), 0, i % 3 ? 'leafL' : 'leafB'); bits(l, [['stone', -9, 14, .7], ['thorn', -8.6, 9.6, .8], ['stone', -9.4, 21.6, .6], ['stone', -3, 21.4, .4]]); l.scatter(9, 60, 56, 3, 58, (u, v) => u > -12 && v < 25, 0); edge_ = l.boxes; return edge_;
}
export const EDGE_WAY = [[at(-50, 44), at(-5.6, 18.4), at(6.4, 9.4), at(26, -12)]];
