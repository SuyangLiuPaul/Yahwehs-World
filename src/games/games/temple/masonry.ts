import type { Box } from '../../core/contracts.ts';
/** Pixel craft for the temple: dressed stone laid in running bond, cedar boards and beam-ends, carved gold relief.
 *  The engine paints flat ramps, so material comes from the box list: a core, and blocks a hair proud of it that meet edge to edge.
 *  B4R4 item 5 (R3-P1-4): dressed stone is even (1 Kgs 6:7). A face holds two tones only, one ramp step apart (the base tone and, on at most 30 %
 *  of the blocks, the step above it); blocks spread over four tones read as camouflage. Course lines and joints are not geometry: a block's key
 *  (`@m<n>`, engine/mesh.ts) makes the first pass draw them one texel wide where the zoom allows. Everything is deterministic from its position. */
const hash = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
export type Opening = [number, number, number, number]; // along0, along1, y0, y1
interface WallOpts { course?: number; tone?: string; openings?: Opening[]; seed?: number; proud?: number; lengths?: number[]; /** a low wall whose courses are counted (the court's three): the tone goes by course, not by block */ byCourse?: boolean; /** dress the -z (or -x) face instead: the face a camera on that side sees (B4R3 item 7) */ back?: boolean }
/** Share of the blocks of a wall that take the second tone (the rule allows 30 %; a hash is not exact, so the threshold stands under it). */
export const SECOND_TONE = .24;
/** The two keys of a wall's blocks: the face's base tone and one step above it. */
export const blockKeys = (tone: string): [string, string] => [`${tone}@m0`, `${tone}@m1`];
/** Free intervals of [a0, a1] once the openings that cover height `y` are cut out. */
function free(a0: number, a1: number, openings: Opening[], y0: number, y1: number): [number, number][] {
    const cuts = openings.filter(o => o[2] < y1 - 1e-6 && o[3] > y0 + 1e-6).map(o => [Math.max(a0, o[0]), Math.min(a1, o[1])] as [number, number]).filter(c => c[1] > c[0]).sort((p, q) => p[0] - q[0]);
    const out: [number, number][] = []; let at = a0;
    for (const [s, e] of cuts) { if (s > at + 1e-6) out.push([at, s]); at = Math.max(at, e); }
    if (a1 > at + 1e-6) out.push([at, a1]);
    return out;
}
/** A wall of cut stone. axis 'x' runs along x at z = `at` with its visible face towards +z; axis 'z' runs along z at x = `at`, face towards +x.
 *  The core is `depth` thick; blocks sit on the visible face (with `back`, on the opposite one: the wall as a camera on the other side sees it). */
export function ashlarWall(out: Box[], axis: 'x' | 'z', a0: number, a1: number, y0: number, y1: number, at: number, depth: number, o: WallOpts = {}) {
    const course = o.course ?? 1.5, tone = o.tone ?? 'ashlar', openings = o.openings ?? [], seed = o.seed ?? 0, proud = o.proud ?? .14, lens = o.lengths ?? [3, 4, 5, 3.5, 4.5];
    const box = (a: number, y: number, l: number, h: number, d0: number, d: number, k: string) => out.push(axis === 'x' ? [a, y, at + d0, l, h, d, k] : [at + d0, y, a, d, h, l, k]);
    // mortar core, cut at every opening edge
    const ys = [...new Set([y0, y1, ...openings.flatMap(o2 => [o2[2], o2[3]]).filter(y => y > y0 && y < y1)])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < ys.length; i++) for (const [s, e] of free(a0, a1, openings, ys[i]!, ys[i + 1]!)) box(s, ys[i]!, e - s, ys[i + 1]! - ys[i]!, 0, depth, tone);   /* the core is the wall's own tone: its top and its reveals are no more than a step from the blocks */
    let row = 0, under: number[] = [];
    for (let y = y0; y < y1 - 1e-6; y += course, row++) {
        const joints: number[] = [];
        const h = Math.min(course, y1 - y);
        // running bond: every other course starts half a block (2 cubits) further back, with a small jitter so that long walls do not line up in columns
        let x = a0 - (row % 2 ? 2 : 0) - hash(row, seed) * .8 - .1;
        const [base, second] = blockKeys(tone);
        for (let i = 0; x < a1; i++) {
            // a joint never stands on the joint under it: of the lengths, the first (from a hashed start) whose end is a cubit clear of every joint below
            const first = Math.floor(hash(row * 7 + i, seed + 3) * lens.length), clear = (l: number) => under.every(j => Math.abs(j - (x + l)) >= 1);
            const len = [...lens.slice(first), ...lens.slice(0, first)].find(clear) ?? lens[first]!, s = Math.max(a0, x), e = Math.min(a1, x + len);
            joints.push(x + len);
            const key = o.byCourse ? (row % 2 ? second : base) : hash(row + i * 3.1, seed + 9) < SECOND_TONE ? second : base;
            // B4R3 item 9 (R2-P2-2 a): blocks meet. The .12-cubit mortar gaps and the .1 seams were under a texel wide at every zoom the game uses, so
            // they drew as dotted lines, dark in light and light in shadow. A joint is now the meeting of two blocks, seen where their tones differ.
            if (e - s > 1e-6) for (const [fs, fe] of free(s, e, openings, y, y + h)) if (fe - fs > 1e-6) box(fs, y, fe - fs, h, o.back ? -proud + .001 : depth - .001, proud, key);
            x += len;
        }
        under = joints;
    }
}
/** Cedar boards laid side by side: board rows alternate two tones and each ends in a darker joint. */
export function cedarBoards(out: Box[], x0: number, z0: number, w: number, d: number, y: number, thick: number, along: 'x' | 'z', gold = false, step = 1.5) {
    const base = gold ? 'gold' : 'cedar';
    for (let i = 0; i * step < (along === 'x' ? d : w) - 1e-6; i++) {
        const l = Math.min(step, (along === 'x' ? d : w) - i * step), key = i % 2 ? `${base}@-1` : base;
        out.push(along === 'x' ? [x0, y, z0 + i * step, w, thick, l, key] : [x0 + i * step, y, z0, l, thick, d, key]);
    }
}
/** Round beam-ends along a wall top: a row of cedar heads. */
export function beamEnds(out: Box[], axis: 'x' | 'z', a0: number, a1: number, at: number, y: number, every = 2, size = .7, key = 'cedar@-1') {
    for (let a = a0 + every / 2; a < a1; a += every) out.push(axis === 'x' ? [a - size / 2, y, at, size, size, .5, key] : [at, y, a - size / 2, .5, size, size, key]);
}
/** A cedar-framed opening (lintel, sill, two jambs) around a window or door on a +z or +x face. */
export function frame(out: Box[], axis: 'x' | 'z', a0: number, a1: number, y0: number, y1: number, at: number, key = 'cedar', t = .45, d = .3) {
    const b = (a: number, y: number, l: number, h: number) => out.push(axis === 'x' ? [a, y, at, l, h, d, key] : [at, y, a, d, h, l, key]);
    b(a0 - t, y1, a1 - a0 + 2 * t, t); b(a0 - t, y0 - t * .8, a1 - a0 + 2 * t, t * .8); b(a0 - t, y0, t, y1 - y0); b(a1, y0, t, y1 - y0);
}
/** Carved relief on a lined wall (1 Kgs 6:18, 29): rows of open flowers and palm trees. `palm` alternates with `flower`.
 *  B4R3 item 11 (R2-P2-17): the carving is ONE tone, a single ramp step from its ground (on a wall overlaid with gold: `gold` on `gold@-1`), so the
 *  furniture and the people in the room stand out against the wall. The open flower is a square of petals round its heart; it was drawn as two
 *  crossed bars, which read as a cross on the wall of the house. */
export function carving(out: Box[], axis: 'x' | 'z', a0: number, a1: number, y0: number, y1: number, at: number, gold: boolean, lit = true) {
    // `lit`: the wall's seen face is the one toward the sun. A face away from it is drawn a ramp step lower, so its gold keys are one step up:
    // on either wall the ground shows as the same quiet step and the carving as the step above it (and no gold wall falls to the brown step).
    const key = gold ? (lit ? 'gold' : 'gold@1') : 'cedar@1', heart = gold ? (lit ? 'gold@-1' : 'gold') : 'cedar';
    const b = (a: number, y: number, l: number, h: number, dd: number, k: string) => out.push(axis === 'x' ? [a, y, at, l, h, dd, k] : [at, y, a, dd, h, l, k]);
    for (let a = a0 + 1.2, i = 0; a < a1 - 1; a += 2.4, i++) for (let y = y0 + 1.2, j = 0; y < y1 - 1; y += 3.6, j++) {
        if ((i + j) % 2) { // palm: a short stem under a full round crown (a thin bar across a stem with a tip above it read as a cross)
            b(a - .15, y, .3, 1.1, .16, key); b(a - .5, y + 1.1, 1, .3, .16, key); b(a - .7, y + 1.4, 1.4, .6, .16, key); b(a - .5, y + 2, 1, .3, .16, key);
        } else { // open flower: a square of petals with its heart in the wall's own tone
            b(a - .5, y + .2, 1, 1, .16, key); b(a - .17, y + .53, .34, .34, .2, heart);
        }
    }
}
/** A row of terraced fields or a hill: stacked, shrinking slabs in earth tones with a scatter of tufts. */
export function terrace(out: Box[], x0: number, z0: number, x1: number, z1: number, steps: number, rise: number, inset: number, keys: string[]) {
    for (let i = 0; i < steps; i++) {
        const a = x0 + i * inset, b = z0 + i * inset, c = x1 - i * inset, d = z1 - i * inset;
        if (c - a < 2 || d - b < 2) break;
        out.push([a, i * rise, b, c - a, rise, d - b, keys[i % keys.length]!]);
    }
}
export { hash as chance };
