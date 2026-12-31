import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { Land, at } from '../../field/land.ts';
import type { Folk } from '../../field/people.ts';
import { sackBoxes } from '../../field/people.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';
import { rng } from '../../engine/props.ts';
import { YEARS } from './rules.ts';
export { at };
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const PLAIN = ['#e4dba0', '#d9cf90', '#cfc583', '#c4ba76'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#d8c3a0', hillNear: '#b9ad78', line: '#8d9a56', mat: 0, margin: 48 };
export const GOOD: Ground = { tones: ['#a6b65a', '#9cad50', '#b1c067'], dry: ['#b9b45f', '#afaa55', '#c4be6c'], path: ['#d6b27c', '#ccA872', '#dfbd88'], specks: [['#7f9a44', .016], ['#efe6bd', .003], ['#e2bf4a', .003]], bank: '#77693f', water: ['#3b7f95', '#579fae', '#86c0c4'] };
export const DRY: Ground = { tones: ['#d3b47c', '#c9a971', '#dcbf8a'], dry: ['#cba870', '#c19d66', '#d6b57f'], path: ['#dfc290', '#d5b784', '#e6cc9d'], specks: [['#a98a58', .03], ['#b5a068', .008], ['#8f9150', .002]], bank: '#a58a5c', water: ['#4d8797', '#6ba3ab', '#93c0c0'] };
export const JOSEPH: Folk = { dress: 'gown', robe: 'wool', cloth: 'wool', chain: true };
export const SCRIBE: Folk = { dress: 'gown', robe: 'goat', cloth: 'robeGreen', tool: 'reed' };
// only Joseph wears the bright fine linen; everyone else's cloth is unbleached, brown or dyed
export const FARMERS: Folk[] = [{ dress: 'kilt', robe: 'goat', cloth: 'robeGreen' }, { dress: 'kilt', robe: 'camel', grey: true, cloth: 'robeRed' }, { dress: 'long', robe: 'camel', cloth: 'robeOchre' }, { dress: 'kilt', robe: 'goat@-1' }];
export const HOUSEHOLDS: Folk[] = [{ dress: 'kilt', robe: 'goat', cloth: 'robeRed' }, { dress: 'long', robe: 'camel', cloth: 'robeBlue' }, { dress: 'kilt', robe: 'camel', grey: true, cloth: 'robeGreen' }, { dress: 'long', robe: 'robeOchre', cloth: 'robeRed' }, { dress: 'gown', robe: 'goat', cloth: 'robeOchre' }, { dress: 'long', robe: 'goat', cloth: 'robeGreen' }, { dress: 'kilt', robe: 'robeGrey@-1' }];
export const TRAVELLER: Folk[] = [{ dress: 'tunic', robe: 'robeRed', beard: true, cloth: 'goat' }, { dress: 'tunic', robe: 'robeBlue', beard: true }, { dress: 'tunic', robe: 'robeOchre', beard: true, cloth: 'scarlet' }];
const RIVER = [-120, -80, -45, -15, 10, 40, 75, 120].map((u, i) => at(u, -19 + [2, -2, 1, -1, 1.5, -1, 2, 0][i]!));
export const river = () => RIVER as number[][];
/** The country round about: the river's far bank with palms and villages, farther fields, and two old pyramids on the edge of the desert. */
export function country(dry: boolean, near = 0): Box[] {
    const l = new Land(), r = rng(41), field = (u: number, v: number, w: number, d: number, seed: number) => { const [x, z] = at(u, v); l.crop(x - w / 2, z - d / 2, x + w / 2, z + d / 2, dry ? 'bare' : seed % 3 === 0 ? 'green' : 'ripe', seed); };
    for (const [u, v] of [[-30, -32], [-22, -34], [-13, -31], [-5, -33], [4, -32], [13, -34], [21, -31], [31, -33], [40, -32], [-41, -31], [-52, -34], [52, -33]] as const) { const [x, z] = at(u + r() * 3, v + r() * 2); l.palm(x, z, 8 + r() * 3, Math.floor(r() * 9)); }
    for (const [u, v, w, d, k] of [[-20, -46, 13, 10, 1], [2, -48, 12, 11, 2], [24, -46, 13, 10, 3], [-42, -50, 12, 12, 4], [46, -50, 13, 10, 5]] as const) field(u, v, w, d, k);
    for (const [u, v] of [[-32, -44], [12, -42], [36, -42]] as const) { const [x, z] = at(u, v); l.house(x, z, 5, 4.4, 4.4); l.house(x + 5.6, z - 1, 4, 3.6, 4, 'ashlar'); l.palm(x - 2, z + 4, 9, 3); }
    // the edge of the desert, and what already stood there in Joseph's day
    for (const [u, v, s] of [[-26, -92, 1], [16, -104, .74]] as const) { const [x, z] = at(u, v), n = 11; for (let i = 0; i < n; i++) { const w = 34 * s * (1 - i / n); l.add([x - w / 2, i * 2.1 * s, z - w / 2, w, 2.12 * s, w, i % 2 ? 'camel' : 'camel@1']); } }
    // on this side: low growth, stones, a palm or two, so that the land is not bare when it is seen from farther off
    for (let i = 0; i < 90; i++) { const u = (r() - .5) * 120, v = -14 + r() * 80; if (Math.abs(u) < 23 && v < 44 + near && v > -14) continue; const [x, z] = at(u, v), n = Math.abs(u) < 24 ? .2 + r() * .8 : r(); if (n < .2) l.palm(x, z, 7 + r() * 3, i % 9); else if (n < .4) l.rock(x, z, .5 + r() * .5); else if (!dry || n > .85) l.bush(x, z, .5 + r() * .5); else l.rock(x, z, .3 + r() * .3); }
    for (const [u, v, w, d, k] of [[-34, 8, 12, 12, 6], [36, 4, 12, 12, 7], [-30, 34, 13, 11, 8], [33, 32, 12, 12, 9]] as const) field(u, v, w, d, k);
    return l.boxes;
}
// ── the valley with its three cities ────────────────────────────────────────
export const CLOTH = ['blue', 'scarlet', 'leaf'] as const, DOT = ['#5b8fd0', '#d0584a', '#5aa348'] as const;
const PLACE: [number, number][] = [[-7.2, 0], [7.2, 6.4], [-6.6, 20.4]];
/** The corner of each city that is farthest from the eye: the store stands there, its fields lie in front of it on both sides. */
const ORIGIN = PLACE.map(([u, v]) => at(u, v)), STORE = 5.4, H = 4.6;
/** Where the sheaves of a city can stand, in its fields: always the open strip towards the viewer. */
const SPOTS: [number, number][] = [[8.5, 2.2], [2, 8.6], [8.6, 5.6], [5, 8.7]];
export const sheafSpot = (city: number, n: number, year: number): P3 => { const [x, z] = ORIGIN[city]!, [a, b] = SPOTS[(n + year) % 4]!; return [x + a, .1, z + b]; };
export const storeAt = (city: number): P3 => { const [x, z] = ORIGIN[city]!; return [x + STORE / 2, 1.6, z + STORE / 2]; };
export const storeTop = (city: number): P3 => { const [x, z] = ORIGIN[city]!; return [x + .2, H + .8, z + .2]; };
export type Season = 'ripe' | 'cut' | 'dry';
export function valley(stores: readonly number[], season: Season): Box[] {
    const l = new Land();
    ORIGIN.forEach(([x, z], c) => {
        // houses of the city behind its store, and its palms where they hide nothing
        l.house(x - 5.6, z - .6, 4.2, 4.4 + c % 2 * .8, 4, 'tentB'); l.house(x + .6, z - 5.4, 4.6, 5.2 - c % 2, 4, 'tentB@1'); if (c < 2) l.palm(x - 3.4, z - 4.6, 9.5 - c % 2, c * 3 + 1);
        l.clearOf(0);
        l.store(x, z, STORE, H, Math.min(1, (stores[c] ?? 0) / YEARS), CLOTH[c]!);
        const kind = season === 'ripe' ? 'ripe' : season === 'cut' ? 'stubble' : 'bare';
        l.crop(x + 6.6, z - .6, x + 10, z + 10, kind, c + 2, 1.7); l.crop(x - .6, z + 6.6, x + 6.4, z + 10, kind, c + 5, 1.7);
    });
    l.palm(...at(12.8, 1.2), 8, 5); l.palm(...at(-19.5, 35), 8, 3); l.olive(...at(16, 30), .8);
    return l.boxes;
}
export const VALLEY: Subject = { u: [-14.6, 14.6], y: [-19, 7.4], max: 26 };
/** Where the people of the valley stand: the corner the road comes in by, and beside each city. */
export const VALLEY_FOLK: { who: Folk; at: [number, number]; q: number }[] = [
    { who: JOSEPH, at: at(4.6, 25.4), q: 0 }, { who: SCRIBE, at: at(7.6, 27), q: 0 }, { who: { ...FARMERS[0]!, tool: 'sickle' }, at: at(.2, 5), q: 0 }, { who: FARMERS[2]!, at: at(13, 19.6), q: 0 }, { who: { ...FARMERS[1]!, tool: 'staff' }, at: at(-12.6, 30.4), q: 3 },
];
export const VALLEY_ASS = at(10.4, 31);
// ── the field of the first stage ───────────────────────────────────────────
export const rowSpot = (row: number, i: number): P3 => { const [x, z] = at(-6.6 + i * 2.2, 5 + row * 7.4); return [x, .08, z]; };
const PLAN_AT = at(3.6, -5); export const PLAN_STORE: P3 = [PLAN_AT[0], 1.6, PLAN_AT[1]];
export const keptSpot = (n: number): P3 => { const [x, z] = at(-9 + (n % 6) * 1.25 + (Math.floor(n / 6) % 2) * .5, -5.6 + Math.floor(n / 6) * 2.4); return [x, 0, z]; };
export function planField(stored: number): Box[] {
    const l = new Land(), [x, z] = [PLAN_STORE[0] - 3, PLAN_STORE[2] - 3];
    l.store(x, z, 6, 4.8, stored / 4.4, 'robeOchre'); l.palm(...at(10.6, -7), 9, 2); l.jar(...at(9.2, -3.4));
    const [hx, hz] = at(-8, -15); l.house(hx - 3, hz - 2, 6, 4.6, 5); l.palm(...at(-1.6, -15), 10, 5); l.palm(...at(-12.6, -10), 9, 1);
    // each row stands on its own strip of cut ground, so that a row is seen as a row
    for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) { const [a, b] = at(-8.2 + i * .74, 4.6 + r * 7.4); l.add([a - .9, 0, b - .9, 1.8, .06, 1.8, 'cedar']); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 20; i++) { const [a, b] = at(-8.2 + i * .62, 6.6 + r * 7.4 + ((i * 7) % 3) * .2); if (i % 5) l.add([a, 0, b, .3, .3 + (i % 3) * .08, .3, i % 2 ? 'hay@-1' : 'hay']); }
    for (const [u, v, s] of [[-16, 12, 3], [15.4, 15, 4], [-15, 28, 6]] as const) { const [fx, fz] = at(u, v); l.crop(fx - 4, fz - 4, fx + 4, fz + 4, 'ripe', s); }
    return l.boxes;
}
export const PLAN: Subject = { u: [-10.4, 10.2], y: [-15.2, 8.4], max: 25 };
// ── the great store and its yard ───────────────────────────────────────────
export const GREAT: P3 = [5.4, 2.4, 5.4];
export function greatStore(level: number): Box[] {
    const l = new Land(); l.store(0, 0, 10.8, 7.4, level, 'robeOchre');
    // steps up the side wall, by which the baskets were carried to the top
    for (let i = 0; i < 6; i++) l.add([10.8 + i * .85, 0, .2, .85, 6.4 - i, 2, i % 2 ? 'ashlar@-1' : 'ashlar']);
    yard(l); return l.boxes;
}
function yard(l: Land) { const from = l.boxes.length; l.house(-8.4, -3, 6, 4.8, 5.4); l.palm(-4.8, 5.8, 10, 4); l.clearOf(from); l.palm(20.4, -1.5, 11, 6); l.palm(23.4, 3.4, 8.5, 2); l.jar(-2.2, 4); l.jar(-2.6, 6.2); l.house(13, -9.5, 5, 4.4, 5, 'ashlar'); }
export const GREAT_VIEW: Subject = { u: [-9.4, 11.4], y: [-11, 9.4], max: 26 };
/** The storeroom of the lean years: a row of three sacks for every year. */
export const sackSpot = (n: number): P3 => { const row = Math.floor(n / 3), i = n % 3; return [1 + row * 1.98, .3, .95 + i * 1.95]; };
export function storeroom(): Box[] {
    const l = new Land(); l.add([-.7, 0, -.7, 15.6, .3, 7.6, 'ashlar@-1'], [-.7, 0, -.7, 15.6, 5.2, .7, 'ashlar'], [-.7, 0, -.7, .7, 5.2, 7.6, 'ashlar'], [-.7, 4.2, -.72, 15.6, .5, .76, 'robeOchre'], [-.72, 4.2, -.7, .76, .5, 7.6, 'robeOchre'], [-.8, 5.2, -.8, 15.8, .4, .9, 'ashlar@1'], [-.8, 5.2, -.8, .9, .4, 7.8, 'ashlar@1']);
    l.add([14.2, 0, -.7, .7, 5.2, 1.3, 'ashlar'], [14.2, 0, 5.6, .7, 1.2, 1.3, 'ashlar'], [-.7, 0, 6.3, .7, 5.2, .6, 'ashlar']); l.clearOf(0);
    yard(l); return l.boxes;
}
export const YARD: Subject = { u: [-7.4, 11.4], y: [-12.6, 7.2], max: 26 };
export const guest = (i: number): [number, number] => at(-5 + i * 4.5, 18.4);
export const JOSEPH_YARD: [number, number] = at(8.2, 21.4), SCRIBE_YARD: [number, number] = at(10.4, 12.6);
export const BEASTS = [{ kind: 'ass', at: at(-5.4, 19) }, { kind: 'camel', at: at(.2, 24) }, { kind: 'ox', at: at(5.2, 20.6) }] as const;
export const CARAVAN: Subject = { u: [-9.6, 11.6], y: [-15, 7.2], max: 26 };
export const sack = () => sackBoxes();
