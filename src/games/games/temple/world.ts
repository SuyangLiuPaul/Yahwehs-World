import type { Box, Choice, ReplayEntry } from '../../core/contracts.ts';
import type { Moment } from '../ark/world.ts';
import type { SceneWorld, Subject } from '../tabernacle/world.ts';
import { Dress, rng, herdSpots } from '../../engine/props.ts';
import { standClear } from '../../engine/motion.ts';
import { surroundings } from '../../engine/surroundings.ts';
import { templeSite } from './site.ts';
import { ashlarWall, beamEnds, carving, cedarBoards, frame, type Opening } from './masonry.ts';
import { templePart, transformPart, placedOx, oxPlace, seaShade, placedFurnishing, OX, SEA_BASE } from './parts.ts';
import type { FurnishingKind } from '../tabernacle/world.ts';
import { OUTLINE_GOLD, OUTLINE_MAX } from '../../engine/mesh.ts';

export const HOUSE: Subject = [-39, -18, 42, 18, 30.5];
export const COURT: Subject = [-62, -38, 82, 38, 30.5];
/** The finished temple as one subject: the house and its porch (the walk out of the house opens on this, centred and filling a phone). */
export const FINISHED: Subject = [-39, -18, 52, 18, 30.5];
export const HALL: Subject = [-9.8, -10, 31, 10, 30];
export const SEA: Subject = [40.5, 16.5, 55.5, 31.5, 8];
export const PORCH: Subject = [26, -14, 48, 14, 42];
export const QUARRY: Subject = [-62, 28, 8, 72, 10];
/** B4 P1-10: the dressed blocks and sledges of s1.2, and the whole house interior for the cutaway quests (LOOK-SPEC 4.2). */
/** B4R3 item 12 (R2-P2-15): s1.2 frames the quarry's cut face with the dressed blocks and the sledges before it. The old box (-60..-20) left the
 *  face west of it, under the card on a wide screen. */
export const DRESSING: Subject = [-80, 30, -20, 70, 10];
/** s6.1: the Holy Place, where the ten lampstands stand before the inner room; s3.2: the inner room, a cube of twenty (1 Kgs 6:20). */
export const HOLY_PLACE: Subject = [-10, -10, 30, 10, 8], INNER_CUBE: Subject = [-30, -10, -10, 10, 20];
export const INTERIOR: Subject = [-30, -10, 30, 10, 30];
/** B4R4 item 11 (R3-P2-5): s3.4 (the whole house overlaid with gold, 1 Kgs 6:21-22) frames the nave and the inner room together, inside the safe
 *  rectangle: the cherubim that s3.3 has just set stay in the frame, clear of the card. It framed the nave alone (HALL) and they went under the card. */
export const GILDED: Subject = INTERIOR;
/** B4R3 item 4 (R2-P1-1): s3.3 frames the inner room alone (the 20 x 20 floor of 1 Kgs 6:20), so each cherub is large enough to read: at least
 *  150 px high at 1440 and 100 px at 375. The box is the room's floor and the 11 cubits the ten-cubit cherubim need; with the full 20 of the
 *  room's height a 375 px phone gave them 90 px. */
export const INNER: Subject = [-30, -10, -10, 10, 11];
/** B4R2 (REVIEW-B4R1 P1-10 b): s4.3 frames the capital alone, from the top of the shaft (18) to its crown, so the pomegranate rows can be seen filling. */
export const CAPITAL: Subject = [32.9, 1.9, 39.1, 8.1, 23.6, 16.2];   // 2026-12-22: a little of the shaft and air round it; at the tightest fit it was a wall of bronze
/** A quest whose subject is hidden from the default south-east view is framed from another quarter. */
export const QUEST_YAW: Record<string, number> = { 's4.3': Math.PI * 3 / 4 };
export const TEMPLE_SUBJECTS: Record<string, Subject> = {
    's1.1': QUARRY, 's1.2': DRESSING, 's2.1': HOUSE, 's2.2': PORCH, 's2.3': HOUSE,
    's3.1': INTERIOR, 's3.2': INNER_CUBE, 's3.3': INNER, 's3.4': GILDED,
    's4.1': COURT, 's4.2': [33, 1, 39, 9, 23.5], 's4.3': CAPITAL, 's4.4': PORCH,
    's5.1': SEA, 's5.2': SEA, 's6.1': HOLY_PLACE, 's6.2': INTERIOR, 's6.3': FINISHED,
};
/** Quests framed at the exact fit of their subject, not at the ladder step below it (B4R3 item 4: at 375 px the ladder gave the cherubim 92 px, the fit 103). */
export const EXACT_FIT: ReadonlySet<string> = new Set(['s3.3', 's6.1']);
/** The four groups of three under the Sea, in the order the world places them, and where each group's handle sits: beyond the muzzles (7.45), at head height. */
export const OX_SIDES = ['n', 'w', 's', 'e'] as const;
export const OX_HANDLE: Record<string, [number, number, number]> = { n: [48, 1.9, 24 - 9], w: [48 - 9, 1.9, 24], s: [48, 1.9, 24 + 9], e: [48 + 9, 1.9, 24] };
/** B4R4 item 16 (R3-P3-2): a bar of the altar's grate is .3 wide in `bronze@-3`, one step under the top (the bars were near black and as wide as
 *  the gaps at the close frame: a black lattice). Where .3 is under a texel the bar is 1.1 texels, so it stays a solid line at the court's zoom. */
export const ALTAR_GRATE = .3, ALTAR_GRATE_KEY = 'bronze@-3';
/** The grate on the bronze altar's top (2 Chr 4:1: twenty by twenty): nine bars each way at a 2-cubit pitch. */
export function altarGrate(texel = 0): Box[] {
    const wide = Math.max(ALTAR_GRATE, 1.1 * texel), out: Box[] = [];
    for (let g = 2; g < 18.6; g += 2) out.push([54.7 + g - wide / 2, 10.12, -9.3, wide, .05, 18.6, ALTAR_GRATE_KEY], [54.7, 10.12, -9.3 + g - wide / 2, 18.6, .05, wide, ALTAR_GRATE_KEY]);
    return out;
}
/** Radius of the shade under the Sea: the cup's own rim. (B4R4 item 4: head, neck and shoulder of every ox stand outside it.) */
export const OX_SHADE = 5;
/** The cup is lifted so that its underside rests on the oxen's backs (1 Kgs 7:25). */
export const SEA_LIFT = OX.body[3] - SEA_BASE;
export const QUEST_ORDER = Object.keys(TEMPLE_SUBJECTS);
export const PATHS = [[[82, 0], [56, 0], [40, 0]], [[-74, -26], [-50, -26], [-43, 16], [-18, 25]]];
export const STILL_QUESTS = ['s2.3', 's3.4', 's4.4', 's5.2'];
export interface TempleWorld extends SceneWorld {
    at: string; stage: number; water: Box[]; /** The bronze altar stands and carries its grate (scene.ts lays altarGrate at the frame's texel). */ grate?: boolean; furnishings: {kind: FurnishingKind; x: number; y: number; z: number; hidden: boolean; turn?: number; id?: number}[];
    /** B4R4 item 6: the places on the floor still waiting for a lampstand (s6.1); the scene outlines each two texels wide at its own zoom */
    places: { x: number; z: number }[];
    counts: { storeys: number; cherubim: number; pillars: number; pomegranates: number; oxen: number; lavers: number; lampstands: number; tables: number };
    oxFacings: string[];
}
const n = (v: number | undefined, max: number) => Math.max(0, Math.min(max, v ?? 0));
const band = (t: number, a: number, b: number) => n((t - a) / (b - a), 1);
/** The outline of a lampstand's place. B4R4 item 6 (R3-P1-5): the review asks for the interface's third ink (--g-ink-3, #7d6a52). The scene paints
 *  from the palette's ramps only; the gold ramp's second step (#7e683a) is that colour to the eye, and it is two steps under the lit stands and one
 *  under the floor. In the dark theme one step darker (B4R2 item 4). These are keys: the top face of `gold@-2` is the ramp's step 1. */
export const LAMP_OUTLINE = (dark: boolean) => dark ? 'gold@-3' : 'gold@-2';
/** A lampstand's place on the floor: a square that takes the stand's head bar (2.2 across the house) with a margin. */
export const LAMP_PLACE = 2.6;
/** The outline of a place is two texels wide on the screen at the scene's zoom. A strip of ground `w` cubits wide is drawn w * zoom * .632 texels
 *  thick (30 degrees down, a quarter turn to the grid), so two texels are 3.17 texels of ground; never under .35 nor over .8 of a cubit. */
export const placeLine = (texel: number) => Math.max(.35, Math.min(.8, 2 / .632 * texel));
export function lampPlace(x: number, z: number, texel: number, dark: boolean, y = .45): Box[] {
    const s = LAMP_PLACE, t = placeLine(texel), k = LAMP_OUTLINE(dark), x0 = x - s / 2, z0 = z - s / 2;
    return [[x0, y, z0, s, .06, t, k], [x0, y, z0 + s - t, s, .06, t, k], [x0, y, z0 + t, t, .06, s - 2 * t, k], [x0 + s - t, y, z0 + t, t, .06, s - 2 * t, k]];
}
/** B4R4 item 6: where the gold stands in the Holy Place. The text: ten lampstands "five on the right side and five on the left, before the inner
 *  room" (1 Kgs 7:49); ten tables "five on the right side and five on the left" (2 Chr 4:8); no more. The places are ours: two rows 7 cubits either
 *  side of the house's axis, 3 from the walls. In each row the five stands come first, 3.5 cubits apart from 2 cubits before the inner room's
 *  doors (x = -10); the five tables follow them toward the door, 4 cubits apart. Nothing stands inside the rows but the gold altar on the axis:
 *  the way of the ark from the door to the inner room is 12 cubits wide and clear. (They stood in two rows inside the stands before, and the ten
 *  wire stands and ten tables covered one another.) */
export const LAMP_Z = 7, TABLE_Z = 7, LAMP_XS = [-8, -4.5, -1, 2.5, 6] as const, TABLE_XS = [11, 15, 19, 23, 27] as const;
/** The ark is carried from the court (x = 47) this far west along the axis: to x = 4, between the rows. There, seen from the south-east, the ark
 *  and the four who carry it stand in the gap of the near row between its last stand (x = 6, 2.5 cubits to the left on the screen) and its first
 *  table, and before the gold altar (x = -7). */
export const ARK_WAY = 43;
/** The nave's gold floor: one flat tone, a step under the lit gold of what stands on it and a step over the wall's ground (R3-P1-5 fix 4). */
export const NAVE_FLOOR = 'gold@-1';
/** `opts.near`: the quarter the camera looks from (the sign of its x and of its z). The default is the south-east view every quest opens on. */
export type Near = { x: 1 | -1; z: 1 | -1 };
export const nearOf = (yaw: number): Near => ({ x: Math.sin(yaw) >= 0 ? 1 : -1, z: Math.cos(yaw) >= 0 ? 1 : -1 });
export function templeWorld(replay: ReplayEntry[], current?: { quest: string; choice: Choice }, moment?: Moment, opts: { dark?: boolean; near?: Near } = {}): TempleWorld {
    const near: Near = opts.near ?? { x: 1, z: 1 };
    const by: Record<string, Choice> = Object.fromEntries(replay.map(e => [e.quest, e.choice]));
    if (current) by[current.quest] = current.choice;
    const at = current?.quest ?? (replay.length >= QUEST_ORDER.length ? 'finish' : replay.at(-1)?.quest ?? 's1.1');
    const stage = at === 'finish' ? 7 : Number(at[1]), mo = moment ?? { kind: '', t: 0 };
    const exterior = at === 's6.3' && mo.kind !== 'procession' || mo.kind === 'procession' && mo.t >= .92;
    const w: TempleWorld = { at, stage, structure: [], near: [], props: [], figs: [], flames: [], flood: 0, lift: 0, hideAll: false,
        forceCut: !exterior && (stage === 3 || stage === 6 || ['gold', 'procession'].includes(mo.kind) || mo.kind === 'offsets' && mo.t < .99),
        length: 60, width: 20, height: 30, water: [], furnishings: [], places: [], oxFacings: [],
        counts: { storeys: 0, cherubim: 0, pillars: 0, pomegranates: 0, oxen: 0, lavers: 0, lampstands: 0, tables: 0 } };
    const S = w.structure, N = w.near;
    const put = (dest: Box[], x: number, y: number, z: number, a: number, b: number, c: number, k: string) => { if (a > 0 && b > 0 && c > 0) dest.push([x, y, z, a, b, c, k]); };
    const piece = (kind: Parameters<typeof templePart>[0], dest: Box[], x: number, y: number, z: number, scale: [number, number, number] = [1, 1, 1], turn = 0, colour?: string) => dest.push(...transformPart(templePart(kind), x, y, z, scale, turn, colour));
    const furnish = (kind: FurnishingKind, dest: Box[], x: number, y: number, z: number, turn = 0) => w.furnishings.push({kind, x, y, z, hidden: dest === N, turn});
    /* B4R3 item 7 (R2-P2-7): the cutaway follows the camera. `near` is the quarter it looks from; of each pair of opposite walls the one toward the
       camera goes to N (removed by the cutaway), the other to S. Every wall is dressed on the face the camera sees: the far wall's is its inside. */
    const zSide = (sign: number) => sign === near.z ? N : S, xSide = (sign: number) => sign === near.x ? N : S;
    const wall = (dest: Box[], axis: 'x' | 'z', a0: number, a1: number, y0: number, y1: number, at: number, depth: number, o: Parameters<typeof ashlarWall>[8] = {}) => ashlarWall(dest, axis, a0, a1, y0, y1, at, depth, { ...o, back: axis === 'x' ? near.z < 0 : near.x < 0 });
    /** Where a thing `thick` deep sits when it lies `off` proud of the camera-side face of a wall that starts at `at` and is `depth` thick. */
    const onFace = (side: number, at: number, depth: number, off: number, thick: number) => side > 0 ? at + depth + off : at - off - thick;
    const h = by['s2.1']?.dims, L = n(h?.length, 100), W = n(h?.width, 60), H = n(h?.height, 60), front = -30 + L;
    const lined = by['s3.1']?.set ?? [], gilded = by['s3.4']?.set?.includes('gold') ?? false;
    const goldAt = (x: number, z: number) => gilded && (mo.kind !== 'gold' || x <= -10 || (30 - x) / 40 + ((Math.floor(x * 2) + Math.floor(z * 2) * 3) % 4) / 24 <= mo.t);
    const lining = (x: number, z: number) => goldAt(x, z) ? 'gold' : 'cedar';
    /** A wall board. Cedar boards alternate two tones (they are boards); overlaid with gold the wall is one quiet ground, a step under its carving (R2-P2-17). */
    const panel = (_x: number, key: string, i: number, lit = true) => key === 'gold' ? (lit ? 'gold@-1' : 'gold') : `${key}${i % 2 ? '@-1' : ''}`;
    /** Which of the two seen wall faces is toward the sun: the faces that look along z when the camera's quarter has x and z of one sign, else those along x (mesh.ts boxData). */
    const litZ = near.x * near.z > 0;
    const hideSanctuary = ['gold', 'procession'].includes(mo.kind) || stage >= 6;
    if (L && W) {
        const wins: Opening[] = H > 26 ? Array.from({ length: 7 }, (_, i) => { let c = -30 + (i + .5) * L / 7; if (L > 40 && Math.abs(c + 10) < 2.6) c = c > -10 ? -7.4 : -12.6; return [c - 2, c + 2, 21, 26] as Opening; }) : [];
        const hall = (x: number) => hideSanctuary && x < -10;
        for (let x = -30; x < front; x += 3) {
            const span = Math.min(3, front - x), floor = lined.includes('cypress') ? 'cedar' : 'ashlar';
            // floor: laid planks (cypress/cedar) or paving slabs, one board to a cubit and a half
            // B4 P1-10: the court's 0.3 slabs (stage 4+) covered a 0.15 floor, so the room read as bare paving; the floor stands above them
            // B4R4 item 6: overlaid with gold the floor is one flat tone (boards of two golds drew as stripes under the stands)
            if (goldAt(x, 0)) put(hall(x) ? N : S, x, .3, -W / 2, span, .15, W, NAVE_FLOOR); else if (lined.includes('cypress')) cedarBoards(hall(x) ? N : S, x, -W / 2, span, W, .3, .15, 'x', false); else put(hall(x) ? N : S, x, .3, -W / 2, span, .15, W, goldAt(x, 0) ? 'gold' : floor);
            put(N, x, H, -W / 2 - 1, span, .35, W + 2, 'cedar');
        }
        // the roof is boards laid down the slope on cedar beams whose ends show under the eaves
        cedarBoards(N, -31, -W / 2 - 1.2, L + 2, W + 2.4, H, .35, 'z');
        for (const z of [-W / 2 - 1.6, W / 2 + 1.1]) put(N, -31, H - .1, z, L + 2, .5, .5, 'cedar@-2');
        beamEnds(N, 'x', -31, front + 1, W / 2 + 1.14, H - 1.6, 2);
        beamEnds(N, 'x', -31, front + 1, -W / 2 - 1.6, H - 1.6, 2);
        // the two long walls of dressed stone (1 Kgs 6:7): far wall seen from inside, near wall from outside
        for (const sign of [-1, 1]) {
            const at = sign < 0 ? -W / 2 - 1 : W / 2, runs: [number, number, Box[]][] = hideSanctuary ? [[-30, -10, N], [-10, front, zSide(sign)]] : [[-30, front, zSide(sign)]];
            for (const [r0, r1, dest] of runs) {
                wall(dest, 'x', r0, r1, 1.2, H, at, 1, { openings: wins, seed: sign + 3, course: 1.5 });
                put(dest, r0, 0, at, r1 - r0, 1.2, 1.14, 'ashlar@-1');
                for (const o of wins) if (o[1] > r0 && o[0] < r1) frame(dest, 'x', Math.max(r0, o[0]), Math.min(r1, o[1]), o[2], o[3], onFace(near.z, at, 1, .12, .3), 'cedar@-1');
                put(dest, r0, H - .9, at + .06, r1 - r0, .9, 1.28, 'ashlar@1');
                if (lined.includes('cedar') && sign !== near.z) {
                    // cedar panelling over the far wall's inside, a board to every cubit and a half; the wall and its carving are one step apart (R2-P2-17)
                    for (let x = Math.max(-30, r0); x < r1; x += 1.5) put(dest, x, 1.2, onFace(near.z, at, 1, .16, .12), Math.min(1.5, r1 - x), H - 2.4, .12, panel(x, lining(x, sign), Math.floor((x + 30) / 1.5), litZ));
                    for (let x = Math.max(-30, r0); x < r1; x += 12) carving(dest, 'x', x, Math.min(r1, x + 12), 3, Math.min(H, 20), onFace(near.z, at, 1, .28, .16), goldAt(x + 6, 0), litZ);
                }
            }
        }
        const west = hideSanctuary ? N : xSide(-1), east = xSide(1);
        wall(west, 'z', -W / 2 - 1, W / 2 + 1, 1.2, H, -31, 1, { seed: 8 });
        if (lined.includes('cedar') && near.x > 0) for (let z = -W / 2; z < W / 2; z += 1.5) put(west, -29.86, 1.2, z, .12, H - 2.4, Math.min(1.5, W / 2 - z), panel(-30, lining(-30, 0), Math.floor((z + W / 2) / 1.5), !litZ));
        for (const z of [-W / 2, 2.5]) wall(east, 'z', z, z + Math.max(0, W / 2 - 2.5), 0, H, front, 1, { seed: z + 20, course: 1.5 });
        put(east, front, 12, -2.5, 1, Math.max(0, H - 12), 5, 'ashlar');
        // seen from the west the east wall is the far one: its inside is lined like the others, either side of the doorway and above it
        if (lined.includes('cedar') && near.x < 0) for (let z = -W / 2; z < W / 2; z += 1.5) { const door = z + 1.5 > -2.5 && z < 2.5; put(east, front - .14, door ? 12 : 1.2, z, .12, H - 1.2 - (door ? 12 : 1.2), Math.min(1.5, W / 2 - z), panel(front, lining(front - 1, 0), Math.floor((z + W / 2) / 1.5), !litZ)); }
        // double doors of the nave: olive-wood leaves with carved gold, a cedar frame
        const door = gilded ? 'gold' : 'cedar';
        for (const z of [-2.4, 0]) { put(east, front + .06, 0, z, .25, Math.min(12, H), 2.4, `${door}${z ? '@-1' : ''}`); for (let y = 1.5; y < Math.min(12, H) - 1; y += 3) put(east, onFace(near.x, front + .06, .25, 0, .1), y, z + .4, .1, 1.6, 1.6, gilded ? 'gold@1' : 'cedar@1'); }
        frame(east, 'z', -2.5, 2.5, 0, Math.min(12, H), onFace(near.x, front, 1, -.7, .4), gilded ? 'gold@1' : 'cedar@-1', .5, .4);
        if (mo.kind === 'gold' || stage >= 6) {
            // Closed sanctuary doors stay in the shot; no camera enters the room behind them.
            // B4R4 item 6: from the west that wall stands between the camera and the nave, so it goes with the near walls; the room behind it is not drawn.
            const closed = near.x < 0 ? N : S;
            put(closed, -10, 0, -10, .3, 20, 8, 'gold'); put(closed, -10, 0, 2, .3, 20, 8, 'gold');
            put(closed, -9.95, 0, -2, .15, 20, 4, gilded ? 'gold' : 'cedar');
        }
    }
    if (mo.kind === 'silence' || by['s1.2'] && !h) {
        const t = mo.kind === 'silence' ? band(mo.t, .48, 1) : 1;
        for (let i = 0; i < Math.ceil(t * 20); i++) put(S, -30 + i * 3, 0, 10, 2.9, 1, 1, i % 2 ? 'ashlar' : 'ashlar@-1');
    }
    const porch = by['s2.2']?.dims;
    if (porch) {
        const a = n(porch.width, 40), b = n(porch.length, 60);
        // paving slabs, side walls of cut stone with a cornice, and a cedar-boarded roof on beams
        for (let x = 0; x < a; x += 2.5) for (let z = 0; z < b; z += 2.5) put(S, front + 1 + x, 0, -b / 2 + z, Math.min(2.5, a - x), .15, Math.min(2.5, b - z), (x / 2.5 + z / 2.5) % 2 ? 'ashlar' : 'ashlar@1');   /* the slabs meet (B4R3 item 9) */
        for (const sign of [-1, 1]) {
            const dest = zSide(sign), at = sign < 0 ? -b / 2 - 1 : b / 2;
            // the near wall is opened between stone piers so the two pillars stand in view; the porch has no roof, only cedar cross-beams
            const gap: Opening[] = sign === near.z ? [[front + 3.5, front + 1 + a - 2.5, 0, Math.min(H - 6, 22)]] : [];
            wall(dest, 'x', front + 1, front + 1 + a, 0, H, at, 1, { seed: sign + 40, course: 1.5, openings: gap });
            put(dest, front + 1, H - .9, at + .06, a, .9, 1.28, 'ashlar@1');
        }
        for (let x = front + 1.5; x < front + 1 + a; x += 3) put(N, x, H - 1.2, -b / 2 - 1, .6, .6, b + 2, 'cedar@-1');
    }
    const widths = by['s2.3']?.dims;
    if (widths) for (let i = 0; i < 3; i++) {
        const width = n(widths[`width${i + 1}`], 15); if (!width) continue;
        if (mo.kind === 'offsets' && mo.t < i / 3) continue;
        const y = i * 5, bearing = 13 - i; w.counts.storeys++;
        for (const sign of [-1, 1]) {
            const dest = zSide(sign), z = sign < 0 ? -bearing - width : bearing, outer = sign < 0 ? z : z + width - .5;
            // Thicker lower exterior courses step back from 13 to 12 to 11;
            // all three chamber widths remain outside the house's measured interior.
            put(dest, -31, y, sign < 0 ? -bearing : 10, L + 2, 5, bearing - 10, 'ashlar@-1');
            put(dest, -31, y, z, L + 2, .25, width, 'cedar');
            // the outer wall of each storey: cut stone with a lit slit every ten cubits
            const slits: Opening[] = Array.from({ length: Math.floor((L + 2) / 10) }, (_, j) => [-26 + j * 10, -25 + j * 10, y + 2, y + 3.8] as Opening);
            wall(dest, 'x', -31, front + 1, y + .25, y + 4.75, outer, .5, { openings: slits, seed: i * 5 + sign, course: 1.25 });
            // beam ends rest on the one-cubit setbacks; the south cutaway exposes these bearings.
            for (let x = -29; x < front; x += 6) put(dest, x, y + 4.5, z, .4, .25, width, 'cedar@-1');
            cedarBoards(dest, -31, z, L + 2, width, y + 4.75, .25, 'z');
            if (sign > 0) beamEnds(dest, 'x', -31, front + 1, outer + .64, y + 4.2, 2.5, .55);
            // the shut end towards the porch, in courses
            wall(dest, 'z', sign < 0 ? z : bearing, sign < 0 ? -bearing : z + width, y + .25, y + 4.75, front + .4, .6, { seed: i + 30, course: 1.25 });
        }
        put(hideSanctuary ? N : xSide(-1), -30 - (bearing - 10) - width, y, -bearing - width, width, 5, W + 2 * (bearing - 10 + width), 'ashlar@-1');
    }
    if (widths && n(widths.width1, 15) && (mo.kind !== 'offsets' || mo.t >= .99)) {
        // the door of the middle storey is on the right side, and a winding stair climbs to it (1 Kgs 6:8)
        const stair = zSide(1);   // it stands against the south side
        for (let k = 0; k < 14; k++) put(stair, 2 + k * .9, k * .36, 18.05, .9, .36 + .02, 1.7, k % 2 ? 'ashlar@1' : 'ashlar');
        put(stair, 14.6, 5, 18.05, 2.6, .3, 1.8, 'ashlar@1');
        put(stair, 14.9, 5.25, 18.12, 2, 3.6, .12, 'door'); frame(stair, 'x', 14.9, 16.9, 5.25, 8.85, 18.1, 'cedar@-1', .4, .25);
    }
    const sanctuary = by['s3.2']?.dims;
    if (sanctuary) {
        // the partition stands between an eastern camera and the inner room: the cutaway opens it; from the west it is the far wall and stays
        const a = n(sanctuary.length, 40), b = n(sanctuary.width, 40), c = n(sanctuary.height, 40), dest = hideSanctuary ? N : xSide(1);
        for (let z = 0; z < b; z += 1.5) put(dest, -30 + a, 0, -b / 2 + z, .25, c, Math.min(1.5, b - z), `${gilded ? 'gold' : 'cedar'}${Math.floor(z / 1.5) % 2 ? '@-1' : ''}`);
        cedarBoards(N, -30, -b / 2, a, b, c, .5, 'z', gilded);
        // olive-wood doors in the partition, and chains of gold across the front of the oracle (1 Kgs 6:21, 31)
        put(dest, -29.75 + a, 0, -2, .2, Math.min(c, 11), 4, 'wicker'); put(dest, -29.55 + a, 0, -.05, .1, Math.min(c, 11), .1, 'gold@-1');
        for (let z = -b / 2 + .5; z < b / 2 - .5; z += 1) put(dest, -29.9 + a, Math.min(c, 13) - 1 + (z % 2 ? .3 : 0), z, .12, .4, .5, 'gold@1');
        // A closed woven veil in the partition. No presence effect is drawn.
        for (let i = 0; i < 12; i++) put(dest, -29.7 + a, 0, -2 + i / 3, .125, Math.min(c, 12), 1 / 3, ['blue', 'purple', 'scarlet', 'linen'][i % 4]!);
    }
    const cherubs = by['s3.3'];
    if (cherubs?.count && cherubs.dims?.height) for (let i = 0; i < Math.min(4, cherubs.count); i++) {
        w.counts.cherubim++;
        piece('cherub', hideSanctuary ? N : S, -23, .15, -5 + i * 10, [1, n(cherubs.dims.height, 30) / 10, 1], cherubs.facing === 90 ? 0 : 1, gilded ? 'gold' : 'wicker');
    }
    const court = by['s4.1'];
    if (court?.count) for (let i = 0; i < Math.min(20, court.count) + (court.order?.includes('cedar') ? 1 : 0); i++) {
        const material = court.order?.[0] === 'cedar' ? i === 0 ? 'cedar' : 'ashlar' : i < court.count ? 'ashlar' : 'cedar';
        // B4R4 item 5: the courses meet (the .03 gaps were under a texel and drew as dotted lines). A stone course is dressed blocks in running bond,
        // its tone by course (the base step and one above), so that the three courses of 1 Kgs 6:36 can be counted at any zoom; the cedar course is one beam.
        const y = i * .75, stone = material === 'ashlar', o = { course: .75, seed: 60 + i, byCourse: true, proud: .08 }, rowTone = i % 2 ? 'ashlar@1' : 'ashlar';
        const run = (dest: Box[], axis: 'x' | 'z', a0: number, a1: number, at: number) => {
            if (!stone) { if (axis === 'x') put(dest, a0, y, at, a1 - a0, .75, 1, material); else put(dest, at, y, a0, 1, .75, a1 - a0, material); return; }
            const from = dest.length; wall(dest, axis, a0, a1, y, y + .75, at, 1, o);
            // one course at a time: every block of this course takes the course's tone
            for (let k = from; k < dest.length; k++) dest[k]![6] = dest[k]![6].includes('@m') ? `ashlar@m${i % 2}` : rowTone;
        };
        run(zSide(-1), 'x', -62, 82, -38); run(zSide(1), 'x', -62, 82, 37);
        run(xSide(-1), 'z', -37, 37, -62);
        for (const z of [-37, 5]) run(xSide(1), 'z', z, z + 32, 81);
    }
    const pillar = by['s4.2']?.dims, placement = by['s4.4'];
    // B4R4 item 6 (R3-P1-5 fix 7): from the east the two pillars stand between the camera and the nave. While the Holy Place is open (stage 6: the
    // cutaway is on) they go with the near walls; with the cutaway off, and from the west, they stand as built.
    const P = stage >= 6 && near.x > 0 ? N : S;
    if (pillar?.height && pillar.girth) {
        const count = placement?.x !== undefined ? 2 : 1;
        for (let i = 0; i < count; i++) {
            const x = placement?.x ?? 36, z = i ? -(placement?.z ?? 5) : placement?.z ?? 5, height = n(pillar.height, 60), radius = n(pillar.girth, 40) / (2 * Math.PI);
            piece('pillar', P, x, 0, z, [radius / (12 / (2 * Math.PI)), 1, radius / (12 / (2 * Math.PI))]);
            // Move only the capital, keeping its five cubits while the player's shaft changes height.
            const start = P.length - templePart('pillar').length;
            for (let j = start; j < P.length; j++) { const b = P[j]!; if (b[1] >= 18) b[1] += height - 18; else { b[1] *= height / 18; b[4] *= height / 18; } }
            w.counts.pillars++;
            const poms = Math.floor(n(by['s4.3']?.count, 400));
            // The two rows are marked before they are filled: a dark seat for each fruit still to come (200 to a capital, 7:20).
            if (at === 's4.3') for (let j = Math.min(200, poms); j < 200; j += 2) { const a = j % 100 / 100 * Math.PI * 2, rr = radius * 1.19; put(P, x + Math.cos(a) * rr - .06, height + 1.52 + Math.floor(j / 100) * .7, z + Math.sin(a) * rr - .06, .125, .125, .125, 'bronze@-2'); }
            for (let j = 0; j < poms; j++) { const a = j % 100 / 100 * Math.PI * 2, rr = radius * 1.21;   /* B4R2: just proud of the capital's belly (2.25 at a 12-cubit girth); at 1.14 the rows sat inside it and could not be seen */
                put(P, x + Math.cos(a) * rr - .06, height + 1.5 + Math.floor(j / 100) * .7, z + Math.sin(a) * rr - .06, .125, .18, .125, j % 2 ? 'bronze@1' : 'bronze'); w.counts.pomegranates++; }
        }
    }
    const sea = by['s5.1']?.dims, ox = by['s5.2'];
    if (sea?.width && sea.height) {
        const size = n(sea.width, 40) / 10, high = n(sea.height, 30) / 5, drop = mo.kind === 'oxen' && mo.t < .95 ? .125 : 0;
        // The bowl stands ON the twelve oxen (7:25): they are drawn at the scale of the men beside them, and the bowl is lifted onto their backs.
        const LIFT = SEA_LIFT;
        piece('sea', S, 48, drop + LIFT, 24, [size, high, size]);
        for (let z = -4.4; z < 4.4; z += .25) { const half = Math.sqrt(Math.max(0, 4.4 ** 2 - (z + .125) ** 2)); put(w.water, 48 - half * size, LIFT + (SEA_BASE - .47) * high + n(sea.height, 30) - .3, 24 + z * size, half * 2 * size, .025, .25 * size, 'silver'); }
        // B4R3 item 6 (R2-P2-11): when s5.2 opens the twelve already stand under the cup, all facing east, so there is something to tap and turn;
        // the count taken from the verse still decides the answer.
        const oxN = Math.min(24, ox?.count ?? (at === 's5.2' ? 12 : 0));
        for (let i = 0; i < oxN; i++) {
            const group = Math.floor(i / 3) % 4, side = OX_SIDES[group]!, correct = !!ox?.set?.includes(side) && (mo.kind !== 'oxen' || mo.t >= group / 4);
            // B4R4 item 4: places from oxPlace (2.4 apart, hindquarters at 2.9, chest at 5.5: head, neck and shoulder outside the rim). An ox that
            // has not been turned yet stands in its place facing east.
            const [vx, vz, out] = oxPlace(i), turn = correct ? out : 0;
            S.push(...placedOx(i, 48 + vx * size, 24 + vz * size, turn, near)); w.counts.oxen++; w.oxFacings.push(correct ? side : 'e');
        }
        // B4R3 item 5: the ground under the cup is its own deep shade, drawn as one flat disc two steps under the bronze. Between two neighbours
        // the eye meets that dark and nothing else, so each ox stands clear of the next and can be counted.
        if (oxN) S.push(...seaShade(48, 24, OX_SHADE * size, .25 * size));
        if ((ox?.set?.length ?? 0) >= 4) {
            for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { piece('laver', S, -4 + i * 8, 0, side * 25); w.counts.lavers++; }
            // 2 Chr 4:1. The approach is the walk's interpretive ramp.
            put(S, 54, 0, -10, 20, 10, 20, 'bronze@-1');
            // plates of cast bronze on the two faces we see, a rim, and a horn at each corner
            // smooth cast flanks, one plate to a face, no chequer (B4 P1-11) and no joints (B4R3 item 9: the .1 gaps between sixteen plates drew as dotted lines)
            put(S, 74, 0, -10, .14, 9.4, 20, 'bronze'); put(S, 54, 0, 10, 20, 9.4, .14, 'bronze'); put(S, 53.86, 0, -10, .14, 9.4, 20, 'bronze'); put(S, 54, 0, -10.14, 20, 9.4, .14, 'bronze');
            put(S, 53.8, 9.4, -10.2, 20.4, .6, 20.4, 'bronze@1');
            for (const [hx, hz] of [[54, -10], [73, -10], [54, 9], [73, 9]] as [number, number][]) put(S, hx, 10, hz, 1, 1.4, 1, 'bronze');
            // B4R3 item 13 (R2-P2-8): the top of the altar. It was one black sheet with a flame post and read as a pit. Now: the bronze top one step
            // under the flanks inside a lit rim, a grate of dark lines at a 2-cubit pitch, and a hearth of three embers. No flame entry: at night
            // the altar is the evening's own tone, with no pool of light round it.
            put(S, 54.7, 10, -9.3, 18.6, .12, 18.6, 'bronze@-2');
            w.grate = true;   // the bars follow the texel (altarGrate), so the scene lays them
            for (const [ex, ez] of [[62.5, -.6], [63.7, .3], [63, 1.3]] as [number, number][]) put(S, ex, 10.17, ez, .7, .12, .7, 'fire');
            for (let i = 0; i < 10; i++) put(S, 74 + i, 0, -3, 1, Math.max(.25, 10 - i), 6, 'bronze');
        }
    }
    const lamps = by['s6.1'];
    // B4R4 item 6: while the lampstands are being counted, the places still empty are outlined on the floor (the scene draws each outline two
    // texels wide at its zoom); a place's outline goes as its stand arrives.
    const lampAt = (i: number): [number, number] => [LAMP_XS[i % 5]!, (i < 5 ? 1 : -1) * LAMP_Z];
    if (at === 's6.1' && L && W) for (let i = Math.min(10, lamps?.count ?? 0); i < 10; i++) { const [x, z] = lampAt(i); w.places.push({ x, z }); }
    if (lamps?.count) {
        // every piece carries an outline id in the gold ink (16 and over), so each parts from the next, from the floor and from the wall
        for (let i = 0; i < Math.min(20, lamps.count); i++) { const [x, z] = lampAt(i % 10);
            w.furnishings.push({ kind: 'lampstand', x, y: .45, z, hidden: false, turn: 1, id: OUTLINE_GOLD + i % 10 }); w.counts.lampstands++;
        }
        w.furnishings.push({ kind: 'incense', x: -7, y: .45, z: 0, hidden: false, id: OUTLINE_MAX });
        for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { w.furnishings.push({ kind: 'table', x: TABLE_XS[i]!, y: .45, z: side * TABLE_Z, hidden: false, turn: 1, id: OUTLINE_GOLD + 10 + i }); w.counts.tables++; }
    }
    const ark = by['s6.2'];
    if (ark?.x !== undefined) {
        const t = mo.kind === 'procession' ? mo.t : at === 's6.2' ? .65 : 1;
        if (t < .72) {
            // B4R4 item 6: the bearers come up the clear way between the rows and stand before the gold altar; they went on to x = -8, through it
            const f = band(t, 0, .65), x = 47 - f * ARK_WAY;
            furnish('ark', S, x, 2.4, 0);
            for (const dx of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) w.figs.push({ kind: 'person', x: x + dx, z, role: 'walk', seed: 71 + dx + z, q: 1, robe: 'linen', opts: { carry: true, cloth: 'linen', load: 'none' } });   // they bear it by its poles; no beam of their own
        } else {
            furnish('ark', N, ark.x, .15, ark.z ?? 0);
            // The room stays hidden; the visible pole ends locate the ark from the Holy Place. The priests come away from the east face of
            // the inner wall, not out of the middle of it (2026-12-27: they walked through three cubits of cedar and stone).
            for (const z of [-.85, .85]) put(S, -10, 1.3, z, 1.8, .125, .125, 'gold');
            if (t < .92) for (let i = 0; i < 4; i++) w.figs.push({ kind: 'person', x: -2 + band(t, .72, .92) * 47 + i % 2 * 2, z: (i < 2 ? -1 : 1) * 1.6, role: 'walk', seed: i + 80, robe: 'linen' });
        }
    }
    dress(w, by, mo);
    if (mo.kind === 'gold') { w.props = []; w.figs = []; }
    /* The gold furniture is drawn as structure at render time, so it has to be named here or the procession would walk through the
       tables and the lampstands. `solid` is what a body may not be inside; the scene draws from structure and props as before. */
    w.solid = [...w.structure, ...w.props, ...w.furnishings.filter(f2 => !f2.hidden).flatMap(f2 => placedFurnishing(f2, 1))];
    standClear(w.figs, w.solid);   // nobody stands inside the stone or the gold (2026-12-27)
    return w;
}

function dress(w: TempleWorld, by: Record<string, Choice>, mo: Moment) {
    const d = new Dress(), rand = rng(113), stage = w.stage;
    const put = (x: number, y: number, z: number, a: number, b: number, c: number, k: string) => d.put([[0, 0, 0, a, b, c, k]], x, z, y);
    // gardens and olive-trees along the south edge, where the quarry hill and the court do not reach
    for (let i = 0; i < 24; i++) {
        const x = -44 + rand() * 140, z = 46 + rand() * 17, h = i < 14 ? 5 + rand() * 2 : 10 + rand() * 4;
        // B4R3 item 12 (R2-P2-15): in stage 1 no tree stands in the dressing yard, between the camera and the blocks and sledges of s1.2
        if (stage === 1 && x < -12) continue;
        // B4R3 item 17 (R2-P3-5): in stage 5 no conifer (ten cubits and more, taller than the Sea) stands in the Sea's foreground: the strip of
        // the garden that lies between the Sea and the camera, in any of the two quarters that look at it from the south
        if (stage === 5 && i >= 14 && x > 40 && x < 100) continue;
        const start = d.boxes.length; d.tree(x, z, h, i >= 14);
        if (i < 14) for (const b of d.boxes.slice(start)) if (b[6].startsWith('leaf')) b[6] = b[6] === 'leafBL' ? 'acacia@1' : 'acacia';
    }
    for (let i = 0; i < 40; i++) { const x = -44 + rand() * 148, z = 43 + rand() * 26; if (i < 20) d.bush(x, z, .3 + rand() * .5); else d.rock(x, z, .4 + rand()); }
    templeSite(d, w.figs, stage, w.at, mo.kind, stage >= 4, rand);
    if (stage === 2) {
        for (let i = 0; i < 16; i++) put(-20 + i % 4 * 6, Math.floor(i / 8) * 2, 24 + Math.floor(i % 8 / 4) * 4, 5.5, 1.8, 3.5, 'ashlar');
        for (let i = 0; i < 6; i++) put(-38 + i * 2, 0, 22, .4, .4, 14, 'cedar');
        put(18, 0, 29, 8, .2, 6, 'linen');
    } else if (stage === 3) {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) put(-26 + i * 11, j * .4, 23, 8, .3, 3, 'cedar');
        for (let i = 0; i < 3; i++) { d.crate(-15 + i * 7, 31); put(-14.8 + i * 7, 1.8, 31.2, 1.8, .1, 1.2, 'gold'); }
    } else if (stage === 4) {
        d.hearth(59, -27); w.flames.push({ x: 60, y: .7, z: -26 });
        for (let i = 0; i < 2; i++) { put(49 + i * 9, 0, -32, 6, .6, 4, 'stone'); put(50 + i * 9, .6, -31, 4, .1, 2, 'bronze'); }
        for (let i = 0; i < 8; i++) put(55 + i % 4 * 2, Math.floor(i / 4) * .5, -17, 1.8, .4, 1, 'bronze');
    } else if (stage === 5) for (let i = 0; i < 12; i++) d.jar(35 + i % 4 * 4, -28 + Math.floor(i / 4) * 4);
    /* `drawn` is how many of the group are standing there yet. The places of all of them are drawn from the stream either way, so the
       ones already in the court keep their places when the rest come in (2026-12-27: at t .92 of the procession four more priests
       appeared and the whole court re-scattered, because four more draws moved everybody). */
    const group = (count: number, x: number, z: number, robe?: string, work = false, drawn = count) => {
        for (let i = 0; i < count; i++) {
            const px = x + rand() * 16, pz = z + rand() * 10;
            if (i < drawn) w.figs.push({ kind: 'person', x: px, z: pz, q: i % 4, seed: i + Math.floor(x + 100), robe: robe ?? ['robeBlue', 'robeOchre', 'robeGrey', 'robeRed', 'robeGreen'][i % 5], role: work ? 'work' : 'stand', opts: { cloth: 'linen', beard: i % 5 === 0 } });
        }
    };
    if (stage >= 6) {
        group(12, 45, 7, 'linen', false, mo.kind === 'procession' && mo.t < .92 ? 8 : 12); group(16, 59, -20);
        /* The flock and the herd brought up for the dedication (1 Kgs 8:5). Scattered at random they stood in one another — six oxen
           are seven cubits long apiece — so they are spaced like every other herd, by the span of the biggest beast (2026-12-27). */
        if (by['s6.2']) herdSpots(18, 60, -26, 15, 47, 5.2).forEach((sp, i) => w.figs.push({ kind: i < 12 ? 'sheep' : 'ox', x: sp.x, z: Math.max(-34, Math.min(-24, sp.z)), role: 'graze', seed: i + 101, q: sp.q }));
    }
    if (mo.kind === 'pillars') w.figs.push({ kind: 'person', x: 42 - band(mo.t, 0, .4) * 3, z: 8, role: mo.t < .4 ? 'walk' : 'stand', seed: 200, robe: 'robeOchre', opts: { beard: true, cloth: 'linen' } });
    w.country = surroundings('temple');   // the city, the valleys and the hills beyond the court (2026-12-27)
    w.props = d.boxes;
}
