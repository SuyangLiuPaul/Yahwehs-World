import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { animalBoxes } from '../../engine/figures.ts';
import { rng, vnoise } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { BEASTS, WEAR, folkBoxes, type Folk } from '../../field/people.ts';
import { Road } from '../../field/steps.ts';
import { Wild, lain, sized, spin, uv } from '../../field/wild.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';
export { at };
export type P2 = readonly [number, number];
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const PLAIN = ['#e4d2a8', '#d6c094', '#c6ad80', '#b59b70'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain: PLAIN, plainN: darkPlain(PLAIN), hillFar: '#cdb48e', hillNear: '#b3976d', line: '#9c815b', mat: 1, margin: 48 };
const LOW: Look = { ...LOOK, sky: ['#8aa6cc', '#b3b9c8', '#dcc4ae', '#f0cf9c', '#fae0a8'] }, DUSK: Look = { ...LOOK, sky: ['#5f6fa2', '#9a86a8', '#d08f84', '#eba669', '#f7cc86'] }, MORN: Look = { ...LOOK, sky: ['#8fb4da', '#b4c9dd', '#e3d3cb', '#f4d9b4', '#fbe7bd'] };
/** From the morning to the next morning: [the ground, the sky over it, how long the shadows are]. */
export type Hour = [Ground, Look, number];
const hour = (tones: string[], path: string[], dry: string[]): Ground => ({ tones, dry, path, specks: [['#8f8a58', .01], ['#f3e6c8', .008], ['#a9825a', .006]] });
export const HOURS = {
    noon: [hour(['#d9c397', '#cfb88b', '#e2cea4'], ['#ecdcb8', '#e2d0aa', '#f4e7c9'], ['#cdb283', '#c2a777', '#d8bf92']), LOOK, .9],
    late: [hour(['#d6b985', '#cbad79', '#dfc493'], ['#e9d1a3', '#dfc595', '#f1ddb4'], ['#c8a673', '#bd9b68', '#d3b382']), LOW, 1.35],
    evening: [hour(['#cba377', '#bf976c', '#d5af84'], ['#e2bd90', '#d7b183', '#ebcaa0'], ['#ba9066', '#af855c', '#c69d73']), DUSK, 1.65],
    morning: [hour(['#d6c193', '#cbb587', '#dfcca1'], ['#ead9b4', '#dfcda6', '#f2e4c5'], ['#c9ae80', '#bda274', '#d4bb8f']), MORN, 1.4],
} satisfies Record<string, Hour>;
export const view = (u0: number, u1: number, y0: number, y1: number, max = 30): Subject => ({ u: [u0, u1], y: [y0, y1], max });

// ── who ────────────────────────────────────────────────────────────────────
Object.assign(WEAR, {
    scrip: { body: [[-.72, 1.3, .4, .7, .7, .36, 'hide'], [-.72, 1.9, .42, .7, .16, .4, 'hide@1'], [.1, 2.2, .44, .2, .3, .08, 'hide@-1'], [.34, 2.46, .44, .2, .3, .08, 'hide@-1']] },
    belt: { body: [[-.6, 1.98, -.48, 1.2, .24, .96, 'hide@-1']] },
    hem: { body: [[-.64, 1.02, -.52, 1.28, .2, 1.02, 'blue']] },
    shawl: { body: [[-.68, 2.5, -.52, 1.36, .34, 1.04, 'blue'], [-.66, 1.7, .42, .34, .9, .1, 'blue'], [.32, 1.7, .42, .34, .9, .1, 'blue']] },
    mantle: { body: [[-.68, 2.46, -.54, 1.36, .36, 1.06, 'robeOchre'], [-.68, 1.3, -.56, 1.36, 1.2, .14, 'robeOchre@-1']] },
    bands: { body: [[-.64, 2.24, -.5, 1.28, .34, .98, 'linen']], head: [[-.41, 3.36, -.39, .82, .24, .78, 'linen']] },
} satisfies typeof WEAR);
export const TRAVELLER: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'tentB', beard: true, wear: ['scrip'], tool: 'staff' };
export const PRIEST: Folk = { dress: 'tunic', robe: 'linen', cloth: 'wool', beard: true, grey: true, wear: ['hem'] }, LEVITE: Folk = { dress: 'tunic', robe: 'robeGrey', cloth: 'blue', beard: true, wear: ['shawl'] };
export const SAMARITAN: Folk = { dress: 'tunic', robe: 'robeGreen', cloth: 'robeOchre', beard: true, wear: ['belt', 'mantle'] }, INNKEEPER: Folk = { dress: 'tunic', robe: 'gopherDark', cloth: 'linen', beard: true, grey: true, wear: ['belt'] };
/** The man again on his feet or sitting: bandaged, and in a cloak that is not his own. */
export const CARED: Folk = { dress: 'tunic', robe: 'camel', beard: true, wear: ['bands'] };
/** He lies on his back, his head to +x, in nothing but a cloth round the loins. `bound`: how much of the linen is on, at the shoulder and at the shin (0 to 1); `cloak` laid over him. */
export function lying(bound: readonly number[] = [0, 0], cloak = false): Box[] {
    const b = lain(folkBoxes({ dress: 'kilt', robe: 'tentB', cloth: 'skin', beard: true })).map(([x, y, z, w, h, d, k]): Box => [x - 2, y, z, w, h, d, k.startsWith('charcoal') && w > .2 ? 'face' : k]);
    const wrap = (x: number, w: number, r: number, h: number, f: number) => { const n = Math.round(f * 6); for (let i = 0; i < n; i++) b.push([x + i * w / 6, -.01, -r + (i % 2) * .03, w / 6 + .02, h + (i % 2) * .06, 2 * r, i % 2 ? 'wool' : 'linen']); if (f >= 1) b.push([x + w * .4, h, r - .3, .3, .2, .36, 'wool']); };
    wrap(.24, .66, .74, 1.1, bound[0]!); wrap(-1.55, .7, .62, .86, bound[1]!);
    if (cloak) b.push([-2.1, .1, -.86, 2.5, 1, 1.72, 'camel'], [-1.9, 1.08, -.74, 2.1, .14, 1.48, 'camel@1'], [.3, .1, -.84, .2, 1.02, 1.68, 'camel@-1']);
    return b;
}
/** The animal; `laden` carries the man, who leans forward on its neck. Both face -x. */
const saddled = (pose: number): Box[] => [...animalBoxes('ass', pose === 3 ? 2 : pose ? 1 : 0, false, true).map(b => [...b] as Box), [-1, 2.55, -.62, 2, .2, 1.24, 'robeOchre@-1'], [-.8, 2.72, -.5, 1.5, .1, 1, 'robeOchre'], [-2.34, 2.5, -.4, .14, .5, .8, 'hide@-1']];
BEASTS.saddled = pose => [...saddled(pose), [.3, 1.5, .5, .8, 1, .4, 'hide'], [.3, 1.5, -.9, .8, 1, .4, 'hide']];
BEASTS.laden = pose => { const rider = folkBoxes({ ...CARED, pose: 'sit' }, 1).filter(b => b[1] > .02); return [...saddled(pose), ...spin(rider, .35, 0, 2.1).map(([x, y, z, w, h, d, k]): Box => [x - Math.max(0, y - 3) * .22, y, z, w, h, d, k]), [-.2, 1.3, .52, .5, 1.5, .34, 'camel'], [-.2, 1, .54, .46, .34, .3, 'skin'], [-.2, 1.3, -.86, .5, 1.5, .34, 'camel'], [-.2, 1, -.84, .46, .34, .3, 'skin']]; };
/** The halter: a slack cord between a hand and the animal's head, `dx`,`dz` cubits apart. */
export const cord = (dx: number, dz: number): Box[] => Array.from({ length: 9 }, (_, i): Box => { const t = i / 8; return [dx * t - .08, 1.5 + t * 1.2 - Math.sin(t * Math.PI) * .5, dz * t - .08, .17 + Math.abs(dx) / 20, .15, .17 + Math.abs(dz) / 20, 'hide@-1']; });

// ── the dry hills ──────────────────────────────────────────────────────────
const BANDS = ['logEnd@-1', 'ashlar@-1', 'tentB', 'camel', 'ashlar', 'tentB@-1'], B = 1.1;
export class Desert extends Wild {
    /** Ground with a height, cell by cell; its cut sides show the layers of the rock, level across the whole hill. */
    terrain(u0: number, u1: number, v0: number, v1: number, H: (x: number, z: number) => number, top: (x: number, z: number, h: number) => string, c = 1) {
        const xs = [at(u0, v0), at(u1, v0), at(u0, v1), at(u1, v1)], x0 = Math.floor(Math.min(...xs.map(p => p[0]))), x1 = Math.max(...xs.map(p => p[0])), z0 = Math.floor(Math.min(...xs.map(p => p[1]))), z1 = Math.max(...xs.map(p => p[1]));
        const memo = new Map<string, number>(), h = (x: number, z: number) => { const k = `${x},${z}`; let n = memo.get(k); if (n === undefined) { n = H(x + c / 2, z + c / 2); memo.set(k, n); } return n; };
        for (let x = x0; x < x1; x += c) for (let z = z0; z < z1; z += c) {
            const [u, v] = uv(x + c / 2, z + c / 2); if (u < u0 || u > u1 || v < v0 || v > v1) continue; const y = h(x, z); if (y < .1) continue;
            for (let b = Math.floor(Math.max(0, Math.min(h(x + c, z), h(x, z + c), y - .05)) / B) * B; b < y - .2; b += B) this.boxes.push([x, b, z, c, Math.min(B, y - .15 - b), c, BANDS[Math.round(b / B) % BANDS.length]!]);
            this.boxes.push([x, y - .16, z, c, .16, c, top(x, z, y)]);
        }
        return this;
    }
    /** A low thorny shrub of the desert, grey and half dry. */
    shrub(x: number, z: number, s = 1, y = 0) { this.boxes.push(...spin(sized([[-.5, 0, -.4, 1, .6, .9, 'acacia@-1'], [-.8, .3, -.1, .6, .5, .5, 'acacia@1'], [.2, .4, -.5, .7, .5, .5, 'acacia'], [-.2, .6, 0, .5, .4, .5, 'logEnd@-1']], s), x, z, y)); return this; }
    boulder(x: number, z: number, s = 1, y = 0) { this.boxes.push(...spin(sized([[-1.2, 0, -.9, 2.4, 1.1, 1.8, 'ashlar@-1'], [-.8, 1.05, -.7, 1.5, .6, 1.3, 'ashlar'], [.9, 0, .2, .8, .6, .9, 'tentB@-1'], [-1.4, 0, .5, .8, .5, .8, 'stoneL']], s), x, z, y)); return this; }
}
const stony = (x: number, z: number) => { const n = vnoise(x + 31, z + 7, 8); return n > .7 ? 'logEnd@-1' : n > .42 ? 'ashlar' : 'tentB'; };
/** A height in steps of a layer of rock: the hills stand in broad terraces, as they do there. */
const step = (y: number, s = B) => Math.max(0, Math.round(y / s) * s);
let land: Box[] | undefined;
/** Ridge behind ridge, bare and folded, down towards the valley. */
export function country(): Box[] {
    if (land) return land; const l = new Desert();
    l.terrain(-92, 92, -86, -30, (x, z) => { const [u, v] = uv(x, z), fold = Math.abs(Math.sin(u * .075 + v * .05 + .7)); return step(Math.min(17, (-v - 28) * .5) * (.35 + fold * .8) * (1 - (u + 92) / 184 * .35) + vnoise(x, z, 13) * 2, 2.2); }, stony, 3);
    land = l.clearOf(0).boxes; return land;
}

// ── 1 the road down ────────────────────────────────────────────────────────
const SLOPE = .4, fall = (v: number) => Math.max(0, Math.min(9, (8.4 - v) * SLOPE));
/** The bends of the road, as the eye sees them; each leg lies lower than the one before. */
const BENDS: readonly P2[] = [[-7, -6.4], [6.6, -3.6], [-6.6, 0], [6.4, 3.6], [-2.6, 7.4]];
export const DOWN: readonly P2[] = BENDS.map(([u, v]) => at(u, v)), DOWN_Y = BENDS.map(([, v]) => fall(v));
const downRoad = new Road(DOWN);
const roadAt = (x: number, z: number): [number, number] => { let best = 1e9, y = 0; for (let i = 1; i < DOWN.length; i++) { const [ax, az] = DOWN[i - 1]!, [bx, bz] = DOWN[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; y = DOWN_Y[i - 1]! + (DOWN_Y[i]! - DOWN_Y[i - 1]!) * t; } } return [best, y]; };
/** How high the road is where he walks. */
export const downHeight = (x: number, z: number) => { const [d, y] = roadAt(x, z); return d < 2 ? y : 0; };
export const DOWN_VIEW = view(-9.4, 9.2, -5, 12.8), downLength = downRoad.length;
export function hillside(): Box[] {
    const l = new Desert(), r = rng(12);
    const H = (x: number, z: number) => { const [d, y] = roadAt(x, z), [, v] = uv(x, z); if (d < 1.5) return Math.round(y * 5) / 5; if (v > 8.4) return 0; const wide = Math.max(0, Math.min(1, (d - 1.5) / 2)), n = vnoise(x, z, 6) - .4, far = v < -9 ? (-9 - v) * .55 : 0; return step(fall(v) + far + n * 2.6 * wide, .8); };
    l.terrain(-30, 30, -24, 9, H, (x, z, y) => roadAt(x + .5, z + .5)[0] < 1.35 ? (vnoise(x, z, 2) > .5 ? 'ashlar@1' : 'tent') : stony(x, z + y));
    for (let s = 0; s < downLength; s += 1.5) { const [x, z] = downRoad.at(s), [a, b] = downRoad.at(Math.min(downLength, s + .1)), f = Math.hypot(a - x, b - z) || 1, px = x - (b - z) / f * 1.55, pz = z + (a - x) / f * 1.55, k = r(); if (roadAt(px, pz)[0] > 1.3) l.add([px - .35, downHeight(px, pz) - .1, pz - .35, .5 + k * .3, .36 + k * .3, .6, k > .5 ? 'stoneL' : 'ashlar@-1']); }
    for (let i = 0; i < 64; i++) { const u = r() * 48 - 24, v = -14 + r() * 32, [x, z] = at(u, v), k = r(), [d] = roadAt(x, z); if (d < 2.3) continue; const y = H(Math.floor(x) + .5, Math.floor(z) + .5) - .05; if (k > .5) l.boulder(x, z, .25 + r() * .5, y); else l.shrub(x, z, .6 + r() * .6, y); }
    return l.boxes;
}

// ── the place on the road ──────────────────────────────────────────────────
/** Where he lies: beside the road, on the near side of it. */
export const LIES: P3 = [.6, .05, 6.2], NEAR = 1.5, FAR = -4.2;
export const PASS_VIEW = view(-9, 9.2, -7.8, 5.4);
export const PASS_IN: readonly P2[] = [[-8.6, -.4], [-5.2, -.6], [-1.6, 0], [1.6, 1.2]];
/** A hollow of the road under a wall of rock. The road is wide here: there is room to pass on the other side. */
export function pass(): Box[] {
    const l = new Desert(), r = rng(7);
    const H = (x: number, z: number) => { const edge = -6.8 - Math.sin(x * .32) * .9 - vnoise(x, 3, 4) * 1.4; if (z < edge) return step(Math.min(12, 2.4 + (edge - z) * 1.1 + (vnoise(x, z, 5) - .4) * 3)); return 0; };
    l.terrain(-34, 34, -26, 24, H, stony);
    for (let x = -32; x < 32; x += 1) for (let z = -5.4; z < 3.2; z += 1) { const a = r(), b = vnoise(x, z, 3); if (z > 2 && a > .6 || z < -4.6 && a > .6) continue; const rut = z > -2.2 && z < -1 || z > .4 && z < 1.5; l.add([x, 0, z, 1.03, .05 + a * .02, 1.03, rut ? b > .5 ? 'logEnd@-1' : 'tentB' : b > .55 ? 'tent' : 'ashlar@1']); if (a < .05) l.add([x + .2, .05, z + .3, .4, .16, .34, 'ashlar@-1']); }
    for (const [x, z, s] of [[-7.4, 5.4, 1], [6.2, 5.2, .8], [-4.6, 8.8, .55], [9, 9.4, 1.1], [-11, 10.4, .9], [5.4, 12, .6], [-6.4, -5.9, .6], [8.8, -5.9, .8]] as const) l.boulder(x, z, s);
    for (let i = 0; i < 74; i++) { const x = -26 + r() * 52, z = 4.4 + r() * 17, k = r(); if (Math.abs(x - LIES[0]) < 5 && Math.abs(z - LIES[2]) < 3.6) continue; if (k > .5) l.shrub(x, z, .5 + r() * .6); else if (k > .2) l.add([x, 0, z, .5 + r() * .5, .3, .5, r() > .5 ? 'ashlar@-1' : 'stoneL']); else l.grass(x, z, 0, 'hay@-1'); }
    return l.boxes;
}
/** The way a passer-by goes: down the road, a halt where he sees the man, over to the other side, and on. `near` is how close he comes first. */
export const passing = (near: number): P2[] => [[-8.4, -1.4], [-4, near - .6], [-1.8, near], [1.6, FAR], [5.2, FAR], [7.8, FAR + .2]];
export const SEES = 2, ON: P2 = [6, -3], BESIDE: P2 = [1.2, 4];
/** An open eye, to say that here the player only looks. */
export const eye = (): Box[] => { const b: Box[] = [], S = Math.SQRT1_2, put = (u: number, y: number, w: number, h: number, k: string, d = 0) => b.push([u * S - w * .36 + d, y - h / 2, -u * S - w * .36 + d, w * .72, h, w * .72, k]); for (let i = -4; i <= 4; i++) { const h = .95 * (1 - (i / 4.6) ** 2); put(i * .22, 0, .26, h + .24, 'charcoal'); put(i * .22, 0, .26, h, 'wool', .1); } for (const [u, h] of [[-.16, .5], [0, .62], [.16, .5]] as const) put(u, 0, .24, h, 'robeBlue', .24); put(0, 0, .22, .28, 'charcoal', .38); return b; };

// ── 3 care ─────────────────────────────────────────────────────────────────
export const CARE_VIEW = view(-10.2, 3, -7.4, 4.4, 36), KNEELS: P2 = [.9, 4.1], STANDS: P2 = [3.8, 4.4], BEAST_AT: P2 = [.5, 2.1];
export const JARS: readonly P2[] = [[-.9, 9], [2.1, 9.6]], WOUND: P3 = [LIES[0] + .6, 1, LIES[2]], BOUND: readonly P3[] = [[LIES[0] + .6, .9, LIES[2]], [LIES[0] - 1.2, .8, LIES[2]]];
/** A clay jug of oil (0) and a skin of wine (1). Tilted, it pours. */
export function jar(i: number, pour = false): Box[] {
    const k = i ? 'hide' : 'clay', b: Box[] = i ? [[-.5, 0, -.42, 1, .8, .84, k], [-.4, .78, -.34, .8, .4, .68, `${k}@1`], [-.18, 1.14, -.16, .36, .4, .32, 'hide@-1'], [-.24, 1.5, -.22, .48, .16, .44, 'logEnd']] : [[-.34, 0, -.34, .68, .16, .68, `${k}@-1`], [-.52, .14, -.52, 1.04, .74, 1.04, k], [-.38, .86, -.38, .76, .24, .76, `${k}@1`], [-.18, 1.08, -.18, .36, .36, .36, k], [-.28, 1.4, -.28, .56, .14, .56, `${k}@1`], [.3, .9, -.08, .3, .5, .16, `${k}@-1`]];
    if (!pour) return b;
    return [...b.map(([x, y, z, w, h, d, kk]): Box => [-y * .9 + .7 - h * .9, x + .9, z, h * .9, w, d, kk]), ...Array.from({ length: 7 }, (_, n): Box => [-.72 - (n < 2 ? 0 : .05), .7 - n * .34, -.1, .2, .36, .2, i ? 'purple' : 'gold@1'])];
}
/** What has been poured out, shining where it lies. */
export const wet = (n: number): Box[] => [[-.45, 0, -.3, .3, .04, .6, n > 1 ? 'logEnd' : 'gold@1'], [0, 0, -.44, .36, .04, .5, 'gold@1'], [-.1, 0, .16, .4, .04, .24, 'logEnd']];
export const roll = (): Box[] => [[-.4, 0, -.3, .8, .56, .6, 'linen'], [-.3, .1, .28, .6, .34, .08, 'wool'], [.36, 0, -.24, .8, .06, .48, 'linen']];

// ── 4 the inn ──────────────────────────────────────────────────────────────
export const INN_VIEW = view(-11.2, 9, -5, 8.4), TO_INN: readonly P2[] = [[-7.6, 3.4], [-2.6, 6.4], [1.6, 4.6], [3.8, -1.6]], DOOR: P2 = [4.4, -3.4], WINDOW: P3 = [8.2, 2.9, -3.8], YARD_VIEW = view(-9, 9, -5.6, 6.6);
class Inn extends Desert {
    /** Rooms round a yard, an upper room over the gate, an awning, and a light in the window. */
    inn(x: number, z: number, lit: boolean) {
        const wall = (a: number, b: number, c: number, w: number, h: number, d: number, seed: number) => { const r = rng(seed); this.add([a, b, c, w, h, d, 'ashlar']); for (let i = 0; i < w * h * .5; i++) { const q = r() * (w - 1.1), y = Math.floor(r() * (h - .5) / .6) * .6; this.add([a + q, b + y, c + d - .04, .7 + r() * .4, .5, .08, r() > .5 ? 'ashlar@-1' : 'ashlar@1']); } for (let i = 0; i < d * h * .4; i++) { const q = r() * (d - 1.1), y = Math.floor(r() * (h - .5) / .6) * .6; this.add([a + w - .04, b + y, c + q, .08, .5, .7 + r() * .4, 'ashlar@-1']); } this.add([a - .2, b + h, c - .2, w + .4, .34, d + .4, 'tentB'], [a + .4, b + h + .3, c + .4, w - .8, .1, d - .8, 'tentB@-1']); };
        wall(x, 0, z, 9, 4.4, 6, 3); wall(x + 4.6, 4.7, z + .2, 4.2, 3.2, 5, 5); wall(x - 6.4, 0, z - 1.6, 6.4, 3.4, 5, 8);
        const f = z + 6, light = lit ? 'flame' : 'gap';
        this.add([x + .7, 0, f - .02, 1.8, 3, .12, lit ? 'fire@1' : 'gap'], [x + .4, 0, f - .02, .34, 3.1, .26, 'beam'], [x + 2.5, 0, f - .02, .34, 3.1, .26, 'beam'], [x + .3, 3, f - .02, 2.7, .34, .32, 'beam']);
        this.add([x + 4.3, 2, f - .02, 1.7, 1.6, .1, light], [x + 5.06, 2, f + .06, .16, 1.6, .08, 'beam'], [x + 4.3, 2.74, f + .06, 1.7, .14, .08, 'beam'], [x + 4, 1.74, f - .02, 2.3, .28, .3, 'beam'], [x + 4, 3.6, f - .02, 2.3, .26, .2, 'beam']);
        this.add([x + 6, 6, z + 5.16, 1.2, 1.2, .1, light], [x + 5.8, 5.8, z + 5.16, 1.6, .22, .24, 'beam'], [x - 3.6, 1.3, z + 3.38, 1, 1, .1, 'gap'], [x - 3.8, 1.1, z + 3.38, 1.4, .2, .2, 'beam']);
        for (let i = 0; i < 6; i++) this.add([x + .5 + i * 1.5, 4, f, .28, .28, .34, 'beam']);
        for (let i = 0; i < 5; i++) this.add([x + .1 + i * .7, 3.66 - 0, f + .1, .72, .14, 2, i % 2 ? 'robeRed' : 'linen'], [x + .1 + i * .7, 3.4, f + 2.04, .72, .3, .1, i % 2 ? 'robeRed@-1' : 'linen@-1']); this.add([x + .1, 0, f + 1.9, .2, 3.6, .2, 'trunk'], [x + 3.4, 0, f + 1.9, .2, 3.6, .2, 'trunk']);
        this.jar(x + 7.2, f + .5); this.jar(x + 8.6, f + .3); return this;
    }
}
export function innyard(lit: boolean): Box[] {
    const l = new Inn(), r = rng(19); l.inn(3, -9.8, lit);
    l.terrain(-34, 34, -30, -12, (x, z) => { const [u, v] = uv(x, z); if (x > -5 && x < 14 && z > -14) return 0; return step((-13 - v) * .6 * (.6 + .5 * Math.abs(Math.sin(u * .15))) + (vnoise(x, z, 7) - .4) * 2.4); }, stony);
    const ways = new Road(TO_INN); for (let i = 0; i < 210; i++) { const x = -18 + r() * 34, z = -2.6 + r() * 20, n = ways.at(ways.near([x, z], 0, 99)), d = Math.hypot(n[0] - x, n[1] - z), k = r(); if (d < 1.1) { l.add([x, 0, z, .9, .05, .8, k > .5 ? 'ashlar@1' : 'tent']); continue; } if (d < 2.2 || x > 1 && z < 6.4 && x < 13.5) continue; if (k > .86) l.boulder(x, z, .25 + r() * .5); else if (k > .74) l.shrub(x, z, .5 + r() * .5); else if (k > .4) l.add([x, 0, z, .4 + r() * .5, .2 + r() * .2, .5, r() > .5 ? 'ashlar@-1' : 'stoneL']); }
    l.trough(9.8, .6); l.hay(-3.4, -4.6); l.olive(-6.6, -7.6, 1.15); return l.boxes;
}
// the room
export const ROOM_VIEW = view(-9, 9, -5, 10), BED: P3 = [-.2, .78, -.5], SITS: P2 = [1.2, -2.7], CARRIED: P3 = [-2.6, 1.5, 3.4], LAMP: P3 = [4, 2.7, -2.6], TABLE: P3 = [4.1, 1.42, 2.3];
export function room(): Box[] {
    const l = new Desert(), r = rng(23), X = 6.2, Z = 5.2, h = 3.5;
    l.add([-X, 0, -Z, 2 * X, .1, 2 * Z, 'tentB']); for (let x = -X; x < X - .2; x += 1.24) for (let z = -Z; z < Z - .2; z += 1.04) { const a = r(); l.add([x + .04, .08, z + .04, 1.16, .06, .96, a > .66 ? 'ashlar' : a > .3 ? 'tentB@1' : 'ashlar@-1']); }
    l.add([-X - .6, 0, -Z - .6, 2 * X + .6, h, .6, 'ashlar'], [-X - .6, 0, -Z, .6, h, 2 * Z, 'ashlar'], [-X - .7, h, -Z - .7, 2 * X + .8, .26, .8, 'tentB@1'], [-X - .7, h, -Z + .1, .8, .26, 2 * Z, 'tentB@1']);
    for (let i = 0; i < 24; i++) { const y = .3 + Math.floor(r() * 5) * .6, q = r(); if (i % 2) l.add([-X + q * 11, y, -Z, .9, .46, .06, r() > .5 ? 'ashlar@-1' : 'tentB']); else l.add([-X, y, -Z + q * 9, .06, .46, .9, r() > .5 ? 'ashlar@-1' : 'tentB']); }
    l.add([-4.4, 1.5, -Z, 1.5, 1.5, .08, 'gap'], [-4.6, 1.3, -Z, 1.9, .2, .3, 'beam'], [-3.74, 1.5, -Z + .04, .14, 1.5, .08, 'beam'], [-X, .1, 1.5, .1, 3, 2, 'door'], [-X, 3, 1.3, .2, .3, 2.4, 'beam']);
    // the bed: a frame, straw, a sheet and a pillow
    const [bx, , bz] = BED; l.add([bx - 2.6, .1, bz - 1.15, 5.2, .36, 2.3, 'beam'], [bx - 2.5, .44, bz - 1.05, 5, .22, 2.1, 'hay'], [bx - 2.4, .62, bz - 1.1, 4.8, .14, 2.2, 'linen'], [bx + 1.25, .74, bz - .7, 1.1, .24, 1.4, 'wool']);
    l.add([SITS[0] - .6, .1, SITS[1] - .6, 1.2, .5, 1.2, 'beam'], [-2.2, .12, 1.7, 5, .05, 2.2, 'robeRed'], [-1.9, .15, 1.95, 4.4, .04, 1.7, 'robeOchre'], [-1.5, .18, 2.3, 3.6, .03, 1, 'robeRed@-1']);
    const [tx, , tz] = TABLE; l.add([tx - 1.2, .1, tz - .9, .24, 1.1, .24, 'beam'], [tx + .9, .1, tz - .9, .24, 1.1, .24, 'beam'], [tx - 1.2, .1, tz + .7, .24, 1.1, .24, 'beam'], [tx + .9, .1, tz + .7, .24, 1.1, .24, 'beam'], [tx - 1.4, 1.16, tz - 1.1, 2.8, .24, 2.2, 'gopher'], [tx + .3, 1.4, tz - .7, .8, .9, .8, 'clay'], [tx + .5, 2.3, tz - .5, .4, .3, .4, 'clay@1']);
    const [lx, ly, lz] = LAMP; l.add([lx - .5, .1, lz - .5, 1, .2, 1, 'bronze'], [lx - .1, .3, lz - .1, .2, ly - .6, .2, 'bronze'], [lx - .4, ly - .36, lz - .4, .8, .24, .8, 'clay']); l.jar(-5.6, -4.4); l.jar(4.2, -4.9); l.basket(-5.4, 3.6);
    return l.clearOf(0).boxes;
}
export const flame = (n: number): Box[] => [[-.18, 0, -.18, .36, .26, .36, 'fire'], [-.12 + n * .04, .22, -.12, .24, .34 + n * .1, .24, 'flame']];
export const cup = (): Box[] => [[-.3, 0, -.3, .6, .1, .6, 'clay@-1'], [-.36, .08, -.36, .72, .5, .72, 'clay'], [-.26, .54, -.26, .52, .06, .52, 'blue@1']];
/** The moon: a flat plate, twice as long away from the eye as it is wide, so that it is round on the glass and only its one bright face is seen. */
export const moon = (): Box[] => {
    const b: Box[] = [], s = .2, R = 1.05, mark = (x: number, z: number) => vnoise(x * 2 + 9, z * 2 + 4, 2) > .62 ? 'linen' : 'wool';
    for (let z = -2.4; z < 2.4; z += s) for (let x = -2.4; x < 2.4; x += s) { const u = (x - z) * Math.SQRT1_2, v = (x + z) * Math.SQRT1_2; if (u * u + v * v / 4 > R * R) continue; const k = mark(x, z), l = b[b.length - 1]; if (l && l[2] === z && l[6] === k && Math.abs(l[0] + l[3] - x) < .01) l[3] += s; else b.push([x, 0, z, s, .06, s, k]); }
    return b;
};

// ── 5 the next day ─────────────────────────────────────────────────────────
export const KEEPER: P2 = [5.4, -1.1], PAYS: P2 = [1.9, 1.6], RESTS: P2 = [9.4, -2.6], PURSE: P2 = [1.2, 5.4], BOARD: P3 = [5.2, 1.3, 1.1], LEAVES: readonly P2[] = [[1.9, 2.6], [-2.6, 4.6], [-5, 3]];
/** A bench of stone and boards, where the money is counted out. */
export const board = (): Box[] => [[3.6, 0, .2, .6, 1, 1.7, 'ashlar@-1'], [6.2, 0, .2, .6, 1, 1.7, 'ashlar@-1'], [3.3, .96, 0, 3.8, .26, 2.1, 'gopher'], [3.9, 1.2, .3, 2.6, .05, 1.5, 'robeBlue']];
export const purse = (): Box[] => [[-1.5, 0, -1.3, 3, .1, 2.6, 'hide'], [-1.3, .08, -1.1, 2.6, .06, 2.2, 'hide@1'], [-1.9, 0, -.7, .5, .7, 1.4, 'hide@-1'], [-2.1, .2, -.3, .3, .2, 1.5, 'hide']];
export const COINS: readonly P2[] = [[-.7, -.5], [.6, -.6], [-.6, .6], [.7, .5]];
/** A silver coin, as large as a finger needs it. */
export const coin = (): Box[] => [[-.46, 0, -.22, .92, .16, .44, 'silver'], [-.36, 0, -.36, .72, .17, .72, 'silver'], [-.22, 0, -.46, .44, .16, .92, 'silver'], [-.2, .16, -.24, .34, .05, .44, 'silver@1'], [.04, .16, -.1, .16, .04, .2, 'silver@-1']];
export const THREE: readonly P2[] = [at(-5.8, -.4), at(0, -2.4), at(5.8, -.4)], SIGN: P3 = [at(0, 6.4)[0], 0, at(0, 6.4)[1]], THREE_VIEW = view(-9.4, 9.4, -6, 6.4);
/** A little board on a post, turned to the eye. */
export const sign = (): Box[] => { const b: Box[] = [[-.14, 0, -.14, .28, 1.2, .28, 'trunk']], S = Math.SQRT1_2; for (let i = -5; i <= 5; i++) { const u = i * .3; b.push([u * S - .17, 1.1, -u * S - .17, .34, 1.1, .34, 'beam'], [u * S - .06, 1.22, -u * S - .06, .34, .86, .34, Math.abs(i) > 4 ? 'beam' : 'logEnd']); } return b; };
export const END_VIEW = view(-7.6, 9.6, -5.4, 7);
