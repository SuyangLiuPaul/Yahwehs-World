import type { Box } from '../core/contracts.ts';
import { animalBoxes, personBoxes, turn } from './figures.ts';
import { furnishingBoxes } from '../games/tabernacle/parts.ts';
import { LAMP_X, LAMP_TOP } from '../games/tabernacle/furniture.ts';
/** A screen texel of the diorama in cubits: the 96-texel canvas shows the 18-cubit tile, which is 18 x sqrt(2) = 25.5 cubits across on the screen. */
export const TEXEL = 18 * Math.SQRT2 / 96;
import { templePart, transformPart, placedOx, oxPlace, seaShade, OX_SCALE, templeLampstand, TEMPLE_LAMP_TOP } from '../games/temple/parts.ts';
import { SEA_LIFT, OX_SHADE } from '../games/temple/world.ts';
import { carving } from '../games/temple/masonry.ts';
import { OUTLINE_GOLD } from './mesh.ts';

/** B4 P1-8: one authored 96 x 72 scene per collection piece, built from the quest's own parts (logs, boards, figures,
 *  the measured furnishings). Authored on the 18 x 18 tile (x, z in -9..9, y up from 0); nothing here carries light.
 *  Base tile follows the quest: grass, earth, water (only a6.1 and a6.2), sand, paving. */
/** Ark 15: the leaf in the dove's beak is this many tile texels across (Gen 8:11). */
export const LEAF_TEXELS = 2;
/** A texel of the collection tile in cubits: the 18-cubit tile is fitted at 3 texels to the cubit (diorama.ts fitZoom). */
export const TILE_TEXEL = 1 / 3;
export type Base = 'grass' | 'earth' | 'water' | 'sand' | 'paving';
export interface Scene {
    base: Base; boxes: Box[]; water?: Box[]; flames?: Box[]; smoke?: boolean; loop?: 'none' | 'bob' | 'smoke' | 'flames' | 'water';
    /** a6.4 only: the bow of Gen 9:13 as flat bands in the backdrop sky, as in the scene (no blocks, no glow). */
    bow?: boolean;
    /** B4R4 item 3: a scene may set its own camera: the quarter it is seen from (`yaw`, the scene's convention: 45 degrees is the default) and the
     *  box the picture is fitted to (x0, z0, x1, z1 on the tile, and its height), so a subject can fill the picture and be seen square on. */
    view?: { yaw: number; bound: [number, number, number, number]; height: number };
}
/** The cherubim are seen with the wing plane 30 degrees from the picture plane, from the side on which the face toward the camera is the lit one. */
export const CHERUB_VIEW_YAW = Math.PI * 2 / 3;
const b = (x: number, y: number, z: number, w: number, h: number, d: number, k: string): Box => [x, y, z, w, h, d, k];
const at = (bs: Box[], x: number, y: number, z: number): Box[] => bs.map(q => [q[0] + x, q[1] + y, q[2] + z, q[3], q[4], q[5], q[6]] as Box);
const put = (bs: Box[], x: number, y: number, z: number, q = 0): Box[] => at(turn(bs, q), x, y, z);
const fit = (bs: Box[], size: number): Box[] => {
    const x0 = Math.min(...bs.map(q => q[0])), x1 = Math.max(...bs.map(q => q[0] + q[3])), z0 = Math.min(...bs.map(q => q[2])), z1 = Math.max(...bs.map(q => q[2] + q[5])), y1 = Math.max(...bs.map(q => q[1] + q[4]));
    const s = size / Math.max(x1 - x0, z1 - z0, y1, 1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    return bs.map(q => [(q[0] - cx) * s, q[1] * s, (q[2] - cz) * s, q[3] * s, q[4] * s, q[5] * s, q[6]] as Box);
};
const person = (robe: string, x: number, z: number, q = 0, o = {}): Box[] => put(personBoxes(robe, { ...o, q }, 40), x, 0, z, q);
const beast = (kind: string, x: number, z: number, q = 0, pose = 0): Box[] => put(animalBoxes(kind, pose), x, 0, z, q);

/** A log along x with pale end grain. */
const logX = (x: number, y: number, z: number, len: number, t = 1.3, k = 'log', end = 'logEnd'): Box[] =>
    [b(x, y, z, len, t, t, k), b(x - .15, y + .15, z + .15, .15, t - .3, t - .3, end), b(x + len, y + .15, z + .15, .15, t - .3, t - .3, end)];
const pile = (x: number, z: number, len: number, rows: number[], k = 'log', end = 'logEnd'): Box[] => {
    const out: Box[] = [], t = 1.3;
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) out.push(...logX(x, r * t * .9, z + (i - (n - 1) / 2) * (t + .08) + (rows[0]! - n) * 0, len - r * .4 + (i % 2) * .5, t, i % 2 ? 'gopherDark' : k, end)); });
    return out;
};
const horse = (x: number, z: number): Box[] => [b(x, 2.2, z, .6, .6, 5, 'beam'), b(x - .3, 0, z - .2, .5, 2.4, .5, 'beam'), b(x + .4, 0, z - .2, .5, 2.4, .5, 'beam'), b(x - .3, 0, z + 4.7, .5, 2.4, .5, 'beam'), b(x + .4, 0, z + 4.7, .5, 2.4, .5, 'beam')];
const post = (x: number, z: number, h: number, k = 'post', t = .5): Box => b(x - t / 2, 0, z - t / 2, t, h, t, k);
const rect = (x0: number, z0: number, x1: number, z1: number, t: number, h: number, k: string): Box[] => [b(x0, 0, z0, x1 - x0, h, t, k), b(x0, 0, z1 - t, x1 - x0, h, t, k), b(x0, 0, z0, t, h, z1 - z0, k), b(x1 - t, 0, z0, t, h, z1 - z0, k)];
const rod = (x: number, z: number, len: number, alongX = true): Box[] => Array.from({ length: Math.ceil(len / 1.5) }, (_, i) => alongX ? b(x + i * 1.5, 0, z, Math.min(1.5, len - i * 1.5), .45, .45, i % 2 ? 'deck' : 'gopherDark') : b(x, 0, z + i * 1.5, .45, .45, Math.min(1.5, len - i * 1.5), i % 2 ? 'deck' : 'gopherDark'));

/** Ark hull segment: planked walls (gopher bands), pitch optional. A hull is long, so the diorama shows a 12 x 6 cubit cut. */
function hull(o: { x0?: number; z0?: number; L: number; W: number; H: number; open?: boolean; pitch?: boolean; skip?: ('n' | 's' | 'e' | 'w')[]; roof?: boolean; gap?: boolean }): Box[] {
    const { x0 = -o.L / 2, z0 = -o.W / 2, L, W, H } = o, out: Box[] = [], skip = o.skip ?? [], bands = Math.ceil(H / 1.2);
    const key = (i: number) => o.pitch ? (i % 2 ? 'pitchSeam' : 'pitch') : (i % 2 ? 'gopherDark' : 'gopher');
    out.push(b(x0, 0, z0, L, .4, W, o.pitch ? 'pitch' : 'deck'));
    for (let i = 0; i < bands; i++) {
        const y = .4 + i * 1.2, h = Math.min(1.2, H - y); if (h <= 0) break;
        if (!skip.includes('s')) out.push(b(x0, y, z0 + W - .6, L, h, .6, key(i)));
        if (!skip.includes('n')) out.push(b(x0, y, z0, L, h, .6, key(i)));
        if (!skip.includes('w')) out.push(b(x0, y, z0, .6, h, W, key(i)));
        if (!skip.includes('e')) out.push(b(x0 + L - .6, y, z0, .6, h, W, key(i)));
    }
    for (let i = 0; i <= 4; i++) { const px = x0 + i * (L - .5) / 4; if (!skip.includes('s')) out.push(b(px, 0, z0 + W - .8, .5, H + .3, .8, 'post')); if (!skip.includes('n')) out.push(b(px, 0, z0, .5, H + .3, .8, 'post')); }
    if (o.roof) {
        const g = o.gap ? .9 : 0;
        out.push(b(x0 - .4, H, z0 - .4, L + .8, .5, (W - g) / 2 + .4, 'roof'), b(x0 - .4, H, z0 + (W + g) / 2, L + .8, .5, (W - g) / 2 + .4, 'roofB'));
        if (g) out.push(b(x0, H + .1, z0 + (W - g) / 2, L, .3, g, 'gap'));
    }
    return out;
}
const sack = (x: number, z: number, k = 'hay'): Box[] => [b(x, 0, z, 1.8, 1.7, 1.4, k), b(x + .45, 1.7, z + .35, .9, .5, .7, 'beam')];
const jar = (x: number, z: number, k = 'clay'): Box[] => [b(x, 0, z, 1.3, 1.7, 1.3, k), b(x + .25, 1.7, z + .25, .8, .4, .8, 'gap')];
const basket = (x: number, z: number): Box[] => [b(x, 0, z, 1.9, 1.2, 1.9, 'wicker'), b(x + .25, 1.2, z + .25, 1.4, .35, 1.4, 'hay')];
const crate = (x: number, z: number, k = 'gopher'): Box[] => [b(x, 0, z, 2, 1.6, 2, k), b(x, 1.6, z, 2, .3, 2, 'gopherDark')];
const bale = (x: number, z: number): Box[] => [b(x, 0, z, 2.4, 1.5, 1.6, 'hay'), b(x + .8, 0, z - .02, .2, 1.5, 1.64, 'beam'), b(x + 1.6, 0, z - .02, .2, 1.5, 1.64, 'beam')];

/** Tabernacle pieces. */
const furn = (kind: 'ark' | 'table' | 'lampstand' | 'incense', size: number) => {
    // two passes: the first gives the scale, the second the piece at the level of detail of that scale (lines one texel thick on the tile)
    const rough = furnishingBoxes(kind), wide = (i: 0 | 2) => Math.max(...rough.map(q => q[i] + q[i === 0 ? 3 : 5])) - Math.min(...rough.map(q => q[i])), span = Math.max(wide(0), wide(2), Math.max(...rough.map(q => q[1] + q[4])), 1);
    return fit(furnishingBoxes(kind, TEXEL / (size / span)).map(q => [...q] as Box), size);
};
/** The bronze altar of burnt offering: a hollow chest on a base, four horns, a grate line, a ramp of earth and stones (Exod 27:1-8). */
const bronzeAltar = (s = 1): Box[] => {
    const q = (x: number, y: number, z: number, w: number, h: number, d: number, k: string): Box => b(x * s, y * s, z * s, w * s, h * s, d * s, k);
    return [q(-4, 0, -4, 8, .6, 8, 'bronze@-1'), q(-3.6, .6, -3.6, 7.2, 3, 7.2, 'bronze'), q(-3.8, 3.6, -3.8, 7.6, .4, .8, 'bronze@1'), q(-3.8, 3.6, 3, 7.6, .4, .8, 'bronze@1'), q(-3.8, 3.6, -3, .8, .4, 6, 'bronze@1'), q(3, 3.6, -3, .8, .4, 6, 'bronze@1'),
        q(-3, 3.6, -3, 6, .2, 6, 'charcoal'), ...[-2, -.5, 1, 2.5].map(x => q(x, 3.7, -3, .35, .25, 6, 'iron')),
        ...[[-3.9, -3.9], [3.3, -3.9], [-3.9, 3.3], [3.3, 3.3]].map(([x, z]) => q(x!, 3.6, z!, .6, 1.4, .6, 'bronze@1')),
        q(4, 0, -2, 3, .8, 4, 'stone'), q(7, 0, -2, 2, .4, 4, 'stoneL')];
};
const board = (x: number, z: number, h = 7, along: 'x' | 'z' = 'x'): Box[] => along === 'x'
    ? [b(x, .7, z, 1.5, h, .5, 'gopherDark'), b(x + .2, .2, z + .1, .45, .5, .3, 'gold'), b(x + .85, .2, z + .1, .45, .5, .3, 'gold'), b(x - .05, 0, z - .1, .65, .6, .7, 'silver'), b(x + .8, 0, z - .1, .65, .6, .7, 'silver'), b(x, .7 + h * .35, z - .08, 1.5, .25, .66, 'gold'), b(x, .7 + h * .7, z - .08, 1.5, .25, .66, 'gold')]
    : [b(z, .7, x, .5, h, 1.5, 'gopherDark'), b(z + .1, .2, x + .2, .3, .5, .45, 'gold'), b(z + .1, .2, x + .85, .3, .5, .45, 'gold'), b(z - .1, 0, x - .05, .7, .6, .65, 'silver'), b(z - .1, 0, x + .8, .7, .6, .65, 'silver'), b(z - .08, .7 + h * .35, x, .66, .25, 1.5, 'gold'), b(z - .08, .7 + h * .7, x, .66, .25, 1.5, 'gold')];
const pillarPost = (x: number, z: number, h = 5): Box[] => [b(x - .3, 0, z - .3, .6, .5, .6, 'bronze'), b(x - .22, .5, z - .22, .44, h, .44, 'linen'), b(x - .3, h * .6, z - .3, .6, .3, .6, 'silver'), b(x - .3, h + .4, z - .3, .6, .3, .6, 'silver')];
const hangingX = (x0: number, x1: number, z: number, h: number, key: string, y = .8): Box[] => [b(x0, y, z - .1, x1 - x0, h, .2, key)];
const hangingZ = (x: number, z0: number, z1: number, h: number, key: string, y = .8): Box[] => [b(x - .1, y, z0, .2, h, z1 - z0, key)];

/** Temple pieces. */
const ashlar = (x: number, y: number, z: number, w: number, h: number, d: number, k = 'ashlar'): Box[] => [b(x, y, z, w, h, d, k), b(x + .05, y + h - .15, z + .05, w - .1, .15, d - .1, 'stoneL')];
const cedarLog = (x: number, y: number, z: number, len: number): Box[] => logX(x, y, z, len, 1.3, 'cedar', 'logEnd');
/** B4R1 step 19: cast metal carries its axis (the centre of the fitted part) so the shared renderer tones round parts by the angle of the true circle. */
const bronze = (kind: 'pillar' | 'sea' | 'laver' | 'ox' | 'cherub', size: number): Box[] => {
    const bs = fit(templePart(kind).map(q => [...q] as Box), size);
    const cx = (Math.min(...bs.map(q => q[0])) + Math.max(...bs.map(q => q[0] + q[3]))) / 2, cz = (Math.min(...bs.map(q => q[2])) + Math.max(...bs.map(q => q[2] + q[5]))) / 2;
    return bs.map(q => /@f-?\d+$/.test(q[6]) ? [q[0], q[1], q[2], q[3], q[4], q[5], `${q[6]}:${cx.toFixed(2)},${cz.toFixed(2)}`] as Box : q);
};

/** B4R2 (N-P3-7): a round cast part on the tile, axis at (0, 0). The wall is a ring of quarter-cubit cells (runs of at most three along x), each
 *  toned by its own angle on the true circle (`@f<n>:x,z`, see boxData), so the part reads round; the inside is chords that only show their tops. */
const ring = (y: number, h: number, outer: number, inner: number, key: string, cell = .25): Box[] => {
    const out: Box[] = [];
    for (let z = -outer; z < outer - 1e-6; z += cell) {
        let start = NaN, len = 0;
        const flush = () => { if (len) out.push(b(start, y, z, len * cell, h, cell, `${key}:0.00,0.00`)); len = 0; };
        for (let x = -outer; x < outer - 1e-6; x += cell) { const r = Math.hypot(x + cell / 2, z + cell / 2); if (r <= outer && r >= inner) { if (!len) start = x; len++; if (len === 3) flush(); } else flush(); }
        flush();
    }
    return out;
};
/** A round water surface (quarter-cubit chords), for a bowl. */
const waterDisc = (y: number, r: number, cell = .25): Box[] => {
    const out: Box[] = [];
    for (let z = -r; z < r - 1e-6; z += cell) { const e = Math.sqrt(Math.max(0, r * r - (z + cell / 2) ** 2)); if (e > .01) out.push(b(-e, y, z, 2 * e, .2, cell, 'silver')); }
    return out;
};
const disc = (y: number, h: number, r: number, key: string, cell = .25): Box[] => {
    const out = ring(y, h, r, Math.max(0, r - .5), key, cell), core = Math.max(0, r - .5);
    for (let z = -core; z < core - 1e-6; z += cell) { const e = Math.sqrt(Math.max(0, core * core - (z + cell / 2) ** 2)); if (e > .01) out.push(b(-e, y, z, 2 * e, h, cell, key)); }
    return out;
};
/** The bronze basin and its base (Exod 30:18; the text gives no size or form, so the form is the scene's hip-high bowl, drawn round). */
export const roundBasin = (): { boxes: Box[]; water: Box[] } => {
    const boxes: Box[] = [...disc(0, .6, 2.7, 'bronze@f-1'), ...disc(.6, .4, 1.7, 'bronze@f-1'), ...disc(1, 1.8, 1, 'bronze@f0'), ...disc(2.8, .45, 2.3, 'bronze@f-1'), ...disc(3.25, .5, 3.3, 'bronze@f0'),
        ...ring(3.75, .6, 3.9, 3.3, 'bronze@f0'), ...ring(4.35, .55, 4.2, 3.6, 'bronze@f1')];
    const water: Box[] = [];
    for (let z = -3.6; z < 3.6 - 1e-6; z += .25) { const e = Math.sqrt(Math.max(0, 3.6 * 3.6 - (z + .125) ** 2)); if (e > .01) water.push(b(-e, 4.4, z, 2 * e, .2, .25, 'silver')); }
    const k = 1.55, grow = (bs: Box[]) => bs.map(q => [q[0] * k, q[1] * k, q[2] * k, q[3] * k, q[4] * k, q[5] * k, q[6]] as Box);   // fills the tile as the other furnishings do
    return { boxes: grow(boxes), water: grow(water) };
};
/** Two linen curtains (Exod 26:1-6): each carries the cherubim work as a regular repeat in blue, purple and scarlet; blue loops run along the
 *  facing edges and gold clasps join them, "so that the tabernacle may be one whole". Laid flat on the sand, a hem round each. */
export const joinedCurtains = (): Box[] => {
    const out: Box[] = [];
    for (const side of [-1, 1]) {
        const x0 = side < 0 ? -8.4 : .7, w = 7.7;
        out.push(b(x0, 0, -6, w, .3, 12, 'linen@-1'), b(x0 + .3, .3, -5.7, w - .6, .08, 11.4, 'linen'));
        for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const mx = x0 + 1 + i * 2.4, mz = -4.9 + j * 2.4; ['blue', 'purple', 'scarlet'].forEach((k, n) => out.push(b(mx + n * .5, .38, mz, .5, .06, .5, k))); }
        for (let j = 0; j < 8; j++) out.push(b(side < 0 ? -.7 : .3, .3, -5.3 + j * 1.5, .4, .14, .4, 'blue'));
    }
    for (let j = 0; j < 8; j++) out.push(b(-.35, .34, -5.25 + j * 1.5, .7, .16, .3, 'gold'));
    return out;
};

export function authoredScene(gameId: string, quest: string): Scene | undefined {
    if (gameId === 'ark') return ark(quest);
    if (gameId === 'tabernacle') return tabernacle(quest);
    if (gameId === 'temple') return temple(quest);
    return undefined;
}

function ark(q: string): Scene | undefined {
    switch (q) {
        case 'a1.1': // a log pile with two sawhorses
            return { base: 'grass', boxes: [...pile(-7, -2, 9, [4, 3, 2]), ...horse(-1.5, 2.5), ...horse(3, 2.5), ...logX(-2.5, 3.5, 3.4, 8, 1.2, 'gopher'), b(5, 0, -6, 3, .25, 1.5, 'deck'), b(5.2, .25, -5.8, 3, .25, 1.5, 'deck')] };
        case 'a1.2': { // the floor outline and the cubit rod
            const out = [...rect(-7, -3.5, 7, 3.5, .35, .35, 'pitchSeam'), ...[[-7, -3.5], [7, -3.5], [-7, 3.5], [7, 3.5]].map(([x, z]) => post(x!, z!, 3, 'beam', .7)), ...rod(-7, 5.8, 12), ...rod(8.4, -3, 5.5, false)];
            return { base: 'grass', boxes: [...out, ...put(person('robeOchre', -9, 0, 0, { staff: true }), 0, 0, 0).map(q => [q[0] + 0, q[1], q[2], q[3], q[4], q[5], q[6]] as Box).filter(() => false)] };
        }
        case 'a1.3': return { base: 'grass', boxes: [...hull({ L: 14, W: 6, H: 4.2 }).filter(q => !(q[2] > 0.4 && q[1] > 2.6 && q[5] < 1))] };
        case 'a2.1': { // three decks
            const L = 14, W = 6, out: Box[] = hull({ L, W, H: 7.4, skip: ['s', 'w'] });
            for (const y of [2.6, 5.0]) { out.push(b(-L / 2, y, -W / 2, L, .4, W, 'deck')); for (let i = 0; i < 5; i++) out.push(post(-L / 2 + .6 + i * 3.2, W / 2 - .4, y, 'beam', .45)); }
            return { base: 'grass', boxes: out };
        }
        case 'a2.2': { // rooms: partition grid on a deck
            const L = 14, W = 6, out: Box[] = [b(-L / 2, 0, -W / 2, L, .4, W, 'deck'), ...rect(-L / 2, -W / 2, L / 2, W / 2, .6, 2.6, 'gopher').filter(r => r[2] < 0)];
            for (let i = 1; i < 4; i++) out.push(b(-L / 2 + i * L / 4 - .2, .4, -W / 2, .4, 2.2, W, 'gopherDark'));
            out.push(b(-L / 2, .4, -.2, L, 2.2, .4, 'gopherDark'), ...rect(-L / 2, -W / 2, -L / 2 + .6, W / 2, .6, 2.6, 'gopher'));
            return { base: 'grass', boxes: out };
        }
        case 'a2.3': { // pitch inside and out: a pitched hull end and the pot with its brush
            const h = hull({ L: 11, W: 6, H: 4, pitch: true });
            return { base: 'grass', boxes: [...at(h, 0, 0, -1.5), b(5, 0, 4.6, 2, 1.8, 2, 'clay'), b(5.2, 1.8, 4.8, 1.6, .3, 1.6, 'pitch'), b(7.4, .4, 4.4, .35, 3, .35, 'beam'), b(7.2, 3.2, 4.3, .75, .8, .55, 'pitch'), b(-8, 0, 4.6, 3.2, .25, 1.6, 'pitchSeam')] };
        }
        case 'a3.1': { // the door in the side (Gen 6:16): a pitched wall, no roof yet, the door open on its mouth, the way up to it laid
            const h = hull({ L: 11, W: 4.5, H: 6, pitch: true }).filter(r => !(r[2] > 1.2 && r[0] > -1.7 && r[0] < 1.6 && r[1] < 4.3 && r[1] > .3));
            return { base: 'grass', boxes: [...h,
                b(-1.6, .4, 1.75, 3.2, 4, .2, 'gap'),                                                            // the mouth
                b(-1.95, 0, 1.6, .4, 4.8, .7, 'post'), b(1.55, 0, 1.6, .4, 4.8, .7, 'post'), b(-1.95, 4.4, 1.6, 3.9, .45, .7, 'post'),   // the frame
                b(1.95, .4, 2.3, .3, 3.9, 2.9, 'door'), b(2.25, 1.2, 2.5, .12, .3, 2.5, 'beam'), b(2.25, 3, 2.5, .12, .3, 2.5, 'beam'),   // the leaf, swung open
                b(-1.5, .25, 2.25, 3, .3, 1.3, 'deck'), b(-1.5, .12, 3.55, 3, .28, 1.5, 'deckB'), b(-1.5, 0, 5.05, 3, .22, 1.7, 'deck')] };   // threshold and the way up
        }
        case 'a3.2': { // roof and the cubit at the top
            return { base: 'grass', boxes: hull({ L: 13, W: 6, H: 4.2, roof: true, gap: true }) };
        }
        case 'a4.1': // food stores
            return { base: 'grass', boxes: [...at(hull({ L: 16, W: 7, H: 2.2, skip: ['s', 'e'] }), 0, 0, 0).filter(r => r[4] > 0 || true), ...sack(-6, -1.5), ...sack(-4, -1.5, 'hay'), ...at(sack(-5, -1.5), 0, 1.7, 0), ...jar(-1.5, -2), ...jar(-.1, -2), ...basket(1.5, -2.5), ...bale(4, -2.5), ...crate(-5, 1.5), ...jar(-2, 1.7), ...basket(.5, 1.7), ...bale(3.5, 1.3)].filter(Boolean) as Box[] };
        case 'a4.2': // two of every kind
            return { base: 'grass', boxes: [...beast('ox', -4.5, -3.3, 1), ...beast('ox', -4.5, -.2, 1), ...beast('camel', 2.5, -3.3, 1), ...beast('camel', 2.5, .3, 1, 1), ...beast('sheep', -5, 4, 1), ...beast('sheep', -2.5, 4, 1, 1), ...beast('goat', 1.5, 4.6, 1), ...beast('goat', 4.4, 4.6, 1, 1)] };
        case 'a4.3': { // clean animals by sevens: seven sheep, and one pair of the unclean beside them
            const out: Box[] = [];
            for (let i = 0; i < 7; i++) out.push(...beast('sheep', -6.5 + (i % 4) * 3.1, -4 + Math.floor(i / 4) * 3, 1, i % 2));
            out.push(...beast('swine', -6.5, 4.4, 1), ...beast('swine', -4, 4.4, 1, 1));
            return { base: 'grass', boxes: out };
        }
        case 'a5.1': { // the household goes in by the door (eight, in a file)
            const h = hull({ L: 9, W: 5, H: 5.5, skip: ['s'] }), out: Box[] = [...at(h, -1, 0, -2.5), b(-5.5, 0, 1.2, .6, 5.2, .6, 'post'), b(3.4, 0, 1.2, .6, 5.2, .6, 'post'), b(-5.5, 5.2, 1.2, 9.5, .5, .6, 'beam')];
            const robes = ['robeBlue', 'robeRed', 'robeGreen', 'robeOchre', 'robeGrey', 'robeBlue', 'robeRed', 'robeGreen'];
            robes.forEach((r, i) => out.push(...person(r, -8 + i * 2.1, 4.8, 0, { beard: i === 0, pose: i % 2 })));
            return { base: 'grass', boxes: out };
        }
        case 'a5.2': // the door is shut
            // Gen 7:16: the finished ark, roofed and pitched, its door shut flush in the side. No ramp, no one outside.
            return { base: 'grass', boxes: [...hull({ L: 14, W: 6, H: 4.6, roof: true, gap: true, pitch: true }),
                b(-1.1, .4, 2.95, 2.2, 3, .12, 'door'), b(-1.4, .2, 2.9, .3, 3.5, .2, 'post'), b(1.1, .2, 2.9, .3, 3.5, .2, 'post'), b(-1.4, 3.4, 2.9, 2.8, .3, .2, 'post'), b(-1.1, 1.8, 3.02, 2.2, .25, .1, 'post')] };
        case 'a6.1': // water lifts the ark; it rests
            return { base: 'water', loop: 'bob', boxes: hull({ L: 13, W: 6, H: 4.6, roof: true, gap: true }), water: [b(-9, 0.2, -9, 18, .3, 18, 'silver')] };
        case 'a6.2': { // the dove, with the leaf, over the roof; water still stands
            // B4R3 item 14 (R2-P2-12): the scene's own dove (wings, the leaf in her beak) at twice the scene's texel size. The a6.2 frame is 2 texels to
            // the cubit and the tile 3.76, so she is drawn at 4 / 3.76 of her size: about seven texels across. She was a white block as big as a cabin.
            const k = 4 / (1 / TEXEL), dove = animalBoxes('doveleaf', 1).map(r => [r[0] * k, r[1] * k, r[2] * k, r[3] * k, r[4] * k, r[5] * k, r[6]] as Box);
            // B4R4 item 16 (R3-P3-6): the leaf could not be seen at dialog size (it was a fraction of a texel). It is two texels of `leaf` at her beak.
            const mid = (i: 0 | 2) => dove.reduce((n, r) => n + r[i] + r[(i + 3) as 3 | 5] / 2, 0) / dove.length;   // she holds it out before her: the leaf clears her head
            for (const r of dove) if (r[6] === 'leaf') { const dx = r[0] + r[3] / 2 - mid(0), dz = r[2] + r[5] / 2 - mid(2), dl = Math.hypot(dx, dz) || 1, cx = r[0] + r[3] / 2 + dx / dl * TILE_TEXEL, cz = r[2] + r[5] / 2 + dz / dl * TILE_TEXEL, w = LEAF_TEXELS * .75 * TILE_TEXEL; r[0] = cx - w / 2; r[2] = cz - w / 2; r[3] = r[5] = w; r[4] = Math.max(r[4], TILE_TEXEL); }
            return { base: 'water', boxes: [...hull({ L: 12, W: 6, H: 4.4, roof: true, gap: true }), ...at(dove, 2.5, 6.6, 3)], water: [b(-9, 0.2, -9, 18, .3, 18, 'silver')], loop: 'water' };
        }
        case 'a6.3': { // out of the ark: the altar to Yahweh, smoke over the offering
            const out: Box[] = [];
            for (let y = 0; y < 3; y++) for (let i = 0; i < 3 - (y > 1 ? 1 : 0); i++) for (let j = 0; j < 3; j++) out.push(b(-3.6 + i * 2.4 + (y > 1 ? 1.2 : 0), y * 1.6, -3.6 + j * 2.4, 2.3, 1.6, 2.3, (i + j + y) % 2 ? 'stone' : 'stoneL'));
            out.push(b(-2.2, 4.8, -2.2, 4.4, .8, 4.4, 'logEnd'), b(-1.6, 5.6, -1.6, 3.2, .8, 3.2, 'charcoal'));
            return { base: 'grass', boxes: out, flames: [b(-1.2, 6.4, -.4, .5, .9, .5, 'flame'), b(.2, 6.4, .3, .5, 1.1, .5, 'fire'), b(.9, 6.4, -.8, .4, .8, .4, 'flame')], smoke: true, loop: 'smoke' };
        }
        case 'a6.4': // the bow in the cloud (Gen 9:13), over the ark at rest on dry ground: flat bands in the sky, as in the scene
            return { base: 'grass', bow: true, boxes: at(hull({ L: 11, W: 4.6, H: 3.4, roof: true, gap: true, pitch: true }), 0, 0, 1.5) };
    }
    return undefined;
}

function tabernacle(q: string): Scene | undefined {
    switch (q) {
        case 't1.1': { // two craftsmen at a bench
            const bench = [b(-3.5, 2.2, -1.2, 7, .5, 2.4, 'gopherDark'), b(-3.2, 0, -1, .6, 2.2, .6, 'beam'), b(2.6, 0, -1, .6, 2.2, .6, 'beam'), b(-3.2, 0, .5, .6, 2.2, .6, 'beam'), b(2.6, 0, .5, .6, 2.2, .6, 'beam'), b(-3.3, 1.1, -.4, 6.6, .3, .8, 'beam')];
            return { base: 'sand', boxes: [...bench, b(-2, 2.7, -.6, 3.4, .5, 1, 'gopherDark'), b(1.6, 2.7, -.4, .5, .5, .5, 'iron'), b(0, 2.7, .3, 1.4, .3, .35, 'gold'), ...person('robeBlue', -2.6, 3.4, 2, { work: true, pose: 1 }), ...person('robeRed', 2.6, 3.4, 2, { work: true }), ...at(board(-7, -4), 0, 0, 0), b(5, 0, -3, 1.2, 3, 1.2, 'gold'), b(6.6, 0, -3, 1.2, 2, 1.2, 'silver')] };
        }
        case 't1.2': { // eight gift piles
            const piles: Box[][] = [
                [b(0, 0, 0, 2, .5, 1.2, 'gold'), b(.3, .5, .1, 1.4, .5, 1, 'gold'), b(.6, 1, .2, .8, .5, .8, 'gold')],
                [b(0, 0, 0, 2, .5, 1.2, 'silver'), b(.3, .5, .1, 1.4, .5, 1, 'silver'), b(.6, 1, .2, .8, .5, .8, 'silver')],
                [b(0, 0, 0, 2, .5, 1.2, 'bronze'), b(.3, .5, .1, 1.4, .5, 1, 'bronze'), b(.6, 1, .2, .8, .5, .8, 'bronze')],
                [b(0, 0, 0, 2, .5, 1.4, 'blue'), b(.1, .5, .1, 1.8, .5, 1.2, 'purple'), b(.2, 1, .2, 1.6, .5, 1, 'scarlet')],
                [b(0, 0, 0, 2, 1.8, 1.4, 'linen'), b(0, .5, -.02, 2, .12, 1.44, 'tentB'), b(0, 1.1, -.02, 2, .12, 1.44, 'tentB')],
                [b(0, 0, 0, 2, 1.4, 1.4, 'goatHair'), b(0, .6, -.02, 2, .12, 1.44, 'post')],
                [b(0, 0, 0, 2, 1.4, 1.4, 'scarlet'), b(0, .6, -.02, 2, .12, 1.44, 'robeRed')],
                [b(0, 0, 0, .6, 2.2, .6, 'gopherDark'), b(.7, 0, 0, .6, 2.2, .6, 'gopherDark'), b(1.4, 0, 0, .6, 2.2, .6, 'gopherDark'), b(.35, 0, .7, .6, 2.2, .6, 'gopherDark'), b(1.05, 0, .7, .6, 2.2, .6, 'gopherDark')],
            ];
            const out: Box[] = [];
            piles.forEach((p, i) => out.push(...at(p, -7.8 + (i % 4) * 4.4, 0, -3.4 + Math.floor(i / 4) * 5)));
            return { base: 'sand', boxes: [...out, ...jar(-1, 7.2), ...jar(.8, 7.2, 'hide')] };
        }
        case 't2.1': // one board with its two tenons and two silver sockets
            return { base: 'sand', boxes: fit([...board(-.75, 0, 10), b(-2.2, 0, 1.2, 1.4, .6, 1, 'silver'), b(1.6, 0, 1.2, 1.4, .6, 1, 'silver')], 15) };
        case 't2.2': { // boards for every side
            const out: Box[] = [];
            for (let i = 0; i < 5; i++) out.push(...board(-6 + i * 1.6, -4, 6.5), ...board(-6 + i * 1.6, 4, 6.5));
            for (let i = 0; i < 3; i++) out.push(...board(-6, -2.4 + i * 1.6, 6.5, 'z' as 'z'));
            return { base: 'sand', boxes: out };
        }
        case 't3.1': // fine linen curtains joined by loops of blue and clasps of gold (Exod 26:1-6)
            return { base: 'sand', boxes: joinedCurtains() };
        case 't3.2': { // goat-hair curtains: eleven, in a five and a six
            const out: Box[] = [];
            for (let i = 0; i < 11; i++) out.push(b(-8 + (i % 6) * 2.7, .1 + (i < 6 ? 0 : .02), i < 6 ? -4 : .6, 2.6, .5, 4, i % 2 ? 'goatHair' : 'post'), b(-7.9 + (i % 6) * 2.7, .6, i < 6 ? -3.8 : .8, 2.4, .1, .3, 'beam'));
            return { base: 'sand', boxes: out };
        }
        case 't3.3': { // four layers, in order: linen, goat hair, red-dyed rams, the outer hide
            const out: Box[] = [];
            const frame = [b(-7, 0, -3, .6, 4, 6, 'gopherDark'), b(6.4, 0, -3, .6, 4, 6, 'gopherDark'), b(-7, 4, -3, 14, .35, 6, 'gopherDark')];
            out.push(...frame);
            const layers: [string, number][] = [['linen', 0], ['goatHair', 1.2], ['scarlet', 2.4], ['hide', 3.6]];
            layers.forEach(([k, i]) => out.push(b(-7.4 + i * .0, 4.35 + (i / 1.2) * .5, -3.4 + i * .0, 14.8 - i * 2.4, .5, 6.8, k)));
            return { base: 'sand', boxes: out.map(r => r.slice() as Box) };
        }
        case 't4.1': return { base: 'sand', boxes: furn('ark', 14), loop: 'none' };
        case 't4.2': { // the ark brought in, the veil hung on four pillars
            const out: Box[] = [...at(furn('ark', 7), 0, 0, 2.5)];
            for (const x of [-6, -2, 2, 6]) out.push(b(x - .3, 0, -2.3, .6, 6.6, .6, 'gopherDark'), b(x - .35, 0, -2.4, .7, .5, .8, 'silver'), b(x - .35, 6.2, -2.4, .7, .5, .8, 'gold'));
            out.push(b(-6, 1.2, -2.15, 12, 5, .3, 'purple'), b(-6, 4.2, -2.1, 12, .8, .3, 'blue'), b(-6, 2.4, -2.1, 12, .8, .3, 'scarlet'));
            return { base: 'sand', boxes: out, loop: 'none' };
        }
        case 't4.3': { // the table and the lampstand; a flame stands on each of the seven lamps (B4R3 item 11: they follow the authored lampstand)
            const k = 8.6 / 3.04, stand = furnishingBoxes('lampstand', TEXEL / k).map(q => [q[0] * k, q[1] * k, q[2] * k, q[3] * k, q[4] * k, q[5] * k, q[6]] as Box);
            return { base: 'sand', boxes: [...at(furn('table', 7.4), -4.7, 0, 0), ...at(stand, 4.5, 0, 0)], loop: 'flames', flames: LAMP_X.map(x => b(4.5 + x * k - .2, LAMP_TOP * k, -.2, .4, .6, .4, 'flame')) };
        }
        case 't4.4': return { base: 'sand', boxes: furn('incense', 12), loop: 'smoke', smoke: true };
        case 't4.5': { // the screen at the entrance, on five pillars
            const out: Box[] = [];
            for (let i = 0; i < 5; i++) out.push(b(-7.3 + i * 3.6, 0, -.3, .6, 6.4, .6, 'gopherDark'), b(-7.4 + i * 3.6, 0, -.4, .8, .5, .8, 'bronze'), b(-7.4 + i * 3.6, 6.1, -.4, .8, .4, .8, 'gold'));
            out.push(b(-7, 1.4, -.15, 14.2, 4.6, .3, 'blue'), b(-7, 4.5, -.1, 14.2, .8, .3, 'purple'), b(-7, 2.6, -.1, 14.2, .8, .3, 'scarlet'), b(-7, 1.4, -.1, 14.2, .5, .3, 'linen'));
            return { base: 'sand', boxes: out };
        }
        case 't5.1': return { base: 'sand', boxes: fit(bronzeAltar(), 14), flames: [b(-1.2, 5.6, -.5, .6, 1.2, .6, 'flame'), b(.4, 5.6, .6, .6, 1.4, .6, 'fire'), b(1.2, 5.6, -1, .5, 1, .5, 'flame')], loop: 'smoke', smoke: true };
        case 't5.2': { // the basin on its base, round as in the scene
            const basin = roundBasin();
            return { base: 'sand', boxes: basin.boxes, water: basin.water, loop: 'water' };
        }
        case 't5.3': { // measure the court: the outline, with the rod
            const out: Box[] = [...rect(-8, -4, 8, 4, .35, .35, 'pitchSeam'), ...[[-8, -4], [8, -4], [-8, 4], [8, 4]].map(([x, z]) => post(x!, z!, 3.2, 'beam', .7)), ...rod(-8, 5.6, 16), ...rod(8.4, -4, 8, false), b(-1.5, 0, -.8, 3, .6, 1.6, 'tentB')];
            return { base: 'sand', boxes: out };
        }
        case 't5.4': { // posts on every side of the court
            const out: Box[] = [];
            for (let i = 0; i <= 10; i++) { out.push(...pillarPost(-8 + i * 1.6, -4, 4.6), ...pillarPost(-8 + i * 1.6, 4, 4.6)); }
            for (let i = 1; i < 5; i++) out.push(...pillarPost(-8, -4 + i * 1.6, 4.6), ...pillarPost(8, -4 + i * 1.6, 4.6));
            return { base: 'sand', boxes: out };
        }
        case 't5.5': { // finished: the tent in its court
            const out: Box[] = [];
            for (let i = 0; i <= 10; i++) { out.push(...pillarPost(-8 + i * 1.6, -5.2, 3.6), ...pillarPost(-8 + i * 1.6, 5.2, 3.6)); }
            for (let i = 1; i < 6; i++) out.push(...pillarPost(-8, -5.2 + i * 1.7, 3.6), ...pillarPost(8, -5.2 + i * 1.7, 3.6));
            out.push(...hangingX(-8, 8, -5.2, 2.8, 'linen'), ...hangingX(-8, 8, 5.2, 2.8, 'linen'), ...hangingZ(-8, -5.2, 5.2, 2.8, 'linen'), ...hangingZ(8, -5.2, 5.2, 2.8, 'linen'));
            out.push(b(-1.5, 0, -2.2, 8, 3.6, 4.4, 'hide'), b(-1.6, 3.6, -2.4, 8.2, .5, 4.8, 'hide'), b(-1.6, 3.6, -2.4, 8.2, .3, .6, 'scarlet'), b(-1.6, 3.6, 1.8, 8.2, .3, .6, 'scarlet'), b(-1.7, 3.3, -2.5, .5, 1, 5, 'goatHair'));
            out.push(...at(fit(bronzeAltar(), 3.2), -5.3, 0, 0), ...at(bronze('laver', 2.6), -3, 0, 2.6));
            return { base: 'sand', boxes: out };
        }
    }
    return undefined;
}

function temple(q: string): Scene | undefined {
    switch (q) {
        case 's1.1': { // a stack of cedar logs with pale ends
            const out: Box[] = [];
            [5, 4, 3, 2].forEach((n, r) => { for (let i = 0; i < n; i++) out.push(...cedarLog(-6.5 + r * .3, r * 1.15, -4 + (i - (n - 1) / 2 + 2) * 1.5 + 1.3 - r * .0, 12 - r * .6)); });
            out.push(...cedarLog(-5, 0, 5, 9), ...cedarLog(-5, 1.2, 5, 9), b(-6.4, 0, 3.7, .6, 1.4, .5, 'beam'), b(3.8, 0, 3.7, .6, 1.4, .5, 'beam'));
            return { base: 'paving', boxes: out };
        }
        case 's1.2': { // three dressed blocks on a sledge
            const out: Box[] = [b(-8, 0, -1, 14, .6, 5.6, 'beam'), b(-8.8, 0, -.6, 1.6, .5, 4.8, 'beam'), b(-8, -0, -1.3, 14, .3, .3, 'beam'), ...ashlar(-6.6, .6, -.6, 4.2, 2.8, 4.6), ...ashlar(-1.8, .6, -.6, 4.2, 2.8, 4.6), ...ashlar(-4.2, 3.4, -.4, 4.2, 2.4, 4.2), b(6.2, 0, 1.6, .4, 2.4, .4, 'beam'), b(6.2, 0, -2, .4, 2.4, .4, 'beam')];
            out.push(...ashlar(2, 0, -6, 4, 2.4, 3), ...person('robeGrey', 6.2, -2.8, 0, { work: true, pose: 1 }));
            return { base: 'paving', boxes: out };
        }
        case 's2.1': { // measure the house: the footprint in a low course, with the rod
            const out: Box[] = [...rect(-8, -3.4, 8, 3.4, .9, 1.1, 'ashlar'), b(-8.2, 0, -3.6, .3, 1.5, .3, 'beam'), b(7.9, 0, -3.6, .3, 1.5, .3, 'beam'), b(-8.2, 0, 3.3, .3, 1.5, .3, 'beam'), b(7.9, 0, 3.3, .3, 1.5, .3, 'beam'), ...rod(-8, 5.2, 16)];
            return { base: 'paving', boxes: out };
        }
        case 's2.2': { // the porch in front of the house
            const out: Box[] = [...rect(-1, -3.6, 8, 3.6, 1.1, 4.4, 'ashlar'), b(-8, 0, -3.6, 7, 5.6, 7.2, 'ashlar@-1'), b(-8.1, 5.6, -3.7, 7.2, .5, 7.4, 'cedar'), b(5.8, 0, -1.2, 2.2, 3.2, .4, 'gap'), b(-1.1, 4.4, -3.7, 9.2, .5, 7.4, 'cedar'), b(-4.2, 0, 3.7, 1.4, 1.2, .6, 'door')];
            return { base: 'paving', boxes: out };
        }
        case 's2.3': { // side chambers in three storeys against the house
            const out: Box[] = [b(-4, 0, -3.4, 8, 6.6, 6.8, 'ashlar'), b(-4.1, 6.6, -3.5, 8.2, .5, 7, 'cedar')];
            for (let s = 0; s < 3; s++) { const y = s * 2.2, w = 2 + s * .5; out.push(b(4, y, -3.4, w, 2.1, 6.8, s % 2 ? 'ashlar@-1' : 'ashlar'), b(4, y + 2.1, -3.4, w + .2, .25, 6.8, 'cedar'), b(4 + w - .01, y + .6, -2, .3, 1.2, .5, 'gap'), b(4 + w - .01, y + .6, 1.4, .3, 1.2, .5, 'gap')); }
            return { base: 'paving', boxes: out };
        }
        case 's3.1': { // cedar lining and a floor, cut away to show them
            const out: Box[] = [b(-8, 0, -5, 16, .5, 10, 'cedar@1')];
            for (let i = 0; i < 8; i++) out.push(b(-8 + i * 2, .5, -5, .08, .01, 10, 'cedar@-1'));
            for (let i = 0; i < 6; i++) out.push(b(-8, .5 + i * 1.1, -5.4, 16, 1.1, .6, i % 2 ? 'cedar' : 'cedar@1'));
            for (let i = 0; i < 5; i++) out.push(b(-8.5, .5 + i * 1.1, -5, .6, 1.1, 10, i % 2 ? 'cedar' : 'cedar@1'));
            out.push(b(-3, .55, 1, 5, .15, 1.6, 'cedar@-1'));
            return { base: 'paving', boxes: out };
        }
        case 's3.2': { // the inner sanctuary: a cube, cut away, empty
            const out: Box[] = [b(-6, 0, -6, 12, .5, 12, 'cedar@1'), ...Array.from({ length: 6 }, (_, i) => b(-6, .5 + i * 1.7, -6.4, 12, 1.7, .6, i % 2 ? 'cedar' : 'cedar@1')), ...Array.from({ length: 6 }, (_, i) => b(-6.4, .5 + i * 1.7, -6, .6, 1.7, 12, i % 2 ? 'cedar' : 'cedar@1'))];
            return { base: 'paving', boxes: out };
        }
        case 's3.3': { // two cherubim of olive wood, wing to wing (1 Kgs 6:23-27): each wing five cubits, the inner tips touching in the middle of the room
            // B4R4 item 3 (R3-P1-1): the scene's own figures at nine tenths, so the pair spans the tile; the picture is fitted to the pair and looks at the
            // wings nearly square on, so a cherub is about 30 texels high (it was 15) and its wings are seen as planes.
            const k = .9, pair = [...transformPart(templePart('cherub'), 0, 0, -5 * k, [k, k, k]), ...transformPart(templePart('cherub'), 0, 0, 5 * k, [k, k, k])];
            return { base: 'paving', boxes: [b(-6, 0, -9, 12, .4, 18, 'cedar@1'), ...at(pair, -1, .4, 0)], view: { yaw: CHERUB_VIEW_YAW, bound: [-4.5, -9, 3.5, 9], height: 10 * k + .4 } };
        }
        case 's3.4': { // the house overlaid with gold (1 Kgs 6:21-22), opened like the cedar room of s3.2: a floor and two walls, nothing in front
            // B4R3 item 14 (R2-P2-12): it read as a solid gold box. The walls are one quiet ground with the carving of the scene a step above it; the
            // floor is boards one step apart; the top of each wall is its own lit edge.
            const out: Box[] = [];
            for (let i = 0; i < 8; i++) out.push(b(-6 + i * 1.5, 0, -6, 1.5, .5, 12, i % 2 ? 'gold@-1' : 'gold'));
            out.push(b(-6, .5, -6.6, 12, 9, .6, 'gold@-1'), b(-6.6, .5, -6.6, .6, 9, 12.6, 'gold'));   // the wall that looks away from the sun is keyed a step up: both show the same ground
            carving(out, 'x', -6, 6, .2, 9.6, -6, true); carving(out, 'z', -6, 6, .2, 9.6, -6, true, false);
            return { base: 'paving', boxes: out };
        }
        case 's4.1': { // the inner court: three courses of dressed stone and a course of cedar beams
            const out: Box[] = [];
            for (let c = 0; c < 3; c++) out.push(...rect(-8, -6, 8, 6, 1.1, 1.3, c % 2 ? 'ashlar@-1' : 'ashlar').map(r => [r[0], c * 1.3, r[2], r[3], r[4], r[5], r[6]] as Box));
            for (let i = 0; i < 7; i++) out.push(b(-8 + i * 2.3, 3.9, -6, .8, .55, .8, 'cedar'), b(-8 + i * 2.3, 3.9, 5.2, .8, .55, .8, 'cedar'));
            return { base: 'paving', boxes: out };
        }
        case 's4.2': { // two bronze pillars
            const p = bronze('pillar', 14);
            return { base: 'paving', boxes: [...at(p, -3.2, 0, 0), ...at(p, 3.2, 0, 0)] };
        }
        case 's4.3': { // pomegranates on the capitals (1 Kgs 7:18-20)
            // B4R3 item 14 (R2-P2-12): the scene's round capital on the head of its shaft, with the two rows of pomegranates just proud of its belly
            // as the scene sets them. It was an older model with a square chequered top.
            const k = 14 / 9, cap = templePart('pillar').filter(q => q[1] >= 14 - 1e-9).map(q => [q[0] * k, (q[1] - 14) * k, q[2] * k, q[3] * k, q[4] * k, q[5] * k, /@f-?\d+$/.test(q[6]) ? `${q[6]}:0.00,0.00` : q[6]] as Box);
            const beads: Box[] = [], r = 12 / (2 * Math.PI) * 1.21, size = .3;
            for (let row = 0; row < 2; row++) for (let i = 0; i < 26; i++) { const a = (i + row / 2) / 26 * Math.PI * 2; beads.push(b((Math.cos(a) * r - size / 2) * k, (4 + 1.5 + row * .7) * k, (Math.sin(a) * r - size / 2) * k, size * k, size * k, size * k, i % 2 ? 'bronze@c1' : 'bronze@c0')); }
            return { base: 'paving', boxes: [...cap, ...beads] };
        }
        case 's4.4': { // Jachin and Boaz at the porch
            const p = bronze('pillar', 12);
            return { base: 'paving', boxes: [b(-3, 0, -4, 6, 8, 3, 'ashlar'), b(-1.1, 0, -3.9, 2.2, 3.8, .3, 'gap'), ...at(p, -5.6, 0, 1.2), ...at(p, 5.6, 0, 1.2)] };
        }
        case 's5.1': { // the Sea
            // B4R2: the cup stands on the paving (it floated 2.6 above it) and its water is a round surface inside the brim (it was a square that stuck out of the bowl)
            const k = 1.5, sea = at(bronze('sea', 15), 0, -1.75 * k, 0);
            return { base: 'paving', boxes: sea, water: waterDisc(4.7 * k, 4.4 * k), loop: 'water' };
        }
        case 's5.2': { // twelve oxen beneath: three to each of the four quarters
            // B4R4 item 4 (R3-P1-2): the scene's own oxen in the scene's own places (oxPlace: 2.4 apart, head, neck and shoulder outside the rim), each
            // with its outline id; the cup on their backs; the shade under the cup. The picture is fitted to the group.
            const k = 1.08, out: Box[] = transformPart(templePart('sea'), 0, SEA_LIFT * k, 0, [k, k, k]);
            for (let i = 0; i < 12; i++) { const [x, z, q] = oxPlace(i); out.push(...placedOx(i, x * k, z * k, q, { x: 1, z: 1 }, OX_SCALE * k)); }
            out.push(...seaShade(0, 0, OX_SHADE * k));
            return { base: 'paving', boxes: out, water: waterDisc((SEA_LIFT + 5.98) * k, 4.4 * k), loop: 'water', view: { yaw: Math.PI / 4, bound: [-7.8, -7.8, 7.8, 7.8], height: (SEA_LIFT + 6.75) * k } };
        }
        case 's6.1': { // ten lampstands, five and five
            // B4R4 item 6 (R3-P1-5): the temple's own solid stand (a base, a shaft, a head bar with its row of flame), each with its outline, five in
            // a row either side of the house's axis, the bars across the rows so that the five of a row stand apart. The wire stands read as racks.
            const out: Box[] = [], fl: Box[] = [], k = 1.3, m = turn(templeLampstand(TEXEL / k).map(q => [q[0] * k, q[1] * k, q[2] * k, q[3] * k, q[4] * k, q[5] * k, q[6]] as Box), 1);
            for (let i = 0; i < 10; i++) { const x = -7 + (i % 5) * 3.5, z = i < 5 ? -5.4 : 5.4; for (const q of at(m, x, 0, z)) (q[6].startsWith('flame') ? fl : out).push(q[6].startsWith('flame') ? q : [q[0], q[1], q[2], q[3], q[4], q[5], `${q[6]}#${OUTLINE_GOLD + i}`]); }
            return { base: 'paving', boxes: out, flames: fl, loop: 'flames', view: { yaw: Math.PI / 4, bound: [-8.6, -7.2, 8.6, 7.2], height: TEMPLE_LAMP_TOP * k + .8 } };
        }
        case 's6.2': { // the priests bring the ark to its place, under the wings of the cherubim (1 Kgs 8:6)
            // B4R4 item 3: the gilded pair wing to wing, seen as in s3.3; the ark stands before them under the meeting wings, a priest at each side
            // of the picture. No light is drawn.
            const k = .9, pair = [...transformPart(templePart('cherub'), 0, 0, -5 * k, [k, k, k], 0, 'gold'), ...transformPart(templePart('cherub'), 0, 0, 5 * k, [k, k, k], 0, 'gold')];
            const ark = turn(furn('ark', 4.4), 1);
            const out: Box[] = [b(-6, 0, -9, 12, .4, 18, 'cedar@1'), ...at(pair, -2.2, .4, 0), ...at(ark, .6, .4, 0)];
            out.push(...at(person('robeBlue', 3.6, -7.2, 3, { priest: true }), 0, .4, 0), ...at(person('robeBlue', 3.6, 7.2, 3, { priest: true }), 0, .4, 0));
            return { base: 'paving', boxes: out, loop: 'none', view: { yaw: CHERUB_VIEW_YAW, bound: [-5, -9, 4.5, 9], height: 10 * k + .4 } };
        }
        case 's6.3': { // the priests come out of the house
            const out: Box[] = [b(-8, 0, -5, 11, 6.4, 8, 'ashlar'), b(-8.1, 6.4, -5.1, 11.2, .5, 8.2, 'cedar'), b(2.2, 0, -1.4, .1, 3.6, 2.8, 'gap'), b(-8, 0, 3.1, 11, .3, 3, 'stoneL')];
            [0, 1, 2].forEach(i => out.push(...person('robeGrey', 4 + i * 1.8, 1 + (i % 2) * 1.2, 1, { priest: true, pose: i % 2 })));
            return { base: 'paving', boxes: out };
        }
    }
    return undefined;
}
void transformPart;
