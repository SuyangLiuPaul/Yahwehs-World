import type { Box } from '../core/contracts.ts';
import { Dress, rng } from '../engine/props.ts';
import { UNSHADED } from './shade.ts';
/** A place given as the eye sees it: `u` cubits to the right, `v` towards the viewer. */
export const at = (u: number, v: number): [number, number] => [(u + v) * Math.SQRT1_2, (v - u) * Math.SQRT1_2];
/** Fields, houses, trees and stores for the hands-on games, all of boxes from the engine's own palette. */
export class Land extends Dress {
    add(...b: Box[]) { this.boxes.push(...b); return this; }
    /** From here on these throw no shadow. */
    clearOf(from: number) { for (const b of this.boxes.slice(from)) UNSHADED.add(b); return this; }
    /** A date palm: a leaning trunk of rings and a crown of drooping fronds. */
    palm(x: number, z: number, h = 9, seed = 1) {
        const lean = ((seed * 37) % 7 - 3) * .09;
        for (let i = 0; i < 6; i++) this.boxes.push([x - .42 + lean * i, i * h / 6, z - .42, .84, h / 6 + .05, .84, i % 2 ? 'trunk' : 'beam']);
        const cx = x + lean * 6, y = h;
        // the crown: fronds that rise a little from the heart, arch and hang, each narrower towards its tip
        this.boxes.push([cx - .7, y - .1, z - .7, 1.4, .7, 1.4, 'leaf']);
        for (const [dx, dz, up] of [[1, 0, 0], [-1, 0, .15], [0, 1, 0], [0, -1, .15], [.72, .72, -.15], [-.72, .72, 0], [.72, -.72, 0], [-.72, -.72, .3]] as const) for (let i = 0; i < 5; i++) {
            const r = .6 + i * .66, drop = [.45, .6, .4, -.1, -.75][i]! + up, w = [1, 1, .95, .85, .66][i]!;
            this.boxes.push([cx + dx * r - w / 2, y + drop, z + dz * r - w / 2, w, i > 2 ? .7 : .42, w, i % 2 ? 'leafL' : i > 2 ? 'leafD' : 'leaf']);
        }
        this.boxes.push([cx - .5, y - .6, z + .3, .5, .6, .4, 'gopherDark'], [cx + .2, y - .7, z + .1, .5, .7, .4, 'gopherDark']);
        return this;
    }
    olive(x: number, z: number, s = 1) { this.put(([[-.5, 0, -.4, 1, 2.2, .8, 'trunk'], [-1.9, 2, -1.7, 3.6, 1.7, 3.4, 'acacia'], [-1.3, 3.5, -1.2, 2.7, 1.2, 2.4, 'acacia@1'], [.6, 2.4, .5, 1.9, 1.3, 1.8, 'acacia'], [-2.3, 2.5, -.4, 1.3, 1.1, 1.6, 'acacia@-1']] as Box[]).map(([a, b, c, w, h, d, k]) => [a * s, b * s, c * s, w * s, h * s, d * s, k]), x, z); return this; }
    /** A flat-roofed house: mud brick, a door and a window on the side that is seen, beams under the roof. */
    house(x: number, z: number, w: number, h: number, d: number, key = 'tentB', cloth?: string) {
        this.boxes.push([x, 0, z, w, h, d, key], [x - .15, h, z - .15, w + .3, .4, d + .3, `${key}@1`], [x + .4, h + .32, z + .4, w - .8, .1, d - .8, `${key}@-1`]);
        const dx = x + w * .5 - .6; this.boxes.push([dx, 0, z + d - .02, 1.3, 2.7, .08, 'door'], [dx - .2, 2.7, z + d - .02, 1.7, .25, .16, 'beam']);
        this.boxes.push([x + w - .02, h * .5, z + d * .35, .08, .9, .8, 'gap'], [x + w - .02, h * .5 - .2, z + d * .35 - .15, .16, .2, 1.1, 'beam']);
        for (let i = 0; i < Math.floor(w / 1.5); i++) this.boxes.push([x + .5 + i * 1.5, h - .5, z + d, .3, .3, .35, 'beam']);
        if (cloth) this.boxes.push([dx - .7, 2.95, z + d, 2.7, .14, 1.5, cloth], [dx - .7, 2.8, z + d + 1.4, 2.7, .3, .14, `${cloth}@-1`]);
        return this;
    }
    /** Standing grain: a block of stalks two cubits high, uneven at the top, with paths of soil between the rows. */
    crop(x0: number, z0: number, x1: number, z1: number, kind: 'ripe' | 'green' | 'stubble' | 'bare', seed = 1, h = 1.9) {
        const r = rng(seed); this.boxes.push([x0, 0, z0, x1 - x0, .07, z1 - z0, kind === 'bare' ? 'camel' : 'cedar']);
        for (let z = z0 + .25; z < z1 - .4; z += 1) for (let x = x0 + .2; x < x1 - .3; x += .8) {
            const n = r(), t = kind === 'ripe' ? h * (.82 + n * .3) : kind === 'green' ? .8 + n * .3 : kind === 'stubble' ? .3 + n * .12 : 0;
            if (kind === 'bare') { if (n > .93) this.boxes.push([x, .06, z, .5, .12, .3, 'gopher']); continue; }
            if (kind === 'stubble' && n < .2) continue;
            this.boxes.push([x, .05, z, .56, t, .5, kind === 'green' ? n > .5 ? 'leafL' : 'leaf' : n > .6 ? 'hay@1' : n > .25 ? 'hay' : 'hay@-1']);
            if (kind === 'ripe' && n > .45) this.boxes.push([x + .1, t, z + .05, .32, .34, .32, 'logEnd']);
        }
        return this;
    }
    /** A store opened to the eye: two high walls behind, two low ones in front, and the grain between them up to `level` (0 to 1). */
    store(x: number, z: number, s: number, h: number, level: number, cloth: string) {
        const w = .55, low = 1.0, top = h - .5, from = this.boxes.length;
        this.boxes.push([x, 0, z, s, .3, s, 'ashlar@-1'], [x, 0, z, s, h, w, 'ashlar'], [x, 0, z, w, h, s, 'ashlar'], [x, 0, z + s - w, s, low, w, 'ashlar'], [x + s - w, 0, z, w, low, s, 'ashlar']);
        for (const [a, b] of [[x, z], [x + s - w, z], [x, z + s - w]] as const) this.boxes.push([a - .1, h, b - .1, w + .2, .5, w + .2, 'ashlar@1']);
        // the city's colour: a band painted round the top of the wall, and the same colour on a flag
        this.boxes.push([x - .06, h - .75, z - .06, s + .06, .5, w + .12, cloth], [x - .06, h - .75, z - .06, w + .12, .5, s + .06, cloth]);
        this.boxes.push([x + .1, h, z + .1, .22, 3.2, .22, 'trunk'], [x + .3, h + 1.7, z + .12, 1.9, 1.3, .14, cloth], [x + 2.2, h + 1.9, z + .12, .5, .9, .14, `${cloth}@-1`]);
        if (level > 0) {
            // the grain lies as it was tipped in: high in the back corner, running down to the low front walls
            const inner = s - 2 * w, y = (top - .3) * level, n = 5;
            for (let i = 0; i < n; i++) { const e = inner * (.36 + .64 * i / (n - 1)); this.boxes.push([x + w, .3, z + w, e, Math.max(.12, y * (1 - .78 * i / (n - 1))), e, i % 2 ? 'hay@1' : 'hay']); }
        }
        return this.clearOf(from);
    }
}
