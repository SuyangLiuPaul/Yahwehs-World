import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { animalBoxes } from '../../engine/figures.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { bits } from '../../field/bits.ts';
import { BEASTS, WEAR, type Folk } from '../../field/people.ts';
import { Wild } from '../../field/wild.ts';
import type { Ground, Subject } from '../../field/scene.ts';
export { at };
type P2 = [number, number];
/** Susa: marble pillars and hangings of white, green and blue in the king's garden court (1:5-6), glazed brick at the gate, mud brick in the town. */
export const COAST: [number, number, number, number] = [-140, -140, 110, 110];
const PLAIN = ['#cdbb87', '#c0ae7a', '#b3a16d', '#a6945f'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#a99e86', hillNear: '#95896a', line: '#877858', mat: 1, margin: 48 };
const tail: [string, number][] = [['#000000', 0], ['#000000', 0]], bank = '#7f8a52', water = ['#3f86a3', '#5aa3bb', '#9fd3dc'] as [string, string, string];
export const DAY: Ground = { tones: ['#cfbd8c', '#c5b382', '#d8c798'], dry: ['#c2ad7c', '#b8a372', '#cfbd8c'], path: ['#e0cfab', '#d5c49f', '#e9dabb'], specks: [['#a28e60', .014], ['#ebdfba', .006], ...tail], water, bank };
export const DUSK: Ground = { tones: ['#b58f78', '#ab866f', '#c09b84'], dry: ['#a9846d', '#9f7a64', '#b58f78'], path: ['#bd9a83', '#b28f78', '#c8a690'], specks: [['#8b6c5c', .014], ['#d3b29b', .006], ...tail], water, bank };
export const SPRING: Ground = { tones: ['#b3b878', '#a9ae6e', '#bfc386'], dry: ['#bfb27a', '#b5a870', '#c9bd88'], path: ['#d9c79c', '#cebc91', '#e3d3ae'], specks: [['#879654', .02], ['#e0dda4', .008], ...tail], water, bank };
// ── who is who ─────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    crown: { head: [[-.42, 3.5, -.42, .84, .4, .84, 'gold'], [-.42, 3.9, -.42, .2, .26, .84, 'gold@1'], [.22, 3.9, -.42, .2, .26, .84, 'gold@1'], [-.1, 3.9, -.42, .2, .26, .84, 'gold@1'], [-.3, 3.88, -.3, .6, .2, .6, 'purple']] },
    ladycrown: { head: [[-.46, 3.86, -.44, .92, .3, .56, 'gold'], [-.14, 4.12, -.1, .28, .32, .24, 'gold@1'], [-.42, 4.12, -.1, .2, .18, .2, 'gold@1'], [.22, 4.12, -.1, .2, .18, .2, 'gold@1']], body: [[-.64, 2.6, .44, 1.28, .14, .06, 'gold'], [-.7, .22, .57, 1.4, .24, .05, 'gold'], [.69, .22, -.56, .05, .24, 1.14, 'gold']] },
    hem: { body: [[-.7, .24, -.58, 1.4, .2, 1.16, 'gold'], [-.64, 2.04, -.5, 1.28, .18, .98, 'gold']] },
    hat: { head: [[-.42, 3.5, -.42, .84, .86, .84, 'robeOchre'], [-.44, 3.5, -.44, .88, .2, .88, 'gold']] },
    veiled: { head: [[-.46, 2.7, -.46, .92, 1.44, .92, 'goatHair@1']] },
    mantle: { body: [[-.66, .9, -.54, .32, 1.9, 1.08, 'purple'], [.36, .9, -.54, .32, 1.9, 1.08, 'purple'], [-.66, .9, -.58, 1.34, 1.9, .3, 'purple@-1']] },
    ash: { head: [[-.38, 3.98, -.36, .76, .06, .7, 'robeGrey']] },
    scepter: { body: [[-.92, 2.16, .5, .2, .2, 2.7, 'gold'], [-1.02, 2.06, 3.1, .4, .4, .4, 'gold@1'], [-.95, 2.13, 1.3, .26, .26, .2, 'purple']] },
    book: { body: [[-1.05, 1.9, .72, 2, .4, .4, 'tent'], [-1.2, 1.84, .68, .16, .52, .48, 'gopherDark'], [.94, 1.84, .68, .16, .52, .48, 'gopherDark'], [-.2, 1.88, .7, .22, .44, .44, 'scarlet']] },
    sheet: { body: [[-.7, 1.9, .86, 1.4, 1.2, .1, 'tent'], [-.55, 2.75, .97, 1.1, .08, .03, 'post'], [-.55, 2.5, .97, .9, .08, .03, 'post'], [-.55, 2.25, .97, 1.05, .08, .03, 'post']] },
} satisfies typeof WEAR);
export const ESTHER: Folk = { dress: 'long', robe: 'purple', cloth: 'linen', wear: ['ladycrown'] }, PLAINLY: Folk = { dress: 'long', robe: 'purple', cloth: 'linen' };
export const MAIDS: Folk[] = [{ dress: 'long', robe: 'robeOchre', cloth: 'tent' }, { dress: 'long', robe: 'leafB', cloth: 'tent' }];
export const MORDECAI: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'tentB', beard: true }, SACK: Folk = { dress: 'tunic', robe: 'goat', cloth: 'goat@-1', beard: true, wear: ['ash'] }, HONORED: Folk = { ...MORDECAI, dress: 'gown', robe: 'blue', cloth: 'linen', wear: ['mantle', 'crown'] };
export const KING: Folk = { dress: 'gown', robe: 'scarlet', cloth: 'gold', beard: true, wear: ['crown', 'hem'], tall: 1.08 }, HAMAN: Folk = { dress: 'gown', robe: 'goatHair', cloth: 'robeOchre', beard: true, wear: ['hat'] };
export const HATHACH: Folk = { dress: 'gown', robe: 'robeGreen', cloth: 'linen' }, SERVANT: Folk = { dress: 'gown', robe: 'tentB', cloth: 'robeRed' }, READER: Folk = { dress: 'gown', robe: 'robeGrey', cloth: 'cedar', beard: true, grey: true };
// ── the garden court of the palace ─────────────────────────────────────────
export const COURT_VIEW: Subject = { u: [-10.4, 10.4], y: [-12.6, 8.4], max: 25 }, SEAT: P2 = [1.7, 1.7], SEAT_Y = 2.35;
const courts: Box[][] = [];
/** The king's hall with his seat, or the queen's house with her couch. */
export function court(king = true): Box[] {
    if (courts[+king]) return courts[+king]!; const l = new Wild(), S = 40, B = -5;
    // the floor: squares of red, white, yellow and black stone
    for (let x = B; x < S; x += 4) for (let z = B; z < S; z += 4) { if (x + z > 58) continue; const e = ((x - B) + (z - B)) / 4 & 1; l.add([x, 0, z, 4, .06, 4, e ? 'linen@-1' : 'ashlar']); if (e) l.add([x + 1.2, .06, z + 1.2, 1.6, .02, 1.6, 'cedar@1'], [x + 1.7, .08, z + 1.7, .6, .02, .6, 'linen']); else l.add([x + .2, .06, z + .2, 3.6, .02, .24, 'robeOchre@1'], [x + .2, .06, z + 3.56, 3.6, .02, .24, 'robeOchre@1'], [x + .2, .06, z + .2, .24, .02, 3.6, 'robeOchre@1'], [x + 3.56, .06, z + .2, .24, .02, 3.6, 'robeOchre@1'], [x + 1.75, .06, z + 1.75, .5, .02, .5, 'charcoal@2']); }
    // two rows of pillars with the hangings between them
    const pillar = (x: number, z: number) => l.add([x - 1, 0, z - 1, 2, .7, 2, 'ashlar@-1'], [x - .8, .7, z - .8, 1.6, .5, 1.6, 'ashlar@1'], [x - .55, 1.2, z - .55, 1.1, 9.4, 1.1, 'linen'], [x - .57, 1.2, z - .2, 1.14, 9.4, .4, 'linen@-1'], [x - .2, 1.2, z - .57, .4, 9.4, 1.14, 'linen@-1'], [x - .75, 10.6, z - .75, 1.5, .6, 1.5, 'gold'], [x - 1.5, 11.2, z - .7, 3, .9, 1.4, 'ashlar@1'], [x - .7, 11.2, z - 1.5, 1.4, .9, 3, 'ashlar@1']);
    const cloths = ['linen', 'leafB', 'blue'], hang = (alongX: boolean, a: number, k: string) => { const put = (d: number, y: number, w: number, h: number, key: string, out = 0) => l.add(alongX ? [a + d, y, B - .12 + out, w, h, .24, key] : [B - .12 + out, y, a + d, .24, h, w, key]); for (let i = 0; i < 8; i++) { const w = .86, drop = [4.8, 3.9, 3.2, 2.8, 2.8, 3.2, 3.9, 4.8][i]!; put(.55 + i * w, 9.6 - drop, w, drop, i % 2 ? k : `${k}@1`); } put(.5, 9.6, 7, .22, 'purple', .06); for (let i = 0; i < 4; i++) put(1 + i * 1.9, 9.5, .34, .44, 'silver', .12); };
    for (let i = 1; i < 6; i++) { pillar(B + i * 8, B); pillar(B, B + i * 8); } pillar(B, B);
    for (let i = 0; i < 5; i++) { if (i) { hang(true, B + i * 8, cloths[i % 3]!); hang(false, B + i * 8, cloths[(i + 1) % 3]!); } }
    // behind the king: a wall of glazed brick with its band of gold, and his seat on two steps under a cloth
    l.add([B, 0, B - .4, 8, 9.6, .8, 'blue'], [B - .4, 0, B, .8, 9.6, 8, 'blue'], [B, 1.2, B + .4, 8, .3, .06, 'gold'], [B, 7.6, B + .4, 8, .3, .06, 'gold'], [B + .4, 1.2, B, .06, .3, 8, 'gold'], [B + .4, 7.6, B, .06, .3, 8, 'gold']);
    for (const d of [2, 5.4]) l.add([B + d, 5, B + .4, 1, 1, .08, 'linen'], [B + d + .3, 5.3, B + .44, .4, .4, .08, 'gold'], [B + .4, 5, B + d, .08, 1, 1, 'linen'], [B + .44, 5.3, B + d + .3, .08, .4, .4, 'gold']);
    l.add([-4.4, .06, -4.4, 10.4, .45, 10.4, 'ashlar@-1'], [-4.2, .5, -4.2, 8.6, .45, 8.6, 'ashlar@1'], [-3.6, .95, -3.6, 7.2, .05, 7.2, 'robeRed']);
    if (king) l.add([.2, .98, .2, 2.6, 1.3, 2.6, 'gopherDark'], [.3, 2.2, .3, 2.4, .14, 2.4, 'purple'], [-.2, .98, -.2, .5, 5.2, 3.1, 'gold'], [-.2, .98, -.2, 3.1, 5.2, .5, 'gold'], [2.7, .98, .2, .3, 2, .3, 'gold@1'], [.2, .98, 2.7, .3, 2, .3, 'gold@1']);
    else l.add([-2.6, .98, -2.6, 2.4, .9, 5.6, 'gold@-1'], [-2.5, 1.88, -2.5, 2.2, .4, 5.4, 'linen'], [-2.5, 2.2, -2.4, 2.1, .6, 1.3, 'purple'], [-2.9, .98, -2.7, .4, 2.4, 5.8, 'gold'], [.6, .98, -2.8, 2, 1.3, 1.5, 'gopher'], [1, 2.28, -2.4, .5, .8, .5, 'blue'], [1.8, 2.28, -2.4, .5, .3, .5, 'gold']);
    // the garden behind the hangings, and shrubs in jars before them
    for (let i = 0; i < 13; i++) { const a = -2 + i * 7; if (i > 0) { l.palm(a, -13 - (i % 3) * 5, 9 + i % 3, i); l.palm(-13 - ((i + 1) % 3) * 5, a, 9 + (i + 1) % 3, i + 5); } l.bush(a + 3, -9.4, 1.6); l.bush(-9.4, a + 3, 1.6); } l.palm(-14, -14, 11, 3);
    for (let i = 0; i < 10; i++) { l.elah(4 + i * 9, -24 - (i % 2) * 7, 1.3); l.elah(-24 - (i % 2) * 7, 4 + i * 9, 1.3); }
    for (const [x, z] of [[7.4, -2.6], [-2.6, 7.4], [22, -2.4], [-2.4, 22]] as const) l.add([x - .9, .06, z - .9, 1.8, 1.2, 1.8, 'blue'], [x - 1, 1.2, z - 1, 2, .3, 2, 'gold'], [x - 1.1, 1.5, z - 1.1, 2.2, 1.3, 2.2, 'leaf'], [x - .7, 2.8, z - .7, 1.4, .9, 1.4, 'leafL'], [x - .4, 2.2, z + 1.05, .4, .4, .12, 'scarlet'], [x + 1.05, 2, z - .2, .12, .4, .4, 'scarlet']);
    for (let i = 0; i < 16; i++) { const [x, z] = at((i - 7.5) * 7, 44 + (i % 3) * 5); l.palm(x, z, 5 + i % 3, i); l.bush(x + 3, z - 3, 1.1); }
    courts[+king] = l.boxes; return l.boxes;
}
export const COURT_WAY: number[][][] = [[[-60, 60], [60, -60]]];
export const ESTHER_AT: P2 = at(0, 14), MAIDS_AT: P2[] = [at(-4.4, 14.8), at(4.4, 14.8)], TELLS: P2 = at(-8, 13.4), ENTER: P2[] = [at(-9.2, 13), at(-5.6, 19), at(-1, 19)], REACH: P2[] = [at(-1, 19), [.75, 7.4]], HAMAN_BY: P2 = at(6.6, 11.6);
export const TABLE: P2 = at(0, 13.4), SIDE: P2 = at(0, 21.4), SET = (i: number): P2 => [TABLE[0] - 3.6 + i * 2.4, TABLE[1]], WAIT = (i: number): P2 => [SIDE[0] - 3.3 + i * 2.2, SIDE[1]], GUESTS: { king: P2; haman: P2; esther: P2 } = { king: [TABLE[0] + .6, TABLE[1] - 2.6], haman: [TABLE[0] + 4.6, TABLE[1] - 2.6], esther: [TABLE[0] - 3.6, TABLE[1] - 2.6] };
export const longTable = (w: number, cloth: string) => (): Box[] => [[-w / 2, 0, -1, .4, .9, 2, 'gopherDark'], [w / 2 - .4, 0, -1, .4, .9, 2, 'gopherDark'], [-w / 2 - .3, .9, -1.3, w + .6, .2, 2.6, 'deck'], [-w / 2 - .32, .92, -.6, w + .64, .2, 1.2, cloth]];
const plate = (k: string): Box[] => [[-.8, 0, -.7, 1.6, .16, 1.4, k], [-.9, .14, -.8, 1.8, .1, 1.6, `${k}@1`]];
/** Four dishes: roast meat, figs and grapes, loaves, and a jug with cups. */
export const DISHES: (() => Box[])[] = [
    () => [...plate('gold'), [-.55, .24, -.45, 1.1, .5, .9, 'hide'], [.4, .4, -.12, .6, .2, .24, 'linen']], () => [...plate('silver'), [-.6, .24, -.5, .6, .44, .6, 'purple'], [0, .24, -.3, .55, .4, .55, 'robeRed'], [-.4, .24, .1, .6, .36, .44, 'leafBL'], [-.2, .6, -.3, .4, .3, .4, 'purple@1']],
    () => [...plate('gold'), [-.65, .24, -.5, .8, .34, .8, 'logEnd'], [.05, .24, -.2, .65, .34, .7, 'hay'], [-.4, .56, -.3, .8, .3, .6, 'logEnd@1']], () => [...plate('silver'), [-.6, .24, -.4, .7, .8, .7, 'gold'], [-.45, 1, -.25, .4, .3, .4, 'gold@1'], [.25, .24, -.4, .36, .44, .36, 'gold'], [.25, .24, .2, .36, .44, .36, 'gold']],
];
// ── the king's room at night: the same court, with his bed ─────────────────
export const NIGHT_VIEW: Subject = { u: [-10.4, 10.4], y: [-13, 7.6], max: 25 }, BED: P2 = at(-5.4, 10.6), LAMPS: P2[] = [at(-9, 16.4), at(.4, 9), at(8.4, 12.6)], TAPER: P2 = at(0, 21), BRINGS: P2[] = [at(9.6, 17.4), at(5, 21), at(-.6, 20)], SCROLL: P2 = at(3.2, 13.6), STANDS_BY: P2 = at(-6.4, 18.6);
export const bedBoxes = (): Box[] => { const b: Box[] = [[-3.4, .5, -1.5, 6.8, .5, 3, 'gold'], [-3.2, 1, -1.4, 6.4, .5, 2.8, 'linen'], [-1, 1.3, -1.5, 4.2, .35, 3, 'purple'], [-.9, 1.62, -1.5, .5, .06, 3, 'gold'], [-3.1, 1.5, -1, 1.3, .5, 2, 'linen@1'], [-3.6, .5, -1.6, .3, 2.6, 3.2, 'gold@1']]; for (const [x, z] of [[-3.4, -1.5], [3.1, -1.5], [-3.4, 1.2], [3.1, 1.2]] as const) b.push([x, 0, z, .3, .6, .3, 'gold@-1']); return b; };
export const lampBoxes = (lit: boolean): Box[] => [[-.8, 0, -.8, 1.6, .24, 1.6, 'bronze'], [-.18, .2, -.18, .36, 3, .36, 'bronze'], [-.34, 1.6, -.34, .68, .24, .68, 'bronze@1'], [-.7, 3.1, -.7, 1.4, .4, 1.4, 'bronze@1'], ...(lit ? [[-.22, 3.5, -.22, .44, .6, .44, 'fire@2'], [-.12, 3.7, -.12, .24, .7, .24, 'flame@3']] as Box[] : [])];
export const taperBoxes = (): Box[] => [[-.6, 0, -.6, 1.2, .2, 1.2, 'bronze@1'], [-.4, .2, -.4, .8, .3, .8, 'clay'], [.3, .3, -.14, .7, .16, .28, 'clay'], [-.24, .5, -.24, .48, .6, .48, 'fire@2'], [-.14, .8, -.14, .28, .7, .28, 'flame@3']];
/** The book of records on its stand, opened as far as `open` (0 to 1): the rod at the right runs, and what is written comes to light. */
export const SCROLL_W = 12.6, rodAt = (open: number) => -SCROLL_W / 2 + 1 + open * (SCROLL_W - 1);
export function scrollBoxes(open: number): Box[] {
    const L = -SCROLL_W / 2, X = rodAt(open), b: Box[] = [[L - .8, 0, -.5, .5, 1.2, 1.4, 'gopherDark'], [-L + .4, 0, -.5, .5, 1.2, 1.4, 'gopherDark'], [L - .9, 1, -.4, SCROLL_W + 1.9, .3, 1.2, 'gopher'], [L, 1.3, 0, X - L, 4.6, .12, 'tent'], [L, 5.5, .12, X - L, .12, .04, 'scarlet'], [L, 1.6, .12, X - L, .12, .04, 'scarlet']];
    const pic = (x: number, y: number, w: number, h: number, k: string) => { if (x + w < X - .3) b.push([x, y, .12, w, h, .07, k]); }, man = (x: number, robe: string, o: { hat?: string; spear?: boolean; up?: boolean } = {}) => { pic(x, 1.9, .8, 1.3, robe); pic(x + .16, 3.2, .48, .52, 'skin'); pic(x + .12, 3.6, .56, .28, o.hat ?? 'post'); if (o.spear) pic(x + .94, 1.8, .1, 2.9, 'trunk'), pic(x + .88, 4.6, .22, .4, 'iron'); if (o.up) pic(x - .3, 2.8, .3, .9, robe); };
    // gifts are brought: two men with jars, and a beast behind them
    man(L + 1, 'robeGreen', { up: true }); man(L + 2.1, 'cedar'); pic(L + 3, 2.4, .5, .5, 'gold'); pic(L + .55, 3.7, .5, .5, 'gold');
    // a palace is built: pillars, a roof, a man on the stair
    for (const d of [4.2, 5.1, 6]) pic(L + d, 1.9, .3, 2.2, 'ashlar@-1'); pic(L + 4, 4.1, 2.6, .36, 'clay'); pic(L + 4.4, 4.46, 1.8, .3, 'clay@1'); man(L + 6.7, 'hide', { up: true });
    // the two doorkeepers at the king's door, and the man in blue who told of them
    pic(L + 9.3, 1.9, .9, 2.6, 'post'); pic(L + 9.1, 4.5, 1.3, .3, 'blue'); man(L + 8, 'goatHair', { spear: true, hat: 'robeOchre' }); man(L + 10.3, 'goatHair', { hat: 'robeOchre' }); man(L + 11.3, 'robeBlue', { up: true, hat: 'tentB' });
    for (const [x, y, z, w, h, d] of [[L - .3, 1, -.3, .7, 5.3, .7], [X - .35, 1, -.3, .7, 5.3, .7]] as const) b.push([x, y, z, w, h, d, 'tent@-1'], [x + .1, y + h, z + .1, w - .2, .5, d - .2, 'gopherDark'], [x + .1, y - .1, z + .1, w - .2, .2, d - .2, 'gopherDark']); return b;
}
export const ON_SCROLL = { guards: 9.5, man: 11.7 };
// ── the king's gate and the square before it ───────────────────────────────
export const GATE_VIEW: Subject = { u: [-10.8, 10.8], y: [-13.2, 8.6], max: 25 }, GATE: P2 = [-2, 1.4], MEETS: P2[] = [[-2, 1.6], [-2, 7], [3.4, 11.2]], SITS: P2 = at(-3.6, 13.6);
const town = (l: Wild, seed: number, keep: (x: number, z: number) => boolean, box: [number, number, number, number], step = 9) => { const r = rng(seed), K = ['tentB', 'camel', 'ashlar', 'tentB', 'logEnd'], C = ['robeBlue', undefined, 'scarlet', undefined, 'robeGreen', 'robeOchre'], [x0, z0, x1, z1] = box; let i = 0;
    for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { if (!keep(x + 3, z + 3)) continue; i++; if (r() < .13) l.palm(x + 3, z + 3, 7 + r() * 3, i); else l.house(x + r() * 1.4, z + r() * 1.4, 5.4 + r() * 1.4, 3.2 + r() * 2.4, 5.2 + r(), K[i % 5]!, C[(i * 5 + 1) % 6]); } };
let gate_: Box[] | undefined;
export function gate(): Box[] {
    if (gate_) return gate_; const l = new Wild();
    for (let x = -14; x < 34; x += 4) for (let z = 0; z < 34; z += 4) { const e = (x + z + 14) / 4 & 1, u = (x - z) * .707, v = (x + z) * .707; if (Math.abs(u + 1.4) < 15 && v < 34 && v > -4) l.add([x, 0, z, 3.94, .05, 3.94, e ? 'ashlar@1' : 'tentB@1']); }
    // the gatehouse: two towers of glazed brick, the door between them, stepped battlements
    const wall = (x: number, w: number, h: number, z: number, d: number) => { l.add([x, 0, z - d, w, h, d, 'blue'], [x - .06, 0, z - d, w + .12, .8, d + .06, 'ashlar'], [x - .06, 1.5, z - d, w + .12, .26, d + .06, 'gold'], [x - .06, h - 1.1, z - d, w + .12, .26, d + .06, 'gold'], [x - .06, h - .7, z - d, w + .12, .34, d + .06, 'linen']); for (let i = 0; i * 1.6 < w - .8; i++) l.add([x + i * 1.6, h, z - 1, 1.05, .6, 1, 'blue@1'], [x + .26 + i * 1.6, h + .6, z - 1, .53, .5, 1, 'blue@1']); };
    const beast = (x: number, y: number, z: number) => l.add([x, y, z, 2, .8, .1, 'gold'], [x - .6, y + .4, z, .9, .9, .12, 'gold@1'], [x - .9, y + .5, z, .4, .4, .12, 'robeOchre'], [x + .1, y - .8, z, .3, .8, .1, 'gold'], [x + 1.6, y - .8, z, .3, .8, .1, 'gold'], [x + 2, y + .6, z, .2, 1, .1, 'robeOchre'], [x + .5, y + .8, z, .9, .7, .1, 'linen']);
    wall(-9.4, 4.6, 10.5, 0, 6); wall(.8, 4.6, 10.5, 0, 6); wall(-4.8, 5.6, 9, -.8, 4); l.add([-4, 0, -.82, 4, 6.4, .2, 'gold'], [-3.5, 0, -.72, 3, 5.9, .2, 'gap'], [-4.6, 6.6, -.78, 5.2, .5, .3, 'gopherDark']); beast(-8, 4.4, .06); beast(2.2, 4.4, .06);
    wall(-40, 30.6, 6.4, -1.6, 3); wall(5.4, 34, 6.4, -1.6, 3);
    // inside, the roofs and pillars of the palace; round the square the houses of Susa
    for (let i = 0; i < 9; i++) for (const z of [-20, -27]) l.add([-34 + i * 8, 0, z, 1.4, 15, 1.4, 'linen'], [-34.6 + i * 8, 15, z - .6, 2.6, 1, 2.6, 'gold']); l.add([-38, 16, -30, 74, 1.4, 13, 'clay@-1'], [-38, 17.4, -30, 74, .5, 13, 'blue']);
    for (let i = 0; i < 10; i++) l.palm(-32 + i * 7.4, -10 - (i % 2) * 3, 9 + i % 3, i);
    l.clearOf(0);
    town(l, 14, (x, z) => { const u = (x - z) * .707, v = (x + z) * .707; return z > 3 && (Math.abs(u + .4) > 15 || v > 38) && !(v > 13 && v < 21 && Math.abs(u) < 30); }, [-64, 4, 72, 72]);
    for (const [u, v, k] of [[-12.6, 8.4, 'scarlet'], [12.4, 9.6, 'robeGreen']] as const) { const [x, z] = at(u, v); l.add([x - 1.6, 0, z - 1.2, 3.4, 1.1, 2.4, 'gopher'], [x - 1.5, 1.1, z - 1, 1, .4, 1.8, 'robeOchre'], [x - .3, 1.1, z - 1, 1, .4, 1.8, 'leafL'], [x + .9, 1.1, z - 1, .8, .4, 1.8, 'robeRed'], [x - 1.8, 0, z - 1.4, .2, 4, .2, 'trunk'], [x + 1.8, 0, z - 1.4, .2, 4, .2, 'trunk'], [x - 1.8, 0, z + 1.4, .2, 3.6, .2, 'trunk'], [x + 1.8, 0, z + 1.4, .2, 3.6, .2, 'trunk'], [x - 2, 3.8, z - 1.6, 4.2, .24, 3.4, k]); }
    l.jar(...at(-11.2, 11)); l.jar(...at(-10.4, 24)); l.basket(...at(11, 12)); bits(l, [['bush', -11, 27, .9], ['bush', 10.8, 26, .9], ['grass', -8, 28.6], ['grass', 6, 28.6]]);
    gate_ = l.boxes; return gate_;
}
export const GATE_WAY = [[[-60, 60], [10, 10], [60, -40]]];
/** Round the square: right, near, left, and back before the gate. The horse goes the way of the axes, so that it always walks as it looks. */
export const RIDE: P2[] = [[5.6, 6], [15, 6], [15, 15.4], [5.6, 15.4], [5.6, 6]], AHEAD: P2[] = [[4.3, 0], [0, 4.3], [-4.3, 0], [0, -4.3]], AT_GATE: P2 = [2.2, 3], ROBE_AT: P2 = at(-3.6, 21), CREST_AT: P2 = at(1.2, 21), HAMAN_STANDS: P2 = at(4.8, 17.4), HOME: P2[] = [at(-6, 15), at(-20, 17)];
export const CROWD: { who: Folk; at: P2; q: number }[] = ([['robeRed', 'tent', 5, 24], ['cedar', 'linen', 7.6, 8.4], ['leafB', 'camel', 10.2, 10.6], ['camel', 'robeBlue', -9.8, 7.4], ['robeGrey', 'robeGreen', 10, 21.4], ['clay', 'linen', -8.6, 21.6]] as const).map(([robe, cloth, u, v], i) => ({ who: { dress: i % 3 === 1 ? 'long' : 'tunic', robe, cloth, beard: i % 3 !== 1 && i % 2 === 0 }, at: at(u, v), q: i % 2 ? 3 : 0 }));
export const POOL: P2 = [10.3, 10.7], pool = (): Box[] => [[-2.2, 0, -1.4, 4.4, .5, 2.8, 'ashlar'], [-1.4, 0, -2.2, 2.8, .5, 4.4, 'ashlar'], [-1.9, 0, -1.9, 3.8, .5, 3.8, 'ashlar'], [-1.8, .5, -1.1, 3.6, .06, 2.2, 'blue@2'], [-1.1, .5, -1.8, 2.2, .06, 3.6, 'blue@2'], [-1.5, .5, -1.5, 3, .06, 3, 'blue@2'], [-.5, .5, -.5, 1, .9, 1, 'ashlar@1'], [-.8, 1.4, -.8, 1.6, .3, 1.6, 'ashlar'], [-.55, 1.7, -.55, 1.1, .08, 1.1, 'blue@2']];
export const robeBoxes = (): Box[] => [[-1.2, 0, -.9, 2.4, .3, 1.8, 'gopher'], [-1, .3, -.7, 2, .4, 1.4, 'blue'], [-1, .7, -.7, 2, .24, .5, 'gold'], [-.7, .7, -.1, 1.4, .3, .7, 'purple'], [-1.02, .34, .66, 2.04, .14, .1, 'gold']];
export const crestBoxes = (): Box[] => [[-.9, 0, -.8, 1.8, .3, 1.6, 'gopher'], [-.6, .3, -.5, 1.2, .3, 1, 'purple'], [-.44, .6, -.44, .88, .4, .88, 'gold'], [-.3, 1, -.3, .6, .5, .6, 'gold@1'], [-.12, 1.5, -.12, .24, .6, .24, 'scarlet']];
/** A horse, its rider if it has one, and what is on it. It looks toward -x like the engine's own beasts. */
const steed = (pose: number, coat: string, cloth: string): Box[] => [...animalBoxes('horse', pose === 3 ? 2 : pose === 1 ? 1 : 0, false, true).map(([x, y, z, w, h, d, k]) => [x, y, z, w, h, d, k === 'horse' ? coat : k] as Box), [-1.1, 3.36, -.7, 2.3, .16, 1.4, cloth], [-1.1, 2.2, .6, 2.3, 1.2, .1, cloth], [-1.1, 2.2, -.7, 2.3, 1.2, .1, cloth], [-1.1, 2.16, .62, 2.3, .16, .12, 'gold'], [-1.1, 2.16, -.74, 2.3, .16, .12, 'gold']];
const riding = (robe: string, cloth: string, crowned = false): Box[] => [[-.5, 3.5, -.55, 1.1, .7, 1.1, `${robe}@-1`], [-.7, 2.1, -.98, .6, 1.9, .32, `${robe}@-1`], [-.7, 2.1, .66, .6, 1.9, .32, `${robe}@-1`], [-.8, 1.8, .68, .7, .3, .3, 'hide'], [-.8, 1.8, -.98, .7, .3, .3, 'hide'], [-.42, 4.2, -.5, .86, 1.1, 1, robe], [-.44, 4.2, -.52, .9, .16, 1.04, crowned ? 'gold' : cloth], ...(crowned ? [[.1, 3.5, -.6, .44, 1.8, 1.2, 'purple']] as Box[] : []), [-1.1, 4.5, -.6, .9, .3, .28, robe], [-1.1, 4.5, .32, .9, .3, .28, robe], [-1.3, 4.5, -.58, .26, .28, .26, 'skin'], [-1.3, 4.5, .34, .26, .28, .26, 'skin'],
    [-.36, 5.34, -.34, .68, .64, .68, 'skin'], [-.44, 5.3, -.3, .14, .36, .6, 'face'], [-.39, 5.68, -.26, .05, .15, .18, 'charcoal'], [-.39, 5.68, .08, .05, .15, .18, 'charcoal'], [-.4, 5.9, -.4, .8, .46, .8, crowned ? 'gold' : cloth], [.2, 5.3, -.38, .22, .7, .76, crowned ? 'face' : `${cloth}@-1`], ...(crowned ? [[-.4, 6.36, -.4, .2, .24, .8, 'gold@1'], [.2, 6.36, -.4, .2, .24, .8, 'gold@1']] as Box[] : [])];
const crestOn: Box[] = [[-3, 5.1, -.4, .8, .24, .8, 'gold'], [-2.8, 5.3, -.2, .4, .5, .4, 'gold@1'], [-2.7, 5.8, -.1, .2, .6, .2, 'scarlet']];
export const RIDERS: { robe: string; cloth: string; at: P2; coat: string; name: string }[] = [['robeBlue', 'linen', -8, 'horse'], ['scarlet', 'tent', -2.7, 'ass'], ['robeGreen', 'linen', 2.7, 'ox'], ['robeOchre', 'tent', 8, 'horse']].map(([robe, cloth, u, coat], i) => ({ robe: robe as string, cloth: cloth as string, at: at(u as number, 12), coat: coat as string, name: `rider${i}` }));
Object.assign(BEASTS, { steed: (p: number) => steed(p, 'linen@-1', 'scarlet'), crested: (p: number) => [...steed(p, 'linen@-1', 'scarlet'), ...crestOn], honored: (p: number) => [...steed(p, 'linen@-1', 'scarlet'), ...crestOn, ...riding('blue', 'linen', true)], ...Object.fromEntries(RIDERS.map(r => [r.name, (p: number) => [...steed(p, r.coat, `${r.robe}@-1`), ...riding(r.robe, r.cloth)]])) });
// ── the letters ────────────────────────────────────────────────────────────
/** Four signs that stand for the scripts of the provinces; each has its own shape and its own colour. */
const sign = (i: number, x: number, y: number, z: number, s: number): Box[] => ([[[-.6, -.6, .26, 1.2], [-.13, -.6, .26, 1.2], [.34, -.6, .26, 1.2]], [[-.16, -.65, .32, 1.3], [-.65, -.16, 1.3, .32]], [[-.6, -.6, 1.2, .26], [-.6, .34, 1.2, .26], [-.6, -.6, .26, 1.2], [.34, -.6, .26, 1.2]], [[-.65, -.65, .44, .44], [-.22, -.22, .44, .44], [.21, .21, .44, .44]]] as const)[i]!.map(([a, b, w, h]): Box => [x + a * s, y + b * s, z, w * s, h * s, .08, RIDERS[i]!.robe]);
export const postBoxes = (i: number) => (): Box[] => [[-.18, 0, -.18, .36, 2.6, .36, 'trunk'], [-1.05, 2.3, -.12, 2.1, 2.1, .24, 'linen'], [-1.15, 4.3, -.18, 2.3, .22, .36, RIDERS[i]!.robe], ...sign(i, 0, 3.32, .12, 1.15)];
/** A rolled letter lying before its little board; when it is sealed a lump of red wax hangs on it. */
export const letterBoxes = (i: number, sealed: boolean): Box[] => [[-1, 0, -.6, 2, .2, 1.5, 'gopher'], [-.8, .2, -.5, 1.6, 1.7, .16, 'linen'], ...sign(i, 0, 1.12, -.34, .95), [-.95, .2, .1, 1.9, .5, .5, 'tent'], [-.2, .18, .06, .4, .56, .58, RIDERS[i]!.robe], ...(sealed ? [[-.26, .3, .62, .52, .4, .14, 'scarlet'], [-.12, .4, .74, .24, .2, .06, 'gold']] as Box[] : [])];
export const ringBoxes = (): Box[] => [[-.5, 0, -.2, .24, .9, .4, 'gold'], [.26, 0, -.2, .24, .9, .4, 'gold'], [-.5, 0, -.2, 1, .22, .4, 'gold'], [-.5, .74, -.2, 1, .22, .4, 'gold'], [-.42, .92, -.34, .84, .4, .68, 'gold@1'], [-.26, 1.3, -.2, .52, .1, .4, 'scarlet']];
export const cushion = (): Box[] => [[-.8, 0, -.8, 1.6, .9, 1.6, 'gopherDark'], [-.9, .9, -.9, 1.8, .4, 1.8, 'purple'], [-.92, 1.06, -.92, 1.84, .1, 1.84, 'gold']];
export const POSTS: P2[] = RIDERS.map((_, i) => at([-6, -.7, 4.7, 10][i]!, 13.2)), LETTERS: P2[] = [at(3, 21.6), at(-6.4, 21.6), at(8, 21.6), at(-1.8, 21.6)], DESK: P2 = at(0, 16.4), RING_AT: P2 = at(4.8, 12.2), TAKES: P2 = at(4.6, 14), PLEADS: P2 = at(-2.6, 11.4), SEALS: P2[] = [at(-6, 18.4), at(-2, 18.4), at(2, 18.4), at(6, 18.4)], RING_LIES: P2 = at(0, 13.6);
// ── the road through the provinces ─────────────────────────────────────────
export const ROAD_VIEW: Subject = { u: [-10.8, 10.8], y: [-13, 8.4], max: 25 }, POST_ROAD: P2[] = [[-.7, 12.4], [9.4, 12.4], [9.4, 2], [15.2, 2]], TOWNSFOLK: { at: P2; q: number; who: Folk }[] = ([[at(-4.6, 19), 2], [at(-1, 18.8), 2], [at(1.4, 4.4), 3], [at(8, 5.4), 1], [at(8.4, 19.6), 2], [at(3.2, 17.4), 3]] as [P2, number][]).map(([p, q], i) => ({ at: p, q, who: { dress: i % 2 ? 'long' : 'tunic', robe: ['robeOchre', 'robeGreen', 'cedar', 'purple', 'robeBlue', 'robeRed'][i]!, cloth: 'tent', beard: i % 2 === 0 } }));
let road_: Box[] | undefined;
export function country(): Box[] {
    if (road_) return road_; const l = new Wild();
    l.hills(-44, 44, -58, -9, (u, v) => Math.min(15, (-9 - v) * .55) * (.6 + .4 * Math.sin(u * .17 + 1) * Math.sin(v * .13)), { cell: 3, keys: ['camel@-1', 'hide@1', 'acacia@1', 'camel@-1'], rock: 'stone' }); l.clearOf(0);
    const h = (u: number, v: number, w: number, y: number, k: string, c?: string) => { const [x, z] = at(u, v); l.house(x - w / 2, z - w / 2, w, y, w - .4, k, c); };
    h(-1.4, 7, 5, 3.4, 'tentB', 'robeBlue'); h(-5.4, 3.6, 4.6, 3, 'camel'); h(3.4, -1, 5.2, 4, 'ashlar', 'scarlet'); h(-1.6, -2.6, 4.6, 3.4, 'tentB'); h(9.6, .4, 5, 3.6, 'camel', 'robeGreen'); h(15, 6.4, 5.4, 4, 'tentB'); h(14.4, -3, 5, 5, 'ashlar'); h(-11.6, -1, 5, 3.6, 'logEnd'); h(16.6, 14.6, 5, 3.4, 'camel', 'robeOchre'); h(-19, 4, 5.4, 4, 'tentB');
    for (const [u, v, k] of [[-10.4, 20, 'green'], [-3.6, 25.4, 'ripe'], [4.6, 24.6, 'green'], [12.6, 23, 'ripe'], [-18, 14, 'ripe'], [-19, 25, 'green'], [22, 21, 'green']] as const) { const [x, z] = at(u, v); l.crop(x - 3, z - 3, x + 3, z + 3, k, 5 + u, 1.5); }
    for (const [u, v, n] of [[-8.6, 5.4, 7], [7.4, -4, 7], [-4.4, -5, 6], [12, 2, 8], [-14, 9, 8], [18.6, 9.4, 8], [-8.4, 26, 6], [8.4, 26.6, 6]] as const) l.palm(...at(u, v), n, Math.round(u + 30)); for (const [u, v, s] of [[-10.6, 13, 1], [12.4, 22, .9], [2.4, 21.6, .9]] as const) l.bush(...at(u, v), s);
    bits(l, [['grass', -7.6, 15.6], ['stone', 2.4, 16.4, .6], ['grass', 4, 9.4], ['stone', -9.6, 10, .7], ['grass', 0, 21.4]]); l.scatter(8, 90, 50, -6, 60, (u, v) => Math.abs(u) < 25 && v > -8 && v < 30, .12); road_ = l.boxes; return road_;
}
export const ROAD_WAY = [[[-60, 12.4], [9.4, 12.4], [9.4, 2], [70, 2]], [[9.4, 12.4], [9.4, 80]]];
// ── a village of the Jews ──────────────────────────────────────────────────
export const YARD_VIEW: Subject = { u: [-10.4, 10.4], y: [-13, 8], max: 25 }, MOURNERS: P2[] = [at(-7, 12), at(-3.4, 15.6), at(.2, 11), at(3.8, 15.6), at(7.4, 12)], GLADLY: Folk[] = [{ dress: 'tunic', robe: 'robeBlue', cloth: 'robeOchre', beard: true }, { dress: 'long', robe: 'scarlet', cloth: 'linen' }, { dress: 'tunic', robe: 'robeOchre', cloth: 'linen', beard: true, grey: true }, { dress: 'long', robe: 'leafB', cloth: 'tent' }, { dress: 'long', robe: 'purple', cloth: 'linen' }], SAD: Folk[] = GLADLY.map(g => ({ ...g, robe: 'goat', cloth: 'goat@-1' }));
export const NEIGHBOURS: P2[] = [at(-8, 12.6), at(-2.7, 10), at(2.9, 10), at(8, 12.6)], GIFT_TABLE: P2 = at(0, 20.6), GIFTS = (i: number): P2 => [GIFT_TABLE[0] - 3.3 + i * 2.2, GIFT_TABLE[1]], POOR: { who: Folk; at: P2; q: number }[] = [{ who: { dress: 'tunic', robe: 'hide', cloth: 'goat', beard: true, grey: true }, at: at(-8, 14.4), q: 3 }, { who: { dress: 'long', robe: 'robeGrey', cloth: 'goat' }, at: at(.4, 9.4), q: 0 }, { who: { dress: 'tunic', robe: 'cedar', cloth: 'robeGrey', beard: true }, at: at(8.2, 15), q: 1 }], GIRL: Folk = { dress: 'long', robe: 'scarlet', cloth: 'robeOchre', child: true, load: 'grain', tall: 1.16 }, GIRL_ROAD: P2[] = [at(-1, 20.6), at(-5.6, 16.4), at(-.2, 12.4), at(5.8, 16.6)];
let yard_: Box[] | undefined;
export function yard(): Box[] {
    if (yard_) return yard_; const l = new Wild();
    l.house(-3, -9, 7.6, 4.8, 7, 'tentB', 'scarlet'); l.house(6.6, -8.6, 6.4, 4, 6.4, 'camel', 'robeBlue'); l.house(-11, 1.4, 6.6, 4.4, 7.2, 'ashlar', 'robeGreen'); l.house(-10.6, 11, 6, 3.8, 6.4, 'tentB', 'robeOchre'); l.house(16, -5, 6.4, 4.4, 6.6, 'tentB'); l.house(-9, 21.4, 6, 3.6, 6, 'camel');
    // cords from roof to roof with bright cloths on them
    const cords = (a: P2, b: P2, y: number, n: number, s: number) => { const K = ['scarlet', 'robeOchre', 'robeBlue', 'linen', 'leafB', 'purple']; for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, d = y - Math.sin(t * Math.PI) * 1.1; l.add([x - .1, d, z - .1, .5, .1, .5, 'hide']); if (i % 2) l.add([x, d - .8, z, .62, .8, .1, K[(i + s) % 6]!], [x, d - .8, z, .1, .8, .62, K[(i + s) % 6]!]); } }; cords([-3.6, 8.6], [4.4, -2], 4.6, 17, 0); cords([4.6, -2.2], [16, -1], 4.4, 15, 3);
    // an oven, jars, a fig tree in leaf, an almond in flower
    l.add([12.4, 0, -2.6, 2.4, 1.5, 2.4, 'clay'], [12.7, 1.5, -2.3, 1.8, .7, 1.8, 'clay@1'], [13.1, .3, -.22, 1, .8, .1, 'gap']); l.jar(3.4, -.8); l.jar(-3, 3.2); l.jar(-3.2, 13); l.basket(16.6, -.4); l.elah(22, .6, .8); l.elah(-15, -4, 1);
    const [ax, az] = at(-11.4, 22.6); l.add([ax - .3, 0, az - .3, .6, 2.6, .6, 'trunk'], [ax - 1.6, 2.4, az - 1.5, 3.2, 1.4, 3, 'swine@2'], [ax - 1, 3.8, az - 1, 2.1, 1, 2, 'swine@3'], [ax + .8, 2.2, az + .2, 1.3, 1, 1.3, 'swine@1']);
    for (const [u, v, k] of [[-14, -10, 'green'], [0, -17, 'green'], [16, -12, 'green'], [-26, 6, 'green'], [27, 4, 'green'], [-13, 36, 'green'], [12, 37, 'green'], [26, 22, 'green']] as const) { const [x, z] = at(u, v); l.crop(x - 4.4, z - 4.4, x + 4.4, z + 4.4, k, 9 + u, 1); }
    bits(l, [['grass', -5.6, 25.6], ['stone', 9.8, 21, .6], ['grass', 7.6, 24.6], ['bush', 10.6, 25.6, .9], ['grass', -10, 17.6], ['bush', -4, 27.6, .8], ['grass', 1.6, 27]]);
    l.hills(-50, 50, -62, -26, (u, v) => Math.min(10, (-26 - v) * .4) * (.7 + .3 * Math.sin(u * .15)), { cell: 3, keys: ['acacia', 'acacia@1', 'leafB@-1', 'acacia'], rock: 'stone' }); l.scatter(4, 130, 46, -24, 58, (u, v) => Math.abs(u) < 17 && v > -9 && v < 30, .3); yard_ = l.boxes; return yard_;
}
export const YARD_WAY = [[[-60, 30], [4, 18], [16, 14], [60, 10]], [[8, 14], [1, 4]]];
export const FEAST: P2 = at(0, 15.4), FEASTERS: P2[] = [[FEAST[0] - 4.6, FEAST[1] - 2.5], [FEAST[0] - 1.6, FEAST[1] - 2.5], [FEAST[0] + 1.4, FEAST[1] - 2.5], [FEAST[0] + 4.4, FEAST[1] - 2.5], [FEAST[0] + 6.6, FEAST[1]]], FEAST_POOR: P2[] = [[FEAST[0] - 7, FEAST[1]], [FEAST[0] - 3.6, FEAST[1] + 2.9], [FEAST[0] + 3.4, FEAST[1] + 2.9]], READS: P2 = at(-6.6, 21), GIRL_EATS: P2 = [FEAST[0], FEAST[1] + 2.9];
/** A dish wrapped in a cloth, as one sends it to a neighbour. */
export const giftBoxes = (i: number) => (): Box[] => [...plate('wicker'), [-.62, .22, -.52, 1.24, .7, 1.04, ['robeOchre', 'scarlet', 'robeBlue', 'leafB'][i]!], [-.3, .9, -.24, .6, .3, .48, ['robeOchre@1', 'scarlet@1', 'robeBlue@1', 'leafB@1'][i]!], [-.5, 1.1, -.1, 1, .2, .2, 'linen']];
