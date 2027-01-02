import type { Box } from '../../core/contracts.ts';
import { SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng, vnoise } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import type { Folk } from '../../field/people.ts';
import type { FieldScene, Ground, P3, Subject } from '../../field/scene.ts';
import { Road } from '../../field/steps.ts';
import { Wild, sized, spin, uv } from '../../field/wild.ts';

export { at };
export type Point = [number, number];   // across the view, then towards the reader
export const pos = (u: number, v: number, y = 0): P3 => { const [x, z] = at(u, v); return [x, y, z]; };
export const up = ([x, y, z]: P3, h: number): P3 => [x, y + h, z];
const shift = (b: Box[], [x, y, z]: P3) => spin(b, x, z, y);
const mix = (a: number, b: number, f: number) => a + (b - a) * f, unit = (x: number) => Math.max(0, Math.min(1, x));
const view = (u0: number, u1: number, low: number, high: number, max = 34): Subject => ({ u: [u0, u1], y: [low, high], max });

// ── one valley: a shoulder of rock on the left, a flat of sand on the right, and a stream-bed below them both ──
/** The middle of each house, and how high its floor stands. */
export const ROCK: P3 = [-9.2, 2.4, 3.5], SAND: P3 = [8.8, 0, -4.6], FOOT = .5;
export const FIND = view(-18.5, 14, -6.5, 9), DIG = view(-17, -1, -3.6, 10.6, 40), SITE = view(-17.5, -.5, -6.8, 13.4), SMOOTH = view(1.6, 17.4, -7.2, 4.4, 40), RAISE = view(1.2, 17.8, -6.8, 9),
    BOTH = view(-17.8, 18, -10.6, 14), STORM_R = view(-19, 1, -6.8, 14.8), STORM_S = view(0, 19.6, -8.6, 10.6), COVER = view(-18, .6, -6, 14.6, 40);
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const tell = (sky: string[], plain: string[], far: string, near: string, line: string): Look => ({ sky, skyN: SKY_N, plain, plainN: darkPlain(plain), hillFar: far, hillNear: near, line, mat: 1, margin: 48 });
export const LOOK = tell(['#86bfe6', '#a5d0ea', '#c8e2e6', '#eee6c8', '#f8e2ae'], ['#dcd09a', '#cfc288', '#c2b578', '#b5a96b'], '#b7b98f', '#a0a76f', '#8a8f58');
const GREY = tell(['#7d93a8', '#93a5b3', '#adb7ba', '#c6c5b8', '#d6ccb0'], ['#b9b287', '#aca578', '#9f996c', '#938d62'], '#949b83', '#7f8a68', '#6d7656'), DARK = tell(['#4c5a6e', '#5d6b7d', '#717c88', '#868b8c', '#979686'], ['#8f8f74', '#838469', '#787a60', '#6e7058'], '#6c776e', '#5d6a58', '#4f5a4a'),
    DAWN = tell(['#88a9d6', '#b0bfdc', '#dcc9cc', '#f6d2ac', '#fde5b4'], ['#d6cb92', '#c8be81', '#bab173', '#ada467'], '#b0b28c', '#99a26c', '#848b56');
const land = (tones: string[], dry: string[], path: string[], specks: [string, number][], water: string[], bank: string): Ground => ({ tones, dry, path, specks, water, bank });
const muddy = ['#8a6b47', '#a3835a', '#c9ad82'];
export type Hour = 'summer' | 'grey' | 'storm' | 'after';
const HOURS: Record<Hour, [Ground, Look, number]> = {
    summer: [land(['#c6bb70', '#bbb066', '#d0c67d'], ['#cdb778', '#c2ac6e', '#d8c386'], ['#ecd3a0', '#e3c892', '#f4e0b4'], [['#8d9a4a', .03], ['#f4e8bc', .012], ['#a98d58', .008]], muddy, '#d8bf8b'), LOOK, 1],
    grey: [land(['#a3a068', '#99965f', '#aeab74'], ['#a99c6c', '#9f9263', '#b4a777'], ['#c6b68d', '#bcab82', '#d0c19a'], [['#737f46', .03], ['#c9c4a0', .01], ['#897650', .008]], muddy, '#ab9468'), GREY, .5],
    storm: [land(['#7c805c', '#737755', '#868a66'], ['#817d5e', '#777355', '#8b8768'], ['#a29673', '#988c69', '#aca07d'], [['#596540', .03], ['#9a9c84', .01], ['#6a5f46', .01]], ['#6f5a42', '#876f52', '#b39b78'], '#847355'), DARK, .25],
    after: [land(['#aeb467', '#a3aa5e', '#b9bf73'], ['#bbb070', '#b0a566', '#c6bc7e'], ['#dcc594', '#d1b987', '#e6d2a5'], [['#6f9040', .04], ['#f1e6c0', .012], ['#9d8152', .01]], ['#7d8f7c', '#9fae95', '#d3d8bd'], '#c4a878'), DAWN, 1.5],
};
/** The stream-bed, from the hills on the left down past both places. */
export const BED: Point[] = [[-42, 6], [-20, 9.4], [-8, 10.4], [2, 9], [10, 10.6], [20, 10.4], [44, 15]];
export const bed = new Road(BED);
/** The same way with the water up: it runs close under the rock and over the flat of sand. */
const HIGH: Point[] = [[-42, 5], [-20, 8], [-8, 8.6], [1, 6.6], [9, 5.4], [18, 6.4], [44, 11]], high = new Road(HIGH);
const ways = (r: Road, f: number) => { const s = r.length * f, pts = r.pts.filter((_, i) => r.far[i]! < s - .1).map(p => at(...(p as Point))); return [...pts, at(...r.at(s))]; };
/** Where the head of the flood stands. */
export const flood = (f: number) => high.at(high.length * f);
/** What share of the whole way each picture shows: its left edge, and its right. */
export const along = (u: number) => { let best = 0, d0 = 1e9; for (let i = 0; i <= 400; i++) { const d = Math.abs(high.at(high.length * i / 400)[0] - u); if (d < d0) { d0 = d; best = i / 400; } } return best; };
const flats = [[3, 1.5], [3, 5], [2.6, -2], [5, 7.6]].map(([a, v]) => [at(a!, v!), at(17.4, v! + .4)]);
export function water(sc: FieldScene, f: number, calm = false) { sc.setWays([BED.map(p => at(...p)), ...flats], f > 0 ? ways(calm ? bed : high, f) : undefined, calm); }

// ── the shoulder of rock ─────────────────────────────────────────────
const PX = 5.4, PZ = 4.9, CELL = 1.35;
const KNOLL: Box[] = (() => {
    const b: Box[] = [], r = rng(61), [rx, top, rz] = ROCK;
    // the bed of rock itself: broad flat slabs, all of one height
    for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) { const w = PX * 2 / 8, d = PZ * 2 / 7, n = vnoise(i * 3 + 9, j * 3, 5); b.push([rx - PX + i * w, 0, rz - PZ + j * d, w, top, d, n > .62 ? 'stoneL@1' : n > .36 ? 'stoneL' : 'stone@1']); }
    for (let x = rx - PX - CELL * 13; x < rx + PX + CELL * 6; x += CELL) for (let z = rz - PZ - CELL * 13; z < rz + PZ + CELL * 6; z += CELL) {
        const mx = x + CELL / 2 - rx, mz = z + CELL / 2 - rz; if (Math.abs(mx) < PX && Math.abs(mz) < PZ) continue;
        const d = Math.hypot(Math.max(0, Math.abs(mx) - PX), Math.max(0, Math.abs(mz) - PZ)), [u, v] = uv(mx, mz), back = v < -1 - Math.abs(u) * .25, n = (vnoise(x + 30, z + 8, 3.4) - .5) * 1.5;
        const h = back ? top + Math.min(3.4, d * .34) + n * .7 - Math.max(0, Math.abs(u) - 9) * .55 : top - .35 - d * .62 + n; if (h < .35) continue;
        const k = vnoise(x + 7, z + 50, 4), grass = back && d > 1.6 && k > .34 || !back && k > .74 && h < 1.6;
        const q = Math.round(h * 2.5) / 2.5; b.push([x, 0, z, CELL, q, CELL, grass ? k > .6 ? 'acacia@1' : 'acacia' : r() > .5 ? 'stone' : r() > .4 ? 'stoneL' : 'stone@1']);
        if (grass && r() > .6) b.push([x + .3, q, z + .4, .22, .5 + r() * .5, .22, 'leafL'], [x + .7, q, z + .7, .2, .4 + r() * .4, .2, 'leafB']);
    }
    return b;
})();
/** How high the rock stands at a place. */
export const ground = (x: number, z: number) => KNOLL.reduce((h, [a, , c, w, t, d, k]) => a <= x && x < a + w && c <= z && z < c + d && w > 1 && k ? Math.max(h, t) : h, 0);

// ── the earth over it (Luke 6:48) ─────────────────────────────────────
const NX = 6, NZ = 5;
/** Two layers lie on the rock: earth with grass in it, and stony gravel under that. */
export const clods = (layer: number): { at: P3; spot: Point }[] => Array.from({ length: NX * NZ }, (_, i) => {
    const x = ROCK[0] - PX + .9 + (i % NX) * 1.8, z = ROCK[2] - PZ + .98 + Math.floor(i / NX) * 1.96, y = ROCK[1] + (layer ? .5 : 1.1), d = y * 1.2247; return { at: [x, y, z], spot: [x - d, z - d] };
});
export function earth(layer: number, left: readonly boolean[]): Box[] {
    const b: Box[] = [], r = rng(70 + layer);
    clods(layer).forEach(({ at: [x, , z] }, i) => {
        const n = r(), a = r(), h = layer ? .5 : .62, y = ROCK[1] + (layer ? 0 : .5); if (!left[i]) { r(); r(); return; }
        b.push([x - .9, y, z - .98, 1.8, h + n * .16, 1.96, layer ? n > .5 ? 'camel@-1' : 'hide@1' : n > .5 ? 'hide' : 'hide@-1']);
        if (layer) for (let k = 0; k < 4; k++) b.push([x - .7 + (k % 2) * .8 + a * .3, y + h, z - .7 + Math.floor(k / 2) * .8 + n * .3, .36, .3, .32, (k + i) % 3 ? 'stoneL' : 'stone']);
        else { b.push([x - .8, y + h, z - .8, 1.5, .18 + n * .1, 1.5, 'acacia@1']); if (a > .35) b.push([x - .3 + n * .4, y + h + .2, z - .1, .2, .5 + a * .5, .2, 'leafL'], [x + .1, y + h + .2, z + .3, .18, .4 + n * .5, .18, 'leafB']); }
        r(); r();
    });
    return b.length ? b : [[ROCK[0], ROCK[1], ROCK[2], .01, .01, .01, 'hide']];
}
/** What has been dug out, heaped at the side. */
export const HEAP = pos(-3.4, 2.4), heap = (f: number): Box[] => { const b: Box[] = [], R0 = .7 + f * 1.1, n = 2 + Math.round(f * 4), r = rng(75); for (let j = 0; j < n; j++) { const R = R0 * (1 - j / (n + .6)), k = j % 2 ? 'hide@1' : 'camel@-1'; for (const [p, q] of [[1, .45], [.8, .8], [.45, 1]] as const) b.push([-R * p, j * .36, -R * q, 2 * R * p, .37, 2 * R * q, k]); } for (let i = 0; i < 3 + f * 6; i++) { const a = i * 2.4, d = R0 + .1 + r() * .5; b.push([Math.cos(a) * d - .2, 0, Math.sin(a) * d - .2, .4, .26, .36, i % 2 ? 'stoneL' : 'hide']); } return b; };

// ── a house ──────────────────────────────────────────────────────────
const HX = 4, HZ = 3.5, T = .9, RISE = .64, COURSES = 9, TOP = COURSES * RISE, seed = 90;
const DOOR: [number, number, number] = [-1.2, 1.1, 6], SLOT: [number, number] = [-.9, .6];   // a doorway six courses high, and a small window in courses 5 and 6
interface Stone { b: Box; c: number; t: number }
/** The walls, stone by stone: uneven field stones, longer ones at the corners, course over course. `t` is how far round the two seen sides a stone lies. */
const WALLS: Stone[] = (() => {
    const out: Stone[] = [], r = rng(seed), keys = ['ashlar', 'tentB', 'camel@1', 'ashlar', 'tentB', 'ashlar@1', 'stoneL@1', 'ashlar', 'camel'];
    const run = (c: number, side: 0 | 1 | 2 | 3, a: number, b: number) => {   // 0 front (+z), 1 right (+x), 2 back, 3 left
        const along = side % 2 === 0, half = along ? HX : HZ; let p = a;
        const put = (from: number, to: number) => {
            const o = r() * .1, k = keys[Math.floor(r() * keys.length)]!, t = along ? (from + half) / (4 * half) : .5 + (half - to) / (4 * half), g = .05;
            out.push({ c, t: side === 2 ? t + .04 : side === 3 ? 1 - t : t, b: along ? [from + g / 2, c * RISE, side ? -HZ - o : HZ - T, to - from - g, RISE - .05, T + o, k] : [side === 1 ? HX - T : -HX - o, c * RISE, from + g / 2, T + o, RISE - .05, to - from - g, k] });
        };
        while (p < b - .01) { let to = p + .95 + r() * .95 + (p === a ? .3 : 0); if (b - to < .7) to = b; const hole = side === 0 && c < DOOR[2] ? DOOR : side === 1 && (c === 4 || c === 5) ? SLOT : undefined;
            if (hole && p < hole[1]! && to > hole[0]!) { if (p < hole[0]! - .1) put(p, hole[0]!); p = hole[1]!; continue; } put(p, to); p = to; }
    };
    for (let c = 0; c < COURSES; c++) { const e = c % 2 ? T : 0, f = c % 2 ? 0 : T; run(c, 0, -HX + e, HX - e); run(c, 1, -HZ + f, HZ - f); run(c, 2, -HX + e, HX - e); run(c, 3, -HZ + f, HZ - f); }
    return out;
})();
export interface Built { /** courses laid: nine is all */ courses?: number; /** only from this course up */ from?: number; beams?: number; /** the roof of branches and clay, 0 to 1 */ roof?: number; door?: boolean; cloth?: string; lamp?: boolean; /** the stones come from the right */ back?: boolean; /** how far it has fallen */ fall?: number; sag?: number }
const BEAMS = [-2.6, 0, 2.6];
const beam = (x: number): Box[] => [[x - .3, TOP, -HZ - .35, .6, .5, HZ * 2 + .9, 'log'], [x - .26, TOP + .04, HZ + .55, .52, .42, .06, 'logEnd']];
export function house(o: Built): Box[] {
    const n = o.courses ?? 9, from = o.from ?? 0, fall = o.fall ?? 0, sag = o.sag ?? 0, parts: Box[] = [], stones: { b: Box; c: number }[] = [];
    // the stones follow the finger along the two sides that are seen
    for (const s of WALLS) if (s.c >= from) { const base = Math.floor(s.c / 3) * 3, key = base + ((o.back ? 1 - s.t : s.t) * .86 + (s.c % 3) * .07) * 3; if (n >= 9 || key < n) stones.push(s); }
    for (let c = from; c < Math.min(9, Math.floor((n + .01) / 3) * 3); c++) {   // the mud the stones are bedded in
        if (fall) break; const y = c * RISE, h = RISE, i = .12, k = 'camel@-1', d = c < DOOR[2], w = c === 4 || c === 5;
        for (const [a, e] of d ? [[-HX + i, DOOR[0]], [DOOR[1], HX - i]] as const : [[-HX + i, HX - i]] as const) parts.push([a, y, HZ - T + i, e - a, h, T - i * 2, k]);
        for (const [a, e] of w ? [[-HZ + i, SLOT[0]], [SLOT[1], HZ - i]] as const : [[-HZ + i, HZ - i]] as const) parts.push([HX - T + i, y, a, T - i * 2, h, e - a, k]);
        parts.push([-HX + i, y, -HZ + i, HX * 2 - i * 2, h, T - i * 2, k], [-HX + i, y, -HZ + i, T - i * 2, h, HZ * 2 - i * 2, k]);
    }
    const wood: Box[] = [];
    if (from === 0 && n > 0) parts.push([-HX + T, 0, -HZ + T, (HX - T) * 2, .06, (HZ - T) * 2, 'hide@1']);
    if (n > 6) wood.push([DOOR[0] - .3, DOOR[2] * RISE - .02, HZ - .5, DOOR[1] - DOOR[0] + .6, .4, .62, 'beam']);
    if (n > 5) wood.push([HX - .5, 6 * RISE - .02, SLOT[0] - .25, .62, .26, SLOT[1] - SLOT[0] + .5, 'beam'], [HX - .5, 4 * RISE - .14, SLOT[0] - .2, .66, .16, SLOT[1] - SLOT[0] + .4, 'beam'], [HX - .8, 4 * RISE, SLOT[0], .1, 2 * RISE, SLOT[1] - SLOT[0], o.lamp ? 'fire' : 'gap']);
    if (o.lamp) wood.push([HX - .74, 4 * RISE + .3, SLOT[0] + .5, .1, .7, .46, 'flame']);
    if (n > 5) wood.push([HX - .3, 4 * RISE, -.24, .14, 2 * RISE, .14, 'trunk']);
    if (o.door) { for (let i = 0; i < 4; i++) wood.push([DOOR[0] + i * .575, 0, HZ - .42, .55, DOOR[2] * RISE, .18, i % 2 ? 'gopherDark' : 'gopher']); wood.push([DOOR[0], .8, HZ - .26, 2.3, .26, .1, 'beam'], [DOOR[0], 2.8, HZ - .26, 2.3, .26, .1, 'beam'], [DOOR[1] - .5, 1.8, HZ - .24, .24, .24, .14, 'bronze']); }
    else if (n > 5) wood.push([DOOR[0], 0, HZ - T + .02, DOOR[1] - DOOR[0], DOOR[2] * RISE, .06, 'gap']);
    for (let i = 0; i < (o.beams ?? 0); i++) { if (fall) for (let k = 0; k < 3; k++) wood.push([BEAMS[i]! - .3, TOP, -HZ - .35 + k * 2.64, .6, .5, 2.6, 'log']); else wood.push(...beam(BEAMS[i]!)); }
    const roof = o.roof ?? 0, r = rng(97);
    if (roof > 0) for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
        const w = (HX * 2 + .5) / 8, d = (HZ * 2 + .5) / 5, x = -HX - .25 + i * w, z = -HZ - .25 + j * d, t = (i + .5) / 8, q = r(), reeds = roof * 1.9, clay = roof * 1.9 - .9;
        if (reeds > t) wood.push([x, TOP + .5, z, w, .2, d - .08, (i + j) % 2 ? 'hay@-1' : 'hay']);
        if (clay > t) { wood.push([x, TOP + .68, z, w, .22, d, q > .6 ? 'tentB' : 'tentB@1']); if (roof >= 1) { if (i === 0 || i === 7) wood.push([i ? x + w - .5 : x, TOP + .9, z, .5, .62, d, q > .5 ? 'tentB' : 'ashlar']); if (j === 0 || j === 4) wood.push([x, TOP + .9, j ? z + d - .5 : z, w, .62, .5, q > .5 ? 'ashlar' : 'tentB']); } }
    }
    if (o.cloth && !fall) wood.push([DOOR[0] - .5, 4.5, HZ, 3.3, .12, 1.8, o.cloth], [DOOR[0] - .5, 4.28, HZ + 1.72, 3.3, .34, .12, `${o.cloth}@-1`], [DOOR[0] + .6, 4.56, HZ, .5, .1, 1.8, 'linen'], [DOOR[0] - .4, 0, HZ + 1.6, .16, 4.4, .16, 'trunk'], [DOOR[0] + 2.5, 0, HZ + 1.6, .16, 4.4, .16, 'trunk']);
    const all = [...stones.map(s => [...s.b] as Box), ...parts, ...wood];
    return fall || sag ? all.map((b, i) => tumble(b, i, fall, sag)) : all;
}
/** One stone of a falling house: the corner the water has dug under goes first, and what stood above comes down with it. */
function tumble([x, y, z, w, h, d, k]: Box, i: number, fall: number, sag: number): Box {
    const n = (i * 7919 % 101) / 101, m = (i * 104729 % 97) / 97, cx = x + w / 2, cz = z + d / 2, far = Math.hypot(HX - cx, HZ - cz) / 10.6;   // 0 at the near corner
    const low = Math.max(0, .62 - far * 1.5) * sag; y -= Math.min(y, low); if (!fall) return [x, y, z, w, h, d, k];
    if (far > .66 && y < 1 + (far - .66) * 11 + n * .7) return [x, y, z, w, h, d, k];   // the back corner is left standing, a few courses high
    const t = unit((fall - far * .42 - (1 - unit(y / 7)) * .1) / .46); if (!t) return [x, y, z, w, h, d, k];
    const s = t * t, rest = Math.min(y, .02 + m * Math.max(.5, 3 - Math.hypot(cx, cz) * .5) + (y > TOP ? .25 : 0)), out = (.2 + y * .13) * (.3 + n), a = Math.atan2(cz + 1.1, cx + 1.1) + (m - .5) * 1.5;
    const nx = cx + Math.cos(a) * out * t, nz = cz + Math.sin(a) * out * t, turn = t > .35 && n > .45, W = turn ? d : w, D = turn ? w : d;
    if (h > 1.5 && t > .5) return [nx - h / 2, mix(y, rest, s), nz - D / 2, h, Math.min(W, D), Math.max(W, D), k];   // a long board comes to lie flat
    return [nx - W / 2, mix(y, rest, s), nz - D / 2, W, h, D, k];
}
/** The first course under the house on the rock: dressed stones, a little wider than the wall. */
export const CORNERS: P3[] = [[-HX + .9, 0, HZ - .7], [HX - .9, 0, HZ - .7], [HX - .9, 0, -HZ + .7], [-HX + .9, 0, -HZ + .7]].map(([x, y, z]) => [ROCK[0] + x!, ROCK[1] + y!, ROCK[2] + z!]);
export const block: Box[] = [[-1.15, 0, -.95, 2.3, .78, 1.9, 'ashlar@1'], [-1.06, .78, -.86, 2.12, .06, 1.72, 'ashlar'], [-1.17, .3, -.5, .04, .1, .9, 'ashlar@-1']];
const footing: Box[] = (() => { const b: Box[] = [], X = HX + .28, Z = HZ + .28; for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) b.push([-X + i * X * .4, 0, s > 0 ? Z - 1.2 : -Z, X * .4 - .06, FOOT, 1.2, i % 2 ? 'ashlar@1' : 'ashlar']); for (let i = 0; i < 4; i++) b.push([s > 0 ? X - 1.2 : -X, 0, -Z + 1.2 + i * (Z - 1.2) * .5, 1.2, FOOT, (Z - 1.2) * .5 - .06, i % 2 ? 'ashlar' : 'ashlar@1']); } return b; })();
export const floor: P3 = [ROCK[0], ROCK[1] + FOOT, ROCK[2]];

// ── people, trees, small things ──────────────────────────────────────
export const WISE: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'linen', beard: true }, OTHER: Folk = { dress: 'tunic', robe: 'robeOchre', cloth: 'scarlet', beard: true };
const WIFE: Folk = { dress: 'long', robe: 'robeRed', cloth: 'linen' }, CHILD: Folk = { dress: 'tunic', robe: 'robeGreen', child: true };
export function stand(sc: FieldScene, id: string, w: Folk, u: number, v: number, q = 0) { const [x, z] = at(u, v); sc.person(id, w, [x, z], q, ground(x, z)); }
/** A date palm that gives with the wind: `bend` cubits at its top, to the right. */
export function palm(h: number, bend: number): Box[] {
    const b: Box[] = [], S = Math.SQRT1_2, out = (t: number) => bend * t * t;
    for (let i = 0; i < 9; i++) { const o = out(i / 9) * S; b.push([-.4 + o, i * h / 9, -.4 - o, .8, h / 9 + .06, .8, i % 2 ? 'trunk' : 'beam']); }
    const o = out(1) * S, blow = bend * .2; b.push([o - .65, h - .1, -o - .65, 1.3, .7, 1.3, 'leaf'], [o - .5, h - .7, -o + .2, .5, .7, .4, 'gopherDark'], [o + .2, h - .8, -o, .5, .7, .4, 'gopherDark']);
    for (const [dx, dz, lift] of [[1, 0, 0], [-1, 0, .15], [0, 1, 0], [0, -1, .15], [.72, .72, -.15], [-.72, .72, 0], [.72, -.72, 0], [-.72, -.72, .3]] as const) for (let i = 0; i < 5; i++) {
        const d = .6 + i * .66, push = blow * i * .5 * S, drop = [.45, .6, .4, -.1, -.75][i]! + lift + Math.abs(blow) * i * .12 * (dx - dz > 0 ? 1 : .4), w = [1, 1, .95, .85, .66][i]!;
        b.push([o + dx * d + push - w / 2, h + drop, -o + dz * d - push - w / 2, w, i > 2 ? .66 : .42, w, i % 2 ? 'leafL' : i > 2 ? 'leafD' : 'leaf']);
    }
    return b;
}
const PALMS: [string, number, number, number][] = [['palm0', 1.4, -.6, 8.4], ['palm1', 19.8, -4.6, 8.8], ['palm2', -19.6, 4.4, 7.4], ['palm3', 4.4, -9, 7.6]];
export function trees(sc: FieldScene, bend: number) { const k = Math.round(bend * 4) / 4; for (const [id, u, v, h] of PALMS) { const [x, z] = at(u, v); sc.thing(id, `${id}/${k}`, () => palm(h, k), [x, 0, z]); } }
const jar: Box[] = [[-.45, 0, -.45, .9, .25, .9, 'clay@-1'], [-.65, .2, -.65, 1.3, .95, 1.3, 'clay'], [-.45, 1.12, -.45, .9, .3, .9, 'clay@1'], [-.26, 1.4, -.26, .52, .36, .52, 'clay'], [-.36, 1.7, -.36, .72, .16, .72, 'clay@-1']];
/** What does not change with the weather: hills behind, olive trees, stones in the stream-bed. */
const FAR: Box[] = (() => { const w = new Wild(); w.hills(-70, 70, -62, -19, (u, v) => (-19 - v) * .3 + 2.6 * Math.sin(u / 8 + 1) + 1.6 * Math.cos(v / 5 + u / 13), { cell: 2, keys: ['acacia@1', 'acacia', 'robeGreen@1', 'acacia@1'], rock: 'stoneL' });
    w.scatter(211, 170, 46, -19, 40, (u, v) => Math.abs(u) < 21 && v > -12 && v < 16, .14); return w.boxes; })();
const NEAR: Box[] = (() => {
    const w = new Wild(), r = rng(217), free = (u: number, v: number) => { const [x, z] = at(u, v); return !ground(x, z) && Math.hypot(u - 9.5, v - 3) > 7.4 && Math.hypot(u + 2.6, v - 1.6) > 3.2; };
    for (const [u, v, s] of [[9, -14.4, 1], [15.6, -12.4, .9], [-1.6, -12.6, 1], [20.6, 1, .9], [-22.4, -2.4, 1]] as const) w.olive(...at(u, v), s);
    for (let i = 0; i < 90; i++) { const u = r() * 44 - 22, v = r() * 30 - 12, k = r(); if (!free(u, v)) continue; const [x, z] = at(u, v), d = Math.abs(v - bed.at(bed.near([u, v], 0, bed.length))[1]);
        if (d < 2.6) w.add([x, 0, z, .5 + k * .6, .24 + k * .3, .4 + k * .5, k > .5 ? 'stoneL' : 'stone'], ...(k > .7 ? [[x + .3, .2, z + .6, .4, .3, .4, 'stoneL@1'] as Box] : []));
        else if (u < 2 || v < -3) { if (k > .84) w.bush(x, z, .6 + k * .3); else w.grass(x, z, 0, k > .4 ? 'leafL' : 'hay'); } else if (k > .55) w.add([x, 0, z, .2, .5 + k * .4, .2, 'hay'], [x + .3, 0, z + .14, .2, .4 + k * .4, .2, 'hay@-1']); }
    return w.boxes;
})();
/** The flat the other house stands on: washed sand lying a little above the bed, in ripples. `gone` is how much the water has taken. */
const PAD = (() => { const out: { b: Box; far: number }[] = [], r = rng(223), [sx, , sz] = SAND; for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) { const x = i * .575, z = j * .575, d = Math.hypot((x + .29) / 6.7, (z + .29) / 6.3); if (d > 1) continue; out.push({ b: [sx + x, 0, sz + z, .575, d < .88 ? .2 : .1, .575, 'tent'], far: Math.hypot(6 - x, 6 - z) / 17 + r() * .08 }); } return out; })();
export const pad = (gone: number): Box[] => PAD.filter(p => p.far > gone * .62).map(p => p.b);

export interface Land { hour: Hour; flood?: number; rock?: Built; /** the foundation lies already */ footing?: boolean; sand?: Built; gone?: number; bend?: number; calm?: boolean; home?: [boolean, boolean] }
/** The whole valley at one hour, with as much built as is built. */
export function valley(sc: FieldScene, o: Land) {
    const [g, look, shade] = HOURS[o.hour]; sc.clear(); sc.setGround(g, look); sc.setShade(shade); sc.setCountry(FAR); water(sc, o.flood ?? 0, o.calm); if (o.hour === 'storm') sc.setRain(true);
    const b = [...KNOLL, ...NEAR, ...(o.gone === undefined ? pad(0) : [])];
    if (o.footing || o.rock) b.push(...shift(footing, ROCK)); if (o.rock) b.push(...shift(house(o.rock), floor)); if (o.sand) b.push(...shift(house(o.sand), SAND));
    if (o.home?.[0]) for (const [x, z] of [[-3.6, 4.5], [-2.5, 5]] as const) b.push(...spin(jar, ROCK[0] + x, ROCK[2] + z, ROCK[1]));
    if (o.home?.[1]) for (const [x, z] of [[-3.5, 4.6], [-2.4, 5.1]] as const) b.push(...spin(jar, SAND[0] + x, SAND[2] + z, .2));
    sc.setStatics(b); trees(sc, o.bend ?? 0); if (o.gone !== undefined) sands(sc, o.gone);
}
const whole = (cloth?: string): Built => ({ beams: 3, roof: 1, door: true, cloth });
export const BLUE = whole('robeBlue'), OCHRE = whole('robeOchre'), SHUT: Built = { ...whole(), lamp: true };

// stage one: three places to try
export const TRY: P3[] = [pos(2.6, 4.2), pos(10.6, 2.6, .2), pos(-7.6, 1.2)].map((p, i) => i === 2 ? up(p, ground(p[0], p[2])) : p), STOOD: Point[] = [[.6, 2.8], [8.4, 1.4], [-4.9, 4.4]];
export const rod: Box[] = [[-.12, 0, -.12, .24, 3.6, .24, 'trunk'], [-.16, 0, -.16, .32, .5, .32, 'iron'], [-.2, 3.3, -.2, .4, .24, .4, 'hide']];
export const tried = (rock: boolean): Box[] => rock ? [[-.9, 0, -.7, 1.8, .14, 1.4, 'stoneL@1'], [-.6, .12, -1, 1.2, .08, 2, 'stoneL'], [-1.3, 0, -.9, .5, .4, .5, 'hide'], [.9, 0, .3, .5, .34, .6, 'hide@-1'], [-1.2, 0, .5, .5, .3, .5, 'hide@1']]
    : [[-.55, .02, -.55, 1.1, .05, 1.1, 'hide@-1'], [-1, 0, -.9, .6, .34, 1.7, 'tentB'], [-.5, 0, .6, 1.3, .3, .5, 'tentB@1'], [.6, 0, -.8, .5, .28, 1.3, 'tent@-1'], [-.4, 0, -1.1, 1, .26, .4, 'tentB']];
/** A small flag on a stake at each place to be tried. */
export const flag: Box[] = ([[-.1, 0, -.1, .2, 2.6, .2, 'trunk'], [.06, 1.7, -.3, .1, .84, .1, 'scarlet'], [.14, 1.72, -.5, .1, .8, .22, 'scarlet'], [.2, 1.78, -.8, .1, .7, .32, 'scarlet'], [.26, 1.86, -1.1, .1, .54, .32, 'scarlet@1'], [-.4, 0, -.34, .5, .2, .4, 'stoneL'], [.06, 0, .06, .42, .24, .4, 'stone']] as Box[]).map(([x, y, z, w, h, d, k]) => [x * 1.35, y * 1.35, z * 1.35, w * 1.35, h * 1.35, d * 1.35, k]);
export function search(sc: FieldScene, done: readonly number[]) {
    valley(sc, { hour: 'summer' }); sc.thing('earth', 'earth0', () => earth(0, Array(30).fill(true)), [0, 0, 0]);
    sc.person('wise', WISE, at(-1.4, 7), 3); sc.thing('rod', 'rod', () => rod, pos(-.2, 7.2)); sc.beast('ass', { kind: 'ass', load: 2 }, at(-4.4, 9.4), 2);
    for (const i of [0, 1, 2]) if (!done.includes(i)) sc.thing('flag' + i, 'flag', () => flag, TRY[i]!);
    for (const i of done) sc.thing('try' + i, i === 2 ? 'hard' : 'soft', () => tried(i === 2), TRY[i]!);
}
export function dig(sc: FieldScene, layer: number, left: readonly boolean[] = Array(30).fill(true)) {
    valley(sc, { hour: 'summer' }); stand(sc, 'wise', { ...WISE, tool: 'stick' }, -2.4, -3.4, 0); layers(sc, layer, left);
    sc.thing('heap', 'heap' + (layer ? 5 : 0), () => heap(layer * .5), HEAP);
}
export function layers(sc: FieldScene, layer: number, left: readonly boolean[]) {
    if (layer < 1) sc.thing('earth', 'e0' + left.map(Number).join(''), () => earth(0, left), [0, 0, 0]); else sc.drop('earth');
    if (layer < 2) sc.thing('gravel', 'e1' + (layer ? left.map(Number).join('') : ''), () => earth(1, layer ? left : Array(30).fill(true)), [0, 0, 0]); else sc.drop('gravel');
    const f = layer > 1 ? 1 : (layer + left.filter(x => !x).length / 30) / 2; sc.thing('heap', 'heap' + Math.floor(f * 9), () => heap(Math.floor(f * 9) / 9), HEAP);
}
/** The cord goes round the four corners, from the one on the left. */
const PEGS = [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ], [-HX, HZ]] as const, round = new Road(PEGS.map(([x, z]) => [ROCK[0] + x, ROCK[2] + z] as const));
export const cordAt = (f: number): P3 => { const [x, z] = round.at(round.length * f); return [x, ROCK[1] + .7, z]; };
export function cord(sc: FieldScene, f: number) {
    const b: Box[] = []; for (const [x, z] of PEGS.slice(0, 4)) b.push([ROCK[0] + x - .14, ROCK[1], ROCK[2] + z - .14, .28, 1.3, .28, 'trunk'], [ROCK[0] + x - .2, ROCK[1] + 1.2, ROCK[2] + z - .2, .4, .2, .4, 'beam']);
    const n = Math.round(f * 50); for (let i = 0; i < n; i++) { const [x, z] = round.at((i + .5) / 50 * round.length); b.push([x - .31, ROCK[1] + .66, z - .09 - (i % 2 ? 0 : .02), .62, .13, .2, 'scarlet']); }
    sc.thing('cord', 'cord' + n, () => b, [0, 0, 0]);
}

// stage two and three: building
/** The finger's way along the two sides that are seen, at the height of the courses being laid. */
export const wallAt = (where: P3, f: number, pass: number): P3 => { const l = HX * 2, whole = l + HZ * 2, s = f * whole; return [where[0] + (s < l ? -HX + s : HX), where[1] + pass * 3 * RISE + 1.1, where[2] + (s < l ? HZ : HZ - (s - l))]; };
export const LIES: P3[] = [pos(-14.6, 8.4), pos(-10.6, 9.6), pos(-6.6, 9.6), pos(-2.8, 8.2)];
export const LOGS: P3[] = [pos(-13.4, 8), pos(-8.8, 9.2), pos(-4.2, 8)];
export const log: Box[] = [[-.3, 0, -2.4, .6, .5, 4.8, 'log'], [-.26, .04, 2.4, .52, .42, .06, 'logEnd'], [.1, .5, .4, .2, .2, .2, 'log@-1']];
export const slotAt = (i: number): P3 => [floor[0] + BEAMS[i]!, floor[1] + TOP + .2, floor[2] + .6];
export const roofAt: P3 = up(floor, TOP + .9), roller = (x: number): Box[] => [[x - .5, TOP + .9, -2, 1, 1, 4, 'stoneL'], [x - .4, TOP + .8, -2.02, .8, 1.2, 4.04, 'stone@1'], [x - .12, TOP + 1.28, -2.5, .24, .24, 5, 'trunk'], [x - .1, TOP + 1.3, 2.4, 1.9, .2, .2, 'trunk'], [x + 1.6, TOP + 1.3, -2.5, .2, .2, 5.1, 'trunk']];
export const leaf: Box[] = [0, 1, 2, 3].map((i): Box => [-1.15 + i * .575, 0, -.1, .55, 3.7, .2, i % 2 ? 'gopherDark' : 'gopher']).concat([[-1.15, .8, .1, 2.3, .26, .1, 'beam'], [-1.15, 2.8, .1, 2.3, .26, .1, 'beam'], [.6, 1.8, .12, .24, .24, .14, 'bronze']]);
export const leafLies = pos(-15.2, 7.2), doorAt: P3 = [floor[0] - .05, floor[1] + 1.9, floor[2] + HZ];
export function site(sc: FieldScene, o: { stones?: number; rock?: Built; }) {
    valley(sc, { hour: 'summer', rock: o.rock, footing: (o.stones ?? 0) >= 4 });
    stand(sc, 'wise', { ...WISE, pose: 'give' }, -1.6, .4, 0);
    if (o.stones !== undefined) for (let i = 0; i < 4; i++) if (o.stones < 4) sc.thing('stone' + i, 'stone', () => block, i < o.stones ? CORNERS[i]! : LIES[i]!);
}
export function rising(sc: FieldScene, where: P3, courses: number, from = 0, back = false) { const n = Math.round(courses * 8) / 8; if (n <= from) { sc.drop('rising'); return; } sc.thing('rising', `up${from}/${n}`, () => { const b = house({ courses: n, from, back }); return b.length ? b : [[0, 0, 0, .01, .01, .01, 'ashlar']]; }, where); }
export function roofing(sc: FieldScene, where: P3, f: number, roll = true) { const n = Math.round(f * 16) / 16; sc.thing('roof', 'roof' + n, () => { const b = house({ from: 9, courses: 9, roof: n }); return b.length ? b : [[0, TOP, 0, .01, .01, .01, 'hay']]; }, where); if (roll) sc.thing('roller', 'roller' + Math.round(f * 32), () => roller(-3 + 6 * Math.abs(Math.sin(f * Math.PI * 2.5))), where); }
export function home(sc: FieldScene, glad = true) { stand(sc, 'wise', { ...WISE }, -7.4, 4.2, 3); sc.person('wife', { ...WIFE }, [ROCK[0] + 1.9, ROCK[2] + 4.3], 0, ROCK[1]); sc.person('child', { ...CHILD, glad, pose: glad ? 'raise' : 'stand' }, [ROCK[0] + 3.6, ROCK[2] + 4.3], 0, ROCK[1]); }

export const ripples: Point[] = Array.from({ length: 20 }, (_, i) => { const [x, z] = [(i % 5) * 1.8 - 3.6, Math.floor(i / 5) * 1.9 - 2.85]; return [SAND[0] + x + (i % 2) * .3, SAND[2] + z]; });
export function ripple(sc: FieldScene, left: readonly boolean[]) {
    const b: Box[] = [[SAND[0], 0, SAND[2], .01, .01, .01, 'tent']]; ripples.forEach(([x, z], i) => { if (!left[i]) return; const a = (i * 7 % 5) * .12 - .24; const e = (i * 13 % 7) / 7, ox = x + (e - .5) * .9, oz = z + a * 1.6; for (let q = 0; q < (e > .4 ? 3 : 2); q++) { const R = .72 + e * .5 - q * .3; for (const [m, n] of [[1, .45], [.8, .8], [.45, 1]] as const) b.push([ox - R * m * 1.35, .2 + q * .18, oz - R * n * .85, R * m * 2.7, .18, R * n * 1.7, 'tent']); } b.push( ...(i % 4 === 1 ? [[x + .2, .5, z, .14, .5, .14, 'hay'], [x, .5, z - .2, .14, .75, .14, 'hay@-1'], [x - .2, .5, z + .1, .14, .6, .14, 'hay']] as Box[] : i % 5 === 3 ? [[x - .3, .4, z + .3, .5, .3, .4, 'stoneL']] as Box[] : [])); });
    sc.thing('ripple', 'r' + left.map(Number).join(''), () => b, [0, 0, 0]);
}
export function sandy(sc: FieldScene, o: { sand?: Built; all?: boolean }) { valley(sc, { hour: 'summer', rock: BLUE, sand: o.sand, home: [true, false] }); stand(sc, 'other', { ...OTHER, pose: 'give' }, 15.4, 6.4, 0); }
export const riseAt = (f: number): P3 => [SAND[0] + HX, SAND[1] + .8 + f * 5, SAND[2] + HZ], spread = (f: number): P3 => { const u = -4.6 + 9.2 * f, [x, z] = at(u, 0); return [SAND[0] + x, TOP + .9, SAND[2] + z]; };
export function both(sc: FieldScene) {
    valley(sc, { hour: 'summer', rock: BLUE, sand: OCHRE, home: [true, true] }); home(sc); stand(sc, 'other', { ...OTHER, glad: true }, 4, 6, 0); sc.beast('ass', { kind: 'ass' }, at(1.4, -2.6), 0);
}

// stage four and five: rain, floods, winds
/** A heavy cloud: round heaps on one flat dark foot. It is a cloud and nothing else. */
export function cloud(dark = false): Box[] {
    const b: Box[] = [], S = Math.SQRT1_2, ks = dark ? ['goatHair@1', 'stone@-1', 'stone', 'stoneL@-1'] : ['stone@-1', 'stone', 'stoneL', 'robeGrey@1'];
    for (const [u, r, d] of [[-5.4, 1.3, 0], [-3.3, 2, .6], [-.7, 2.7, 0], [2, 2.2, .7], [4.1, 1.6, 0], [5.6, 1, .4]] as const) for (let y = 0; y < r - .1; y += .4) { const R = Math.sqrt(r * r - y * y), k = ks[y < .3 ? 0 : y < .9 ? 1 : y > r - .8 ? 3 : 2]!; for (const [p, q] of [[1, .45], [.8, .8], [.45, 1]] as const) b.push([u * S + d - R * p, y, -u * S + d - R * q, 2 * R * p, .42, 2 * R * q, k]); }
    return b;
}
export const cloudAt = (f: number): P3 => pos(mix(-15, -9, f), 2, 13.6);
/** Foam where the water comes, and where it breaks against what stands in it. */
export const foam = (n: number, seed_ = 1): Box[] => { const b: Box[] = [], r = rng(300 + seed_ + n); for (let i = 0; i < 30; i++) { const v = (r() - .5) * 9, u = -Math.abs(v) * .5 - r() * 3, [x, z] = at(u, v), s = .3 + r() * .5; b.push([x - s * .7, .02, z - s * .3, s * 1.4, .08 + r() * .14, s * .6, i % 3 ? 'linen' : 'tent@-1']); } return b; };
/** Where the water beats: along the foot of the rock, or along the two seen walls of the house on the sand. */
export function surf(sc: FieldScene, where: 'rock' | 'sand' | 'none', n: number) {
    if (where === 'none') { sc.drop('surf'); return; } const k = n % 4;
    sc.thing('surf', where + k, () => { const b: Box[] = [], r = rng(320 + k); if (where === 'rock') for (let i = 0; i < 44; i++) { const u = -19 + r() * 18, line = (() => { for (let v = 11; v > -2; v -= .3) { const [x, z] = at(u, v); if (ground(x, z) > .3) return v; } return -99; })(); if (line < 0) continue; const [x, z] = at(u, line + .4 + r() * .9), s = .22 + r() * .4; b.push([x - s, .02, z - s * .5, s * 2, .08 + r() * .22, s, i % 3 ? 'linen' : 'tent@-1']); }
        else for (let i = 0; i < 40; i++) { const t = r(), front = r() > .45, x = SAND[0] + (front ? -HX + t * HX * 2 : HX + .1 + r() * .5), z = SAND[2] + (front ? HZ + .1 + r() * .5 : -HZ + t * HZ * 2), s = .24 + r() * .3; b.push([x - s / 2, .02, z - s / 2, front ? s * 2.2 : s, .1 + r() * .3, front ? s : s * 2.2, i % 3 ? 'linen' : 'tent@-1']); }
        return b; }, [0, 0, 0]);
}
export function run(sc: FieldScene, f: number, beat: number) { water(sc, f); const [u, v] = flood(f); if (f < .97) sc.thing('head', 'foam' + beat % 4, () => foam(beat % 4), pos(u, v)); else sc.drop('head'); }
/** One gust: long streaks of driven rain, and leaves torn off, going over from left to right. */
export function gust(sc: FieldScene, f: number, mid: number, v0: number) {
    if (f <= 0 || f >= 1) { sc.drop('gust'); trees(sc, .5); return; }
    sc.thing('gust', 'gust', () => { const b: Box[] = [], r = rng(341), S = Math.SQRT1_2; for (let i = 0; i < 16; i++) { const u = r() * 22 - 11, y = 1 + r() * 11, n = 10 + Math.floor(r() * 16); for (let k = 0; k < n; k++) { const a = u + k * .14; b.push([a * S - .09, y, -a * S - .09, .18, .05, .18, i % 2 ? 'stoneL@1' : 'robeGrey']); } } for (let i = 0; i < 12; i++) { const u = r() * 22 - 11, y = 1.5 + r() * 8; b.push([u * S, y, -u * S, .34, .16, .26, i % 2 ? 'leafL' : 'leafB']); } return b; }, pos(mid - 16 + 32 * f, v0), 26);
    trees(sc, .5 + 2.3 * Math.sin(f * Math.PI));
}
export function stormR(sc: FieldScene, o: { rain?: boolean; flood?: number }) {
    valley(sc, { hour: o.rain ? 'storm' : 'grey', flood: o.flood ?? 0, rock: SHUT, sand: undefined, bend: o.rain ? .5 : .25 }); sc.thing('cloud', o.rain ? 'dark' : 'cloud', () => cloud(o.rain), cloudAt(o.rain ? 1 : 0), 30); if (o.flood) surf(sc, 'rock', 0);
}
export const DRY: Point = [16.9, -3.6];
export function stormS(sc: FieldScene, o: { flood: number; gone: number; sag: number }) {
    valley(sc, { hour: 'storm', flood: o.flood, rock: SHUT, gone: o.gone, bend: .5 }); fallen(sc, 0, o.sag); sc.thing('cloud', 'dark', () => cloud(true), pos(8, -14, 9), 30); stand(sc, 'other', OTHER, ...DRY, 0); if (o.flood) surf(sc, 'sand', 0);
}
/** The sand under the house, as far as the water has taken it. */
export function sands(sc: FieldScene, gone: number) { const n = Math.round(gone * 16); sc.thing('pad', 'pad' + n, () => pad(n / 16), [0, 0, 0]); }
export function fallen(sc: FieldScene, f: number, sag = 1) { const n = Math.round(f * 36), g = Math.round(sag * 8); sc.thing('house', `fall${n}/${g}`, () => house({ ...SHUT, lamp: false, fall: n / 36, sag: g / 8 }), SAND); }
/** Timbers that the water carries off. */
export const drift = (i: number): Box[] => i % 2 ? [[-1.6, .05, -.3, 3.2, .4, .5, 'log'], [1.6, .1, -.26, .06, .3, .42, 'logEnd']] : [[-.3, .05, -1.3, .5, .4, 2.6, 'log@-1'], [-.5, .1, .2, .9, .2, .3, 'hay']];
export function after(sc: FieldScene, folk = true) {
    valley(sc, { hour: 'after', flood: 1, calm: true, rock: BLUE, gone: .55, home: [true, false] }); fallen(sc, 1); if (folk) home(sc); stand(sc, 'other', OTHER, 15.6, 7.6, 0);
}
export const ABOVE: P3[] = [up(floor, 9), up(SAND, 4.6)];
export const BOARDS: P3[] = [pos(-7.6, 17, .1), pos(7, 17, .1)], GOES: P3[] = [[ROCK[0] + .4, ROCK[1] + 2.4, ROCK[2] + 4.2], [SAND[0] + 2, 1.2, SAND[2] + 2.4]];
export const board: Box[] = sized([[-1.3, 0, -.9, 2.6, .24, 1.8, 'gopher'], [-1.12, .24, -.72, 2.24, .06, 1.44, 'tent'], ...[0, 1, 2].map((i): Box => [-.86, .3, -.5 + i * .42, 1.3 + (i % 2) * .4, .03, .12, 'post'])], 1.7);
/** The flood is up, and both houses stand in it: one on the rock, the other, further off, on the sand. */
export function cover(sc: FieldScene) { valley(sc, { hour: 'grey', flood: 1, rock: BLUE, sand: OCHRE, bend: 1.5 }); sc.setRain(true); surf(sc, 'rock', 0); sc.thing('cloud', 'dark', () => cloud(true), pos(-16.4, 2, 14.6), 30); sc.thing('cloud2', 'cloud', () => cloud(), pos(4.6, 2, 15.6), 30); return COVER; }
