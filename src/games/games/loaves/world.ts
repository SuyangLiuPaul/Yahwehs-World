import type { Box } from '../../core/contracts.ts';
import { SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { folkBoxes, type Folk } from '../../field/people.ts';
import type { FieldScene, Ground, P3, Subject } from '../../field/scene.ts';
import { Road } from '../../field/steps.ts';
import { Wild, sized, spin } from '../../field/wild.ts';

export { at };
export type Point = [number, number];   // across the view, then towards the reader
export function pos(u: number, v: number, y = 0): P3 { const [x, z] = at(u, v); return [x, y, z]; }
export const up = ([x, y, z]: P3, h: number): P3 => [x, y + h, z];
export const shift = (b: Box[], [x, y, z]: P3) => spin(b, x, z, y);
const view = (w: number, low: number, high: number, max = 30): Subject => ({ u: [-w, w], y: [low, high], max });
export const SHORE = view(12, -7.4, 9), PRESS = view(8.8, -6.4, 9.4, 40), TRAY = view(4.9, -2.6, 5.4, 64), SLOPE = view(11.2, -7.6, 9),
    WIDE = view(54, -52, 54), FEED = view(10.8, -7.4, 8.6), HANDS = view(6.9, -3.2, 5.6, 46), GLEAN = view(9.4, -6.4, 7.4, 36), ROW = view(12.2, -7, 8.4), COVER = view(8.4, -4.4, 8.2, 52);
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const plain = ['#cfd79a', '#b9c980', '#a5b86c', '#93a95c'];
export const LOOK: Look = {
    sky: ['#7fa9d4', '#a9c6df', '#dfe0d6', '#f7ddb2', '#ffe9b8'], skyN: SKY_N,
    plain, plainN: darkPlain(plain), hillFar: '#a4b79c', hillNear: '#8aa467', line: '#6f8a4a', mat: 1, margin: 48,
};
/** Green grass (Mark 6:39) in the weeks before Passover (John 6:4): anemones in it, not yet the brown of summer. */
const spring: Ground = {
    tones: ['#8fb351', '#84a949', '#9abc5b'], dry: ['#a9b85f', '#9fb057', '#b4c16c'], path: ['#dcc491', '#d1b882', '#e5d0a3'],
    specks: [['#c9473c', .006], ['#f4efd8', .01], ['#6f9540', .03]], water: ['#3b82a6', '#559dbd', '#86c1d3'], bank: '#d8c698',
};
const late: Ground = { ...spring, tones: ['#9fae50', '#94a34a', '#adb95d'], dry: ['#bcb061', '#b1a658', '#c6bb70'] };
const dusk: Ground = { ...spring, tones: ['#a79f52', '#9b944c', '#b6aa60'], dry: ['#c1a15c', '#b49554', '#ccae6c'] };

// ── people ───────────────────────────────────────────────────────────
export const ANDREW: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'linen', beard: true };
export const PHILIP: Folk = { dress: 'tunic', robe: 'robeOchre', cloth: 'scarlet', beard: true };
export const BOY: Folk = { dress: 'tunic', robe: 'scarlet', child: true };
const dyes = ['robeGreen', 'tentB', 'purple', 'robeRed', 'wicker', 'robeBlue', 'robeGrey', 'clay', 'robeOchre', 'acacia'], veils = ['linen', 'robeOchre', 'tent', 'robeBlue', 'robeRed', 'wool', 'robeGreen'];
/** One of the crowd: men, and women and children among them (Matthew 14:21). */
export function one(i: number): Folk {
    const robe = dyes[(i * 7 + 2) % dyes.length]!, cloth = veils[(i * 3 + 1) % veils.length]!, tall = .94 + (i * 5 % 7) * .02;
    if (i % 7 === 4) return { dress: 'tunic', robe, child: true, tall: .95 + i % 3 * .08 };
    return i % 3 === 1 ? { dress: 'long', robe, cloth: cloth === robe ? 'linen' : cloth, tall } : { dress: 'tunic', robe, cloth: i % 4 === 2 || cloth === robe ? undefined : cloth, beard: i % 5 !== 0, grey: i % 11 === 3, tall };
}
/** The twelve: Andrew and Philip first. */
export const twelve = (i: number): Folk => i === 0 ? ANDREW : i === 1 ? PHILIP : { dress: 'tunic', robe: dyes[(i * 3 + 1) % dyes.length]!, cloth: veils[(i * 2) % veils.length]!, beard: i !== 5, grey: i === 8, tall: .95 + i % 4 * .025 };
const morsel = (q: number, k: number): Box[] => { const [dx, dz] = q === 3 ? [1, 0] : [0, 1]; return [[dx * .72 - .3, 1.02, dz * .72 - .3, .6, .2, .6, 'skin'], ...(k ? [[dx * .86 - .26, 1.2, dz * .86 - .26, .52, .24, .52, 'gopherDark'], [dx * .86 - .18, 1.43, dz * .86 - .18, .36, .06, .36, 'logEnd']] as Box[] : []), ...(k > 1 ? spin([[-.34, 1.26, -.1, .68, .2, .2, 'silver'], [.26, 1.3, -.16, .14, .16, .32, 'silver@-1']], dx * .4 - dz * .46, dz * .4 + dx * .1) : [])]; };
/** Somebody sitting on the grass, with bread in the lap (1), and fish with it (2). */
export function seated(i: number, q: number, k = 0): Box[] {
    const who = one(i), m = (who.child ? .66 : 1) * (who.tall ?? 1);
    return [...folkBoxes({ ...who, pose: 'sit', glad: k > 0 }, q), ...sized(morsel(q, k), m)];
}
/** The same people seen from further off. */
export function small(i: number, sits: boolean): Box[] {
    const w = one(i), m = (w.child ? .66 : 1) * (w.tall ?? 1), y = sits ? .72 : 2.05, head = w.cloth ?? 'face', b: Box[] = sits
        ? [[-.7, 0, -.7, 1.4, .72, 1.4, `${w.robe}@-1`], [-.1, .05, -.1, 1.1, .5, 1.1, w.robe]] : [[-.5, 0, -.45, 1, .24, 1, 'hide'], [-.62, .2, -.5, 1.24, 1.85, 1, `${w.robe}@-1`]];
    b.push([-.58, y, -.46, 1.16, .9, .9, w.robe], [-.34, y + .92, -.3, .68, .6, .66, 'skin'], [-.4, y + 1.38, -.42, .8, .42, .7, head], [-.4, y + .9, -.44, .8, .6, .2, head]);
    return sized(b, m);
}
export function person(sc: FieldScene, id: string, w: Folk, p: P3, q = 0, step = 0) { sc.thing(id, JSON.stringify(w) + q + step, () => folkBoxes(w, q, step), p); }

// ── things ───────────────────────────────────────────────────────────
export const loaf = (): Box[] => [[-.5, 0, -.26, 1, .22, .52, 'hide'], [-.26, 0, -.5, .52, .22, 1, 'hide'], [-.4, 0, -.4, .8, .26, .8, 'gopher'], [-.34, .24, -.2, .68, .12, .4, 'logEnd@-1'], [-.2, .24, -.34, .4, .12, .68, 'logEnd@-1'], [-.16, .36, -.16, .32, .04, .32, 'logEnd'], [-.04, .37, -.3, .08, .03, .6, 'gopherDark']];
/** A small fish of the lake, dried, lying along x. */
export const fish = (): Box[] => [[-.6, .02, -.17, .92, .2, .34, 'silver'], [-.52, .2, -.1, .74, .07, .2, 'blue@1'], [.3, .03, -.13, .26, .18, .26, 'silver@-1'], [.4, .2, .03, .09, .04, .09, 'charcoal'], [-.86, .04, -.26, .28, .12, .22, 'stone'], [-.86, .04, .04, .28, .12, .22, 'stone'], [-.3, .04, .15, .3, .1, .14, 'stoneL']];
export const LAID: [number, number, number][] = [[-.78, -.8, 0], [.24, -.86, 0], [-.86, .2, 0], [.14, .06, 0], [-.34, -.36, .34]];
/** What the boy has (John 6:9). `cloth` lies over it. */
export function meal(wide = 1): Box[] {
    const b: Box[] = [[-1.5, 0, -1.3, 3, .14, 2.6, 'wicker@-1'], [-1.2, 0, -1.55, 2.4, .14, 3.1, 'wicker@-1']];
    for (const [x, z, w, d] of [[-1.24, -1.62, 2.48, .26], [-1.24, 1.36, 2.48, .26], [-1.62, -1.24, .26, 2.48], [1.36, -1.24, .26, 2.48], [-1.5, -1.5, .34, .34], [1.18, -1.5, .34, .34], [-1.5, 1.18, .34, .34], [1.18, 1.18, .34, .34]] as const) b.push([x, 0, z, w, .42, d, 'wicker'], [x - .03, .4, z - .03, w + .06, .12, d + .06, 'wicker@1']);
    b.push([-1.2, .14, -1.2, 2.4, .03, 2.4, 'linen']);
    for (const [x, z, y] of LAID) b.push(...spin(loaf(), x, z, y + .14));
    b.push(...spin(sized(fish(), 1.22), .02, .98, .18), ...spin(sized(fish().map(([x, y, z, w, h, d, k]): Box => [z, y, -x - w, d, h, w, k]), 1.22), 1, .02, .18));
    return sized(b, wide);
}
export const cloth = (lift: number): Box[] => {
    const b: Box[] = [], n = 7;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i - 3, c = j - 3, edge = Math.abs(a) === 3 || Math.abs(c) === 3, y = lift ? .5 - .07 * (a * a + c * c) * lift * .6 : edge ? .3 : .62 + (Math.abs(a) + Math.abs(c) < 3 ? .16 : 0) + (a * 3 + c * 5 & 1) * .05; b.push([a * .52 - .26, y, c * .52 - .26, .53, edge ? .36 : .12, .53, Math.abs(a) === 2 || Math.abs(c) === 2 ? 'robeBlue' : edge ? 'linen' : 'tent']); }
    return b;
};
/** A basket of plaited work with two handles, and what is in it: 0 empty to 1 full. `fishy`: fish lie on top. */
export function basket(full: number, fishy = false): Box[] {
    const b: Box[] = [];
    for (const [y, r, k] of [[0, .6, 'wicker@-1'], [.28, .72, 'wicker'], [.56, .78, 'beam'], [.72, .82, 'wicker'], [.98, .88, 'wicker@1']] as const) b.push([-r, y, -r * .74, r * 2, .29, r * 1.48, k], [-r * .74, y, -r, r * 1.48, .29, r * 2, k]);
    for (const s of [-1, 1]) b.push([s * .9 - .09, 1.1, -.3, .18, .34, .14, 'hide'], [s * .9 - .09, 1.1, .16, .18, .34, .14, 'hide'], [s * .9 - .09, 1.4, -.3, .18, .13, .6, 'hide']);
    b.push([-.66, 1.24, -.66, 1.32, .05, 1.32, 'post']);
    const n = Math.round(full * 9), r = rng(91);
    for (let i = 0; i < n; i++) { const a = i * 2.4, d = i < 6 ? .42 : .16, h = i < 6 ? 1.22 : 1.48; b.push(...(fishy && i % 4 === 1 ? spin(sized(fish(), .7), Math.cos(a) * d, Math.sin(a) * d, h + .12) : spin(piece(Math.floor(r() * 4)), Math.cos(a) * d, Math.sin(a) * d, h))); }
    return b;
}
/** A broken piece: bread, or (3) fish (Mark 6:43). */
export const piece = (i: number): Box[] => i % 4 === 3 ? [[-.34, 0, -.13, .5, .2, .26, 'silver'], [.14, .02, -.2, .22, .14, .4, 'stoneL'], [-.24, .2, -.08, .26, .05, .16, 'stone']]
    : [[-.3, 0, -.24, .6, .26, .44, 'gopherDark'], [-.2, .04, -.34, .4, .2, .2, 'gopher'], [-.22, .26, -.18, .44, .07, .32, 'logEnd'], [.18, .05, -.12, .2, .16, .3, 'tent']];

// ── the land ─────────────────────────────────────────────────────────
/** The lake lies behind, from `shore` on, and the hills of the other side behind it. */
function country(sc: FieldScene, shore: number, keep: (u: number, v: number) => boolean, hour = 0) {
    sc.clear(); sc.setGround([spring, late, dusk][hour]!, LOOK); sc.setShade(1 + hour * .45);
    const s = shore - 7.5; sc.setWays([], [[-64, s], [64, s], [64, s - 9], [-64, s - 9], [-64, s - 18], [64, s - 18], [64, s - 27], [-64, s - 27]].map(p => at(...p as Point)));
    const far = new Wild(), w = new Wild();
    far.hills(-84, 84, s - 62, s - 34, (u, v) => (s - 36 - v) * .34 + 3.4 * Math.sin(u / 9) + 2 * Math.cos(v / 5 + u / 14), { cell: 4, keys: ['acacia@1', 'acacia', 'hide@1', 'robeGreen'] });
    far.scatter(417, 260, 52, shore + 2, 44, (u, v) => keep(u, v) || Math.abs(u) < 27 && v < 42 && v > shore - 1, .1);
    sc.setCountry(far.boxes);
    w.scatter(431, 46, 26, shore + 1, 34, (u, v) => keep(u, v) || Math.abs(u) < 7 && v > 0, 0); meadowland(w, shore, keep);
    return w;
}
/** Tufts of grass, and anemones and daisies standing in them. */
function meadowland(w: Wild, shore: number, keep: (u: number, v: number) => boolean) {
    const r = rng(437); for (let i = 0; i < 150; i++) { const u = r() * 52 - 26, v = shore + 2 + r() * (34 - shore), k = r(); if (v > 40 || keep(u, v)) continue; const p = pos(u, v);
        w.add(...shift([[-.1, 0, -.1, .2, .42 + k * .3, .2, 'leafL'], [.24, 0, .1, .18, .3 + k * .3, .18, 'leafB'], ...(k > .45 ? [[-.16, .42 + k * .3, -.16, .32, .2, .32, k > .72 ? 'scarlet@1' : 'wool'] as Box] : []), ...(k > .8 ? [[.2, .3 + k * .3, .06, .26, .18, .26, 'scarlet'] as Box] : [])], p)); }
}
const boat = (key: string): Box[] => {
    const b: Box[] = [];
    for (let i = 0; i < 9; i++) { const x = i * .9 - 4, n = Math.abs(i - 4), w = [1.3, 1.26, 1.14, .86, .4][n]!, y = n > 2 ? (n - 2) * .32 : 0; b.push([x, y, -w, .92, .3, 2 * w, 'beam']); for (const z of [-w, w]) b.push([x, y + .2, z - .14, .92, .92, .28, 'log'], [x, y + 1.1, z - .18, .92, .16, .36, key]); if (i % 3 === 1) b.push([x, .8, -w, .5, .16, 2 * w, 'deck']); }
    return b;
};
// The road round the head of the lake: in from the towns on the left, round the bay, up to the grass.
export const coast: Point[] = [[-44, -6.5], [-13, -6.5], [-7, -5.6], [-2, -2.4], [1.6, 2.4], [5.6, 5], [9.4, 4.6]];
export const road = new Road(coast), START = road.far[1]! + 9, LEG = road.length - START;
export function shore(sc: FieldScene) {
    const w = country(sc, -9, (u, v) => { const i = road.near([u, v], 0, road.length), p = road.at(i); return Math.hypot(u - p[0], v - p[1]) < 4.2 || v < -7; });
    sc.setWays([coast.map(p => at(...p))], [[-64, -18], [-8, -17.6], [3, -12], [12, -7.6], [26, -6], [64, -6]].map(p => at(...p as Point)));
    w.add(...shift(boat('robeRed'), pos(-8.4, 7.4)), ...shift(sized(boat('robeBlue'), .9), pos(2.4, 11.2)));
    w.add([...pos(-9.8, 12), 2.4, .1, 2, 'goatHair'], [...pos(-9, 12), .8, .3, 1, 'goatHair@1']);
    for (const [u, v, s] of [[6.4, -2, 1], [8.2, -.6, .7], [-5.4, 2.6, .8], [-11.4, 2.2, 1.1]] as const) w.rock(...at(u, v), s);
    { const n = w.boxes.length; w.palm(...at(10.2, 19.5), 5, 2); w.clearOf(n); }
    w.house(...at(-25, -2), 6, 4.2, 5, 'ashlar', 'robeRed'); w.house(...at(-20, 4), 5, 3.8, 5, 'tentB');
    sc.setStatics(w.boxes);
}
export const HEADS = 15;
/** They ran there together on foot (Mark 6:33): `f` of the way round. */
export function run(sc: FieldScene, f: number, step = 0) {
    for (let i = 0; i < HEADS; i++) {
        const s = START + f * LEG - i * 2.05, [u, v] = road.at(s), side = [0, .9, -.9, .4, -.5][i % 5]!, k = step ? 1 + (i + step) % 2 : 0, q = road.at(s + .6)[1] - v > .25 ? 0 : 3, w = one(i + 1);
        person(sc, 'runner' + i, { ...w, pose: 'stand' }, pos(u, v + side * 1.5), q, k);
    }
}

// ── two hundred denarii ──────────────────────────────────────────────
export const COINS = 200, MONEY = view(6.6, -3.4, 5.6, 46), heapAt: P3 = pos(.4, 2.6);
/** So many of the two hundred silver pieces, in ten piles of twenty, each pile laid from the cloth up. */
export function coins(n: number): Box[] {
    const b: Box[] = []; for (let i = 0; i < n; i++) { const c = Math.floor(i / 20), h = i % 20, wob = ((i * 7) % 5 - 2) * .018, x = (c % 5 - 2) * .82, z = (Math.floor(c / 5) - .5) * 1.3; b.push([x - .25 + wob, .06 + h * .088, z - .25 - wob, .5, .082, .5, h % 4 === 1 ? 'silver@-1' : h % 2 ? 'stoneL' : 'silver']); if (h === 19 || i === n - 1) b.push([x - .12 + wob, .06 + (h + 1) * .088, z - .12 - wob, .24, .02, .24, 'stone']); }
    return b;
}
export function money(sc: FieldScene, n: number) {
    const w = country(sc, -24, (u, v) => Math.abs(u) < 8 && Math.abs(v) < 8), r = rng(79);
    for (let j = 0; j < 4; j++) for (let k = 0; k < 15; k++) w.add(...shift(small(j * 15 + k + 6, k % 3 > 0), pos((k - 7) * 2.3 + r() * .9, -9.4 - j * 3 - r())));
    w.add(...shift([[-2.5, 0, -1.7, 5, .05, 3.4, 'robeRed'], [-2.3, .05, -1.5, 4.6, .02, 3, 'tentB']], heapAt)); sc.setStatics(w.boxes);
    person(sc, 'philip', { ...PHILIP, pose: 'sit' }, pos(-3.6, -1.8), 3); person(sc, 'andrew', ANDREW, pos(3.4, -3.2), 0); sc.thing('coins', 'c' + n, () => coins(Math.max(1, n)), heapAt);
    sc.thing('little', 'little', () => sized(loaf(), .9), pos(4.5, 3.2));
}

// ── "Go and see" ─────────────────────────────────────────────────────
export const LINES = [5.4, -.2, -5.8], SEEK = [10, 2.7, -2.9, -8.6];
export const boyAt: P3 = pos(1.9, -10.8);
export function press(sc: FieldScene, n: number) {
    const w = country(sc, -24, (u, v) => Math.abs(u) < 10 && v > -13.4 && v < 13);
    const r = rng(77); for (let i = 0; i < 64; i++) { const u = r() * 36 - 18, v = -14.6 - r() * 8; w.add(...shift(small(i + 40, false), pos(u, v))); }
    for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, u = s * (10.6 + r() * 8), v = -10 + r() * 20; w.add(...shift(small(i + 9, false), pos(u, v))); }
    sc.setStatics(w.boxes);
    for (let j = 0; j < 3; j++) part(sc, j, j < n ? 1 : 0);
    person(sc, 'boy', BOY, boyAt); sc.thing('food', 'lunch', () => basket(0).map(b => b).concat([[-.8, 1.25, -.8, 1.6, .16, 1.6, 'linen']]).map(([x, y, z, a, h, d, k]): Box => [x * .6, y * .6, z * .6, a * .6, h * .6, d * .6, k]), up(pos(1.9, -9.6), .9));
    person(sc, 'andrew', ANDREW, pos(0, SEEK[n]!), 2);
}
/** The row stands aside, half to the one side and half to the other; the two nearest hold out what they have: nothing. */
export function part(sc: FieldScene, j: number, f: number) {
    for (let i = 0; i < 6; i++) {
        const s = i < 3 ? -1 : 1, near = i === 2 || i === 3, d = [6.2, 3.7, 1.25, 1.25, 3.7, 6.2][i]!, w = one(j * 6 + i + 1), done = f >= 1;
        person(sc, `p${j}.${i}`, { ...w, child: undefined, ...(near && done ? i === 2 ? { pose: 'give' as const, load: 'empty' as const } : { pose: 'give' as const } : {}) }, pos(s * (d + f * (near ? 2 : 1.6)), LINES[j]! + (i * 5 % 3 - 1) * .4), near && done ? i === 2 ? 3 : 0 : (i + j) % 2 ? 0 : 3, f > 0 && f < 1 ? 1 + Math.floor(f * 8) % 2 : 0);
    }
}
export const trayAt: P3 = pos(0, 2.1);
export function tray(sc: FieldScene, open: boolean) {
    const w = country(sc, -24, (u, v) => Math.abs(u) < 6 && Math.abs(v) < 7), r = rng(78);
    for (let i = 0; i < 46; i++) { const u = r() * 34 - 17, v = -8.5 - r() * 12; w.add(...shift(small(i + 20, i % 3 > 0), pos(u, v))); }
    for (const [u, v] of [[-5.4, 3.4], [5.2, 4.2], [-4.4, 6], [4, 7]] as const) w.grass(...at(u, v));
    sc.setStatics(w.boxes);
    person(sc, 'boy', { ...BOY, pose: 'sit', glad: true }, pos(-2.3, -2.2), 3); person(sc, 'andrew', { ...ANDREW, pose: 'kneel' }, pos(2.4, -2.6), 0);
    sc.thing('meal', 'meal', () => meal(1.16), trayAt);
    if (open) sc.thing('cloth', 'aside', () => cloth(0).map(([x, y, z, a, h, d, k]): Box => [x * .9, y * .3, z * .5, a * .9, h * .5, d * .5, k]), pos(3.6, 3.6)); else sc.thing('cloth', 'over', () => sized(cloth(0), 1.05), trayAt);
}

// ── groups on the green grass ────────────────────────────────────────
export interface Group { at: Point; n: 100 | 50 }
export const GROUPS: Group[] = [{ at: [5.6, 8.4], n: 100 }, { at: [-6.2, 7.6], n: 50 }, { at: [0, -.6], n: 100 }, { at: [-6, -8.4], n: 100 }, { at: [6.2, -8.8], n: 50 }];
export const places = (g: Group): Point[] => Array.from({ length: g.n === 100 ? 15 : 8 }, (_, k) => { const c = g.n === 100 ? 5 : 4, rows = g.n === 100 ? 3 : 2, j = Math.floor(k / c); return [(k % c - (c - 1) / 2) * 1.72 + (j % 2 ? .3 : -.2), (j - (rows - 1) / 2) * 2.5]; });
/** First they stand about; then, one after another, they sit down in their rows. */
export function crowd(sc: FieldScene, i: number, sat: number) {
    const g = GROUPS[i]!, spots = places(g), n = Math.round(sat * spots.length);
    sc.thing('group' + i, `${i}.${n}`, () => { const r = rng(300 + i); return spots.flatMap(([u, v], k) => {
        const a = r() * 6.3, d = Math.sqrt(r()) * (g.n === 100 ? 3.4 : 2.5), q = r() < .5 ? 0 : 3, id = i * 17 + k;
        return k < n ? shift(seated(id, q), pos(u, v)) : shift(folkBoxes(one(id), q), pos(Math.cos(a) * d * 1.1, Math.sin(a) * d)); }); }, pos(...g.at));
}
export function behind(sc: FieldScene, i: number, sits: boolean) { sc.thing('behind' + i, `behind${i}${sits}`, () => { const r = rng(500 + i); return Array.from({ length: 36 }, (_, k) => shift(small(i * 40 + k, sits), sits ? pos(k % 12 * 1.5 - 8.2, Math.floor(k / 12) * 2.3) : pos(r() * 17 - 8.5, r() * 6 - .5))).flat(); }, pos([-11, 9.6, -21, 20.6, 0][i]!, [-20, -19, -27, -27, -28][i]!)); }
export function slope(sc: FieldScene, n: number) {
    const w = country(sc, -36, (u, v) => Math.abs(u) < 30 && v > -32 && v < 13);
    for (const [u, v, s] of [[-10.6, 1.4, .8], [10.8, 1.2, .9], [11, -4, .6]] as const) w.rock(...at(u, v), s);
    sc.setStatics(w.boxes);
    for (let i = 0; i < 5; i++) { crowd(sc, i, i < n ? 1 : 0); behind(sc, i, i < n); }
}
export const COUNT = 5000;
/** Every one of the five thousand, in hundreds and fifties: 34 hundreds and 32 fifties. */
export function thousands(): Box[] {
    const b: Box[] = [], r = rng(5000); let slot = 0;
    for (let row = 0; row < 17; row++) for (let col = 0; col < 3; col++) {
        if (slot === 50) break;
        const pair = slot % 3 === 1 && slot < 48, du = (r() - .5) * 3, dv = (r() - .5) * 2.6, lean = (r() - .5) * .09, e = [0, 1, 2, 3, 4].map(() => (r() - .5) * 2);
        for (let j = 0; j < 5; j++) for (let k = 0; k < 20; k++) {
            const u = (col - 1) * 35.4 + du + e[j]! * .8 + (k - 9.5) * 1.42 + (pair ? k < 10 ? -1.5 : 1.5 : 0) + (r() - .5) * .5, v = 90 - row * 13 - j * 2.05 + dv + (pair && k > 9 ? 1.6 : 0) + lean * u % 3 + 6 * Math.cos(u / 21) - 3 + (r() - .5) * .7, [x, z] = at(u, v), robe = dyes[Math.floor(r() * dyes.length)]!;
            b.push([x - .55, 0, z - .55, 1.1, 1.15, 1.1, robe], [x - .36, 1.15, z - .36, .72, .8, .72, r() < .45 ? 'face' : veils[Math.floor(r() * veils.length)]!]);
        }
        slot++;
    }
    return b;
}
export function all(sc: FieldScene) { country(sc, -142, () => true); sc.setCountry([]); sc.setStatics(thousands(), false); }

// ── bread and fish ───────────────────────────────────────────────────
const ROWS = [11.2, .4, -10.8];
export const CLUMPS: Point[] = ROWS.flatMap(v => [-6.4, 0, 6.4].map((u): Point => [u, v]));
/** Who is given bread on each of the six legs of the way. */
export const LEGS = [[0, 3], [1, 4], [2, 5], [8], [7], [6]];
export const aisle = new Road([[-8.9, 5.6], [9.2, 5.6], [9.8, 4.4], [9.8, -3.8], [9.2, -5], [-9.2, -5]]);
/** How far along the way each leg ends. */
export const ENDS = [5.6, 12, 19.4, 33, 39.4, aisle.length];
export function clump(sc: FieldScene, i: number, fed: boolean) { sc.thing('clump' + i, `clump${i}${fed}`, () => [[-1.9, -1.1], [.1, -1.3], [2, -1], [-1, 1.1], [1.1, 1.1]].flatMap(([u, v], k) => shift(seated(i * 5 + k + 3, (i + k) % 2 ? 0 : 3, fed ? 1 : 0), pos(u!, v!))), pos(...CLUMPS[i]!)); }
export function meadow(sc: FieldScene, legs: number) {
    const w = country(sc, -34, (u, v) => Math.abs(u) < 26 && v > -32 && v < 16), r = rng(81);
    for (let j = 0; j < 5; j++) for (let k = 0; k < 22; k++) { if (k % 8 === 7) continue; w.add(...shift(small(j * 22 + k + 5, true), pos((k - 10.5) * 1.75 + r() * .4, -17.4 - j * 3 - (j > 2 ? 1.4 : 0)))); }
    sc.setStatics(w.boxes);
    for (let i = 0; i < CLUMPS.length; i++) clump(sc, i, LEGS.some((l, n) => n < legs && l.includes(i)));
}
/** The disciple with the basket. What is in it grows no less. */
export function bearer(sc: FieldScene, s: number, step = 0) {
    const [u, v] = aisle.at(s), q = v > 5 ? 3 : v < -4.6 ? 0 : 2; person(sc, 'bearer', { ...ANDREW, pose: 'give' }, pos(u, v), q, step);
    sc.thing('bread', 'bread', () => sized(basket(1), .74), up(pos(u + (q === 3 ? .5 : q ? .2 : -.5), v + 1), 1.75));
    const f = s / aisle.length; [[7.6 - 15 * f, 16.2, 0, 1], [-5 + 11 * f, -14.8, 3, 3]].forEach(([x, z, turn, who], i) => { person(sc, 'other' + i, { ...twelve(who!), pose: 'give' }, pos(x!, z!), turn!, step); sc.thing('others' + i, 'bread', () => sized(basket(1), .74), up(pos(x! + (turn ? .5 : -.5), z! + 1), 1.75)); });
}
export const LINE = [1.6, -2.6], SEATS = [-4.9, -2.45, 0, 2.45, 4.9];
export function neighbours(sc: FieldScene, j: number, got: number) { SEATS.forEach((u, k) => { const i = j * 5 + k, n = j ? 4 - k : k, has = n < got ? 2 : 1; sc.thing(`n${i}`, `n${i}${has}`, () => seated([13, 15, 16, 11, 22, 19, 21, 24, 25, 28][i]!, (j ? k < 3 : k < 2) ? 3 : 0, has), pos(u, LINE[j]!)); }); }
/** From hand to hand: along the nearer row to the right, back along the other. */
export const handAt = (j: number, f: number): P3 => pos((j ? -1 : 1) * (-5.3 + 10.6 * f), LINE[j]! + 1, 1.55 + .28 * Math.abs(Math.sin(f * Math.PI * 4)));
export function rows(sc: FieldScene, n: number) {
    const w = country(sc, -30, (u, v) => Math.abs(u) < 20 && v > -24 && v < 6), r = rng(83);
    for (let j = 0; j < 4; j++) for (let k = 0; k < 15; k++) w.add(...shift(j ? small(j * 15 + k, true) : seated(j * 15 + k + 30, k % 2 ? 0 : 3, 2), pos((k - 7) * 2.1 + r() * .5, -7.8 - j * 3.4)));
    for (const [u, v] of [[-5.8, 5.4], [-1.6, 6.2], [3.2, 5.6], [6, 7]] as const) w.grass(...at(u, v)); sc.setStatics(w.boxes);
    neighbours(sc, 0, n > 0 ? 5 : 0); neighbours(sc, 1, n > 1 ? 5 : 0);
    person(sc, 'philip', { ...PHILIP, pose: 'give' }, pos(-7.6, 1), 3);
}
export const platter = (): Box[] => [[-.5, 0, -.4, 1, .1, .8, 'wicker'], ...spin(sized(fish(), 1.15), 0, -.2, .1), ...spin(sized(fish(), 1.15), .06, .24, .1)];
/** Women and children too: four children in front of their people, and as many loaves on the cloth. */
export const KIDS: Point[] = [[-4.8, .6], [-1.6, -.4], [1.6, -.4], [4.8, .6]], loafAt = (i: number): P3 => pos(-3 + i * 2, 6, .12);
export function child(sc: FieldScene, i: number, got: boolean) { sc.thing('kid' + i, `kid${i}${got}`, () => seated([4, 11, 18, 25][i]!, i % 3 ? 0 : 3, got ? 1 : 0), pos(...KIDS[i]!)); }
export function family(sc: FieldScene, got: readonly number[]) {
    const w = country(sc, -30, (u, v) => Math.abs(u) < 20 && v > -24 && v < 10), r = rng(91);
    for (let j = 0; j < 4; j++) for (let k = 0; k < 15; k++) w.add(...shift(j ? small(j * 15 + k + 2, true) : seated(j * 15 + k + 44, k % 2 ? 0 : 3, 1), pos((k - 7) * 2.1 + r() * .5, -8.8 - j * 3.4)));
    [[-6.4, 1], [-3.2, 22], [.2, 7], [3.3, 13]].forEach(([u, i], k) => w.add(...shift(seated(i!, k % 2 ? 0 : 3, 1), pos(u!, -4.4))));
    w.add(...shift([[-1, 0, -1, 2, .05, 2, 'linen']], pos(-3, 6)), ...shift([[-1, 0, -1, 2, .05, 2, 'linen']], pos(-1, 6)), ...shift([[-1, 0, -1, 2, .05, 2, 'linen']], pos(1, 6)), ...shift([[-1, 0, -1, 2, .05, 2, 'linen']], pos(3, 6)));
    sc.setStatics(w.boxes); for (let i = 0; i < 4; i++) child(sc, i, got.includes(i));
}

// ── what was left over ───────────────────────────────────────────────
export const CARRY: Point[][] = [[[-8, -5.4], [-2.7, -6.6], [2.9, -6.6], [8, -5.2]], [[-8, -5.8], [-3.2, -6.8], [3.2, -6.8], [8, -5.8]], [[-7.6, -6], [-2.6, -6.8], [2.8, -6.6], [7.6, -6]]];
const grid = (seed: number, order: number): Point[] => { const r = rng(seed); return Array.from({ length: 12 }, (_, k) => { const j = Math.floor(k / 4), c = (j + order) % 2 ? 3 - k % 4 : k % 4; return [(c - 1.5) * 4.3 + (r() - .5) * 2, 8 - j * 4.4 + (r() - .5) * 1.8]; }); };
export const LEFT: Point[][] = [grid(21, 0), grid(38, 1), grid(53, 0)];
export function litter(sc: FieldScene, t: number, k: number) { const p = LEFT[t]![k]!; sc.thing('bit' + k, 'bit' + (k + t) % 4, () => sized(piece(k + t), 1.5), pos(...p)); }
export function glean(sc: FieldScene, t: number) {
    const w = country(sc, -28, (u, v) => Math.abs(u) < 10.5 && v > -9 && v < 11 || Math.abs(u) < 20 && v < -8, t), r = rng(85 + t);
    for (let j = 0; j < 4; j++) for (let k = 0; k < 15; k++) if ((k + t * 2) % 6) w.add(...shift(small(j * 15 + k + t * 9, true), pos((k - 7) * 2 + r() * .6, -11.6 - j * 2.7)));
    if (t === 1) for (const [u, v, s] of [[-4.6, 1.8, 1], [5.2, 4.6, .9], [.9, -2.4, .8]] as const) w.rock(...at(u, v), s);
    if (t === 2) { for (const [u, v] of [[-9.6, 3], [9.8, 1.6], [-9.2, 9]] as const) w.bush(...at(u, v), .9); w.elah(...at(10.8, -7.6), .8); }
    if (!t) w.elah(...at(-11.4, -9), .9); sc.setStatics(w.clearOf(0).boxes);
    for (let i = 0; i < 4; i++) { person(sc, 'helper' + i, { ...twelve(t * 4 + i) }, pos(CARRY[t]![i]![0], CARRY[t]![i]![1] - 1.7), i % 2 ? 0 : 3); fill(sc, t, i, 0); }
}
export const fill = (sc: FieldScene, t: number, i: number, n: number) => sc.thing('basket' + i, 'basket' + n, () => basket(n / 3, true), pos(...CARRY[t]![i]!));
/** Three cloths left lying on the grass: what is under them, and where they lie. */
export const UNDER = [1, 5, 8] as const;
export const fold = (sc: FieldScene, j: number, f: number) => sc.thing('fold' + j, 'fold' + Math.ceil(f * 5), () => sized(cloth(Math.ceil(f * 5) / 5), .78), up(pos(...LEFT[2]![UNDER[j]!]!), .25 + 2.9 * f));

// ── twelve baskets ───────────────────────────────────────────────────
export const slot = (i: number): P3 => pos(-10.3 + i * 1.872, 2.2 + (i % 2 ? 2 : 0)), SET: P3 = pos(0, 10.6), BRING: P3 = pos(-7, 10.4);
export function setDown(sc: FieldScene, i: number, down: boolean) {
    const p = slot(i), [x, z] = at(-10.3 + i * 1.872, i % 2 ? -1.6 : .1), q = i < 6 ? 3 : 0;
    person(sc, 'd' + i, { ...twelve(i), pose: down ? 'stand' : 'give' }, [x, 0, z], q);
    if (down) sc.thing('full' + i, 'full', () => sized(basket(1, true), .92), p); else sc.thing('full' + i, 'held', () => sized(basket(1, true), .8), [x + (q ? .8 : .1), 1.7, z + (q ? .1 : .8)]);
}
export function line(sc: FieldScene, n: number, glad = false) {
    const w = country(sc, -24, (u, v) => Math.abs(u) < 24 && v > -22 && v < 12, 2), r = rng(87);
    for (let j = 0; j < 5; j++) for (let k = 0; k < 19; k++) w.add(...shift(small(j * 19 + k + 3, false), pos((k - 9) * 1.75 + r() * .7 + (j % 2) * .8, -6.6 - j * 2.9 - r() * .7)));
    w.add(...shift([[-1.9, 0, -1.9, 3.8, .05, 3.8, 'linen'], [-1.7, .05, -1.7, 3.4, .02, 3.4, 'robeBlue'], [-1.4, .07, -1.4, 2.8, .02, 2.8, 'linen']], SET)); sc.setStatics(w.boxes);
    for (let i = 0; i < 12; i++) setDown(sc, i, i < n);
    if (glad) for (const i of [0, 4, 7, 11]) person(sc, 'd' + i, { ...twelve(i), glad: true }, sc.at('d' + i)!, i < 6 ? 3 : 0);
    person(sc, 'boy', { ...BOY, pose: glad ? 'stand' : 'give', glad: true }, pos(glad ? -3.6 : -8.7, 10.2), 3);
    sc.thing('first', 'first', () => meal(.74), glad ? SET : up(BRING, .5));
}
/** What the boy had brought, laid out one by one: five loaves, then two fish. */
export const TALLY = view(8.4, -4.8, 5.8, 44), laidAt = (i: number): P3 => i < 5 ? pos(-6 + i * 3, 2.2, .1) : pos(i === 5 ? -2.6 : 2.6, 8.3, .1);
export function tally(sc: FieldScene) {
    const w = country(sc, -34, (u, v) => Math.abs(u) < 22 && v > -24 && v < 12, 2), r = rng(93);
    for (let j = 0; j < 3; j++) for (let k = 0; k < 15; k++) w.add(...shift(small(j * 15 + k + 3, false), pos((k - 7) * 2.1 + r() * .7, -14 - j * 3)));
    for (let i = 0; i < 12; i++) w.add(...shift(sized(basket(1, true), 1.05), pos(-12.1 + i * 2.2, -5.4 - (i % 2) * 1.9)));
    for (let i = 0; i < 7; i++) w.add(...shift([[-1.5, 0, -1.5, 3, .05, 3, 'linen'], [-1.25, .05, -1.25, 2.5, .02, 2.5, i % 2 ? 'linen@1' : 'tentB']], [laidAt(i)[0], 0, laidAt(i)[2]]));
    sc.setStatics(w.boxes); person(sc, 'boy', { ...BOY, glad: true }, pos(-6.6, -1.9), 3); person(sc, 'andrew', ANDREW, pos(6.4, -2.2), 0);
    for (let i = 0; i < 7; i++) sc.thing('had' + i, i < 5 ? 'loaf' : 'fish', () => sized(i < 5 ? loaf() : fish(), 1.9), laidAt(i));
}
export function cover(sc: FieldScene) {
    const w = country(sc, -17, (u, v) => Math.abs(u) < 19 && v < 10 && v > -16), r = rng(89);
    for (let j = 0; j < 4; j++) for (let k = 0; k < 17; k++) w.add(...shift(j < 2 ? small(j * 17 + k + 2, true) : small(j * 17 + k + 2, true), pos((k - 8) * 1.95 + r() * .5 + (j % 2) * .8, -5 - j * 2.6)));
    w.palm(...at(-12.6, -7), 6.4, 2); sc.setStatics(w.boxes);
    sc.thing('boy', 'coverboy', () => sized(folkBoxes({ ...BOY, pose: 'give', glad: true }, 0), 1.3), pos(-1.3, 2.6));
    sc.thing('meal', 'covermeal', () => meal(.72), pos(-2.5, 4.2, 1.5));
    sc.thing('andrew', 'coverandrew', () => sized(folkBoxes(ANDREW, 0), 1.16), pos(2.6, 1));
    sc.thing('philip', 'coverphilip', () => sized(folkBoxes(PHILIP, 3), 1.1), pos(5.8, -1.2));
    return COVER;
}
