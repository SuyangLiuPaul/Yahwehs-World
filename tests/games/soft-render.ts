// A software rasteriser for the games' box models: the same camera (30 degrees down, orthographic, texels per cubit) and the same face
// tones as the WebGL pass (engine/mesh.ts boxData), with no browser and no GPU. It draws what the first render target holds: flat face
// colours and a depth buffer. The post pass (shadows, edges, ground) is not drawn; `edges` reproduces its depth-edge rule for tests.
// Used by the B4R3 node tests to look at silhouettes (cherubim, oxen) and to count runs of a tone.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import type { Box } from '../../src/games/core/contracts.ts';
import { boxData, outlineId, OUTLINE_GOLD, rampFor, COURSE_MIN, JOINT_MIN, BOARD_MIN } from '../../src/games/engine/mesh.ts';

export interface Soft { w: number; h: number; rgb: Uint8Array; depth: Float32Array; flag: Uint8Array; owner: Int32Array; x0: number; y0: number; zoom: number; yaw: number; /** 1 where the first pass drew a course line or a joint */ line?: Uint8Array }
/** Screen position (texels, y down) and depth toward the camera of a world point. */
export function project(x: number, y: number, z: number, yaw: number, zoom: number): [number, number, number] {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    return [(x * c - z * s) * zoom, -(-.5 * s * x + Math.sqrt(3) / 2 * y - .5 * c * z) * zoom, x * s * Math.sqrt(3) / 2 + y * .5 + z * c * Math.sqrt(3) / 2];
}
/** Renders boxes at `zoom` texels per cubit. `groups` (optional, one id per box) is written to `owner` so a test can ask which part a texel shows. */
export function render(boxes: Box[], opts: { yaw?: number; zoom?: number; pad?: number; bg?: [number, number, number]; groups?: number[]; window?: [number, number, number, number] } = {}): Soft {
    const yaw = opts.yaw ?? Math.PI / 4, zoom = opts.zoom ?? 4, pad = opts.pad ?? 2;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const b of boxes) for (let i = 0; i < 8; i++) { const p = project(b[0] + (i & 1 ? b[3] : 0), b[1] + (i & 2 ? b[4] : 0), b[2] + (i & 4 ? b[5] : 0), yaw, zoom); minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    if (opts.window) [minX, minY, maxX, maxY] = opts.window;
    const x0 = Math.floor(minX) - pad, y0 = Math.floor(minY) - pad, w = Math.ceil(maxX) - x0 + pad, h = Math.ceil(maxY) - y0 + pad;
    const rgb = new Uint8Array(w * h * 3), depth = new Float32Array(w * h).fill(-Infinity), flag = new Uint8Array(w * h), line = new Uint8Array(w * h), owner = new Int32Array(w * h).fill(-1), bg = opts.bg ?? [222, 226, 232];
    for (let i = 0; i < w * h; i++) { rgb[i * 3] = bg[0]; rgb[i * 3 + 1] = bg[1]; rgb[i * 3 + 2] = bg[2]; }
    boxes.forEach((box, bi) => {
        const d = boxData([box], yaw), n = d.pos.length / 9;
        for (let t = 0; t < n; t++) {
            const P = [0, 1, 2].map(k => project(d.pos[t * 9 + k * 3]!, d.pos[t * 9 + k * 3 + 1]!, d.pos[t * 9 + k * 3 + 2]!, yaw, zoom));
            const [a, b, c] = P as [[number, number, number], [number, number, number], [number, number, number]];
            const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(area) < 1e-9) continue;
            const lx = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - x0)), hx = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0]) - x0));
            const ly = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - y0)), hy = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1]) - y0));
            for (let py = ly; py <= hy; py++) for (let px = lx; px <= hx; px++) {
                const sx = px + x0 + .5, sy = py + y0 + .5;
                const w0 = ((b[0] - sx) * (c[1] - sy) - (b[1] - sy) * (c[0] - sx)) / area, w1 = ((c[0] - sx) * (a[1] - sy) - (c[1] - sy) * (a[0] - sx)) / area, w2 = 1 - w0 - w1;
                if (w0 < -1e-7 || w1 < -1e-7 || w2 < -1e-7) continue;
                const z = w0 * a[2] + w1 * b[2] + w2 * c[2], i = py * w + px;
                if (z <= depth[i]!) continue;
                depth[i] = z; flag[i] = (d.aux[t * 6]! & 15) + 16; owner[i] = opts.groups ? opts.groups[bi]! : bi;
                // B4R4 item 5: the first pass's course line and joint on a dressed block (mesh.ts material()): bond interpolated at this texel and at
                // the texels below and beside it, as dFdy and dFdx do
                let k2 = 1;
                if (d.bond && d.bond[t * 6]! > .5) {
                    const at = (px2: number, py2: number, c: number) => { const u0 = ((b[0] - px2) * (c0[1] - py2) - (b[1] - py2) * (c0[0] - px2)) / area, u1 = ((c0[0] - px2) * (a[1] - py2) - (c0[1] - py2) * (a[0] - px2)) / area; return u0 * d.bond![t * 6 + c]! + u1 * d.bond![t * 6 + 2 + c]! + (1 - u0 - u1) * d.bond![t * 6 + 4 + c]!; };
                    const c0 = c, v = at(sx, sy, 0), u = at(sx, sy, 1), dv = Math.abs(at(sx, sy + 1, 0) - v), du = Math.abs(at(sx + 1, sy, 1) - u);
                    const board = u > 2.5, uu = u - (board ? 3 : 1);
                    if (board ? (du <= 1 / BOARD_MIN && uu < du) : (dv <= 1 / COURSE_MIN && (v - 1 < dv || (du <= 1 / JOINT_MIN && uu < du)))) { k2 = 0; line[i] = 1; } else line[i] = 0;
                } else line[i] = 0;
                for (let k = 0; k < 3; k++) rgb[i * 3 + k] = Math.round((k2 ? d.col[t * 9 + k]! : d.joint![t * 9 + k]!) * 255);
            }
        }
    });
    return { w, h, rgb, depth, flag, owner, x0, y0, zoom, yaw, line };
}
/** The post pass's depth-edge rule (pixel.ts FINAL_FRAG) on the software depth buffer: 0 none, 1 lower-right shade, 2 upper-left highlight.
 *  `threshold` is in texels of depth (the shader's `a+b > threshold/zoom`). Depth here grows toward the camera, the shader's away from it. */
export function edges(s: Soft, threshold: number, solid = true): Uint8Array {
    const raw = rawEdges(s, threshold); if (!solid) return raw;
    // the shader's continuity rule (B4R3 item 9): a texel keeps its edge only when two or more of its eight neighbours carry the same edge
    const out = new Uint8Array(s.w * s.h);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const e = raw[y * s.w + x]!; if (!e) continue; let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < s.w && y + dy < s.h && raw[(y + dy) * s.w + x + dx] === e) n++; if (n >= 2) out[y * s.w + x] = e; }
    return out;
}
function rawEdges(s: Soft, threshold: number, vertical = true): Uint8Array {
    const out = new Uint8Array(s.w * s.h), far = -1e6;
    const at = (x: number, y: number) => x < 0 || y < 0 || x >= s.w || y >= s.h || s.depth[y * s.w + x] === -Infinity ? far : s.depth[y * s.w + x]!;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const d = at(x, y); if (d === far || (s.flag[y * s.w + x]! - 16 & 4)) continue;
        let a = d - at(x - 1, y - 1), b = d - at(x + 1, y + 1);    // upper-left and lower-right neighbours, how much farther they are
        const a2 = d - at(x, y - 1), b2 = d - at(x, y + 1);         // and the pair straight up and down (B4R3 item 9)
        if (vertical && a2 + b2 > a + b) { a = a2; b = b2; }
        if (a + b > threshold / s.zoom) out[y * s.w + x] = b >= a ? 1 : 2;
    }
    return out;
}
/** The rule before B4R3: the diagonal pair alone, 3 texels, no continuity test. */
export const oldEdges = (s: Soft) => rawEdges(s, 3, false);
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (buf: Uint8Array) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** PNG of a render, scaled by whole texels (for a person to look at; tests read the buffers). */
export function png(s: { w: number; h: number; rgb: Uint8Array }, file: string, scale = 4) {
    const W = s.w * scale, H = s.h * scale, raw = Buffer.alloc((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { const i = (Math.floor(y / scale) * s.w + Math.floor(x / scale)) * 3, o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = s.rgb[i]!; raw[o + 1] = s.rgb[i + 1]!; raw[o + 2] = s.rgb[i + 2]!; } }
    const chunk = (type: string, data: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(body)); return Buffer.concat([len, body, c]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
    writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
/** Paints the edge rule over a copy of the colour buffer the way the shader does (shade x .74, highlight 30 % warm). */
export function withEdges(s: Soft, threshold: number): Soft {
    const e = edges(s, threshold), rgb = new Uint8Array(s.rgb);
    for (let i = 0; i < e.length; i++) { if (e[i] === 1) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = Math.round(rgb[i * 3 + k]! * [.74, .72, .82][k]!); else if (e[i] === 2) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = Math.round(rgb[i * 3 + k]! * .7 + [255, 232, 180][k]! * .3); }
    return { ...s, rgb };
}

/** The post pass's cast-figure outline (pixel.ts, B4R4 item 4) on the software buffers: a texel is inked when one of its four neighbours belongs to
 *  another outline id and stands before it (or level with it, for a texel of no id). Returns the ids' mask (0 none, else the id that inked it)
 *  and paints a copy. `boxes` are the rendered boxes (owner must be the box index: render without `groups`). */
export function castOutline(s: Soft, boxes: Box[]): { ink: Uint8Array; painted: Soft } {
    const ids = boxes.map(b => outlineId(b[6])), id = (i: number) => s.owner[i]! < 0 ? 0 : ids[s.owner[i]!]!, ink = new Uint8Array(s.w * s.h), rgb = new Uint8Array(s.rgb);
    const inkOf = (n: number) => rampFor(n < OUTLINE_GOLD ? 'bronze' : 'gold').ramp[0]!.map(v => Math.round(v * 255));
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const i = y * s.w + x, my = id(i), d = s.depth[i]!;
        for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]] as const) {
            const qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= s.w || qy >= s.h) continue;
            const q = qy * s.w + qx, iq = id(q); if (!iq || iq === my) continue;
            if (s.depth[q]! > d + (my ? .06 : -.5)) { ink[i] = iq; const c = inkOf(iq); rgb[i * 3] = c[0]!; rgb[i * 3 + 1] = c[1]!; rgb[i * 3 + 2] = c[2]!; break; }
        }
    }
    return { ink, painted: { ...s, rgb } };
}
