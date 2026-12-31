import { OrthographicCamera, Vector3 } from 'three';
import type { Rect } from '../core/contracts.ts';
/** LOOK-SPEC §4.1: texels per cubit. */
export const ZOOMS = [.5, .75, 1, 1.25, 1.5, 2, 3, 4, 6, 8] as const;
/** How far out the player may pinch. The country round each site is laid out to fill the view (engine/surroundings.ts), and at half
 *  size it no longer does: the site shrinks into the middle and bare ground opens round the edges. A framing the game chooses itself
 *  may still use the half step, where it is composed for that one picture. 2026-12-27, Paul: zoom out 外面就是一片地了. */
export const USER_MIN_ZOOM = .75;
export const nearestZoom = (z: number) => ZOOMS.reduce((best, v, j) => Math.abs(v - z) < Math.abs(ZOOMS[best]! - z) ? j : best, 0);
/** floor keeps remainder [0,1), including negative targets. Slide is quantised to device pixels. */
export function snapAxis(value: number, texels: number, k: number, dpr: number) {
    const pixel = value * texels, whole = Math.floor(pixel), remainder = pixel - whole;
    return { whole, snapped: whole / texels, remainder, slide: Math.round(remainder * k) / dpr };
}
/** k starts at 2 device pixels and rises until the internal area fits the budget (§4.1). */
export function pixelSize(w: number, h: number, dpr: number, phone: boolean) {
    let k = 2;
    while ((Math.ceil(w * dpr / k) + 4) * (Math.ceil(h * dpr / k) + 4) > (phone ? 200000 : 250000))
        k++;
    return { w: Math.ceil(w * dpr / k), h: Math.ceil(h * dpr / k), k };
}
export class CameraRig {
    camera = new OrthographicCamera(-150, 150, 100, -100, .1, 3000);
    target = new Vector3();
    zoom = 1;
    yaw = Math.PI / 4;
    readonly bounds: Rect;
    margin = 30;
    constructor(bounds: Rect) { this.bounds = bounds; }
    frame(target: [number, number], zoom: number, yaw: number) { this.target.set(target[0], 0, target[1]); this.zoom = zoom; this.yaw = yaw; }
    right() { return new Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
    up() { return new Vector3(Math.sin(this.yaw) * -.5, Math.sqrt(3) / 2, Math.cos(this.yaw) * -.5); }
    pan(dx: number, dy: number) {
        const m = this.margin;
        this.target.x = Math.max(this.bounds[0] - m, Math.min(this.bounds[2] + m, this.target.x + dx * Math.cos(this.yaw) + dy * Math.sin(this.yaw) * 2));
        this.target.z = Math.max(this.bounds[1] - m, Math.min(this.bounds[3] + m, this.target.z - dx * Math.sin(this.yaw) + dy * Math.cos(this.yaw) * 2));
    }
    stepZoom(delta: number) {
        if (delta > 0 && this.zoom >= ZOOMS.at(-1)! || delta < 0 && this.zoom <= USER_MIN_ZOOM) return;
        const i = nearestZoom(this.zoom), j = Math.max(0, Math.min(ZOOMS.length - 1, i + Math.sign(delta)));
        this.zoom = Math.max(USER_MIN_ZOOM, ZOOMS[j]!);
    }
    update(w: number, h: number, k: number, dpr: number) {
        const right = this.right(), up = this.up();
        const sx = snapAxis(this.target.dot(right), this.zoom, k, dpr), sy = snapAxis(this.target.dot(up), this.zoom, k, dpr);
        const target = this.target.clone().addScaledVector(right, sx.snapped - this.target.dot(right)).addScaledVector(up, sy.snapped - this.target.dot(up));
        this.camera.left = -w / 2 / this.zoom;
        this.camera.right = w / 2 / this.zoom;
        this.camera.top = h / 2 / this.zoom;
        this.camera.bottom = -h / 2 / this.zoom;
        this.camera.position.copy(target).add(new Vector3(Math.sin(this.yaw) * 866, 500, Math.cos(this.yaw) * 866));
        this.camera.lookAt(target);
        this.camera.updateProjectionMatrix();
        this.camera.updateMatrixWorld();
        return { x: -sx.slide, y: sy.slide };
    }
}
/** Projected size (texels at zoom 1) and centre offset of a world box; used to fit it in the safe rectangle. */
export function projectBox(box: [number, number, number, number], height: number, yaw: number) {
    const R = [Math.cos(yaw), -Math.sin(yaw)], U = [-Math.sin(yaw) * .5, -Math.cos(yaw) * .5];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
        const x = i & 1 ? box[2] : box[0], z = i & 2 ? box[3] : box[1], y = i & 4 ? height : 0;
        const sx = x * R[0]! + z * R[1]!, sy = x * U[0]! + y * Math.sqrt(3) / 2 + z * U[1]!;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
/** Prefer the largest fitting ladder step. At an aspect/cap where it clips or wastes
 *  over 20% of both safe axes, use the bounds-derived fit instead. The 80% threshold
 *  retains >=35% viewport occupancy even in the narrow 359/768 tablet safe width.
 *  Manual zoom keeps LOOK-SPEC's ladder; automatic framing must also fit tiny parts
 *  above zoom 8 and a whole island below zoom .5. */
export function fitZoom(box: [number, number, number, number], height: number, yaw: number, sw: number, sh: number, fw = .9, fh = .84, exact = false) {
    const p = projectBox(box, height, yaw);
    const fit = Math.min(sw * fw / p.w, sh * fh / p.h);
    if (exact) return fit;   /* B4R3 item 4: a subject that must be as large as the room allows (the cherubim of s3.3), not the ladder step under it */
    let best: number = ZOOMS[0];
    for (const z of ZOOMS) if (p.w * z <= sw * fw && p.h * z <= sh * fh) best = z;
    return best > fit || Math.max(p.w * best / sw, p.h * best / sh) < .8 ? fit : best;
}
/** World ground target that places the box's centre `ex, ey` texels (right, up) from the screen centre. */
export function targetFor(box: [number, number, number, number], height: number, yaw: number, zoom: number, ex: number, ey: number): [number, number] {
    const cxw = (box[0] + box[2]) / 2, czw = (box[1] + box[3]) / 2, c = Math.cos(yaw), s = Math.sin(yaw);
    const a = cxw * c - czw * s - ex / zoom, b = -.5 * s * cxw - .5 * c * czw + height / 2 * Math.sqrt(3) / 2 - ey / zoom;
    return [c * a - 2 * s * b, -2 * c * b - s * a];
}
/** Both looks have the same cubit view volume; Smooth only changes the raster target. */
export function lookFrame(width: number, height: number, dpr: number, smooth: boolean) {
    const pixel = pixelSize(width, height, dpr, Math.min(width, height) < 768);
    const outputDpr = smooth ? Math.min(dpr, 2) : dpr;
    return { viewW: pixel.w + 4, viewH: pixel.h + 4, w: smooth ? Math.ceil(width * outputDpr) : pixel.w,
        h: smooth ? Math.ceil(height * outputDpr) : pixel.h, k: smooth ? 1 : pixel.k,
        snapK: pixel.k * outputDpr / dpr, dpr: outputDpr };
}
/** B4R2 (REVIEW-B4R1 P2-2): the title is an establishing shot. The backdrop's horizon is fixed on the screen (24 % from the top on a portrait
 *  phone, 13 % on a wide one), so "the horizon is in the frame" means the island's far coast lies at or under that row. This picks the largest
 *  ladder zoom at which the subject still fits the safe rectangle and the island covers at most `maxCover` of the horizon row; the subject sits
 *  low in the safe rectangle, never under the title card. Returns the zoom, the subject centre's row (texels from the top), the share of the
 *  safe width the subject fills and the share of the horizon row the island covers; undefined when no ladder step shows the horizon.
 *  `isl` is the coast rectangle; its dissolve and noise reach about 14 cubits further out. */
export function titleFrame(box: [number, number, number, number], height: number, yaw: number, isl: [number, number, number, number],
    view: { W: number; H: number }, safe: { top: number; bottom: number; sw: number; sh: number; ex: number }, maxCover = .5) {
    const p = projectBox(box, height, yaw), R = [Math.cos(yaw), -Math.sin(yaw)], U = [-Math.sin(yaw) * .5, -Math.cos(yaw) * .5], m = 14;
    const corners = ([[isl[0] - m, isl[1] - m], [isl[2] + m, isl[1] - m], [isl[2] + m, isl[3] + m], [isl[0] - m, isl[3] + m]] as [number, number][])
        .map(([x, z]) => [x * R[0]! + z * R[1]! - p.cx, x * U[0]! + z * U[1]! - p.cy] as [number, number]);   // right, up from the subject's centre, at zoom 1
    const hz = (view.W < view.H ? .24 : .13) * view.H, mid = (safe.top + safe.bottom) / 2, cx = view.W / 2 + safe.ex;
    let best: { zoom: number; cy: number; fill: number; cover: number } | undefined;
    for (const z of ZOOMS) {
        if (p.w * z > safe.sw * .9 || p.h * z > safe.sh * .84) break;
        const top = Math.max(...corners.map(c => c[1])) * z, lowest = safe.bottom - p.h * z / 2 - 6, cy = Math.max(Math.min(mid, lowest), Math.min(lowest, hz + top));
        const pts = corners.map(c => [cx + c[0] * z, cy - c[1] * z] as [number, number]); let x0 = Infinity, x1 = -Infinity;
        for (let i = 0; i < 4; i++) { const a = pts[i]!, b = pts[(i + 1) % 4]!; if ((a[1] - hz) * (b[1] - hz) <= 0 && a[1] !== b[1]) { const x = a[0] + (b[0] - a[0]) * (hz - a[1]) / (b[1] - a[1]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }
        const cover = x1 > x0 ? Math.max(0, Math.min(view.W, x1) - Math.max(0, x0)) / view.W : 0;
        if (cover <= maxCover) best = { zoom: z, cy, fill: p.w * z / safe.sw, cover };
    }
    return best;
}

/** B4R4 item 7 (R3-P1-6): where the bow stands on the screen. It stood at the top of the screen, under the top bar, wherever the cards were: on a
 *  phone the verse card covered it, on a landscape phone the finish card cut it. The bow is now placed inside the safe rectangle (the screen less
 *  the top bar, the verse card, the quest panel, the action bar or the finish card), over the ark that is framed in the same rectangle: the two
 *  are one subject. Texels; rows count down from the top.
 *  - its crown stands `gap` (24 px) under the top of the safe rectangle;
 *  - both feet stand on one row inside the rectangle (the bow is a half circle: nothing of it is drawn under that row);
 *  - its span is 84 % of the rectangle's width where the height allows it, never under 60 % while the feet can stay inside.
 *  `squash`: the bow is drawn a little flat (rows count 1.05 to a column). Returns the centre, the inner radius the shader wants (the bands grow
 *  outward from it), and the outer box. */
export const BOW_SQUASH = 1.05, BOW_SPAN = .84, BOW_SPAN_MIN = .6;
/** `over`: the ark's box on the screen (centre and half-width, texels). With it the bow stands over the ark itself: centred on it (kept inside the
 *  rectangle), a tenth wider than it where the rectangle allows (at least 60 % of the rectangle, at most all of it), its feet on the ark's middle
 *  row, or lower when the crown would otherwise come nearer than `gap` to the top. Without it the bow hangs from the top of the rectangle. */
export const BOW_OVER = 1.1;
export function bowPlace(safe: { left: number; top: number; width: number; height: number }, bands: number, gap: number, over?: { cx: number; cy: number; half: number }) {
    const room = Math.max(0, safe.height - gap - 1) * BOW_SQUASH;                       // the tallest half circle whose feet stay inside
    const want = over ? Math.min(safe.width / 2, Math.max(over.half * BOW_OVER, safe.width * BOW_SPAN_MIN / 2)) : safe.width * BOW_SPAN / 2;
    const outer = Math.max(bands + 4, Math.min(want, Math.max(room, 0)));
    const cx = over ? Math.min(safe.left + safe.width - outer, Math.max(safe.left + outer, over.cx)) : safe.left + safe.width / 2;
    const top = safe.top + gap, cy = over ? Math.min(safe.top + safe.height, Math.max(over.cy, top + outer / BOW_SQUASH)) : top + outer / BOW_SQUASH, crown = cy - outer / BOW_SQUASH;
    return { cx, cy, r: outer - bands, outer, crown, left: cx - outer, right: cx + outer, foot: cy, span: 2 * outer / safe.width, fits: cy <= safe.top + safe.height + 1e-6 && crown >= top - 1e-6 && 2 * outer >= safe.width * BOW_SPAN_MIN - 1e-6 };
}
