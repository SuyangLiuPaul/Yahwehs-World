import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { animalBoxes } from '../../engine/figures.ts';
import { rng, vnoise } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { bits } from '../../field/bits.ts';
import { BEASTS, WEAR, folkBoxes, type Folk } from '../../field/people.ts';
import { Wild, spin, uv } from '../../field/wild.ts';
import type { Ground, Subject } from '../../field/scene.ts';
export { at };
/** Jerusalem of Nehemiah's day. The wall runs along x; outside it is towards the eye (+z), the city behind it. */
export const COAST: [number, number, number, number] = [-140, -140, 110, 110];
const PLAIN = ['#ddcb9e', '#d2be8e', '#c5b07f', '#b9a372'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#b9a980', hillNear: '#a3946a', line: '#93825a', mat: 1, margin: 48 };
const tail: [string, number][] = [['#000000', 0], ['#000000', 0]], bank = '#94825c';
export const DAY: Ground = { tones: ['#cfbd8e', '#c6b384', '#d8c79b'], dry: ['#c4b07f', '#bba776', '#cfbd8e'], path: ['#d6c39b', '#cbb78e', '#e0cfa9'], specks: [['#a8925f', .014], ['#e9dcb4', .006], ...tail], water: ['#3f86a3', '#5aa3bb', '#9fd3dc'], bank };
export const DAWN: Ground = { tones: ['#c9ab8f', '#c0a186', '#d4b89d'], dry: ['#bfa084', '#b5977b', '#c9ab8f'], path: ['#d2b498', '#c7a88c', '#dcc0a6'], specks: [['#a48068', .014], ['#ecd0b8', .006], ...tail], water: DAY.water, bank };
export const DUSK: Ground = { tones: ['#b18f7a', '#a78672', '#bc9b86'], dry: ['#a58470', '#9b7b68', '#b18f7a'], path: ['#b99a84', '#ae8f7a', '#c4a690'], specks: [['#8b6c5c', .014], ['#d3b29b', .006], ...tail], water: DAY.water, bank };
// ── who is who ─────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    torch: { body: [[.86, 1.1, -1, .2, 2.7, .2, 'trunk'], [.76, 3.7, -1.1, .4, .5, .4, 'charcoal'], [.8, 4.1, -1.06, .32, .5, .32, 'fire']] },
    spear: { body: [[.86, 0, -1, .16, 5.6, .16, 'trunk'], [.8, 5.5, -1.06, .28, .7, .28, 'silver']] },
    sword: { body: [[.5, 1.1, .3, .18, 1.1, .22, 'hide'], [.46, 2.1, .26, .26, .34, .3, 'silver']] },
    shoulder: { body: [[-1.5, 2.86, -.3, 1.1, .2, 1.1, 'gopherDark'], [-1.42, 3.06, -.2, .94, .7, .9, 'stoneL'], [-1.1, 3.7, 0, .5, .3, .5, 'stone']] },
    sash: { body: [[-.6, 2.02, -.48, 1.2, .2, .94, 'gold'], [-.1, 2.2, .44, .24, .62, .06, 'gold']] },
    turban: { head: [[-.46, 3.5, -.44, .92, .5, .86, 'linen'], [-.36, 3.96, -.34, .72, .28, .68, 'linen@1']] },
    apron: { body: [[-.5, 1.1, .4, 1, 1, .12, 'hide'], [.52, 1.1, -.3, .1, 1, .7, 'hide']] },
    horn: { body: [[-1.02, 3.3, .9, .3, .34, .7, 'hay'], [-1.06, 3.4, 1.5, .4, .44, .6, 'hay@1'], [-1.12, 3.6, 2, .54, .6, .4, 'wool']] },
} satisfies typeof WEAR);
export const NEHEMIAH: Folk = { dress: 'tunic', robe: 'purple', cloth: 'linen', beard: true, wear: ['sash'], tall: 1.06 };
BEASTS.mount = step => [...animalBoxes('ass', step === 3 ? 2 : step === 1 ? 1 : 0, false, true), [-.95, 2.5, -.75, 1.9, .2, 1.5, 'scarlet'], ...spin(folkBoxes({ ...NEHEMIAH, pose: 'sit' }, 1).filter(b => b[4] > .05), .1, 0, 2.5), [-.3, 1.3, .72, .55, 1.4, .34, 'purple@-1'], [-.4, 1, .74, .7, .34, .34, 'hide'], [-.3, 1.3, -1.06, .55, 1.4, .34, 'purple@-1']];
export const MEN: Folk[] = [{ dress: 'tunic', robe: 'robeGrey', cloth: 'camel', beard: true, wear: ['torch'] }, { dress: 'tunic', robe: 'camel', cloth: 'robeGreen', beard: true }];
/** Those he told in the morning (2:16-18). */
export const TOLD: { id: string; who: Folk }[] = [{ id: 't0', who: { dress: 'tunic', robe: 'wool', beard: true, grey: true, wear: ['turban'] } }, { id: 't1', who: { dress: 'tunic', robe: 'robeBlue', cloth: 'linen', beard: true } }, { id: 't2', who: { dress: 'tunic', robe: 'robeOchre', cloth: 'robeRed', beard: true, tool: 'staff' } }, { id: 't3', who: { dress: 'tunic', robe: 'robeGreen', beard: true, wear: ['apron'] } }];
// ── stones ─────────────────────────────────────────────────────────────────
const STONE = ['ashlar', 'ashlar@-1', 'stoneL', 'ashlar', 'camel@1', 'ashlar@1'];
/** A length of wall between x0 and x1, laid in courses of squared stones; `h` is its height at a place, and where it is broken its top is ragged. */
export function rampart(l: Wild, x0: number, x1: number, h: (x: number) => number, o: { z?: number; d?: number; seed?: number; top?: boolean; dark?: boolean } = {}) {
    const z = o.z ?? 0, d = o.d ?? 3, L = 2.1; let high = 0; for (let x = x0; x <= x1; x += .5) high = Math.max(high, h(x));
    for (let y = 0; y < high; y++) for (let x = x0 - (y % 2 ? L / 2 : 0); x < x1; x += L) {
        const a = Math.max(x0, x), b = Math.min(x1, x + L), m = (a + b) / 2, top = h(m); if (b - a < .2 || y >= top) continue; const n = vnoise(m * 3 + y * 17, z + y * 5, 1.7), hh = Math.min(1, top - y), out = n > .7 ? .12 : 0;
        l.boxes.push([a + .02, y, z - d / 2, b - a - .04, hh, d + out, o.dark && n > .4 ? 'iron@1' : STONE[Math.floor(n * 97) % STONE.length]!]);
    }
    if (o.top) for (let x = x0; x < x1 - .6; x += 2) { const y = h(x + .6); l.boxes.push([x, y, z + d / 2 - .8, 1.2, 1, .8, 'ashlar@1'], [x, y, z - d / 2, 1.2, 1, .7, 'ashlar']); }
    return l;
}
/** Fallen stones lying as they fell, some of them blackened. */
export function rubble(l: Wild, u: number, v: number, n: number, wide: number, seed: number, black = .3) {
    const r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * wide, [x, z] = at(u + Math.cos(a) * d, v + Math.sin(a) * d), w = .7 + r() * 1.1, t = .6 + r() * .7, e = .6 + r() * .8, k = r() < black ? r() < .5 ? 'iron' : 'charcoal@1' : STONE[i % 6]!; const y = d < wide * .45 && i % 3 === 0 ? .7 : 0; l.boxes.push([x - w / 2, y, z - e / 2, w, t, e, k]); }
    return l;
}
/** The houses of the city behind the wall: "the city was wide and large, but the people in it were few". */
export function city(l: Wild, seed: number, from = -7, full = false, x0 = -62, x1 = 74) {
    const r = rng(seed), K = ['tentB', 'ashlar', 'camel', 'tentB', 'hay@-1'], C = ['robeBlue', undefined, 'robeOchre', undefined, 'robeGreen', undefined, 'scarlet'];
    for (let row = 0; row < 6; row++) for (let x = x0 + (row % 2) * 4; x < x1; x += 8.4) {
        const z = from - 6 - row * 7.4 - r() * 1.4, n = r(), h = 3.8 + r() * 2.2 + row * .5; if (n < .12) { l.olive(x + 3, z + 3, .9); continue; }
        if (!full && n > .74) { rampart(l, x, x + 5.6, m => 1 + Math.round(vnoise(m * 2, z, 2) * 3), { z: z + 1, d: 1, seed: 3 }); rampart(l, x, x + 5.6, m => Math.round(vnoise(m * 2, z + 9, 2) * 2), { z: z + 5, d: 1 }); continue; }
        l.house(x, z, 5.8 + r() * 1.2, h, 5.2, K[Math.floor(r() * 5)]!, C[Math.floor(r() * 7)]);
    }
    l.hills(-76, 76, -100, -52, (u, v) => (-52 - v) * .3 + Math.sin(u * .13) * 3, { cell: 3, keys: ['camel', 'acacia', 'acacia@1', 'hay@-1'], rock: 'ashlar' });
    return l;
}
/** A pair of gate towers with the way between them; `burnt` leaves stumps and charred beams. */
export function gate(l: Wild, x: number, w: number, h: number, burnt = false) {
    for (const s of [-1, 1]) { const a = s < 0 ? x - w / 2 - 3.4 : x + w / 2, stump = burnt ? s < 0 ? h : h - 1.6 : h; rampart(l, a, a + 3.4, m => burnt ? stump - Math.round(vnoise(m * 4, s, 1.3) * 1.6) : stump, { z: .2, d: 4.6, top: !burnt, dark: burnt }); }
    if (burnt) l.add([x - w / 2 - .1, 0, 1, .5, 4.2, .6, 'charcoal'], [x + w / 2 - .4, 0, 1, .5, 2.6, .6, 'charcoal'], [x - w / 2 + .3, .1, 2.8, 3.4, .5, .5, 'charcoal'], [x - .4, .5, 1.6, .5, .5, 3, 'charcoal@1'], [x - 1.2, .05, 1.8, 1.6, .18, 1.2, 'iron'], [x + .4, .04, 3.4, 1.1, .16, .9, 'iron@1']);
    return l;
}
// ── the ruins, outside the wall ────────────────────────────────────────────
export const VALLEY = -15, DUNG = 12, FOUNTAIN = 35;
export const OUT: [number, number][] = [[VALLEY, .4], [-8, 7], [1, 8], [9.6, 7.4]], ON: [number, number][] = [[20, 7.4], [28.6, 7.4], [36, 6.6]], UP: [number, number][] = [[30, 14], [18.6, 18], [8, 17.6]], HOME: [number, number][] = [[3, 14], [-5.6, 8.6], [VALLEY, .6]];
export const FIRST_VIEW: Subject = { u: [-15.2, 6.9], y: [-9.6, 12.8], max: 24 }, POOL_VIEW: Subject = { u: [6, 27], y: [-22.4, -5], max: 24 }, UP_VIEW: Subject = { u: [-8.6, 14.4], y: [-20.4, -2], max: 24 };
/** The three dark places the light is carried to: broken wall, burnt gate, fallen tower. */
export const DARK: [number, number][] = [[-6.4, 3.6], [2.6, 3.8], [DUNG, 3.4]], TORCH_AT: [number, number] = at(-3.4, 14.4);
export const torchBoxes = (): Box[] => [[-.12, 0, -.12, .24, 2.6, .24, 'trunk'], [-.26, 2.4, -.26, .52, .5, .52, 'charcoal'], [-.18, 2.8, -.18, .36, .5, .36, 'fire'], [-.5, 0, -.5, 1, .02, 1, 'goatHair']];
let ruin: Box[] | undefined;
export function ruins(): Box[] {
    if (ruin) return ruin; const l = new Wild();
    const low = (x: number) => { const n = vnoise(x + 60, 4, 3.4); if (x > -4.6 && x < 5.4) return x < -1 ? 1 : 0; const h = 1 + Math.round(n * 4.4); return Math.abs(x + 6.4) < 1.6 ? 0 : h; };
    for (const [a, b] of [[-60, VALLEY - 5.6], [VALLEY + 5.6, DUNG - 5.4], [DUNG + 5.4, FOUNTAIN - 5.4], [FOUNTAIN + 5.4, 72]] as const) rampart(l, a, b, low);
    gate(l, VALLEY, 4.4, 5, true); gate(l, DUNG, 4, 5, true); gate(l, FOUNTAIN, 4, 6, true);
    // the fallen tower between the first two gates: a round heap with one corner of it standing
    rampart(l, -1, 4.6, x => x < .6 ? 5 : x < 2 ? 3 : 1, { z: -1.2, d: 2 }); rampart(l, -1, 1, () => 3, { z: 1.4, d: 3.2 });
    const heap = (x: number, z: number, n: number, w: number, s: number, k = .3) => { const [u, v] = uv(x, z); rubble(l, u, v, n, w, s, k); };
    heap(2.6, 3, 26, 2.6, 3); heap(-6.4, 1.6, 16, 2, 4, .1); heap(-10, 3.4, 8, 1.4, 5); heap(8, 3, 9, 1.5, 6); heap(DUNG - 1, 4.4, 9, 1.5, 7, .6); heap(17.6, 3.4, 12, 1.8, 8); heap(24, 3.2, 16, 2, 9); heap(29.4, 3, 9, 1.4, 10, .5); heap(-21, 3.4, 14, 2, 11); heap(-30, 3.6, 18, 2.4, 12); heap(48, 3.6, 18, 2.4, 13);
    // the King's pool lies against the wall, and the fallen stones close what is left of the way
    const px = 38.4, pz = 3.6; l.add([px, 0, pz, 11, .9, 9.6, 'ashlar'], [px + .7, .9, pz + .7, 9.6, .04, 8.2, 'blue'], [px + 1.6, .94, pz + 2, 3, .02, .3, 'blue@1'], [px + 5, .94, pz + 5.6, 3.4, .02, .3, 'blue@1'], [px, .9, pz, 11, .3, .7, 'ashlar@1'], [px, .9, pz + 8.9, 11, .3, .7, 'ashlar@1'], [px, .9, pz, .7, .3, 9.6, 'ashlar@1'], [px + 10.3, .9, pz, .7, .3, 9.6, 'ashlar@1']);
    heap(37.6, 10.6, 22, 2.4, 14); heap(38.6, 14.4, 16, 2.2, 15, .1); rampart(l, 37, 40, x => x < 38.4 ? 2 : 1, { z: 9, d: 1.6 });
    city(l, 5);
    // the well beside the road, the terraces of the valley and what grows there
    l.add([-13.4, 0, 9.4, 3, 1.1, 3, 'stone'], [-12.8, 1.1, 10, 1.8, .05, 1.8, 'gap'], [-13.5, 1, 9.3, 3.2, .25, .6, 'stoneL'], [-13.5, 1, 11.9, 3.2, .25, .6, 'stoneL']);
    for (const [x0, x1, z] of [[-30, -9, 21], [-4, 14, 24.6], [20, 42, 26.4], [-20, 2, 29], [8, 34, 31]] as const) for (let x = x0; x < x1; x += 1.7) l.add([x, 0, z + Math.sin(x * .3) * .5, 1.66, .7 + vnoise(x, z, 2) * .5, 1, STONE[Math.floor(vnoise(x * 2, z, 1) * 60) % 6]!]);
    for (const [x, z, s] of [[-19, 18, 1], [-9, 25.4, .9], [13, 27.4, 1.1], [32, 24.6, .9], [40, 22.6, 1.1], [-13, 25, 1], [4, 27.6, 1], [22, 29, .9], [48, 18, 1], [-28, 12, 1.1]] as const) l.olive(x, z, s);
    l.scatter(21, 130, 66, -4, 74, (u, v) => { const [x, z] = at(u, v); return z < 12.6 && x > -18 && x < 52 || z < 5 || Math.abs(z - 17) < 2.6 && x > 0 && x < 36 || Math.abs(z - 21.6) < 2 || x > 26 && x < 34 && z < 19; }, .05);
    bits(l, [['grass', -12.4, 3], ['bush', -8.4, 15.4, .7], ['grass', 5.6, 17], ['thorn', 1.4, 15.8], ['stone', 7, 20, .8], ['grass', 12.6, 23.6], ['bush', 13.6, 34, .9], ['thorn', 18.8, 34.4], ['grass', 21.4, 38], ['bush', 25, 40, .9], ['grass', 4.6, 33.6], ['stone', -5.6, 27, .8], ['bush', -8, 33, .9], ['thorn', 9.6, 37]]);
    ruin = l.boxes; return ruin;
}
export const RUIN_WAYS = [[[VALLEY, -8], [VALLEY, 3], [-8, 7], [1, 8], [20, 7.4], [36, 7]], [[30, 9], [30, 14], [18.6, 18], [8, 17.6], [3, 14], [-5.6, 8.6]]], BROOK = [[-70, 27], [-34, 23], [-8, 20.4], [6, 21.6], [20, 22.4], [34, 23.6], [52, 28], [90, 40]];
export const SPEAK: [number, number] = at(-2.4, 11.4), TOLD_AT: [number, number][] = [at(-9.4, 12.4), at(-6.4, 17.6), at(1.4, 17.4), at(4.4, 12.6)];

// ── one stretch of the wall by day: four houses close behind it, and a family for each ──────────────────────
/** half the height of the wall (4:6) */ export const HALF = 5;
export const PART_W = 5.6, PART_X = [-8.4, -2.8, 2.8, 8.4], STRETCH: Subject = { u: [-11.4, 10.4], y: [-10, 11.6], max: 24 };
const CLOTH = ['robeBlue', 'robeOchre', 'robeGreen', 'linen'];
export const FAMILY: { ids: { who: Folk; dx: number; dz: number }[]; from: [number, number]; ref: [number, number] }[] = [
    { ids: [{ who: { dress: 'tunic', robe: 'robeBlue', cloth: 'robeBlue', beard: true, wear: ['apron'] }, dx: 0, dz: 0 }], from: at(3, 15.4), ref: [3, 10] },
    { ids: [{ who: { dress: 'tunic', robe: 'robeOchre', beard: true, cloth: 'robeOchre' }, dx: 0, dz: 0 }, { who: { dress: 'long', robe: 'robeOchre', cloth: 'robeOchre' }, dx: 1.5, dz: -.6 }, { who: { dress: 'long', robe: 'robeOchre@1', cloth: 'tentB', child: true }, dx: -.6, dz: 1.5 }], from: at(-7, 14), ref: [3, 12] },
    { ids: [{ who: { dress: 'tunic', robe: 'robeGreen', cloth: 'robeGreen', beard: true }, dx: 0, dz: 0 }, { who: { dress: 'tunic', robe: 'robeGreen@-1', beard: true, grey: true, cloth: 'camel' }, dx: 1.4, dz: -.9 }], from: at(-2.6, 19), ref: [3, 23] },
    { ids: [{ who: { dress: 'tunic', robe: 'linen', beard: true, wear: ['turban'] }, dx: 0, dz: 0 }], from: at(7.4, 14), ref: [3, 28] }];
/** where a family stands at its work */ export const WORKING: [number, number][] = PART_X.map(x => [x - 1.6, 5]);
/** The gaps left in the top course: middle, length, height; and where the stone for each lies waiting. */
export const GAPS: { x: number; w: number; h: number; from: [number, number] }[] = [{ x: -8.2, w: 1.5, h: 1, from: at(.6, 15) }, { x: -4.2, w: 3.8, h: 1, from: at(-7.6, 13.4) }, { x: .4, w: 2.5, h: 2, from: at(-3.4, 16.6) }, { x: 5.2, w: 1.5, h: 2, from: at(7.6, 12.6) }, { x: 9, w: 2.5, h: 1, from: at(4.2, 16.6) }];
export const stoneBoxes = (w: number, h: number): Box[] => [[-w / 2, 0, -1.4, w, h, 2.8, h > 1 ? 'stoneL' : 'ashlar@1'], [-w / 2 + .14, h, -1.24, w - .28, .05, 2.5, 'ashlar@1'], [w / 2 - .3, h * .3, 1.38, .16, h * .3, .06, 'ashlar@-1']];
export const HEAPS: [number, number][] = [at(-7, 11.8), at(4.4, 13.8)];
/** `built`: which parts have their family; `set`: which gaps are closed; `height`: the wall once it is whole; `dug`: how far the heaps are cleared. */
export function stretch(o: { built?: number[]; set?: number[]; height?: number; dug?: number[] } = {}): Box[] {
    const l = new Wild(), X0 = PART_X[0]! - PART_W / 2, X1 = PART_X[3]! + PART_W / 2, H = o.height;
    const old = (x: number) => 1 + Math.round(vnoise(x + 20, 8, 3) * 3.4);
    if (H) { rampart(l, -60, 60, x => x < X0 - 6 || x > X1 + 6 ? H - 1 + Math.round(vnoise(x, 3, 4)) : H); }
    else {
        rampart(l, -60, X0, old); rampart(l, X1, 60, old);
        PART_X.forEach((x, i) => { const a = x - PART_W / 2, b = x + PART_W / 2; if (!o.built?.includes(i)) { rampart(l, a, b, m => Math.max(0, Math.round(vnoise(m * 2 + i * 9, 5, 2) * 2.4 - .4)), { seed: i }); return; }
            const cuts = GAPS.filter((g, k) => !o.set?.includes(k) && g.x + g.w / 2 > a && g.x - g.w / 2 < b); let at0 = a; for (const g of cuts) { const l0 = Math.max(a, g.x - g.w / 2), l1 = Math.min(b, g.x + g.w / 2); if (l0 > at0) rampart(l, at0, l0, () => HALF); rampart(l, l0, l1, () => HALF - g.h); at0 = l1; } if (at0 < b) rampart(l, at0, b, () => HALF); });
        GAPS.forEach((g, k) => { if (o.set?.includes(k)) l.add(...spin(stoneBoxes(g.w, g.h), g.x, .16, HALF - g.h)); else if (PART_X.some((x, i) => o.built?.includes(i) && g.x > x - PART_W / 2 && g.x < x + PART_W / 2)) l.add([g.x - g.w / 2, HALF - g.h, -1.5, g.w, .06, 3, 'hide'], [g.x - g.w / 2, HALF - g.h, 1.44, g.w, .16, .1, 'gopherDark']); });
    }
    // the four houses, each hung with its own colour, so near that one steps from the door to the wall
    PART_X.forEach((x, i) => { const k = CLOTH[i]!, w = 4.9, z = -9.4, h = 7 + (i % 2) * .8, X = x - 2.5; l.house(X, z, w, h, 5, i % 2 ? 'camel' : 'tentB'); l.add([X - .3, h - 1.1, z + 5, w + .7, 1.5, .24, k], [X + w, h - 1.1, z - .1, .24, 1.5, 5.3, k], [X - .3, h + .4, z - .3, w + .6, .12, 5.6, `${k}@1`]); for (let j = 0; j < 4; j++) l.add([X + .2 + j * 1.3, h - 1.5, z + 5.02, .7, .5, .2, `${k}@-1`]); });
    HEAPS.forEach((p, i) => { const f = o.dug?.[i]; if (f === undefined || f >= 4) return; const r = rng(i + 31); for (let j = 0; j < 30 - f * 7; j++) { const a = r() * 6.28, d = Math.sqrt(r()) * 2.3, w = .7 + r() * .9, y = Math.max(0, (2.2 - d) * .8 * r()); l.add([p[0] + Math.cos(a) * d - w / 2, y, p[1] + Math.sin(a) * d - w / 2, w, .5 + r() * .5, w, j % 3 ? j % 2 ? 'camel' : 'hide@1' : r() < .4 ? 'charcoal@1' : 'ashlar@-1']); } });
    city(l, 9, -11);
    l.scatter(23, 120, 64, 9, 74, (u, v) => Math.abs(u) < 11.4 && v < 23, .06);
    for (const [u, v, s] of [[-15, 13, 1], [14.6, 15, 1], [-20, 22, 1.1], [22, 11, 1], [9, 26, 1], [-7, 27, 1]] as const) l.olive(...at(u, v), s);
    bits(l, [['grass', -10.4, 9.6], ['stone', 9.8, 18, .7], ['grass', 9, 9.4], ['thorn', -9.8, 19.4], ['grass', .4, 20.6], ['bush', 6.4, 21, .7], ['grass', -5.2, 21.4], ['stone', -13, 6, .9], ['bush', 15, 4, .9], ['stone', 19, 19, 1]]);
    return l.boxes;
}
export const STRETCH_WAY = [[[-60, 12], [-14, 9], [0, 7.4], [16, 8], [70, 12]]];
/** where Nehemiah stands and looks on */ export const OVERSEE: [number, number] = at(-9.8, 8.4);

// ── one hand on the work ───────────────────────────────────────────────────
/** Three who carry loads (4:17), where they stand when they are given them, and where they work afterwards. */
export const HANDS: { who: Folk; at: [number, number]; far: [number, number]; rally: [number, number] }[] = [{ who: { dress: 'tunic', robe: 'robeBlue', cloth: 'camel', beard: true }, at: at(-4.4, 12), far: [-8.4, 5], rally: at(-5.2, 16.4) }, { who: { dress: 'tunic', robe: 'robeGreen', cloth: 'linen', beard: true }, at: at(-.4, 13.6), far: [-1.6, 5], rally: at(-1.2, 18.8) }, { who: { dress: 'tunic', robe: 'robeOchre', beard: true, cloth: 'robeRed' }, at: at(3.8, 12.4), far: [11, 5], rally: at(3, 16.8) }];
export const LOAD_AT: [number, number] = at(-7.4, 18), SPEAR_AT: [number, number] = at(7.6, 16.8), CALL: [number, number] = at(-2.6, 13.8), HORN_AT: [number, number] = at(.2, 13.4);
export const HORNIST: Folk = { dress: 'tunic', robe: 'robeRed', cloth: 'linen', beard: true, wear: ['ram'] };
export const loadBoxes = (): Box[] => [[-.9, 0, -.8, 1.8, .5, 1.6, 'gopherDark'], [-.76, .5, -.66, 1.5, .8, 1.3, 'stoneL'], [-.4, 1.3, -.4, .9, .5, .8, 'stone']], spearBoxes = (): Box[] => [[-.1, 0, -.1, .22, 5.4, .22, 'trunk'], [-.2, 5.2, -.2, .42, .9, .42, 'silver'], [-.4, 0, -.4, .8, .02, .8, 'goatHair']];
/** What the loads and the weapons are taken from. */
export const heapBoxes = (): Box[] => [[-2, 0, -1.6, 1.6, 1, 1.4, 'stone'], [-.2, 0, -2.2, 1.7, .9, 1.4, 'ashlar'], [-1.4, 1, -1.8, 1.4, .8, 1.2, 'ashlar@-1'], [-2.6, 0, .3, 1.2, .7, 1, 'stoneL']], rackBoxes = (): Box[] => [[-2.2, 0, -.9, .3, 3, .3, 'trunk'], [1.6, 0, -.9, .3, 3, .3, 'trunk'], [-2.4, 2.4, -.9, 4.5, .3, .3, 'beam'], ...[-1.5, -.6, .9].flatMap((x): Box[] => [[x, 0, -.6, .18, 5, .18, 'trunk'], [x - .06, 4.9, -.66, .32, .7, .32, 'silver']]), [-2.9, 0, .1, .4, 1.9, 1.9, 'hide'], [-2.96, .6, .7, .1, .7, .7, 'bronze']];
Object.assign(WEAR, { ram: { body: [[-1.02, 2.9, .5, .3, .3, .6, 'hay@1'], [-1.05, 3, .95, .36, .4, .5, 'hay'], [-1.1, 3.2, 1.3, .48, .6, .4, 'hairWhite']] } } satisfies typeof WEAR);
export const GUARD: { who: Folk; at: [number, number] }[] = [{ who: { dress: 'tunic', robe: 'robeGrey', beard: true, cloth: 'robeBlue', wear: ['spear', 'sword'] }, at: at(-9, 15.6) }, { who: { dress: 'tunic', robe: 'camel', beard: true, cloth: 'robeRed', wear: ['spear', 'sword'] }, at: at(6.6, 15.4) }];
export const FIRES: [number, number][] = [at(-4.6, 19), at(4, 19.4)];

// ── the gate, seen from inside the city: the valley lies beyond it ──────────────────────────────────────────
export const GATE_VIEW: Subject = { u: [-11, 10.6], y: [-9.4, 12.4], max: 24 }, OPEN = 2.7;
/** `tower`: courses on the right-hand tower (6 when the work is taken up, 10 when it is done); `whole`: battlements all along. */
export function gateway(o: { tower?: number; whole?: boolean; square?: boolean } = {}): Box[] {
    const l = new Wild(), tw = o.tower ?? 10, side = o.whole ? 8 : 6;
    rampart(l, -64, -OPEN - 4.4, x => side - (o.whole ? 0 : Math.round(vnoise(x, 1, 3))), { top: o.whole }); rampart(l, OPEN + 4.4, 64, x => x < 16 ? o.whole ? 8 : 5 : side - (o.whole ? 0 : Math.round(vnoise(x, 2, 3))), { top: o.whole });
    rampart(l, -OPEN - 4.4, -OPEN, () => 10, { z: 0, d: 5.4, top: true }); rampart(l, OPEN, OPEN + 4.4, () => tw, { z: 0, d: 5.4, top: tw > 9 });
    // the passage: a floor of slabs, the posts and the great beam over it
    l.add([-OPEN, .02, -2.6, OPEN * 2, .1, 6, 'stoneL'], [-OPEN, 0, 2.2, .5, 7.2, .6, 'cedar'], [OPEN - .5, 0, 2.2, .5, 7.2, .6, 'cedar'], [-OPEN - .4, 7.2, 1.9, OPEN * 2 + .8, .9, 1, 'cedar'], [-OPEN, 8.1, -2.4, OPEN * 2, 1.9, 5, 'ashlar'], [-OPEN, 9.6, -2.4, OPEN * 2, .4, 5.1, 'ashlar@1']); for (let x = -OPEN; x < OPEN; x += 1.6) l.add([x, 10, 1.8, 1, .9, .8, 'ashlar@1']);
    // beyond: the road goes down into the valley, terraces, olives, the hill on the other side
    l.hills(-76, 76, -96, -27, (u, v) => (-27 - v) * .3 + Math.sin(u * .16) * 1.8, { keys: ['acacia', 'camel', 'acacia@1', 'hay@-1'], rock: 'ashlar' });
    for (let i = 0; i < 5; i++) for (let x = -44 + i * 5; x < 46; x += 1.8) if (Math.abs(x) > 4) l.add([x, 0, -9.6 - i * 4 + Math.sin(x * .24) * .6, 1.76, .7 + vnoise(x, i, 2) * .5, .9, STONE[Math.floor(vnoise(x * 2, i, 1) * 60) % 6]!]);
    for (const [x, z, s] of [[-9, -12, 1.1], [7, -14, 1.2], [-18, -16, 1], [15, -19, 1.1], [26, -13, 1], [-29, -12, 1.2], [-5.6, -21, 1], [36, -18, 1.1], [-40, -20, 1]] as const) l.olive(x, z, s);
    // within: houses on either hand; the near ground is left open
    const r = rng(12), K = ['tentB', 'camel', 'ashlar', 'tentB'], C = ['robeBlue', 'robeOchre', undefined, 'scarlet', 'robeGreen', undefined];
    for (let i = 0; i < 40; i++) { const side_ = i % 2 ? 1 : -1, u = side_ * (15 + Math.floor(i / 10) * 9 + r() * 2), v = 5 + (i % 10) * 6 + r() * 2 + Math.floor(i / 10) * 1.5; const [x, z] = at(u, v); if (z < 7 || x < -50) continue; l.house(x - 3, z - 2.6, 5.8, 3.6 + r() * 1.8, 5.2, K[i % 4]!, C[i % 6]); }
    for (let i = 0; i < 22; i++) { const [x, z] = at((i % 11 - 5) * 9 + r() * 2, 38 + Math.floor(i / 11) * 9 + r() * 2); l.house(x - 3, z - 2.6, 5.6, 3 + r(), 5, K[i % 4]!); }
    if (!o.square) {
        // timber, stone and lime for the work
        for (const [u, v] of [[-9.4, 13.4], [-8.6, 14.2]] as const) { const [x, z] = at(u, v); l.add([x - 2.6, 0, z, 5.2, .5, .5, 'cedar'], [x - 2.4, .5, z + .1, 5, .4, .4, 'cedar@1']); }
        const stack = (u: number, v: number, n: number) => { const [x, z] = at(u, v); for (let i = 0; i < n; i++) l.add([x + (i % 3) * 1.5 - 2, Math.floor(i / 3) * .9, z - .7, 1.4, .86, 1.3, STONE[(i * 5) % 6]!]); }; stack(8.6, 20.6, 7); stack(-9.6, 20, 5);
        l.jar(...at(-4.4, 21.4)); l.basket(...at(4.6, 22)); l.jar(...at(-10, 16.8));
        bits(l, [['grass', -10, 9.4], ['stone', 5.8, 20.6, .6], ['grass', 10, 17.4], ['grass', -7, 22.6], ['stone', -1.4, 23.4, .6]]);
    }
    l.scatter(27, 60, 60, -60, -14, (u, v) => { const [x, z] = at(u, v); return z > -7 || Math.abs(x) < 3; }, .1);
    return l.boxes;
}
export const GATE_WAY = [[[0, -60], [0, 4], [2, 14], [10, 30], [40, 60]], [[-60, 9], [-20, 8], [2, 9], [30, 8], [60, 10]]];
/** The frame with its pulley beside the tower; the stone on the ground, the man at the rope, Nehemiah up on the wall. */
export const LIFT: [number, number] = [8.4, 4.6], ROPE: [number, number] = [14, 6.4], ON_WALL: P2 = [10.4, .3], WALL_Y = 5;
type P2 = [number, number];
export const frameBoxes = (): Box[] => { const b: Box[] = [[-1.5, 11.4, -.25, 3.2, .5, .5, 'beam'], [-.3, 10.9, -.3, .6, .6, .6, 'bronze']]; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) b.push([s * (1.9 - i * .06) - .2, i, -.2 + (s > 0 ? 0 : 0), .4, 1.02, .4, i % 2 ? 'trunk' : 'beam']); return b; };
/** The rope: from the stone up to the pulley, and from there down to the hand. */
export const ropeBoxes = (y: number): Box[] => { const b: Box[] = [[-.06, y, -.06, .14, 11 - y, .14, 'hay@-1']]; for (let i = 0; i < 16; i++) { const u = i / 16; b.push([u * (ROPE[0] - LIFT[0]) - .06, 11 - u * 8.2 - .55, u * (ROPE[1] - LIFT[1]) - .06, .38, .62, .16, 'hay@-1']); } return b; };
export const blockBoxes = (): Box[] => [[-1.1, 0, -.8, 2.2, 1.1, 1.6, 'ashlar@1'], [-1.16, .4, -.86, 2.32, .14, 1.72, 'hay@-1'], [-.1, -.02, -.86, .2, 1.16, 1.72, 'hay@-1']];
export const PULLER: Folk = { dress: 'tunic', robe: 'robeGreen', cloth: 'camel', beard: true }, MESSENGER: Folk = { dress: 'tunic', robe: 'robeRed', cloth: 'robeOchre', beard: true, tool: 'staff' };
export const COMES: P2[] = [[0, -13], [0, 0], [-1.6, 7.6]];
/** A door leaf standing out from its post at an angle: 0 shut across the way, 1 wide open into the city. */
export function leafBoxes(side: -1 | 1, open: number): Box[] {
    const b: Box[] = [], a = open * Math.PI / 2, n = 6, W = OPEN - .3; for (let i = 0; i < n; i++) { const d = (i + .5) * W / n, x = -side * Math.cos(a) * d, z = Math.sin(a) * d; b.push([x - .26, .15, z - .26, .52, 6.8, .52, i % 2 ? 'gopher' : 'gopherDark']); for (const y of [1, 3.3, 5.6]) b.push([x - .3, y, z - .3, .6, .4, .6, 'bronze']); } return b;
}
export const lyingLeaf = (): Box[] => { const b: Box[] = []; for (let i = 0; i < 5; i++) b.push([-3, 0, -1.2 + i * .5, 6, .4, .48, i % 2 ? 'gopher' : 'gopherDark']); for (const x of [-2.2, 0, 2]) b.push([x, .38, -1.24, .4, .12, 2.56, 'bronze']); return b; };
export const barBoxes = (): Box[] => [[-2.2, 0, -.2, 4.4, .55, .5, 'cedar'], [-2.3, .08, -.24, .3, .4, .58, 'bronze'], [2, .08, -.24, .3, .4, .58, 'bronze']], hookBoxes = (): Box[] => [-1.9, 1.5].flatMap((x): Box[] => [[x, -.3, -.3, .4, 1.1, .3, 'bronze'], [x, -.3, -.3, .4, .28, .9, 'bronze']]);
export const HINGE: Record<-1 | 1, P2> = { [-1]: [-OPEN + .4, 2.8], 1: [OPEN - .4, 2.8] }, LEAVES: P2[] = [at(-6, 13.6), at(3.6, 18)];
export const BELOW: P2 = at(6.6, 10.4);

// ── the square before the Water Gate ───────────────────────────────────────
export const SQUARE_VIEW: Subject = { u: [-11, 10.6], y: [-13, 9], max: 24 }, FLOOR = 2.4;
/** Ezra: grey, in white linen with a blue mantle; the scroll is in his arms until it is opened. */
Object.assign(WEAR, { mantle: { body: [[-.64, 1, -.52, .3, 1.8, 1.04, 'blue'], [.36, 1, -.52, .3, 1.8, 1.04, 'blue'], [-.64, 1, -.54, 1.28, 1.8, .2, 'blue']] }, roll: { body: [[-.2, 1.7, .7, 1.7, .5, .5, 'tent'], [-.4, 1.8, .8, .24, .3, .3, 'trunk'], [1.46, 1.8, .8, .24, .3, .3, 'trunk']] } } satisfies typeof WEAR);
export const EZRA: Folk = { dress: 'tunic', robe: 'linen', cloth: 'linen', beard: true, grey: true, wear: ['mantle', 'roll'], tall: 1.05 };
export const EZRA_WAY: P2[] = [[19.6, 6.8], [16.4, 6.9], [13, 7]], READS: P2 = [0, 8.2];
/** Six at his right hand and seven at his left (8:4). He faces the people. */
export function beside(): Box[] {
    const b: Box[] = [], robes = ['camel', 'robeGrey', 'hide', 'goat', 'camel@-1', 'robeGrey@-1', 'tentB']; const put = (x: number, z: number, i: number) => b.push(...spin(folkBoxes({ dress: 'tunic', robe: robes[i % 7]!, cloth: robes[(i * 3 + 2) % 7]!, beard: true, grey: i % 4 === 1 }, 0), x, z, FLOOR));
    [[-8.2, 5], [-6.3, 5], [-4.4, 5], [-2.5, 5], [-7.2, 6.8], [-5.2, 6.8]].forEach(([x, z], i) => put(x!, z!, i)); [[2.5, 5], [4.3, 5], [6.1, 5], [7.9, 5], [3.4, 6.6], [5.2, 6.6], [7, 6.6]].forEach(([x, z], i) => put(x!, z!, i + 6)); return b;
}
export function square(): Box[] {
    const l = new Wild(); l.boxes = gateway({ whole: true, square: true });
    // the high wooden platform made for this occasion, with its steps
    l.add([-9, 0, 4.2, 18, FLOOR - .3, 5.2, 'gopherDark'], [-9.2, FLOOR - .3, 4, 18.4, .3, 5.6, 'deck']); for (let i = 0; i < 11; i++) l.add([-9 + i * 1.64, 0, 9.36, 1.58, FLOOR - .32, .14, i % 2 ? 'gopher' : 'deckB']); for (let i = 0; i < 4; i++) l.add([9 + i * .9, 0, 5.6, .95, FLOOR - (i + 1) * .48, 3, i % 2 ? 'deck' : 'deckB']);
    l.add(...beside());
    // paving worn flat, awnings and jars at the edges
    const r = rng(8); for (let i = 0; i < 46; i++) { const [x, z] = at((r() - .5) * 26, 13 + r() * 22); l.add([x, .01, z, 1.2 + r(), .05, 1 + r() * .8, r() > .5 ? 'stoneL' : 'ashlar@-1']); }
    for (const [u, v] of [[-10.6, 14.6], [-10, 28], [9.8, 27.4], [12, 16]] as const) l.jar(...at(u, v)); l.basket(...at(-11.6, 17)); l.basket(...at(8.8, 29)); return l.boxes;
}
export const CROWD: { at: P2; folk: Folk[]; off: P2[] }[] = [
    { at: at(-6.6, 18.8), folk: [{ dress: 'tunic', robe: 'robeOchre', beard: true, cloth: 'camel' }, { dress: 'long', robe: 'robeBlue', cloth: 'linen' }, { dress: 'long', robe: 'scarlet', cloth: 'tentB', child: true }], off: [[-.9, -.9], [1, -.6], [-.2, 1.3]] },
    { at: at(.1, 20.4), folk: [{ dress: 'long', robe: 'robeGreen', cloth: 'robeOchre' }, { dress: 'tunic', robe: 'robeRed', beard: true, cloth: 'linen', grey: true }, { dress: 'tunic', robe: 'camel', child: true }], off: [[-1, -.4], [.9, -1], [.8, 1.3]] },
    { at: at(5.4, 21.6), folk: [{ dress: 'tunic', robe: 'robeBlue', beard: true }, { dress: 'long', robe: 'purple@1', cloth: 'camel' }, { dress: 'tunic', robe: 'robeGrey', beard: true, cloth: 'robeGreen' }], off: [[-.9, -.9], [1.1, -.4], [-.2, 1.3]] }];
/** Levites: white linen and a blue headcloth. */ export const LEVITE: Folk = { dress: 'tunic', robe: 'wool', cloth: 'blue', beard: true }, LEVITES: P2[] = [at(-8.6, 15.4), at(-5.8, 14.4), at(.8, 16)], TEACH: P2[] = [at(-3.7, 17.4), at(2.9, 19.8), at(5.6, 18.4)];
/** The scroll in his hands, opened a part of the way. */
export const scrollBoxes = (f: number): Box[] => { const w = .3 + f * 2.2; return [[-w, 0, 0, w * 2, 1.5, .16, 'linen'], ...(f > .3 ? [.3, .6, .9, 1.2].map((y): Box => [-w + .3, y, .15, w * 2 - .6, .08, .05, 'post']) : []), [-w - .3, -.14, -.1, .42, 1.8, .42, 'tent'], [w - .12, -.14, -.1, .42, 1.8, .42, 'tent'], [-w - .2, 1.6, 0, .22, .3, .22, 'trunk'], [w - .02, 1.6, 0, .22, .3, .22, 'trunk']]; };
const TABLE_: P2 = at(1, 24);
/** Those for whom nothing was prepared, and the table from which portions are sent (8:10, 12). */
export const POOR: { who: Folk; at: P2 }[] = [{ who: { dress: 'tunic', robe: 'goatHair@1', beard: true, grey: true }, at: at(-7.4, 23.4) }, { who: { dress: 'long', robe: 'goat', cloth: 'goatHair@1' }, at: at(9.4, 18.6) }, { who: { dress: 'tunic', robe: 'camel@-1', child: true }, at: at(-9.6, 16.6) }];
export const TABLE: P2 = at(1, 24), PORTION_AT: P2[] = [[TABLE_[0] - 1.8, TABLE_[1]], [TABLE_[0], TABLE_[1]], [TABLE_[0] + 1.8, TABLE_[1]]];
export const tableBoxes = (): Box[] => [[-2.6, 0, -1, 5.2, .8, 2, 'gopherDark'], [-2.8, .8, -1.2, 5.6, .2, 2.4, 'deck'], [-2.82, .5, 1.1, 5.64, .5, .12, 'robeRed']], portionBoxes = (i: number): Box[] => [[-.8, 0, -.8, 1.6, .3, 1.6, 'wicker'], [-.6, .3, -.5, .7, .5, .7, i === 1 ? 'purple' : 'logEnd'], [.1, .3, -.2, .6, .4, .6, i === 2 ? 'leafL' : 'hay'], [-.3, .3, .2, .5, .7, .5, 'clay']];
