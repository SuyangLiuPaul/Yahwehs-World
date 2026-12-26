import * as T from 'three';
import type { FurnishingKind } from '../tabernacle/world.ts';
import type { Box } from '../../core/contracts.ts';
import { buildPillar, buildLaver } from '../../../structures/temple-parts.ts';
import { furnishingBoxes } from '../tabernacle/parts.ts';


export type TemplePart = 'pillar' | 'sea' | 'laver' | 'cherub' | 'ox';
const cache = new Map<TemplePart, Box[]>();
/** Measured builders are called unchanged in cubits. Axis-aligned mesh bounds retain the builder's
 * measured envelopes and individual ornaments, with much less geometry than surface voxels.
 * Curved lathe/shaft surfaces use horizontal strips rather than a filled bounding box. */
export function templePart(kind: TemplePart): Box[] {
    const hit = cache.get(kind); if (hit) return hit;
    // Anatomy has no stated dimensions. Keep the game's hand-built silhouette out of
    // quarter-cubit compaction: at 2.6x that grid welded the feet and erased the horns.
    if (kind === 'ox') { const boxes = bronzeOx(); cache.set(kind, boxes); return boxes; }
    if (kind === 'sea') { const boxes = seaBoxes(); cache.set(kind, boxes); return boxes; }
    if (kind === 'cherub') { const boxes = cherubBoxes(); cache.set(kind, boxes); return boxes; }
    const mat = new T.MeshBasicMaterial();
    const root = kind === 'pillar' ? buildPillar({ cubit: 1, height: 18, girth: 12, capital: 5, pomegranates: 0, lily: 'blades' }, mat).group
        : buildLaver(1, mat, mat);
    const colour = 'bronze';
    let boxes: Box[];
    {
        boxes = []; root.updateMatrixWorld(true);
        root.traverse(o => {
            if (!(o instanceof T.Mesh)) return;
            const pos = o.geometry.getAttribute('position'), bounds = new T.Box3().setFromBufferAttribute(pos);
            if (o.geometry.type === 'LatheGeometry' || o.geometry.type === 'CylinderGeometry') {
                // Read the profile from the unchanged builder; 1/4-cubit rings retain the hollow bowl.
                const cylinder = (o.geometry as T.CylinderGeometry).parameters;
                const profile = o.geometry.type === 'LatheGeometry' ? (o.geometry as T.LatheGeometry).parameters.points : [new T.Vector2(0, -cylinder.height / 2), new T.Vector2(cylinder.radiusBottom, -cylinder.height / 2), new T.Vector2(cylinder.radiusTop, cylinder.height / 2), new T.Vector2(0, cylinder.height / 2)];
                const low = bounds.min.y, high = bounds.max.y;
                for (let y = low; y < high; y += .25) {
                    const h = Math.min(.25, high - y), mid = y + h / 2, radii: number[] = [];
                    for (let i = 1; i < profile.length; i++) {
                        const a = profile[i - 1]!, b = profile[i]!;
                        if (mid >= Math.min(a.y, b.y) && mid <= Math.max(a.y, b.y) && a.y !== b.y) radii.push(a.x + (b.x - a.x) * (mid - a.y) / (b.y - a.y));
                    }
                    if (!radii.length) continue;
                    // A cast cylinder (the pillar shafts) is solid: its profile has one wall radius, which must not read as a hollow with a paper-thin wall.
                    const outer = Math.max(...radii), inner = o.geometry.type === 'CylinderGeometry' ? 0 : Math.min(...radii);
                    for (let z = -outer; z < outer; z += .25) {
                        const zz = z + .125, edge = Math.sqrt(Math.max(0, outer * outer - zz * zz));
                        const hole = Math.sqrt(Math.max(0, inner * inner - zz * zz));
                        for (const [a, b] of hole > .125 ? [[-edge, -hole], [hole, edge]] : [[-edge, edge]]) {
                            if (b! - a! <= .01) continue;
                            const bb = new T.Box3(new T.Vector3(a, y, z), new T.Vector3(b, y + h, z + .25)).applyMatrix4(o.matrixWorld);
                            const s = bb.getSize(new T.Vector3()); boxes.push([bb.min.x, bb.min.y, bb.min.z, s.x, s.y, s.z, colour]);
                        }
                    }
                }
            } else {
                // Tiny cast decorations remain distinct, but round to an eighth cubit.
                bounds.applyMatrix4(o.matrixWorld); const size = bounds.getSize(new T.Vector3());
                boxes.push([bounds.min.x, bounds.min.y, bounds.min.z, Math.max(.125, size.x), Math.max(.125, size.y), Math.max(.125, size.z), colour]);
            }
        });
        const gs = new Set<T.BufferGeometry>(); root.traverse(o => { if (o instanceof T.Mesh) gs.add(o.geometry); }); gs.forEach(g => g.dispose()); mat.dispose();
    }
    // B4R2: the pillar's capital is drawn round (the bounds of the builder's lily-work made it a stack of square blocks at the s4.3 zoom).
    if (kind === 'pillar') boxes = boxes.filter(b => b[1] + b[4] <= 18.01);
    boxes = compactBoxes(boxes, (x, y, z, k) => grain(kind, x, y, z, k));
    if (kind === 'pillar') boxes.push(...capitalBoxes());
    cache.set(kind, boxes); return boxes;
}
/** The capital of 1 Kgs 7:16-20, five cubits high on the 18-cubit shaft: a neck, the bowl ("belly", 7:20) and the lily-work flaring above it (7:19).
 *  The text gives no profile; the radii are the walk builder's envelope (belly 2.25, lily 2.5). Rings of quarter-cubit cells, runs of at most two
 *  along x, each toned by its own angle on the true circle (cast metal, `@f<n>`; the scene adds the axis). */
export const CAPITAL_PROFILE: [number, number, number][] = [   // height above the shaft, radius, tone
    [0, 2, -1], [.25, 2, -1], [.5, 2.05, -1], [.75, 2.15, 0], [1, 2.22, 0], [1.25, 2.25, 0], [1.5, 2.25, 0], [1.75, 2.25, 0], [2, 2.25, 0], [2.25, 2.25, 0], [2.5, 2.22, 0], [2.75, 2.15, 0],
    [3, 2.1, -1], [3.25, 2.15, 0], [3.5, 2.25, 0], [3.75, 2.35, 0], [4, 2.42, 0], [4.25, 2.47, 0], [4.5, 2.5, 0], [4.75, 2.5, 0]];
function capitalBoxes(): Box[] {
    const out: Box[] = [], c = .25;
    // consecutive rows of one radius and tone are one layer; each quarter-cubit row of a layer is two half chords, so each end takes the tone of its own side
    for (let n = 0; n < CAPITAL_PROFILE.length;) {
        const [h, outer, tone] = CAPITAL_PROFILE[n]!; let m = n + 1;
        while (m < CAPITAL_PROFILE.length && CAPITAL_PROFILE[m]![1] === outer && CAPITAL_PROFILE[m]![2] === tone) m++;
        const high = (m - n) * .25, key = `bronze@f${tone}`;
        for (let z = -Math.ceil(outer / c) * c; z < outer - 1e-6; z += c) {
            const e = Math.round(Math.sqrt(Math.max(0, outer * outer - (z + c / 2) ** 2)) * 8) / 8; if (e < .12) continue;
            out.push([-e, 18 + h, z, e, high, c, key], [0, 18 + h, z, e, high, c, key]);
        }
        n = m;
    }
    // The net over the belly (7:17-18), a lattice of cast cord, and the lily's twelve petals (7:19): each petal a rib that leans out with the flare and ends in a point.
    // Without them the capital was a plain drum at the zoom of the pomegranate quest (2026-12-22).
    const at = (h: number) => CAPITAL_PROFILE[Math.min(CAPITAL_PROFILE.length - 1, Math.floor(h / .25))]![1];
    const stud = (h: number, a: number, s: number, high: number, key: string, proud = .02) => { const r = at(h) + proud; out.push([Math.cos(a) * r - s / 2, 18 + h, Math.sin(a) * r - s / 2, s, high, s, key]); };
    for (let k = 0; k < 24; k++) for (let i = 0; i < 4; i++) stud(.75 + i * .5, (k + i % 2 / 2) / 24 * Math.PI * 2, .17, .25, 'bronze@f-1');
    for (let k = 0; k < 12; k++) for (let i = 0; i < 6; i++) stud(3.25 + i * .25, k / 12 * Math.PI * 2, i === 5 ? .2 : .36, .25, 'bronze@f1', .04);
    return out;
}

/** B4R4 item 4 (R3-P1-2): the cast ox. +x forward, feet at zero. The text gives no size or form (1 Kgs 7:25 says only that the Sea stood on twelve
 *  oxen, their hindquarters inward); the proportions are the review's. Sizes are in cubits as the scene draws them (the part is scaled by OX_SCALE):
 *    body  2.6 long, 1.0 wide, 1.2 high, on legs 1.0 high: its back at 2.2 (the cup stands on it), its belly at 1.0;
 *    legs  four posts .3 square, set in .2 from the body's ends;
 *    neck  .6 long, rising from the chest to above the back line;
 *    head  carried high, clear of the back and of the cup: a skull .6 long and .72 wide, its top at 2.8, a narrower muzzle .4 long set low on it,
 *          an ear on each side and a dark eye;
 *    horns two, each a short arm out from the crown and an upright tip, .3 wider than the skull on each side, in the brightest step.
 *  2026-12-22: the head was one cube, the height and width of the body, carried UNDER the back line, with horns one texel wide: in the picture each
 *  ox read as a sawn log. What tells an ox from a beam at five texels to the cubit is a head above the back and horns wider than the head.
 *  Tones (`@b<n>`, engine/mesh.ts): the back and the top of the head are the lit step; every flank is one tone one step under the cup's flank,
 *  so ox and cup part; the skull is one step lighter than the neck behind it; the belly band, the eyes and the two legs away from the camera are
 *  darker. Every box is cast metal: no depth-edge line, no dithered shadow edge. The scene gives each ox its own outline id (`#<id>`), and the
 *  post pass draws a solid one-texel line in the darkest bronze round each ox's own silhouette, so two oxen that overlap keep a line between them. */
export const OX_SCALE = 2.6;
export const OX = { body: [-1.3, 1.3, 1.4, 2.5, 1] as const /* x0, x1, belly, back, width */, neck: [.6, 1.75, 2.8, .6] as const /* length, y0, y1, width */,
    skull: [.6, .85, .72] as const /* long, high, wide */, muzzle: [.4, .5, .5] as const, headTop: 3.15, hornOut: .3, hornThick: .2, hornHigh: .45, leg: .3, legIn: .2 };
/** Where the twelve stand about the Sea's axis: [x, z, quarter turn] for each, three to a side in the order north, west, south, east, when every
 *  group faces outward. Centres 2.4 apart in a group (1.4 clear between flanks); hindquarters inward at 2.9 from the axis, so that the chest is
 *  at 5.5 and head, neck and shoulder stand outside the cup's ten-cubit rim seen from above. (At 2.4 the hind corners of two groups ran into
 *  each other.) */
export const OX_SPACING = 2.4, OX_RADIUS = 2.9 - OX.body[0];
export const oxPlace = (i: number): [number, number, number] => { const g = Math.floor(i / 3) % 4, cross = (i % 3 - 1) * OX_SPACING; return [...([[cross, -OX_RADIUS], [-OX_RADIUS, cross], [cross, OX_RADIUS], [OX_RADIUS, cross]][g]!), [3, 2, 1, 0][g]!] as [number, number, number]; };
function bronzeOx(): Box[] {
    const k = 1 / OX_SCALE, q = (x: number, y: number, z: number, w: number, h: number, d: number, key: string): Box => [x * k, y * k, z * k, w * k, h * k, d * k, key];
    const [x0, x1, belly, back, wide] = OX.body, half = wide / 2, band = .3, [sl, sh, sw] = OX.skull, [ml, mh, mw] = OX.muzzle;
    const hx = x1 + OX.neck[0], top = OX.headTop, low = top - sh, t = OX.hornThick;
    const b: Box[] = [
        q(x0, belly + band, -half, x1 - x0, back - belly - band, wide, 'bronze@b-1'),            // body: back lit, flanks one step under the cup's
        q(x0, belly, -half, x1 - x0, band, wide, 'bronze@c-2'),                                   // the belly band
        q(x1 - .1, OX.neck[1], -OX.neck[3] / 2, OX.neck[0] + .1, OX.neck[2] - OX.neck[1], OX.neck[3], 'bronze@b-1'),   // neck
        q(hx, low, -sw / 2, sl, sh, sw, 'bronze@b0'),                                             // skull
        q(hx + sl, low, -mw / 2, ml, mh, mw, 'bronze@b-1'),                                       // muzzle
    ];
    for (const side of [-1, 1]) {
        const out = (w: number, inner: number) => side > 0 ? inner : -inner - w;                  // z of a piece `w` wide whose inner face is `inner` from the middle
        b.push(q(hx + .1, top, out(sw / 2 + OX.hornOut - .1, .1), t, t, sw / 2 + OX.hornOut - .1, 'bronze@c2'));              // a horn's arm, out from the crown
        b.push(q(hx + .1, top + t, out(t, sw / 2 + OX.hornOut - t), t, OX.hornHigh, t, 'bronze@c2'));                          // and its tip
        b.push(q(hx + .02, top - .42, out(.26, sw / 2), .2, .2, .26, 'bronze@b-1'));               // an ear under it
        b.push(q(hx + sl - .22, top - .4, out(.03, sw / 2), .2, .2, .03, 'bronze@c-3'));           // an eye
        for (const x of [x0 + OX.legIn, x1 - OX.legIn - OX.leg]) b.push(q(x, 0, side > 0 ? half - OX.leg : -half, OX.leg, belly, OX.leg, 'bronze@b-1'));   // a leg: one post (the scene tones the pair on the far side two steps down)
    }
    return b;
}
/** The legs of a placed ox (boxes straight from transformPart; `turn` as given to it). Of its four legs the two on the side away from the camera
 *  go two steps down, so the legs seen under a belly recede and the near ones stand clear. `near` is the quarter the camera looks from. */
export function toneOxLegs(boxes: Box[], x: number, z: number, turn: number, near: { x: number; z: number }) {
    const along = (turn % 2 + 2) % 2 === 0, mid = along ? z : x, toward = along ? near.z : near.x;
    for (const b of boxes) if (b[1] === 0 && b[6] === 'bronze@b-1' && ((along ? b[2] + b[5] / 2 : b[0] + b[3] / 2) - mid) * toward < 0) b[6] = 'bronze@c-2';
    return boxes;
}
/** One ox of the twelve, placed and toned, with its outline id (1..12). */
export function placedOx(i: number, x: number, z: number, turn: number, near: { x: number; z: number }, scale = OX_SCALE): Box[] {
    const boxes = toneOxLegs(transformPart(templePart('ox'), x, 0, z, [scale, scale, scale], turn), x, z, turn, near);
    for (const b of boxes) b[6] = `${b[6]}#${i % 12 + 1}`;
    return boxes;
}
/** The shade under the Sea: a flat disc on the paving, the darkest bronze, radius `r` about (x, z). */
export function seaShade(x: number, z: number, r: number, cell = .25): Box[] {
    const out: Box[] = [];
    for (let dz = -r; dz < r - 1e-6; dz += cell) { const e = Math.sqrt(Math.max(0, r * r - (dz + cell / 2) ** 2)); if (e > .01) out.push([x - e, 0, z + dz, 2 * e, .04, cell, 'bronze@c-3']); }
    return out;
}
/** Material grain for the cast and carved parts, so a part never reads as one flat colour: a chain lattice up the pillar shafts,
 *  hoops and a bright lip on the Sea, wheel-spokes and plates on the stands, and the feathers of the cherubim's wings. */
function grain(kind: TemplePart, x: number, y: number, z: number, key: string): string {
    const lit = (n: number) => `${key.split('@')[0]}@${n}`;
    // The capital (y >= 18) is cast metal: flat sides, toned by the angle of the true circle (boxData), a lit lip above and a low band below.
    // B4R4 item 8 (R3-P2-1): so is the shaft. As plain boxes every step of its round wall took a depth-edge line, light or dark by turns: dotted
    // flutes down both pillars. Cast, it has no edge lines and no flutes; its roundness is the three tones of the true circle.
    if (kind === 'pillar') return y >= 18 ? (y > 21.5 ? 'bronze@f1' : y < 18.75 ? 'bronze@f-1' : 'bronze@f0') : 'bronze@f0';
    if (kind === 'laver') return y >= 3.4 ? 'bronze@f1' : y < 1.2 ? 'bronze@f-1' : 'bronze@f0';
    return Math.floor(y * 2) % 2 ? lit(1) : key;
}
/** Quarter turns with exact box extents (the standing cherub faces +x in the walk). */
export function transformPart(boxes: Box[], x: number, y: number, z: number, scale: [number, number, number] = [1, 1, 1], quarter = 0, colour?: string): Box[] {
    // Cast metal (`@f<n>`) carries its axis, so boxData can tone it by the angle of the true circle.
    const tag = (k: string) => /@f-?\d+$/.test(k) ? `${k}:${x.toFixed(2)},${z.toFixed(2)}` : k;
    return boxes.map(b => {
        let bx = b[0] * scale[0], bz = b[2] * scale[2], w = b[3] * scale[0], d = b[5] * scale[2];
        for (let i = 0; i < (quarter % 4 + 4) % 4; i++) { [bx, bz, w, d] = [-bz - d, bx, d, w]; }
        return [x + bx, y + b[1] * scale[1], z + bz, w, b[4] * scale[1], d, tag(colour ? colour + (b[6].includes('@') ? '@' + b[6].split('@')[1] : '') : b[6])];
    });
}

/** Quarter-cubit occupancy, greedily merged along all three axes. Keeps thin poles and wings
 * but avoids drawing thousands of hidden faces at the temple's island framing. */
export function compactBoxes(source: Box[], tint?: (x: number, y: number, z: number, key: string) => string): Box[] {
    const cells = new Map<string, Box>();
    for (const b of source) for (let x = Math.floor(b[0] * 4); x < Math.ceil((b[0] + b[3]) * 4 - 1e-6); x++)
        for (let y = Math.floor(b[1] * 4); y < Math.ceil((b[1] + b[4]) * 4 - 1e-6); y++)
            for (let z = Math.floor(b[2] * 4); z < Math.ceil((b[2] + b[5]) * 4 - 1e-6); z++) cells.set(`${x},${y},${z}`, [x / 4, y / 4, z / 4, .25, .25, .25, tint ? tint(x / 4, y / 4, z / 4, b[6]) : b[6]]);
    let boxes = [...cells.values()];
    for (const axis of [0, 2, 1]) {
        const rows = new Map<string, Box[]>();
        for (const b of boxes) { const key = b.filter((_, i) => i !== axis && i !== axis + 3).join(','); if (!rows.has(key)) rows.set(key, []); rows.get(key)!.push(b); }
        boxes = [];
        for (const row of rows.values()) { row.sort((a, b) => Number(a[axis]) - Number(b[axis])); let prev: Box | undefined;
            for (const b of row) { if (prev && Math.abs(Number(prev[axis]) + Number(prev[axis + 3]) - Number(b[axis])) < 1e-6) { (prev[axis + 3] as number) += Number(b[axis + 3]); } else { prev = [...b]; boxes.push(prev); } }
        }
    }
    return boxes;
}
const furniture = new Map<string, Box[]>();
/** B4R4 item 6 (R3-P1-5): the temple's lampstand is a solid stand, not the tent's wire tree. Ten wire stands of six branches each, one behind
 *  the other, were a thicket in which nothing could be counted. The text gives the ten no form and no measure (1 Kgs 7:49: of pure gold, five on
 *  the right and five on the left before the inner room, with the flowers, the lamps and the tongs): the form is ours. A square base, a square
 *  shaft, and a head bar that carries the seven lamps in a row (seven as on the stand of Exod 25:37; ours for the temple). Cubits. */
export const TEMPLE_LAMP = { base: [1.4, .4], shaft: [.5, 5], bar: [2.2, .5, .4], lamps: 7 } as const;
/** The top of the head bar: where the flames stand. */
export const TEMPLE_LAMP_TOP = TEMPLE_LAMP.base[1] + TEMPLE_LAMP.shaft[1] + TEMPLE_LAMP.bar[2];
/** The stand with its bar along x. Plain cast gold in the three steps of a box (top, sun side, other side), no depth-edge lines. The flames follow the
 *  texel: seven apart where a lamp and the gap beside it are two texels of screen or more, else one row of flame along the bar (a flame under a
 *  texel wide would flicker in and out). `texel`: the scene's cubits to a texel. */
export function templeLampstand(texel = .125): Box[] {
    const { base, shaft, bar, lamps } = TEMPLE_LAMP, K = 'gold@c0', y = base[1] + shaft[1], F = 'flame@c1';
    const b: Box[] = [[-base[0] / 2, 0, -base[0] / 2, base[0], base[1], base[0], K], [-shaft[0] / 2, base[1], -shaft[0] / 2, shaft[0], shaft[1], shaft[0], K], [-bar[0] / 2, y, -bar[1] / 2, bar[0], bar[2], bar[1], K]];
    // a flame is an orange foot (`fire`) under a yellow tip (`flame`), a texel each at the least: on a gold bar yellow alone could not be told from the gold
    const pitch = bar[0] / lamps, high = Math.max(.25, texel), deep = Math.max(.2, Math.min(bar[1], texel));
    const flame = (x: number, w: number) => b.push([x, TEMPLE_LAMP_TOP, -deep / 2, w, high, deep, 'fire@c1'], [x, TEMPLE_LAMP_TOP + high, -deep / 2, w, high, deep, F]);
    if (pitch * Math.SQRT1_2 >= 2 * texel) for (let i = 0; i < lamps; i++) flame(-bar[0] / 2 + (i + .25) * pitch, pitch / 2);
    else flame(-bar[0] / 2 + pitch / 4, bar[0] - pitch / 2);
    return b;
}
/** B4R3 item 11: the temple's table, gold altar and ark are the authored set of the tabernacle (furniture.ts), each piece at the temple's own scale.
 *  The text gives the temple's tables and gold altar no measure (1 Kgs 7:48, 2 Chr 4:8): in a house 30 cubits high they are drawn a little larger
 *  than the tent's (ours). The ark is the same ark (1 Kgs 8:6). B4R4 item 6: the lampstand is the temple's own (above), at its own measure. */
export const TEMPLE_FURNISH_SCALE: Record<FurnishingKind, number> = { ark: 1, lampstand: 1, table: 1.25, incense: 1.5, altar: 1 };
export function templeFurnishing(kind: FurnishingKind, texel = .125) {
    const k = TEMPLE_FURNISH_SCALE[kind], model = Math.round(Math.max(.05, Math.min(1, texel / k)) * 40) / 40, key = `${kind}|${model}`;
    let b = furniture.get(key);
    if (!b) { b = kind === 'lampstand' ? templeLampstand(model) : furnishingBoxes(kind, model).map(q => [q[0] * k, q[1] * k, q[2] * k, q[3] * k, q[4] * k, q[5] * k, q[6]] as Box); furniture.set(key, b); }
    return b;
}
/** A furnishing in its place. With an outline id (16 and over: gold ink) the post pass draws a solid line round the piece, so each of the ten stands
 *  and ten tables parts from its neighbour, from the floor and from the wall behind it. */
export function placedFurnishing(p: { kind: FurnishingKind; x: number; y: number; z: number; turn?: number; id?: number }, texel = .125): Box[] {
    const boxes = transformPart(templeFurnishing(p.kind, texel), p.x, p.y, p.z, [1, 1, 1], p.turn ?? 0);
    if (p.id) for (const b of boxes) b[6] = `${b[6]}#${p.id}`;
    return boxes;
}

/** B4R1 4.1: the Sea is a cup, not a tub (1 Kgs 7:23-26). Ten cubits brim to brim, five high, a handbreadth (.17) thick; the text gives no profile below the brim.
 *  Outer radius by height above the underside; the underside stands 1.75 above the part's origin (the game lifts it onto the oxen's backs). */
export const SEA_PROFILE: [number, number][] = [[0, 3.75], [.75, 4.3], [1.5, 4.65], [2.5, 4.85], [3.5, 4.9], [4.5, 5], [5, 5]];
export const SEA_BASE = 1.75, SEA_THICK = .2;
export const seaRadius = (h: number) => { for (let i = 1; i < SEA_PROFILE.length; i++) { const a = SEA_PROFILE[i - 1]!, b = SEA_PROFILE[i]!; if (h <= b[0]) return a[1] + (b[1] - a[1]) * (h - a[0]) / (b[0] - a[0]); } return 5; };
function seaBoxes(): Box[] {
    const boxes: Box[] = [], dz = .125, dy = .25;
    for (let h = 0; h < 5 - 1e-6; h += dy) {
        const outer = seaRadius(h + dy / 2), inner = outer - SEA_THICK, key = h >= 4.5 ? 'bronze@f1' : h < 1.5 ? 'bronze@f-1' : 'bronze@f0';
        if (h < .2) {
            // The underside: a solid disc nobody sees from above; chords are enough.
            for (let z = -outer; z < outer - 1e-6; z += dz) { const e = Math.sqrt(Math.max(0, outer * outer - (z + dz / 2) ** 2)); if (e > .01) boxes.push([-e, SEA_BASE + h, z, 2 * e, dy, dz, 'bronze@-2']); }
            continue;
        }
        // The wall is a ring of 1/8-cubit cells, so each cell's own angle sets its tone (a chord's centre is not the angle of its face).
        // Runs of at most three cells along x are merged (a 3/8-cubit chord is under 5 degrees of the circle), which keeps the Sea near 3000 boxes.
        // B4R3 item 17 (R2-P3-3): a run starts on a fixed three-cell grid, the same in every row, so two rows that both hold a run hold the SAME
        // box footprint. Rows used to start their runs at their own first cell: the boxes of one row then lay across the joints of the row under
        // it, and at those T-junctions single texels of the lower row's lit top face showed through, scattered over the bowl.
        // (cells lie on one 1/8-cubit grid for every row: z and x count whole cells from the axis, not from the row's own radius)
        const n = Math.ceil(outer / dz);
        for (let cz = -n; cz < n; cz++) {
            const z = cz * dz; let start = NaN, len = 0;
            const flush = () => { if (len) boxes.push([start, SEA_BASE + h, z, len * dz, dy, dz, key]); len = 0; };
            for (let cx = -n; cx < n; cx++) {
                const x = cx * dz, r = Math.hypot(x + dz / 2, z + dz / 2);
                if (r <= outer && r >= inner) { if (!len) start = x; len++; if (((cx % 3) + 3) % 3 === 2) flush(); } else flush();
            }
            flush();
        }
    }
    // ...and boxes of one footprint and one key standing on each other are one box: no top face is left inside the wall at all
    {
        const columns = new Map<string, Box[]>();
        for (const b of boxes) { const k = `${b[0].toFixed(4)},${b[2].toFixed(4)},${b[3].toFixed(4)},${b[5].toFixed(4)},${b[6]}`; if (!columns.has(k)) columns.set(k, []); columns.get(k)!.push(b); }
        boxes.length = 0;
        for (const col of columns.values()) { col.sort((p, q) => p[1] - q[1]); let cur: Box | undefined; for (const b of col) { if (cur && Math.abs(cur[1] + cur[4] - b[1]) < 1e-9) cur[4] += b[4]; else { cur = [...b]; boxes.push(cur); } } }
    }
    // The gourds: two rows of single lit texels directly under the lip, ten to the cubit, and nothing else on the bowl.
    for (const [row, h] of [[0, 4.38], [1, 4.26]] as const) {
        const r = seaRadius(h) + .02, n = 300;
        for (let i = 0; i < n; i++) { const a = (i + row / 2) / n * Math.PI * 2; boxes.push([Math.cos(a) * r - .03, SEA_BASE + h, Math.sin(a) * r - .03, .06, .06, .06, 'bronze@f3']); }
    }
    return boxes;
}

/** B4R4 item 3 (R3-P1-1; 1 Kgs 6:23-28, 2 Chr 3:10-13): a cherub ten cubits high with two wings of five cubits each, so a pair spans the
 *  twenty-cubit room and the inner tips meet at the centre line. It stands facing +x (the nave); 2 Chr 3:13 says they stood on their feet, but
 *  the text gives no form, so the game draws a robed figure and shows no legs.
 *  The B4R3 wing was a level slab at shoulder height as thick as an arm, with the head on top of it: two men with their arms out. This one is:
 *    robe     2 wide (z), 1.5 deep (x), widening to 2.6 at the hem in three steps, up to the shoulder at 8.2;
 *    head     ONE block, a 1.4 cube, set .3 forward of the body's centre, and nothing on top of it. Its top is the text's ten cubits (the
 *             review drew it from 8.4 to 9.8; it stands .2 higher here so that the figure is ten cubits and not 9.8);
 *    wings    two VERTICAL planes, .5 thick front to back, on the back of the figure: the plane's front face is .3 behind the head's back face,
 *             so the head stands clear in front of the wings. Each wing is 5 long in five steps of one cubit. Its top edge is level at 9.6 for
 *             the whole length (there it meets the wall and the other cherub's wing). Its chord, top edge down, is 5.0, 4.4, 3.6, 2.6, 1.4 from
 *             the body outward: at the body the wing hangs from above the shoulder to below the waist;
 *    feathers on the wing's face, level bands one cubit high, the base tone and one step down by turns, under a .3 top strip one step up; the
 *             lower edge of each step ends in a .4 notch (its outer .4 is cut away);
 *    forearms two, .5 x .5 x 1.2, crossed on the chest one step down, so that nothing else can be taken for an arm.
 *  No face, no light, no halo; one face, two wings. Wood or gold comes from the caller's key. Every key is a cast figure (`@c<n>`, engine/mesh.ts):
 *  three plain tones a box and no dotted outline. */
export const CHERUB = { height: 10, head: 1.4, headForward: .3, shoulder: 8.2, body: [1.5, 2] as const, hem: 2.6, wing: 5,
    wingTop: 9.6, wingThick: .5, wingGap: .3, chords: [5, 4.4, 3.6, 2.6, 1.4] as const, notch: .4, strip: .3,
    forearm: [.5, .5, 1.2] as const };
/** B4R4 item 3 (after looking at s3.3 on the real screen): the wing's feather bands are the figure's tone one and two steps UP, under a top strip
 *  two steps up. They were the base tone and one step down: in olive wood before the cedar wall of the inner room the wing's face had the wall's
 *  own darkness, and all that was seen of two cherubim was two posts under one rail. A wing is now lighter than the body it stands behind and
 *  than the wall behind it, in wood and in gold. */
export const WING_BANDS = ['wicker@c2', 'wicker@c1'] as const, WING_STRIP = 'wicker@c2', HEAD_KEY = 'wicker@c-1';
/** The wing boxes of one cherub alone (both wings), for the tests and the dioramas. */
export function cherubWingBoxes(): Box[] {
    const b: Box[] = [], C = CHERUB, front = C.headForward - C.head / 2 - C.wingGap, x = front - C.wingThick;
    for (const side of [-1, 1]) C.chords.forEach((chord, i) => {
        const at = (z0: number, len: number) => side > 0 ? z0 : -z0 - len, low = C.wingTop - chord;
        b.push([x, C.wingTop - C.strip, at(i, 1), C.wingThick, C.strip, 1, WING_STRIP]);                       // the top edge strip
        // level feather bands, one cubit each, counted down from the strip so that they run on across the steps. The first band is the darker one:
        // it is the band behind the head, and the head (one step up) must stand clear of it
        for (let n = 0, top = C.wingTop - C.strip; top > low + C.notch + 1e-9; n++) {
            const y0 = Math.max(low + C.notch, top - 1);
            b.push([x, y0, at(i, 1), C.wingThick, top - y0, 1, n % 2 ? WING_BANDS[1] : WING_BANDS[0]]); top = y0;
        }
        // the last .4 of the step: its outer .4 is cut away (the notch between two feathers)
        const band = Math.floor((C.wingTop - C.strip - (low + C.notch) - 1e-9) / 1);
        b.push([x, low, at(i, 1 - C.notch), C.wingThick, C.notch, 1 - C.notch, band % 2 ? WING_BANDS[1] : WING_BANDS[0]]);
    });
    return b;
}
export function cherubBoxes(): Box[] {
    const b: Box[] = [], C = CHERUB, T = C.shoulder;
    // the robe: hem to shoulder, three steps in, no legs
    // The body is one box from the floor to the shoulder; each hem step is an open skirt round it (`@co`), so no ledge is drawn: a ledge .1 deep
    // is under a texel at every zoom the game uses and drew as a dotted line across the robe.
    b.push([-C.body[0] / 2, 0, -C.body[1] / 2, C.body[0], T, C.body[1], 'wicker@c0']);
    for (const [y0, y1, grow] of [[0, .8, .3], [.8, 2.2, .2], [2.2, 4, .1]] as const) {
        const d = C.body[0] + grow * 2 * .5, w = C.body[1] + grow * 2;   // the width takes the whole step (2.6 at the hem), the depth half of it
        b.push([-d / 2, y0, -w / 2, d, y1 - y0, w, 'wicker@co0']);
    }
    b.push([-C.body[0] / 2 - .02, 5.2, -C.body[1] / 2 - .02, C.body[0] + .04, .4, C.body[1] + .04, 'wicker@c-1']);   // a girdle, one step down
    b.push([C.headForward - .45, T, -.45, .9, C.height - C.head - T, .9, 'wicker@c-1']);                          // the neck
    b.push([C.headForward - C.head / 2, C.height - C.head, -C.head / 2, C.head, C.head, C.head, HEAD_KEY]);   // the head: one block, one step under the body, so it stands dark before the light wings
    // two forearms crossed on the chest: one from each side, one above the other, each passing the middle
    const [fh, fd, fl] = C.forearm, chest = C.body[0] / 2;
    b.push([chest + .15 - fd, 6.5, -.9, fd, fh, fl, 'wicker@c-1'], [chest + .15 - fd, 7, .9 - fl, fd, fh, fl, 'wicker@c-1']);   // .15 proud of the chest
    b.push(...cherubWingBoxes());
    return b;
}
