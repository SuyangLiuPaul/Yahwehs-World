import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { bits } from '../../field/bits.ts';
import { BEASTS, WEAR, folkBoxes, type Folk } from '../../field/people.ts';
import { Wild, sized, spin } from '../../field/wild.ts';
import type { Ground, Subject } from '../../field/scene.ts';
export { at };
type P2 = [number, number];
/** Babylon: glazed blue brick in the palace, mud brick everywhere else, palms, and the flat river plain. */
export const COAST: [number, number, number, number] = [-140, -140, 110, 110];
const PLAIN = ['#d8c492', '#ccb782', '#bfa973', '#b29b66'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#b9a980', hillNear: '#a3946a', line: '#93825a', mat: 1, margin: 48 };
const tail: [string, number][] = [['#000000', 0], ['#000000', 0]], bank = '#8a8a56', water = ['#3f86a3', '#5aa3bb', '#9fd3dc'] as [string, string, string];
export const DAY: Ground = { tones: ['#d2bc8a', '#c9b280', '#dac697'], dry: ['#c6ae7b', '#bca471', '#d2bc8a'], path: ['#dcc9a2', '#d1bd95', '#e6d5b0'], specks: [['#a8925f', .014], ['#ecdfb8', .006], ...tail], water, bank };
export const DAWN: Ground = { tones: ['#cdaa8c', '#c49f82', '#d7b798'], dry: ['#c09c7e', '#b69274', '#cdaa8c'], path: ['#d8b99c', '#cdad90', '#e2c6aa'], specks: [['#a48068', .014], ['#ecd0b8', .006], ...tail], water, bank };
export const DUSK: Ground = { tones: ['#b58f78', '#ab866f', '#c09b84'], dry: ['#a9846d', '#9f7a64', '#b58f78'], path: ['#bd9a83', '#b28f78', '#c8a690'], specks: [['#8b6c5c', .014], ['#d3b29b', .006], ...tail], water, bank };
// ── who is who ─────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    crown: { head: [[-.42, 3.5, -.42, .84, .4, .84, 'gold'], [-.32, 3.9, -.32, .64, .55, .64, 'gold@1'], [-.18, 4.45, -.18, .36, .4, .36, 'gold']] },
    fringe: { body: [[-.64, 1.02, -.52, 1.28, .22, 1.04, 'gold'], [-.62, 2.02, -.5, 1.24, .2, .98, 'gold']] },
    cap: { head: [[-.4, 3.5, -.4, .8, .6, .8, 'cedar'], [-.42, 3.5, -.42, .84, .18, .84, 'hide']] },
    pale: { head: [[-.35, 2.95, .3, .7, .5, .06, 'goat'], [-.26, 3.26, .37, .18, .15, .04, 'charcoal'], [.08, 3.26, .37, .18, .15, .04, 'charcoal'], [-.14, 3.0, .37, .28, .06, .04, 'hide']] },
    scroll: { body: [[-1.05, 1.9, .7, 1, .34, .34, 'tent'], [-.7, 1.88, .68, .2, .38, .38, 'scarlet']] },
    tablet: { body: [[-.5, 2.0, .8, 1.1, .9, .2, 'clay'], [-.36, 2.5, 1.0, .8, .08, .03, 'hide'], [-.36, 2.25, 1.0, .6, .08, .03, 'hide']] },
} satisfies typeof WEAR);
export const DANIEL: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'linen' }, DANIEL_OLD: Folk = { ...DANIEL, beard: true, grey: true };
export const THREE: Folk[] = [{ dress: 'tunic', robe: 'robeRed', cloth: 'camel' }, { dress: 'tunic', robe: 'robeGreen', cloth: 'tentB' }, { dress: 'tunic', robe: 'robeOchre', cloth: 'cedar' }];
export const FOUR: Folk[] = [DANIEL, ...THREE];
export const NEBUCHADNEZZAR: Folk = { dress: 'gown', robe: 'scarlet', cloth: 'gold', beard: true, wear: ['crown', 'fringe'], tall: 1.1 }, DARIUS: Folk = { dress: 'gown', robe: 'purple', cloth: 'gold', beard: true, grey: true, wear: ['crown', 'fringe'], tall: 1.08 };
export const STEWARD: Folk = { dress: 'gown', robe: 'tentB', cloth: 'scarlet', beard: true, wear: ['cap'] };
export const OTHERS: Folk[] = ['robeGrey', 'goat', 'camel', 'tentB'].map((robe, i): Folk => ({ dress: 'tunic', robe, cloth: ['hide', 'robeGrey', 'goat', 'cedar'][i]!, wear: ['pale'] }));
export const LORDS: Folk[] = [{ dress: 'gown', robe: 'cedar', cloth: 'gold', beard: true, wear: ['cap'] }, { dress: 'gown', robe: 'robeGrey', cloth: 'purple', beard: true, grey: true, wear: ['cap'] }, { dress: 'gown', robe: 'acacia', cloth: 'camel', beard: true, wear: ['cap'] }];
// ── the palace hall ────────────────────────────────────────────────────────
export const HALL_VIEW: Subject = { u: [-10.8, 10.8], y: [-13, 8], max: 25 };
/** A wall of glazed brick: blue, with bands of gold and white rosettes, and stepped battlements. `along` x or z. */
function glazed(l: Wild, along: 'x' | 'z', from: number, to: number, face: number, h = 8, gapAt?: number) {
    const put = (a: number, y: number, w: number, hh: number, out: number, deep: number, k: string) => l.add(along === 'x' ? [a, y, face + out - deep, w, hh, deep, k] : [face + out - deep, y, a, deep, hh, w, k]);
    for (let a = from; a < to; a += 4) {
        const w = Math.min(4, to - a), door = gapAt !== undefined && a <= gapAt && gapAt < a + 4; put(a, 0, w, h, 0, 2, 'blue'); put(a, 0, w, .8, .1, .1, 'ashlar'); put(a, 1.1, w, .24, .08, .08, 'gold'); put(a, h - 1, w, .24, .08, .08, 'gold'); put(a, h - .7, w, .3, .08, .08, 'linen');
        if (door) { put(a + .4, 0, 3.2, 5.6, .12, .12, 'gold'); put(a + .8, 0, 2.4, 5.2, .16, .1, 'gap'); }
        else { put(a + 1.6, h * .52, .8, .8, .1, .1, 'linen'); put(a + 1.84, h * .52 + .24, .32, .32, .16, .1, 'gold'); put(a + 1.84, h * .52 - .3, .32, 1.4, .06, .06, 'linen@-1'); put(a + 1.3, h * .52 + .24, 1.4, .32, .06, .06, 'linen@-1'); }
        for (let i = 0; i < 2; i++) { put(a + i * 2, h, 1.3, .6, 0, 2, 'blue@1'); put(a + .3 + i * 2, h + .6, .7, .5, 0, 2, 'blue@1'); }
    }
}
const city = (l: Wild, seed: number, keep: (x: number, z: number) => boolean, box: [number, number, number, number], n = 60) => { const r = rng(seed), K = ['tentB', 'camel', 'ashlar', 'tentB', 'logEnd'], C = ['robeBlue', 'scarlet', undefined, 'robeOchre', 'robeGreen', undefined], [x0, z0, x1, z1] = box, step = 9; let i = 0;
    for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { if (i++ > n || !keep(x + 3, z + 3)) continue; if (r() < .1) l.palm(x + 3, z + 3, 7 + r() * 3, i); else l.house(x + r() * 1.4, z + r() * 1.4, 5.6 + r() * 1.4, 3.4 + r() * 2.6, 5.4 + r(), K[i % 5]!, C[(i * 5 + 1) % 6]); } };
/** The stepped tower of the city, far behind. */
const tower = (l: Wild, x: number, z: number) => { for (let i = 0; i < 5; i++) l.add([x + i * 2.6, i * 3.6, z + i * 2.6, 26 - i * 5.2, 3.6, 26 - i * 5.2, i % 2 ? 'ashlar' : 'camel'], [x + i * 2.6 - .1, i * 3.6 + 3, z + i * 2.6 - .1, 26.2 - i * 5.2, .4, 26.2 - i * 5.2, i === 4 ? 'gold' : 'blue']); };
let hall_: Box[] | undefined;
export function hall(): Box[] {
    if (hall_) return hall_; const l = new Wild(), S = 44;
    for (let x = -4; x < S; x += 4) for (let z = -4; z < S; z += 4) { if (x + z > 62) continue; const e = (x + z) / 4 & 1; l.add([x, 0, z, 4, .06, 4, e ? 'ashlar' : 'ashlar@1']); if (!e) l.add([x + 1.5, .06, z + 1.5, 1, .02, 1, 'tentB@-1']); }
    glazed(l, 'x', -4, S, -4, 8, 13); glazed(l, 'z', -4, S, -4, 8, 21);
    // the king's seat in the corner, on two steps, with a rug before it
    l.add([-3.6, .06, -3.6, 8.4, .5, 8.4, 'ashlar@-1'], [-3.4, .56, -3.4, 7.2, .5, 7.2, 'tentB'], [-3.2, 1.06, -3.2, 6.4, .05, 6.4, 'robeRed'], [-2.6, 1.1, -2.6, 2.6, 1.4, 2.6, 'gopherDark'], [-2.8, 1.1, -2.8, .5, 5, 3, 'gold'], [-2.8, 1.1, -2.8, 3, 5, .5, 'gold'], [-2.2, 2.5, -2.2, 2.2, .24, 2.2, 'purple']);
    for (const [x, z] of [[9, -2], [-2, 9], [19, -2], [-2, 27]] as const) l.add([x - .9, .06, z - .9, 1.8, 1.2, 1.8, 'clay'], [x - 1, 1.2, z - 1, 2, .3, 2, 'clay@1'], [x - .16, 1.4, z - .16, .32, 1.6, .32, 'trunk'], [x - 1, 2.6, z - 1, 2, 1.2, 2, 'leaf'], [x - .6, 3.8, z - .6, 1.2, .9, 1.2, 'leafL']);
    // outside: the tower, the roofs of the city; on the near side a garden and its low wall
    tower(l, -44, -52); city(l, 4, (x, z) => (x < -9 || z < -9) && !(x < -14 && z < -20), [-60, -60, 60, 60], 200);
    for (let i = 0; i < 14; i++) { const [x, z] = at((i - 6.5) * 7, 47 + (i % 3) * 5); l.palm(x, z, 5 + i % 3, i); l.bush(x + 3, z - 3, 1.1); }
    hall_ = l.boxes; return hall_;
}
export const HALL_WAY: number[][][] = [[[-60, 60], [60, -60]]];
export const SEATS: P2[] = [-7.6, -2.6, 2.4, 7.4].map(u => at(u, 13)), PLACES: P2[] = [-7.6, -2.6, 2.4, 7.4].map(u => at(u, 15.4)), STEWARD_AT: P2 = at(-9.4, 21.4), TRAY: P2 = at(-4.6, 21.6), GREENS: P2 = at(4.4, 21.6), KING_AT: P2 = [4.6, 4.6];
export const TRAY_AT = (i: number): P2 => [TRAY[0] - 2.1 + (i % 2) * 2 + (i > 1 ? 1.8 : 0) - .4, TRAY[1] - .5 + (i > 1 ? .5 : 0) - .1], GREENS_AT = (i: number): P2 => [GREENS[0] - 2.4 + i * 1.6, GREENS[1]];
export const standBoxes = (): Box[] => [[-1, 0, -1, 2, .7, 2, 'gopherDark'], [-1.2, .7, -1.2, 2.4, .18, 2.4, 'deck']], tableBoxes = (cloth: string) => (): Box[] => [[-3, 0, -1, .4, .9, 2, 'gopherDark'], [2.6, 0, -1, .4, .9, 2, 'gopherDark'], [-3.3, .9, -1.4, 6.6, .22, 2.8, 'deck'], [-1.2, .92, -1.44, 2.4, .22, 2.9, cloth]];
/** The king's food and wine; vegetables; a cup, and how full of water it is. */
export const royalBoxes = (): Box[] => [[-.9, 0, -.7, 1.4, .16, 1.4, 'gold'], [-.7, .16, -.5, .9, .4, .8, 'robeRed'], [-.5, .5, -.3, .5, .24, .4, 'hide'], [-.1, .16, .2, .5, .4, .4, 'purple'], [.6, 0, -.6, .5, .16, .5, 'gold'], [.75, .16, -.45, .2, .4, .2, 'gold'], [.55, .5, -.65, .6, .5, .6, 'gold@1'], [.65, .96, -.55, .4, .06, .4, 'purple']];
export const greensBoxes = (): Box[] => [[-.8, 0, -.8, 1.6, .5, 1.6, 'clay'], [-.9, .45, -.9, 1.8, .16, 1.8, 'clay@1'], [-.66, .55, -.6, .7, .5, .7, 'leafL'], [.02, .55, -.62, .6, .4, .6, 'leaf'], [-.5, .55, .1, .5, .36, .5, 'robeOchre'], [.1, .55, .06, .56, .5, .5, 'leafBL']];
export const cupBoxes = (f: number): Box[] => [[-.3, 0, -.3, .6, .75, .6, 'tentB'], [-.36, .7, -.36, .72, .1, .72, 'tentB@1'], ...(f > 0 ? [[-.26, .72, -.26, .52, .12, .52, 'blue@1'] as Box] : [])];
export const jugBoxes = (): Box[] => [[-.6, 0, -.6, 1.2, 1.3, 1.2, 'clay'], [-.36, 1.3, -.36, .72, .5, .72, 'clay@1'], [-.46, 1.7, -.46, .92, .2, .92, 'clay'], [.5, .6, -.12, .4, .8, .24, 'clay@-1']];
export const DAYS_AT: P2 = at(0, 22.8);
export const daysBoxes = (n: number): Box[] => { const b: Box[] = [[-2.2, 0, -.5, .4, 1.4, 1, 'gopherDark'], [1.8, 0, -.5, .4, 1.4, 1, 'gopherDark'], [-2.4, 1.2, -.4, 4.8, 2.8, .5, 'clay'], [-2.5, 3.9, -.44, 5, .24, .6, 'clay@1']]; for (let i = 0; i < 10; i++) b.push([-2 + (i % 5) * .84, i < 5 ? 2.75 : 1.5, .08, .22, .9, .08, i < n ? 'linen' : 'clay@-1']); return b; };
export const PAIR: { four: P2[]; others: P2[] } = { four: [at(-8, 13.4), at(-5.6, 12.4), at(-3.2, 13.4), at(-5.6, 15)], others: [at(3.2, 13.4), at(5.6, 12.4), at(8, 13.4), at(5.6, 15)] }, BEFORE: P2[] = [at(-7.2, 13), at(-2.5, 15), at(2.5, 15), at(7.2, 13)];
// ── the scales ─────────────────────────────────────────────────────────────
export const SCALE_AT: P2 = at(0, 13.6), DANIEL_WORKS: P2 = at(-5.6, 12.6), GOODS = [2, 4, 3], WEIGHTS: { n: number; at: P2 }[] = [3, 1, 4, 2, 5].map((n, i) => ({ n, at: at(-7.6 + i * 3.8, 20.4) }));
/** The balance: `tilt` -1 the goods hang low, 0 level, 1 the weight hangs low. */
export function scaleBoxes(goods: number, weight: number, tilt: number): Box[] {
    const b: Box[] = [[-1.4, 0, -1.4, 2.8, .4, 2.8, 'gopherDark'], [-.25, .4, -.25, .5, 5.4, .5, 'cedar'], [-.35, 5.7, -.35, .7, .5, .7, 'bronze']]; for (let i = -6; i <= 6; i++) b.push([i * .5 - .26, 5.3 - i * tilt * .13, -.16, .54, .3, .32, 'bronze']);
    for (const s of [-1, 1]) { const y = 1.7 - s * tilt * .8, x = s * 3; b.push([x - .06, y, -.06, .12, 3.6, .12, 'hide'], [x - 1.3, y - .2, -1.3, 2.6, .2, 2.6, 'bronze'], [x - 1.4, y, -1.4, 2.8, .12, .12, 'bronze@1'], [x - 1.4, y, 1.28, 2.8, .12, .12, 'bronze@1']); if (s < 0) for (let i = 0; i < goods; i++) b.push([x - 1.1 + (i % 2) * 1.15, y + Math.floor(i / 2) * .5, -.5, 1.05, .46, 1, i % 2 ? 'silver' : 'silver@1']); else if (weight) b.push(...spin(weightBoxes(weight), x, 0, y)); }
    return b;
}
export const weightBoxes = (n: number): Box[] => Array.from({ length: n }, (_, i): Box => [-.7 + i * .03, i * .5, -.7 + i * .03, 1.4 - i * .06, .46, 1.4 - i * .06, i % 2 ? 'stone' : 'iron@1']);
export const PAN: P2 = [SCALE_AT[0] + 3, SCALE_AT[1]], HERALD: P2 = at(-1.6, 12.4), HEAR: P2[] = [at(-7.4, 17), at(4.4, 14.4), at(7.4, 16.6)];
// ── the plain of Dura ──────────────────────────────────────────────────────
export const PLAIN_VIEW: Subject = { u: [-10.8, 10.8], y: [-13.4, 8], max: 25 }, LANE: P2[] = [at(6.2, 24.4), at(1.2, 20.6), at(0, 15.6)], TO_KING: P2[] = [at(0, 15.6), at(-1.4, 13.4), at(-.2, 12)], KING_SEAT: P2 = at(6.6, 7.6), SIDE = [['q1', -2.6, 2.6], ['q2', 2.6, -2.6]] as const;
const plains: Box[][] = [];
/** The image: sixty cubits high and six wide (3:1). Only its feet are seen from here. Around it the people of every nation. */
export function dura(bow: boolean): Box[] {
    if (plains[+bow]) return plains[+bow]!; const l = new Wild(), [sx, sz] = [-4.4, -4.4];
    l.add([sx - 7, 0, sz - 7, 14, 1, 14, 'ashlar@-1'], [sx - 6, 1, sz - 6, 12, 1.1, 12, 'ashlar'], [sx - 5, 2.1, sz - 5, 10, 1.4, 10, 'blue'], [sx - 5.1, 3.1, sz - 5.1, 10.2, .4, 10.2, 'gold']);
    l.add([sx - 2.6, 3.5, sz + .6, 2.2, 1, 3, 'gold@1'], [sx + .5, 3.5, sz + .6, 2.2, 1, 3, 'gold@1'], [sx - 3, 3.5, sz - 2.4, 6, 30, 4.4, 'gold']); for (let i = 0; i < 6; i++) l.add([sx - 2.9 + i, 4.4, sz + 2, .5, 28, .2, i % 2 ? 'gold@-1' : 'gold@1']); for (let y = 6; y < 32; y += 5) l.add([sx + 2.9, y, sz - 2.2, .16, .6, 4, 'gold@1']);
    l.add([sx - 3.4, 33, sz - 2.8, 6.8, 18, 5, 'gold'], [sx - 1.8, 51, sz - 2, 3.6, 6, 3.6, 'gold@1'], [sx - 1.4, 57, sz - 1.4, 2.8, 3, 2.8, 'gold']);
    // the king's awning on the right, the players on the left
    const [kx, kz] = KING_SEAT; l.add([kx - 2.4, 0, kz - 2.4, 5.4, .5, 5.4, 'ashlar'], [kx - 2.2, .5, kz - 2.2, 5, .05, 5, 'robeRed'], [kx - 2, .5, kz - 2, .5, 5, 2.6, 'gold'], [kx - 2, .5, kz - 2, 2.6, 5, .5, 'gold']);
    const [mx, mz] = at(-8, 7.6); l.add([mx - 2.8, 0, mz - 3.6, 5.6, .3, 7.6, 'robeOchre']);
    [['robeBlue', -1.6, -2.4], ['camel', .9, -1.2], ['scarlet', -1.4, .8], ['robeGreen', 1, 2]].forEach(([k, x, z], i) => { l.add(...spin(folkBoxes({ dress: 'gown', robe: k as string, cloth: 'tentB', beard: i % 2 > 0, pose: bow ? 'raise' : 'give' }, 3), mx + (x as number), mz + (z as number), .3), ...spin([[[-.1, 2.2, .9, .3, .3, 1.6, 'hay'], [-.2, 2.1, 2.4, .5, .5, .4, 'hay@1']], [[1, 1.6, -.6, .2, 2, .24, 'gopher'], [1, 3.4, -.6, .2, .24, 1.4, 'gopher'], [1, 1.6, .6, .2, 2, .24, 'gopher'], [1, 1.6, -.6, .3, .5, 1.4, 'gopherDark'], [1.05, 2, -.2, .08, 1.4, .08, 'linen'], [1.05, 2, .2, .08, 1.4, .08, 'linen']], [[.8, 2.4, -.1, 1.6, .16, .16, 'logEnd'], [.8, 2.4, .2, 1.6, .16, .16, 'logEnd']], [[.9, 1.2, -.3, .2, 3, .24, 'cedar'], [.9, 1.2, -.3, .2, .3, 1.6, 'cedar'], [.95, 1.5, .2, .06, 2, .06, 'linen'], [.95, 1.5, .6, .06, 1.4, .06, 'linen']]][i] as Box[], mx + (x as number), mz + (z as number), .3)); });
    // the crowd: standing, or fallen down
    const r = rng(21), robes = ['robeGrey', 'camel', 'cedar', 'goat', 'purple@1', 'acacia', 'tentB', 'ox', 'robeBlue@-1', 'clay'], near = (u: number, v: number, pts: P2[]) => pts.some(([x, z], i) => { if (!i) return false; const [a, b] = pts[i - 1]!; for (let t = 0; t <= 1; t += .1) { const px = a + (x - a) * t, pz = b + (z - b) * t, qx = (px - pz) * Math.SQRT1_2, qv = (px + pz) * Math.SQRT1_2; if (Math.abs(qx - u) < 5 && Math.abs(qv - v) < 4.4) return true; } return false; });
    for (let v = 12; v < 46; v += 4) for (let u = -30 + (v / 4 % 2) * 1.6; u < 31; u += 3.2) { const a = u + (r() - .5) * .8, b = v + (r() - .5), i = Math.floor(r() * 97); if (near(a, b, LANE) || near(a, b, TO_KING) || v < 14 && Math.abs(a) > 5 && Math.abs(a) < 13) continue; const [x, z] = at(a, b); l.add(...spin(folkBoxes({ dress: i % 3 ? 'tunic' : 'long', robe: robes[i % 10]!, cloth: robes[(i * 3 + 4) % 10]!, pose: bow ? 'bow' : undefined }, i % 2 ? 2 : 1), x, z)); }
    // canals, palms and far walls
    for (let i = 0; i < 16; i++) { const [x, z] = at((i - 7.5) * 8 + (i % 2) * 2, -14 - (i % 4) * 6); if (Math.abs(x - sx) > 9 || Math.abs(z - sz) > 9) l.palm(x, z, 7 + i % 4, i); }
    for (const [u, v, k] of [[-17, 3, 'green'], [18, 0, 'green'], [-28, -6, 'ripe'], [30, -8, 'ripe'], [-16, -26, 'green'], [10, -28, 'ripe']] as const) { const [x, z] = at(u, v); l.crop(x - 4, z - 4, x + 4, z + 4, k, 7); }
    bits(l, [['grass', -10, 12], ['stone', 10, 13, .6], ['grass', 9, 3], ['stone', -11, 4, .7]]); l.scatter(5, 50, 60, -50, 60, (u, v) => Math.abs(u) < 32 && v > -10 && v < 48, .05); plains[+bow] = l.boxes; return l.boxes;
}
export const DURA_WAY = [[at(0, 60), at(0, 20), at(0, 4)], [at(-60, 9), at(60, 9)]];
// ── the furnace ────────────────────────────────────────────────────────────
export const KILN_VIEW: Subject = { u: [-8.7, 8.7], y: [-9.6, 7.9], max: 30 }, INSIDE: P2[] = [[-4.9, -1.2], [-2, -1.8], [.9, -1.2]], FOURTH_FROM: P2 = [-12.6, -3.4], FOURTH: P2 = [3.6, -2];
export const OUT: P2[] = [[-2.1, -1.8], [-.2, 6], at(-.6, 11)], OUT_WITH = [['q1', -2.9, .6], ['q2', 2.9, .6]] as const, WATCH: P2 = at(6.4, 11), CALLS: P2 = [11, 3.4], LORDS_AT: P2[] = [at(-7, 18), at(-1.6, 18.4), at(3.8, 18)];
/** Where the three stand to be looked at, each with room for the official who comes to his side. */
export const LOOKED_AT: P2[] = [at(-.6, 11), at(-6, 11), at(4.8, 11)], BESIDE: P2[] = [at(2, 14), at(-3.4, 14), at(7.4, 14)], KING_LOOKS: P2 = at(7.5, 8);
let kiln_: Box[] | undefined;
export function kiln(): Box[] {
    if (kiln_) return kiln_; const l = new Wild(), K = ['clay', 'clay@-1', 'cedar', 'clay@1'];
    const brick = (x0: number, x1: number, y0: number, y1: number, z: number, d: number) => { for (let y = y0; y < y1 - .01; y += 1) for (let x = x0 - (y % 2 ? 1 : 0); x < x1; x += 2) { const a = Math.max(x0, x), b = Math.min(x1, x + 2); if (b > a) l.add([a, y, z, b - a, Math.min(1, y1 - y), d, K[Math.abs(Math.floor(x * 3 + y * 5)) % 4]!]); } };
    // the front with its wide mouth, the chamber behind it, and no roof over the near part, so that one sees in
    brick(-16, -6.4, 0, 12, 0, 2); brick(9.4, 15, 0, 12, 0, 2); brick(-6.4, 9.4, 8.4, 12, 0, 2); l.add([-6.6, 0, 1.4, .8, 8.6, .8, 'ashlar'], [9.2, 0, 1.4, .8, 8.6, .8, 'ashlar'], [-6.8, 8.2, 1.4, 17, .8, .8, 'ashlar@1']);
    l.add([-16, 0, -8, 31, 11, 2, 'pitch'], [-16, 0, -6, 2, 11, 6, 'pitch'], [13, 0, -6, 2, 12, 6, 'clay@-1'], [-14, .02, -6, 27, .12, 6, 'charcoal'], [-16, 12, -8, 31, .6, 10, 'clay@-1'], [-15, 12.6, -7, 29, .6, 8, 'clay']);
    for (const x of [-12, 0, 11]) l.add([x - 1.6, 13, -5, 3.2, 3, 3.2, 'clay'], [x - 1.8, 16, -5.2, 3.6, .5, 3.6, 'clay@-1']);
    l.clearOf(0);
    // brickyard: stacks of brick, wood, jars; the city behind
    const stack = (u: number, v: number, w: number, h: number) => { const [x, z] = at(u, v); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) l.add([x + i * 1.1, y * .6, z, 1.04, .56, 1.8, K[(i + y * 3) % 4]!]); }; stack(-13.4, 15, 4, 4); stack(9.6, 20.6, 3, 2); stack(12.6, 13, 4, 5); stack(-10.6, 22.4, 3, 2);
    bits(l, [['log', -9.6, 13, .8], ['log', -9, 14.4, .8], ['stone', 9.8, 16.4, .6], ['grass', -10.4, 17.6], ['stone', -3, 23.4, .5], ['grass', 4, 23.6]]); l.jar(...at(10.2, 10.4)); l.jar(...at(-6.8, 23.2));
    tower(l, -16, -58); city(l, 9, (x, z) => (z < -12 || x < -24 || x > 24 || x + z > 48) && !(x > -20 && x < 12 && z < -30), [-60, -60, 62, 62], 200); kiln_ = l.boxes; return kiln_;
}
/** The fire, in one of three shapes: high tongues along the back, low ones on the floor before their feet. The mouth is dark behind it. */
export function blaze(v: number): Box[] {
    const b: Box[] = [], r = rng(31 + v * 7); for (let i = 0; i < 25; i++) { const x = -13.4 + i * 1.06, h = 3 + ((i * 7 + v * 3) % 5) * .8 + r() * .8, d = (r() - .5) * .3; b.push([x, .1, -5.4, 1, h * .55, .8, 'scarlet@3'], [x + .12 + d, .1, -4.8, .72, h * .5, .4, 'fire@2'], [x + .16 + d, h * .5, -5.2, .64, h * .32, .6, 'fire@3'], [x + .26 + d, .1, -4.5, .42, h * .3, .3, 'flame@3'], [x + .3 + d, h * .8, -5.1, .36, h * .24, .36, 'flame@3']); }
    for (let i = 0; i < 18; i++) { const x = -5.8 + i * .84 + r() * .3, z = .1 + r() * .7, h = .7 + ((i * 5 + v * 2) % 4) * .28; b.push([x, .1, z, .5, h, .4, 'fire@2'], [x + .1, .1, z + .3, .3, h * .6, .2, 'flame@3'], [x + .14, h, z + .1, .22, h * .5, .2, 'flame@3']); } return b;
}
export const KILN_WAY = [[[0, 2], [0, 12], [12, 26], [50, 50]], [[-60, 12], [0, 11], [60, 9]]];
// ── Daniel's house ─────────────────────────────────────────────────────────
export const HOME_VIEW: Subject = { u: [-10.8, 10.8], y: [-8.6, 12.6], max: 25 }, FLOOR = 5, HOME_ROAD: P2[] = [at(-9.6, 12.6), at(-3, 15), [8.4, 10.6]], KNEEL: P2 = [-3.6, -2.6], CLIMB: [number, number, number][] = [[8.4, 1.6, 6.6], [8.4, 3.4, 3], [8.4, FLOOR, -.6], [4.6, FLOOR, -1.6]];
let home_: Box[] | undefined;
export function home(): Box[] {
    if (home_) return home_; const l = new Wild(), F = FLOOR, X = -7, Z = -8;
    l.add([X, 0, Z, 14, F - .3, 12, 'tentB'], [X - .2, F - .3, Z - .2, 14.4, .3, 12.4, 'tentB@1'], [X + 1, F, Z + 1, 12, .05, 10, 'camel'], [X + 3, F + .05, Z + 3, 5, .04, 6, 'robeRed'], [X + 3.3, F + .09, Z + 3.3, 4.4, .03, 5.4, 'robeOchre']);
    // two walls of the upper room; the others are cut low. The window looks west, toward Jerusalem
    l.add([X, F, Z, 14, 5.6, 1, 'tentB'], [X, F, Z, 1, 5.6, 3, 'tentB'], [X, F, 2, 1, 5.6, 2, 'tentB'], [X, F, Z + 3, 1, 1.4, 7, 'tentB'], [X, F + 4.8, Z + 3, 1, .8, 7, 'tentB'], [X - .1, F + 5.6, Z - .1, 14.2, .4, 1.2, 'tentB@1'], [X - .1, F + 5.6, Z - .1, 1.2, .4, 12.2, 'tentB@1'], [X, F, 3.4, 14, .7, .6, 'tentB@1'], [6.4, F, Z, .6, .7, 5.4, 'tentB@1'], [6.4, F, 1.4, .6, .7, 2.6, 'tentB@1'], [X + .9, F + 1.3, Z + 2.8, .3, .2, 7.4, 'beam'], [X + .9, F + 4.8, Z + 2.8, .3, .24, 7.4, 'beam']);
    l.clearOf(0);
    // what is in the room
    l.add([1, F, Z + 1.2, 4.4, .9, 2, 'gopherDark'], [1, F + .9, Z + 1.2, 4.4, .3, 2, 'robeBlue'], [1, F + 1.2, Z + 1.3, 1.2, .4, 1.7, 'linen'], [-4, F, Z + 1.2, 2.2, 1.6, 1.4, 'gopher'], [-3.8, F + 1.6, Z + 1.4, .5, .4, 1, 'tent'], [-3.1, F + 1.6, Z + 1.4, .4, .4, 1, 'tent@-1'], [-2.6, F + 1.6, Z + 1.5, .4, .7, .4, 'clay']); l.add(...spin(jugBoxes(), 5, 2.2, F));
    // the ground floor: door and windows; the stair along the side
    l.add([-1.4, 0, 3.98, 2.2, 3.4, .12, 'door'], [-1.8, 3.4, 3.98, 3, .34, .3, 'beam'], [-5.4, 2.2, 3.98, 1.2, 1.2, .1, 'gap'], [3.4, 2.2, 3.98, 1.2, 1.2, .1, 'gap']); for (let i = 0; i < 10; i++) l.add([7, 0, 7.6 - i * .95, 2.8, (i + 1) * .5, .98, i % 2 ? 'ashlar' : 'ashlar@1']); l.add([7, 0, -8, 2.8, F, 6.2, 'ashlar']);
    l.jar(-5.6, 6); l.jar(-4.2, 6.8); l.basket(3.6, 6); l.palm(-15, 3, 7, 3); l.bush(-6.6, 5, .8);
    bits(l, [['grass', 2.6, 16.4], ['stone', 6.4, 15.4, .5], ['grass', -8, 17.6], ['grass', 9.8, 12.6]]);
    // the street and the houses round about; to the west the roofs lie lower, and one sees far
    city(l, 12, (x, z) => x < -24 || z < -20 || x > 18 || z > 22 && z - x < 14 || x + z > 34 && z - x < 14 || x + z > 48, [-68, -60, 60, 62], 220); for (const [x, z] of [[-14, -6], [-18, -14], [-16, 5], [-12, -16]] as const) l.palm(x, z, 5.4, x + 20); tower(l, 20, -70);
    home_ = l.boxes; return home_;
}
export const HOME_WAY = [[[-60, 34], [-6, 14], [8.4, 11], [40, 6], [70, 6]], [[8.4, 11], [16, 40], [20, 70]]];
/** A shutter on its hinge: 0 shut across the window, 1 thrown open against the wall. `side` -1 the far one, 1 the near one. */
export function shutterBoxes(side: -1 | 1, open: number): Box[] { const a = open * Math.PI * .52, b: Box[] = []; for (let i = 0; i < 6; i++) { const d = (i + .5) * .58; b.push([Math.sin(a) * d - .16, 0, -side * Math.cos(a) * d - .3, .4, 3.4, .6, i % 2 ? 'gopher' : 'gopherDark']); } b.push([Math.sin(a) * 1.7 - .18, .5, -side * Math.cos(a) * 1.7 - .3, .5, .3, .6, 'bronze'], [Math.sin(a) * 1.7 - .18, 2.6, -side * Math.cos(a) * 1.7 - .3, .5, .3, .6, 'bronze']); return b; }
export const SHUTTER: Record<-1 | 1, [number, number, number]> = { [-1]: [-5.7, FLOOR + 1.4, -5], 1: [-5.7, FLOOR + 1.4, 2] };
// ── the den ────────────────────────────────────────────────────────────────
BEASTS.lion = () => [[-1.5, .25, -.8, 3.6, 1.35, 1.6, 'camel'], [.9, .1, -1, 1.5, 1.4, 2, 'camel@-1'], [-1, 1.6, -.6, 2.4, .2, 1.2, 'camel@1'], [-2.5, .5, -1.05, 1.5, 2, 2.1, 'cedar'], [-2.3, 2.4, -.8, 1.1, .4, 1.6, 'cedar@-1'], [-3.2, .9, -.62, 1.1, 1.2, 1.24, 'camel@1'], [-3.6, .8, -.4, .5, .6, .8, 'tentB'], [-3.66, 1.16, -.18, .1, .2, .36, 'charcoal'], [-3.64, .94, -.3, .06, .05, .6, 'hide'], [-3.24, 1.62, -.5, .06, .06, .3, 'charcoal'], [-3.24, 1.62, .2, .06, .06, .3, 'charcoal'], [-2.7, 2.1, -.7, .4, .4, .3, 'camel'], [-2.7, 2.1, .4, .4, .4, .3, 'camel'], [-3.4, 0, -.95, 1.9, .4, .6, 'camel'], [-3.4, 0, .35, 1.9, .4, .6, 'camel'], [1.4, 0, .9, 1.3, .4, .5, 'camel'], [2.3, .1, -.2, 1.5, .24, .24, 'camel@-1'], [3.7, .06, -.3, .5, .34, .44, 'cedar']];
export const DEN_VIEW: Subject = { u: [-10.8, 10.8], y: [-8, 13.6], max: 25 }, TOP = 8, MOUTH: P2 = [0, -1.6], IN_DEN: P2 = [0, -1.4], LIONS: { at: P2; q: number }[] = [{ at: [-6.4, -1.4], q: 3 }, { at: [-3.6, -3], q: 3 }, { at: [-1.4, -5], q: 3 }, { at: [4.9, -.5], q: 3 }], KING_COMES: P2[] = [[15, 1], [10, .6], [5, -1.8]], KING_THERE: P2 = [5, -1.8], HAUL: P2 = [-3.4, 1.7], ASIDE: P2 = [-5.6, -2.6], UP: P2 = [1.6, 1.4];
let den_: Box[] | undefined;
export function den(): Box[] {
    if (den_) return den_; const l = new Wild(), K = ['stoneL', 'ashlar@-1', 'stone', 'camel', 'ashlar'], r = rng(17), H = TOP, k = () => K[Math.floor(r() * 5)]!;
    const rock = (x0: number, x1: number, y0: number, y1: number, z: number, d: number) => { for (let y = y0; y < y1; y += 1.6) for (let x = x0; x < x1; x += 2.4) l.add([x, y, z, Math.min(2.4, x1 - x), Math.min(1.6, y1 - y), d + (y1 < H + 1 && y < y1 - 1.7 ? r() * .5 : 0), k()]); };
    rock(-34, -9, 0, H, -8, 11); rock(9, 40, 0, H, -8, 11); rock(-9, 9, 0, H, -9, 1.6);   // left, right, behind
    // the roof with its mouth; it is thin, and its near edge is worn back, so that one sees in under it
    l.add([-9, H - .9, -8, 6.6, .9, 10.6, 'stoneL'], [2.4, H - .9, -8, 6.6, .9, 10.6, 'stoneL@-1'], [-2.4, H - .9, -8, 4.8, .9, 4, 'stoneL'], [-2.4, H - .9, .8, 4.8, .9, 1.8, 'stoneL'], [-34, H, -30, 74, .1, 22, 'camel']); for (let i = 0; i < 90; i++) { const x = -32 + r() * 66, z = -13.6 + r() * 5.4; if (i % 3) l.grass(x, z, H + .1, i % 2 ? 'leafL' : 'acacia@1'); else l.add([x, H + .1, z, 2 + r() * 2, .05, 1.4 + r(), i % 2 ? 'acacia@1' : 'camel@-1']); }
    for (const [x, z, w, d] of [[-2.9, -4.5, 5.8, .5], [-2.9, .8, 5.8, .5], [-2.9, -4, .5, 4.8], [2.4, -4, .5, 4.8]] as const) l.add([x, H, z, w, .3, d, 'ashlar@1']);
    l.clearOf(0);
    // the floor of the den: sand, straw, a patch of light under the mouth
    l.add([-9, .02, -7.4, 18, .05, 10.4, 'tentB@-1'], [-2, .07, -3, 4.4, .03, 4, 'tentB@1']); for (const [x, z] of [[-6, -1], [4.6, 1.6], [1, -5], [-3, 1.8]] as const) l.add([x, .07, z, 2.4, .08, 1.2, 'hay'], [x + .5, .1, z + .5, 1.8, .08, 1, 'hay@-1']);
    // steps cut at the right by which one comes up, bushes and rocks before the den
    for (let i = 0; i < 9; i++) l.add([19 + i * 1.2, 0, 3, 1.24, H - i * .9, 3, i % 2 ? 'ashlar' : 'ashlar@-1']);
    for (const [u, v, s] of [[-9.4, 9.4, 1.1], [9, 12.6, 1], [-4, 17, .9], [10.4, 18, 1.1], [-11, 16.6, 1.2]] as const) l.bush(...at(u, v), s); bits(l, [['stone', -6.4, 11.4, .8], ['grass', 2, 13], ['stone', 6, 15.4, .7], ['grass', -8.6, 13.4], ['grass', 7.6, 9.6], ['stone', 0, 18.4, .6]]);
    // behind, above the rock: the palace, its walls of blue, and palms
    for (let x = -34; x < 20; x += 6) { l.add([x, H, -17, 6, 7, 3, 'blue'], [x, H + 6, -13.96, 6, .3, .1, 'gold'], [x, H + 1, -13.96, 6, .3, .1, 'gold'], [x + 2.6, H + 3, -13.96, .8, .8, .12, 'linen']); for (let i = 0; i < 3; i++) l.add([x + i * 2, H + 7, -17, 1.2, .8, 3, 'blue@1']); } for (const [x, z] of [[-13, -11], [-22, -11], [9.4, -10.6], [17, -11], [27, -11]] as const) { const n = l.boxes.length; l.palm(x, z, 6, x + 30); for (const b of l.boxes.slice(n)) b[1] += H; }
    city(l, 6, (x, z) => x + z > 40 || x < -40, [-60, 6, 62, 62], 160); l.scatter(8, 40, 44, 8, 40, (u, v) => Math.abs(u) < 12 && v < 20, .1); den_ = l.boxes; return den_;
}
export const DEN_WAY = [[[-60, 14], [-10, 9], [20, 9], [60, 8]], [[4, 9], [16, 26], [40, 60]]];
export const slabBoxes = (): Box[] => [[-2.5, 0, -1.6, 5, .8, 3.2, 'stone'], [-1.6, 0, -2.5, 3.2, .8, 5, 'stone'], [-2.1, 0, -2.1, 4.2, .8, 4.2, 'stone'], [-1.6, .8, -1.6, 3.2, .1, 3.2, 'stoneL'], [2.1, .3, -.4, .5, .3, .8, 'robeRed'], [-.4, .3, 2.1, .8, .3, .5, 'robeRed']];
/** A rope from the hands of the men, over the edge of the mouth, down to him who is drawn up. */
export const ropeBoxes = (y: number): Box[] => [...Array.from({ length: 10 }, (_, i): Box => [HAUL[0] + .6 + i * (MOUTH[0] - HAUL[0] - .6) / 10 - .05, TOP + 2.1, HAUL[1] - .4 + i * (MOUTH[1] - HAUL[1] + .4) / 10 - .3, .42, .2, .42, 'hay@-1']), [MOUTH[0] - .1, y, MOUTH[1] - .1, .2, Math.max(.3, TOP + 2 - y), .2, 'hay@-1']];
export const HAULERS: Folk[] = [{ dress: 'tunic', robe: 'cedar', cloth: 'camel', beard: true }, { dress: 'tunic', robe: 'goat', cloth: 'robeGreen', beard: true }];
export const LETTERS: P2[] = [at(-3, 14.4), at(0, 15), at(3, 14.4)], RIDERS: { who: Folk; at: P2 }[] = [{ who: { dress: 'tunic', robe: 'robeGreen', cloth: 'robeOchre', beard: true }, at: at(-7.6, 20) }, { who: { dress: 'tunic', robe: 'camel', cloth: 'robeRed', beard: true }, at: at(0, 21.6) }, { who: { dress: 'tunic', robe: 'scarlet', cloth: 'tentB', beard: true }, at: at(7.6, 20) }];
export const letterBoxes = (): Box[] => sized([[-.8, 0, -.7, 1.6, 1.2, 1.4, 'gopherDark'], [-.9, 1.2, -.8, 1.8, .14, 1.6, 'gopher'], [-.9, 1.34, -.24, 1.8, .5, .5, 'tent'], [-.2, 1.32, -.28, .4, .56, .58, 'scarlet']], 1);
/** The one of whom only the king's words speak (3:25): drawn as the king first says it, a man walking there. */
export const FOURTH_MAN: Folk = { dress: 'tunic', robe: 'robeGrey', cloth: 'camel@-1' };
export const lampBoxes = (): Box[] => [[-.7, 0, -.7, 1.4, .24, 1.4, 'bronze'], [-.16, .2, -.16, .32, 2, .32, 'bronze'], [-.6, 2.1, -.6, 1.2, .36, 1.2, 'bronze@1']];
