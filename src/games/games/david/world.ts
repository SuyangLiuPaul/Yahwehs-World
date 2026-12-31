import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { BEASTS, WEAR, folkBoxes, type Folk } from '../../field/people.ts';
import { Wild, lain, sized, spin } from '../../field/wild.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';
export { at };
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const PLAIN = ['#cfd09a', '#bfc387', '#b0b677', '#a1a968'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#b3b68c', hillNear: '#8f9c62', line: '#78874c', mat: 0, margin: 48 };
export const VALE: Ground = { tones: ['#99aa63', '#8fa15a', '#a5b470'], dry: ['#b3ad6b', '#a9a261', '#beb97a'], path: ['#d6bb8c', '#ccaf80', '#e0c89c'], specks: [['#73853f', .02], ['#ece4c6', .004], ['#d9a54a', .002], ['#c9635a', .0012]], bank: '#8d7a52', water: ['#3f8297', '#5fa5b2', '#9accd0'] };
export const PASTURE: Ground = { tones: ['#b0b06a', '#a6a55f', '#bcbc78'], dry: ['#c9b67c', '#bfab70', '#d4c28b'], path: ['#dcc096', '#d2b588', '#e5cca6'], specks: [['#8c8f4c', .022], ['#ebe2c4', .005], ['#d9a54a', .002], ['#000000', 0]], bank: '#8d7a52' };
// ── who is who ─────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    helmet: { head: [[-.44, 3.4, -.42, .88, .42, .84, 'bronze'], [-.32, 3.82, -.3, .64, .22, .6, 'bronze@1'], [-.46, 2.98, -.3, .13, .5, .5, 'bronze@-1'], [.33, 2.98, -.3, .13, .5, .5, 'bronze@-1']] },
    mail: { body: [[-.64, 2.14, -.52, 1.28, .72, 1.04, 'bronze'], [-.66, 1.26, -.54, 1.32, .8, 1.08, 'bronze@-1'], [-.68, 2.0, -.56, 1.36, .16, 1.12, 'hide'], [-.68, 1.72, -.56, 1.36, .1, 1.12, 'bronze'], [-.68, 1.44, -.56, 1.36, .1, 1.12, 'bronze'], [-.66, 2.46, -.54, 1.32, .1, 1.08, 'bronze@1'], [-1.0, 2.3, .4, .3, .46, .54, 'bronze'], [.7, 2.3, -.96, .3, .46, .54, 'bronze']] },
    greaves: { body: [[-.5, .24, .06, .42, .74, .5, 'bronze'], [.08, .24, -.46, .42, .74, .5, 'bronze']] },
    tunic: { body: [[-.62, 1.0, -.52, 1.24, 1.02, 1.02, 'purple'], [-.62, 2.16, -.5, 1.24, .66, 1.0, 'purple'], [-.64, 2.02, -.52, 1.28, .14, 1.04, 'gold']] },
    sword: { body: [[-.72, .9, .5, .2, 1.3, .2, 'iron@1'], [-.82, 2.1, .44, .44, .16, .32, 'gold'], [-.7, 2.24, .52, .18, .4, .18, 'hide']] },
    crown: { head: [[-.42, 3.62, -.4, .84, .2, .8, 'gold'], [-.42, 3.82, .22, .16, .2, .16, 'gold@1'], [.26, 3.82, .22, .16, .2, .16, 'gold@1'], [-.08, 3.82, .22, .16, .28, .16, 'gold@1']] },
    // the feathered band that the Egyptian reliefs show on Philistine soldiers
    plume: { head: [[-.42, 3.42, -.4, .84, .26, .8, 'bronze'], [-.4, 3.68, -.36, .8, .5, .72, 'scarlet'], [-.34, 4.18, -.3, .16, .16, .6, 'scarlet@1'], [-.06, 4.18, -.3, .16, .2, .6, 'scarlet@1'], [.22, 4.18, -.3, .16, .16, .6, 'scarlet@1']] },
    spear: { body: [[.96, 0, -1.2, .2, 5.4, .2, 'trunk'], [.9, 5.3, -1.26, .32, .8, .32, 'silver']] },
    beam: { body: [[.92, 0, -1.3, .32, 4.7, .32, 'trunk'], [.84, 4.6, -1.38, .48, 1.0, .48, 'iron@1'], [.9, .9, -1.32, .36, .1, .36, 'hide'], [.9, 3.6, -1.32, .36, .1, .36, 'hide']] },
    javelin: { body: [[-.98, 2.1, -.7, .2, .7, .2, 'bronze'], [-.86, 2.7, -.8, .2, .7, .2, 'bronze'], [-.74, 3.3, -.9, .2, .7, .2, 'bronze'], [-.66, 3.9, -.98, .24, .6, .24, 'bronze@1']] },
    shield: { body: [[-1.16, .5, .82, 1.8, 2.5, .24, 'hide'], [-1.2, .44, .78, 1.88, .14, .32, 'bronze'], [-1.2, 2.94, .78, 1.88, .14, .32, 'bronze'], [-.52, 1.5, 1.04, .5, .5, .12, 'bronze@1']] },
    round: { body: [[-1.3, 1.2, .8, 1.1, 1.3, .2, 'gopher'], [-1.0, 1.6, .98, .5, .5, .1, 'bronze']] },
    bag: { body: [[.3, 1.3, .42, .66, .62, .32, 'hide'], [.3, 1.86, .4, .7, .16, .38, 'gopherDark'], [-.5, 2.6, .43, .26, .2, .06, 'hide@-1'], [-.26, 2.38, .43, .26, .2, .06, 'hide@-1'], [-.02, 2.16, .43, .26, .2, .06, 'hide@-1'], [.2, 1.94, .43, .26, .2, .06, 'hide@-1']] },
    lamb: { body: [[-.7, 1.7, .5, 1.5, .62, .7, 'wool'], [-1.0, 2.0, .54, .44, .46, .5, 'face'], [-.5, 1.4, .7, .2, .36, .2, 'face'], [.4, 1.4, .7, .2, .36, .2, 'face']] },
    band: { head: [[-.4, 3.54, -.38, .8, .18, .76, 'scarlet']] },
    sash: { body: [[-.6, 1.96, -.48, 1.2, .26, .94, 'scarlet'], [.2, 1.3, .44, .24, .7, .1, 'scarlet']] },
} satisfies typeof WEAR);
const quad = (o: { L: number; H: number; W: number; leg: number; key: string; lk: string; head: Box[]; more: Box[] }): Box[] => { const { L, H, W, leg, key } = o, w = W * .3, b: Box[] = [[-L / 2, leg, -W / 2, L, H - leg, W, key]]; for (const x of [-L / 2, L / 2 - w]) for (const z of [-W / 2, W / 2 - w]) b.push([x, 0, z, w, leg, w, o.lk]); return [...b, ...o.head, ...o.more]; };
Object.assign(BEASTS, {
    lion: () => quad({ L: 3.6, H: 2.5, W: 1.3, leg: 1.15, key: 'gopher', lk: 'gopher', head: [[-3.1, 1.75, -.62, 1.35, 1.25, 1.24, 'gopher'], [-3.45, 1.8, -.36, .45, .55, .72, 'logEnd'], [-3.5, 2.12, -.18, .12, .2, .36, 'charcoal']],
        more: [[-2.35, 1.2, -1.0, .9, 2.3, 2.0, 'hide@-1'], [-2.75, 2.9, -.8, 1.0, .5, 1.6, 'hide@-1'], [-1.6, 1.35, -.86, .6, 1.6, 1.72, 'hide'], [-3.16, 2.42, -.44, .1, .2, .2, 'charcoal'], [-3.16, 2.42, .24, .1, .2, .2, 'charcoal'], [1.7, 1.9, -.14, 1.3, .26, .26, 'gopher'], [2.8, 1.6, -.24, .5, .7, .46, 'hide@-1']] }),
    bear: () => quad({ L: 3.9, H: 2.9, W: 1.8, leg: .95, key: 'pitch', lk: 'pitchSeam', head: [[-3.2, 1.6, -.66, 1.5, 1.35, 1.32, 'pitch'], [-3.75, 1.65, -.36, .7, .65, .72, 'hide'], [-3.8, 2.05, -.18, .12, .24, .36, 'charcoal']],
        more: [[-1.5, 2.9, -.7, 1.7, .45, 1.4, 'pitch'], [-2.4, 2.9, -.72, .5, .42, .36, 'pitchSeam'], [-2.4, 2.9, .36, .5, .42, .36, 'pitchSeam'], [-3.26, 2.42, -.44, .1, .2, .2, 'charcoal'], [-3.26, 2.42, .24, .1, .2, .2, 'charcoal'], [1.9, 2.0, -.2, .3, .4, .4, 'pitchSeam']] }),
    lamb: () => lambBoxes(),
} satisfies typeof BEASTS);
export function lambBoxes(): Box[] { return [[-.7, .5, -.4, 1.4, .75, .8, 'wool'], [-.6, 0, -.34, .24, .5, .24, 'face'], [.36, 0, -.34, .24, .5, .24, 'face'], [-.6, 0, .1, .24, .5, .24, 'face'], [.36, 0, .1, .24, .5, .24, 'face'], [-1.15, .95, -.26, .55, .55, .52, 'face'], [-1.0, 1.4, -.24, .4, .16, .48, 'wool']]; }
export const DAVID: Folk = { dress: 'tunic', robe: 'linen', wear: ['band', 'sash'], tall: .94 };
export const GEAR: Folk = { ...DAVID, wear: ['band', 'sash', 'bag'], tool: 'staff' };
export const JESSE: Folk = { dress: 'tunic', robe: 'robeGrey', grey: true, beard: true, tool: 'staff', cloth: 'linen' };
export const BROTHERS: Folk[] = [{ dress: 'tunic', robe: 'robeRed', beard: true, wear: ['round'] }, { dress: 'tunic', robe: 'robeGreen', beard: true, wear: ['round'], cloth: 'robeOchre' }, { dress: 'tunic', robe: 'robeOchre', beard: true, wear: ['round'] }];
export const SAUL: Folk = { dress: 'tunic', robe: 'purple', beard: true, wear: ['crown'], tall: 1.12 };
export const KEEPER: Folk = { dress: 'tunic', robe: 'robeGreen', beard: true, cloth: 'camel' };
export const MEN: Folk[] = [{ dress: 'tunic', robe: 'robeBlue', beard: true, wear: ['spear', 'round'] }, { dress: 'tunic', robe: 'camel', beard: true, wear: ['spear'], cloth: 'robeBlue' }, { dress: 'tunic', robe: 'robeGreen', beard: true, wear: ['round'] }, { dress: 'tunic', robe: 'robeBlue', beard: true, wear: ['spear'], cloth: 'robeGrey' }, { dress: 'tunic', robe: 'camel', beard: true, wear: ['spear', 'round'] }];
export const FOE: Folk = { dress: 'kilt', robe: 'robeRed', cloth: 'robeRed', beard: true, wear: ['plume', 'spear'] };
export const GOLIATH: Folk = { dress: 'tunic', robe: 'robeRed', beard: true, wear: ['helmet', 'mail', 'greaves', 'beam', 'sword', 'javelin'], tall: 1.63 };
export const BEARER: Folk = { dress: 'kilt', robe: 'robeRed', cloth: 'robeRed', beard: true, wear: ['plume', 'shield'] };
/** The giant going down: he sways, bends at the knees, and lies on his face. */
export function falling(step: number): Box[] {
    const g = folkBoxes({ ...GOLIATH, wear: ['helmet', 'mail', 'greaves'] }, 0);
    if (step >= 3) return spin(lain(g, true), -3, 0);
    const k = [.12, .32, .62][step]!; return g.map(([x, y, z, w, h, d, c]) => [x + y * k * .4, y * (1 - k * .28), z + y * k, w, h, d, c]);
}
// ── things ─────────────────────────────────────────────────────────────────
export const loafBoxes = (): Box[] => [[-.66, 0, -.6, 1.32, .34, 1.2, 'gopher'], [-.5, .34, -.46, 1, .16, .92, 'logEnd'], [-.5, .5, -.4, 1.1, .3, 1, 'gopher'], [-.36, .8, -.28, .8, .14, .74, 'logEnd']];
export const cheeseBoxes = (): Box[] => [[-.6, 0, -.6, 1.2, .5, 1.2, 'wool'], [-.62, .16, -.62, 1.24, .1, 1.24, 'hairWhite@-1'], [-.44, .5, -.44, 1, .44, 1, 'wool'], [-.46, .64, -.46, 1.04, .1, 1.04, 'hairWhite@-1']];
/** The pack: a cloth spread on the ground, then a load that grows, then tied. */
export function packBoxes(n: number): Box[] {
    const b: Box[] = [[-2.4, .02, -2.4, 4.8, .1, 4.8, 'robeBlue'], [-2.1, .12, -2.1, 4.2, .04, 4.2, 'blue@1']];
    if (n > 0) b.push([-1.5, .16, -1.4, 1.7, 1.5, 1.6, 'tentB'], [-1.3, 1.66, -1.2, 1.3, .4, 1.2, 'tentB@1'], [-.9, 2.06, -.8, .5, .3, .5, 'hide']);
    const spots = [[.5, .16, -1.3], [.7, .16, .2], [-.8, .16, .7], [.6, .7, -.6], [-.2, .7, .8]] as const, r = Math.min(5, n - 1); for (let i = 0; i < r; i++) b.push(...spin(loafBoxes(), spots[i]![0] + .3, spots[i]![2] + .3, spots[i]![1]));
    const c = [[1.5, .16, 1.4], [-1.6, .16, 1.6], [.2, .16, 1.8], [1.4, .7, 1.2], [.3, 1.3, .4]] as const; for (let i = 0; i < n - 6; i++) b.push(...spin(cheeseBoxes(), c[i]![0], c[i]![2], c[i]![1]));
    return b;
}
export const bundleBoxes = (): Box[] => [[-1.1, 0, -1.1, 2.2, 1.5, 2.2, 'robeBlue'], [-.9, 1.5, -.9, 1.8, .4, 1.8, 'blue@1'], [-.3, 1.9, -.3, .6, .4, .6, 'hide'], [-.7, 2.1, -.2, .5, .3, .4, 'blue@1'], [.2, 2.1, -.2, .5, .3, .4, 'blue@1']];
export const tunicBoxes = (): Box[] => [[-.9, 0, -.9, 1.8, .36, 1.8, 'purple'], [-.7, .36, -.7, 1.4, .22, 1.4, 'purple@1'], [-.72, .2, -.92, 1.5, .1, 1.86, 'gold']];
export const helmetBoxes = (): Box[] => sized([[-.44, 0, -.42, .88, .5, .84, 'bronze'], [-.32, .5, -.3, .64, .24, .6, 'bronze@1'], [-.46, -.0, .3, .2, .3, .2, 'gap'], [-.3, .1, .4, .6, .2, .06, 'gap']], 1.7);
export const mailBoxes = (): Box[] => sized([[-.64, .3, -.5, 1.28, 1.5, 1.0, 'bronze'], [-.68, .1, -.54, 1.36, .3, 1.08, 'bronze@-1'], [-.68, .7, -.54, 1.36, .1, 1.08, 'bronze@-1'], [-.68, 1.1, -.54, 1.36, .1, 1.08, 'bronze@-1'], [-1, 1.3, -.4, .36, .5, .8, 'bronze'], [.64, 1.3, -.4, .36, .5, .8, 'bronze'], [-.24, 1.8, -.3, .48, .02, .6, 'gap']], 1.15);
export const swordBoxes = (): Box[] => [[-1.5, .1, -.14, 2.2, .14, .3, 'silver'], [.6, .06, -.4, .2, .26, .8, 'gold'], [.8, .1, -.12, .7, .18, .24, 'hide'], [1.45, .06, -.2, .24, .26, .4, 'gold']];
export const staffBoxes = (): Box[] => [[-2, .06, -.12, 3.9, .22, .24, 'trunk'], [1.6, .06, -.12, .26, .26, .9, 'trunk']];
export const bagBoxes = (n = 0): Box[] => [[-.7, 0, -.9, 1.4, .8, 1.8, 'camel@-1'], [-.9, 0, -.7, 1.8, .8, 1.4, 'camel@-1'], [-.72, .8, -.72, 1.44, .3, 1.44, 'camel'], [-.52, 1.1, -.52, 1.04, .02, 1.04, 'gap'], [-.8, .74, .5, 1.5, .2, .34, 'hide'], [.5, .74, -.8, .34, .2, 1.5, 'hide'], [-.1, .3, .86, .24, .5, .1, 'hide'], [.86, .3, -.1, .1, .5, .24, 'hide'], [-1.3, .02, .9, .3, .16, .9, 'hide'], [-1.3, .02, 1.7, 1.5, .16, .22, 'hide'], [.0, .02, .9, .22, .16, .9, 'hide'], ...Array.from({ length: n }, (_, i): Box => [-.55 + (i % 3) * .4, 1.12 + Math.floor(i / 3) * .2, -.3 + Math.floor(i / 3) * .3, .38, .3, .4, 'stoneL@1'])];
export const slingBoxes = (): Box[] => [[-1.4, .04, -.8, 1.2, .12, .14, 'tent'], [-.4, .04, -.8, .14, .12, .7, 'tent'], [-.5, .04, -.3, .8, .2, .6, 'hide'], [.3, .04, -.2, 1.1, .12, .14, 'tent'], [1.3, .04, -.2, .14, .12, .9, 'tent']];
// ── Bethlehem: the house of Jesse ──────────────────────────────────────────
export const HOME = { jesse: at(6.6, 2.2), david: at(-7.2, 6.4), pack: at(4.6, 13), sack: at(-5.6, 14.6), loaves: [at(-5, 8.2), at(-2.2, 9.2), at(-3.2, 5.6), at(-.4, 6.6), at(-.6, 11.4)], cheese: [at(-5, 8.6), at(-2.2, 6.4), at(.2, 8.8), at(-3.4, 12), at(-.6, 13.6)] };
export const HOME_VIEW: Subject = { u: [-9.8, 9.8], y: [-10.4, 5.4], max: 28 };
export function home(): Box[] {
    const l = new Wild(); { const [x, z] = at(-1.2, -9.4); l.house(x - 4.4, z - 3, 8.8, 5.4, 6, 'ashlar', 'robeBlue'); } { const [x, z] = at(-14, -4); l.house(x - 3, z - 2.4, 6, 4.8, 5, 'tentB'); } { const [x, z] = at(12.6, -11); l.house(x - 3, z - 2.6, 6, 5.6, 5.2, 'tentB', 'robeOchre'); }
    const from = l.boxes.length, [mx, mz] = at(-2.6, 9.2); l.add([mx - 4.7, 0, mz - 4.7, 9.4, .06, 9.4, 'wicker'], [mx - 4.3, .06, mz - 4.3, 8.6, .03, 8.6, 'logEnd']); for (let i = 0; i < 8; i++) l.add([mx - 4.7 + i * 1.2, .085, mz - 4.7, .16, .02, 9.4, 'wicker@-1']); l.clearOf(from);
    l.jar(...at(9.4, 6)); l.jar(...at(11, 7.6)); l.basket(...at(-9.4, 1.2)); l.olive(...at(-11.8, 15), .9); l.olive(...at(13.6, 14), 1); l.hay(...at(9.4, -1));
    // a pen of loose stones with the flock in it, behind the houses' corner
    for (let i = 0; i < 8; i++) { const [x, z] = at(-14 + i * .7, 22 + i * .7); l.add([x, 0, z, 1.05, .8 + (i % 3) * .15, 1.05, i % 2 ? 'stone' : 'stoneL']); }
    l.scatter(5, 120, 62, -44, 62, (u, v) => Math.abs(u) < 12.5 && v > -16 && v < 32 || Math.abs(u) < 20 && v < -2 && v > -18);
    l.hills(-62, 62, -62, -26, (u, v) => (-26 - v) * .16 + Math.sin(u * .13) * 1.4); return l.boxes;
}
export const HOME_WAY = [[at(-40, 34), at(-16, 24), at(0, 20), at(12, 22), at(34, 14)]];
// ── the valley of Elah ─────────────────────────────────────────────────────
export const BROOK = [[-90, 10], [-52, 6], [-26, 11], [-8, 8.4], [9, 11.4], [28, 6.6], [58, 11], [96, 6]].map(([u, v]) => at(u!, v!)) as number[][];
export const CAMP_ROAD = [at(-6.4, 72), at(-4.4, 66), at(3.6, 60), at(-1.6, 52.4)], LINE_ROAD = [at(-1.6, 52.4), at(4, 44), at(-1.8, 37.6)];
export const KEEPER_AT = at(-5.8, 50), BROTHER_AT = [at(-6.6, 29.6), at(-.6, 28), at(5.6, 29.6)], CAMP_VIEW: Subject = { u: [-10.4, 10.4], y: [-38, -20.6], max: 27 }, LINE_VIEW: Subject = { u: [-10.4, 10.4], y: [-25.6, -9], max: 27 };
export const GOLIATH_FAR = at(1.4, -14), GOLIATH_COME = at(2.2, -3.4), BEARER_COME = at(-3, .6), VALLEY_VIEW: Subject = { u: [-10.6, 10.6], y: [-15, 11], max: 26 };
const vale = (u: number, v: number) => { // the two hills with the valley between them; the valley runs away to the left and the right
    const north = v < -17 ? (-17 - v) * .3 : 0, side = Math.abs(u) > 17 && v > 26 && v < 74 ? Math.min(6, (Math.abs(u) - 17) * .42) : 0, south = v > 78 ? (v - 78) * .24 : 0;
    return Math.max(north, side, south) > 0 ? Math.max(north, side, south) + .4 : 0;
};
let elah: Box[] | undefined;
export function valley(): Box[] {
    if (elah) return elah; const l = new Wild(); l.hills(-66, 66, -56, -17, vale); l.hills(-60, 60, 26, 100, vale);
    // the camp of the Philistines on the hill opposite
    for (const [u, v, s] of [[-13, -30, 1], [0, -34, 1.1], [13, -31, 1], [-26, -28, .9], [27, -29, 1], [-6, -44, 1], [9, -46, 1]] as const) { const [x, z] = at(u, v); l.pitch(x - 4, z - 3.6, 'scarlet', s, l.top(x, z)); }
    // the camp of Israel
    for (const [u, v, s, c] of [[13.6, 44.6, .8, 'robeBlue'], [-13, 57, .84, 'robeBlue'], [12.4, 61, .84, 'robeGreen'], [-14.4, 43, .8, 'robeOchre'], [-15, 70, .8, 'robeBlue'], [15, 74, .84, 'robeBlue']] as const) { const [x, z] = at(u, v); l.pitch(x - 4 * s, z - 3.6 * s, c, s); }
    for (const [u, v] of [[-9, 47.4], [-7.6, 46], [-10.4, 49]] as const) { const [x, z] = at(u, v); l.jar(x, z); } l.basket(...at(-9.4, 52)); l.crate(...at(-11, 51)); l.hearth(...at(7, 53)); l.crate(...at(-7.4, 44.6));
    // trees and stones of the valley, clear of what is played in
    const free = (u: number, v: number) => Math.abs(u) < 11.6 && v > -16 && v < 76 || v > 4 && v < 14; for (const [u, v, s] of [[-14, 1, 1], [15, 17, 1.1], [-15.4, 19, 1], [14.6, -4, .9], [-23, 22, 1.1], [26, 0, 1], [-30, -3, 1], [33, 20, 1.1]] as const) l.elah(...at(u, v), s);
    const rr = rng(8); for (let i = 0; i < 60; i++) { const u = (rr() - .5) * 120, v = 8.8 + Math.sin(u * .16) * 1.8 + (rr() > .5 ? 4.6 : -4.4) + rr(); const [x, z] = at(u, v); if (Math.abs(u) < 7 && v < 9) continue; if (i % 3) l.rock(x, z, .3 + rr() * .4); else l.grass(x, z); }
    for (const [u, v] of [[-17, -8], [19, 24], [-20, 28], [22, -10]] as const) { const [x, z] = at(u, v); l.crop(x - 4, z - 4, x + 4, z + 4, 'ripe', Math.round(u + 60)); }
    l.scatter(21, 210, 64, -50, 98, free, .2); elah = l.boxes; return elah;
}
export const VALLEY_WAY = [[...CAMP_ROAD, ...LINE_ROAD.slice(1), at(0, 24), at(1.6, 15), at(1, 2), at(2, -14), at(6, -30)]];
/** The two lines of battle: Israel nearer to us, the Philistines on the slope over there. */
export const ISRAEL = [-8.8, -4.4, 0, 4.4, 8.8].map((u, i): [number, number] => at(u, 28.4 + (i % 2) * 1.2)), PHILISTIA = [-9.4, -5.6, -1.6, 5.8, 9.6].map((u, i): [number, number] => at(u, -14.6 - (i % 2) * 1.3));
// ── the flock near Bethlehem ───────────────────────────────────────────────
export const FLOCK = [at(-6.4, 9), at(-2.6, 7.2), at(-4.8, 13.2), at(-.6, 11.6), at(2.6, 8.4), at(4.2, 5.4), at(1.6, 15), at(5.6, 12)], SHEPHERD = at(-1.6, 19);
/** where the frightened sheep have run to */ export const STRAY = [at(-8.6, -2), at(7.4, 1.6), at(1.4, -9), at(8.4, 16.8), at(-7.6, 20.6)];
// every way goes round the open ends of the fold, never over its stones
export const LION_ROAD = [SHEPHERD, at(8, 14.6), at(7, 2.4), at(-1.4, -3.4)], LION_RUN = [at(7.2, 8), at(7.6, -2.4), at(4.6, -7.4)], BACK = [at(-1.4, -3.4), at(7, 2.4), at(8, 15), SHEPHERD];
export const BEAR_ROAD = [SHEPHERD, at(-7.6, 19.6), at(-8.6, 5), at(-1, -2)], BEAR_RUN = [at(-6, 1.6), at(-8.2, -4), at(-3.6, -7.4)], BEAR_BACK = [at(-1, -2), at(-8.6, 5), at(-7.6, 19.6), SHEPHERD];
export const PASTURE_VIEW: Subject = { u: [-10.4, 10.4], y: [-11.6, 9], max: 26 };
export function pasture(): Box[] {
    const l = new Wild(); l.hills(-60, 60, -60, -14, (u, v) => (-14 - v) * .3 + Math.max(0, Math.sin(u * .2) * 1.6) + .4, { keys: ['hay@-1', 'acacia@1', 'camel', 'hide@1'], rock: 'stone' });
    const cave = at(-4.6, -17); l.add([cave[0] - 3.4, 0, cave[1] - 3.4, 6.8, 4.4, 6.8, 'stone'], [cave[0] - 2.4, 4.4, cave[1] - 2.8, 5, 1.6, 5, 'stoneL'], [cave[0] - 1.4, 0, cave[1] + 3.3, 2.8, 2.9, .2, 'gap'], [cave[0] - 1.8, 2.8, cave[1] + 3.3, 3.6, .5, .4, 'stoneL'], [cave[0] + 3.4, 0, cave[1] - 1, 2.4, 2.4, 3, 'stone@-1']);
    for (const [u, v, s] of [[-13, -3, 1], [13.6, -7, 1.1], [14, 20, 1], [-15, 23, .9]] as const) l.elah(...at(u, v), s);
    // the sheepfold: a low ring of stones, open towards the shepherd
    const [cx, cz] = at(-1.2, 11); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, x = cx + Math.cos(a) * 9.4, z = cz + Math.sin(a) * 9.4, [u, v] = [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2]; if (v > 15 || u > 4.6 && v < 15.6 || u < -6 && v < 12.6) continue; l.add([x - .5, 0, z - .5, 1.05, .8 + (i % 3) * .2, 1.05, i % 2 ? 'stone' : 'stoneL']); }
    l.hearth(...at(6.4, 20.6)); l.scatter(9, 170, 62, -48, 66, (u, v) => Math.abs(u) < 11 && v > -14 && v < 26, .14); return l.boxes;
}
// ── the king's tent, opened to the eye ─────────────────────────────────────
export const ROOM = { david: at(-3, 9.4), saul: at(6.4, 3.4), bearer: at(-8, 4), stand: [at(-.6, .6), at(2.8, -.6), at(-4, .4), at(5.4, 11.8)], laid: [at(3.4, 13.4), at(5.6, 9.6), at(7.6, 15.4), at(4, 17.4)], back: [at(4.4, 13), at(7.4, 9.2), at(8.2, 14), at(4.8, 17)], shep: [at(-6.4, 16.6), at(-2.6, 18.2), at(1.8, 19)] };
export const TRY_ROAD = [at(-3, 9.4), at(2, 14)], OUT_ROAD = [at(-3, 9.4), at(-1.6, 21), at(-7.4, 28)];
export const ROOM_VIEW: Subject = { u: [-10, 10], y: [-11.6, 6.6], max: 28 };
export const OUT_VIEW: Subject = { u: [-10, 10], y: [-17, 2.6], max: 28 };
export function room(): Box[] {
    const l = new Wild(), from = 0, [x, z] = at(0, -7.6); l.add([x - 1, 0, z - 1, 17, .1, 17, 'camel'], [x + .4, .1, z + .4, 14, .05, 14, 'robeRed'], [x + 1, .15, z + 1, 12.8, .03, 12.8, 'robeOchre'], [x + 1.6, .18, z + 1.6, 11.6, .02, 11.6, 'robeRed']);
    for (let i = 0; i < 12; i++) { const h = 6 + Math.abs(6 - i) * -.1; l.add([x - 1 + i * 1.42, 0, z - 1.2, 1.42, h, .3, i % 2 ? 'goatHair' : 'goatHair@1'], [x - 1.2, 0, z - 1 + i * 1.42, .3, h, 1.42, i % 2 ? 'goatHair' : 'goatHair@1']); }
    l.add([x - 1, 4.4, z - .9, 17, .3, .1, 'gold'], [x - .9, 4.4, z - 1, .1, .3, 17, 'gold'], [x + 3, 1, z - .88, 2, 3, .08, 'purple'], [x + 9, 1, z - .88, 2, 3, .08, 'robeBlue'], [x - .88, 1, z + 3, .08, 3, 2, 'robeBlue'], [x - .88, 1, z + 9, .08, 3, 2, 'purple']);
    for (const [a, b] of [[15.6, -1], [-1, 15.6], [-1.1, -1.1]] as const) l.add([x + a, 0, z + b, .5, 7.4, .5, 'trunk'], [x + a - .1, 7.3, z + b - .1, .7, .4, .7, 'gold']);
    // a low bench for the armour, the king's seat, jars
    const [bx, bz] = at(-.2, .4); void bx; void bz; l.add([x + 1.2, .2, z + 1.2, 9.6, .6, 1.8, 'beam'], [x + 1, .8, z + 1, 10, .16, 2.2, 'gopher']); const [sx, sz] = at(8.8, 1.6); l.add([sx - 1, .2, sz - 1, 2, 1.1, 2, 'gopherDark'], [sx - 1, .2, sz - 1.1, 2, 3, .3, 'gopherDark'], [sx - .9, 1.3, sz - .9, 1.8, .2, 1.8, 'purple']); l.jar(x + 1, z + 12.6); l.jar(x + 1.4, z + 10.4);
    l.clearOf(from); l.scatter(33, 150, 62, -46, 64, (u, v) => Math.abs(u) < 14 && v > -20 && v < 32, .14); l.hills(-62, 62, -60, -28, (_, v) => (-28 - v) * .22 + .5);
    for (const [u, v, s, c] of [[-17, 16, .9, 'robeBlue'], [18, 13, .9, 'robeGreen'], [-14, -17, 1, 'robeOchre'], [15, -16, 1, 'robeBlue']] as const) { const [a, b] = at(u, v); l.pitch(a - 4, b - 3.6, c, s); } return l.boxes;
}
// ── at the brook ───────────────────────────────────────────────────────────
export const STREAM_NEAR = [[-90, 6], [-40, 9], [-16, 4], [0, 6], [15, 3], [40, 8], [90, 4]].map(([u, v]) => at(u!, v!)) as number[][];
export const BROOK_VIEW: Subject = { u: [-7.6, 7.6], y: [-8.6, 4.4], max: 34 };
/** Eight stones lie in the water: the five smooth ones and three that are not. */
export const STONES: { at: [number, number]; smooth: boolean }[] = [{ at: at(-5.4, 5.2), smooth: true }, { at: at(-3, 7.6), smooth: false }, { at: at(-1.6, 3.6), smooth: true }, { at: at(.8, 6.4), smooth: true }, { at: at(3, 3), smooth: false }, { at: at(5.6, 5.6), smooth: true }, { at: at(4, 7.6), smooth: true }, { at: at(-4.6, 2.4), smooth: false }];
export const OVER_ROAD = [at(-4.6, 11.6), at(-1, 4), at(2.4, -3)];
export const SLAB = at(0, 13), BAG_AT = at(4.8, 14.6), DAVID_BROOK = at(-4.6, 11.6);
export const wetBoxes = (seed: number): Box[] => { const r = rng(seed + 3), b: Box[] = [[-.8, 0, -.5, 1.6, .55, 1, 'stone@-1'], [-.56, 0, -.74, 1.12, .55, 1.48, 'stone@-1'], [-.5, .55, -.42, 1, .24, .84, 'stone']]; for (let i = 0; i < 4; i++) b.push([-.6 + r() * .8, .5 + r() * .26, -.5 + r() * .7, .4, .16, .36, i % 2 ? 'leafD' : 'pitch']); return b; };
/** The stone on the slab, `full` from 0 (caked with mud) to 1 (clean). A smooth one is round; the others show a broken edge and a crack. */
export function stoneBoxes(smooth: boolean, full: number): Box[] {
    const b: Box[] = smooth ? [[-1.0, .2, -.86, 2.0, .8, 1.72, 'stoneL'], [-.86, .06, -.7, 1.72, 1.08, 1.4, 'stoneL'], [-.7, .02, -.98, 1.4, .8, 1.96, 'stoneL'], [-.62, 1.1, -.5, 1.24, .16, 1.0, 'stoneL@1'], [-.4, 1.24, -.34, .5, .06, .4, 'wool@1']]
        : [[-1.0, .02, -.8, 1.3, 1.0, 1.7, 'stone'], [.1, .02, -.9, 1.0, .6, 1.2, 'stone@-1'], [-.7, 1.0, -.5, .7, .5, .8, 'stone'], [.4, .6, -.6, .4, .7, .4, 'stone'], [-.2, .02, .5, .8, .4, .6, 'stone'], [-.5, .2, .9, .12, .8, .04, 'gap'], [-.4, .5, .9, .3, .12, .04, 'gap'], [-.55, 1.5, -.3, .3, .3, .3, 'stoneL']];
    const mud: Box[] = [[-1.06, .1, .2, .9, .9, .84, 'pitch'], [.1, .1, .16, 1.0, .7, .86, 'pitch@1'], [-.9, .9, -.8, .9, .4, .9, 'pitch'], [.0, .9, -.7, .9, .36, .8, 'pitchSeam@1'], [-.6, 1.05, -.1, .8, .3, .7, 'pitch@1'], [.2, 1, 0, .6, .3, .6, 'leafD'], [-1.1, .3, -.7, .5, .6, .8, 'pitch'], [.7, .3, -.8, .42, .5, .8, 'pitch']];
    return [...b, ...mud.slice(0, Math.ceil(mud.length * (1 - full)))];
}
export function brookside(): Box[] {
    const l = new Wild(), r = rng(17); const [sx, sz] = SLAB; l.add([sx - 2.1, 0, sz - 1.9, 4.2, .7, 3.8, 'stone'], [sx - 1.8, .7, sz - 1.6, 3.6, .16, 3.2, 'stoneL']);
    for (let i = 0; i < 110; i++) { const u = (r() - .5) * 60, side = r() > .5 ? 1 : -1, v = 6 + side * (4.6 + r() * 2.2) + Math.sin(u * .2) * 1; const [x, z] = at(u, v); if (Math.abs(u) < 7 && v > 9.4) continue; if (i % 4 === 0) l.grass(x, z); else l.rock(x, z, .22 + r() * .42); }
    // rushes at the edge
    for (const [u, v] of [[-7, .8], [-6, .2], [7.4, 0], [8, .6], [-9, 11], [8.6, 10.4], [9.4, 9.8], [-1.6, -.4]] as const) for (let i = 0; i < 5; i++) { const [x, z] = at(u + (r() - .5) * 1.6, v + (r() - .5)); l.add([x, 0, z, .2, 1.6 + r() * 1.3, .2, i % 2 ? 'leafL' : 'leaf'], [x - .04, 1.7 + r(), z - .04, .3, .5, .3, 'hide']); }
    l.elah(...at(-14, -8), 1.1); l.elah(...at(14.6, -7), 1.2); l.elah(...at(13.6, 14), 1); l.elah(...at(-14, 16), 1);
    l.scatter(3, 170, 62, -46, 64, (u, v) => Math.abs(u) < 9 && v > -3 && v < 22 || v > -1 && v < 13, .16); l.hills(-62, 62, -56, -14, (u, v) => (-14 - v) * .24 + Math.sin(u * .15) + .4); return l.boxes;
}
// ── the sling ──────────────────────────────────────────────────────────────
export const DAVID_THROW = at(-4.6, 19), THROW_ROAD = [at(1.6, 22.4), at(-1.2, 19.4), DAVID_THROW], GOLIATH_LAST = at(3.8, -.4), GOLIATH_MID = at(3, -1.8);
export const THROW_VIEW: Subject = { u: [-9, 9], y: [-13.4, 8.4], max: 28 }, END_VIEW: Subject = { u: [-10.6, 10.6], y: [-15.4, 7.6], max: 26 };
export const slingAt = (angle: number, r = 3): P3 => { const u = Math.cos(angle) * r, y = -Math.sin(angle) * r / .866; return [DAVID_THROW[0] + u * Math.SQRT1_2, 4.6 + y * .92, DAVID_THROW[1] - u * Math.SQRT1_2]; };
export const cordBoxes = (k: number): Box[] => { const a = k / 24 * Math.PI * 2, b: Box[] = []; for (let i = 0; i < 8; i++) { const r = 3 * (i + .5) / 8, u = Math.cos(a) * r, y = -Math.sin(a) * r / .866 * .92; b.push([u * Math.SQRT1_2 - .1, y - .1, -u * Math.SQRT1_2 - .1, .22, .22, .22, 'tent']); } return b; };
export const pouchBoxes = (stone: boolean): Box[] => [[-.42, -.3, -.42, .84, .5, .84, 'hide'], ...(stone ? [[-.32, .1, -.32, .64, .4, .64, 'stoneL@1']] as Box[] : [])];
export const pebbleBoxes = (): Box[] => [[-.34, -.3, -.34, .68, .6, .68, 'stoneL@1']];
