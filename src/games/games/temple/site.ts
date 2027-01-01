import type { Box } from '../../core/contracts.ts';
import type { Fig } from '../ark/world.ts';
import { Dress, herdSpots, rng } from '../../engine/props.ts';
import { solidRects } from '../../engine/motion.ts';
import { chance } from './masonry.ts';
/** The place around the house: Mount Moriah's terraces under the court, Jerusalem on its hill to the west, a brook that runs down to
 *  the Kidron and a hill of olive groves to the north (the Kidron and the Mount of Olives lie EAST of the house, Zech 14:4, outside the picture), with the quarry, the Lebanon timber and the working crowds. Pure scenery: nothing here is a quest object.
 *  Ground is x -88..108, z -78..78 and the camera looks towards -x, -z, so west and north are *behind* the house. */
export const KIDRON: number[][] = [[-92, -60], [-55, -63], [-10, -60], [40, -65], [112, -58]];
type Put = (dest: Box[], x: number, y: number, z: number, a: number, b: number, c: number, k: string) => void;
const push = (dest: Box[], x: number, y: number, z: number, a: number, b: number, c: number, k: string) => dest.push([x, y, z, a, b, c, k]);

/** A flat-roofed house of the city: walls of stone or plaster, a low parapet, a dark door and one window, sometimes a roof shelter. */
function house(out: Box[], x: number, y: number, z: number, wd: number, dp: number, ht: number, seed: number) {
    const tone = ['tentB', 'stoneL', 'tent', 'stone'][Math.floor(chance(seed, 1) * 4)]!;
    push(out, x, y, z, wd, ht, dp, tone); push(out, x - .2, y + ht, z - .2, wd + .4, .5, dp + .4, `${tone}@1`);
    push(out, x + wd * .4, y, z + dp - .02, 1.4, 2.6, .12, 'gap'); push(out, x + wd * .75, y + ht * .55, z + dp - .02, 1, 1, .12, 'gap');
    if (chance(seed, 2) > .55) { push(out, x + .6, y + ht + .5, z + .6, wd * .45, .3, dp * .45, 'hay'); push(out, x + .6, y + ht + .5, z + .6, .3, 1.6, .3, 'post'); push(out, x + wd * .45 + .3, y + ht + .5, z + .6, .3, 1.6, .3, 'post'); }
}
/** A terraced hill: wide slabs that narrow as they rise, two earth tones and a rough face. x or z is the rising direction. */
function hill(out: Box[], x0: number, z0: number, x1: number, z1: number, rise: number, steps: number, step: number, dir: 'west' | 'north', keys: string[]) {
    for (let i = 0; i < steps; i++) {
        const j = i * step, cut = i === 0 ? 0 : 0;
        const a = dir === 'west' ? [x0, z0 + j * .6, x1 - j, z1 - j * .4] : [x0 + j * .4, z0, x1 - j * .6, z1 - j];
        if (a[2]! - a[0]! < 4 || a[3]! - a[1]! < 4) break;
        out.push([a[0]! + cut, i * rise, a[1]!, a[2]! - a[0]!, rise, a[3]! - a[1]!, keys[i % keys.length]!]);
    }
}
export function templeSite(d: Dress, figs: Fig[], stage: number, at: string, moment: string, court: boolean, rand: () => number) {
    const S = d.boxes, add: Put = push;
    // ---- Mount Moriah: the court sits on terraces that fall away to the south and east (the threshing-floor rock is beneath the altar)
    if (stage >= 4) {
        // the court is paved in great slabs, set in two tones and edged by a low kerb; the east gate has two stone piers
        // B4R3 item 9: the slabs meet (a .1 gap showed the ground as a dotted line, light in shadow and dark in light); the two tones mark every joint
        for (let x = -64; x < 84; x += 6) for (let z = -40; z < 40; z += 6) add(S, x, 0, z, 6, .3, 6, ((x + 64) / 6 + (z + 40) / 6) % 2 ? 'ashlar@1' : 'ashlar');
        for (const [x0, z0, a0, b0] of [[-66, -42, 152, 2], [-66, 40, 152, 2], [-66, -40, 2, 80], [84, -40, 2, 80]] as [number, number, number, number][]) add(S, x0, 0, z0, a0, .8, b0, 'ashlar@-1');
        for (const z of [-8.5, 5]) { add(S, 80.5, 0, z, 3.5, 11, 3.5, 'ashlar'); add(S, 80.2, 10.2, z - .3, 4.1, .8, 4.1, 'ashlar@1'); add(S, 80.8, 0, z + 1.2, .2, 11, 1.1, 'ashlar@-1'); }
        add(S, 80.5, 11, -8.5, 3.5, 1, 17, 'cedar'); add(S, 80.9, 11.1, -8.5, .3, .4, 17, 'cedar@1');
    }
    // ---- Jerusalem on its hill, to the west and behind: terraces, a wall with towers, houses in streets, gardens and a gate
    hill(S, -92, -80, -68, 34, 2.4, 6, 3.4, 'west', ['tentB', 'stoneL', 'tentB@-1', 'stone']);
    const city = rng(77), westY = (x: number) => 2.4 * Math.max(0, Math.min(6, Math.floor((-68 - x) / 3.4) + 1));
    for (let z = -76; z < 30; z += 6 + city() * 3) for (const x0 of [-86, -80, -74]) if (city() > .25) { const x = x0 + city() * 2; house(S, x, westY(x), z + city() * 2, 5 + city() * 3, 4 + city() * 3, 3 + city() * 2.5, Math.floor(z * 3 + x)); }
    for (let z = -78; z < 32; z += 3) add(S, -68.3 - 0, 0, z, 1.4, z % 6 ? 5.4 : 6.2, 3, z % 6 ? 'ashlar' : 'ashlar@1');
    for (const z of [-62, -30, 0, 28]) { add(S, -70, 0, z - 2.5, 5, 9, 5, 'ashlar@1'); add(S, -69.6, 9, z - 2.9, 5.8, .8, 5.8, 'ashlar'); }
    add(S, -69, 0, -3.8, 2, 4, 7.6, 'gap');
    // ---- the northern brook and the hill across it: a bank, then slopes of terraced olive groves with sheep
    hill(S, 4, -82, 112, -69, 2.2, 7, 3.6, 'north', ['bushL', 'tentB', 'bush', 'stoneL']);
    const grove = new Dress(), northY = (z: number) => 2.2 * Math.max(0, Math.min(7, Math.floor((-69 - z) / 3.6) + 1));
    for (let i = 0; i < 30; i++) {
        const x = 10 + city() * 96, z = -80 + city() * 17, start = grove.boxes.length; grove.tree(x, z, 4.5 + city() * 2.5, false);
        for (const b of grove.boxes.slice(start)) { b[1] += northY(z); if (b[6].startsWith('leaf')) b[6] = b[6] === 'leafBL' ? 'acacia@1' : 'acacia'; }
    }
    S.push(...grove.boxes);
    herdSpots(9, 50, -69, 12, 61, 3.6).forEach((s, i) => figs.push({ kind: i % 4 === 3 ? 'goat' : 'sheep', x: s.x, z: s.z, y: northY(s.z), q: s.q, role: 'graze', seed: s.seed }));
    /* 2026-12-27 (Paul: 人穿过木头了): a crowd is laid out among whatever already stands on this ground — stone blocks, sledges, stacks of
       cedar — so a spot inside one of them is refused while it is being chosen, rather than nudged out afterwards. */
    const freeOf = (x: number, z: number) => { if (free.n !== S.length) { free.n = S.length; free.rs = solidRects(S, 0); }   // the ground as it stands when this crowd is laid out
        return free.rs.every(r => x < r.x0 - 1.4 || x > r.x1 + 1.4 || z < r.z0 - 1.4 || z > r.z1 + 1.4); };
    const free: { n: number; rs: ReturnType<typeof solidRects> } = { n: -1, rs: [] };
    // ---- the fields to the south, the pilgrims' camp and the pens of sacrificial herds to the east
    const field = rng(23), crop = ['hay', 'leafL', 'bushL', 'hay@-1', 'leaf'];
    for (let x = -26; x < 100; x += 14.5) for (let z = 55; z < 76; z += 10) if (field() > .2) {
        const k = crop[Math.floor(field() * 5)]!, fw = 13 + field(), fd = 8 + field();
        add(S, x, 0, z, fw, .2, fd, k); for (let r = 0; r < fw - 1; r += 1.8) add(S, x + r + .4, .2, z + .4, .7, .22, fd - .8, `${k}@-1`);
    }
    // (the king's house is not here: 1 Kgs 7:1 and 9:10 build it after the temple and no text gives its place; B4 P1-9)
    d.tent(92, -2); d.tent(92, 10); d.tent(100, 4); d.hearth(98, 18); d.fence(86, 30, 106, 30); d.fence(106, 30, 106, 54); d.fence(86, 54, 106, 54); d.fence(86, 30, 86, 54, [.3, .5]);
    herdSpots(11, 96, 42, 7, 29, 3.4, freeOf).forEach((sp, i) => figs.push({ kind: i % 3 ? 'sheep' : 'ox', x: Math.max(88, Math.min(104, sp.x)), z: Math.max(32, Math.min(52, sp.z)), q: sp.q, role: 'graze', seed: sp.seed }));
    for (let i = 0; i < 3; i++) figs.push({ kind: 'ass', x: 84 + i * 3, z: 24 + i, role: 'graze', seed: 400 + i, q: 1 });
    // ---- people who live here, in loose groups: never a row
    const robes = ['robeBlue', 'robeOchre', 'robeGrey', 'robeRed', 'robeGreen'];
    const crowd = (n: number, cx: number, cz: number, r: number, seed: number, role: Fig['role'] = 'stand', opts: Fig['opts'] = {}, robe?: string, y = 0) =>
        herdSpots(n, cx, cz, r, seed, 3.4).forEach((s, i) => figs.push({ kind: 'person', x: s.x, z: s.z, y, q: s.q, seed: s.seed, role, robe: robe ?? robes[(i + seed) % 5]!, opts: { cloth: i % 3 ? 'linen' : 'tentB', beard: i % 4 === 0, ...opts } }));
    crowd(7, -77, -18, 8, 5); crowd(5, -75, 14, 6, 9);                                  // at the city gates
    for (let i = 0; i < 4; i++) figs.push({ kind: 'person', x: -66, z: -40 + i * 9, role: 'carry', path: [-58, -38 + i * 9], seed: 300 + i, q: 3, robe: robes[i % 5]!, opts: { carry: false, cloth: 'linen', staff: true } });
    for (const [kind, x, z, sd] of [['ass', -62, 48, 3], ['ass', 96, 22, 5], ['ox', 90, 50, 8]] as [string, number, number, number][]) figs.push({ kind, x, z, role: 'graze', seed: sd, q: sd % 4 });
    if (stage === 1) {
        // ---- the quarry (1 Kgs 5:17, 6:7): the cut face, blocks squared and dressed there, masons at the stone, sledges to haul
        // B4R1 N-P2-2: a cut in a hillside, not a ziggurat: a rock rise in terrace-soil and stone tones, three or four ledges of unequal depth, the worked face on the
        // east side only, scrub on top, loose blocks and chippings at the foot. No flat symmetric top.
        quarryCut(S);
        for (let i = 0; i < 10; i++) add(S, -46 + (i % 5) * 6 - (i >> 3), (i > 4 ? 1.5 : 0), 36 + (i > 4 ? 2 : 0) + (i % 3), 5 + (i % 2), 1.5, 3, i % 2 ? 'ashlar' : 'ashlar@-1');
        for (let i = 0; i < 5; i++) { add(S, -58 + i * 7, 0, 58, 6, 1.5, 4, 'stoneL'); add(S, -57.5 + i * 7, 1.5, 58.5, 5, 1.5, 3, 'ashlar'); } // rough blocks and finished ones side by side
        for (let i = 0; i < 4; i++) { add(S, -48 + i * 10, 0, 64, 8, .4, 3.4, 'beam'); add(S, -47 + i * 10, .4, 64.6, 2, 1.2, 2.2, 'ashlar@1'); }   // sledges
        /* The masons stand EAST of the cut, not in it: the first ledge runs to x -52, and a crowd centred at -54 put half of them inside
           the hillside with their shins in the rock. They dress the stone at the face, so this is also where they belong (2026-12-28). */
        crowd(10, -42, 52, 9, 31, 'work', { work: true }); crowd(6, -34, 40, 9, 37, 'stand');
        for (let i = 0; i < 6; i++) figs.push({ kind: 'person', x: -46 + i * 4, z: 50 - i * 2.5, role: 'carry', path: [-18 + i * 3, 30 - i * 3], seed: 330 + i, robe: robes[i % 5]!, opts: { carry: true, cloth: 'linen' } });
        // ---- timber from Lebanon (1 Kgs 5:6-10): cedar and cypress logs stacked, an ox-team dragging one, floats at the east road
        for (let r = 0; r < 4; r++) for (let c = 0; c < 5 - r; c++) { add(S, -16 + c * 1.6 + r * .8, r * 1.4, 36, 1.4, 1.4, 15, c % 2 ? 'log' : 'cedar'); add(S, -16 + c * 1.6 + r * .8, r * 1.4, 35.9, 1.4, 1.4, .12, 'logEnd'); }
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) add(S, -4 + c * 1.6 + r * .8, r * 1.4, 54, 1.4, 1.4, 12, c % 2 ? 'cedar@-1' : 'log');
        add(S, -20, .4, 60, 16, .9, 1.8, 'cedar'); add(S, -21, 0, 59.6, 1, .4, 2.6, 'beam');
        for (const [x, z] of [[-26, 61], [-29, 61]] as [number, number][]) figs.push({ kind: 'ox', x, z, role: 'graze', seed: x + z, q: 3 });
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) { add(S, 86 + c * 1.6 + r * .8, r * 1.4, -18, 1.4, 1.4, 14, c % 2 ? 'log' : 'cedar'); }
        crowd(6, 100, 4, 6, 41, 'work', { work: true, carry: false }); crowd(6, 80, -34, 7, 43, 'stand');
    } else if (stage === 2) {
        // scaffolds of poles and boards at the walls, a lime pit, stone piles, masons on the planks
        for (const x of [-26, -12, 2, 16]) { add(S, x, 0, 19.5, .5, 22, .5, 'post'); add(S, x + 3, 0, 19.5, .5, 22, .5, 'post'); for (const y of [7, 14, 21]) add(S, x - .2, y, 19.4, 3.9, .3, 1.6, 'beam'); }
        crowd(9, -8, 24, 10, 51, 'work', { work: true }); crowd(6, 36, 18, 7, 53, 'stand'); crowd(5, -44, 8, 6, 55, 'stand');
        for (let i = 0; i < 5; i++) figs.push({ kind: 'person', x: -50, z: 28 + i * 3, role: 'carry', path: [-34, 22 + i * 3], seed: 350 + i, robe: robes[i % 5]!, opts: { carry: true, cloth: 'linen' } });
    } else if (stage === 3) {
        crowd(8, -12, 28, 9, 61, 'work', { work: true }); crowd(6, 20, 26, 8, 63, 'stand', { cloth: 'linen' }, 'robeGrey'); crowd(5, 36, 12, 5, 65, 'stand');
    } else if (stage === 4) {
        crowd(8, 54, 20, 9, 71, 'stand'); crowd(7, -40, 20, 9, 73, 'work', { work: true }); crowd(6, 8, -28, 8, 75, 'stand');
    } else if (stage === 5) {
        // casting at the clay ground of the Jordan plain (1 Kgs 7:46): moulds, a furnace, ladles
        for (let i = 0; i < 4; i++) add(S, 20 + i * 7, 0, 48, 5, 1.2, 3, 'clay');
        d.hearth(40, 52); crowd(7, 36, 56, 8, 81, 'work', { work: true }); crowd(7, 52, 12, 10, 83, 'stand'); crowd(6, -20, 34, 8, 85, 'stand');
    } else {
        crowd(16, 62, -14, 14, 91, 'stand', {}, 'linen'); crowd(20, 56, 22, 16, 93); crowd(12, -4, 34, 12, 95); crowd(12, 8, -30, 10, 97); crowd(10, 100, 0, 8, 99);
    }
    void moment; void at; void stage;
}

/** The quarry hillside (1 Kgs 5:17, 6:7): a rise of unequal ledges, the dressed face on the +x side, scrub above, chippings below. Deterministic. */
export function quarryCut(out: Box[]) {
    const ledges: [number, number, number, number, number, string][] = [[-88, 30, -52, 78, 2.0, 'goat'], [-88, 34, -57.5, 74, 2.7, 'goat@-1'], [-88, 39, -64, 70, 2.2, 'stone'], [-88, 46, -71.5, 63, 3.2, 'goat'], [-88, 52, -79, 60, 1.6, 'goat@-1']];
    let y = 0;
    for (const [x0, z0, x1, z1, h, k] of ledges) {
        out.push([x0, y, z0, x1 - x0, h, z1 - z0, k]);
        out.push([x1 - .3, y, z0 + 2, .3, h, z1 - z0 - 5, 'stoneL']);    // the worked face, east side only
        y += h;
    }
    for (let i = 0; i < 7; i++) { const x = -84 + chance(i, 5) * 26, z = 38 + chance(i, 6) * 36, top = y - (x > -70 ? 4.9 : x > -64 ? 2.7 : 0); out.push([x, Math.max(0, top), z, 1.6 + chance(i, 7) * 1.4, 1.1, 1.4 + chance(i, 8), i % 2 ? 'bush' : 'bushL']); }
    for (let i = 0; i < 14; i++) out.push([-52 + chance(i, 1) * 9, 0, 33 + chance(i, 2) * 44, .5 + chance(i, 3) * .9, .4 + chance(i, 4) * .5, .5 + chance(i, 9) * .9, i % 3 ? 'stoneL' : 'stone']);
}
