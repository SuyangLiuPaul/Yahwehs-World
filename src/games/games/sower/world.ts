import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { animalBoxes, turn } from '../../engine/figures.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { bits } from '../../field/bits.ts';
import { WEAR, folkBoxes, sheafBoxes, type Folk } from '../../field/people.ts';
import { Wild, sized, spin } from '../../field/wild.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';
export { at, turn as turned };
export type P2 = readonly [number, number];
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const PLAIN = ['#d9d3a0', '#c9c28b', '#bab47b', '#a9a66d'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#b3b692', hillNear: '#98a36d', line: '#7f8a55', mat: 0, margin: 48 };
const MORN: Look = { ...LOOK, sky: ['#8fb4da', '#b4c9dd', '#e3d3cb', '#f4d9b4', '#fbe7bd'] }, DUSK: Look = { ...LOOK, sky: ['#7486b4', '#a893ac', '#dba184', '#f1b670', '#fbd68c'] };
/** One land from early morning to evening: [the ground, the sky over it, how long the shadows are]. */
export type Hour = [Ground, Look, number];
const specks = (a: string, b: string, c: string): [string, number][] => [[a, .02], [b, .006], [c, .002]];
export const HOURS = {
    early: [{ tones: ['#a7a76d', '#9c9d64', '#b3b178'], dry: ['#bda37a', '#b2986f', '#c8af86'], path: ['#d8b68f', '#cca982', '#e3c49e'], specks: specks('#77814f', '#efdcc0', '#c77f52') }, MORN, 1.5],
    morning: [{ tones: ['#a9b166', '#9fa85c', '#b4bb72'], dry: ['#c2b479', '#b8a96c', '#cdc088'], path: ['#dcc096', '#d2b588', '#e5cca6'], specks: specks('#7f8f4c', '#ebe2c4', '#d9a54a') }, LOOK, 1.35],
    noon: [{ tones: ['#cfc07c', '#c5b471', '#dacb8b'], dry: ['#dcc78b', '#d2bc7e', '#e7d49b'], path: ['#eddab0', '#e4cfa3', '#f5e6c2'], specks: specks('#a59654', '#fbf2d2', '#b98a45') }, LOOK, .5],
    wet: [{ tones: ['#6f8550', '#667c49', '#7a905a'], dry: ['#8c7d55', '#82734d', '#978860'], path: ['#9d8662', '#927b58', '#a8916c'], specks: specks('#4f6639', '#b9c3a0', '#8db1b4') }, { ...LOOK, sky: ['#7d93a6', '#92a5b3', '#aab8bf', '#c0c8c4', '#d2d3c4'] }, 1],
    green: [{ tones: ['#8fae57', '#84a34e', '#9bb964'], dry: ['#a7a660', '#9c9b56', '#b3b16c'], path: ['#d3b98d', '#c8ae80', '#dec59c'], specks: specks('#67813f', '#eef0cf', '#cf5f58') }, LOOK, 1],
    gold: [{ tones: ['#bfa75c', '#b59d53', '#cab368'], dry: ['#c9ae66', '#bfa35c', '#d4ba73'], path: ['#e0bf8a', '#d5b37e', '#eacb99'], specks: specks('#8d8445', '#f2e3b6', '#d9893f') }, LOOK, 1.3],
    evening: [{ tones: ['#b39a5c', '#a98f52', '#bda768'], dry: ['#c49a66', '#b98e5b', '#cfa873'], path: ['#dcae7e', '#d1a272', '#e6bd90'], specks: specks('#8a7c42', '#ecd3a8', '#d9893f') }, DUSK, 1.55],
} satisfies Record<string, Hour>;
export const view = (u0: number, u1: number, y0: number, y1: number, max = 30): Subject => ({ u: [u0, u1], y: [y0, y1], max });

// ── who ────────────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    /** the seed bag at the hip: a wide mouth with the seed in it, and the strap over the shoulder */
    seedbag: { body: [[-.72, 1.2, .4, .98, .86, .46, 'tentB'], [-.78, 1.98, .36, 1.1, .16, .56, 'hide'], [-.66, 2.06, .44, .86, .14, .42, 'hay@1'], [.2, 2.16, .44, .22, .26, .08, 'hide'], [.34, 2.4, .44, .22, .3, .08, 'hide'], [.44, 2.66, -.1, .18, .2, .56, 'hide']] },
    belt: { body: [[-.6, 1.98, -.48, 1.2, .24, .96, 'hide@-1']] },
} satisfies typeof WEAR);
export const MAN: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'linen', beard: true, wear: ['seedbag'] }, REAPER: Folk = { ...MAN, wear: ['belt'] };
export const HELPERS: Folk[] = [{ dress: 'long', robe: 'robeRed', cloth: 'tentB' }, { dress: 'tunic', robe: 'robeGreen', cloth: 'camel', beard: true, wear: ['belt'] }];
/** Two oxen under one yoke, a light wooden plough with an iron point, and the man at its handle. The point of the plough stands at the middle; they go towards -x. `drag`: a beam with boughs, drawn flat over the sown ground. */
export function team(step: number, drag = false, man = true): Box[] {
    const b: Box[] = [], ox = (z: number, s: number) => { const q = sized(animalBoxes('ox', s ? 1 : 0, false, true), .82).map(x => [...x] as Box); let n = 0; if (s) for (const p of q) if (p[1] === 0 && p[4] > .4 && n < 4) { p[0] += (n % 3 ? 1 : -1) * (s === 1 ? .22 : -.22); n++; } return spin(q, -5, z); };
    b.push(...ox(-1.25, step), ...ox(1.25, step ? 3 - step : 0), [-7.1, 2.55, -2.1, .34, .32, 4.2, 'beam'], [-7.16, 2.1, -1.5, .2, .6, .2, 'trunk'], [-7.16, 2.1, 1.3, .2, .6, .2, 'trunk']);
    for (let i = 0; i < 12; i++) b.push([-6.9 + i * .56, 2.5 - i * .17, -.1, .62, .2, .2, i % 3 ? 'trunk' : 'beam']);   // the long beam from the yoke
    if (drag) { b.push([-.3, .3, -4.4, .5, .4, 8.8, 'beam']); for (let i = 0; i < 15; i++) b.push([.1, .05, -4.3 + i * .6, 1.2 + (i * 7 % 4) * .3, .34, .34, i % 3 ? 'leafD' : 'trunk'], [.9, .1, -4.2 + i * .6, .6, .22, .22, 'acacia']); }
    else b.push([-.5, -.05, -.16, .9, .3, .32, 'iron'], [-.1, .1, -.18, 1.1, .36, .36, 'trunk'], [.8, .3, -.12, .26, 1.3, .24, 'trunk'], [1, 1.4, -.12, .26, .7, .24, 'trunk'], [.95, 2, -.45, .3, .2, .9, 'beam']);
    if (man) b.push(...spin(folkBoxes({ ...REAPER, pose: 'give' }, 1, step), 2.1, 0), [1.4, 2.1, 1.0, .14, .14, .14, 'trunk'], ...Array.from({ length: 7 }, (_, i): Box => [1.3 - i * .46, 2.3 + i * .13, .96, .5, .13, .13, 'trunk']));
    return b;
}
/** A bird as large as the game needs it: 0 standing, 1 wings up, 2 wings level, 3 with its bill to the ground. They face -x. */
export function bird(pose: number, kind = 0): Box[] {
    const k = kind ? 'hide' : 'charcoal', d = kind ? 'beam' : 'post', air = pose === 1 || pose === 2, y = air ? 0 : .34;
    const b: Box[] = [[-.5, y, -.3, 1.05, .56, .6, k], [.5, y + .18, -.22, .62, .2, .44, d], [1, y + .24, -.16, .3, .14, .32, d], [-.38, y - .06, -.22, .7, .1, .44, kind ? 'camel' : 'goatHair']];
    if (pose === 3) b.push([-.92, .1, -.2, .5, .44, .4, k], [-1.1, .02, -.08, .26, .16, .16, 'logEnd'], [-.8, .36, .18, .12, .12, .06, 'wool']);
    else b.push([-.86, y + .4, -.2, .5, .46, .4, k], [-1.14, y + .5, -.08, .3, .14, .16, 'logEnd'], [-.76, y + .62, .18, .12, .12, .06, 'wool']);
    if (air) for (const s of [-1, 1]) { const w = pose === 1 ? [[.3, .5], [.75, .95], [1.1, 1.4]] : [[.3, .42], [.9, .36], [1.5, .24]]; for (const [z, h] of w) b.push([-.36 + z! * .1, y + h!, s > 0 ? z! : -z! - .6, .78 - z! * .2, .14, .62, z! > 1 ? d : k]); }
    else b.push([-.36, y + .2, .28, .9, .32, .1, d], [-.36, y + .2, -.38, .9, .32, .1, d], [-.1, 0, -.2, .1, .36, .1, 'logEnd'], [-.1, 0, .12, .1, .36, .1, 'logEnd']);
    return b;
}
export const birdAt = (pose: number, kind: number, q: number) => turn(bird(pose, kind), q);

// ── seed and grain ─────────────────────────────────────────────────────────
/** A handful, and the same seed as it opens out in the air: `k` from 0 to 6. What lies on the ground (`lie`) is the widest; `left` of them remain. */
export function seeds(k: number, seed = 1, lie = false, left = 99): Box[] {
    const r = rng(seed * 7 + 1), R = .3 + k * .34, b: Box[] = [];
    for (let i = 0; i < 20; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R, y = lie ? .12 : r() * (.5 + k * .1), c = r(); if (i < left) b.push([Math.cos(a) * d * 1.15 - .13, y, Math.sin(a) * d - .11, .28, .2, .24, c > .6 ? 'hay@1' : c > .25 ? 'hay' : 'logEnd']); }
    return b.length ? b : [[0, -.3, 0, .01, .01, .01, 'hay']];
}
export const handful = (): Box[] => [[-.62, 0, -.56, 1.24, .22, 1.12, 'skin'], [-.5, .2, -.46, 1, .26, .92, 'hay'], [-.34, .44, -.3, .68, .22, .6, 'hay@1'], [-.16, .62, -.12, .32, .14, .26, 'logEnd']];
/** One plant. `g`: 1 just up, 2 green blades, 3 tall with a green ear, 4 ripe; between them it grows. `lean` is the wind. */
export function plant(x: number, z: number, g: number, lean: number, n: number, y = 0): Box[] {
    if (g < .15) return []; const b: Box[] = [], ripe = g > 3.45, h = g < 1 ? .5 * g : g < 2 ? .5 + (g - 1) * .7 : g < 3 ? 1.2 + (g - 2) * .9 : 2.1 + (n - .5) * .3, k = ripe ? n > .6 ? 'hay@1' : n > .25 ? 'hay' : 'hay@-1' : g > 3 ? 'leafBL' : n > .5 ? 'leafL' : 'leaf', w = .22;
    if (g < 1.4) return [[x - .2, y, z, .16, h, .2, 'leafL'], [x + .06, y, z + .04, .16, h * .8, .2, 'leafBL']];
    const a = h * .55; b.push([x, y, z, w, a, w, ripe ? 'hay@-1' : 'leaf'], [x + lean * .4, y + a, z, w, h - a, w, k], [x - .26, y, z + .2, .2, h * .62, .2, k], [x + .24, y, z - .14, .2, h * .74, .2, k]);
    if (g > 2) { const e = Math.min(1, g - 2); b.push([x + .2, y + h * .3, z + .12, .42, .12, .16, k], [x + lean - .05, y + h - .08, z - .04, .32, .62 * e, .32, ripe ? 'logEnd' : 'leafBL'], [x - .3 + lean * .7, y + h * .74, z + .18, .28, .5 * e, .28, ripe ? 'hay@1' : 'leafL']); if (ripe) b.push([x + lean * 1.7, y + h + .34, z, .2, .28, .2, 'hay@1']); }
    return b;
}
/** The field of the good soil: fourteen cubits by eleven, in rows. */
export const X0 = -7.4, X1 = 7.4, ROWS = [-5.2, -4.1, -3, -1.9, -.8, .3, 1.4, 2.5, 3.6];
export function standing(g: number, phase: number, keep: (x: number, z: number) => boolean = () => true): Box[] {
    const b: Box[] = [], r = rng(31);
    ROWS.forEach((z, j) => { for (let x = X0 + .2; x < X1 - .2; x += .74) { const n = r(), m = r(); if (!keep(x, z)) continue; b.push(...plant(x + n * .2, z + (m - .5) * .5, Math.max(0, g - (g < 2 ? m * .35 : 0)), g < 1.6 ? 0 : Math.sin(phase * Math.PI / 2 + x * .55 + j * .5) * .22 + .08, n)); } });
    return b.length ? b : [[0, -.3, 0, .01, .01, .01, 'hay']];
}
/** Turned earth along x: open (a dark trench between two rows of clods) or covered again. */
export function furrow(x0: number, x1: number, z: number, covered = false, seed = 1): Box[] {
    const b: Box[] = [], r = rng(seed * 13 + 5); for (let x = X0; x < X1 - .1; x += .74) { const a = [r(), r(), r(), r()]; if (x < x0 - .1 || x > x1) continue;
if (covered) { for (let q = 0; q < 5; q++) { const t = r(), m = r(); b.push([x + m * .12, .05, z - 1.1 + q * .44, .7, .14 + (q % 2) * .1 + t * .12, .42, t > .66 ? 'roof@1' : t > .25 ? 'roof' : 'cedar']); if (m > .86) b.push([x + .2, .26, z - 1 + q * .44, .26, .16, .26, 'cedar@1']); } continue; }
        b.push([x, .04, z - .46, .76, .06, .92, 'pitchSeam']);
        for (const s of [-1, 1]) { const t = s < 0 ? a[0]! : a[1]!; b.push([x + t * .1, .04, z + s * .78 - .36, .66 + t * .2, .36 + t * .34, .72, t > .62 ? 'roof@1' : t > .3 ? 'roof' : 'pitch'], [x + .2, .04, z + s * 1.24 - .2, .5, .16 + t * .16, .4, 'cedar']); }
        if (a[2]! > .6) b.push([x + .2, .1, z - .2, .3, .2, .3, 'roof']); }
    return b.length ? b : [[0, -.3, 0, .01, .01, .01, 'hay']];
}
export const FURROWS = [-4.1, -.8, 2.5] as const;
type Soil = 'stubble' | 'tilled' | 'cut' | 'swept';
const soil = (l: Wild, kind: Soil, seed = 4) => {
    const r = rng(seed); l.add([X0 - .6, 0, ROWS[0]! - 1.1, X1 - X0 + 1.2, .06, 11, kind === 'stubble' ? 'cedar@1' : kind === 'cut' ? 'camel@-1' : kind === 'swept' ? 'hide@1' : 'roof']);
    for (let i = 0; i < (kind === 'tilled' ? 120 : 210); i++) { const x = X0 - .3 + r() * (X1 - X0 + .4), z = ROWS[0]! - .8 + r() * 10.2, n = r();
        if (kind === 'swept') l.add([x, .05, z, .5 + n * .6, .03, .2 + n * .4, n > .5 ? 'camel' : 'logEnd@-1']);
        else if (kind === 'tilled') l.add([x, .05, z, .3 + n * .5, .1 + n * .16, .3 + n * .3, n > .6 ? 'roof@1' : n > .3 ? 'cedar' : 'pitch']);
        else if (n > .3) l.add([x, .05, z, .22, .24 + n * .22, .22, n > .8 ? 'hay@1' : 'hay@-1']); else if (kind === 'stubble' && n < .08) l.grass(x, z); else l.add([x, .05, z, .4, .12, .36, 'cedar']); }
    l.clearOf(0);
};

// ── the land round about ───────────────────────────────────────────────────
class Vale extends Wild {
    /** A wall of loose field stones, two courses, no stone like the next. */
    dyke(x: number, z: number, n: number, along: 'x' | 'z', seed = 1) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = r(), b = r(), o = i * 1.1; const p = along === 'x' ? [x + o, z + a * .3] : [x + a * .3, z + o]; this.add([p[0]!, 0, p[1]!, 1.06, .55 + a * .25, 1, a > .5 ? 'stoneL' : 'ashlar@-1'], [p[0]! + .1 + b * .2, .5 + a * .25, p[1]! + .12, .8, .35 + b * .3, .74, b > .5 ? 'ashlar' : 'stoneL']); } return this; }
    /** A watchtower of field stones with a booth of boughs on it. */
    tower(x: number, z: number) { for (let i = 0; i < 4; i++) this.add([x - 2 + i * .12, i * 1.3, z - 2 + i * .12, 4 - i * .24, 1.34, 4 - i * .24, i % 2 ? 'ashlar' : 'ashlar@-1']); this.add([x - .5, 0, z + 1.98, 1.1, 2.2, .1, 'gap'], [x + 1.98, 3, z - .3, .1, .9, .7, 'gap']); for (const [a, b] of [[-1.5, -1.5], [1.2, -1.5], [-1.5, 1.2], [1.2, 1.2]]) this.add([x + a!, 5.2, z + b!, .3, 1.7, .3, 'trunk']); this.add([x - 1.9, 6.8, z - 1.9, 3.8, .4, 3.8, 'leafD'], [x - 1.5, 7.2, z - 1.6, 2.8, .3, 3, 'acacia']); return this; }
}
let land: Box[] | undefined;
/** Terraced hills with olives, a farmyard, a watchtower and the neighbours' strips. Everything nearer than `v` -11 belongs to the stage. */
export function country(): Box[] {
    if (land) return land; const l = new Vale(), r = rng(21);
    l.hills(-88, 88, -84, -27, (u, v) => { const h = Math.min(15, (-v - 27) * .42) * (.5 + Math.abs(Math.sin(u * .06 + .8)) * .75); return Math.floor(h / 1.6) * 1.6; }, { cell: 3, keys: ['acacia@1', 'acacia', 'leafB', 'hide@1'], rock: 'ashlar@-1' });
    for (const [u, v] of [[-21, -36], [-9, -40], [3, -34], [14, -42], [27, -36], [-34, -34], [39, -40]] as const) { const [x, z] = at(u, v); const n = l.boxes.length; l.olive(x, z, 1 + r() * .3); const y = l.top(x + 3, z + 3) * .9; for (const b of l.boxes.slice(n)) b[1] += y; }
    { const [x, z] = at(15, -21); l.house(x - 4, z - 3, 7, 4.4, 5.4, 'ashlar', 'robeOchre').house(x - 11, z - 1.6, 5.6, 3.6, 4.6, 'ashlar@-1'); l.dyke(x - 11, z + 7, 17, 'x', 3); l.jar(x + 4.4, z + 3); l.hay(x - 4, z + 4); }
    l.tower(...at(-15, -22));
    for (const [u, v, w, d, k, s] of [[-4, -19, 15, 7, 'green', 3], [-31, -12, 13, 11, 'bare', 4], [34, -7, 13, 12, 'green', 5], [-34, 14, 12, 12, 'bare', 6], [36, 20, 12, 12, 'bare', 7]] as const) { const [x, z] = at(u, v); l.crop(x - w / 2, z - d / 2, x + w / 2, z + d / 2, k, s); }
    l.scatter(6, 120, 60, -12, 62, (u, v) => Math.abs(u) < 17 && v < 26, .12); land = l.clearOf(0).boxes; return land;
}
export const PLAINLY = (): number[][][] => [[[-70, 10], [70, 10]]];

// ── 1 the path ─────────────────────────────────────────────────────────────
export const THROWS: readonly P2[] = [[-4.4, 1.5], [1, 1.5], [6.4, 1.5]], STANDS: readonly P2[] = [[-7.2, 3.6], [-1.8, 3.6], [3.6, 3.6]], COMES: readonly P2[] = [[5.2, 3.5], [-1, 3.5], STANDS[0]!];
export const PATH_VIEW = view(-9.6, 9.2, -8.6, 6.2), PATH_CLOSE = view(-5.6, 4.6, -5, 3);
export const PATH_WAY = [[[-70, 2.6], [70, 2.6]]];
export function wayside(): Box[] {
    const l = new Vale(), r = rng(8);
    // the field: bare furrows up to the path's edge, ready for seed
    l.add([-16, 0, -12, 32, .05, 11.9, 'cedar']); for (let z = -11.4; z < -.6; z += 1.8) for (let x = -15.6; x < 15.6; x += .9) { const a = r(), b = r(); l.add([x, .04, z - .4, .94, .26 + a * .2, .8, a > .55 ? 'roof@1' : a > .2 ? 'roof' : 'cedar'], [x + b * .3, .04, z + .44, .7, .05, .7, 'pitch']); if (b > .82) l.add([x + .2, .2, z + .5, .4, .24, .36, 'cedar@1']); }
    // the path, trodden flat, worn darker down its middle; stones along its verge
    for (let x = -27; x < 27; x += 1.1) { const a = r(), b = r(); l.add([x, 0, .7 + a * .2, 1.14, .07, 3.9 + b * .3, a > .5 ? 'camel@1' : 'camel'], [x + .1, .07, 2.1 + b * .3, 1.06, .03, 1.1, 'logEnd@-1']); if (a > .7) l.add([x, .05, .2, .5 + a * .3, .3, .44, 'stoneL']); if (b > .6) l.add([x + .3, 0, 5.1, .7, .3 + b * .3, .5, a > .5 ? 'stone' : 'stoneL']); }
    for (let i = 0; i < 46; i++) { const x = -17 + r() * 34, z = 6 + r() * 11; if (r() > .25) l.grass(x, z); else l.bush(x, z, .3 + r() * .4); }
    bits(l, [['stone', -8.4, 12, .7], ['bush', 3.6, 15.6, .8], ['stone', 9.4, 15, .8]]); l.olive(...at(-12.4, 7), 1.1); return l.clearOf(0).boxes;
}
// ── 2 the rock ─────────────────────────────────────────────────────────────
export const LEDGE = 1.9;
export const ROCK_VIEW = view(-9.6, 9.6, -6.8, 7.8);
export const SPROUTS: readonly P2[] = [[-5.6, 2], [-3, 2.4], [-.2, 2.2], [2.6, 2.4], [5.6, 2], [-4.4, -.4], [-1.6, -.2], [1.4, -.4], [4.4, -.2]], PLUCK = [1, 3, 7] as const, BARE: P2 = [5.4, -3.2];
export function ledge(): Box[] {
    const l = new Vale(), r = rng(17), x0 = -7.6, x1 = 7.6, z0 = -5.4, z1 = 3.8;
    l.add([x0, 0, z0, x1 - x0, LEDGE - .42, z1 - z0, 'stone']);
    // the cut side: two courses of bare rock, no two stones alike, and the thin soil lying on them
    for (let y = 0, row = 0; row < 2; row++, y += .76) { for (let x = x0; x < x1 - .1;) { const w = Math.min(x1 - x, 1.2 + r() * 1.8), k = r(); l.add([x, y, z1 - .2, w - .08, .7, .3 + k * .34, k > .6 ? 'stoneL' : k > .3 ? 'ashlar@-1' : 'stone@1']); x += w; } for (let z = z0; z < z1 - .1;) { const w = Math.min(z1 - z, 1.2 + r() * 1.6), k = r(); l.add([x1 - .2, y, z, .3 + k * .34, .7, w - .08, k > .6 ? 'stoneL' : k > .3 ? 'ashlar@-1' : 'stone@1']); z += w; } }
    for (let x = x0; x < x1 - .05; x += .76) for (let z = z0; z < z1 - .05; z += .92) { const a = r(); if (Math.hypot(x + .4 - BARE[0], z + .4 - BARE[1]) < 1.3) { l.add([x, LEDGE - .44, z, .78, .12 + a * .1, .94, a > .5 ? 'stoneL' : 'ashlar@-1']); continue; } l.add([x, LEDGE - .42, z, .78, .36 + a * .1, .94, a > .6 ? 'cedar@1' : a > .2 ? 'cedar' : 'roof@1']); }
    for (const [x, z, s] of [[-6.4, -4.2, .9], [-2.6, -4.6, .6], [6.9, .9, .42], [-7, 1, .5], [1, -4.4, .7]] as const) l.add(...spin(sized([[-1, 0, -.8, 2, 1, 1.6, 'stone'], [-.6, 1, -.5, 1.2, .5, 1, 'stoneL']], s), x, z, LEDGE - .06));
    for (let i = 0; i < 9; i++) l.grass(x0 + .4 + r() * 14, z0 + .3 + r() * 1.2, LEDGE);
    for (let i = 0; i < 34; i++) { const [x, z] = at(r() * 30 - 15, 7.4 + r() * 10), k = r(); if (k > .5) l.rock(x, z, .25 + r() * .5); else if (k > .2) l.grass(x, z); else l.bush(x, z, .4); }
    l.olive(...at(11.5, -7), 1.1); l.rock(...at(-11, 1), 1.4); return l.clearOf(0).boxes;
}
/** Soil that is brushed off the rock: `n` from 4 down to nothing. */
export const crumbs = (n: number): Box[] => { const r = rng(6), b: Box[] = []; for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.25, k = r(); if (i < n * 8.5) b.push([Math.cos(a) * d - .3, 0, Math.sin(a) * d - .3, .6, .24 + k * .2, .56, k > .6 ? 'cedar@1' : k > .25 ? 'cedar' : 'roof@1']); } return b.length ? b : [[0, -.3, 0, .01, .01, .01, 'stone']]; };
/** One seedling: `up` how far it has sprung (0 to 1), `dry` how far it has withered (0 to 1). Pulled up it shows its root, a thread. */
export function seedling(up: number, dry: number, root = false): Box[] {
    const k = dry > .66 ? 'hay' : dry > .33 ? 'leafBL' : 'leafL', d = dry > .66 ? 'hay@-1' : dry > .33 ? 'hay' : 'leafBL', b: Box[] = [];
    if (up > .03) { const H = .9 * up; b.push([-.08, 0, -.08, .18, H * (1 - dry * .2), .18, k]);
        // four narrow blades that arch outwards; dry, they hang over like a broken straw
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5, L = (.5 + (i * 3 % 4) * .1) * up, T = (1.2 + (i * 5 % 3) * .3) * up; let y0 = H * .4; for (let s = 1; s <= 5; s++) { const t = s / 5, green = H * .35 + t * T * (1 - .3 * t), droop = H * .9 + .9 * t * (1 - t) - t * t * (.5 + i % 2 * .2), y = green + (Math.max(.04, droop) - green) * dry, r = t * t * L * (1 - dry) + dry * t * (.5 + i % 2 * .16); b.push([Math.cos(a) * r - .07, Math.min(y, y0), Math.sin(a) * r - .07, .15, Math.abs(y - y0) + .1, .15, s > 3 ? d : k]); y0 = y; } } }
    if (root) b.push([-.08, -.46, -.08, .18, .5, .18, 'wool'], [-.3, -.3, -.06, .24, .14, .14, 'wool'], [.08, -.2, -.06, .24, .14, .14, 'wool']);
    return b.length ? b : [[0, -.3, 0, .01, .01, .01, 'leaf']];
}
/** The sun as the player holds it: a round ball with short rays all about it, in the plane of the picture. */
export function sun(hot = 0): Box[] {
    const b: Box[] = [], S = Math.SQRT1_2, k = hot > .6 ? 'flame' : 'gold@1', e = hot > .6 ? 'fire' : 'flame';
    for (let i = -4; i <= 4; i++) { const y = i * .33, R = Math.sqrt(1.56 * 1.56 - y * y) * .86; for (const [p, q] of [[1, .42], [.9, .7], [.7, .9], [.42, 1]] as const) b.push([-R * p, y - .17, -R * q, 2 * R * p, .34, 2 * R * q, Math.abs(i) > 3 ? e : k]); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, n = hot > .35 && i % 2 === 0 ? 3 : 2; for (let j = 0; j < n; j++) { const u = Math.cos(a) * (2 + j * .34), y = Math.sin(a) * (2.3 + j * .4), s = .34 - j * .06; b.push([u * S - s / 2, y - s / 2, -u * S - s / 2, s, s, s, j ? e : 'gold']); } }
    return b;
}
// ── 3 the thorns ───────────────────────────────────────────────────────────
export const THORN_VIEW = view(-9.4, 9.4, -7.4, 6.4);
export const GAPS: readonly P2[] = [at(-5.4, 1.4), at(.2, 4), at(5.8, 1.4)];
/** A thistle: spiny leaves on a ribbed stem and purple heads. `h` its size, `lean` cubits that its top is drawn to the right of the eye, `n` its own shape. */
export function thistle(h: number, lean = 0, n = 1): Box[] {
    const b: Box[] = [], r = rng(n * 19 + 3), S = Math.SQRT1_2, H = 2.9 * h, put = (x: number, y: number, z: number, w: number, hh: number, d: number, k: string) => { const t = y / 2.9, o = lean * t * t * S / Math.max(.4, h); b.push([x + o, y * (1 - Math.abs(lean) * .05), z - o, w, hh, d, k]); };
    for (let s = 0; s < 4; s++) { const a = s * 1.57 + r() * .9, rr = .1 + r() * .2, tall = H * (.68 + r() * .32), sx = Math.cos(a), sz = Math.sin(a), n2 = Math.max(3, Math.round(tall / .42));
        for (let i = 0; i < n2; i++) { const t = i / n2, d = rr + t * .95 * h, y = t * tall, x = sx * d, z = sz * d; put(x - .11, y, z - .11, .22, tall / n2 + .05, .22, i % 2 ? 'acacia@-1' : 'robeGreen');
            if (i % 2 === 1 || i === 0) { const L = (.95 - t * .5) * h, q = i % 4 < 2; for (const e of [-1, 1]) { const lx = q ? e * L : 0, lz = q ? 0 : e * L; put(x + Math.min(0, lx) - (q ? 0 : .14), y + .1, z + Math.min(0, lz) - (q ? .14 : 0), q ? L : .28, .16, q ? .28 : L, e > 0 ? 'acacia@1' : 'acacia'); put(x + lx - .08, y + .18, z + lz - .08, .17, .26, .17, 'tentB'); put(x + lx * .55 - .07, y + .24, z + lz * .55 - .07, .15, .2, .15, 'leafBL'); } } }
        const hx = sx * (rr + .95 * h), hz = sz * (rr + .95 * h), q = Math.min(1, h * 1.2); put(hx - .26 * q, tall, hz - .26 * q, .52 * q, .4 * q, .52 * q, 'acacia'); if (h > .5) { put(hx - .3 * q, tall + .36 * q, hz - .3 * q, .6 * q, .28 * q, .6 * q, 'purple'); put(hx - .16 * q, tall + .6 * q, hz - .16 * q, .32 * q, .18 * q, .32 * q, 'purple@1'); } }
    return b;
}
/** The thorns that close in on the three young plants: behind and beside, and one in front of each. */
export const BRAKE: readonly (readonly [number, number, number])[] = [[-7.6, .4, .95], [-3.2, -.6, 1], [-2.4, 3.4, .8], [2.6, 3.2, .85], [3.4, -.6, 1], [8, .2, 1], [-.2, .6, .9]];
export const FRONTS: readonly P2[] = [at(-5.2, 3.5), at(.4, 6.1), at(6, 3.5)];
export const brake = (g: number): Box[] => BRAKE.flatMap(([u, v, s], i) => spin(thistle(s * g, 0, i + 2), ...at(u, v)));
/** A grain plant among thorns: it comes up, and then goes pale, thin and without an ear. `f` from 0 to 1. */
export function choked(f: number): Box[] {
    if (f <= 0) return [[0, -.3, 0, .01, .01, .01, 'leaf']]; const h = Math.min(1.7, f * 2.6), pale = f > .85 ? 'hay@1' : f > .68 ? 'hay' : 'leafBL', dark = f > .85 ? 'hay@-1' : f > .68 ? 'leafBL' : 'leafL', o = Math.max(0, f - .5) * 1.1;
    return [[-.11, 0, -.11, .22, h * .6, .22, dark], [-.11 + o * .4, h * .55, -.11 - o * .4, .2, h * .45, .2, pale], [-.5, h * .34, -.05, .44, .17, .18, pale], [.1, h * .2, .04, .5, .17, .18, pale], [-.11 + o, h * (1 - o * .3), -.11 - o, .18, .3, .18, pale], [-.56, h * .34 - o * .3, -.05, .17, .3, .17, pale], [.54, h * .2 - .1, .04, .17, .26, .17, dark]];
}
export function thornland(): Box[] {
    const l = new Vale(), r = rng(29); const [cx, cz] = at(0, 2.4); 
    for (let i = 0; i < 210; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 10.5, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, k = r(); if (k > .5 && GAPS.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.5)) continue; if (k > .38 && k < .5) { l.add([x - .5, 0, z - .4, 1 + k, .05, .9, 'cedar'], [x, 0, z + .3, .9, .05, .7, 'hide@1']); continue; } if (k > .5) l.grass(x, z, .02, k > .8 ? 'leafBL' : 'leafL'); else l.add([x, .04, z, .5, .12, .44, k > .25 ? 'cedar' : 'hide@1']); }
    for (const [x, z] of GAPS) for (let i = 0; i < 9; i++) l.add([x - 1.3 + (i % 3) * .85 + r() * .15, .02, z - 1.2 + Math.floor(i / 3) * .85, .9, .06 + r() * .1, .86, i % 2 ? 'roof' : 'cedar']);
    for (let i = 0; i < 15; i++) { const u = -14 + i * 2 + r(), v = -6.4 - r() * 3 - (i % 2) * 1.8; l.add(...spin(thistle(.8 + r() * .4, 0, i + 20), ...at(u, v))); }
    for (const [u, v, s] of [[-10.6, 8, .8], [10.8, 8.6, .9], [-11.4, 2.6, 1], [12, 2.4, 1], [-8.2, 13, .5], [7.4, 13.6, .5]] as const) l.add(...spin(thistle(s, 0, Math.round(u) + 60), ...at(u, v)));
    return l.clearOf(0).boxes;
}
// ── 4 the good soil ────────────────────────────────────────────────────────
export const SOIL_VIEW = view(-12, 12, -8, 8.4), PLOT_VIEW = view(-9.8, 9.8, -7.4, 8.4);
export const SOWN: readonly P2[] = FURROWS.flatMap(z => [-6, -3.6, -1.2, 1.2, 3.6, 6].map(x => [x, z] as const));
export function goodfield(kind: Soil): Box[] {
    const l = new Vale(), r = rng(13); soil(l, kind);
    l.dyke(-12, -9.4, 25, 'x', 5); l.olive(...at(-13.4, -4.4), 1.15); l.olive(...at(13.6, 6), 1);
    for (let i = 0; i < 40; i++) { const x = -14 + r() * 28, z = 6.6 + r() * 7; if (kind === 'cut' && Math.hypot(x - 5.7, z - 5.1) < 4) continue; if (r() > .2) l.grass(x, z); else l.rock(x, z, .25 + r() * .25); }
    for (let i = 0; i < 16; i++) l.grass(-13 + r() * 26, -8.4 + r() * 1.4);
    return l.clearOf(0).boxes;
}
export const seedRow = (on: readonly number[]): Box[] => on.flatMap(i => seeds(3, i + 3, true, 11).map(([x, y, z, w, h, d, k]): Box => [x + SOWN[i]![0], y, z * .42 + SOWN[i]![1], w, h, d, k])).concat([[0, -.3, 0, .01, .01, .01, 'hay']]);
/** A rain cloud: round heaps on one flat dark foot, and the first drops under it. */
export function cloud(): Box[] {
    const b: Box[] = [], S = Math.SQRT1_2;
    for (const [u, r, d] of [[-3.1, 1.15, 0], [-1.5, 1.8, .5], [.5, 2.15, 0], [2.3, 1.55, .5], [3.5, .95, 0]] as const) for (let y = 0; y < r - .1; y += .36) { const R = Math.sqrt(r * r - y * y) * .9, k = y < .3 ? 'robeGrey' : y < .7 ? 'robeGrey@1' : y > r - .8 ? 'wool' : 'wool@-1'; for (const [p, q] of [[1, .5], [.8, .8], [.5, 1]] as const) b.push([u * S + d - R * p, y, -u * S + d - R * q, 2 * R * p, .37, 2 * R * q, k]); }
    for (let i = 0; i < 11; i++) { const u = -3.4 + i * .66; b.push([u * S - .07, -.7 - (i * 5 % 3) * .34, -u * S - .07, .14, .5, .14, 'blue@1']); }
    return b;
}
// ── 5 the harvest ──────────────────────────────────────────────────────────
/** What the sickle takes at one stroke. */
export const CLUMPS: readonly P2[] = [2.5, -.8, -4.1].flatMap((z, j) => [-6, -3, 0, 3, 6].map(x => [j % 2 ? -x : x, z] as const));
const near = (x: number, z: number) => { let best = 0, d0 = 1e9; CLUMPS.forEach((c, i) => { const d = Math.abs(c[0] - x) + Math.abs(c[1] - z) * 1.01; if (d < d0) { d0 = d; best = i; } }); return best; };
export const reaped = (left: readonly boolean[], phase: number): Box[] => [...standing(4, phase, (x, z) => left[near(x, z)]!), ...CLUMPS.flatMap(([x, z], i) => left[i] ? [] : swath(i).map(([a, b, c, w, h, d, k]): Box => [a + x, b, c + z, w, h, d, k]))];
/** Cut stalks lying as they fell. */
export const swath = (n: number): Box[] => { const r = rng(n + 40), b: Box[] = []; for (let i = 0; i < 9; i++) { const z = -1 + i * .25 + r() * .1, x = -1.1 + r() * .4, y = .08 + (i % 3) * .13; b.push([x, y, z, 1.7, .15, .2, i % 3 ? 'hay' : 'hay@1'], [x + 1.66, y, z - .04, .5, .22, .26, i % 2 ? 'logEnd' : 'hay@1']); } return b; };
export const SHEAVES: readonly P2[] = [at(-5, 2.6), at(0, 5.6), at(5, 2.6)], BIND_VIEW = view(-8, 8, -6.4, 5.4, 34);
/** An armful not yet tied, and the cord going round it: `f` from 0 to 1. */
export function binding(f: number): Box[] {
    const s = 1.24, loose = 1 - f, b = sheafBoxes('hay@-1', s).map(([x, y, z, w, h, d, k]): Box => { const e = 1 + loose * .34; return [x * e, y, z * e, w, h, d, k]; });
    const n = Math.round(f * 24), R = .66 + loose * .24; for (let i = 0; i < n; i++) { const a = Math.PI * .25 + i / 24 * Math.PI * 4, y = 1.2 + i * .014; b.push([Math.cos(a) * R - .15, y, Math.sin(a) * R - .15, .3, .24, .3, i % 2 ? 'scarlet' : 'robeRed']); }
    if (f >= 1) b.push([.5, 1.24, .5, .34, .34, .34, 'scarlet@1']); return b;
}
export const COUNTS = [100, 60, 30] as const, MATS: readonly P2[] = [at(-6.1, .6), at(.1, 6), at(6.3, .6)], COUNT_VIEW = view(-10, 10.2, -7.4, 6.2);
/** What grew from one seed: several stalks from one foot, their ears full until they are rubbed out. */
export const oneSeed = (n: number, left: number): Box[] => { const b: Box[] = [[-.5, 0, -.5, 1, .2, 1, 'roof']], k = [5, 4, 3][n]!; for (let i = 0; i < k; i++) { const a = i * 6.28 / k + .5, x = Math.cos(a) * .8, z = Math.sin(a) * .8; b.push([x * .2 - .1, .1, z * .2 - .1, .22, 1, .22, 'hay@-1'], [x * .6 - .1, 1, z * .6 - .1, .22, .9, .22, 'hay'], [x - .1, 1.7, z - .1, .22, .3, .22, 'hay@1']); const e = i < Math.ceil(left * k); b.push(e ? [x - .22, 1.95, z - .22, .44, .95, .44, 'logEnd'] : [x - .12, 1.95, z - .12, .22, .5, .22, 'tentB'], e ? [x - .14, 2.85, z - .14, .28, .3, .28, 'hay@1'] : [x - .1, 2.4, z - .1, .18, .24, .18, 'tentB']); } return b; };
/** Ten in a row, so that they can be counted. */
export const counted = (n: number): Box[] => { const b: Box[] = [[-2.5, 0, -2.5, 5, .1, 5, 'linen'], [-2.5, .1, -2.5, 5, .03, .3, 'robeBlue'], [-2.5, .1, 2.2, 5, .03, .3, 'robeBlue']]; for (let i = 0; i < n; i++) b.push([-2.14 + (i % 10) * .44, .1, -1.98 + Math.floor(i / 10) * .41, .28, .22, .24, i % 2 ? 'hay' : 'logEnd']); return b; };
// the four grounds side by side
export const PLOTS: readonly P2[] = [at(-5.1, 10.4), at(-5.1, -2.4), at(5.1, 10.4), at(5.1, -2.4)], TOKEN: P3 = [at(0, 4)[0], 0, at(0, 4)[1]], FOUR_VIEW = view(-9.8, 9.8, -9.2, 5);
export const token = (): Box[] => { const b: Box[] = [[-.9, 0, -.9, 1.8, .2, 1.8, 'log'], [-1.1, .18, -1.1, 2.2, .24, 2.2, 'beam'], [-.9, .4, -.9, 1.8, .06, 1.8, 'logEnd@-1']], r = rng(5); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * .88, c = r(); b.push([Math.cos(a) * d - .15, .44 + (1 - d) * .8 * r(), Math.sin(a) * d - .13, .3, .24, .26, c > .6 ? 'hay@1' : c > .2 ? 'hay' : 'logEnd']); } b.push([-.5, .42, -.5, 1, .34, 1, 'hay'], [-.28, .74, -.28, .56, .24, .56, 'hay@1']); return b; };
export function plots(): Box[] {
    const l = new Vale(), r = rng(3), [[px, pz], [rx, rz], [tx, tz], [gx, gz]] = PLOTS as [P2, P2, P2, P2], rim = (x: number, z: number) => { for (let i = 0; i < 5; i++) { const o = -2.6 + i * 1.04; l.add([x + o, 0, z + 2.5, 1, .34 + r() * .2, .4, r() > .5 ? 'stoneL' : 'ashlar@-1'], [x + 2.5, 0, z + o, .4, .34 + r() * .2, 1, r() > .5 ? 'stoneL' : 'ashlar@-1']); } };
    l.add([px - 2.6, 0, pz - 2.6, 5.2, .1, 5.2, 'camel']); for (let i = 0; i < 7; i++) l.add([px - 2.6 + i * .74, .1, pz - .7 + r() * .2, .76, .04, 1.5, 'logEnd@-1']); for (let i = 0; i < 6; i++) l.add([px - 2.2 + r() * 4, .1, pz + (r() > .5 ? 1.4 : -2.2) + r() * .6, .5, .24, .4, 'stoneL']); l.grass(px - 2.2, pz - 2.3).grass(px + 1.6, pz - 2.2); rim(px, pz);
    l.add([rx - 2.6, 0, rz - 2.6, 5.2, .74, 5.2, 'stone']); for (let i = 0; i < 4; i++) { l.add([rx - 2.6 + i * 1.3, 0, rz + 2.5, 1.22, .7, .3 + r() * .2, r() > .5 ? 'stoneL' : 'ashlar@-1'], [rx + 2.5, 0, rz - 2.6 + i * 1.3, .3 + r() * .2, .7, 1.22, r() > .5 ? 'stoneL' : 'ashlar@-1']); } l.add([rx - 2.5, .74, rz - 2.5, 4.9, .16, 4.9, 'cedar'], [rx - 2, .9, rz - 1.8, 1.3, .7, 1.1, 'stoneL'], [rx + .9, .9, rz - 2.1, 1.2, .5, 1, 'stone@1'], [rx + 1.3, .9, rz + 1.1, .8, .4, .7, 'stoneL']);
    l.add([tx - 2.6, 0, tz - 2.6, 5.2, .1, 5.2, 'acacia@1']); for (const [a, b, s] of [[-1.6, -1.6, .8], [1.3, -1.7, .75], [-1.9, 1, .6], [1.7, .9, .6]] as const) l.add(...spin(thistle(s, 0, Math.round(a * 10) + 90), tx + a, tz + b)); rim(tx, tz);
    l.add([gx - 2.6, 0, gz - 2.6, 5.2, .1, 5.2, 'pitch']); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const t = r(); l.add([gx - 2.5 + j * .72, .08, gz - 2.3 + i * 1.3, .74, .22 + t * .2, .7, t > .5 ? 'roof@1' : 'roof']); } rim(gx, gz);
    for (let i = 0; i < 26; i++) { const [x, z] = at(r() * 26 - 13, -8 + r() * 26); if (PLOTS.some(p => Math.abs(p[0] - x) < 3.6 && Math.abs(p[1] - z) < 3.6) || Math.hypot(x - TOKEN[0], z - TOKEN[2]) < 2.4) continue; l.grass(x, z); }
    return l.clearOf(0).boxes;
}
/** What the ground of a plot has done with the seed: 0 the path (nothing), 1 the withered, 2 the choked, 3 the full grain. */
export const outcome = (i: number, f = 1): Box[] => i === 1 ? [[-.9, 0], [.5, .7], [-.6, 1.5]].flatMap(([x, z]) => spin(seedling(Math.min(1, f * 2.2), Math.max(0, f * 2 - 1)), x!, z!, .9)) : i === 2 ? [[-.3, .1], [.4, 1.3]].flatMap(([x, z]) => spin(choked(f), x!, z!, .1)) : i === 3 ? [-1.9, -.6, .7, 1.9].flatMap((z, j) => [-2, -1.2, -.4, .4, 1.2, 2].flatMap((x, k) => plant(x, z, f * 4, .1, (j * 5 + k * 3) % 7 / 7, .2))) : [[0, -.3, 0, .01, .01, .01, 'camel']];
// ── the end of the day ─────────────────────────────────────────────────────
export const END_VIEW = view(-9.6, 9.6, -7.6, 7);
export const STOOKS: readonly P2[] = [at(-5.6, -2.4), at(-2, -3.4), at(1.8, -3.4), at(5.4, -2.4), at(-7.4, 1.4), at(7.4, 1.4), at(0, -6), at(-6.6, 4.8)];
export function shocks(): Box[] { const l = new Vale(); l.add(...goodfield('cut')); for (const [i, [x, z]] of STOOKS.entries()) l.add(...spin(sheafBoxes(i % 2 ? 'robeRed' : 'scarlet', 1.12), x, z)); return l.boxes; }
