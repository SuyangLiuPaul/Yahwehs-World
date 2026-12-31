import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng, vnoise } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { WEAR, folkBoxes, type Beast, type Folk } from '../../field/people.ts';
import { Wild, lain, sized, spin, uv } from '../../field/wild.ts';
import type { Ground, Subject } from '../../field/scene.ts';
export { at };
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const PLAIN = ['#e6cf9c', '#dcc48e', '#d1b780', '#c6aa72'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#c9ad7c', hillNear: '#b99a68', line: '#a48455', mat: 1, margin: 48 };
const rock = { bank: '#a48455' };
export const SAND: Ground = { tones: ['#d9bf8a', '#d1b680', '#e1c996'], dry: ['#cfb47c', '#c7ab73', '#d9bf8a'], path: ['#c9aa78', '#bf9f6d', '#d3b685'], specks: [['#b3935f', .014], ['#efe0b8', .006], ['#000000', 0], ['#000000', 0]], ...rock };
export const DUSK: Ground = { tones: ['#a88f86', '#9f867f', '#b29a8e'], dry: ['#a18880', '#988079', '#ab9389'], path: ['#96807b', '#8d7773', '#a08a83'], specks: [['#836f6e', .014], ['#c4aea0', .006], ['#000000', 0], ['#000000', 0]], ...rock };
export const HOT: Ground = { tones: ['#ecca84', '#e6c178', '#f2d592'], dry: ['#e4bf76', '#dcb56b', '#ecca84'], path: ['#dcb475', '#d3a968', '#e5c083'], specks: [['#c79a58', .016], ['#fff0c4', .008], ['#000000', 0], ['#000000', 0]], ...rock };
export const DEEP: Ground = { tones: ['#234a5e', '#1f4356', '#285166'], dry: ['#214658', '#1d3f50', '#264c5f'], path: ['#2b5569', '#264d60', '#305d72'], specks: [['#3f7a72', .012], ['#5f98a4', .004], ['#000000', 0], ['#000000', 0]], bank: '#1b3a49' };
export const CALM = { tones: ['#3a86ad', '#56a3c4', '#a6dbe6'] }, STORM = { tones: ['#2f5370', '#41688a', '#9dbccb'], rain: true };
// ── who is who ─────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    crown: { head: [[-.42, 3.62, -.4, .84, .24, .8, 'gold'], [-.36, 3.86, -.34, .72, .5, .68, 'scarlet'], [-.24, 4.36, -.22, .48, .3, .44, 'gold@1']] },
    royal: { body: [[-.66, 1.0, -.54, 1.32, 1.1, 1.08, 'purple'], [-.66, 2.06, -.54, 1.32, .78, 1.08, 'purple'], [-.68, 1.0, -.56, 1.36, .2, 1.12, 'gold'], [-.68, 2.0, -.56, 1.36, .16, 1.12, 'gold'], [-.1, 1.2, .54, .28, 1.6, .06, 'gold'], [.66, 1.2, -.14, .06, 1.6, .28, 'gold']] },
    weed: { head: [[-.5, 3.5, -.46, 1, .62, .92, 'leafD'], [-.62, 2.7, -.2, .3, 1.1, .4, 'leaf'], [.36, 2.6, -.4, .3, 1.2, .4, 'leafD'], [-.4, 2.5, .36, .24, 1.2, .2, 'leaf'], [.1, 2.9, .4, .3, .9, .16, 'leafL'], [-.1, 3.1, .42, .5, .22, .16, 'leafD']], body: [[-.7, 1.9, -.52, 1.4, .24, 1.04, 'leafD'], [-.66, 1.3, .44, .3, 1.2, .16, 'leaf'], [.5, 1.1, .2, .26, 1.4, .3, 'leafD']] },
    halfweed: { head: [[-.5, 3.62, -.46, 1, .4, .92, 'leafD'], [.36, 2.8, -.4, .24, 1, .3, 'leaf']], body: [[.5, 1.3, .2, .22, 1, .3, 'leafD']] },
} satisfies typeof WEAR);
export const JONAH: Folk = { dress: 'tunic', robe: 'scarlet', cloth: 'linen', beard: true };
export const CAPTAIN: Folk = { dress: 'tunic', robe: 'robeOchre', cloth: 'robeBlue', beard: true };
export const CREW: Folk[] = [{ dress: 'tunic', robe: 'robeBlue', beard: true }, { dress: 'tunic', robe: 'robeGreen', cloth: 'camel', beard: true }, { dress: 'tunic', robe: 'camel', beard: true }];
export const KING: Folk = { dress: 'tunic', robe: 'tentB', beard: true, wear: ['royal', 'crown'], tall: 1.1 };
export const SACK = 'goatHair';
export const CITY: Folk[] = [{ dress: 'tunic', robe: 'robeBlue', beard: true }, { dress: 'long', robe: 'robeGreen', cloth: 'tentB' }, { dress: 'long', robe: 'purple', cloth: 'camel', child: true }, { dress: 'tunic', robe: 'robeOchre', beard: true, cloth: 'robeBlue' }, { dress: 'long', robe: 'robeBlue', cloth: 'robeOchre' }, { dress: 'tunic', robe: 'robeGrey', grey: true, beard: true, tool: 'staff' }, { dress: 'tunic', robe: 'robeGreen', child: true }, { dress: 'tunic', robe: 'camel', beard: true, cloth: 'purple' }, { dress: 'long', robe: 'robeOchre', cloth: 'robeGreen' }];
// ── the ship: she lies along x, 24 cubits from stem to stern; at `o` cubits higher or lower in the water ──
export const DECK = 2.8, SHIP_VIEW: Subject = { u: [-11.6, 11.6], y: [-8.4, 9.6], max: 26 };
const wide = (x: number) => 4.3 * (1 - Math.pow(Math.abs(x) / 12.8, 2.6));
export function ship(o = 0, hold = false): Box[] {
    const b: Box[] = [], S = 1.2; for (let i = -10; i < 10; i++) {
        const x = i * S, m = x + S / 2, w = wide(m), sheer = Math.round(Math.pow(Math.abs(m) / 12, 2.4) * 2.8 * 5) / 5, open = hold && m > -6 && m < 6;
        for (const near of [false, true]) { const z = near ? w - .5 : -w; if (near && open) { b.push([x, -4, z, S + .02, 4.3, .5, i % 2 ? 'gopherDark' : 'gopherDark@1'], [x, .3, z, S + .02, .3, .5, 'hide']); continue; }
            b.push([x, -4, z, S + .02, 4.7, .5, i % 3 ? 'gopherDark' : 'gopherDark@1'], [x, .7, z - .08, S + .02, .4, .66, 'hide'], [x, 1.1, z, S + .02, 1.0, .5, i % 2 ? 'gopher' : 'gopher@1'], [x, 2.1, z, S + .02, .9 + sheer, .5, 'gopher'], [x, 3 + sheer, z - .1, S + .02, .3, .7, 'beam']); }
        if (hold && (i === -5 || i === 4)) b.push([i < 0 ? x - .1 : x + S - .1, .3, -w + .4, .3, 2.3, 2 * w - .8, 'beam']);
        if (open) b.push([x, .3, -w + .4, S + .02, .24, 2 * w - .8, i % 2 ? 'roof' : 'roofB'], [x, .5, -1.1, S + .02, 2, .24, i % 2 ? 'beam' : 'trunk'], [x, 2.5, -w + .4, S + .02, .3, w - 1.3, i % 2 ? 'deck' : 'deckB'], [x, 2.5, -1.2, S + .02, .34, .4, 'hide']);
        else b.push([x, 2.5, -w + .4, S + .02, .3, 2 * w - .8, i % 2 ? 'deck' : 'deckB']);
    }
    // stem and stern rise and curl; the two steering oars hang at the stern
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.push([s * (11.9 + Math.sin(i * .6) * 1) - .4, -1 + i * 1.5, -.45, .9, 1.6, .9, i > 4 ? 'scarlet' : i % 2 ? 'gopherDark' : 'hide']);
    for (const z of [-3.6, 2.9]) for (let i = 0; i < 6; i++) b.push([-9.2 - i * .55, 4.4 - i * 1.3, z, .4, 1.4, .4, 'trunk']);
    // the mast, its yard, the sail furled on it, and the stays
    b.push([.4, 2.6, -.4, .8, 9.4, .8, 'trunk'], [.3, 11.6, -.5, 1, .4, 1, 'beam'], [.5, 9.6, -5.2, .5, .5, 10.4, 'beam']); for (let i = 0; i < 10; i++) b.push([.2, 9.4 - (i % 2) * .16, -5 + i, 1.1, .9 + (i % 2) * .16, 1.02, i % 3 ? 'linen' : 'tent']);
    for (const s of [-1, 1]) for (let i = 1; i < 14; i++) b.push([.8 + s * i * .78 - .06, 11.4 - i * .55, -.06, .14, .14, .14, 'hide']);
    return spin(b, 0, 0, o);
}
export const HATCH: [number, number] = [5.8, .8], hatchBoxes = (): Box[] => [[-1.3, 0, -1.3, 2.6, .3, 2.6, 'beam'], [-1, .3, -1, 2, .04, 2, 'gap'], [-.9, .34, .5, 1.8, .06, .2, 'hide'], [-.9, .34, -.4, 1.8, .06, .2, 'hide']];
/** Waves with white heads, standing about the ship. */
export function waves(seed = 1, size = 1): Box[] {
    const r = rng(seed), b: Box[] = []; for (let i = 0; i < 54; i++) {
        const u = (r() - .5) * 74, v = -40 + r() * 86; const [x, z] = at(u, v); if (Math.abs(x) < 17 && Math.abs(z) < 9) continue; const h = (.5 + r() * .8) * size, n = 5 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) { const f = 1 - Math.abs(k - (n - 1) / 2) / (n / 2 + .4), hh = Math.round(h * f * 4) / 4; b.push([x + k * 1.2, 0, z - k * 1.2, 1.9, hh, 1.9, 'robeBlue'], [x + k * 1.2 - .3, 0, z - k * 1.2 - .3, 1.5, hh * 1.5, 1.4, 'blue']); if (f > .5 && size > .5) b.push([x + k * 1.2 - .3, hh * 1.5, z - k * 1.2 - .3, 1.5, .22, .7, 'wool']); }
    }
    return b;
}
/** The white water along her side. */
export const foam = (seed = 2): Box[] => { const r = rng(seed), b: Box[] = []; for (let x = -11; x < 11; x += 1.1) if (r() > .25) b.push([x, .02, wide(x) + r() * .6, .9, .16, .4 + r() * .7, 'wool']); return b; };
export const CARGO: { at: [number, number]; kind: 'jar' | 'sack' | 'crate' }[] = [{ at: [-7.4, .8], kind: 'jar' }, { at: [-4.6, 1.8], kind: 'crate' }, { at: [-2.2, .6], kind: 'sack' }, { at: [2.6, 2], kind: 'jar' }, { at: [7.2, 1.2], kind: 'crate' }, { at: [-5.6, -1.6], kind: 'sack' }, { at: [6.6, -1.4], kind: 'jar' }];
export const cargoBoxes = (k: 'jar' | 'sack' | 'crate'): Box[] => k === 'jar' ? [[-.5, 0, -.5, 1, .3, 1, 'clay@-1'], [-.8, .3, -.8, 1.6, 1.4, 1.6, 'clay'], [-.5, 1.7, -.5, 1, .4, 1, 'clay'], [-.36, 2.1, -.36, .72, .4, .72, 'clay@1'], [-1, 1.5, -.15, .3, .7, .3, 'clay@-1'], [.7, 1.5, -.15, .3, .7, .3, 'clay@-1']] : k === 'sack' ? [[-1, 0, -.8, 2, 1.2, 1.6, 'tentB'], [-.8, 1.2, -.6, 1.6, .5, 1.2, 'tentB@1'], [-.3, 1.7, -.3, .6, .4, .6, 'hide']] : [[-1.1, 0, -.9, 2.2, 1.6, 1.8, 'wicker'], [-1.16, .4, -.96, 2.32, .2, 1.92, 'gopherDark'], [-1.16, 1.1, -.96, 2.32, .2, 1.92, 'gopherDark'], [-1, 1.6, -.8, 2, .24, 1.6, 'deck']];
export const SEA_NEAR: [number, number][] = [[-2.6, 9.2], [4.6, 8.6]];
/** where the captain stands in the harbour, clear of the way aboard */ export const IN_PORT: [number, number] = [-.2, 2.7];
export const MASTER: [number, number] = [2.4, -1.8], MEN_AT: [number, number][] = [[-8.8, -1.2], [-2.6, -2], [8.8, -.6]];
export const purseBoxes = (): Box[] => [[-.7, 0, -.6, 1.4, .9, 1.2, 'hide'], [-.4, .9, -.35, .8, .3, .7, 'hide@1'], [-.5, 1.2, -.45, 1, .2, .9, 'hide'], [.8, 0, .3, .5, .16, .5, 'silver'], [1, 0, -.5, .5, .16, .5, 'silver'], [.7, .16, .1, .5, .16, .5, 'silver@1']];
/** Joppa: the quay behind the ship, its houses going up the hill. Everything of it stands DECK high, level with her deck. */
let joppaBox: Box[] | undefined;
export function joppa(): Box[] {
    if (joppaBox) return joppaBox; const l = new Wild();
    for (const [x, z, w, h, d, k, c] of [[-13, -20, 7, 5, 6, 'ashlar', 'robeBlue'], [-3, -22, 7.4, 6.4, 6, 'tentB', 'scarlet'], [8, -21, 7, 5.2, 6, 'ashlar', 'robeOchre'], [19, -21, 6.4, 6, 6, 'tentB', undefined], [-24, -21, 7, 6, 6, 'tentB', 'robeGreen'], [-34, -20, 6, 5, 6, 'ashlar', undefined], [30, -20, 6, 5, 6, 'ashlar', 'robeBlue']] as const) l.house(x, z, w, h, d, k, c);
    l.palm(-15, -11.5, 8, 2); l.palm(15.6, -12, 9, 5); l.jar(-9, -10.4); l.jar(-7.2, -11.2); l.crate(-11.4, -9.2); l.basket(11.6, -10.6); l.crate(9.4, -12); l.pile(17, -10.6, 2);
    l.hills(-70, 70, -78, -20, (u, v) => { const [x, z] = at(u, v); void x; return z < -28 ? Math.min(9, (-28 - z) * .3) : 0; }, { cell: 2.4, keys: ['camel', 'camel@1', 'acacia', 'hay@-1'], rock: 'ashlar' });
    const up = spin(l.boxes, 0, 0, DECK), b: Box[] = []; b.push([-76, 0, -90, 152, DECK - .04, 83.6, 'ashlar']);
    for (let z = -28; z < -7; z += 2.4) b.push([-60, DECK - .04, z, 120, .05, .16, 'ashlar@-1']); for (let i = 0; i < 9; i++) for (let x = -58 + (i % 2) * 2; x < 58; x += 4) b.push([x, DECK - .04, -28 + i * 2.4, .16, .05, 2.4, 'ashlar@-1']);
    for (let x = -76; x < 76; x += 6) b.push([x, 0, -6.6, .7, DECK + .9, .7, 'trunk']);
    joppaBox = [...b, ...up, ...plank()]; return joppaBox;
}
const plank = (): Box[] => { const b: Box[] = []; for (let i = 0; i < 5; i++) b.push([2.6, DECK - .06, -7.4 + i * .84, 2.4, .2, .8, i % 2 ? 'gopher' : 'gopherDark']); return b; };
export const JOPPA_ROAD: [number, number][] = [[4.2, -11.6], [3.8, -6.6], [4.4, -2.2], [4, 1.4]], JOPPA_VIEW: Subject = { u: [-10.8, 12.4], y: [-5.4, 10.4], max: 26 };
export const lotBoxes = (): Box[] => [[-.9, 0, -.9, 1.8, .5, 1.8, 'wicker'], [-1, .4, -1, 2, .3, 2, 'wicker@-1'], [-.7, .5, -.7, 1.4, .06, 1.4, 'post'], [-.5, .56, -.3, .5, .24, .5, 'stone'], [.1, .56, .1, .5, .24, .5, 'wool'], [0, .56, -.5, .4, .24, .4, 'stone@-1']];
export const oarBoxes = (): Box[] => { const b: Box[] = []; for (let i = 0; i < 9; i++) b.push([-.16, -i * .46, i * .8, .34, .34, .84, i > 6 ? 'gopher' : 'trunk']); b.push([-.5, -4, 6.8, 1, .3, 1.8, 'gopher']); return b; };
// ── the deep ───────────────────────────────────────────────────────────────
export const DEEP_VIEW: Subject = { u: [-9.6, 9.6], y: [-8.6, 9.8], max: 27 }, SUNK: [number, number] = [-1.6, -1.6];
const weed = (x: number, z: number, h: number, r: () => number): Box[] => { const b: Box[] = []; for (let i = 0; i < h; i++) { const s = Math.sin(i * .9 + x) * .34; b.push([x + s, i, z - s, .5, 1.05, .5, r() > .5 ? 'leafD' : 'leaf']); if (i % 2) b.push([x + s + .4, i + .2, z - s, .7, .3, .34, 'leaf'], [x + s - .5, i + .5, z - s, .6, .3, .34, 'leafD']); } return b; };
export function deep(): Box[] {
    const l = new Wild(), r = rng(12); l.hills(-60, 60, -56, -7, (u, v) => (-7 - v) * .5 + Math.max(0, Math.sin(u * .33) * 4), { keys: ['robeBlue@-1', 'blue@-1', 'robeBlue', 'iron'], rock: 'iron' }); l.hills(-60, 60, 16, 60, (u, v) => (v - 16) * .1 + Math.sin(u * .3), { keys: ['blue@-1', 'robeBlue@-1'], rock: 'iron' });
    for (let i = 0; i < 90; i++) { const u = (r() - .5) * 60, v = -12 + r() * 46; if (Math.abs(u) < 7 && v > -7 && v < 13) continue; const [x, z] = at(u, v); if (i % 3) l.add(...weed(x, z, 3 + Math.floor(r() * (v > 8 ? 2 : 6)), r)); else l.add(...spin(sized([[-1, 0, -.7, 2, 1, 1.4, 'iron'], [-.3, 1, -.4, 1, .5, .8, 'robeBlue@-1']], .5 + r()), x, z)); }
    return l.boxes;
}
export const smallFish = (k: string): Box[] => [[-.8, 0, -.2, 1.5, .7, .4, k], [-1.1, .15, -.16, .4, .4, .32, k], [.7, -.1, -.1, .4, .9, .2, `${k}@-1`], [-.2, .7, -.08, .6, .24, .16, `${k}@-1`], [-.84, .36, .18, .16, .16, .06, 'gap']];
/** The great fish, facing -x: scales in rows, a gill, fins and an upright tail. Twenty cubits of it. */
export function fish(open = 0): Box[] {
    const b: Box[] = [], N = 16; for (let i = 0; i < N; i++) {
        const t = i / (N - 1), x = -8 + i, h = 6.2 * Math.pow(Math.sin(Math.PI * Math.min(1, .2 + t * .78)), .8) + .5, w = h * .62, y = 3.6 - h * .46, back = i % 2 ? 'blue' : 'blue@-1';
        if (i < 3 && open) { b.push([x, y + h * .52 + open * .5, -w / 2, 1.04, h * .48, w, 'blue@-1'], [x, y - open * .7, -w / 2, 1.04, h * .28, w, 'robeGrey'], [x + .4, y + h * .2, -w / 2 + .3, .7, h * .5 + open * .4, w - .6, 'post']); continue; }
        b.push([x, y + h * .34, -w / 2, 1.04, h * .52, w, back], [x, y + h * .84, -w * .36, 1.04, h * .16, w * .72, 'blue@-1'], [x, y, -w * .4, 1.04, h * .36, w * .8, i % 2 ? 'robeGrey' : 'hairWhite@-1']);
        if (i > 4 && i < 14) for (let k = 0; k < 3; k++) b.push([x + (k % 2) * .5, y + h * (.42 + k * .14), w / 2, .46, .4, .08, 'silver@-1']);
    }
    const w0 = 3.6; b.push([-3.9, 1.7, w0 / 2 + .02, .3, 3.4, .16, 'post'], [-3.3, 2, w0 / 2 + .02, .24, 2.8, .16, 'blue@-1'], [-6.5, 3.9, 1.76, 1.1, 1.1, .34, 'wool'], [-6.3, 4.1, 2.08, .6, .6, .1, 'gap']);
    // fins and tail
    b.push([-1, 6.4, -.2, 4.4, 1.2, .4, 'robeBlue@-1'], [0, 7.4, -.16, 2.6, .9, .32, 'robeBlue'], [-2.4, 1.4, 1.8, 2.2, .3, 1.8, 'robeBlue@-1'], [-1.6, 1.2, 3.2, 1.6, .26, 1, 'robeBlue'], [7.6, 2.4, -.3, 1.2, 2.4, .6, 'robeBlue@-1'], [8.6, 3.8, -.25, 1.1, 2.6, .5, 'robeBlue'], [8.6, .8, -.25, 1.1, 2.4, .5, 'robeBlue'], [9.5, 5, -.2, .9, 2.3, .4, 'robeBlue@-1'], [9.5, -.2, -.2, .9, 2.2, .4, 'robeBlue@-1']);
    if (!open) b.push([-8.2, 2.7, -.9, .6, .24, 1.8, 'post']);
    return b;
}
/** Within: the ribs go over, the floor is wet. What it was like is told only in the words of the prayer. */
export const BELLY_VIEW: Subject = { u: [-9.4, 9.4], y: [-8.6, 8.6], max: 28 }, KNEEL: [number, number] = [.6, .6];
export function belly(): Box[] {
    const l = new Wild(), r = rng(4), L = 9; const wall = (i: number) => i % 2 ? 'swine@-1' : 'swine'; const from = 0;
    // the back and the end round in and over, in five courses; the ribs go with them, paler than the flesh
    const ARC = [[-4.6, .4, 1.5], [-5.1, 1.8, 1.5], [-5.1, 3.2, 1.4], [-4.7, 4.5, 1.3], [-3.9, 5.6, 1.1], [-2.8, 6.5, .9], [-1.5, 7.2, .7]] as const;
    for (let i = 0; i < 9; i++) { const x = -L + i * 2; l.add([x, 0, -5, 2.02, .5, 10.2, i % 2 ? 'swine@-1' : 'swine'], [x, 0, 5.2, 2.02, .9, .5, 'swine@-1']); for (const [z, y, h] of ARC.slice(0, 5)) l.add([x, y, z - 1, 2.02, h + .1, 1, wall(i)]); if (i % 2 || i === 8) continue; for (const [z, y, h] of ARC.slice(0, 5)) l.add([x + .5, y, z - .1, .55, h, .55, 'hairWhite@-1']); l.add([x + .5, .5, 4.7, .55, .7, .5, 'hairWhite'], [x + .5, .5, -4.4, .55, .12, 9, 'swine@1']); }
    for (let i = 0; i < 5; i++) { const z = -5 + i * 2.04, k = Math.abs(i - 1.5); for (const [a, y, h] of ARC.slice(0, 5)) if (y < 6 - k * 1.5) l.add([a + 4.1 - L - 1, y, z, 1, h + .1, 2.06, wall(i)]); }
    for (const [x, z, s] of [[-5, 1.6, 1.2], [4.6, 3, 1.5], [5.4, -2, 1], [-3, -3, .9]] as const) l.add([x - s, .5, z - s * .7, s * 2, .06, s * 1.4, 'blue'], [x - s * .5, .56, z - s * .3, s, .03, s * .6, 'blue@1']);
    l.add(...spin(weed(0, 0, 2, r), -6.4, -3.4, .5), ...spin(weed(0, 0, 2, r), 6.8, 1, .5), ...spin(smallFish('silver'), 3, -3.4, .5)); l.clearOf(from);
    // the dark water outside
    l.hills(-60, 60, -60, -14, (u, v) => (-14 - v) * .4 + Math.sin(u * .3) * 2, { keys: ['robeBlue@-1', 'blue@-1'], rock: 'iron' }); for (let i = 0; i < 70; i++) { const u = (r() - .5) * 60, v = -20 + r() * 70; const [x, z] = at(u, v); if (Math.abs(x) < 13 && Math.abs(z) < 9) continue; l.add(...weed(x, z, 2 + Math.floor(r() * 4), r)); } return l.boxes;
}
// ── dry land ───────────────────────────────────────────────────────────────
/** Small things that fill the near ground, each at its own place in the picture: [kind, right, near, size]. */
type Bit = ['stone' | 'bush' | 'grass' | 'log' | 'thorn' | 'shell', number, number, number?];
const bits = (l: Wild, list: Bit[]) => { for (const [k, u, v, s = 1] of list) { const [x, z] = at(u, v);
    if (k === 'grass') l.grass(x, z).grass(x + .8, z - .5); else if (k === 'bush') l.bush(x, z, s);
    else l.add(...spin(sized(k === 'stone' ? [[-1.2, 0, -.8, 2.4, 1, 1.6, 'stone'], [-.4, 1, -.5, 1.2, .6, 1, 'stoneL']] : k === 'log' ? [[-2.4, 0, -.4, 4.8, .7, .8, 'log@1'], [.8, .5, -.2, .5, 1.2, .5, 'log'], [-1.4, .1, .3, .4, .4, 1.4, 'log@1']]
        : k === 'thorn' ? [[-1, 0, -.1, .22, 1.3, .22, 'acacia'], [-.2, 0, .3, .22, 1.7, .22, 'acacia@1'], [.6, 0, -.3, .22, 1.2, .22, 'acacia'], [-1.3, 1, -.4, 2.4, .3, .3, 'acacia@1'], [-.5, .6, -.8, .3, .3, 1.8, 'acacia']] : [[-.3, 0, -.2, .6, .2, .4, 'wool'], [.7, 0, .5, .4, .16, .3, 'swine@1'], [-1, 0, .9, .36, .16, .36, 'linen']], s), x, z)); } };
export const SHORE_Y = .5, SHORE_VIEW: Subject = { u: [-10, 10], y: [-9.6, 8.6], max: 26 }, FISH_SEA: [number, number] = at(5.4, 15), FISH_LAND: [number, number] = at(3.4, 11), LANDED: [number, number] = at(-3.2, 3.6);
export const SHORE_ROAD: [number, number][] = [LANDED, at(2.6, -2), at(-1.6, -7), at(2.6, -11.8)];
export function shore(): Box[] {
    const l = new Wild(), b: Box[] = [], edge = (u: number) => 6 + Math.sin(u * .22) * 1.4 + Math.sin(u * .5) * .6, C = 1.5;
    for (let x = -78; x < 60; x += C) for (let z = -78; z < 60; z += C) { const [u, v] = uv(x + C / 2, z + C / 2); if (Math.abs(u) > 58 || v < -64 || v > edge(u)) continue; const wet = v > edge(u) - 1.6, n = vnoise(x, z, 6), road = v < 4 && Math.abs(u - Math.sin(v * .36) * 2.6) < 1.7; b.push([x, 0, z, C, wet ? .3 : SHORE_Y, C, wet ? 'wool' : road ? 'hay@-1' : n > .6 ? 'camel@1' : n > .3 ? 'logEnd' : 'camel']); }
    l.hills(-58, 58, -62, -17, (u, v) => (-17 - v) * .34 + Math.sin(u * .2) * 1.6, { keys: ['camel', 'hay@-1', 'acacia', 'acacia@1'], rock: 'stone' });
    l.palm(...at(-9.4, -5), 9, 3); l.palm(...at(-11.6, -8), 7, 6); l.palm(...at(12, -7), 8, 4);
    l.scatter(6, 90, 56, -46, 1, (u, v) => Math.abs(u) < 11 && v > -20, .06);
    bits(l, [['log', 6.4, 3.4], ['stone', -8, -.6, .9], ['shell', -6.4, 2.6], ['shell', 2.4, 3.4], ['grass', 6.6, -4.6], ['bush', 8, -8.4, .8], ['bush', -7, -8.6, .9], ['stone', 6.6, -9.8, .8], ['grass', -6.2, -4.4], ['grass', 9, .4], ['shell', 8.6, 5], ['log', -13, 3], ['bush', 16, -3, 1], ['stone', 19, 1, 1.1], ['grass', 14, -4], ['log', 23, 2.4], ['bush', -17, -3, 1], ['stone', -21, .6, 1], ['grass', -15, -5]]);
    // rocks in the shallow water, with foam about their feet
    for (const [u, v, s] of [[-7.4, 11.4, 1.1], [-9, 17.6, .8], [-2.6, 19.4, .7], [8.8, 20.6, .9], [-18, 13, 1.3], [-14, 20, .9], [18, 14.6, 1.2], [24, 20, 1], [13.6, 22.4, .8], [-25, 18, 1.1]] as const) { const [x, z] = at(u, v); b.push([x - 1.9 * s, .02, z - 1.5 * s, 3.8 * s, .14, 3 * s, 'wool'], [x - 1.3 * s, 0, z - s, 2.6 * s, .9 * s, 2 * s, 'stone@-1'], [x - .7 * s, .9 * s, z - .7 * s, 1.3 * s, .6 * s, 1.1 * s, 'stone']); }
    return [...b, ...spin(l.boxes, 0, 0, SHORE_Y)];
}
// ── Nineveh: a street along z; the houses stand on the far side, so that nobody walks behind a wall ─────────
export const ENTER: [number, number][] = [[0, 42], [0, 33], [.6, 23]], DEEPER: [number, number][] = [[.4, 12.6], [1.8, 5.4], [.4, -1.8]];
export const GATE_VIEW: Subject = { u: [-31.4, -11], y: [-20.6, -2.8], max: 26 }, SQUARE_VIEW: Subject = { u: [-10.6, 9.6], y: [-8.6, 8.8], max: 26 }, COURT_VIEW: Subject = { u: [4.8, 25], y: [-2.4, 15.4], max: 26 };
export const GROUP1: [number, number][] = [[-5, 28], [-4.6, 19], [5, 22]], GROUP2: [number, number][] = [[-5.2, 8], [-5, -2], [6.6, 3]];
let nin: Box[] | undefined;
export function nineveh(): Box[] {
    if (nin) return nin; const l = new Wild();
    // the wall and its gate towers
    const crenel = (x0: number, x1: number, z: number, h: number, d = 2.4) => { l.add([x0, 0, z, x1 - x0, h, d, 'camel'], [x0, h * .45, z + d - .04, x1 - x0, .3, .1, 'blue'], [x0, 0, z + d - .02, x1 - x0, .8, .12, 'stone']); for (let x = x0; x < x1 - .4; x += 1.6) l.add([x, h, z, .9, .7, d, 'camel@1']); };
    crenel(-60, -8, 34, 6.4); crenel(8, 50, 34, 3.4); for (const [x, h] of [[-8, 9], [4, 4.6]] as const) { l.add([x, 0, 33, 4, h, 4.4, 'camel'], [x - .2, h, 32.8, 4.4, .5, 4.8, 'camel@1'], [x, h * .6, 37.36, 4, .5, .1, 'blue'], [x + 3.96, h * .6, 33, .1, .5, 4.4, 'blue'], [x + .6, h * .3, 37.36, .7, 1, .1, 'gap']); for (let i = 0; i < 3; i++) l.add([x + i * 1.5, h + .5, 32.8, .9, .7, 4.8, 'camel@1']); }
    // fields and stones before the wall; the road to the gate is left free
    for (const [x, z, w, k] of [[-15, 48, 9, 'stubble'], [-28, 46, 9, 'green'], [-17, 61, 10, 'green'], [-32, 60, 10, 'stubble'], [14, 47, 8, 'green'], [16, 59, 9, 'stubble']] as const) l.crop(x - w / 2, z - w / 2, x + w / 2, z + w / 2, k, 9 + w);
    for (const [x, z] of [[-6, 43], [-7, 55], [6.6, 42.6], [7.4, 53], [-22, 53], [-8.6, 41]] as const) l.grass(x, z).bush(x - 1.6, z + 1.4, .6);
    // houses on the far side of the street, close together and two deep
    const keys = ['tentB', 'ashlar', 'camel', 'tentB', 'clay'], cloth = ['robeBlue', 'scarlet', 'robeGreen', 'robeOchre', undefined], r = rng(5);
    for (let i = 0; i < 9; i++) { const z = 25.4 - i * 8.6, h = 4.6 + (i * 7 % 3), d = 7.4; const x = -14.6, k = keys[i % 5]!; if (z > -34) { l.add([x, 0, z, 7, h, d, k], [x - .15, h, z - .15, 7.3, .4, d + .3, `${k}@1`], [x + 6.96, 0, z + d * .5, .12, 2.7, 1.4, 'door'], [x + 6.96, 2.7, z + d * .5 - .2, .2, .26, 1.8, 'beam'], [x + 6.96, h * .55, z + 1.2, .12, 1, 1, 'gap'], [x + 2, 1.6, z + d, 1.1, 1.1, .1, 'gap']); const c = cloth[i % 5]; if (c) l.add([x + 7, 3, z + d * .5 - .6, 1.7, .16, 2.8, c], [x + 8.6, 2.7, z + d * .5 - .6, .14, .34, 2.8, `${c}@-1`]); } }
    for (let i = 0; i < 26; i++) { const x = -26 - Math.floor(i / 9) * 10, z = 24 - (i % 9) * 8.4 + r() * 2, h = 5 + r() * 4; l.house(x, z, 7, h, 6.4, keys[i % 5]!); }
    // on the near side only low things: stalls, jars, a well, trees at a distance
    for (const [x, z, c] of [[8.4, 14, 'scarlet'], [8.6, -6, 'robeBlue'], [9, 27, 'robeGreen']] as const) { l.add([x, 0, z, 2.2, 1.1, 3.4, 'gopher'], [x - .1, 1.1, z - .1, 2.4, .14, 3.6, 'gopherDark'], [x + .3, 1.24, z + .3, .7, .4, .7, 'hay'], [x + 1.1, 1.24, z + 1.2, .7, .4, .7, 'clay'], [x + .4, 1.24, z + 2.2, .7, .4, .7, 'leafL'], [x + 1.4, 1.24, z + .3, .5, .3, .5, c]); }
    l.jar(-6.4, 14.4); l.jar(-6.6, -5.6); l.basket(8, 21); l.jar(8.6, 10); l.crate(8, 1.4); l.add([9.4, 0, 7, 3, 1.1, 3, 'stone'], [9.9, 1.1, 7.5, 2, .06, 2, 'blue']);
    for (let i = 0; i < 30; i++) { const x = 17 + r() * 34, z = -34 + r() * 60, h = 2.2 + r() * 2.6; l.house(x, z, 6, h, 5.6, keys[i % 5]!); }
    // the king's court at the head of the street: a stepped tower behind, a dais before it
    const [cx, cz] = [0, -30]; for (let i = 0; i < 4; i++) l.add([cx - 13 + i * 2.6, i * 3.4, cz - 22 + i * 2.6, 26 - i * 5.2, 3.4, 18 - i * 4, i % 2 ? 'ashlar' : 'camel'], [cx - 13.1 + i * 2.6, i * 3.4 + 2.8, cz - 22.1 + i * 2.6, 26.2 - i * 5.2, .4, 18.2 - i * 4, 'blue']);
    l.add([cx - 6, 0, cz, 12, .5, 7, 'ashlar'], [cx - 5, .5, cz + .6, 10, .06, 5.8, 'robeBlue'], [cx - 4.6, .56, cz + 1, 9.2, .03, 5, 'robeRed'], [cx - 1.3, .5, cz + 1.4, 2.6, 1.4, 2, 'gopherDark'], [cx - 1.3, .5, cz + 1.2, 2.6, 4, .4, 'gold'], [cx - 1.5, 1.9, cz + 1.4, .4, .7, 2, 'gold'], [cx + 1.1, 1.9, cz + 1.4, .4, .7, 2, 'gold'], [cx - 1.1, 1.9, cz + 1.5, 2.2, .2, 1.8, 'scarlet']);
    for (const s of [-1, 1]) l.add([cx + s * 7.6 - .8, 0, cz + 1, 1.6, 5.4, 1.6, 'ashlar'], [cx + s * 7.6 - 1, 5.4, cz + .8, 2, .5, 2, 'blue'], [cx + s * 7.6 - .5, 5.9, cz + 1.3, 1, .5, 1, 'gold']);
    l.palm(-11.6, -19, 8, 2); l.palm(24, 28, 7, 3); l.scatter(14, 80, 60, 28, 78, (u, v) => { const [x, z] = at(u, v); return Math.abs(x) < 5 || z < 39 || x < -56; }, .04); nin = l.boxes; return nin;
}
export const NINEVEH_WAY = [[[0, 90], [0, 60], [0, 20], [0, -26]], [[-7, 5], [16, 5]], [[-6, -18], [30, -18]]];
export const THRONE: [number, number] = [0, -26.2], ROBE_AT: [number, number] = [5.6, -27], CLOTH_AT: [number, number] = [-3.4, -20], ASH: [number, number] = [2.4, -18.4];
export const robeBoxes = (): Box[] => [[-1.1, 0, -.9, 2.2, .4, 1.8, 'purple'], [-.8, .4, -.6, 1.6, .3, 1.2, 'purple@1'], [-1.12, .1, -.92, 2.24, .12, 1.84, 'gold'], [-.4, .7, -.3, .8, .3, .6, 'gold']], sackBoxes_ = (): Box[] => [[-1, 0, -.8, 2, .4, 1.6, 'goatHair'], [-.8, .4, -.6, 1.6, .3, 1.2, 'goatHair@1'], [-.9, .16, -.82, 1.8, .06, 1.66, 'charcoal']], ashBoxes = (): Box[] => [[-2.2, 0, -1.8, 4.4, .24, 3.6, 'stone'], [-1.6, .24, -1.3, 3.2, .2, 2.6, 'stoneL'], [-1, .1, .8, 1.4, .3, .8, 'iron'], [.6, .3, -1, .8, .16, .6, 'iron@1']];
/** Those who put on sackcloth, people and beasts (3:8). */
export const COVER: { id: string; at: [number, number]; folk?: Folk; beast?: Beast }[] = [{ id: 'k0', at: [-5.4, -14], folk: CITY[3]! }, { id: 'k1', at: [9, -15.6], folk: CITY[4]! }, { id: 'k2', at: [6.8, -12], folk: CITY[6]! }, { id: 'k3', at: [.4, -11.4], beast: { kind: 'ox', bare: true } }, { id: 'k4', at: [7.4, -21.8], beast: { kind: 'ass', bare: true } }, { id: 'k5', at: [3.7, -8.5], beast: { kind: 'sheep' } }];
// ── east of the city ───────────────────────────────────────────────────────
/** The last picture looks further: over the withered plant to the wall and the roofs of the city he is asked about. */ export const LAST_VIEW: Subject = { u: [-9.6, 9.8], y: [-5.6, 17], max: 26 };
export const EAST_VIEW: Subject = { u: [-10.4, 10.4], y: [-7.8, 11], max: 26 }, TIGRIS = [[-90, -12], [-44, -11.4], [-18, -13], [-4, -11.6], [12, -13.2], [40, -12], [90, -13]].map(([u, v]) => at(u!, v!)) as number[][], SIT: [number, number] = [-1.2, -1.2], HERE: [number, number] = at(5.6, 9);
export const POLES: [number, number][] = [at(-8, 9.6), at(-4.6, 11.6), at(-.6, 13), at(3.4, 14.6)];
export const shelterBoxes = (n: number, torn = false): Box[] => {
    const b: Box[] = [], X = -3.6, Z = -3.6, W = 5; if (n > 0) b.push([X, 0, Z, .4, 5.2, .4, 'trunk'], [X + W, 0, Z, .4, 5.2, .4, 'trunk']); if (n > 1) b.push([X, 0, Z + W, .4, 4.6, .4, 'trunk'], [X, 4.7, Z, W + .4, .3, .4, 'beam'], [X, 4.6, Z, .4, .3, W + .4, 'beam']);
    if (n > 2) for (let i = 0; i < 7; i++) if (!torn || i % 3 === 0) b.push([X - .4 + i * .84, 4.9 + (i % 2) * .16, Z - .5, .8, .26, (W + .6) * (torn ? .5 : .74 - (i % 3) * .06), i % 3 ? 'hay@-1' : 'wicker']);
    if (n > 3) b.push([X + .6, .02, Z + .6, 4.4, .12, 4.4, 'wicker'], [X + .8, .14, Z + .8, 4, .04, 4, 'logEnd']); return b;
};
export const polesBoxes = (): Box[] => [[-.3, 0, -2.4, .4, .4, 4.8, 'trunk'], [.3, 0, -2.2, .4, .4, 4.6, 'beam'], [0, .4, -2.3, .4, .4, 4.6, 'trunk']], branchBoxes = (): Box[] => [[-1.4, 0, -1.2, 2.8, .4, 2.2, 'hay@-1'], [-1.2, .4, -1, 2.4, .4, 1.8, 'acacia'], [-1.6, .2, .4, 3, .3, .6, 'wicker']], matBoxes = (): Box[] => [[-1.6, 0, -.5, 3.2, .9, 1, 'wicker'], [-1.62, .2, -.3, .1, .5, .6, 'logEnd'], [1.54, .2, -.3, .1, .5, .6, 'logEnd'], [-.8, .06, -.54, .24, .88, 1.1, 'hide'], [.6, .06, -.54, .24, .88, 1.1, 'hide']];
export const PLANT: [number, number] = [-4.4, .8];
/** The plant that came up over him: `n` from 0 (a shoot) to 5; or dried up. */
export function plantBoxes(n: number, dry = false): Box[] {
    const b: Box[] = [], G = dry ? ['hide', 'gopherDark', 'hay@-1'] : ['leaf', 'leafD', 'leafL'], H = 1.4 + n * 1.35; for (let y = 0; y < H; y += .9) b.push([-.25 + Math.sin(y * .5) * .3 + y * .12, y, -.25 - y * .06, .5, .95, .5, dry ? 'hide' : 'leafL']);
    const leaf = (x: number, y: number, z: number, s: number, i: number) => { if (dry) { const d = i % 2 ? .24 : .8, e = i % 2 ? .8 : .24; b.push([x - d * .6, y - .1, z - e * .6, d * 1.3, .2, e * 1.3, G[i % 3]!], [x - d * .5, y - .7, z + e * .5, d, .66, .2, G[(i + 1) % 3]!], [x + d * .4, y - 1.1, z + e * .5, .22, .6, .2, G[(i + 1) % 3]!]); return; } b.push([x - s, y, z - s * .5, s * 2, .26, s, G[i % 3]!], [x - s * .5, y + .02, z - s, s, .26, s * 2, G[i % 3]!], [x - s * .72, y + .1, z - s * .72, s * 1.44, .26, s * 1.44, G[(i + 1) % 3]!], [x - s * .08, y + .36, z - s * .7, s * .16, .06, s * 1.4, 'leafBL']); };
    for (let i = 0; i < 2 + n * 3; i++) { const a = i * 2.4, r = .5 + (i % 4) * .72 * (n / 5 + .3), y = Math.min(H, 1 + i * .5); leaf(Math.cos(a) * r + y * .3, dry ? y + .5 : y, Math.sin(a) * r - y * .2, dry ? .9 : .7 + n * .15, i); }
    return b;
}
export const wormBoxes = (s: number): Box[] => Array.from({ length: 6 }, (_, i): Box => [i * .3 - .9, (i + s) % 2 ? .16 : 0, -.2, .34, .4, .4, i % 2 ? 'swine' : 'swine@-1']).concat([[-1.1, .1, -.18, .26, .36, .36, 'hide']]);
export const LOOK_ROAD: [number, number][] = [SIT, at(5.8, 2.4), at(3, 10.4), at(-5.4, 9.4)];
export function east(): Box[] {
    const l = new Wild(); l.hills(-64, 64, 18, 70, (u, v) => (v - 18) * .12 + Math.sin(u * .24) * 1.2, { keys: ['camel', 'hay@-1', 'camel@1'], rock: 'stone' }); for (let i = 0; i < 90; i++) { const r = (i * 7919 % 97) / 97, u = -58 + i * 1.3, v = i % 2 ? -9.4 - r : -15.2 - r * 1.4; const [x, z] = at(u, v); if (Math.abs(u) < 3 && i % 2) continue; if (i % 3) l.grass(x, z); else l.bush(x, z, .5 + r * .5); }
    // the city below, small with distance: its wall, its roofs, the stepped tower
    const c: Box[] = [], r = rng(9), T = (u: number, v: number, w: number, h: number, d: number, k: string) => { const [x, z] = at(u, v); c.push([x - w / 2, 0, z - d / 2, w, h, d, k], [x - w / 2 - .1, h, z - d / 2 - .1, w + .2, .24, d + .2, `${k}@1`]); if (w > 2 && r() > .3) c.push([x - .3, 0, z + d / 2, .7, 1, .06, 'door'], [x + w / 2, h * .5, z - .3, .06, .5, .5, 'gap']); };
    for (let i = 0; i < 70; i++) { const u = (r() - .5) * 90, v = -23.6 - Math.floor(i / 12) * 5.4 - r() * 2; T(u, v, 3 + r() * 1.6, 1.8 + r() * 2.2, 3 + r(), ['tentB', 'ashlar', 'camel', 'clay', 'tentB'][i % 5]!); }
    for (let i = 0; i < 3; i++) T(-3, -35, 11 - i * 3, 2.6 * (i + 1), 11 - i * 3, i % 2 ? 'ashlar' : 'camel');
    for (let u = -48; u < 48; u += 1.4) { const [x, z] = at(u, -19.4 + Math.abs(u) * -.04), tower = Math.round(u / 1.4) % 6 === 0; c.push([x - .8, 0, z - .8, 1.6, tower ? 4.6 : 3, 1.6, 'camel'], [x - .8, tower ? 4.6 : 3, z - .8, .7, .5, 1.6, 'camel@1'], [x - .82, 1.7, z + .78, 1.64, .24, .06, 'blue']); }
    l.add(...c); for (const [u, v, h] of [[-13, -16, 5], [-6.4, -15.8, 4.4], [7, -16, 5], [12.6, -9, 6], [20, -16, 5], [-17, -9, 5.4]] as const) l.palm(...at(u, v), h, Math.round(u + 20));
    l.scatter(8, 110, 60, -9, 66, (u, v) => Math.abs(u) < 11 && v > -9 && v < 18, .03);
    // the hill itself: stubble of a reaped field on either hand, stones cleared from it, thorn and scrub; the middle is left free to walk on
    const field = (u: number, v: number, w: number, seed: number) => { const [x, z] = at(u, v); l.crop(x - w / 2, z - w / 2, x + w / 2, z + w / 2, 'stubble', seed); };
    field(-12.6, 4.4, 6.4, 3); field(14.6, 3, 7, 4); field(-23, 1, 8, 5); field(24.6, 6, 8, 6); field(-19, 12, 7, 7);
    bits(l, [['stone', -8.4, -3.4, .8], ['grass', -7, -4.8], ['thorn', 8.6, -3.4], ['bush', -9, 9.4, .7], ['grass', -7.6, 12.2], ['stone', 9.4, 9.8, .7], ['thorn', 8.8, 13.6], ['grass', 6.6, -6], ['grass', 9.2, 5.6], ['stone', -9.6, 15, 1], ['bush', 17, 11, .9], ['stone', 13, 12.4, .9], ['thorn', -14.6, 9.6]]);
    return l.boxes;
}
/** One who lies asleep. */
export const asleep = (): Box[] => spin(lain(folkBoxes(JONAH, 0)), -2, -.8);
