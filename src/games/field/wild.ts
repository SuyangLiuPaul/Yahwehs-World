import type { Box } from '../core/contracts.ts';
import { rng, vnoise } from '../engine/props.ts';
import { Land, at } from './land.ts';
/** Hills, brooks and rough ground for the hands-on games: a country with a shape, so that no picture ends in a flat field. */
export const spin = (bs: Box[], x: number, z: number, y = 0): Box[] => bs.map(([a, b, c, w, h, d, k]) => [a + x, b + y, c + z, w, h, d, k]);
export const sized = (bs: Box[], s: number): Box[] => bs.map(([a, b, c, w, h, d, k]) => [a * s, b * s, c * s, w * s, h * s, d * s, k]);
/** A standing figure laid on the ground: on its back along +x, or on its face. */
export function lain(bs: Box[], onFace = false): Box[] {
    const low = Math.min(...bs.map(b => b[2])), high = Math.max(...bs.map(b => b[2] + b[5]));
    return bs.filter(b => b[4] > .05).map(([x, y, z, w, h, d, k]) => onFace ? [y, high - z - d, x, h, d, w, k] : [y, z - low, x, h, d, w, k]);
}
export const uv = (x: number, z: number) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2] as const;
export class Wild extends Land {
    /** Ground that rises: `height(u, v)` in cubits as the eye sees the place, in steps of half a cubit; nothing where it is not above the plain. */
    hills(u0: number, u1: number, v0: number, v1: number, height: (u: number, v: number) => number, o: { cell?: number; keys?: string[]; rock?: string } = {}) {
        const c = o.cell ?? 2, keys = o.keys ?? ['acacia@1', 'acacia@1', 'acacia', 'hide@1'], rock = o.rock ?? 'camel';
        const xs = [at(u0, v0), at(u1, v0), at(u0, v1), at(u1, v1)], x0 = Math.min(...xs.map(p => p[0])), x1 = Math.max(...xs.map(p => p[0])), z0 = Math.min(...xs.map(p => p[1])), z1 = Math.max(...xs.map(p => p[1]));
        for (let x = Math.floor(x0 / c) * c; x < x1; x += c) for (let z = Math.floor(z0 / c) * c; z < z1; z += c) {
            const [u, v] = uv(x + c / 2, z + c / 2); const base = height(u, v); if (u < u0 || u > u1 || v < v0 || v > v1 || base <= 0) continue;
            const h = Math.round((base + (vnoise(x, z, 7) - .5) * 1.6) * 2) / 2; if (h < .5) continue;
            const n = vnoise(x + 40, z, 5), k = n > .72 ? rock : keys[Math.floor(vnoise(x, z + 90, 4) * keys.length) % keys.length]!;
            this.boxes.push([x, 0, z, c, h, c, k]);
        }
        return this;
    }
    top(x: number, z: number) { let h = 0; for (const [a, b, c, w, k, d] of this.boxes) if (a <= x && x < a + w && c <= z && z < c + d) h = Math.max(h, b + k); return h; }
    /** A spreading tree of the valley: a terebinth, which is what Elah means. */
    elah(x: number, z: number, s = 1, y = 0) {
        this.boxes.push(...spin(sized([[-.7, 0, -.6, 1.4, 3.2, 1.2, 'trunk'], [-2.2, 2.6, -.3, 1.8, .6, .6, 'trunk'], [.6, 2.9, -.3, 1.6, .6, .6, 'trunk'], [-3.2, 3.1, -2.8, 6.4, 1.7, 5.6, 'leafD'], [-2.6, 4.6, -2.3, 5, 1.5, 4.6, 'leaf'], [-1.4, 5.9, -1.3, 2.8, .9, 2.6, 'leafL'], [2.4, 3.6, -1, 1.8, 1.3, 2.6, 'leaf'], [-1, 3.5, 2.2, 2.6, 1.3, 1.6, 'leaf']], s), x, z, y)); return this;
    }
    grass(x: number, z: number, y = 0, k = 'leafL') { this.boxes.push([x, y, z, .24, .7, .24, k], [x + .34, y, z + .2, .22, .95, .22, 'leaf'], [x + .1, y, z + .5, .22, .55, .22, k]); return this; }
    /** Small growth and stones over a wide ring, but never where `keep` says the ground is in use. */
    scatter(seed: number, n: number, wide: number, v0: number, v1: number, keep: (u: number, v: number) => boolean, trees = .16) {
        const r = rng(seed), base = this.boxes.length ? [...this.boxes] : [], top = (x: number, z: number) => { let h = 0; for (const b of base) if (b[0] <= x && x < b[0] + b[3] && b[2] <= z && z < b[2] + b[5]) h = Math.max(h, b[1] + b[4]); return h; };
        for (let i = 0; i < n; i++) {
            const u = (r() - .5) * 2 * wide, v = v0 + r() * (v1 - v0), k = r(), s = r(); if (keep(u, v)) continue; const [x, z] = at(u, v), y = top(x, z);
            if (k < trees) this.elah(x, z, .6 + s * .35, y); else if (k < .45) this.boxes.push(...spin(sized([[-1, 0, -.7, 2, 1, 1.4, 'stone'], [-.3, 1, -.4, 1, .5, .8, 'stoneL']], .35 + s * .55), x, z, y)); else if (k < .75) this.boxes.push(...spin(sized([[-1, 0, -1, 2, 1.1, 2, 'bush'], [-.5, 1.1, -.5, 1, .5, 1, 'bushL']], .4 + s * .5), x, z, y)); else this.grass(x, z, y);
        }
        return this;
    }
    /** A goat-hair tent standing on the ground, its door towards the eye; a coloured cloth hangs beside the door. */
    pitch(x: number, z: number, cloth = 'robeBlue', s = 1, y = 0) {
        const b: Box[] = [], hs = [1.5, 1.1, 1, .8, .6]; let yy = 0;
        hs.forEach((h, i) => { const n = i * .8; b.push([0, yy, n, 8, h, 7.4 - 2 * n, i % 2 ? 'goatHair@1' : 'goatHair']); yy += h; });
        b.push([7.9, 0, 2.7, .16, 3, 2, 'gap'], [7.92, 0, 4.7, .3, 3.2, 1.1, cloth], [7.92, 3.1, 2.5, .3, .4, 3.4, `${cloth}@-1`], [8, 0, 1.4, .24, 4.4, .24, 'trunk'], [8, 0, 5.9, .24, 4.4, .24, 'trunk']);
        this.boxes.push(...spin(sized(b, s), x, z, y)); return this;
    }
}
