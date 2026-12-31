import type { Box } from '../core/contracts.ts';
export const hash = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
export const vnoise = (x: number, z: number, s: number) => { const X = x / s, Z = z / s, xi = Math.floor(X), zi = Math.floor(Z), fx = X - xi, fz = Z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return hash(xi, zi) * (1 - u) * (1 - v) + hash(xi + 1, zi) * u * (1 - v) + hash(xi, zi + 1) * (1 - u) * v + hash(xi + 1, zi + 1) * u * v; };
export function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** A loose herd: `n` spots in a ragged cluster around (cx, cz), never closer than `gap`, each with its own quarter-turn facing.
 *  Deterministic from `seed`, so a save always draws the same herd. */
/** `clear` (2026-12-27) keeps a spot out of whatever is already standing there: a herd laid out among stone blocks or a stack of
 *  timber used to be scattered through them. A spot that cannot be found clear in 24 tries is still returned — engine/motion.ts
 *  standClear then steps it out — so a crowded yard never loses its people. */
export function herdSpots(n: number, cx: number, cz: number, r: number, seed: number, gap = 3.2, clear?: (x: number, z: number) => boolean, faces = [0, 1, 2, 3]): { x: number; z: number; q: number; seed: number; scale: number; pose: number }[] {
    const rnd = rng(seed), out: { x: number; z: number; q: number; seed: number; scale: number; pose: number }[] = [], lead = Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
        let best: { x: number; z: number } | undefined, far = -1;
        for (let t = 0; t < 24; t++) {
            const angle = rnd() * Math.PI * 2, d = r * Math.sqrt(rnd()), x = cx + Math.cos(angle) * d * 1.3, z = cz + Math.sin(angle) * d * .8;
            const near = out.reduce((m, o) => Math.min(m, Math.hypot(o.x - x, o.z - z)), 1e9);
            // The first three form a triangle wider than a one-tile strip: no line can
            // pass within .5 tile of all of them. Further spots cannot undo that spread.
            const a = out[0], b = out[1], width = i === 2 ? Math.abs((b!.x - a!.x) * (z - a!.z) - (b!.z - a!.z) * (x - a!.x)) / Math.max(Math.hypot(b!.x - a!.x, b!.z - a!.z), Math.hypot(x - a!.x, z - a!.z), Math.hypot(x - b!.x, z - b!.z)) : Infinity;
            const rowGap = out.reduce((m, o) => Math.min(m, Math.abs(o.z - z)), Infinity);
            const score = Math.min(near / gap, width / 1.1, rowGap / .15, clear && !clear(x, z) ? 0 : 9);
            if (score >= 1) { best = { x, z }; break; }
            if (score > far) { far = score; best = { x, z }; }
        }
        // most of a herd faces the same way, a few look elsewhere
        /* `faces` (2026-12-27) limits which way a herd may stand: the camera looks from +x and +z, so a beast turned to 0 shows nothing
           but its back, and a close quest wants a head, an eye and a muzzle. The draws are unchanged — only the turn they land on is
           mapped into the allowed set — so the ground a herd stands on does not move when a game limits its facings. */
        const q0 = i === 0 ? lead : i === 1 ? (lead + 1 + Math.floor(rnd() * 3)) % 4 : rnd() < .65 ? lead : Math.floor(rnd() * 4);
        const q = faces.includes(q0) ? q0 : faces[q0 % faces.length]!;
        out.push({ x: best!.x, z: best!.z, q, seed: seed * 7 + i * 13 + Math.floor(rnd() * 50), scale: .9 + rnd() * .2, pose: i % 2 });
    }
    return out;
}
export const segDist = (x: number, z: number, pts: number[][]) => { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, dx = bx! - ax!, dz = bz! - az!, t = Math.max(0, Math.min(1, ((x - ax!) * dx + (z - az!) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax! - dx * t, z - az! - dz * t)); } return best; };
/** A box list placed at x, z (and y). Used for every prop; a prop is 2–8 boxes (LOOK-SPEC §2.6). */
export class Dress {
    boxes: Box[] = [];
    /** Set by the country builders: how big a thing standing here may be drawn, where the drawn ground ends before the painted plain
     *  does (engine/surroundings.ts). One is full size, zero is nothing at all. */
    shoreSize?: (x: number, z: number) => number;
    put(bs: Box[], x: number, z: number, y = 0) { for (const [bx, by, bz, w, h, d, k] of bs) this.boxes.push([bx + x, by + y, bz + z, w, h, d, k]); }
    tree(x: number, z: number, h: number, conifer: boolean) {
        this.put([[-.6, 0, -.6, 1.2, h * .3, 1.2, 'trunk']], x, z);
        // B4R1 N-P2-11: seven tiers, each inset, two greens alternating by tier, the trunk showing below (the crudest thing in frame at the Sea's zoom).
        if (conifer) for (let i = 0; i < 7; i++) { const rr = (3.5 - i * .42) * h / 12; this.put([[-rr, h * .24 + i * h * .105, -rr, rr * 2, h * .14, rr * 2, i % 2 ? 'leaf' : 'leafD']], x, z); }
        else { const rr = h * .3; this.put([[-rr, h * .3, -rr, rr * 2, h * .42, rr * 2, 'leafB'], [-rr * .62, h * .72, -rr * .62, rr * 1.24, h * .26, rr * 1.24, 'leafBL'], [rr * .5, h * .36, -rr * .5, rr * .9, h * .3, rr * .9, 'leafB']], x, z); }
    }
    bush(x: number, z: number, s: number) { this.put([[-s, 0, -s, s * 2, s * 1.1, s * 2, 'bush'], [-s * .5, s * 1.1, -s * .5, s, s * .5, s, 'bushL']], x, z); }
    rock(x: number, z: number, s: number) { this.put([[-s, 0, -s * .7, s * 2, s, s * 1.4, 'stone'], [-s * .3, s, -s * .4, s, s * .5, s * .8, 'stoneL']], x, z); }
    stump(x: number, z: number) { this.put([[-.9, 0, -.9, 1.8, 1, 1.8, 'trunk'], [-.7, 1, -.7, 1.4, .15, 1.4, 'logEnd']], x, z); }
    pile(x: number, z: number, n = 3) { for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) this.put([[0, 0, 0, 12, 1.4, 1.4, 'log'], [12, .2, .2, .15, 1, 1, 'logEnd']], x, z + row * .8 + i * 1.6, row * 1.4); }
    crate(x: number, z: number) { this.put([[0, 0, 0, 2.2, 1.6, 1.6, 'wicker'], [.2, 1.6, .2, 1.8, .2, 1.2, 'deck']], x, z); }
    horse(x: number, z: number) { this.put([[0, 0, 0, .7, 1.6, 2.4, 'beam'], [3.3, 0, 0, .7, 1.6, 2.4, 'beam'], [-.6, 1.6, .5, 5.2, .7, 1.4, 'deck']], x, z); }  /* N-P3-8: legs and rail wide enough to throw a solid shadow, not a dotted line */
    tent(x: number, z: number) { this.put(tentBoxes(), x, z); }
    hearth(x: number, z: number) { this.put([[0, 0, 0, 2.4, .5, 2.4, 'stone'], [.5, .5, .5, 1.4, .6, 1.4, 'charcoal']], x, z); }
    cauldron(x: number, z: number) { this.put([[0, 0, 0, 2.6, 2, 2.6, 'iron'], [.3, 2, .3, 2, .3, 2, 'post']], x, z); }
    hay(x: number, z: number) { this.put([[0, 0, 0, 2.6, 1.6, 1.8, 'hay'], [0, .7, -.02, 2.6, .2, 1.84, 'wicker']], x, z); }
    jar(x: number, z: number) { this.put([[0, 0, 0, 1.6, 2, 1.6, 'clay'], [.3, 2, .3, 1, .4, 1, 'post']], x, z); }
    basket(x: number, z: number) { this.put([[0, 0, 0, 1.8, 1.2, 1.8, 'wicker'], [.3, 1.2, .3, 1.2, .3, 1.2, 'hay']], x, z); }
    trough(x: number, z: number) { this.put([[0, 0, 0, 5, 1, 1.4, 'beam'], [.3, .9, .3, 4.4, .2, .8, 'stoneL']], x, z); }
    /** Rail fence: posts 0.6 × 2.2 every 4 cubits, two log rails; `gap` leaves a stretch open. */
    fence(x0: number, z0: number, x1: number, z1: number, gap?: [number, number]) {
        const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 4);
        for (let i = 0; i <= n; i++) { const t = i / n; if (gap && t > gap[0] && t < gap[1]) continue; const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; this.boxes.push([x - .3, 0, z - .3, .6, 2.2, .6, 'beam']); }
        const w = Math.abs(x1 - x0) || .3, d = Math.abs(z1 - z0) || .3;
        for (const y of [.8, 1.7]) {
            if (!gap) this.boxes.push([Math.min(x0, x1), y, Math.min(z0, z1), w, .3, d, 'log']);
            else { const L = Math.hypot(x1 - x0, z1 - z0), a = gap[0], b = gap[1]; for (const [s, e] of [[0, a], [b, 1]] as [number, number][]) { const xa = x0 + (x1 - x0) * s, xb = x0 + (x1 - x0) * e, za = z0 + (z1 - z0) * s, zb = z0 + (z1 - z0) * e; void L; this.boxes.push([Math.min(xa, xb), y, Math.min(za, zb), Math.abs(xb - xa) || .3, .3, Math.abs(zb - za) || .3, 'log']); } }
        }
    }
}

/** B4R1 step 10 (P1-14 b): a goat-hair tent seen as a ridge silhouette, not stone steps. Nine cubits long (x), seven wide (z): five tiers narrowing to a 1-cubit
 *  ridge, the body in goat-hair brown-black (goatHair and goatHair@1), a door in `gap` on the gable end, two guy lines to the ground. No dashes or dots. */
export function tentBoxes(): Box[] {
    const b: Box[] = [], hs = [1.4, 1, .9, .8, .6], keys = ['goatHair', 'goatHair', 'goatHair@1', 'goatHair@1', 'goatHair'];
    let y = 0;
    for (let i = 0; i < 5; i++) { const inset = i * .75, w = 7 - 2 * inset; b.push([0, y, inset, 9, hs[i]!, w, keys[i]!]); y += hs[i]!; }
    b.push([8.8, 0, 2.8, .2, 3, 1.4, 'gap']);                       // the door, on the gable end
    for (const end of [-1, 1]) for (let j = 0; j < 6; j++) {          // two guy lines, ridge end to the ground, 1 texel
        const t = j / 6; b.push([end < 0 ? -t * 2.4 - .1 : 9 + t * 2.4, 4.6 * (1 - t), 3.4, .12, .12, .12, 'post']);
    }
    return b;
}
