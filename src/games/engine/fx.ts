// Effects from pixelfx (MIT, vendored in ../vendor/pixelfx), drawn into the internal-resolution overlay before the upscale.
// Only colour is used: the additive light layer is dropped (no glow, ruling 2026-11-25).
// @ts-ignore vendored plain JS
import { createFrame, clearFrame, createFx } from '../vendor/pixelfx/core/index.js';
// @ts-ignore vendored plain JS
import * as campfire from '../vendor/pixelfx/fx/fire/campfire.js';
// @ts-ignore vendored plain JS
import * as rain from '../vendor/pixelfx/fx/weather/rain.js';
// @ts-ignore vendored plain JS
import * as poof from '../vendor/pixelfx/fx/spawn/poof.js';
type Project = (x: number, y: number, z: number) => { x: number; y: number };
interface Live { fx: any; frame: any; tmp: HTMLCanvasElement; img: ImageData; pos: [number, number, number]; scale: number; beat: number }
const DUST = ['#8a6a45', '#a9885a', '#cbb187', '#dccaa0', '#ece0bf', '#f6efd9'];
const RAIN = ['#16304a', '#26507a', '#3a6f9c', '#56a3c4', '#84c4d9', '#a8d6e6', '#d4ecf2', '#f2f8ff'];
const FIRE = ['#4a1712', '#8a1f17', '#c9281f', '#f2561d', '#ff8a2a', '#ffc23d', '#ffe26b', '#fff3a6', '#ffffff'];
export class Fx {
    active = false;
    /** True while the pixelfx campfire stands in for the box flames (close zooms). */
    fireOn = false;
    private flags = new Set<string>(); private ctx: CanvasRenderingContext2D; private fires = new Map<number, Live>(); private dusts: Live[] = []; private rainLive: Live | undefined;
    private last = performance.now(); private ticks = 0;
    constructor(readonly canvas: HTMLCanvasElement) { this.ctx = canvas.getContext('2d')!; }
    set(name: string, on: boolean) { if (on) this.flags.add(name); else { this.flags.delete(name); if (name === 'rain') this.rainLive = undefined; } }
    /** Ambient tick (8 Hz): fires advance one beat. */
    tick() { this.ticks++; }
    private make(mod: unknown, opts: Record<string, unknown>): Live {
        const meta = (mod as { meta: { size: [number, number]; origin: [number, number] } }).meta, [w, h] = meta.size, [ox, oy] = meta.origin, frame = createFrame(w, h);
        const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
        return { fx: createFx(mod, { x: ox, y: oy, ...opts }), frame, tmp, img: new ImageData(w, h), pos: [0, 0, 0], scale: 1, beat: -1 };
    }
    /** A small dust puff at a world point (build edge, settle). */
    dust(p: [number, number, number], zoom: number) {
        if (this.dusts.length > 3) return;
        const l = this.make(poof, { palette: DUST, seed: 1 + this.dusts.length }); l.pos = p; l.scale = Math.max(.12, Math.min(.5, zoom * .05)); this.dusts.push(l);
        this.active = true;
    }
    private paint(l: Live) {
        const f = l.frame, d = l.img.data, n = f.w * f.h;
        for (let i = 0; i < n; i++) { const c = f.color[i], a = c >>> 24; if (a > 127) { d[i * 4] = c & 255; d[i * 4 + 1] = (c >>> 8) & 255; d[i * 4 + 2] = (c >>> 16) & 255; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0; }
        l.tmp.getContext('2d')!.putImageData(l.img, 0, 0);
    }
    private blit(l: Live, project: Project) {
        this.paint(l);
        const s = project(...l.pos), [ox, oy] = l.fx.meta.origin as [number, number], sc = l.scale;
        this.ctx.drawImage(l.tmp, Math.round(s.x - ox * sc), Math.round(s.y - oy * sc), Math.round(l.frame.w * sc), Math.round(l.frame.h * sc));
    }
    /** Returns true when the overlay changed. `flames` are fires dressed with the pixelfx campfire at close zooms. */
    draw(w: number, h: number, project: Project, zoom: number, _dark: boolean, flames: { x: number; y: number; z: number }[] = []) {
        const now = performance.now(), dt = Math.min(.1, (now - this.last) / 1000); this.last = now;
        const needFire = zoom >= 3 && flames.length > 0, wantRain = this.flags.has('rain'), any = needFire || wantRain || this.dusts.length > 0;
        this.fireOn = needFire;
        if (!any) { const was = this.active; this.active = false; if (was) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); return was; }
        this.active = true;
        if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
        this.ctx.clearRect(0, 0, w, h); this.ctx.imageSmoothingEnabled = false;
        if (wantRain) {
            this.rainLive ??= this.make(rain, { palette: RAIN, density: .8 });
            const l = this.rainLive; l.fx.update(dt); clearFrame(l.frame); l.fx.draw(l.frame, 'back'); l.fx.draw(l.frame, 'front'); this.paint(l);
            // the effect's own wet floor (the lowest rows) is cropped: the scene has its own ground
            const band = 112;
            for (let y = 0; y < h; y += band) for (let x = 0; x < w; x += l.frame.w) this.ctx.drawImage(l.tmp, 0, 0, l.frame.w, band, x, y, l.frame.w, band);
        }
        if (needFire) {
            flames.forEach((p, i) => {
                let l = this.fires.get(i);
                if (!l) { l = this.make(campfire, { palette: FIRE, seed: 3 + i, height: 22 }); this.fires.set(i, l); }
                l.pos = [p.x, p.y, p.z]; l.scale = Math.max(.2, Math.min(1, 2.4 * zoom * .866 / 30));
                if (l.beat !== this.ticks) { l.fx.update(.125); l.beat = this.ticks; }
                clearFrame(l.frame); l.fx.draw(l.frame, 'back'); l.fx.draw(l.frame, 'front'); this.blit(l, project);
            });
        }
        this.dusts = this.dusts.filter(l => !l.fx.done());
        for (const l of this.dusts) { l.fx.update(dt); clearFrame(l.frame); l.fx.draw(l.frame, 'back'); l.fx.draw(l.frame, 'front'); this.blit(l, project); }
        return true;
    }
}
