import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { bits } from '../../field/bits.ts';
import { BEASTS, WEAR, folkBoxes, type Folk } from '../../field/people.ts';
import { Wild, lain, sized, spin, uv } from '../../field/wild.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';
export { at };
type P2 = [number, number];
/** Israel in the third year without rain: burnt grass, grey rock, dark oaks on Carmel, and the sea behind it. */
export const COAST: [number, number, number, number] = [-140, -140, 110, 110];
const PLAIN = ['#cdb98a', '#bfae7e', '#b2a072', '#a39165'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#a9a07a', hillNear: '#8f8a62', line: '#7f7b58', mat: 1, margin: 48 };
const tail: [string, number][] = [['#000000', 0], ['#000000', 0]], bank = '#9a8a5e', water = ['#3f86a3', '#5aa3bb', '#9fd3dc'];
export const DAY: Ground = { tones: ['#cdb685', '#c3ab79', '#d6c191'], dry: ['#c0a876', '#b69d6b', '#cdb685'], path: ['#dccaa2', '#d1be95', '#e6d6b0'], specks: [['#9a8656', .016], ['#8f9158', .008], ...tail], water, bank };
export const DAWN: Ground = { tones: ['#cda98a', '#c39e80', '#d7b696'], dry: ['#bf9b7c', '#b59172', '#cda98a'], path: ['#dabb9d', '#cfaf91', '#e4c8ab'], specks: [['#a07f66', .016], ['#8f8258', .008], ...tail], water, bank };
export const DUSK: Ground = { tones: ['#b48e76', '#aa856d', '#bf9a82'], dry: ['#a7826b', '#9d7862', '#b48e76'], path: ['#be9b84', '#b39079', '#c9a791'], specks: [['#886a5a', .016], ['#75704f', .008], ...tail], water, bank };
export const STORM: Ground = { tones: ['#80806c', '#777864', '#8a8a76'], dry: ['#74745f', '#6b6c58', '#80806c'], path: ['#8f8c78', '#85826f', '#999683'], specks: [['#5f6250', .016], ['#6f8052', .012], ...tail], water: ['#3b5f73', '#4d7488', '#7f9fac'], bank };
// ── who is who ─────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    // a cloak of dark hair over both shoulders and down the back
    mantle: { body: [[-.74, .9, -.64, 1.48, 1.8, .22, 'hide'], [-.76, 1.2, -.6, .2, 1.4, .86, 'hide'], [.56, 1.2, -.6, .2, 1.4, .8, 'hide'], [-.72, 2.56, -.6, 1.44, .3, 1.02, 'hide@1'], [-.7, 1.1, .4, .28, 1.5, .14, 'hide@-1'], [.42, 1.1, .4, .24, 1.5, .14, 'hide@-1']] },
    wrapped: { head: [[-.45, 2.82, -.44, .9, .5, .92, 'hide'], [-.46, 3.44, -.44, .92, .66, .94, 'hide@1'], [-.47, 3.2, -.45, .94, .4, .6, 'hide']] },
    crown: { head: [[-.42, 3.52, -.42, .84, .34, .84, 'gold'], [-.42, 3.86, .24, .2, .24, .18, 'gold@1'], [.22, 3.86, .24, .2, .24, .18, 'gold@1'], [-.1, 3.86, .24, .2, .34, .18, 'gold@1']] },
    band: { head: [[-.4, 3.56, -.38, .8, .22, .8, 'gold@-1']], body: [[-.62, 1.96, -.5, 1.24, .24, 1.02, 'gold@-1']] },
} satisfies typeof WEAR);
export const ELIJAH: Folk = { dress: 'tunic', robe: 'camel', cloth: 'goatHair', beard: true, wear: ['mantle'] }, WIDOW: Folk = { dress: 'long', robe: 'robeBlue@-1', cloth: 'tentB' }, BOY: Folk = { dress: 'tunic', robe: 'robeOchre', child: true };
export const SERVANT: Folk = { dress: 'tunic', robe: 'robeGreen', cloth: 'linen' }, AHAB: Folk = { dress: 'gown', robe: 'purple', cloth: 'gold', beard: true, wear: ['crown'] }, ELISHA: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'camel' };
export const PROPHETS: Folk[] = [0, 1, 2, 3, 4, 5].map((i): Folk => ({ dress: 'gown', robe: i % 2 ? 'robeRed' : 'scarlet', cloth: 'charcoal@1', beard: i % 3 > 0, wear: ['band'] }));
const ROBES = ['robeGrey', 'robeGreen', 'cedar', 'goat', 'robeOchre', 'acacia', 'tentB', 'robeBlue', 'ox', 'linen@-1'];
const one = (i: number, pose?: Folk['pose']): Folk => ({ dress: i % 3 ? 'tunic' : 'long', robe: ROBES[i % 10]!, cloth: ROBES[(i * 3 + 4) % 10]!, beard: i % 3 > 0 && i % 2 > 0, grey: i % 7 === 0, pose });
/** Some of the people, standing together: they are one thing for the finger. */
export const companyBoxes = (g: number, pose?: Folk['pose']): Box[] => [[-2.2, 1.6], [-.5, -1.1], [2, -1.9], [1.1, 1.1]].flatMap(([x, z], i) => spin(folkBoxes(one(g * 7 + i * 3 + 1, pose), i % 2 ? 3 : 0), x!, z!));
export const GROUPS: P2[] = [at(-6.6, 0), at(0, -1.4), at(6.6, 0)];
// ── things of the land ─────────────────────────────────────────────────────
const ROCK = ['stone', 'stoneL', 'stone@-1', 'ashlar@-1'], DRYK = ['acacia@1', 'camel@-1', 'hide@1', 'acacia'];
/** The sea to the edge of the picture, behind a line across it. */
const sea = (l: Wild, v: number) => { const c = v * Math.SQRT2; for (let z = -132; z < c + 132; z += 4) { const x = Math.min(100, c - z); if (x > -134) l.add([-134, 0, z, x + 134, .1, 4, 'blue']); } const r = rng(3); for (let i = 0; i < 90; i++) { const [x, z] = at((r() - .5) * 90, v - 3 - r() * 46); l.add([x, .1, z, 2 + r() * 3, .05, .5, i % 3 ? 'blue@1' : 'linen@-1']); } };
const boulder = (s: number, k = 0): Box[] => sized([[-1.3, 0, -1, 2.6, 1.5, 2, ROCK[k % 4]!], [-1, 0, -1.3, 2, 1.3, 2.6, ROCK[k % 4]!], [-.9, 1.5, -.8, 1.8, .6, 1.6, 'stoneL']], s);
const cliff = (l: Wild, r: () => number, x0: number, x1: number, y0: number, y1: number, z: number, d: number) => { for (let y = y0; y < y1; y += 1.7) for (let x = x0; x < x1; x += 2.6) l.add([x, y, z, Math.min(2.6, x1 - x), Math.min(1.7, y1 - y) + (y + 1.7 >= y1 ? r() * 1.4 : 0), d + r() * .7, ROCK[Math.floor(r() * 4)]!]); };
// ── the brook Cherith ──────────────────────────────────────────────────────
export const BROOK_VIEW: Subject = { u: [-9.2, 9.2], y: [-10.4, 6.6], max: 28 }, BY_BROOK: P2 = at(-1.8, 12.6), SLAB: P2 = at(-3.4, 15.8), PERCH: P3[] = [[...p2(-7.6, 6.4, 2.3)], [...p2(-4, 3.4, 2.3)], [...p2(-.6, 3.6, 2)], [...p2(-8, 12, 1.7)]];
function p2(u: number, v: number, y: number): P3 { const [x, z] = at(u, v); return [x, y, z]; }
const course = (v: number) => 4.6 + Math.sin(v * .21) * 1.5 + Math.sin(v * .53 + 1) * .4;
let brook_: Box[] | undefined;
export function ravine(): Box[] {
    if (brook_) return brook_; const l = new Wild();
    l.hills(-52, 52, -46, 1, (u, v) => { const off = Math.abs(u - course(v)); return off < 3.6 ? 0 : Math.min(15, (1 - v) * .8, (off - 3) * 1.5 + 1); }, { keys: ['camel', 'tentB@-1', 'stoneL', 'camel@-1'], rock: 'stone' });
    l.hills(12, 50, 1, 60, (u, v) => { const n = u - 14.2 - Math.sin(v * .3 + 2) * 1.7 - Math.sin(v * .8) * .8; return n < 0 ? 0 : Math.min(10, 1 + n * .42); }, { keys: ['camel', 'camel@-1', 'tentB@-1', 'stoneL'], rock: 'stone', cell: 3 }); l.hills(-50, -12, 1, 60, (u, v) => { const n = -14.4 + Math.sin(v * .34) * 1.6 + Math.sin(v * .9) * .7 - u; return n < 0 ? 0 : Math.min(9, 1 + n * .42); }, { keys: ['camel', 'camel@-1', 'tentB@-1', 'stoneL'], rock: 'stone', cell: 3 });
    for (let x = -44; x < 46; x += 1) for (let z = -44; z < 46; z += 1) { const [u, v] = uv(x + .5, z + .5); if (v > -34 && v < 42 && Math.abs(u - course(v)) < 2.5) l.add([x, .02, z, 1, .05, 1, (x * 7 + z * 3) % 5 ? 'tentB@-1' : 'stoneL']); }
    l.clearOf(0); PERCH.forEach(([x, y, z], i) => l.add(...spin(sized(boulder(1, i), y / 2.1), x, z)));
    const [sx, sz] = SLAB; l.add([sx - 1.5, 0, sz - 1.1, 3, .7, 2.2, 'stoneL'], [sx - 1.2, .7, sz - .9, 2.4, .12, 1.8, 'ashlar@1']);
    l.elah(...at(-9.4, 1.4), .8); l.elah(...at(9.8, 8.4), .75); bits(l, [['bush', 8, 13, .8], ['stone', 7.8, 17, .7], ['grass', 1.4, 9], ['grass', 1.8, 16], ['grass', 7.6, 10.6], ['stone', -8, 19, .8], ['grass', -5.6, 18.8], ['bush', -9.4, 16.4, .8], ['stone', 1, 19.4, .5]]);
    for (const [u, v] of [[2, 6], [6.6, 4], [1.6, 11.6], [6.9, 14.6]] as const) { const [x, z] = at(u, v); for (let i = 0; i < 4; i++) l.add([x + i * .3, 0, z - i * .2, .16, 1.5 + (i % 3) * .5, .16, i % 2 ? 'leaf' : 'leafB']); }
    brook_ = l.boxes; return brook_;
}
/** The brook itself, 1 full to 0 dried up. */
export function brookBoxes(level: number): Box[] {
    const b: Box[] = []; if (level <= 0) return [[0, 0, 0, .01, .01, .01, 'stone']];
    const r = rng(6); for (let x = -30; x < 30; x += .5) for (let z = -30; z < 30; z += .5) { const [u, v] = uv(x + .25, z + .25), off = Math.abs(u - course(v)); if (v < -16 || v > 32 || off > 1.75 * level) continue; const n = r(); b.push([x, .08, z, .5, .05, .5, off > 1.4 * level ? 'blue@1' : n > .97 ? 'linen@-1' : n > .9 ? 'blue@2' : n > .7 ? 'blue@1' : 'blue']); } return b;
}
export const ravenBoxes = (flap: number): Box[] => sized([[-.5, .3, -.35, 1.1, .6, .7, 'charcoal'], [-.95, .7, -.27, .6, .55, .54, 'charcoal@1'], [-1.4, .8, -.1, .5, .2, .2, 'iron'], [-.9, 1, .24, .14, .14, .06, 'linen'], [.5, .4, -.25, .7, .18, .5, 'charcoal@1'], [-.1, 0, -.2, .1, .3, .1, 'iron'], [-.1, 0, .1, .1, .3, .1, 'iron'],
    ...(flap === 0 ? [[-.4, .5, -.46, 1, .5, .14, 'charcoal@1'], [-.4, .5, .32, 1, .5, .14, 'charcoal@1']] : [[-.4, flap === 1 ? .9 : .3, -1.7, .9, .16, 1.5, 'charcoal@1'], [-.4, flap === 1 ? .9 : .3, .2, .9, .16, 1.5, 'charcoal@1'], [-.2, flap === 1 ? 1.2 : .1, -2.2, .6, .16, .7, 'charcoal'], [-.2, flap === 1 ? 1.2 : .1, 1.5, .6, .16, .7, 'charcoal']]) as Box[]], 1.15);
export const breadBoxes = (): Box[] => [[-.5, 0, -.4, 1, .3, .8, 'logEnd'], [-.4, 0, -.5, .8, .3, 1, 'logEnd'], [-.35, .3, -.35, .7, .1, .7, 'hay'], [-.1, .38, -.3, .16, .06, .6, 'hay@-1']], meatBoxes = (): Box[] => [[-.5, 0, -.3, .9, .4, .6, 'ox'], [-.4, .36, -.2, .7, .12, .4, 'ox@1'], [.36, .1, -.1, .5, .2, .2, 'linen']];
// ── Zarephath, by the sea ──────────────────────────────────────────────────
const town = (l: Wild, seed: number, keep: (x: number, z: number) => boolean, box: [number, number, number, number], n = 60) => { const r = rng(seed), K = ['tentB', 'ashlar', 'camel', 'ashlar@1', 'logEnd'], C = ['robeBlue', undefined, 'scarlet', 'robeOchre', undefined, 'robeGreen'], [x0, z0, x1, z1] = box; let i = 0; for (let x = x0; x < x1; x += 9) for (let z = z0; z < z1; z += 9) { if (i++ > n || !keep(x + 3, z + 3)) continue; if (r() < .12) l.palm(x + 3, z + 3, 7 + r() * 3, i); else l.house(x + r() * 1.4, z + r() * 1.4, 5.6 + r() * 1.4, 3.4 + r() * 2.4, 5.4 + r(), K[i % 5]!, C[(i * 5 + 1) % 6]); } };
export const YARD_VIEW: Subject = { u: [-9.4, 9.4], y: [-10.6, 5.6], max: 28 }, COMES: P2[] = [at(8.2, 20.8), at(8, 16.6), at(6.6, 12)], WIDOW_AT: P2 = at(-3.4, 13.4), BOY_AT: P2 = at(-7.4, 11.6), GUEST: P2 = at(6.6, 12), FLOUR: P2 = at(.2, 10.4), OIL: P2 = at(3.2, 10.4), BOWL: P2 = at(-.4, 15.6), HEARTH: P2 = at(3.8, 16.4), STICKS: P2[] = [at(-7.6, 17.4), at(-3, 19.8)], SERVED: P2[] = [at(6.2, 14.4), at(-4.6, 15.4), at(-7.6, 13.8)];
let yard_: Box[] | undefined;
export function yard(): Box[] {
    if (yard_) return yard_; const l = new Wild(); sea(l, -34);
    l.house(-8, -7, 11, 5.4, 8, 'tentB', 'robeBlue'); l.house(8, -9, 7, 4.4, 7, 'ashlar'); l.house(-21, 1, 7, 4, 7, 'camel', 'robeOchre');
    // the gate of the town, at the back on the right, and its wall
    l.add([19, 0, -13, 2.4, 8, 4, 'ashlar'], [26, 0, -13, 2.4, 8, 4, 'ashlar'], [19, 6.6, -13, 9.4, 1.8, 4, 'ashlar@1'], [28.4, 0, -12, 30, 6, 2.4, 'ashlar@-1'], [6, 0, -14, 13, 6, 2.4, 'ashlar@-1']);
    const [hx, hz] = HEARTH; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; l.add([hx + Math.cos(a) * 1.2 - .35, 0, hz + Math.sin(a) * 1.2 - .35, .7, .5, .7, ROCK[i % 4]!]); } l.add([hx - .9, .02, hz - .9, 1.8, .06, 1.8, 'charcoal']);
    const [mx, mz] = at(-.4, 13.2); l.add([mx - 3.4, .02, mz - 3.4, 6.8, .04, 6.8, 'tent@-1'], [mx - 3.4, .05, mz - 3.4, 6.8, .02, .4, 'robeRed'], [mx - 3.4, .05, mz + 3, 6.8, .02, .4, 'robeRed']);
    bits(l, [['stone', 9, 8, .6], ['grass', -8.8, 8], ['stone', -9.4, 19.6, .6], ['grass', 7.4, 20.4], ['bush', 9.6, 5, .8], ['grass', 1.4, 21]]); l.jar(...at(-9.4, 9.6));
    town(l, 7, (x, z) => (x + z < -20 && x + z > -46 || x < -24 && x + z > -46 || x > 34 && z > -8 || x + z > 44) && !(Math.abs(x - z) < 14 && x + z > 0 && x + z < 60), [-60, -50, 60, 60], 140); yard_ = l.boxes; return yard_;
}
export const YARD_WAY = [[at(40, 34), at(8, 17), at(4, 4), at(20, -12)], [at(8, 17), at(-40, 26)]];
/** The jar of flour with its mouth open, so that one sees that it is not empty; and the jug of oil. */
export const flourBoxes = (): Box[] => [[-1, 0, -1, 2, 2.1, 2, 'clay'], [-1.2, .5, -.9, 2.4, 1.1, 1.8, 'clay'], [-.9, .5, -1.2, 1.8, 1.1, 2.4, 'clay'], [-1.1, 2.1, -1.1, 2.2, .3, 2.2, 'clay@1'], [-.8, 2.34, -.8, 1.6, .16, 1.6, 'linen'], [-.4, 2.5, -.4, .8, .14, .8, 'linen@1']], oilBoxes = (): Box[] => [[-.6, 0, -.6, 1.2, 1.5, 1.2, 'robeOchre'], [-.34, 1.5, -.34, .68, .5, .68, 'robeOchre@1'], [-.44, 1.95, -.44, .88, .2, .88, 'robeOchre'], [-.26, 2.12, -.26, .52, .06, .52, 'hay@1'], [.5, .7, -.12, .4, .8, .24, 'robeOchre@-1']];
export const bowlBoxes = (dough: number): Box[] => [[-1.1, 0, -1.1, 2.2, .5, 2.2, 'gopher'], [-1.25, .45, -1.25, 2.5, .22, 2.5, 'gopherDark'], [-.95, .6, -.95, 1.9, .1, 1.9, dough ? 'tent@-1' : 'linen'], ...(dough ? [[-.6 - dough * .06, .7, -.6 - dough * .06, 1.2 + dough * .12, .16 + dough * .12, 1.2 + dough * .12, 'logEnd@1'] as Box] : [[-.5, .7, -.5, 1, .12, 1, 'linen@1'] as Box])];
export const stickBoxes = (): Box[] => [[-1.4, 0, -.3, 2.8, .26, .26, 'log@-1'], [-1.2, .1, .1, 2.6, .26, .26, 'trunk'], [-1, .3, -.1, 2.2, .24, .24, 'log'], [.4, .3, -.6, .24, .24, 1, 'trunk']], emberBoxes = (n: number, tick = 0): Box[] => [...(n > 0 ? spin(stickBoxes(), 0, .2, .1) : []), ...(n > 1 ? spin(stickBoxes(), .1, -.4, .3) : []), ...(n > 1 ? [[-.5, .5, -.4, .4, .9 + tick * .3, .4, 'fire@2'], [.1, .5, -.2, .4, .7 + (1 - tick) * .4, .4, 'fire@3'], [-.2, .5, .1, .3, .6 + tick * .2, .3, 'flame@3']] as Box[] : [])];
// ── the top of Carmel ──────────────────────────────────────────────────────
export const HILL_VIEW: Subject = { u: [-9.2, 9.2], y: [-10.8, 6.2], max: 28 }, ALTAR: P2 = at(0, 8), BAAL: P2 = at(4, 10), POST: P2 = at(-5.2, 11.6), BULLS: P2[] = [at(-4.6, 19.8), at(1.4, 19.4)], ELIJAH_WAY: P2[] = [at(-8, 18), at(-6.2, 12), at(-3, 7)];
export const DANCE: P2[] = [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 + .3; return [BAAL[0] + Math.cos(a) * 4, BAAL[1] + Math.sin(a) * 4]; });
const hills_: Record<string, Box[]> = {};
/** `baal`: the altar of the prophets of Baal stands before us (the day), or off to the side. `bow`: the people lie on their faces. */
export function carmel(baal: boolean, bow = false): Box[] {
    const key = `${baal}${bow}`; if (hills_[key]) return hills_[key]!; const l = new Wild(), r = rng(9); sea(l, -17);
    l.hills(-70, 70, -17, -9, (u, v) => 1 + Math.abs(Math.sin(u * .4)) * 1.6 + (Math.abs(u) > 14 ? 1.5 : 0) - Math.abs(v + 13) * .1, { keys: DRYK, rock: 'stone', cell: 1.5 }); l.clearOf(0);
    const [bx, bz] = baal ? BAAL : at(16, 3); for (const [x, z, w, h, d] of [[-1.8, -1.8, 3.6, 1.2, 3.6], [-1.5, -1.5, 3, 2.2, 3]] as const) l.add([bx + x, 0, bz + z, w, h, d, 'ashlar@-1']); for (let i = 0; i < 4; i++) l.add([bx - 1.5 + (i % 2) * 2.4, 2.2, bz - 1.5 + (i > 1 ? 2.4 : 0), .6, .5, .6, 'robeRed']); l.add([bx - 1.3, 2.2, bz - .9, 2.6, .3, .36, 'log'], [bx - 1.3, 2.2, bz + .4, 2.6, .3, .36, 'trunk'], [bx - .7, 2.5, bz - 1.2, .36, .3, 2.4, 'log@1'], [bx + .5, 2.5, bz - 1.2, .36, .3, 2.4, 'log']);
    if (baal) { const [x, z] = at(-9.6, 5); for (let i = 0; i < 9; i++) l.add(...spin(stoneBoxes(i), x + (i % 3) * 1.9 - i * .2, z + Math.floor(i / 3) * 1.8, i % 4 === 0 ? .4 : 0)); }
    // the people: behind, and at both sides
    for (let v = -7; v < 26; v += 2.8) for (let u = -34 + (Math.round(v) % 2) * 1.2; u < 35; u += 3) { const a = u + (r() - .5) * .8, b = v + (r() - .5) * .8, n = Math.floor(r() * 91); if (Math.abs(a) < (b < -5.4 ? 0 : 12.4) || Math.abs(a - 16) < 4 && b < 8 && !baal) continue; if (n % 6 === 0) continue; const [x, z] = at(a, b); l.add(...spin(folkBoxes(one(n, bow ? 'bow' : undefined), a > 0 ? 0 : 3), x, z)); }
    for (const [u, v, s] of [[-13, -10, .95], [12.6, -10.4, .9], [-24, -9, 1.1], [25, -9, 1.1], [-22, 30, 1], [21, 31, 1]] as const) l.elah(...at(u, v), s);
    bits(l, [['stone', -9, 15.4, .5], ['grass', 9, 16.6], ['grass', -8.6, 9.4], ['stone', 9.6, 21, .6], ['grass', -9.6, 21.6], ['thorn', 10.4, 12.4, .7]]); l.scatter(5, 60, 56, 26, 58, (u, v) => Math.abs(u) < 16 && v < 38, .3); return hills_[key] = l.boxes;
}
export const HILL_WAY = [[at(-60, 40), at(-9, 17), at(0, 13), at(12, 20), at(60, 34)]];
export const stoneBoxes = (i: number): Box[] => { const k = ['stone', 'stoneL', 'ashlar@-1', 'stone@1'][i * 5 % 4]!; return [[-1, .05, -.84, 2, .84, 1.68, k], [-.84, .05, -1, 1.68, .84, 2, k], [-.8, .88, -.8, 1.6, .1, 1.6, `${k.split('@')[0]}@1`], [-.3 + i % 3 * .2, .97, -.2, .5, .03, .3, 'stone@-1']]; };
/** The place of the nth stone in the altar: three rows of four. */
export const LAID = (n: number): P3 => { const y = Math.floor(n / 4), k = [[-1, -1], [1, -1], [-1, 1], [1, 1]][n % 4]!; return [ALTAR[0] + k[0]! * 1.02, y * .95, ALTAR[1] + k[1]! * 1.02]; };
export const LOOSE: P2[] = Array.from({ length: 12 }, (_, i) => i < 6 ? at(-7.6 + i * 3.04, 17 + [0, .8, .2, 1, .3, .6][i]!) : at(-7.2 + (i - 6) * 2.9, 20.4 + [.4, 0, .6, .1, .5, -.1][i - 6]!)), TOP = 2.9;
export const woodBoxes = (across: boolean): Box[] => [-1.2, -.2, .8].map((o, i): Box => across ? [o, 0, -1.9, .5, .34, 3.8, i % 2 ? 'log' : 'trunk'] : [-1.9, 0, o, 3.8, .34, .5, i % 2 ? 'log@1' : 'log']);
/** The pieces of the bull, covered with a cloth: nothing of the slaughtering is shown. */
export const offeringBoxes = (): Box[] => [[-1.2, 0, -.9, 2.4, .8, 1.8, 'tentB'], [-.9, .8, -.7, 1.8, .3, 1.4, 'tentB@1'], [-.5, 0, -.96, .24, 1.14, 1.92, 'hide'], [.4, 0, -.96, .24, 1.14, 1.92, 'hide']];
export const PILE: P2[] = [at(-6.4, 18.4), at(-2.2, 19), at(2, 19), at(6.4, 18.4)], STACK = (i: number): P3 => [ALTAR[0], TOP + [0, .34, .68, 1.02][i]!, ALTAR[1]];
const RING = 5.1, sector = (x: number, z: number) => { const a = Math.atan2(z, x); return ((Math.PI * .75 - a + Math.PI * 4) % (Math.PI * 2)) / (Math.PI / 4); };
/** The trench round the altar, as far as it is dug (0 to 8 parts), with the earth thrown out beside it and the water in it (0 to 3). */
export function trenchBoxes(dug: number, water = 0): Box[] {
    const b: Box[] = [[0, 0, 0, .01, .01, .01, 'hide']], c = .5; for (let x = -6.5; x < 6.5; x += c) for (let z = -6.5; z < 6.5; z += c) { const px = x + c / 2, pz = z + c / 2, d = Math.hypot(px, pz) - RING; if (sector(px, pz) >= dug) continue; if (Math.abs(d) <= .62) { const w = Math.abs(d) <= [0, .26, .42, .62][water]!; b.push([x, .02, z, c, w ? .08 + water * .02 : .04, c, w ? (Math.round(x * 6 + z * 10) % 7 ? 'blue' : 'blue@2') : Math.abs(d) > .38 ? 'hide@-1' : 'face@-1']); } else if (d > .62 && d < 1.06) b.push([x, 0, z, c, .24 + ((x * 4 + z * 6) % 3 + 3) % 3 * .1, c, 'cedar@-1']); } return b;
}
export const ROUND: P2[] = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * .75 - i * Math.PI / 4; return [ALTAR[0] + Math.cos(a) * 6.7, ALTAR[1] + Math.sin(a) * 6.7]; });
/** Four men with four jars, between the altar and the trench: two at the sides, two in front. */
export const POURERS: { at: P2; who: Folk }[] = [[-2.9, 2.9], [2.9, -2.9], [-.6, 3.5], [3.5, -.6]].map(([x, z], i) => ({ at: [ALTAR[0] + x!, ALTAR[1] + z!], who: { dress: 'tunic', robe: ['robeGreen', 'robeBlue', 'robeOchre', 'cedar'][i]!, cloth: ['tentB', 'camel', 'goat', 'linen'][i]!, pose: 'raise' } }));
export const FETCH: P2[] = [at(-8.6, 14.6), at(8.6, 14.6), at(-3.4, 19.4), at(3.4, 19.4)];
/** A jar held up beside the head; tipped, its water falls on the wood. The way to the altar is `dx, dz`. */
export function jarBoxes(tip: boolean, dx = 0, dz = 0, t = 0): Box[] {
    const b: Box[] = [[-.6, 0, -.6, 1.2, 1, 1.2, 'clay'], [-.5, 1, -.5, 1, .3, 1, 'clay@1'], [-.34, 1.3, -.34, .68, .4, .68, 'clay'], [-.44, 1.65, -.44, .88, .16, .88, 'clay@1']]; if (!tip) return b;
    const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, o: Box[] = [[-.6 , 0, -.6, 1.2, 1.1, 1.2, 'clay'], [-.44 + ux * .8, .1, -.44 + uz * .8, .88, .86, .88, 'clay@1'], [-.4 + ux * 1.2, .16, -.4 + uz * 1.2, .8, .7, .8, 'clay']];
    for (let i = 0; i < 7; i++) { const d = 1.5 + i * .16; o.push([ux * d - .2, .3 - i * i * .07 - .3, uz * d - .2, .4, .5, .4, (i + t) % 3 ? 'blue@1' : 'linen']); } return o;
}
/** The whole altar at once, for the parts in which it no longer changes stone by stone, and as the fire eats it: 0 whole, 1 no offering, 2 no wood, 3 the stones half gone, 4 nothing but burnt ground. */
export function altarBoxes(eaten = 0, wet = true): Box[] {
    const b: Box[] = [[-3, .02, -3, 6, .05, 6, eaten > 2 ? 'charcoal@1' : 'hide@1'], [-2.4, .05, -3.6, 4.8, .03, 7.2, eaten > 2 ? 'charcoal@1' : 'hide@1'], [-3.6, .05, -2.4, 7.2, .03, 4.8, eaten > 2 ? 'charcoal@1' : 'hide@1']];
    const rows = eaten > 3 ? 0 : eaten > 2 ? 1 : 3; for (let i = 0; i < rows * 4; i++) { const [x, y, z] = LAID(i); b.push(...spin(stoneBoxes(i), x - ALTAR[0], z - ALTAR[1], y)); }
    if (eaten < 2) for (let i = 0; i < 3; i++) b.push(...spin(woodBoxes(i % 2 > 0), 0, 0, TOP + i * .34)); if (eaten < 1) b.push(...spin(offeringBoxes(), 0, 0, TOP + 1.02));
    if (wet && eaten < 1) { const r = rng(4); for (let i = 0; i < 26; i++) { const s = i % 2, a = (r() - .5) * 3.6, y = r() * 2.3; b.push(s ? [a, y, 1.98, .2, .7, .12, 'blue@1'] : [1.98, y, a, .12, .7, .2, 'blue@1']); } } return b;
}
/** Fire only: ragged tongues over the whole altar, wide and low; and `fallBoxes`, scraps of it coming down from the sky. */
export function flameBoxes(v: number, h = 1): Box[] {
    const b: Box[] = [], r = rng(50 + v * 9); for (let i = 0; i < 46; i++) {
        const a = i * 2.4, d = 3.3 * Math.sqrt((i + .5) / 46), x = Math.cos(a) * d, z = Math.sin(a) * d, n = r(), t = (5 - d * 1.05 + ((i * 7 + v * 5) % 4) * .55 + n) * h, w = .62 + n * .3, y = d > 2.3 ? -1.2 * n * h : -.2, k = i % 3;
        b.push([x - w / 2, y, z - w / 2, w, t * .52, w, k ? 'fire@1' : 'robeRed@1'], [x - w * .36, y + t * .36, z - w * .36, w * .72, t * .38, w * .72, k === 1 ? 'fire@3' : 'fire@2'], [x - w * .2 + (n - .5) * .2, y + t * .66, z - w * .2, w * .42, t * .34, w * .42, 'flame@3']);
    } return b;
}
export function fallBoxes(v: number): Box[] { const b: Box[] = [], r = rng(70 + v); for (let i = 0; i < 80; i++) { const y = r() * 17, w = .8 + (1 - y / 17) * 2.2, x = (r() - .5) * 2 * w, z = (r() - .5) * 2 * w, s = .24 + r() * .34; b.push([x, y, z, s, 1.4 + r() * 2, s, ['fire@2', 'fire@3', 'flame@3', 'fire@1'][i % 4]!]); } return b; }
/** The shadow of a post in the ground: morning, noon, afternoon, evening (0 to 3). It is what turns, not the sun that we would have to look into. */
export const shadeTip = (s: number): P2 => { const a = Math.PI + s * Math.PI / 3, n = 2.6 + Math.abs(s - 1.5) * 1.2; return [POST[0] + Math.cos(a) * n, POST[1] + Math.sin(a) * n]; };
export function shadeBoxes(s: number): Box[] { const [tx, tz] = shadeTip(s), b: Box[] = []; for (let i = 0; i <= 12; i++) { const w = i > 10 ? 1 : .56; b.push([(tx - POST[0]) * i / 12 - w / 2, .03, (tz - POST[1]) * i / 12 - w / 2, w, .03, w, 'goatHair']); } return b; }
export const postBoxes = (): Box[] => [[-.24, 0, -.24, .48, 5, .48, 'trunk'], [-.45, 4.8, -.45, .9, .5, .9, 'gold@-1'], [-.7, 0, -.6, 1.4, .4, 1.2, 'stone']];
// ── the summit, over the sea ───────────────────────────────────────────────
export const SUMMIT_VIEW: Subject = { u: [-9, 9], y: [-9.6, 11.4], max: 28 }, PRAYS: P2 = at(-4.6, 13.4), WAITS: P2 = at(-1, 14.4), LEDGE: P2 = at(4.4, 5.6), CLOUD = (f: number): P3 => p2(2.2 - f * 1.6, -9, 4.4 + f * 4);
let summit_: Box[] | undefined;
export function summit(): Box[] {
    if (summit_) return summit_; const l = new Wild(); sea(l, -1); l.hills(-60, 60, -1, 3, (u, v) => 1.2 + Math.abs(Math.sin(u * .5)) * 1.2 - Math.abs(v - 1.4) * .5 + (Math.abs(u) > 9 ? 1.6 : 0) - (Math.abs(u - 4.4) < 2.4 ? 1 : 0), { keys: ['stone', 'stoneL', 'acacia', 'camel@-1'], rock: 'stone@-1', cell: 1.5 }); l.clearOf(0);
    const [x, z] = at(4.4, 4.4); l.add([x - 2, 0, z - 2, 4, .5, 4, 'stoneL'], [x - 1.6, .5, z - 1.6, 3.2, .3, 3.2, 'ashlar@-1']);
    l.elah(...at(-10, 5), 1); l.elah(...at(10.6, 11), .85); bits(l, [['stone', -7.6, 9, .8], ['grass', -2, 8.4], ['bush', 8.4, 16.4, .8], ['stone', 6.8, 13, .5], ['grass', 1.6, 18.4], ['grass', -8.6, 17], ['thorn', -6, 19, .7], ['stone', 4.4, 19, .6]]); l.scatter(8, 90, 56, 4, 58, (u, v) => Math.abs(u) < 13 && v < 34, .22); summit_ = l.boxes; return summit_;
}
export const SUMMIT_WAY = [[at(-60, 34), at(-4, 14), at(4.4, 6)], [at(-4, 14), at(20, 60)]];
/** 0 as small as a hand, seen far off, to 4, over the whole sky. A cloud and nothing else. */
export function cloudBoxes(n: number): Box[] { const b: Box[] = [], w = [1.4, 2.4, 5, 11, 24][n]!, r = rng(12), k = n > 2 ? ['goatHair@2', 'stone@-1', 'iron@2'] : ['linen', 'tent', 'tentB@1'], c = [4, 9, 18, 34, 60][n]!; for (let i = 0; i < c; i++) { const u = (r() - .5) * 2 * w * .7, y = r() * w * .22, s = w * (.2 + r() * .16), [x, z] = at(u, 0); b.push([x - s / 2, y, z - s / 2, s, s * .4, s, k[i % 3]!]); } return b; }
// ── the road to Jezreel ────────────────────────────────────────────────────
export const ROAD_VIEW: Subject = { u: [-9.4, 9.4], y: [-10, 5.6], max: 28 }, RUN: P2[] = [at(.6, 14.4), at(3, 11.6), at(5.4, 9), at(7.6, 6.6)], BEHIND: P2 = [-1.6, 8];
BEASTS.chariot = pose => { const w = pose % 2, b: Box[] = []; for (const z of [-1.1, 1.1]) b.push([-7.2, 1.7, z - .6, 3.4, 1.3, 1.2, 'horse'], [-8, 2.6, z - .4, 1.2, 1.7, .8, 'horse'], [-8.9, 3.7, z - .4, 1.5, .8, .8, 'horse@1'], [-7.4, 3.2, z - .1, .8, 1.3, .2, 'charcoal'], [-3.9, 1.6, z - .14, .3, 1.2, .28, 'charcoal'], [-7 + w * .4, 0, z - .5, .36, 1.8, .36, 'horse@-1'], [-6.6 - w * .4, 0, z + .2, .36, 1.8, .36, 'horse@-1'], [-4.6 + w * .4, 0, z - .5, .36, 1.8, .36, 'horse@-1'], [-4.2 - w * .4, 0, z + .2, .36, 1.8, .36, 'horse@-1'], [-6.4, 3, z - .62, 1.2, .14, 1.24, 'purple']);
    b.push([-4, 1.5, -.1, 3.2, .2, .2, 'gopherDark'], [-1, 1.1, -1.2, 2.6, .24, 2.4, 'gopher'], [-1, 1.3, -1.3, .24, 1.9, 2.6, 'purple'], [-1, 1.3, 1.1, 2.4, 1.3, .2, 'purple'], [-1, 1.3, -1.3, 2.4, 1.3, .2, 'purple'], [-1.06, 3.1, -1.34, .36, .2, 2.7, 'gold'], [-1, 2.6, 1.08, 2.4, .16, .26, 'gold']); for (const z of [-1.7, 1.4]) b.push([-.4, 0, z, 1.6, 2.2, .3, 'gopherDark'], [-.7, .3, z, 2.2, 1.6, .3, 'gopherDark'], [.1, .8, z - .04, .6, .6, .4, 'gold']);
    return [...b, ...spin(folkBoxes({ ...AHAB }, 1), .5, 0, 1.2)]; };
let road_: Box[] | undefined;
export function jezreel(): Box[] {
    if (road_) return road_; const l = new Wild(); l.hills(-80, 80, -46, -14, (u, v) => Math.min(9, (-14 - v) * .5) * (.6 + Math.abs(Math.sin(u * .09)) * .8), { keys: DRYK, cell: 3 });
    for (const [u, v, k] of [[-9, -5, 'bare'], [1, -7, 'stubble'], [-19, 3, 'stubble'], [15, -5, 'bare'], [-11, 27, 'stubble'], [11, 27, 'bare'], [22, 14, 'stubble'], [1, 33, 'bare']] as const) { const [x, z] = at(u, v); l.crop(x - 4, z - 4, x + 4, z + 4, k, 9); }
    const [x, z] = at(24, -14); for (let i = 0; i < 9; i++) l.house(x + (i % 3) * 7, z + Math.floor(i / 3) * 7, 5.6, 4 + (i * 7) % 4, 5.6, ['ashlar', 'tentB', 'camel'][i % 3]!); l.olive(...at(-8.6, 5.4), .9); l.olive(...at(10.4, 17.6), .9); l.olive(...at(-13, 13), 1);
    bits(l, [['stone', 4.4, 19.4, .6], ['grass', -6.4, 11.4], ['grass', 6, 14.4], ['bush', 9.4, 2.6, .9], ['stone', -1, 7.6, .5], ['grass', -9, 16.6], ['grass', 1.4, 20.6]]); l.scatter(3, 60, 56, -12, 58, (u, v) => Math.abs(u) < 12 && v > -2 && v < 24 || Math.abs(u) < 14 && v > 20 && v < 36 || u > 14 && v < 4, .3); road_ = l.boxes; return road_;
}
export const ROAD_WAY = [[at(-40, 48), at(-5.6, 21), at(7.6, 6.6), at(28, -14)]];
export const puddle = (): Box[] => { const b: Box[] = []; for (const [u, v, s] of [[-7, 14.6, 1.6], [3.4, 16, 2], [7.4, 12.6, 1.4], [-3.6, 9.6, 1.7]] as const) { const [x, z] = at(u, v); b.push([x - s, .03, z - s * .6, s * 2, .03, s * 1.2, 'blue@1'], [x - s * .6, .03, z - s, s * 1.2, .03, s * 2, 'blue@1']); } return b; };
// ── the broom tree ─────────────────────────────────────────────────────────
export const BROOM_VIEW: Subject = { u: [-9, 9], y: [-9.6, 6.4], max: 28 }, BROOM: P2 = at(-3.4, 8.6), SLEEPS: P2 = at(-2, 13), FOOD: P2[] = [at(3.4, 14), at(6.4, 12.4)];
let broom_: Box[] | undefined;
export function broom(): Box[] {
    if (broom_) return broom_; const l = new Wild(); l.hills(-80, 80, -50, -8, (u, v) => Math.min(8, (-8 - v) * .4) * (.4 + Math.abs(Math.sin(u * .07 + 1))), { keys: ['camel', 'tentB@-1', 'camel@-1'], cell: 3 });
    const [x, z] = BROOM; for (let i = 0; i < 9; i++) { const a = i * .7, d = .5 + (i % 3) * .5; l.add([x + Math.cos(a) * d * .5 - .14, 0, z + Math.sin(a) * d * .5 - .14, .28, 3.4, .28, 'trunk'], [x + Math.cos(a) * d - .14, 2, z + Math.sin(a) * d - .14, .28, 2.4, .28, 'acacia@-1']); }
    l.add([x - 2.6, 3.4, z - 2.2, 5.2, 1.3, 4.4, 'acacia'], [x - 2, 3, z - 2.8, 4, 1.3, 5.6, 'acacia@1'], [x - 1.8, 4.6, z - 1.6, 3.6, 1.1, 3.2, 'acacia@1'], [x - 3.1, 3.7, z - .8, 1, .8, 1.8, 'acacia@1'], [x + 2.2, 3.6, z - 1, 1.1, .8, 2, 'acacia']); for (let i = 0; i < 22; i++) { const a = i * 2.4, d = 1 + (i % 4) * .5; l.add([x + Math.cos(a) * d, 4 + (i % 3) * .5, z + Math.sin(a) * d + .4, .3, .3, .3, 'linen']); }
    bits(l, [['stone', -8, 14.4, .8], ['stone', 7.6, 7.4, 1], ['thorn', -8, 6.4, .8], ['grass', 1.6, 18], ['stone', 5, 18.4, .6], ['thorn', 8.6, 17, .7], ['grass', -6, 18.4], ['stone', 1.8, 6, .5]]); l.scatter(14, 110, 56, -8, 58, (u, v) => Math.abs(u) < 10.4 && v > 2 && v < 21, 0); broom_ = l.boxes; return broom_;
}
export const BROOM_WAY = [[at(-50, 30), at(0, 17), at(50, 12)]];
export const asleep = (): Box[] => spin(lain(folkBoxes({ ...ELIJAH, wear: ['mantle'] }, 0)), -2, 0, .06);
export const cakeBoxes = (): Box[] => [[-1, 0, -.9, 2, .3, 1.8, 'charcoal'], [-.6, .24, -.5, .5, .14, .4, 'fire@2'], [.3, .24, .1, .5, .14, .4, 'fire@1'], ...spin(sized(breadBoxes(), 1.2), 0, 0, .34)], waterJar = (): Box[] => sized([[-.7, 0, -.7, 1.4, 1.2, 1.4, 'clay'], [-.6, 1.2, -.6, 1.2, .3, 1.2, 'clay@1'], [-.36, 1.5, -.36, .72, .5, .72, 'clay'], [-.48, 1.95, -.48, .96, .18, .96, 'clay@1'], [-.3, 2.1, -.3, .6, .06, .6, 'blue@1']], .9);
// ── the cave on Horeb ──────────────────────────────────────────────────────
export const STAY_VIEW: Subject = { u: [-7.8, 7.8], y: [-7.8, 6], max: 28 };
export const HOREB_VIEW: Subject = { u: [-9, 9], y: [-10, 8], max: 28 }, CLIMB: P2[] = [at(-7.8, 18.4), at(-1, 17), at(4.4, 13), [-.6, 1.6]], IN_CAVE: P2 = [-.6, -2], AT_MOUTH: P2 = [.4, 3.6];
let horeb_: Box[] | undefined;
export function horeb(): Box[] {
    if (horeb_) return horeb_; const l = new Wild(), r = rng(23);
    cliff(l, r, -40, -5, 0, 13, -7, 8); cliff(l, r, 4.4, 44, 0, 12, -7, 8); cliff(l, r, -5, 4.4, 6.6, 14, -7, 8); l.add([-5, 0, -7.4, 9.4, 7, .8, 'charcoal'], [-5, .02, -6.6, 9.4, .06, 8, 'goatHair@1'], [-5, 0, -6.6, .6, 6.6, 7, 'charcoal@1'], [3.8, 0, -6.6, .6, 6.6, 7, 'charcoal@1']);
    for (let i = 0; i < 40; i++) { const x = -40 + i * 2.1, h = 13 + 3 * Math.abs(Math.sin(i * .8)) + r() * 2; l.add([x, 11, -14 - r() * 3, 3, h - 6, 7, ROCK[i % 4]!]); } for (const [x, z, s] of [[-7.6, 2.4, 1.1], [7.4, 2.6, 1.2], [-11, 3.6, .9], [12, 3.4, .8]] as const) l.add(...spin(boulder(s, 2), x, z)); l.clearOf(0);
    bits(l, [['stone', -8.4, 13, .7], ['thorn', 7.8, 16, .8], ['stone', 1.4, 20.4, .5], ['stone', 8.4, 10.8, .5], ['grass', -4.6, 13], ['stone', -5, 20.6, .6]]); l.scatter(19, 90, 56, 6, 58, (u, v) => Math.abs(u) < 10 && v < 22, 0); l.hills(-70, -14, 6, 60, u => Math.min(9, (-14 - u) * .5), { keys: ROCK, cell: 3 }); l.hills(16, 70, 10, 60, u => Math.min(9, (u - 16) * .5), { keys: ROCK, cell: 3 }); horeb_ = l.boxes; return horeb_;
}
export const HOREB_WAY = [[at(-40, 40), at(-8.6, 18.4), at(-1, 17), at(4.4, 13), [0, 4]]];
export const TUMBLE: { from: P3; to: P3; s: number }[] = [{ from: [-8, 14, 1], to: [-9.6, 0, 8.6], s: .8 }, { from: [6, 13, 1], to: [8.4, 0, 6.4], s: .7 }, { from: [-13, 14, 1], to: [-4.6, 0, 9.4], s: .6 }, { from: [10, 13, 1], to: [12.6, 0, 9], s: .8 }];
export const tumbleBoxes = (i: number): Box[] => boulder(TUMBLE[i]!.s, i);
/** The wind, as one sees it: streaks of dust and torn twigs going across. */
export const gustBoxes = (i: number): Box[] => { const r = rng(i + 3), b: Box[] = []; for (let k = 0; k < 9; k++) { const y = r() * 1.8, z = r() * 2.4; b.push([k * .8, y, z - k * .8, 1.3, .16, .16, i % 2 ? 'tent' : 'linen@-1']); } b.push([1, .4, .4, .6, .16, .16, 'acacia'], [4, 1.2, -2.6, .5, .2, .2, 'hide']); return b; };
export const crackBoxes = (n: number): Box[] => { const b: Box[] = [[0, 0, 0, .01, .01, .01, 'gap']]; for (let i = 0; i < n; i++) { const [x, z] = at(-8.4 + i * 1.15, 9.4 + Math.sin(i * 1.7) * 1.1); b.push([x - .8, .03, z - .3, 1.6, .03, .5, 'gap'], [x - .2, .03, z - .9, .5, .03, 1.5, 'gap']); if (i % 3 === 1) b.push([x, .03, z, .4, .03, 2.2, 'gap']); } return b; };
export function brushBoxes(v: number, h: number): Box[] { const b: Box[] = [[0, 0, 0, .01, .01, .01, 'fire']]; if (h <= 0) return b; const r = rng(80 + v * 5); for (let i = 0; i < 24; i++) { const [x, z] = at(-9.6 + i * .82, 10.8 + Math.sin(i * 1.3) * .9), t = (1.1 + ((i * 5 + v * 2) % 4) * .34 + r() * .5) * h; b.push([x - .5, 0, z - .4, 1, t * .5, .8, 'fire@1'], [x - .36, t * .4, z - .3, .72, t * .5, .6, 'fire@3'], [x - .2, t * .8, z - .16, .4, t * .45, .36, 'flame@3']); } return b; }
// ── the field of Elisha ────────────────────────────────────────────────────
export const PLOUGH_VIEW: Subject = { u: [-9.4, 9.4], y: [-10, 5.4], max: 28 }, ARRIVES: P2[] = [at(8.2, 20.6), at(7.4, 17), at(4.4, 15.4)], ELISHA_AT: P2 = at(-.4, 13), FOLLOWS: P2 = at(1.6, 15.8);
const yoke = (): Box[] => [[-6.6, 2.4, -1.9, .4, .3, 3.8, 'gopherDark'], [-6.4, 1.6, -.12, 5.4, .24, .24, 'gopher'], [-1.4, .2, -.16, .3, 2, .32, 'gopherDark'], [-1.7, 0, -.2, 1.1, .4, .4, 'iron@1'], [-1.2, 1.9, -.1, 1.2, .2, .2, 'gopherDark']];
BEASTS.team = pose => [-1.4, 1.4].flatMap(z => sized(BEASTS.bull!(pose), .82).map(([x, y, zz, w, h, d, k]): Box => [x - 4.8, y, zz + z, w, h, d, k])).concat(yoke());
BEASTS.bull = () => [[-2.1, 1.1, -.85, 4.4, 2, 1.7, 'ox'], [-2.3, 2, -.8, 1.4, 1.5, 1.6, 'ox@-1'], [-3.5, 2, -.6, 1.3, 1.2, 1.2, 'ox'], [-3.8, 1.9, -.4, .4, .7, .8, 'tentB'], [-3.2, 3.2, -1, .3, .3, .5, 'linen'], [-3.2, 3.2, .5, .3, .3, .5, 'linen'], [-3.2, 3.4, -1.1, .3, .5, .2, 'linen'], [-3.2, 3.4, .9, .3, .5, .2, 'linen'], [-3.52, 2.7, -.62, .1, .2, .2, 'charcoal'], [-3.52, 2.7, .42, .1, .2, .2, 'charcoal'], [-1.9, 0, -.75, .5, 1.2, .5, 'ox@-1'], [-1.9, 0, .25, .5, 1.2, .5, 'ox@-1'], [1.5, 0, -.75, .5, 1.2, .5, 'ox@-1'], [1.5, 0, .25, .5, 1.2, .5, 'ox@-1'], [2.3, 1, -.1, .16, 1.8, .2, 'ox@-1']];
let plough_: Box[] | undefined;
/** Twelve teams of oxen (19:19): eleven of them ahead, each with its man; the twelfth is Elisha's own. */
export function plough(): Box[] {
    if (plough_) return plough_; const l = new Wild(), [ex, ez] = ELISHA_AT; l.add([-46, 0, -44, 72, .06, 62, 'camel@-1']); for (let z = -43; z < 18; z += 1.7) l.add([-46, .06, z, 72, .14, .7, 'cedar']); l.clearOf(0);
    for (let i = 1; i < 12; i++) { const row = Math.floor((i + 1) / 3), col = (i + 1) % 3, x = ex + 4 - col * 13 - (row % 2) * 5, z = ez - row * 8.4 + 1; l.add(...spin([...BEASTS.team!(i % 2)], x, z), ...spin(folkBoxes({ ...one(i * 3 + 1), dress: 'tunic', pose: 'give' }, 1), x + .8, z)); }
    l.hills(-80, 80, -80, -44, (u, v) => Math.min(8, (-44 - v) * .5) * (.5 + Math.abs(Math.sin(u * .08))), { keys: DRYK, cell: 4 }); l.olive(...at(9.6, 9), .9); l.olive(...at(-10.6, 25), 1); l.olive(...at(17, 22), 1); bits(l, [['stone', 9.4, 14, .5], ['grass', 2.4, 21], ['stone', -6, 21.4, .6], ['grass', -2.4, 23], ['bush', 11, 18, .9]]); l.scatter(6, 60, 56, 22, 58, (u, v) => Math.abs(u) < 14 && v < 36, .3); plough_ = l.boxes; return plough_;
}
export const PLOUGH_WAY = [[at(40, 26), at(9, 21), at(4, 17), at(-40, 34)]];
export const cloakBoxes = (): Box[] => [[-1, 0, -.8, 2, .4, 1.6, 'hide'], [-.8, .4, -.7, 1.6, .3, 1.4, 'hide@1'], [-.4, .7, -.5, .9, .2, 1, 'hide']];
