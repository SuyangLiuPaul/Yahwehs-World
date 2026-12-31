import type { Box, Choice, ReplayEntry } from '../../core/contracts.ts';
import { Dress, herdSpots, rng, segDist, vnoise } from '../../engine/props.ts';
import { standClear } from '../../engine/motion.ts';
import { surroundings } from '../../engine/surroundings.ts';
import { type PersonOpts } from '../../engine/figures.ts';
/** The quarter turns that show a beast's head to the camera, which looks from +x and +z: turned to 0 it is all back and rump. */
/* The quarter-turns that show a beast's head to the camera. The models face -x, and the camera looks from +x and +z, so only the
   turns that bring the head round to +x or +z show a face: at q 1 an elephant was seven cubits of grey flank and a tail, which is
   what Paul saw (2026-12-27, 这是人吗 / the animals take the same test). Two turns, not one, so a herd is not a row of copies. */
const FACING = [2, 3];
/** Where the pairs wait in stage 4: centre x, centre z, radius (herdSpots stretches it 1.3 along x and .8 along z: x 72..114, z 26..57). */
export const WAITING = [92, 45, 17] as const;
/** How far up the way to the door the last two of the parade go (0 the waiting ground, .55 the foot of the ramp, 1 the door): they stay on the ramp. */
export const LAST_PAIR = [.72, .9] as const;
export const QUEST_ORDER = ['a1.1', 'a1.2', 'a1.3', 'a2.1', 'a2.2', 'a2.3', 'a3.1', 'a3.2', 'a4.1', 'a4.2', 'a4.3', 'a5.1', 'a5.2', 'a6.1', 'a6.2', 'a6.3', 'a6.4'];
export const STREAM = [[60, -140], [95, -92], [150, -74], [196, -40], [222, 10], [260, 40]];
export const PATHS = [[[30, 27], [36, 40], [80, 47], [138, 53]], [[30, 27], [20, 38], [-40, 42], [-96, 46]], [[-96, 46], [-130, 40], [-160, 20]]];
export const BOUNDS: [number, number, number, number] = [-172, -44, 172, 65];
export const ISL: [number, number, number, number] = [BOUNDS[0] - 48, BOUNDS[1] - 48, BOUNDS[2] + 48, BOUNDS[3] + 48];
export const coast = (x: number, z: number) => Math.max(ISL[0] - x, x - ISL[2], ISL[1] - z, z - ISL[3]) + (vnoise(x, z, 26) - .5) * 16;
export interface Fig { kind: string; x: number; z: number; y?: number; q?: number; scale?: number; pose?: number; herd?: string; robe?: string; role: 'stand' | 'work' | 'carry' | 'graze' | 'walk' | 'fly' | 'hop'; path?: [number, number]; opts?: PersonOpts; seed: number; id?: string }
export interface Moment { kind: string; t: number; from?: string[] }
export interface ArkWorld {
    /** What a body may not stand inside: everything built and dressed, and in the temple the gold furniture the scene draws as
     *  structure at render time. Set at the end of each world (2026-12-27); engine/motion.ts and the clearance test read it. */
    solid?: Box[];
    /** The country beyond the site (engine/surroundings.ts): scenery only. It is in no quest, nobody walks in it and no tap may take
     *  it, so it is kept out of the props and drawn in its own mesh. */
    country?: Box[];
    structure: Box[]; near: Box[]; props: Box[]; flames: { x: number; y: number; z: number; big?: boolean }[]; figs: Fig[];
    flood: number; lift: number; stage: number; at: string; length: number; width: number; height: number; opening: number; doorX: number; doorOpen: boolean;
    bow: number; forceCut: boolean; hideAll: boolean; altar?: [number, number]; roofOn: boolean; decks: number;
}
const sw = (a: number, b: number, t: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** Everything the ark scene shows, from the save so far (LOOK-SPEC §2.5, §2.6, §3.3). */
export function arkWorld(replay: ReplayEntry[], current?: { quest: string; choice: Choice }, mo?: Moment): ArkWorld {
    const done = new Set(replay.map(e => e.quest)), by: Record<string, Choice> = {};
    for (const e of replay) by[e.quest] = e.choice;
    if (current) by[current.quest] = current.choice;
    const at = current?.quest ?? QUEST_ORDER.find(q => !done.has(q)) ?? 'finish';
    const stage = at === 'finish' ? 7 : Number(at[1]);
    const finished = at === 'finish';
    const L = by['a1.2']?.dims?.length ?? 0, W = by['a1.2']?.dims?.width ?? 0, H = by['a1.3']?.dims?.height ?? 0;
    const decks = Math.min(12, by['a2.1']?.count ?? 0), pitched = !!by['a2.3']?.set?.includes('pitch'), doorX = by['a3.1']?.x, doorY = by['a3.1']?.y ?? 0;
    const roofOn = by['a3.2']?.dims?.height !== undefined, opening = Math.max(.5, Math.min(6, by['a3.2']?.dims?.height ?? 1));
    const rooms = by['a2.2']?.x !== undefined || (done.has('a2.2') || current?.quest === 'a2.2');
    const m = mo ?? { kind: '', t: 0 };
    /* 2026-12-27: the door stands open from the hour it is cut until Yahweh shuts it (a5.2), and it is open again when they come out. Before
       this it was shut while it was being made, which left a dark panel in a dark wall and nothing a player could read as a door. */
    const doorOpen = (stage === 3 && (doorX !== undefined || done.has('a3.1'))) || stage === 4 || (stage === 5 && at === 'a5.1')
        || (stage === 6 && !['a6.1', 'a6.2'].includes(at)) || finished;
    const forceCut = (m.kind === 'pitch' && m.t > .6) || (m.kind === 'daylight' && m.t > .15) || (m.kind === 'parade' && false);
    const world: ArkWorld = { structure: [], near: [], props: [], flames: [], figs: [], flood: 0, lift: 0, stage, at, length: L, width: W, height: H, opening, doorX: doorX ?? 0, doorOpen, bow: 0, forceCut, hideAll: false, roofOn, decks };
    const S = world.structure, N = world.near;
    // --- timber the player has gathered (a1.1) ---
    if (by['a1.1']?.set?.length && !L) for (let i = 0; i < 12; i++) S.push([-24 + (i % 4) * 7, Math.floor(i / 4) * 1.4, 36, 6, 1.4, 1.4, by['a1.1']!.set!.includes('wood') ? 'gopher' : 'pitch']);
    if (L && W) {
        const x0 = -L / 2, z0 = -W / 2, bays = Math.ceil(L / 10);
        const pitchEdge = m.kind === 'pitch' ? L / 2 + 25 - sw(0, .6, m.t) * (L + 50) : (pitched ? -1e9 : 1e9);
        const innerEdge = m.kind === 'pitch' ? L / 2 + 20 - sw(.6, 1, m.t) * (L + 40) : (pitched ? -1e9 : 1e9);
        const wavy = (x: number, edge: number, step: number) => x < edge ? false : x >= edge + step ? true : ((Math.floor(x / 5) + Math.floor(edge / 5)) & 1) === 0;
        for (let i = 0; i < bays; i++) { const bx = x0 + i * 10, bw = Math.min(10, L - i * 10); S.push([bx, 0, z0, bw, .8, W, wavy(bx + bw / 2, innerEdge, 20) ? (i % 2 ? 'pitch' : 'pitchSeam') : i % 2 ? 'deck' : 'deckB']); }
        if (stage <= 2) {
            // the cubit rod along the south and east edges, in 10-cubit segments, and four corner stakes
            for (let i = 0; i < bays; i++) S.push([x0 + i * 10, 0, W / 2 + 1.5, Math.min(10, L - i * 10), .6, 1, i % 2 ? 'deck' : 'gopherDark']);
            for (let i = 0; i < Math.ceil(W / 10); i++) S.push([L / 2 + 1.5, 0, z0 + i * 10, 1, .6, Math.min(10, W - i * 10), i % 2 ? 'deck' : 'gopherDark']);
            for (const [x, z] of [[x0 - 1, z0 - 1], [L / 2, z0 - 1], [x0 - 1, W / 2], [L / 2, W / 2]] as [number, number][]) S.push([x, 0, z, 1, 3, 1, 'beam']);
        }
        if (H) {
            const h = Math.min(350, H), gapH = roofOn ? opening : 0, top = h - (roofOn ? .5 + gapH : 0);
            const colour = (cx: number, c: number) => (wavy(cx, pitchEdge, 25) ? (c % 2 ? 'pitchSeam' : 'pitch') : (c % 2 ? 'gopherDark' : 'gopher'));
            const wall = (target: Box[], ax: 'x' | 'z', fixed: number, from: number, to: number, thick: number, y0: number, y1: number) => {
                for (let c = 0, y = y0; y < y1 - .001; c++, y += 5) {
                    const hh = Math.min(5, y1 - y);
                    for (let a = from; a < to - .001; a += 25) {
                        const b = Math.min(to, a + 25), cx = ax === 'x' ? (a + b) / 2 : fixed, key = colour(cx, Math.floor(y / 5));
                        if (ax === 'x') { target.push([a + 1, y, fixed, b - a - 1, hh, thick, key], [a, y, fixed, 1, hh, thick, 'post']); }
                        else target.push([fixed, y, a + 1, thick, hh, b - a - 1, key], [fixed, y, a, thick, hh, 1, 'post']);
                    }
                    void c;
                }
            };
            wall(S, 'x', z0, x0, L / 2, 1, 0, top);
            wall(S, 'z', x0, z0, W / 2, 1, 0, top);
            wall(S, 'z', L / 2 - 1, z0, W / 2, 1, 0, top);
            /* Genesis 6:16 says the door is set in the side of the ark and nothing of its size, so the size is ours and illustrative.
               2026-12-27, Paul on a phone: "the door cannot be seen". Nine cubits across, framed by dark jambs and a lintel in the plane of the
               planking (the hull stays 300 x 50 x 30, as Genesis 6:15 has it), with the inside set a step further in, so from the far camera the
               doorway reads as a dark frame around a darker hole instead of one plank among three hundred cubits of them. */
            /* The clamp keeps the whole frame inside the hull's length: half the opening, the jamb, and the dark line outside it. It grew with the
               frame on 27 Dec — with the old margin a door set at the far end of its zone pushed a jamb a cubit past the stem. */
            const dw = 4.5, jw = 1.6, edge = dw + jw + 1, dh = Math.min(8, top - 1), dx = Math.max(x0 + edge, Math.min(L / 2 - edge, doorX ?? 0));
            if (doorX !== undefined || done.has('a3.1')) {
                wall(N, 'x', W / 2 - 1, x0, dx - dw, 1, 0, top);
                wall(N, 'x', W / 2 - 1, dx + dw, L / 2, 1, 0, top);
                wall(N, 'x', W / 2 - 1, dx - dw, dx + dw, 1, doorY + dh + 1, top);
                /* 2026-12-27, second look on a phone: dark jambs on a pitched hull were a dark frame on a dark wall — at arm's length the doorway
                   was a smudge. The frame is cut from the same pale timber as the ramp, so the eye finds a light frame around a black hole; a
                   closed door is the bare gopher wood it was made from, which stands out from the pitch around it. */
                /* 2026-12-27, the owner's third look: "it reads as a tall dark panel on a dark wall". So: the frame is half again as thick and
                   pale, with a dark line outside it to hold it off the hull; the leaf stands open on its hinge, out over the ground, in bare
                   gopher wood; and the ramp is warm timber with rails, not pale planks that melt into the sand. Nothing of the frame leaves the
                   plane of the planking, so the hull is still 300 by 50 by 30 (Gen 6:15); the leaf and the ramp stand outside it, as they would. */
                N.push([dx - dw - jw, 0, W / 2 - 1, jw, doorY + dh + jw, 1, 'deck'], [dx + dw, 0, W / 2 - 1, jw, doorY + dh + jw, 1, 'deck']);
                N.push([dx - dw - jw, doorY + dh, W / 2 - 1, dw * 2 + jw * 2, jw, 1, 'deck']);
                N.push([dx - dw - jw - .4, 0, W / 2 - 1, .4, doorY + dh + jw + .4, 1, 'beam'], [dx + dw + jw, 0, W / 2 - 1, .4, doorY + dh + jw + .4, 1, 'beam']);
                N.push([dx - dw - jw - .4, doorY + dh + jw, W / 2 - 1, dw * 2 + jw * 2 + .8, .4, 1, 'beam']);
                N.push([dx - dw, doorY, W / 2 - 1, dw * 2, dh, 1, doorOpen ? 'gap' : 'gopher']);
                if (doorOpen) N.push([dx - dw + .5, doorY, W / 2 - 2.4, dw * 2 - 1, dh - .5, 1.4, 'gap']);
                /* The leaf swung back on its hinge, drawn as a close stair of planks because every box stands square to the world. The steps
                   overlap so that it reads as one slab of timber with a dark edge, not a fence with the field showing through it. */
                if (doorOpen) for (let i = 0; i < 14; i++) {
                    N.push([dx - dw - .3 - i * .34, doorY, W / 2 + i * .42, .85, dh - .4, .85, i % 4 === 1 ? 'beam' : 'gopher']);
                    N.push([dx - dw - .3 - i * .34, doorY + dh - .5, W / 2 + i * .42, .85, .35, .85, 'pitch']);   // the top edge, so the leaf has a line
                }
                if (doorOpen) for (let i = 0; i < 6; i++) {
                    N.push([dx - dw - .5, i * .14, W / 2 + (5 - i), dw * 2 + 1, .2, 1, i % 2 ? 'beam' : 'gopher'], [dx - dw - .5, 0, W / 2 + (5 - i), dw * 2 + 1, i * .14 + .1, 1, 'gopher']);
                    N.push([dx - dw - .5, i * .14, W / 2 + (5 - i), .35, .55, 1, 'beam'], [dx + dw + .15, i * .14, W / 2 + (5 - i), .35, .55, 1, 'beam']);   // the rails
                }
                world.doorX = dx;
            } else wall(N, 'x', W / 2 - 1, x0, L / 2, 1, 0, top);
            if (decks > 1) for (let i = 1; i < decks; i++) {
                const y = i * h / decks;
                for (let b = 0; b < bays; b++) {
                    const bx = x0 + 1 + b * 10, bw = Math.min(10, L - 2 - b * 10); if (bw <= 0) break;
                    let key = b % 2 ? 'deck' : 'deckB';
                    if (m.kind === 'daylight') key = m.t > 0 ? (b % 2 ? 'deck@-1' : 'deckB@-1') : key;
                    else if (roofOn && m.kind === '' && by['a3.2']) key = b % 2 ? 'deck' : 'deckB';
                    if (wavy(bx + bw / 2, innerEdge, 20)) key = b % 2 ? 'pitch' : 'pitchSeam';
                    S.push([bx, y, z0 + 1, bw, .6, W - 2, key]);
                }
            }
            if (rooms) {
                const pitch = 25, base = by['a2.2']?.x ?? 0;
                for (let k = -8; k <= 8; k++) { const x = base + k * pitch; if (x < x0 + 2 || x > L / 2 - 2) continue; for (let i = 0; i < Math.max(1, decks); i++) S.push([x, i * h / Math.max(1, decks) + .6, z0 + 1, .5, h / Math.max(1, decks) - 1, W - 2, 'beam']); }
            }
            if (roofOn) {
                const gapBox: Box = [x0 + 1, top, z0 + 1, L - 2, gapH, W - 2, 'gap'];
                if (m.kind === 'daylight') { const f = sw(.3, 1, m.t); gapBox[3] = Math.max(0, (L - 2) * f); }
                // the roof stands on posts at the wall edge; the opening runs all round under it
                S.push([x0, top, z0, L, gapH, 1, 'gap'], [x0, top, W / 2 - 1, L, gapH, 1, 'gap'], [x0, top, z0, 1, gapH, W, 'gap'], [L / 2 - 1, top, z0, 1, gapH, W, 'gap']);
                for (let i = 0; i < bays; i++) N.push([x0 + i * 10, h - .5, z0, Math.min(10, L - i * 10), .5, W, i % 2 ? 'roof' : 'roofB']);
                if (m.kind === 'daylight') { const f = sw(.3, 1, m.t); for (let i = 1; i <= Math.max(1, decks); i++) { const y = (i - 1) * h / Math.max(1, decks) + (i === 1 ? .8 : .6); S.push([x0 + 1, y, z0 + 1, (L - 2) * f, .05, 1.2, 'deck']); } }
            }
        }
    }
    return dressArk(world, by, stage, at, m, replay, current, finished);
}
function dressArk(world: ArkWorld, by: Record<string, Choice>, stage: number, at: string, m: Moment, _r: ReplayEntry[], _c: unknown, finished: boolean): ArkWorld {
    const d = new Dress(), r = rng(11);
    const KO = [-182, -54, 184, 72], inKO = (x: number, z: number) => x > KO[0]! && x < KO[2]! && z > KO[1]! && z < KO[3]!, wet = (x: number, z: number) => segDist(x, z, STREAM) < 9;
    for (let n = 0, tries = 0; n < 64 && tries < 4000; tries++) { const back = r() < .6, x = ISL[0] + r() * (ISL[2] - ISL[0]), z = back ? ISL[1] + r() * 44 : ISL[1] + r() * (ISL[3] - ISL[1]); if (inKO(x, z) || coast(x, z) > -7 || wet(x, z)) continue; d.tree(x, z, 9 + r() * 8, r() < .55); n++; }
    for (let n = 0, tries = 0; n < 46 && tries < 3000; tries++) { const x = ISL[0] + r() * (ISL[2] - ISL[0]), z = ISL[1] + r() * (ISL[3] - ISL[1]), s = 1 + r() * 1.4; if ((x > -152 && x < 152 && z > -27 && z < 62) || coast(x, z) > -4 || wet(x, z)) continue; d.bush(x, z, s); n++; }
    for (let n = 0, tries = 0; n < 22 && tries < 2000; tries++) { const x = ISL[0] + r() * (ISL[2] - ISL[0]), z = ISL[1] + r() * (ISL[3] - ISL[1]), s = .8 + r() * 1.6; if ((x > -152 && x < 152 && z > -27 && z < 30) || coast(x, z) > -3) continue; d.rock(x, z, s); n++; }
    for (let i = 0; i < 9; i++) d.stump(-168 + r() * 26, 36 + r() * 30);
    for (const [x, z] of [[126, 50], [140, 58], [154, 48]] as [number, number][]) d.tent(x, z);
    d.hearth(142, 46); world.flames.push({ x: 143.2, y: 1.1, z: 46.8 });
    // by stage (§2.6)
    const piles: [number, number, number][] = stage === 1 ? [[-78, 34, 3], [-60, 40, 4], [-44, 33, 3], [-20, 36, 4], [4, 34, 3], [64, 36, 3]] : stage === 2 ? [[-78, 34, 3], [-60, 40, 4], [-44, 33, 3]] : [];
    for (const [x, z, n] of piles) d.pile(x, z, n);
    if (stage <= 3) for (const [x, z] of [[-30, 44], [-12, 46], [52, 34]] as [number, number][]) d.crate(x, z);
    if (stage <= 3) for (const [x, z] of [[-92, 36], [16, 44]] as [number, number][]) d.horse(x, z);
    if (stage === 2) { for (let i = 0; i < 12; i++) d.put([[0, 0, 0, 8, .3, 1.2, 'deck']], 44 + (i % 3) * 0.5, 30 + Math.floor(i / 3) * 1.2, Math.floor(i / 3) * .3 * 0 + (i % 4) * .3); for (const z of [52, 55]) d.put([[0, 0, 0, 14, .4, .6, 'beam'], [0, .4, 2, 14, .4, .6, 'beam']], -30, z); }
    if (stage <= 4 && at !== 'a5.1') { d.cauldron(-8, 36); world.flames.push({ x: -6.7, y: 2.3, z: 38 }); }
    if (stage >= 3 && stage <= 4) d.put([[0, 0, 0, 7, .3, 5, 'deck']], 27, 28);
    if (stage >= 4 && stage <= 5) {
        for (let i = 0; i < 9; i++) d.hay(58 + (i % 3) * 3, 52 + Math.floor(i / 3) * 2.2);
        for (let i = 0; i < 6; i++) d.jar(40 + i * 2.4, 30 + (i % 2) * 1.2);
        d.basket(38, 40); d.basket(68, 30); d.trough(-96, 46);   /* the second basket stood on the waiting ground (B4R3 item 12) */
        const gate: [number, number] | undefined = stage >= 5 ? [.45, .75] : undefined;
        d.fence(-132, 34, -100, 34); d.fence(-132, 58, -100, 58); d.fence(-132, 34, -132, 58); d.fence(-100, 34, -100, 58, gate);
    }
    // --- time-dependent: flood ---
    if (at === 'a6.1' || m.kind === 'flood') {
        const t = m.kind === 'flood' ? m.t : 0, lvl = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 20;
        world.flood = lvl; world.lift = Math.min(lvl, 9) * (world.length ? 1 : 0);
        if (lvl > 1) d.boxes = d.boxes.filter(b => b[4] > 12 && lvl < 14 ? true : b[1] + b[4] > lvl);
        if (lvl > 14) d.boxes = [];
        world.flames = [];
    }
    if (stage >= 6 && !finished && at !== 'a6.1' || finished) {
        // everything on the island has dried; the altar of stones (a6.3) is where the player set it
        /* Until the player sets it, the altar stands where the camera is looking, which is the quest's own `start` in ark.json — the arrows and
           a finger begin from that same point, so what is drawn is where a hand finds it (Step B, 2026-12-27). */
        const alt = by['a6.3'], ax = alt?.x ?? 56, az = alt?.z ?? 36;
        if (alt || at === 'a6.3' || finished) {
            if (alt) { d.put([[0, 0, 0, 5, 1.2, 5, 'stone'], [.4, 1.2, .4, 4.2, 1, 4.2, 'stoneL'], [1, 2.2, 1, 3, .5, 3, 'log']], ax - 2.5, az - 2.5); world.flames.push({ x: ax, y: 2.7, z: az, big: true }); world.altar = [ax, az]; }
        }
    }
    world.props = d.boxes;
    if (m.kind === 'hush') { world.hideAll = true; world.flames = []; return world; }
    /* The country beyond the island, drawn apart from the props (2026-12-27). While the water is rising it is not drawn at all: the
       waters covered the mountains (Gen 7:19-20), and hills and groves left standing in the flood would be above a sea that has
       already swallowed the plain. The shader sinks the painted hills for the same reason (2026-12-28). */
    world.country = world.flood > 1 ? [] : surroundings('ark');
    world.props = d.boxes;
    world.figs = arkFigures(world, by, stage, at, m, finished);
    world.solid = [...world.structure, ...world.props];
    standClear(world.figs, world.solid);   // nobody stands inside the timber (2026-12-27)
    return world;
}
function arkFigures(w: ArkWorld, by: Record<string, Choice>, stage: number, at: string, m: Moment, finished: boolean): Fig[] {
    const figs: Fig[] = [];
    /* B4R3 item 12: the figures go to the door the player set (`|| 30` sent them to x 30 when the door stood at x 0, the old middle of its zone) */
    const doorX = by['a3.1']?.x !== undefined ? w.doorX : 30, doorZ = (w.width || 50) / 2;
    const robes = ['robeBlue', 'robeRed', 'robeGreen', 'robeOchre', 'robeGrey', 'robeRed', 'robeBlue', 'robeGreen'], cloth = (i: number) => i % 2 ? 'linen' : 'tentB';
    const person = (i: number, x: number, z: number, role: Fig['role'], o: PersonOpts = {}, path?: [number, number]) => figs.push({ kind: 'person', x, z, role, robe: robes[i % 8], seed: i + 1, path, opts: { beard: i === 0, grey: i === 0, staff: i === 0 && role === 'stand', cloth: cloth(i), ...o }, id: `p${i}` });
    const animal = (kind: string, x: number, z: number, q = 0, role: Fig['role'] = 'graze', y = 0, id?: string) => { const seed = figs.length + 20; figs.push({ kind, x, z, y, q, role, seed, id, scale: .9 + (seed * 7 % 21) / 100, pose: seed % 2 }); };
    const hasWorld = !!w.flood && w.flood > 14;
    if (hasWorld) return figs;
    // --- household of eight (Gen 7:13) ---
    const household = (spots: [number, number][], roles: Fig['role'][]) => spots.forEach(([x, z], i) => person(i, x, z, roles[i] ?? 'stand', { carry: roles[i] === 'carry', work: roles[i] === 'work' }, roles[i] === 'carry' ? [x + 2.8, z] : undefined));
    const day = ['stand', 'stand', 'carry', 'carry', 'work', 'work', 'stand', 'stand'] as Fig['role'][];
    /* 2026-12-27, Paul on his iPhone: two of them stood inside the stack of timber, so body and logs ran together and neither could be read. A
       pile of logs reaches twelve cubits east and about six south of the point it is laid at, so these three now stand clear of their own pile
       and work beside it. */
    /* 2026-12-28: the quest is "bring gopher wood", and at the framing that shows a man an eighth of the screen high, the two who carry it
       stood two hundred cubits from each other and from the pile, so the picture held one man alone in an empty field. They work together
       now, a few cubits apart, and — this is the part that matters — on the camera's side of the stack (greater x + z), so no pile can
       stand in front of a body. Across THIS screen a cubit of x and a cubit of z pull opposite ways: what decides whether two of them are
       side by side in the picture is x - z, not how far apart they are on the ground, which is why these look scattered in the list and
       stand together in the frame. tests/games/figures-clear.test.ts holds both of those. */
    if (stage <= 2) household(stage === 1 ? [[.4, 40], [8.1, 42], [-5.7, 48], [1.2, 48], [-9.4, 50], [15.7, 44], [40, 44], [120, 52]] : [[2, 36], [6, 37], [-40, 40], [-32, 38], [-26, 42], [22, 45], [50, 34], [60, 40]], day);
    else if (stage === 3) {
        /* 2026-12-27, the owner: the doorway must read as a door, and a door is a place people go through. Two of the household walk up the
           ramp as soon as it is cut — they are two of the eight, moved there, not added: Noah, his wife, his three sons and their three sons'
           wives are eight and no more (Gen 7:13). They carry nothing; the loads come in stage 4. */
        const ramp: [number, number][] = w.doorOpen ? [[doorX - 1.5, doorZ + 2.4], [doorX + 2.2, doorZ + 5.2]] : [[44, 46], [47, 47]];
        household([[22, 31], [24.5, 32.5], [36, 33], [39, 34.5], ramp[0]!, ramp[1]!, [-20, 40], [-30, 38]],
            ['stand', 'stand', 'work', 'work', w.doorOpen ? 'walk' : 'stand', w.doorOpen ? 'walk' : 'stand', 'carry', 'stand']);
    }
    else if (stage === 4) household([[36, 33], [39, 34.5], [22, 31], [24.5, 32.5], [44, 46], [47, 47], [134, 55], [148, 54]], ['stand', 'stand', 'stand', 'stand', 'stand', 'stand', 'stand', 'stand']);
    else if (stage === 5 && at === 'a5.1') {
        const goIn = by['a5.1']?.set?.length ?? 0;
        const spots: [number, number][] = [[doorX + 8, doorZ + 9], [doorX + 11, doorZ + 10], [doorX + 5, doorZ + 12], [doorX + 14, doorZ + 12], [doorX + 2, doorZ + 9], [doorX + 17, doorZ + 9], [doorX + 9, doorZ + 14], [doorX + 13, doorZ + 7]];
        // each tapped group walks in: noah (1), sons (3), wife (1), sonswives (3)
        const sizes: Record<string, number[]> = { noah: [0], sons: [1, 2, 3], wife: [4], sonswives: [5, 6, 7] };
        const gone = new Set((by['a5.1']?.set ?? []).flatMap(s => sizes[s] ?? []));
        void goIn;
        const before = new Set((m.from ?? []).flatMap(s => sizes[s] ?? []));
        spots.forEach(([x, z], i) => {
            if (!gone.has(i)) { person(i, x, z, 'stand'); return; }
            if (m.kind === 'enter' && !before.has(i) && m.t < 1) { const e = m.t; person(i, x + (doorX - x) * e, z + (doorZ + .5 - z) * e, 'walk'); figs[figs.length - 1]!.q = x > doorX ? 3 : 1; }
        });
    } else if (stage >= 6 && (at === 'a6.3' || at === 'a6.4' || finished)) {
        const [ax, az] = w.altar ?? [56, 36];
        ([[-4, 4], [-6, 1], [-5, -3], [4, 5], [6, 1], [5, -3], [0, 6], [0, -5]] as [number, number][]).forEach(([dx, dz], i) => person(i, ax + dx, az + dz + 4, 'stand', {}));
    }
    if (m.kind === 'scale') {
        // the household walks from the yard to the foot of the hull and stops
        const t = Math.min(1, m.t / .6), e = t * t * (3 - 2 * t);
        figs.length = 0;
        ([[50, 34], [53, 36], [56, 34], [59, 37], [62, 35], [65, 38], [68, 36], [71, 34]] as [number, number][]).forEach(([x, z], i) => person(i, x + (i - 3.5) * 2 * (1 - e) + 10 * (1 - e), z + 12 * (1 - e) + (i % 2) * 3, e < 1 ? 'walk' : 'stand', { beard: i === 0, staff: i === 0 }));
        for (const f of figs) f.q = 2;
    }
    // --- birds: six small ones from a1 ---
    if (stage <= 3) ([[-40, 10], [-36, 12], [70, -8], [74, -6], [118, 12], [121, 14]] as [number, number][]).forEach(([x, z], i) => animal('bird', x, z, i % 4, 'hop', 30));
    // --- the animals of a4–a5 ---
    if (stage === 4) {
        const queue = ['sheep', 'goat', 'ass', 'ox', 'camel', 'horse', 'elephant', 'giraffe'], plan: Fig[] = [];
        // Waiting pairs gather on the apron; the parade below forms the moving entry queue.
        // B4R3 item 12 (R2-P2-9): the waiting ground lies beside the door, inside the quest's own frame (WAITING). At (108, 45) the pairs stood outside
        // the a4.2 and a4.3 subject, so a wide screen showed two thirds roof and an elephant under 20 px.
        const waiting = herdSpots(16, WAITING[0], WAITING[1], WAITING[2], 149, 7, undefined, FACING);
        queue.forEach((kind, i) => waiting.slice(i * 2, i * 2 + 2).forEach((s, j) => plan.push({ kind, ...s, role: 'graze', id: `q-${kind}-${j ? 'b' : 'a'}` })));
        for (const f of plan) { animal(f.kind, f.x, f.z, f.q, 'graze', 0, f.id); figs.at(-1)!.herd = 'waiting'; }
        for (const [kind, x, z, q] of [['wolf', -112, 40, 1], ['wolf', -116, 43, 1], ['swine', -122, 50, 0], ['swine', -119, 53, 0]] as [string, number, number, number][]) animal(kind, x, z, q, 'graze', 0, `m-${figs.length}`);
        const meadow = ['sheep', 'sheep', 'sheep', 'goat', 'ox', 'ox'];
        herdSpots(meadow.length, 32, 55, 8, 211, 4.5, undefined, FACING).forEach((s, i) => { animal(meadow[i]!, s.x, s.z, s.q, 'graze', 0, `m-${figs.length}`); Object.assign(figs.at(-1)!, s, { herd: 'meadow' }); });
        ([[-34, 10, 'dove'], [-30, 12, 'dove'], [70, -8, 'raven'], [74, -6, 'raven'], [118, 12, 'bird'], [121, 14, 'bird']] as [number, number, string][]).forEach(([x, z, k]) => animal(k, x, z, 0, 'hop', 30));
        const pairs = by['a4.3']?.count ?? 0;
        const crowd = Math.min(12, Math.max(0, pairs * 2 - 5)), crowdSpots = herdSpots(crowd, 62, 54, 9, 91, 4, undefined, FACING);
        crowdSpots.forEach((s, i) => { animal(i % 3 === 1 ? 'ox' : 'sheep', s.x, s.z, s.q, 'graze', 0, `c-${i}`); Object.assign(figs.at(-1)!, s, { herd: 'clean' }); });
        if (m.kind === 'parade') {
            // all walk up the ramp in a line, then are gone (inside)
            const walkers = figs.filter(f => f.id && f.kind !== 'bird' && f.kind !== 'dove' && f.kind !== 'raven' && f.kind !== 'person');
            walkers.forEach((f, i) => {
                // B4R4 item 10 (R3-P3-8): the last pair stays on the ramp until the quest closes (for the last seconds no animal stood near the door)
                const s = i / walkers.length * .72, last = walkers.length - 1 - i, p = Math.min(sw(s, s + .28, m.t), last === 0 ? LAST_PAIR[0] : last === 1 ? LAST_PAIR[1] : 1);
                if (p >= 1) { f.kind = ''; return; }
                const sx = f.x, sz = f.z, wx = doorX, wz = doorZ + 7, ex = doorX, ez = doorZ + .5;
                const [px, pz] = p < .55 ? [sx + (wx - sx) * (p / .55), sz + (wz - sz) * (p / .55)] : [wx + (ex - wx) * ((p - .55) / .45), wz + (ez - wz) * ((p - .55) / .45)];
                f.x = px; f.z = pz; f.role = 'walk'; f.q = p < .55 ? (sx > wx ? 3 : 1) : 0 as number; f.y = p > .55 ? (p - .55) / .45 * .8 : 0;
            });
        }
    }
    if (stage === 4 && (at === 'a4.3' || m.kind === 'parade' || at === 'a4.2')) { /* roof birds already placed */ }
    if (stage === 6 && at === 'a6.2') {
        const t = m.kind === 'dove' ? m.t : .5;
        animal('doveleaf', 20 + Math.sin(t * Math.PI) * 30, -10 + t * 50, 0, 'fly', 30 + Math.sin(t * Math.PI) * 14);
        figs.at(-1)!.scale = 5;  /* well over 3 x the bird model: a bird, not a figure, so the measured-scale rule does not bind it; at least 6 texels wide at zoom 2 (B4 P1-12) */
    }
    if (stage === 6 && (at === 'a6.3' || at === 'a6.4') || finished) {
        ([['sheep', 16, 44, 1], ['sheep', 20, 47, 0], ['ox', -7.5, 52, 0], ['ox', -1, 56, 0], ['camel', -40, 42, 2], ['camel', -34, 46, 2], ['elephant', -78, 50, 0], ['elephant', -68, 57, 0], ['giraffe', 96, 62, 2], ['giraffe', 103, 58, 2], ['horse', 132, 40, 2], ['horse', 138, 44, 2], ['goat', 30, 56, 1], ['goat', 34, 58, 1], ['ass', -118, 38, 0], ['ass', -113, 41, 0], ['wolf', -150, 58, 0], ['wolf', -146, 61, 0]] as [string, number, number, number][]).forEach(([k, x, z, q]) => animal(k, x, z, q, 'graze'));
        for (const [x, z] of [[-90, -12], [-86, -10], [40, 6], [43, 8]]) animal('dove', x!, z!, 0, 'hop', 30);
    }
    return figs;
}
