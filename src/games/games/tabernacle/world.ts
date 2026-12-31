import type { Box, Choice, ReplayEntry } from '../../core/contracts.ts';
import type { ArkWorld, Moment } from '../ark/world.ts';
import { Dress, tentBoxes, herdSpots, rng, vnoise } from '../../engine/props.ts';
import { standClear } from '../../engine/motion.ts';
import { surroundings } from '../../engine/surroundings.ts';
import { turn } from '../../engine/figures.ts';

/** Ground box and the height it rises to; an optional sixth number is the height it starts at (a capital on its shaft). */
export type Subject = [number, number, number, number, number, number?];
export const TENT: Subject = [-30, -5.3, 0.5, 5.3, 10.5];
export const COURT: Subject = [-50, -25, 50, 25, 10.5];
export const ISLAND: Subject = [-84, -59, 84, 59, 11];
/** B4R3 item 12 (R2-P2-5): the interior quests frame the room the quest names, not the whole thirty-cubit tent, so the piece being placed is at
 *  least 64 px high at 1440 and 48 px on a phone. The Most Holy Place with the veil that closes it (t4.2); the middle of the Holy Place, where the
 *  table on the north and the lampstand on the south face each other (t4.3); the ten cubits before the veil (t4.4); the entrance and its screen (t4.5). */
export const MOST_HOLY: Subject = [-30, -5, -19.6, 5, 10], HOLY_MID: Subject = [-16, -5, -4, 5, 4], BEFORE_VEIL: Subject = [-20, -5, -10, 5, 4], ENTRANCE: Subject = [-8, -5.3, 1, 5.3, 10];
/** Quests framed at the exact fit of their subject, not at the ladder step below it. */
export const EXACT_FIT: ReadonlySet<string> = new Set(['t4.1', 't4.2', 't4.3', 't4.4', 't4.5']);
/** The ark of Exod 25:10 where it is drafted: two and a half cubits long, a cubit and a half wide, a cubit and a half high. */
export const ARK_DRAFT = { x: -25, z: 0, length: 2.5, width: 1.5, height: 1.5 } as const;
export const ARK_SLOTS = ['length', 'width', 'height'] as const;
/** Dash and gap of a drafted edge, in texels; a measured edge is solid. */
export const DRAFT_DASH = 3, DRAFT_GAP = 2, DRAFT_LINE = 1.5;
export const DRAFT_KEY = 'gold@-2', DRAFT_DONE_KEY = 'gold@c0';
/** The drafted ark as thin bars: the nine edges seen from the near side (the three that meet at the far foot are behind the box and are left out), an
 *  edge dashed until its measure is tapped, then solid gold. A dashed edge starts and ends on a dash, so every corner is closed. */
export function arkDraft(texel: number, measured: readonly string[] = [], near: { x: number; z: number } = { x: 1, z: 1 }): Box[] {
    const { x, z, length: L, width: W, height: H } = ARK_DRAFT, t = Math.max(.04, Math.min(.2, DRAFT_LINE * texel)), out: Box[] = [];
    const edge = (axis: 0 | 1 | 2, len: number, at: [number, number, number], slot: string) => {
        const solid = measured.includes(slot), key = solid ? DRAFT_DONE_KEY : DRAFT_KEY, size: [number, number, number] = [t, t, t];
        const bar = (from: number, n: number) => { const o: [number, number, number] = [at[0], at[1], at[2]]; o[axis] += from; size[axis] = n; out.push([o[0], o[1], o[2], size[0], size[1], size[2], key]); };
        if (solid) return bar(0, len);
        const dash = Math.max(DRAFT_DASH * texel, .1), n = Math.max(1, Math.round((len + DRAFT_GAP * texel) / (dash + DRAFT_GAP * texel))), gap = n > 1 ? (len - n * dash) / (n - 1) : 0;
        if (gap < texel * .9) return bar(0, len);
        for (let i = 0; i < n; i++) bar(i * (dash + gap), dash);
    };
    const x0 = x - L / 2, z0 = z - W / 2;
    const farX = near.x > 0 ? x0 : x0 + L - t, farZ = near.z > 0 ? z0 : z0 + W - t;
    for (const y of [0, H - t]) for (const zz of [z0, z0 + W - t]) if (y || zz !== farZ) edge(0, L, [x0, y, zz], 'length');
    for (const y of [0, H - t]) for (const xx of [x0, x0 + L - t]) if (y || xx !== farX) edge(2, W, [xx, y, z0], 'width');
    for (const xx of [x0, x0 + L - t]) for (const zz of [z0, z0 + W - t]) if (xx !== farX || zz !== farZ) edge(1, H, [xx, 0, zz], 'height');
    return out;
}
export const TABERNACLE_SUBJECTS: Record<string, Subject> = {
    't1.1': [-20, -14, 20, 14, 5], 't1.2': [-20, -14, 20, 14, 5],
    't2.1': [-17, -2, -13, 2, 10], 't2.2': TENT,
    't3.1': TENT, 't3.2': TENT, 't3.3': TENT,
    't4.1': MOST_HOLY /* B4R4 item 12: the frame is the Most Holy Place */, 't4.2': MOST_HOLY, 't4.3': HOLY_MID, 't4.4': BEFORE_VEIL, 't4.5': ENTRANCE,
    't5.1': [-2, -8, 28, 8, 5], 't5.2': [-2, -8, 28, 8, 5],
    't5.3': COURT, 't5.4': COURT, 't5.5': COURT,
};
export const QUEST_ORDER = Object.keys(TABERNACLE_SUBJECTS);
export const PATHS = [[[50, 0], [28, 0], [0, 0]], [[50, 0], [64, 8], [68, 38]], [[-62, -42], [-38, -36], [8, -34], [52, -32], [64, 8]]];
export type FurnishingKind = 'ark' | 'table' | 'lampstand' | 'incense' | 'altar';
export interface Furnishing { kind: FurnishingKind; x: number; z: number; scale: [number, number, number]; }
export interface SceneLine { a: [number, number, number]; b: [number, number, number]; kind: 'cord' | 'hem' | 'eave'; near: boolean }
/** Cords: from each eave, every ten cubits, to a peg this far out on the sand (the text gives cords and pegs, Exod 27:19, 35:18, and no measure). */
/** A board of the frame: one gold; the joint between two boards is drawn by the first pass (mesh.ts @j). */
export const BOARD = 'gold@j0';
export const CORD_REACH = 5, CORD_AT = [-5, -15, -25] as const;
export type SceneWorld = Pick<ArkWorld, 'structure' | 'near' | 'props' | 'flames' | 'figs' | 'flood' | 'lift' | 'forceCut' | 'hideAll' | 'length' | 'width' | 'height' | 'solid' | 'country'>;
export interface TabernacleWorld extends SceneWorld {
    at: string; stage: number; pieces: Furnishing[]; nearPieces: Furnishing[]; water: Box[];
    /** The ark as a drafted outline, with the measures already tapped (t4.1). */
    draft?: { measured: string[] };
    /** B4R3 item 10: lines the post pass draws exactly one texel wide at every zoom (a box that thin is a dotted line): the tent's cords with
     *  their pegs, the hem of the outer covering and the shadow under each eave. `near` lines go with the near side in the cutaway. */
    lines: SceneLine[];
    counts: { boards: number; sockets: number; bars: number; curtains: number; goatCurtains: number; clasps: number; posts: number; veilPosts: number; screenPosts: number; lamps: number };
}
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const band = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

/** Cubits, +x east. Every visible part is rebuilt from the same validated save prefix as the ark.
 * Architecture is box-authored; furnishings call the existing builders unchanged in parts.ts.
 * Unstated forms/placements are the choices already labelled by CONTENT.md. */
/** `opts.near`: the quarter the camera looks from (the sign of its x and of its z); the default is the south-east view every quest opens on.
 *  B4R3 item 7 (R2-P2-7): of each pair of opposite sides the one toward the camera goes to `near` (removed by the cutaway), the other to `structure`. */
export function tabernacleWorld(replay: ReplayEntry[], current?: { quest: string; choice: Choice }, moment?: Moment, opts: { near?: { x: 1 | -1; z: 1 | -1 } } = {}): TabernacleWorld {
    const near = opts.near ?? { x: 1, z: 1 };
    const by: Record<string, Choice> = Object.fromEntries(replay.map(e => [e.quest, e.choice]));
    if (current) by[current.quest] = current.choice;
    const at = current?.quest ?? (replay.length >= QUEST_ORDER.length ? 'finish' : replay.at(-1)?.quest ?? QUEST_ORDER[0]!);
    const stage = at === 'finish' ? 6 : Number(at[1]), mo = moment ?? { kind: '', t: 0 };
    const w: TabernacleWorld = { at, stage, structure: [], near: [], props: [], figs: [], flames: [], flood: 0, lift: 0,
        forceCut: stage === 4 || mo.kind === 'colour' && mo.t >= .9 || mo.kind === 'lamps', hideAll: false,
        length: 30, width: 10, height: 10, pieces: [], nearPieces: [], water: [], lines: [],
        counts: { boards: 0, sockets: 0, bars: 0, curtains: 0, goatCurtains: 0, clasps: 0, posts: 0, veilPosts: 0, screenPosts: 0, lamps: 0 } };
    const S = w.structure, N = w.near, counts = w.counts;
    const zSide = (sign: number) => sign === near.z ? N : S, xSide = (sign: number) => sign === near.x ? N : S;
    const put = (dest: Box[], x: number, y: number, z: number, a: number, b: number, c: number, colour: string) => { if (a > 0 && b > 0 && c > 0) dest.push([x, y, z, a, b, c, colour]); };
    const frame = by['t2.2'], board = by['t2.1']?.dims;
    const boardH = Math.min(50, board?.length ?? 0), boardW = Math.min(5, board?.width ?? 0);
    const boards = Math.max(0, Math.min(80, Math.floor(frame?.count ?? 0)));
    const addBoard = (x: number, z: number, west: boolean, i: number) => {
        // Walk uses 0.3-cubit board thickness and 0.22-high sockets. Thickness is explicitly unstated.
        const a = west ? .3 : boardW, c = west ? boardW : .3, dest = west ? xSide(-1) : zSide(z > 0 ? 1 : -1);
        // B4R4 item 9 (R3-P2-2): the boards are all one gold and meet (they alternated gold and gold@-1, which on the shaded inner face was gold and dark
        // brown blocks along the foot of the linen). A board's key is `gold@j0` (mesh.ts): the first pass draws the joint between two boards
        // as one texel a step down, wherever a board is three texels wide or more.
        void i; put(dest, x, .22, z, a, Math.max(.1, boardH - .22), c, BOARD);
        for (const f of [.08, .56]) put(dest, x + (west ? -.12 : boardW * f), 0, z + (west ? boardW * f : -.12), west ? .54 : boardW * .36, .22, west ? boardW * .36 : .54, 'silver');
        counts.boards++; counts.sockets += 2;
    };
    if (boardH && boardW) {
        if (!frame) addBoard(-15.75, -.15, false, 0);
        else for (let i = 0; i < boards; i++) {
            if (i < 20) addBoard(-30 + i * boardW, -5.3, false, i);
            else if (i < 40) addBoard(-30 + (i - 20) * boardW, 5, false, i);
            else if (i < 46) addBoard(-30.3, -4.5 + (i - 40) * boardW, true, i);
            else addBoard(-30.3, i === 46 ? -5.3 : 4.2 + (i - 47) * boardW, true, i);
        }
        if (boards >= 48) {
            const t = mo.kind === 'bars' ? band(mo.t, .15, .85) : 1;
            // N-P1-2: the bars run through rings on the boards (Exod 26:26-29) and the curtains hang over them. Once any covering is laid they sit on the
            // inner face (|z| 4.4, x -29.5), so no gold box lies outside the curtain envelope on the north, south and west faces; they show in the frame stage and in the cutaway.
            const covered = !!(by['t3.1']?.count || by['t3.2']?.count || by['t3.3']?.order);
            // B4R4 item 9 (R3-P2-2): once a covering is laid no bar is drawn. Outside the coverings hide them; inside the linen does (they lay on top of
            // the linen and crossed at the corner). They are counted all the same: the fifteen are there.
            for (const z of [-5.5, 5.3]) for (let i = 0; i < 5; i++) { if (!covered) put(zSide(z > 0 ? 1 : -1), -30 + (1 - t) * 32, 1.6 + i * 1.8, z, 30, .18, .18, 'gold'); counts.bars++; }
            for (let i = 0; i < 5; i++) { if (!covered) put(xSide(-1), -30.5, 1.6 + i * 1.8, -5 + (1 - t) * 12, .18, .18, 10, 'gold'); counts.bars++; }
        }
    }
    // Four coverings: lengths/counts stay the player's values, so wrong takes build visibly wrong.
    const linen = by['t3.1'], goat = by['t3.2'], order = by['t3.3']?.order;
    const colours: Record<string, string> = { linen: 'linen', goat: 'goatHair', ram: 'scarlet', outer: 'hide' };
    const layers = order ?? (goat?.count ? ['linen', 'goat'] : linen?.count ? ['linen'] : []);
    const shown = mo.kind === 'colour' ? Math.min(layers.length, Math.floor(mo.t * 4) + 1) : layers.length;
    for (let layer = 0; layer < shown; layer++) {
        const name = layers[layer]!, c = name === 'goat' ? goat : linen, length = c?.dims?.length ?? 0, width = c?.dims?.width ?? 0;
        const n = Math.min(20, Math.max(0, Math.floor(c?.count ?? 0))), colour = colours[name] ?? 'tentB';
        const drop = mo.kind === 'colour' && layer === shown - 1 ? Math.floor((1 - (mo.t * 4 % 1)) * 6) / 2 : 0;
        const y = 10 + layer * .125 + drop, roofWidth = Math.min(10, length), skirt = Math.max(0, (length - 10) / 2);
        for (let i = 0; i < n; i++) {
            const x = -(i + 1) * width, roofX = Math.max(-30, x), roofEnd = Math.min(0, x + width), span = Math.max(0, roofEnd - roofX);
            // The roof and the skirt on the camera's side are removed together in cutaway. The far side's inner fabric remains visible.
            put(N, roofX, y, -roofWidth / 2, span - .04, .1, roofWidth, colour);
            // B4R1 P1-14 a: the side faces carry drape folds, alternate 2-cubit columns in the covering's tone and one step darker (goat hair: goatHair and goatHair@-1;
            // outer covering: hide and hide@-1). Linen is plain. The outer covering hangs half a cubit beyond each long side.
            const over = name === 'outer' ? .5 : 0, fold = (cx: number) => name === 'linen' ? colour : Math.floor((cx + 60) / 2) % 2 ? `${colour}@-1` : colour;
            for (let cx = roofX; cx < roofX + span - 1e-6; cx += 2) {
                const cw = Math.min(2, roofX + span - cx) - (cx + 2 >= roofX + span ? .04 : 0);
                for (const sz of [-1, 1]) {
                    // Every skirt hangs outside the boards (Exod 26:7-14), so the room shows what 26:29 says of it: boards overlaid with gold. (Until 2026-12-22 the
                    // linen of the far side hung inside and the cutaway showed a white wall with coloured marks.)
                    const z = sz < 0 ? -5.3 - layer * .125 - over - (name === 'linen' ? .02 : 0) : 5.2 + layer * .125 + over + (name === 'linen' ? .12 : 0);
                    put(zSide(sz), cx, Math.max(0, y - skirt), z, cw, Math.min(skirt, y), .1, fold(cx));
                }
            }
            // Excess cloth turns down the rear wall instead of floating as a long flat roof.
            const rearTop = y - Math.max(0, -30 - (x + width)), rearBottom = Math.max(0, y - Math.max(0, -30 - x));
            if (x < -30) put(xSide(-1), -30.45 - layer * .125, rearBottom, -roofWidth / 2, .1, Math.max(0, rearTop - rearBottom), roofWidth, colour);
            // N-P2-12: the cherubim work is a regular repeat in blue, purple and scarlet at a 2-cubit pitch, on the roof.
            if (name === 'linen' && span > 0) for (let px = Math.ceil(roofX / 2) * 2 + 1; px < roofX + span - .4; px += 2) for (let m = 0; m < 3; m++) {
                const k = ['blue', 'purple', 'scarlet'][m]!;
                put(N, px - .2, y + .11, -3 + m * 3, .4, .02, .7, k);
            }
        }
        if (name === 'linen') { counts.curtains = n; counts.clasps = n >= 10 ? 50 : 0; }
        if (name === 'goat') counts.goatCurtains = n;
    }
    if (counts.clasps) for (let i = 0; i < 50; i++) put(N, -20, 10.12, -5 + i * .2, .12, .1, .1, 'gold');
    // B4 P1-14: the tent reads as a tent. Outer covering in warm hide brown, a 1-cubit band of ram-skin red along both eaves, a darker join
    // every 4 cubits across the roof, the doubled sixth goat-hair width as a dark band over the east front (Exod 26:9), and cords to pegs.
    const outerShown = layers.slice(0, shown).includes('outer'), outerLayer = layers.indexOf('outer'), roofY = 10 + Math.max(0, outerLayer) * .125, roofHalf = Math.min(10, (linen?.dims?.length ?? 0) || 10) / 2;
    if (outerShown) {
        for (const sz of [-1, 1]) put(zSide(sz), -30, roofY + .02, sz > 0 ? roofHalf - 1 : -roofHalf, 30, .1, 1, 'scarlet@-1');
        // B4R3 item 10 (R2-P2-3 a, R2-P3-8). The roof seams (.08 wide), the eave shadow (.08 high), the hem (.1 high) and the cords (.15 thick)
        // were boxes thinner than a texel at the finish zoom: they drew as dotted lines or not at all. The seams are gone. The eave shadow, the hem
        // and the cords are lines the post pass draws one texel wide at any zoom, behind whatever stands in front of them (world.lines).
        const face = roofHalf + .125 + Math.max(0, outerLayer) * .125 + .5 + .13, skirtLow = Math.max(0, roofY - Math.max(0, ((linen?.dims?.length ?? 0) - 10) / 2));
        for (const sz of [-1, 1] as const) {
            const near2 = sz === near.z;
            w.lines.push({ a: [-30, roofY - .25, sz * face], b: [0, roofY - .25, sz * face], kind: 'eave', near: near2 });      // the shadow under the eave
            w.lines.push({ a: [-30, skirtLow + .12, sz * face], b: [0, skirtLow + .12, sz * face], kind: 'hem', near: near2 });   // the hem of the outer covering, a cubit and a little above the ground
            for (const x of CORD_AT) w.lines.push({ a: [x, roofY - .3, sz * (face + .05)], b: [x, 0, sz * (face + CORD_REACH)], kind: 'cord', near: near2 });   // a cord from the eave to its peg
        }
    }
    if (layers.slice(0, shown).includes('goat') && (goat?.count ?? 0) >= 6) put(xSide(1), -.5, 7.2, -roofHalf - .1, .5, 2.8, roofHalf * 2 + .2, 'goatHair@-1');
    // Show the stacked four-colour edge at a cutaway corner without floating a second roof.
    if (layers.length === 4) for (let i = 0; i < 4; i++) put(near.x > 0 && near.z > 0 ? S : N, -30.4, 9.5 + i * .16, -5.35, 1.5, .14, 1, colours[layers[i]!]!);
    const curtain = (x: number, n: number, sockets: string, dest: Box[], height = 10) => {
        for (let i = 0; i < n; i++) { const z = -5 + i * 10 / Math.max(1, n - 1); put(dest, x - .15, 0, z - .15, .3, height, .3, 'gold'); put(dest, x - .28, 0, z - .28, .56, .22, .56, sockets); }
        for (let i = 0; i < 20; i++) put(dest, x - .03, 0, -5 + i * .5, .1, height - .1, .5, ['linen', 'blue', 'purple', 'scarlet', 'linen'][i % 5]!);
    };
    const ark = by['t4.1']?.dims, arkPlace = by['t4.2'];
    /* B4R4 item 12 (R3-P2-7): until the three measures are tapped the ark stands as a drafted outline (Exod 25:10) and the pills attach to it */
    const arkDone = ARK_SLOTS.filter(k => (ark?.[k] ?? 0) > 0);
    if (stage >= 4 && arkDone.length < 3) w.draft = { measured: arkDone };
    if (ark && arkDone.length === 3) (mo.kind === 'lamps' ? w.nearPieces : w.pieces).push({ kind: 'ark', x: arkPlace?.x ?? -25, z: arkPlace?.z ?? 0, scale: [(ark.length ?? 0) / 2.5, (ark.height ?? 0) / 1.5, (ark.width ?? 0) / 1.5] });
    if (arkPlace?.x !== undefined) { curtain(-20, 4, 'silver', S); counts.veilPosts = 4; }
    const lamp = by['t4.3'];
    if (lamp?.x !== undefined) {
        w.pieces.push({ kind: 'table', x: -10, z: -3, scale: [1, 1, 1] }, { kind: 'lampstand', x: lamp.x, z: lamp.z ?? 2.5, scale: [1, 1, 1] });
        counts.lamps = Math.min(14, Math.max(0, Math.floor(lamp.count ?? 0)));
        const lit = mo.kind === 'lamps' ? Math.min(counts.lamps, Math.floor(mo.t * 7.99) + 1) : counts.lamps;
        for (let i = 0; i < lit; i++) w.flames.push({ x: lamp.x + (i - 3) * .47, y: 3, z: lamp.z ?? 2.5 });
    }
    const gold = by['t4.4'];
    if (gold?.x !== undefined) w.pieces.push({ kind: 'incense', x: gold.x, z: gold.z ?? 0, scale: [1, 1, 1] });
    if (by['t4.5']?.x !== undefined) { curtain(0, 5, 'bronze', xSide(1)); counts.screenPosts = 5; }
    const altar = by['t5.1'];
    if (altar?.dims) w.pieces.push({ kind: 'altar', x: altar.x ?? 20, z: altar.z ?? 0, scale: [(altar.dims.length ?? 0) / 5, (altar.dims.height ?? 0) / 3, (altar.dims.width ?? 0) / 5] });
    if (stage >= 5 && (by['t5.5'] || at === 'finish')) w.flames.push({ x: altar?.x ?? 20, y: 1.8, z: altar?.z ?? 0, big: true });
    const laver = by['t5.2'];
    if (laver?.x !== undefined) {
        const x = laver.x, z = laver.z ?? 0;
        // The walk's illustrative hip-high basin, not the temple's wheeled laver.
        put(S, x - .6, 0, z - .6, 1.2, .2, 1.2, 'bronze@-1'); put(S, x - .18, .2, z - .18, .36, .9, .36, 'bronze');
        put(S, x - .9, 1.1, z - .9, 1.8, .25, 1.8, 'bronze');
        for (const s of [-1, 1]) { put(S, x - 1, 1.35, z + s * .9 - .1, 2, .25, .2, 'bronze@1'); put(S, x + s * .9 - .1, 1.35, z - .8, .2, .25, 1.6, 'bronze@1'); }
        w.water.push([x - .8, 1.38, z - .8, 1.6, .02, 1.6, 'silver']);
    }
    const court = by['t5.3']?.dims, posts = by['t5.4'];
    if (court) {
        const L = Math.min(200, court.length ?? 0), W = Math.min(100, court.width ?? 0), H = Math.min(25, court.height ?? 0);
        const n = Math.min(120, Math.max(0, Math.floor(posts?.count ?? 0))), progress = mo.kind === 'court' ? band(mo.t, 0, .35) : 1;
        for (let i = 0; i < 60; i++) {
            const x = i < 20 ? -L / 2 + i * L / 20 : i < 40 ? L / 2 - (i - 20) * L / 20 : i < 50 ? -L / 2 : L / 2;
            const z = i < 20 ? W / 2 : i < 40 ? -W / 2 : i < 50 ? -W / 2 + (i - 40) * W / 10 : W / 2 - (i - 50) * W / 10;
            if (!posts) { put(S, x - .15, 0, z - .15, .3, .5, .3, 'log'); continue; }
            if (i >= n) continue;
            counts.posts++;
            const gate = i >= 53 && i <= 56, alongX = i < 40, colour = gate ? ['blue', 'purple', 'scarlet', 'linen'][i % 4]! : 'linen';
            const grow = gate && mo.kind === 'court' ? band(mo.t, .32, .45) : progress;
            const dest = alongX ? zSide(z > 0 ? 1 : -1) : S;
            put(dest, x - .22, 0, z - .22, .44, H, .44, 'bronze'); put(dest, x - .3, H - .18, z - .3, .6, .18, .6, 'silver');
            const sx = i < 20 ? 1 : -1, sz = i < 50 ? 1 : -1, span = alongX ? L / 20 : W / 10;
            for (let k = 0; k < 5; k++) put(dest, x + (alongX ? sx * span * (k + (sx < 0 ? 1 : 0)) / 5 : 0), H * (1 - grow), z + (!alongX ? sz * span * (k + (sz < 0 ? 1 : 0)) / 5 : 0), alongX ? span / 5 : .12, Math.max(.02, H * grow), alongX ? .12 : span / 5, k === 0 ? 'tentB' : colour);
        }
    }
    dress(w, by, mo);
    if (mo.kind === 'lamps') {
        // Keep the veil closed and omit everything behind it from this shot, even in cutaway.
        w.structure = w.structure.filter(b => b[0] >= -20.2).map(b => [b[0], b[1], b[2], b[3], b[4], b[5], `${b[6].split('@')[0]}@-2`] as Box);
        w.pieces = w.pieces.filter(p => p.x > -20); w.figs = []; w.props = [];
    }
    /* The furniture of the court and the tent is drawn as structure at render time, so it is named here too, as the plain footprint
       each piece's own measures give (the drawn geometry needs a canvas, and this is only asking where a body may not stand):
       the ark 2.5 x 1.5 (Exod 25:10), the table 2 x 1 (25:23), the altar of incense 1 x 1 (30:2), the bronze altar 5 x 5 (27:1),
       the lampstand the span of its branches. */
    const FOOT: Record<FurnishingKind, [number, number, number]> = { ark: [2.5, 1.5, 1.5], table: [2, 1.5, 1], lampstand: [1.5, 2.5, 1], incense: [1, 2, 1], altar: [5, 3, 5] };
    w.solid = [...w.structure, ...w.props, ...[...w.pieces, ...w.nearPieces].filter(p2 => p2.scale.every(v => v > 0)).map(p2 => {
        const [fw, fh, fd] = FOOT[p2.kind];
        return [p2.x - fw * p2.scale[0] / 2, 0, p2.z - fd * p2.scale[2] / 2, fw * p2.scale[0], fh * p2.scale[1], fd * p2.scale[2], 'gold'] as Box;
    })];
    standClear(w.figs, w.solid);   // nobody stands inside the tents or the altar (2026-12-27)
    return w;
}

function dress(w: TabernacleWorld, by: Record<string, Choice>, mo: Moment) {
    const d = new Dress(), rand = rng(37), { stage } = w;
    // Whole island dressing, safely outside the court and placement zones.
    for (let i = 0; i < 8; i++) {
        const x = i < 4 ? -72 + i * 38 : -77 + (i - 4) * 44, z = i < 4 ? -51 : 50, h = 6 + rand() * 3;
        d.put([[-.35, 0, -.35, .7, h - 1, .7, 'trunk'], [-3.5, h - 2, -2.5, 7, 1.6, 5, 'acacia'], [-2.5, h - .4, -1.8, 5, .8, 3.6, 'acacia@1']], x, z);
    }
    const scatter = (n: number, fn: (x: number, z: number, s: number) => void) => {
        for (let i = 0, tries = 0; i < n && tries < 1000; tries++) {
            const x = -78 + rand() * 156, z = -53 + rand() * 106;
            if (Math.abs(x) < 55 && Math.abs(z) < 30 || x > 48 && Math.abs(z) < 10 || vnoise(x, z, 26) < .15) continue;
            fn(x, z, .3 + rand() * .6); i++;
        }
    };
    scatter(30, (x, z, s) => { d.put([[-s, 0, -.15, s * 2, s, .3, 'robeGreen'], [-.15, 0, -s, .3, s * 1.4, s * 2, 'tentB']], x, z); });
    scatter(40, (x, z, s) => d.rock(x, z, s));
    // The camp: stepped three-tier tents in two yaw steps, jittered by up to 3 cubits, with gaps left for the campfires (B4 P1-14).
    const camp = rng(5), fires = [[-64, -37], [43, -41]];
    const campTent = (x: number, z: number, q: number) => d.put(turn(tentBoxes(), q), x, z);
    for (let i = 0; i < 22; i++) {
        const x = (i < 15 ? -74 + i * 9.4 : -78) + (camp() - .5) * 6, z = (i < 15 ? -53 - i % 2 * 3 : -35 + (i - 15) * 12) + (camp() - .5) * 6, yaw = camp() < .5 ? 0 : 1;
        if (fires.some(([fx, fz]) => Math.hypot(x - fx!, z - fz!) < 11)) continue;
        campTent(x, z, yaw);
    }
    for (const [x, z] of [[-64, -37], [43, -41]]) { d.hearth(x!, z!); w.flames.push({ x: x! + 1, y: 1.1, z: z! + 1 }); }
    const people = (n: number, x: number, z: number, work = false) => {
        // Separate small working groups; the seeded triangle prevents rows even in a held moment.
        for (let start = 0; start < n; start += 4) {
            const group = Math.floor(start / 4), count = Math.min(4, n - start);
            herdSpots(count, x + group * 13, z + group * 2.3, 3.4, 109 + group * 29, 2.6).forEach((s, j) => {
                const i = start + j, carry = work && i % 3 === 2;
                w.figs.push({ kind: 'person', x: s.x, z: s.z, q: s.q, pose: i % 2, role: carry ? 'carry' : work ? 'work' : 'stand', seed: s.seed, id: `people-${x}-${z}-${group}`, robe: ['robeBlue', 'robeRed', 'robeGreen', 'robeOchre', 'robeGrey'][i % 5], opts: { work: work && !carry, carry, beard: i === 0, cloth: 'linen' } });
            });
        }
    };
    if (stage === 1) {
        people(by['t1.1']?.set?.length ?? 0, -8, 10, true);
        for (let g = 0; g < 5; g++) herdSpots(4, 17 + g % 2 * 9, -23 - Math.floor(g / 2) * 8, 3, 211 + g * 17, 2.6).forEach((s, j) => {
            const i = g * 4 + j, t = mo.kind === 'overflow' ? band(mo.t, .5, 1) : 0;
            w.figs.push({ kind: 'person', x: s.x - t * 42, z: s.z - t * 20, q: t ? (j % 3 === 0 ? 3 : 2) : s.q, pose: j % 2, role: mo.kind === 'overflow' ? 'walk' : 'carry', seed: s.seed, id: `givers-${g}`, robe: ['robeBlue', 'robeRed', 'robeGrey'][i % 3], opts: { carry: t === 0, cloth: 'linen' } });
        });
    } else if (stage <= 3) people(8, -14, 12, true);
    else if (stage === 4) { people(1, -6, 1); people(4, 4, 7); }
    else { people(w.at === 't5.5' || stage === 6 ? 5 : 1, 10, 9); people(12, 56, 13); }
    if (stage !== 4) {
        // Three loose herds beside the camp: a mixed flock, a few goats with the donkeys, two cattle. Never a row.
        const herds: [string[], number, number, number, number][] = [[['sheep', 'sheep', 'goat', 'sheep', 'sheep', 'goat', 'sheep'], -63, -34, 8, 41], [['ass', 'ass', 'ass', 'goat'], -50, -26, 5, 53], [['ox', 'ox'], -76, -27, 3, 67]];
        for (const [kinds, cx, cz, r, seed] of herds) herdSpots(kinds.length, cx, cz, r, seed, kinds[0] === 'ox' ? 5 : 3.2).forEach((s, i) => w.figs.push({ kind: kinds[i]!, ...s, herd: `camp-${seed}`, role: 'graze' }));
    }
    if (stage <= 2) for (let i = 0; i < 8; i++) {
        if (stage === 2 && i % 2) continue;
        const grow = mo.kind === 'overflow' ? 1 + band(mo.t, 0, .55) * 1.5 : by['t1.2']?.set?.length ? 1.5 : .5;
        const key = ['gold', 'silver', 'bronze', 'blue', 'purple', 'scarlet', 'goatHair', 'log'][i]!;
        for (let j = 0; j < Math.ceil(grow * 3); j++) d.put([[0, j * .45, 0, 3 - j * .3, .45, 2.2 - j * .15, key]], -16 + i % 4 * 9, -10 + Math.floor(i / 4) * 11);
    }
    if (stage === 1) {
        // An unlabelled physical gauge beside the gifts: game quantity, never a biblical total.
        d.put([[0, 0, 0, .3, 4.5, .3, 'post'], [3.7, 0, 0, .3, 4.5, .3, 'post'], [0, 4.2, 0, 4, .3, .3, 'log']], 17, 6);
        const fill = mo.kind === 'overflow' ? 2 + band(mo.t, 0, .5) * 3 : by['t1.2']?.set?.length ? 3.8 : .5;
        d.put([[.5, 0, .05, 3, fill, .25, 'gold']], 17, 6);
    }
    if (stage === 2) { for (let i = 0; i < 4; i++) d.put([[0, 0, 0, 10, .9, 1.5, 'gold'], [0, .9, 0, 10, .9, 1.5, 'gold@-1']], -23 + i * 12, 17); d.horse(-6, 23); d.horse(4, 23); }
    if (stage === 3) for (let i = 0; i < 4; i++) d.put([[0, 0, 0, 4, .6, 3, ['linen', 'goatHair', 'scarlet', 'tentB'][i]!], [.4, .6, .3, 3.2, .5, 2.4, ['linen', 'goatHair', 'scarlet', 'tentB'][i]!]], -20 + i * 8, 18);
    if (stage === 4) d.put([[0, 0, 0, 8, .18, .18, 'gold'], [0, 0, 1, 8, .18, .18, 'gold']], 3, 13);
    if (stage === 5 && w.at !== 't5.5') { for (let i = 0; i < 6; i++) d.put([[0, 0, 0, 5, .7, .7, 'bronze'], [0, .7, 0, 5, .7, .7, 'bronze']], 33 + i % 3 * 7, 12 + Math.floor(i / 3) * 6); d.pile(8, -12, 2); }
    w.country = surroundings('tabernacle');   // the camp and the desert beyond the court (2026-12-27)
    w.props = d.boxes;
}
