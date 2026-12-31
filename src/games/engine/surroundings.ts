import { Dress, rng } from './props.ts';
import type { Box } from '../core/contracts.ts';

/** The country beyond the building site (2026-12-27, Paul, pinching out on his phone: zoom out 外面就是一片地了 — outside it is just
 *  one flat field). Each game is given the land the story puts it in, out to about twice the site, in tones stepped down with distance
 *  so that the far edge settles towards the horizon instead of ending at a line. Everything here is scenery: no measure and no place in
 *  it is taken from the text, and none of it is ever a quest's subject. It is built once with the rest of the props, so it costs the
 *  frame nothing close in, where none of it is in view. */
/** One tone of a palette key, stepped for distance: the further off, the paler, down to the step below for a hill's own foot. */
const far = (key: string, step: number) => { const n = Math.max(-2, Math.min(2, Math.round(step))); return n === 0 ? key : `${key}@${n}`; };
/** The camera looks from +x and +z, so what the eye reads as across the screen is (x - z) and what it reads as distance is (x + z).
 *  Scenery laid out in a square of world coordinates piles into two corners and leaves the top and bottom of the picture bare; laid out
 *  in these, it fills the picture. `u` runs across the view, `v` away from the viewer (negative) and towards them (positive). */
const iso = (u: number, v: number): [number, number] => [v + u, v - u];

/** A hill: slabs of unequal length that narrow, rise and stand further back as they go, so the near face is a slope, the summit a broken
 *  line, and the whole a landform rather than a stack of lids. `along` is the way it runs. */
function ridge(d: Dress, x: number, z: number, len: number, wide: number, h: number, key: string, haze: number, along: 'x' | 'z' = 'x', seed = 1) {
    const r = rng(seed * 97 + Math.round(Math.abs(x) + Math.abs(z))), tiers = 10;
    /* A hill, not a stack of slabs (2026-12-28, Paul: the near hills read as broken boxes). Ten shallow steps instead of six deep
       ones; each step's length falls away on a curve, so the shoulders round off rather than cutting square; the crown is lit and
       the foot is in shade; a spur at the end of a step and a few trees and bushes on the slope break the straight edge. */
    for (let i = 0; i < tiers; i++) {
        const t = i / (tiers - 1), arc = Math.cos(t * Math.PI / 2) ** .7;   // one at the foot, nothing at the crown
        const top = h * (t ** .72) + h / tiers, parts = i < 3 ? 4 : i < 6 ? 3 : i < 8 ? 2 : 1;
        const lit = haze + (t > .62 ? 1 : t < .22 ? -1 : 0);
        for (let p = 0; p < parts; p++) {
            const span = len * arc, l = span / parts * (.82 + r() * .4), w = wide * arc * (.74 + r() * .36);
            const off = (p - (parts - 1) / 2) * span / parts + (r() - .5) * span * .1;
            const back = -wide * t * .4 + (r() - .5) * wide * .16;
            const cx = along === 'x' ? x + off : x + back, cz = along === 'x' ? z + back : z + off;
            const [bw, bd] = along === 'x' ? [l, w] : [w, l];
            const step = lit + (r() < .3 ? (r() < .5 ? -1 : 1) : 0);   // the slope is not one flat tone
            /* Each step stands on the ground and rises to its own height, so a hill is one mass with a stepped face; slabs hung at
               their own height left daylight under the upper ones, which showed as tiles floating over the plain (2026-12-27). */
            d.put([[-bw / 2, 0, -bd / 2, bw, top, bd, far(key, step)]], cx, cz);
            if (i > 0 && i < tiers - 1 && r() < .6) {   // a spur off the end of the step, so the outline is ragged
                const sl = l * (.2 + r() * .22), sw = w * (.5 + r() * .3), sy = top - h / tiers * (.5 + r() * .7);
                const sx = off + (r() < .5 ? -1 : 1) * (l + sl) / 2, sb = back + (r() - .5) * wide * .2;
                const [qx, qz] = along === 'x' ? [x + sx, z + sb] : [x + sb, z + sx];
                const [qw, qd] = along === 'x' ? [sl, sw] : [sw, sl];
                d.put([[-qw / 2, 0, -qd / 2, qw, Math.max(h / tiers, sy), qd, far(key, step - 1)]], qx, qz);
            }
        }
    }
    /* Something living on the slope gives the hill its size, and its edge stops being a straight line. */
    const near = haze <= 1, n = near ? 9 : 4;
    for (let i = 0; i < n; i++) {
        const a = (r() - .5) * len * .9, b = (r() - .5) * wide * .7 - wide * .1;
        const [tx, tz] = along === 'x' ? [x + a, z + b] : [x + b, z + a];
        const sz = d.shoreSize ? d.shoreSize(tx, tz) : 1;
        if (!sz) continue;
        if (r() < (near ? .62 : .4)) d.tree(tx, tz, (6 + r() * 5) * sz, r() < .5);
        else d.bush(tx, tz, (1.8 + r() * 2.2) * sz);
    }
}
/** A stand of trees, thinning outwards. */
function grove(d: Dress, r: () => number, cx: number, cz: number, rad: number, n: number, conifer = false, size = 1) {
    for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, u = Math.sqrt(r());
        d.tree(cx + Math.cos(a) * rad * u * 1.3, cz + Math.sin(a) * rad * u * .8, (7 + r() * 6) * size, conifer && r() < .6);
    }
}
/** The ark stands on an island: the drawn ground ends at its shore and the plain beyond it is painted on the backdrop. A tree or a
 *  rock out there has no ground of its own under it, so anything standing past the shore is drawn small, as distance, and nothing is
 *  allowed to straddle the shore itself, where the ground dissolves texel by texel (2026-12-28: they read as stickers on the plain). */
/* No range stands in the near ground (2026-12-28, main: the near hills read as broken boxes at the ark's finish). A hill is built of
   boxes with square footprints, and seen from above, close and large, it reads as a plinth however it is shaped or shaded; lowering
   them to swells only made the plinths flatter. What the eye reads as country near the camera is what is already there and already
   works: grass, trees, stones, bushes, a track and water. So the ranges keep to the far side, where haze, distance and the horizon
   carry them, and the near ground is dressed instead. Mind which side that is: iso(u, v) puts the larger v NEAREST the camera, so a
   range at v = 300 is in the viewer's lap and one at v = -300 is on the skyline. Every range now has v < 0. */
const ARK_SHORE: [number, number, number, number] = [-220, -92, 220, 113];
const ashore = (x: number, z: number) => Math.max(ARK_SHORE[0] - x, x - ARK_SHORE[2], ARK_SHORE[1] - z, z - ARK_SHORE[3]);
const arkSize = (x: number, z: number) => { const c = ashore(x, z); return c < -4 ? 1 : c < 26 ? 0 : .5; };
/** Flat-roofed houses in a huddle, as they are drawn on the temple's own west side. */
function town(d: Dress, r: () => number, cx: number, cz: number, rad: number, n: number, haze: number) {
    for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, u = Math.sqrt(r()), x = cx + Math.cos(a) * rad * u * 1.4, z = cz + Math.sin(a) * rad * u * .8;
        const w = 5 + r() * 4, dp = 4 + r() * 3, h = 3.5 + r() * 2.5;
        const tone = ['tentB', 'stoneL', 'tent'][Math.floor(r() * 3)]!, cap = tone === 'stoneL' ? 'stone' : 'tentB';
        d.put([[0, 0, 0, w, h, dp, far(tone, haze)], [-.3, h, -.3, w + .6, .5, dp + .6, far(cap, haze)]], x, z);
    }
}
/** A river, a track or a dry wadi: a band of flat boxes along a line of points. */
function band(d: Dress, pts: [number, number][], width: number, key: string, y = .04) {
    for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 9));
        for (let s = 0; s < n; s++) {
            const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n, w = width * (.85 + (s % 3) * .1);
            d.put([[-w / 2, 0, -w / 2, w + Math.abs(bx - ax) / n, .18, w + Math.abs(bz - az) / n, key]], x, z, y);
        }
    }
}
/** Outside the ark's island: wooded hills close the view, a river runs down to them, and tracks leave east and west. */
function arkCountry(d: Dress) {
    const r = rng(907);
    d.shoreSize = arkSize;
    band(d, [[196, -40], [232, 2], [250, 60], [262, 130]], 9, 'blue');
    band(d, [[-160, 20], [-214, 36], [-262, 74]], 5.5, 'hide@1');
    band(d, [[138, 53], [190, 74], [250, 96]], 5, 'hide@1');
    const ranges: [number, number, number, number, number, string, number][] = [
        [-120, -200, 150, 38, 46, 'leaf', 2], [20, -260, 200, 42, 58, 'leaf', 2], [150, -190, 140, 34, 40, 'leaf', 1],
        [-230, -150, 130, 36, 34, 'bush', 2], [230, -140, 120, 32, 30, 'leaf', 2]];
    for (const [u, v, l, w, h, k, hz] of ranges) { const [x, z] = iso(u, v); ridge(d, x, z, l, w, h, k, hz, 'x', Math.round(u + v)); }
    const groves: [number, number, number, number][] = [[-150, -140, 32, 13], [-30, -170, 34, 14], [110, -150, 30, 12], [185, -90, 26, 10],
        [-185, -70, 26, 10], [-160, 150, 30, 12], [-20, 185, 32, 13], [120, 160, 28, 11], [190, 95, 24, 9], [-195, 70, 24, 9],
        [-120, 130, 26, 11], [60, 150, 28, 12], [170, 190, 30, 12], [-60, 230, 34, 14], [120, 265, 32, 13], [-180, 210, 30, 12]];
    for (const [u, v, rad, n] of groves) { const [x, z] = iso(u, v); const sz = arkSize(x, z); if (sz) grove(d, r, x, z, rad, n, v < 0, sz); }
    const out = (x: number, z: number) => !(x > -190 && x < 190 && z > -60 && z < 80);
    for (let i = 0; i < 150; i++) { const [x, z] = iso((r() - .5) * 460, (r() - .5) * 620); const sz = arkSize(x, z); if (out(x, z) && sz) d.rock(x, z, (1.6 + r() * 2.6) * sz); }
    for (let i = 0; i < 70; i++) { const [x, z] = iso((r() - .5) * 460, (r() - .5) * 620); const sz = arkSize(x, z); if (out(x, z) && sz) d.bush(x, z, (1.4 + r() * 1.8) * sz); }
}
/** Outside the tabernacle's court: the camp stands about it, three companies to a side as Num 2 sets the tribes, with the wilderness
 *  and the mountain the people are camped before (Exod 19:2) beyond. No tribe is named and no standard drawn — the text gives names and
 *  numbers, not the look of a tent — and nothing whatever stands over the camp. */
function tabernacleCamp(d: Dress) {
    const r = rng(311);
    const sides: [number, number, number, number][] = [[0, -104, 1, 0], [0, 104, 1, 0], [-146, 0, 0, 1], [146, 0, 0, 1]];
    for (const [cx, cz, ax, az] of sides) for (const k of [-1, 0, 1]) {
        const gx = cx + ax * k * 66, gz = cz + az * k * 48;
        for (let i = 0; i < 7; i++) {
            const x = gx + (r() - .5) * 46, z = gz + (r() - .5) * 26, w = 7 + r() * 3, h = 3.4 + r() * 1.4;
            /* One tone for the tent and its eave: a pale cap over a hazed body read as a plate hanging over the sand (2026-12-27). */
            d.put([[-w / 2, 0, -w * .35, w, h, w * .7, far('goatHair', 1)], [-w / 2 - .5, h - .5, -w * .35 - .4, w + 1, .6, w * .7 + .8, far('goatHair', 2)]], x, z);
        }
    }
    const ranges: [number, number, number, number, number, number][] = [[-40, -300, 230, 62, 86, 2], [150, -210, 150, 44, 48, 2],
        [-180, -190, 130, 40, 42, 1], [-250, -120, 130, 38, 32, 2], [250, -110, 120, 34, 28, 2]];
    for (const [u, v, l, w, h, hz] of ranges) { const [x, z] = iso(u, v); ridge(d, x, z, l, w, h, 'stone', hz, 'x', Math.round(u + v * 2)); }
    band(d, [[-170, 60], [-90, 80], [10, 92], [120, 104]], 7, 'hide@1');
    const out = (x: number, z: number) => Math.abs(x) > 86 || Math.abs(z) > 64;
    for (let i = 0; i < 190; i++) { const [x, z] = iso((r() - .5) * 480, (r() - .5) * 640); if (out(x, z)) d.rock(x, z, 1.4 + r() * 2.8); }
    for (let i = 0; i < 46; i++) { const [x, z] = iso((r() - .5) * 480, (r() - .5) * 640); if (out(x, z)) d.bush(x, z, 1.2 + r() * 1.6); }
    for (const [u, v, rad, n] of [[-120, 120, 16, 5], [140, -70, 14, 4]] as [number, number, number, number][]) { const [x, z] = iso(u, v); grove(d, r, x, z, rad, n); }
}
/** Outside the temple's court: ridges close the view on every side, two valleys fall away east and west, houses stand on the slopes to
 *  the south, and olives grow on the far ones. Scenery, not a map. */
function templeHills(d: Dress) {
    const r = rng(523);
    const ranges: [number, number, number, number, number, string, number][] = [
        [-30, -260, 250, 58, 72, 'stone', 2], [160, -190, 150, 44, 48, 'stone', 2], [-190, -170, 130, 40, 42, 'stone', 1],
        [-260, -130, 140, 40, 36, 'stone', 2], [260, -120, 130, 36, 32, 'stone', 2]];
    for (const [u, v, l, w, h, k, hz] of ranges) { const [x, z] = iso(u, v); ridge(d, x, z, l, w, h, k, hz, 'x', Math.round(u * 3 + v)); }
    band(d, [[150, -120], [140, -30], [134, 40], [150, 130]], 11, 'hide@-1');
    band(d, [[-108, -130], [-116, -40], [-110, 60], [-96, 140]], 9, 'hide@-1');
    for (const [u, v, rad, n, hz] of [[-90, 90, 34, 22, 1], [20, 150, 40, 18, 1], [140, 120, 34, 14, 2], [-170, 40, 28, 12, 2]] as [number, number, number, number, number][]) {
        const [x, z] = iso(u, v); town(d, r, x, z, rad, n, hz);
    }
        /* No tree of this country stands west of the dressing yard and south of it (tests/games/b4r3-framing.test.ts): nothing may come
       between the camera and the quarry at s1.2, and none of them is a tall conifer in the strip before the Sea (b4r3-scene.test.ts). */
    for (const [u, v, rad, n] of [[150, -40, 26, 12], [120, 90, 24, 10], [185, -110, 24, 10], [-80, 230, 26, 11], [-165, -150, 24, 9]] as [number, number, number, number][]) {
        const [x, z] = iso(u, v); grove(d, r, x, z, rad, n);
    }
    const out = (x: number, z: number) => !(x > -96 && x < 116 && z > -84 && z < 84);
    for (let i = 0; i < 150; i++) { const [x, z] = iso((r() - .5) * 460, (r() - .5) * 620); if (out(x, z)) d.rock(x, z, 1.8 + r() * 2.6); }
    for (let i = 0; i < 70; i++) { const [x, z] = iso((r() - .5) * 460, (r() - .5) * 620); if (out(x, z)) d.bush(x, z, 1.3 + r() * 1.7); }
}
/** The country never changes within a game, so it is laid out once and the same boxes are handed to every world after that: during a
 *  moment the world is rebuilt on every frame (scene.ts applyMoment), and nothing that is always the same should be built there. */
const laid = new Map<string, Box[]>();
/** The country round a game's site. It is never a quest's subject and nobody ever walks in it, so it is kept apart from the props:
 *  the scene draws it in a mesh of its own, built once, and neither the clearance nor a tap ever has to look at it. */
export function surroundings(game: string) {
    let boxes = laid.get(game);
    if (!boxes) {
        const own = new Dress();
        if (game === 'ark') arkCountry(own);
        else if (game === 'tabernacle') tabernacleCamp(own);
        else templeHills(own);
        boxes = own.boxes;
        laid.set(game, boxes);
    }
    return boxes;
}
export const __test = { ridge, grove, town, band };
