import type { Fig } from '../games/ark/world.ts';

/** Where a figure stands and how it is posed at a given tick of the ambient clock (8 Hz), as a pure function of the figure and the tick.
 *  2026-12-27 (Paul: 人穿过木头了): the walk cycle used to read the wall clock, so nothing outside a browser could tell where a figure
 *  would be a second later. Every role is now a function of the tick alone, which lets `tests/games/clearance.test.ts` walk the whole
 *  cycle of every figure in every quest and prove that none of them passes through the timber. */
export function figPose(f: Fig, tick: number): { pose: number; x: number; z: number; q: number } {
    let pose = f.pose ?? 0, x = f.x, z = f.z, q = f.q ?? 0; const s = f.seed;
    if (f.role === 'stand') { const per = 32 + s * 7 % 25; pose = (tick + s * 11) % per < 8 ? 1 : 0; }
    else if (f.role === 'work') pose = ((tick + s) >> 2) & 1;
    else if (f.role === 'carry' && f.path) {
        const len = Math.hypot(f.path[0] - f.x, f.path[1] - f.z) || 1, step = Math.floor((tick + s * 3) / 2), cyc = step % (2 * Math.floor(len)), p = cyc < len ? cyc : 2 * Math.floor(len) - cyc, ux = (f.path[0] - f.x) / len, uz = (f.path[1] - f.z) / len;
        x += ux * p; z += uz * p; pose = step & 1; q = (cyc < len ? ux > 0 : ux < 0) ? 3 : 1;
    } else if (f.role === 'graze') { const per = 40 + s * 5 % 33; pose = ((tick + s * 13) % per < 16 ? 1 : 0) | ((tick + s * 5) % 28 === 0 ? 2 : 0); if (f.kind === 'elephant') pose = ((tick >> 3) & 1) * 2; if (f.kind === 'giraffe') pose = ((tick + s) % 48 < 4 ? 2 : 0); }
    else if (f.role === 'hop') pose = (tick + s * 3) % 7 === 0 ? 1 : 0;
    else if (f.role === 'fly') { const u = (tick % 80) / 80; x = f.x + (u - .5) * 70; z = f.z + Math.sin(u * Math.PI) * -12; pose = (tick & 1); q = 3; }
    else if (f.role === 'walk') pose = (Math.floor(tick * .55) + s) & 1;   // about four and a half steps a second, as the wall clock gave
    return { pose, x, z, q };
}
/** How long a role takes to come back to where it began, in ticks: the length of the walk a clearance check must sample. */
export function cycleTicks(f: Fig): number {
    if (f.role === 'carry' && f.path) return Math.max(8, 4 * Math.floor(Math.hypot(f.path[0] - f.x, f.path[1] - f.z) || 1) + 4);
    if (f.role === 'fly') return 80;
    return 64;
}

import { animalBoxes, personBoxes, turn } from './figures.ts';
import type { Box } from '../core/contracts.ts';
export interface Rect { x0: number; z0: number; x1: number; z1: number }
/** The ground a living thing covers, load and turn included, at the size it is drawn. scene.ts `growFor` keeps a person at least 26 px
 *  on the narrowest phone, so as the camera pulls back a figure is drawn up to {@link GROW} times life size and covers that much more
 *  ground; measuring at life size would let a man stand a cubit inside a pile and call it clear. The clearance is kept at the cap, which
 *  is what every quest framed at zoom 2 or wider actually draws (2026-12-27). */
const PACE = 2.4, GROW = 2.2, KNEE = .7, CHEST = 2.2, SLACK = .4, MARGIN = .5, STEP_CAP = 5;
/** The body's own extents, once per shape: a figure's ground is then an addition, not a walk over its boxes. */
const bodyCache = new Map<string, Rect>();
export function figRect(f: Fig, pose = f.pose ?? 0, q = f.q ?? 0, x = f.x, z = f.z, core = false, grow = GROW): Rect {
    const key = `${f.kind}|${f.robe}|${pose}|${q}|${f.opts?.carry}|${f.opts?.load}|${f.opts?.work}|${f.opts?.staff}|${f.scale}|${core}|${grow}`;
    let e = bodyCache.get(key);
    if (!e) {
        const s = f.kind === 'person' ? 1 : f.scale ?? 1;
        /* The core of a man is the man: the timber on his shoulder and the staff in his hand are left out by building him without
           them, not by measuring them (the log's footprint is larger than his shoulders', so no size rule would drop it). */
        const opts = core ? { ...f.opts, pose, carry: false, staff: false, load: 'none' as const } : { ...f.opts, pose };
        let boxes = (f.kind === 'person' ? personBoxes(f.robe ?? 'robeBlue', opts, 120) : animalBoxes(f.kind, pose, false))
            .filter(b => b[4] > .06);   // the flat shadow under the feet is not part of the body
        /* `core` is the body itself — what two living things may not share. The hull round a beast holds its trunk, its tail, its horns
           and its ears, and the hull round a man holds the timber on his shoulder and his staff; those may pass over a neighbour, as
           they do in any crowd, so they are left out when the question is whether two of them stand in the same place. */
        /* A beast's core is its body: the box round it holds a trunk, a tail, horns and ears, and those pass over a neighbour as they
           do in any crowd. */
        if (core && f.kind !== 'person') { const big = Math.max(...boxes.map(b => b[3] * b[5])); boxes = boxes.filter(b => b[3] * b[5] >= big * .15); }
        boxes = boxes
            .map(b => [b[0] * grow * s, b[1] * grow * s, b[2] * grow * s, b[3] * grow * s, b[4] * grow * s, b[5] * grow * s, b[6]] as Box);
        const t = turn(boxes, q);
        e = { x0: Math.min(...t.map(b => b[0])), x1: Math.max(...t.map(b => b[0] + b[3])), z0: Math.min(...t.map(b => b[2])), z1: Math.max(...t.map(b => b[2] + b[5])) };
        bodyCache.set(key, e);
    }
    return { x0: x + e.x0, x1: x + e.x1, z0: z + e.z0, z1: z + e.z1 };
}
/** What stands in a figure's way: anything filling the height between its knee and its chest. A step, a kerb and a gold floor are walked
 *  on, a lintel walked
 *  under, and a thing MORE than {@link ROOM} cubits across both ways is a roof, an awning or a floor that people stand under or on,
 *  while a wall, a curtain, a pile of logs or a crate is narrow one way and stops a body.
 *  2026-12-28: the cutoff used to be `< ROOM`, and a tent of goat hair is drawn nine cubits by seven, so it missed by one notch and
 *  quarrymen stood inside their own tents. At the close framing one of them came up behind a tent at the top of s1.2 and read as a tent
 *  with a head, which is the fault the owner named. A tent is a thing you go in at the door, not an awning you stand under. */
const ROOM = 7;
export const solidRects = (boxes: Box[], fy = 0): Rect[] => boxes
    .filter(b => b[1] + b[4] > fy + KNEE && b[1] < fy + CHEST && Math.min(b[3], b[5]) <= ROOM)
    .map(b => ({ x0: b[0], x1: b[0] + b[3], z0: b[2], z1: b[2] + b[5] }));
/** How far two rectangles reach into one another, in cubits; zero when they only touch. */
export function bite(a: Rect, b: Rect) {
    const dx = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), dz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
    return dx <= 0 || dz <= 0 ? 0 : Math.min(dx, dz);
}
/** The solid things of one floor, in cells of {@link CELL} cubits, so that a figure asks only about the ground it is near. The grid is
 *  laid once a floor and kept with it: during a moment every frame rebuilds the world, and sifting two thousand boxes for each of
 *  eighty figures, eight times over, was most of a frame on its own (2026-12-27). */
const CELL = 24;
const grids = new WeakMap<Rect[], Map<number, Rect[]>>();
function gridNear(hard: Rect[], box: Rect, reach: number): Rect[] {
    let g = grids.get(hard);
    if (!g) {
        g = new Map();
        for (const r of hard) {
            for (let cx = Math.floor(r.x0 / CELL); cx <= Math.floor(r.x1 / CELL); cx++)
                for (let cz = Math.floor(r.z0 / CELL); cz <= Math.floor(r.z1 / CELL); cz++) {
                    const k = cx * 4096 + cz; let cell = g.get(k); if (!cell) { cell = []; g.set(k, cell); }
                    cell.push(r);
                }
        }
        grids.set(hard, g);
    }
    const out: Rect[] = [], seen = new Set<Rect>();
    for (let cx = Math.floor((box.x0 - reach) / CELL); cx <= Math.floor((box.x1 + reach) / CELL); cx++)
        for (let cz = Math.floor((box.z0 - reach) / CELL); cz <= Math.floor((box.z1 + reach) / CELL); cz++)
            for (const r of g.get(cx * 4096 + cz) ?? []) {
                if (seen.has(r)) continue; seen.add(r);
                if (r.x1 > box.x0 - reach && r.x0 < box.x1 + reach && r.z1 > box.z0 - reach && r.z0 < box.z1 + reach) out.push(r);
            }
    return out;
}
/** 2026-12-27, Paul: 人穿过木头了. Figures are laid out by hand and by herdSpots, and the things they stand among change from quest to
 *  quest, so a figure that was in the clear in one stage can end up inside a pile in the next. Before a world is handed to the scene,
 *  anyone standing on the ground inside a solid thing steps out of it by the shortest way — at most {@link STEP_CAP} cubits, after which
 *  the placement is wrong in the data and `tests/games/clearance.test.ts` says so. A carrier's path moves with it. */
export function standClear(figs: Fig[], solid: Box[]) {
    const live = figs.filter(f => f.kind && f.role !== 'fly');
    /* A figure on a terrace, a deck or a roof has its own floor, and what is in its way is what fills the height above that floor; the
       figures on one floor share a list, so a court of fifty does not sift the same two thousand boxes fifty times. During a moment
       the whole world is rebuilt on every frame (scene.ts applyMoment), so this runs at frame rate and has to be cheap. */
    const floors = new Map<number, Rect[]>();
    const rectsAt = (y: number) => { let r = floors.get(y); if (!r) { r = solidRects(solid, y); floors.set(y, r); } return r; };
    const hard0 = rectsAt(0), hard = hard0;
    for (const f of live) {
        const hard = f.y ? rectsAt(f.y) : hard0;
        const x0 = f.x, z0 = f.z;
        let box = walkOf(f).span;
        /* Everything within reach of where this figure could end up, not only of where it starts: `settle` looks as far as twenty
           cubits for clear ground, and a window of six let it settle inside a pile it had never been told about (2026-12-27). The
           list is gathered from a grid of the floor laid once, not by sifting every solid thing for every figure. */
        const near = gridNear(hard, box, 24);
        const worstOf = () => { let worst: { d: number; s: Rect; r: Rect } | undefined;
            for (const r of walkOf(f).rects) for (const s2 of near) { const d = bite(r, s2); if (d > SLACK && (!worst || d > worst.d)) worst = { d, s: s2, r }; }
            return worst; };
        for (let pass = 0; pass < 8 && near.length; pass++) {
            const worst = worstOf();
            if (!worst || !stepOut(f, worst.r, worst.s, x0, z0)) break;
            box = walkOf(f).span;
        }
        /* Pushed out of one thing and into the next, a figure can still be standing in something after eight steps: then it looks for the
           nearest clear ground outright, and a carrier whose walk still crosses something turns back short of it. */
        if (near.length && worstOf()) { shorten(f, near); if (worstOf()) { settle(f, near, x0, z0); shorten(f, near); } }
    }
    /* Two of the household standing in the same place read as one broad man, and two people closer than a pace read as a crowd of one.
       Either steps aside, but only onto ground that is clear of everything solid. */
    let parted = false;
    for (let pass = 0; pass < 5; pass++) {
        let moved = false;
        for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
            const a = live[i]!, b = live[j]!, pair = a.kind === 'person' && b.kind === 'person';
            /* Far apart is far apart: a centre to centre check before anything is measured, since a body is at most a few cubits
               across and only a carrier's walk is long (2026-12-27: this pass was most of a frame during a procession). */
            const dx0 = a.x - b.x, dz0 = a.z - b.z, reach = (a.role === 'carry' || b.role === 'carry') ? 44 : 14;
            if (dx0 * dx0 + dz0 * dz0 > reach * reach) continue;
            const gap = Math.hypot(a.x - b.x, a.z - b.z);
            let push: [number, number] | undefined;
            if (pair && gap < PACE) { const d = gap || .01, k = (PACE - gap + .15) / d; push = [(b.x - a.x) * k || PACE, (b.z - a.z) * k]; }
            else {
                const wa = walkOf(a, true), wb = walkOf(b, true);
                if (!bite(wa.span, wb.span)) continue;   // nowhere near one another: nothing to measure
                let worst: { d: number; a: Rect; b: Rect } | undefined;
                for (const r of wa.rects) for (const q of wb.rects) { const d = bite(r, q); if (d > SLACK && (!worst || d > worst.d)) worst = { d, a: r, b: q }; }
                if (!worst) continue;
                const r = worst.b, o = worst.a;
                push = ([[-(r.x1 - o.x0 + MARGIN), 0], [o.x1 - r.x0 + MARGIN, 0], [0, -(r.z1 - o.z0 + MARGIN)], [0, o.z1 - r.z0 + MARGIN]] as [number, number][])
                    .reduce((m, p) => Math.abs(p[0]) + Math.abs(p[1]) < Math.abs(m[0]) + Math.abs(m[1]) ? p : m);
            }
            moved = aside(b, push, hard, a, pass === 4) || aside(a, [-push[0], -push[1]], hard, b, pass === 4) || moved;
        }
        parted ||= moved;
        if (!moved) break;
    }
    /* Whoever is still inside a neighbour after five passes — a man who stepped back into the herd, a beast in a corner — looks for
       the nearest ground clear of both the solid things and every other body, in rings up to eight cubits out. A standing man is moved
       before a beast, and a scripted walker never (its path is the story's). */
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const a = live[i]!, b = live[j]!;
        const dx0 = a.x - b.x, dz0 = a.z - b.z, reach = (a.role === 'carry' || b.role === 'carry') ? 44 : 14;
        if (dx0 * dx0 + dz0 * dz0 > reach * reach) continue;
        if (!bite(walkOf(a, true).span, walkOf(b, true).span)) continue;
        if (!walkOf(a, true).rects.some(r => walkOf(b, true).rects.some(q => bite(r, q) > SLACK))) continue;
        const mover = [a, b].filter(f => f.role !== 'walk' && f.role !== 'carry').sort((p2, q2) => (p2.kind === 'person' ? 0 : 1) - (q2.kind === 'person' ? 0 : 1))[0];
        if (!mover) continue;
        const other = mover === a ? b : a, hard = mover.y ? solidRects(solid, mover.y) : hard0;
        const x0 = mover.x, z0 = mover.z, others = live.filter(f => f !== mover).map(f => walkOf(f, true));
        let done = false;
        for (let ring = 1; ring <= 8 && !done; ring++) for (let k = 0; k < 16 && !done; k++) {
            const dx = Math.cos(k * Math.PI / 8) * ring, dz = Math.sin(k * Math.PI / 8) * ring;
            mover.x = x0 + dx; mover.z = z0 + dz;
            const mine = walkOf(mover, false).rects, core = walkOf(mover, true).rects;
            if (mine.every(r => hard.every(s2 => bite(r, s2) <= SLACK)) && others.every(o => !bite(o.span, walkOf(mover, true).span) || core.every(r => o.rects.every(q2 => bite(r, q2) <= SLACK)))) {
                if (mover.path) { mover.path[0] += mover.x - x0; mover.path[1] += mover.z - z0; }
                done = true;
            }
        }
        if (!done) { mover.x = x0; mover.z = z0; }
        else parted = true;
        void other;
    }
    /* Parting a pair carries a load-bearer's walk with it, so a leg that now crosses something is clipped once more. */
    if (parted) for (const f of live) if (f.role === 'carry') {
        const hard = f.y ? solidRects(solid, f.y) : hard0;
        if (walkOf(f).rects.some(r => hard.some(s2 => bite(r, s2) > SLACK))) shorten(f, hard);
    }
}
/** Moves a figure by the given step, or by a half or a turn of it, and keeps the move only when it ends on ground clear of solids. */
function aside(f: Fig, push: [number, number], hard: Rect[], mate: Fig, wide = false): boolean {
    const x0 = f.x, z0 = f.z, pair = f.kind === 'person' && mate.kind === 'person';
    /* The straight step, the two sideways ones and a half step first; then, for a figure boxed in by what it is working on, the same
       distance tried all round the compass before it gives up (2026-12-27: two stonecutters stood in one place in s1.1 because the
       three straight ways out were all into the quarry ledges). */
    const len = Math.hypot(push[0], push[1]) || PACE;
    const ring: [number, number][] = [];
    /* The compass is only walked on the last pass: trying twenty-four ways out for every pair of eighty figures, five times over, cost
       more than the rest of the world put together (2026-12-27). */
    if (wide) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; for (const m of [1, 1.5]) ring.push([Math.cos(a) * len * m, Math.sin(a) * len * m]); }
    for (const [dx, dz] of [push, [push[1], -push[0]], [-push[1], push[0]], [push[0] / 2, push[1] / 2], ...ring] as [number, number][]) {
        if (Math.hypot(dx, dz) > (pair ? 4 : 7)) continue;   // an elephant is seven cubits long: parting two beasts is a longer step
        f.x = x0 + dx; f.z = z0 + dz;
        const room = !pair || Math.hypot(f.x - mate.x, f.z - mate.z) >= PACE;
        if (room && walkOf(f).rects.every(q => hard.every(s => bite(q, s) <= SLACK))) { if (f.path) { f.path[0] += dx; f.path[1] += dz; } return true; }
    }
    f.x = x0; f.z = z0;
    return false;
}
/** Laying out a world asks for the same figure's ground many times over; it is recomputed only when that figure has moved. */
const walkCache = new WeakMap<Fig, { key: string; rects: Rect[]; span: Rect }>(), coreCache = new WeakMap<Fig, { key: string; rects: Rect[]; span: Rect }>();
/** `core`: the body alone at life size, which is what two living things may not share; otherwise the whole figure at the size it is
 *  drawn, which is what may not be inside a solid thing. */
function walkOf(f: Fig, core = false) {
    const key = `${f.x},${f.z},${f.path?.[0]},${f.path?.[1]},${f.q},${f.role}`;
    const cache = core ? coreCache : walkCache;
    let c = cache.get(f);
    if (!c || c.key !== key) {
        const rects = rectsOf(f, core);
        c = { key, rects, span: { x0: Math.min(...rects.map(r => r.x0)), x1: Math.max(...rects.map(r => r.x1)), z0: Math.min(...rects.map(r => r.z0)), z1: Math.max(...rects.map(r => r.z1)) } };
        cache.set(f, c);
    }
    return c;
}
/** Where a figure's body falls over its whole walk, in the poses it takes: what must be clear of everything else. */
function rectsOf(f: Fig, core = false): Rect[] {
    const out: Rect[] = [];
    const poses = f.kind === 'person' ? [0, 1] : [0, 1, 2, 3];
    const stops: [number, number][] = [[f.x, f.z]];
    if (f.role === 'carry' && f.path) {
        /* figPose walks the leg a cubit at a time, so it is sampled a cubit at a time and at the same points, not on a divided line. */
        const len = Math.hypot(f.path[0] - f.x, f.path[1] - f.z) || 1, ux = (f.path[0] - f.x) / len, uz = (f.path[1] - f.z) / len;
        for (let p = 1; p <= Math.floor(len); p++) stops.push([f.x + ux * p, f.z + uz * p]);
    }
    for (const [x, z] of stops) for (const pose of poses) for (const q of f.role === 'carry' ? [1, 3] : [f.q ?? 0]) out.push(figRect(f, pose, q, x, z, core, core ? 1 : GROW));
    return out;
}
/** A carrier whose walk still crosses something solid turns back where it last stood clear: a shorter leg, never a walk through stone. */
function shorten(f: Fig, near: Rect[]) {
    if (f.role !== 'carry' || !f.path) return;
    /* figPose walks this leg a cubit at a time, so it is checked a cubit at a time, in both the poses and both the facings it takes. */
    const len = Math.hypot(f.path[0] - f.x, f.path[1] - f.z) || 1, n = Math.floor(len), ux = (f.path[0] - f.x) / len, uz = (f.path[1] - f.z) / len;
    const ok = (p: number) => [0, 1].every(pose => [1, 3].every(q => near.every(s => bite(figRect(f, pose, q, f.x + ux * p, f.z + uz * p), s) <= SLACK)));
    let last = 0;
    while (last < n && ok(last + 1)) last++;
    if (last < n) { f.path[0] = f.x + ux * last; f.path[1] = f.z + uz * last; }
}
/** When a figure is boxed in — pushed out of one stone into the next — it takes the nearest clear spot within a few cubits instead.
 *  Nothing is moved unless a clear spot is found, so a figure that belongs where it is stays and the clearance test reports it. */
function settle(f: Fig, near: Rect[], x0: number, z0: number) {
    /* A carrier is judged by where it stands: the leg it walks is clipped afterwards (see shorten), or no spot in a working quarry
       would ever be clear enough to move it to. */
    const here = (): Rect[] => f.role === 'carry' ? [0, 1].flatMap(pose => [1, 3].map(q => figRect(f, pose, q))) : rectsOf(f);
    const clear = (dx: number, dz: number) => { const sx = f.x, sz = f.z; f.x = x0 + dx; f.z = z0 + dz;
        const ok = here().every(r => near.every(s => bite(r, s) <= SLACK)); f.x = sx; f.z = sz; return ok; };
    const reach = f.role === 'graze' || f.role === 'stand' ? 20 : 10;   // a grazing beast wanders; a man at his work stays near it
    for (let ring = 1; ring <= reach; ring++) for (let a = 0; a < 16; a++) {
        const dx = Math.cos(a * Math.PI / 8) * ring, dz = Math.sin(a * Math.PI / 8) * ring;
        if (clear(dx, dz)) { const ddx = x0 + dx - f.x, ddz = z0 + dz - f.z; f.x += ddx; f.z += ddz; if (f.path) { f.path[0] += ddx; f.path[1] += ddz; } return; }
    }
}
/** Steps a figure the shortest way out of what it is standing in, carrying its path with it. False when that would be a stride, not a step. */
function stepOut(f: Fig, r: Rect, s: Rect, x0: number, z0: number, cap = STEP_CAP): boolean {
    const outs: [number, number][] = [[-(r.x1 - s.x0 + MARGIN), 0], [s.x1 - r.x0 + MARGIN, 0], [0, -(r.z1 - s.z0 + MARGIN)], [0, s.z1 - r.z0 + MARGIN]];
    const [dx, dz] = outs.reduce((m, o) => Math.abs(o[0]) + Math.abs(o[1]) < Math.abs(m[0]) + Math.abs(m[1]) ? o : m);
    if (Math.hypot(f.x + dx - x0, f.z + dz - z0) > cap) return false;
    f.x += dx; f.z += dz;
    if (f.path) { f.path[0] += dx; f.path[1] += dz; }
    return true;
}
