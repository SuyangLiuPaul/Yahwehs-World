import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { Land, at } from '../../field/land.ts';
import { sheafBoxes, type Folk } from '../../field/people.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';
export { at };
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const PLAIN = ['#dcd6a4', '#cdc890', '#bfbd80', '#aeb071'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#b9b78f', hillNear: '#9da56b', line: '#87915a', mat: 0, margin: 48 };
export const DAY: Ground = { tones: ['#a9b166', '#9fa85c', '#b4bb72'], dry: ['#c2b479', '#b8a96c', '#cdc088'], path: ['#dcc096', '#d2b588', '#e5cca6'], specks: [['#7f8f4c', .018], ['#ebe2c4', .004], ['#d9a54a', .002], ['#c9635a', .0012]], bank: '#77693f' };
/** The same land when the sun is low. */
export const EVENING: Ground = { tones: ['#b39a5c', '#a98f52', '#bda768'], dry: ['#c49a66', '#b98e5b', '#cfa873'], path: ['#dcae7e', '#d1a272', '#e6bd90'], specks: [['#8a7c42', .018], ['#ecd3a8', .004], ['#d9893f', .002]], bank: '#77593f' };
export const RUTH: Folk = { dress: 'long', robe: 'robeBlue', cloth: 'scarlet' };
export const NAOMI: Folk = { dress: 'long', robe: 'robeGrey', cloth: 'robeGrey', grey: true };
export const BOAZ: Folk = { dress: 'tunic', robe: 'robeRed', beard: true, grey: true, cloth: 'linen' };
export const REAPERS: Folk[] = [{ dress: 'tunic', robe: 'robeOchre', beard: true }, { dress: 'tunic', robe: 'robeGreen', beard: true, cloth: 'tentB' }, { dress: 'tunic', robe: 'tentB', beard: true }];
export const MAID: Folk = { dress: 'long', robe: 'robeGreen', cloth: 'robeOchre' };
/** Some stalks lying together with their ears: a hand's gathering. */
export const earBoxes = (s = 1): Box[] => ([[-1, .02, -.34, 1.3, .16, .16, 'hay@1'], [-.9, .1, -.06, 1.4, .16, .16, 'hay'], [-1, .02, .2, 1.3, .16, .16, 'hay@1'], [.22, .06, -.5, .7, .32, .34, 'hay@1'], [.42, .2, -.14, .74, .32, .34, 'hay@1'], [.22, .06, .2, .7, .32, .34, 'hay@1'], [.86, .1, -.44, .24, .22, .2, 'logEnd'], [1.1, .24, -.08, .24, .22, .2, 'logEnd'], [.86, .1, .28, .24, .22, .2, 'logEnd']] as Box[]).map(([x, y, z, w, h, d, k]) => [x * s, y * s, z * s, w * s, h * s, d * s, k]);
export const breadBoxes = (dipped = false): Box[] => [[-.72, 0, -.72, 1.44, .3, 1.44, 'camel'], [-.56, .3, -.56, 1.12, .16, 1.12, 'camel@1'], [-.3, .44, -.1, .24, .06, .24, 'hide'], [.14, .44, .16, .24, .06, .24, 'hide'], ...(dipped ? [[.1, -.02, -.74, .66, .5, 1.48, 'robeRed']] as Box[] : [])];
export const bowlBoxes = (): Box[] => [[-.9, 0, -.9, 1.8, .3, 1.8, 'hide'], [-1.1, .3, -1.1, 2.2, .5, 2.2, 'hide'], [-.86, .76, -.86, 1.72, .08, 1.72, 'robeRed']];
/** The food handed to her at the meal, on a small dish. */
export const dishBoxes = (full = 1): Box[] => [[-.8, 0, -.8, 1.6, .26, 1.6, 'wicker'], [-.6, .26, -.6, 1.2, .34 * full, 1.2, 'gopher'], [-.36, .26 + .34 * full, -.36, .72, .22, .72, 'hay@1']];
export const clothBoxes = (full: boolean, key = 'linen'): Box[] => full ? [[-.7, 0, -.7, 1.4, .8, 1.4, key], [-.42, .8, -.42, .84, .3, .84, `${key}@-1`], [-.2, 1.1, -.2, .4, .3, .4, 'scarlet']] : [[-.95, .02, -.95, 1.9, .1, 1.9, 'linen'], [-.75, .12, -.75, 1.5, .04, 1.5, 'linen@-1']];
export const scoopBoxes = (): Box[] => [[-.7, 0, -.7, 1.4, .5, 1.4, 'hide'], [-.55, .5, -.55, 1.1, .3, 1.1, 'hay@1'], [-.25, .8, -.25, .5, .2, .5, 'hay@1']];
/** The measure, a wide jar opened to show how high the barley stands. */
export function measureBoxes(level: number): Box[] {
    const b: Box[] = [[-1.6, 0, -1.6, 3.2, .3, 3.2, 'gopherDark'], [-1.6, 0, -1.6, 3.2, 3.6, .3, 'gopher'], [-1.6, 0, -1.6, .3, 3.6, 3.2, 'gopher'], [-1.6, 0, 1.3, 3.2, .9, .3, 'gopher'], [1.3, 0, -1.6, .3, .9, 3.2, 'gopher'], [-1.7, 3.5, -1.7, 3.4, .3, .5, 'gopher@1'], [-1.7, 3.5, -1.7, .5, .3, 3.4, 'gopher@1'], [-1.7, 1.7, -1.72, 3.4, .26, .3, 'gopherDark'], [-1.72, 1.7, -1.7, .3, .26, 3.4, 'gopherDark'], [1.2, 0, -1.7, .5, 3.5, .5, 'gopher@1'], [-1.7, 0, 1.2, .5, 3.5, .5, 'gopher@1']];
    if (level > 0) { const h = 3.1 * level; b.push([-1.3, .3, -1.3, 2.6, h, 2.6, 'hay'], [-1.1, .3 + h, -1.1, 1.8, .2, 1.8, 'hay@1']); }
    return b;
}
class Judah extends Land {
    stoneHouse(x: number, z: number, w: number, h: number, d: number, cloth?: string) {
        this.house(x, z, w, h, d, 'ashlar', cloth);
        // a parapet round the roof, and steps up the side
        this.boxes.push([x - .15, h + .4, z - .15, w + .3, .5, .35, 'ashlar@1'], [x - .15, h + .4, z - .15, .35, .5, d + .3, 'ashlar@1'], [x + w - .2, h + .4, z - .15, .35, .5, d + .3, 'ashlar'], [x - .15, h + .4, z + d - .2, w + .3, .5, .35, 'ashlar']); return this;
    }
    /** A field wall of loose stones along x or z. */
    stones(x: number, z: number, n: number, along: 'x' | 'z', seed = 1) { const r = rng(seed); for (let i = 0; i < n; i++) this.boxes.push([x + (along === 'x' ? i * 1.05 : r() * .3), 0, z + (along === 'z' ? i * 1.05 : r() * .3), 1, .7 + r() * .5, 1, r() > .5 ? 'ashlar' : 'ashlar@-1']); return this; }
}
export function country(near = 0, town = true): Box[] {
    const l = new Judah(), r = rng(77), field = (u: number, v: number, w: number, d: number, k: 'ripe' | 'green' | 'stubble', seed: number) => { const [x, z] = at(u, v); l.crop(x - w / 2, z - d / 2, x + w / 2, z + d / 2, k, seed); };
    if (town) {   // Bethlehem on its rise, beyond the fields
        const [x, z] = at(6, -50); l.add([x - 16, 0, z - 14, 32, 2, 26, 'camel'], [x - 13, 2, z - 13, 27, 2, 21, 'camel@1']);
        for (const [a, b, w, h, d] of [[-11, -10, 6, 5, 5], [-3.5, -11, 6, 6.5, 5], [4, -10, 5.4, 5, 5], [-9, -2.5, 5.4, 4.6, 5], [-2, -2.5, 6, 5.4, 5], [6, -2, 6, 4.6, 5.4]] as const) { const from = l.boxes.length; l.stoneHouse(x + a, z + b, w, h, d); for (const q of l.boxes.slice(from)) q[1] += 4; }
    }
    for (const [u, v] of [[-24, -24], [-31, -30], [-20, -33], [-38, -22], [30, -26], [37, -20], [25, -36], [-14, -28], [44, -30], [-46, -34]] as const) l.olive(...at(u + r() * 2, v + r() * 2), .95 + r() * .3);
    for (const [u, v, w, d, k, s] of [[-30, 6, 14, 12, 'ripe', 3], [34, 2, 14, 12, 'green', 4], [-34, 36, 13, 12, 'green', 5], [35, 34, 13, 13, 'ripe', 6], [-44, -14, 13, 11, 'ripe', 7], [48, -12, 13, 11, 'stubble', 8]] as const) field(u, v, w, d, k, s);
    { const [x, z] = at(-27, -12); l.stones(x, z, 15, 'x', 3); const [x2, z2] = at(26, -14); l.stones(x2, z2, 15, 'z', 4); }
    for (let i = 0; i < 90; i++) { const u = (r() - .5) * 120, v = -20 + r() * 86; if (Math.abs(u) < 24 && v < 42 + near) continue; const [x, z] = at(u, v), n = r(); if (n < .16) l.olive(x, z, .8 + r() * .4); else if (n < .5) l.rock(x, z, .4 + r() * .5); else l.bush(x, z, .4 + r() * .5); }
    return l.boxes;
}
// ── the field of the first stage: the reapers work away from the eye, so that what falls behind them is in plain view ───────────────
export const DEPTH = 11, FRONT = [13, 9.6, 6.2, 2.8] as const;
const EAR: readonly (readonly [number, number])[][] = [[[3.1, 1.6], [4.6, 4.3], [2.9, 6.9], [4.4, 9.6]], [[3.6, 9.2], [2.9, 3.2], [4.4, 1.4], [3.9, 6.4]], [[4.3, 7.9], [3, 5], [3.8, 2.2], [2.9, 9.9]], [[2.9, 2.4], [4.4, 5.8], [3.2, 8.6], [4.3, 1.2]]];
export const earAt = (round: number, i: number): P3 => { const [a, b] = EAR[round]![i]!; return [FRONT[round]! + a, .1, b]; };
export const reaperAt = (round: number, i: number): [number, number] => [FRONT[round]! + 1.1, 1.9 + i * 3.6];
export const boundAt = (n: number): P3 => [FRONT[n]! + 2.2, .08, -2.2];
export function harvest(round: number): Box[] {
    const l = new Land(), x = FRONT[round]!;
    l.crop(-3, 0, x, DEPTH, 'ripe', 5, 2.2); l.clearOf(0);   // its shade would lie just where the fallen ears are to be seen
    const r = rng(9); l.add([x, 0, 0, 18.6 - x, .07, DEPTH, 'cedar@1']);
    for (let a = x + .4; a < 18; a += 1.2) for (let b = .5; b < DEPTH - .4; b += 1.1) if (r() > .35) l.add([a + r() * .4, .05, b + r() * .3, .22, .22 + r() * .12, .22, 'hay@-1']);
    l.olive(...at(15.5, -3), 1.1); l.olive(...at(-12.4, 1), .9);
    return l.boxes;
}
export const HARVEST: Subject = { u: [-9.4, 13], y: [-12.8, 5.4], max: 26 };
// ── the meal ───────────────────────────────────────────────────────────────
export function shade(): Box[] {
    const l = new Land(); const from = l.boxes.length; l.olive(...at(-1.6, -7.6), 1.9); l.olive(...at(11.4, -6), 1.2); l.clearOf(from);
    const [mx, mz] = at(0, 9); l.add([mx - 5, 0, mz - 5, 10, .12, 10, 'robeOchre'], [mx - 4.6, .12, mz - 4.6, 9.2, .03, 9.2, 'wicker'], [mx - 3.4, .15, mz - 3.4, 6.8, .02, 6.8, 'tentB']);
    l.jar(...at(-8.6, .6)); for (const [u, v, s] of [[-11, 20, 2], [17, 17, 3]] as const) { const [x, z] = at(u, v); l.crop(x - 3.6, z - 3.6, x + 3.6, z + 3.6, 'ripe', s); }
    for (const [u, v] of [[9.4, 1.4], [11.4, 3.4], [8.4, -1.4]] as const) { const [x, z] = at(u, v); l.add(...sheafBoxes().map(([a, b, c, w, h, d, k]) => [a + x, b, c + z, w, h, d, k] as Box)); }
    return l.boxes;
}
export const MEAL_AT = { seat: at(6.6, 11.4), stand: at(9.6, 20), bowl: at(0, 9.4), dish: at(-2.6, 13.4), cloth: at(6.8, 17), bread: [at(-3.6, 8.2), at(-1, 5), at(2.6, 5.4)] };
export const MEAL_FOLK: { id: string; who: Folk; at: [number, number]; q: number }[] = [{ id: 'boaz', who: BOAZ, at: at(-1.2, .6), q: 0 }, { id: 'r0', who: REAPERS[0]!, at: at(-7, 6.4), q: 3 }, { id: 'r1', who: REAPERS[1]!, at: at(-6.8, 12.4), q: 3 }, { id: 'maid', who: MAID, at: at(4.2, 1.8), q: 0 }];
export const MEAL_VIEW: Subject = { u: [-10, 11.4], y: [-12, 7], max: 26 };
// ── among the bundles ──────────────────────────────────────────────────────
export const bundleAt = (b: number): P3 => { const [x, z] = at(-7.2 + b * 4.8, 4 + (b % 2) * 1.4); return [x, .08, z]; };
export const stalkAt = (b: number, k: number): P3 => { const p = bundleAt(b), [dx, dz] = at(k ? 1.1 : -1.1, .9); return [p[0] + dx, 2.1, p[2] + dz]; };
export const laidAt = (b: number, k: number): P3 => { const [x, z] = at(-7.6 + b * 4.8 + (k ? .8 : -.6), 13.4 + k * 4.4 + (b % 2) * .8); return [x, .1, z]; };
export const menAt = (b: number): [number, number] => at(-5.4 + b * 4.8, -1.6 + (b % 2) * 1.4);
export function bundles(): Box[] {
    const l = new Land(), r = rng(12); const [cx, cz] = at(0, 9); l.add([cx - 11, 0, cz - 11, 22, .06, 22, 'cedar@1']);
    for (let i = 0; i < 230; i++) l.add([cx - 10.6 + r() * 21, .05, cz - 10.6 + r() * 21, .22, .2 + r() * .14, .22, 'hay@-1']);
    { const [x, z] = at(0, -14); l.crop(x - 8, z - 2, x + 8, z + 5, 'ripe', 4, 2.2); }
    l.olive(...at(-13, -4), 1); l.olive(...at(14, -4), 1.1); return l.boxes;
}
export const BUNDLE_VIEW: Subject = { u: [-10, 10], y: [-11.6, 5], max: 26 };
// ── the evening ────────────────────────────────────────────────────────────
export const FLOOR = at(-3.4, 8), POUR = at(1.6, 12.6), MEASURE = at(6, 7.4), BEATER = at(-6.4, 5.4);
export function floor(): Box[] {
    const l = new Land(), [x, z] = at(-1, 9); l.add([x - 7.4, 0, z - 7.4, 14.8, .16, 14.8, 'ashlar@-1']);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) l.add([x - 7.2 + i * 2.08, .16, z - 7.2 + j * 2.08, 1.94, .05, 1.94, (i * 3 + j * 2) % 5 ? 'ashlar' : 'ashlar@1']);
    l.olive(...at(-10.4, -6), 1.2); l.olive(...at(9.6, -9), 1.3); l.jar(...at(9.8, 12));
    for (const [u, v] of [[-8.6, -1], [-5.6, -3.4]] as const) { const [a, b] = at(u, v); l.add(...sheafBoxes().map(([p, q, s, w, h, d, k]) => [p + a, q, s + b, w, h, d, k] as Box)); }
    return l.boxes;
}
export const heapBoxes = (n: number): Box[] => { const s = .45 + .55 * n, b: Box[] = []; const r = rng(3); for (let i = 0; i < 22; i++) { const a = i * 2.4, d = (.3 + (i % 5) * .5) * s; b.push([Math.cos(a) * d - .7, .05 + (1 - (i % 5) / 5) * 1.1 * s, Math.sin(a) * d - .3, 1.4, .3, .5, i % 3 ? 'hay' : 'hay@1'], [Math.cos(a) * d + (r() > .5 ? .6 : -.95), .1 + (1 - (i % 5) / 5) * 1.1 * s, Math.sin(a) * d - .25, .4, .34, .4, 'logEnd']); } return b; };
export const grainBoxes = (n: number): Box[] => n <= 0 ? [] : [[-1.5 * n, .02, -1.5 * n, 3 * n, .35, 3 * n, 'hay@1'], [-1.05 * n, .35, -1.05 * n, 2.1 * n, .4 * n + .1, 2.1 * n, 'hay'], [-.6 * n, .5 + .35 * n, -.6 * n, 1.2 * n, .45 * n, 1.2 * n, 'hay@1']];
export const FLOOR_VIEW: Subject = { u: [-9.6, 10.4], y: [-10.4, 6], max: 26 };
// ── the road home ──────────────────────────────────────────────────────────
export const ROAD: readonly [number, number][] = [at(-6.4, 26), at(4.6, 21.4), at(-3.4, 14.4), at(-6.6, 7), at(1.4, 5)];
export const ROAD_LINE = [at(-30, 40), at(-14, 30), ...ROAD, at(3, 4)];
export const NAOMI_AT: [number, number] = at(5, 4.4);
export function townAtHand(): Box[] {
    const l = new Judah(), [x, z] = at(4.6, -3.4); l.stoneHouse(x - 3.4, z - 2.6, 6.8, 5, 5.2, 'robeOchre');
    for (const [u, v, w, h, d] of [[-5.6, -5.4, 6, 5.6, 5], [-13, 2, 5, 4.6, 5], [13.2, -1, 5, 5.4, 5], [-1.4, -15, 6, 6, 5], [9, -13, 6, 5, 5], [-13, -11, 6, 5.4, 5]] as const) { const [a, b] = at(u, v); l.stoneHouse(a - w / 2, b - d / 2, w, h, d); }
    // the town wall, open where the road goes in
    { const [a, b] = at(-12.6, 11.4); l.add([a - 4.6, 0, b - .6, 4.4, 3.6, 1.2, 'ashlar'], [a - 4.7, 3.6, b - .7, 4.6, .4, 1.4, 'ashlar@1']); const [c, d] = at(8.4, 12); l.add([c - 1, 0, d - .6, 9, 3, 1.2, 'ashlar'], [c - 1.1, 3, d - .7, 9.2, .4, 1.4, 'ashlar@1']); }
    l.jar(...at(9.4, 4)); l.olive(...at(-11.6, 24), .9); l.olive(...at(11.6, 22), 1); l.stones(...at(9.4, 28), 6, 'x', 6);
    return l.boxes;
}
export const ROAD_VIEW: Subject = { u: [-10.6, 11], y: [-14.6, 6.4], max: 26 };
