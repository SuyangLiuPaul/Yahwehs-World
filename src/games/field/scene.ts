import { UNSHADED } from './shade.ts';
import * as T from 'three';
import type { Box } from '../core/contracts.ts';
import { PixelPipeline } from '../engine/pixel.ts';
import { CameraRig } from '../engine/camera.ts';
import { hexRGB, type Look } from '../engine/look.ts';
import { CLASS, boxData, geometryOf, sharedMaterial } from '../engine/mesh.ts';
import { ambient } from '../engine/ambient.ts';
import { Fx } from '../engine/fx.ts';
import { beastBoxes, folkBoxes, type Beast, type Folk } from './people.ts';

/** The scene of the hands-on games (Joseph's storehouses, Ruth's field). It is the pixel engine of the other games with another tenant: where
 *  they build a thing from the measures of a verse, these have small things a finger takes hold of, and people who walk. The view never turns:
 *  every stage is composed for the one quarter the engine draws best, so a goal can never be left behind a wall. */
export type P3 = [number, number, number];
/** What a picture must hold, in cubits as the eye sees them: `u` left and right, `y` down and up (a place `v` cubits nearer stands v / 2 lower). */
export interface Subject { u: [number, number]; y: [number, number]; /** never more than this many CSS px to the cubit */ max?: number }

export interface Ground { tones: string[]; dry: string[]; path: string[]; specks: [string, number][]; water?: string[]; bank?: string }
export interface Safe { left: number; top: number; right: number; bottom: number }
export interface FieldHooks { reduced(): boolean; dark(): boolean; onFrame(): void }
interface Thing { mesh: T.Mesh; at: P3; key: string; lift: number }
interface Actor extends Thing { who: Folk | Beast; q: number; step: number; seed: number; walk?: { path: [number, number][]; i: number; speed: number; done: () => void } }
/** A flame, where it burns; or, `of` a thing or a person, how far from it: a torch that is carried. */
/** `bare`: it only gives light; what burns is drawn by the thing itself (a lamp, not a wood fire). */
export interface Flame { x: number; y: number; z: number; of?: string; bare?: boolean }
interface Tween { t0: number; ms: number; f: (t: number) => void; done: () => void }
const smooth = (t: number) => t * t * (3 - 2 * t);
const VIEW: P3 = [.612, .5, .612];   // towards the camera, a cubit at a time: moving along it changes what is in front, never the place on the glass

export class FieldScene {
    readonly pipeline: PixelPipeline; readonly rig: CameraRig; readonly scene = new T.Scene();
    metrics = { calls: 0, triangles: 0, internalPixels: 0, cpuMs: 0, frames: 0 };
    cssW = 390; cssH = 844;
    private fx: Fx; private clock: { sync(): void; dispose(): void };
    private statics = new T.Mesh(); private far = new T.Mesh();
    private things = new Map<string, Thing>(); private actors = new Map<string, Actor>();
    private shapes = new Map<string, T.BufferGeometry>(); private tweens: Tween[] = [];
    private pending = false; private last = 0; private tick = 0; private safe: Safe = { left: 0, top: 0, right: 0, bottom: 0 };
    private subject: Subject | undefined; private home = { x: 0, z: 0, zoom: 1 }; private look: Look; private ground: Ground | undefined;
    moved = false; still = false;
    /** Night over the picture whatever the theme: only what stands near a flame (setFlames) is lit. It lasts until the stage is left. */
    dim = false;
    private flames: Flame[] = [];
    constructor(readonly canvas: HTMLCanvasElement, look: Look, readonly coast: [number, number, number, number], readonly hooks: FieldHooks) {
        this.look = look; this.pipeline = new PixelPipeline(canvas); this.rig = new CameraRig(coast); this.rig.margin = 0;
        const [x0, z0, x1, z1] = coast, w = x1 - x0 + 48, d = z1 - z0 + 48;
        const ground = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), sharedMaterial(CLASS.ground));
        ground.frustumCulled = false;
        for (const m of [this.statics, this.far]) { m.frustumCulled = false; m.material = sharedMaterial(CLASS.architecture); m.geometry = new T.BufferGeometry(); m.visible = false; }
        this.scene.add(ground, this.far, this.statics);
        const u = this.pipeline.shader.uniforms; u.coast!.value.set(...coast); u.site!.value.set(0, 0, -40, -40); u.streamOn!.value = 0; u.pathN!.value = 0; u.noPool!.value.set(0, 0, 0, 0);
        this.fx = new Fx(this.pipeline.overlayCanvas);
        this.clock = ambient(tick => { this.tick = tick; this.fx.tick(); this.ride(); if (tick % 4 === 0) this.idle(); u.time!.value = tick / 8; if (tick % 4 === 0 || this.flames.length) this.requestRender(); }, () => hooks.reduced() || this.still);
        this.relook();
    }
    // ── the land ─────────────────────────────────────────────────────────
    relook() {
        this.pipeline.setLook(this.look, this.hooks.dark() || this.dim);
        const g = this.ground, u = this.pipeline.shader.uniforms, v = (h: string) => new T.Vector3(...hexRGB(h));
        if (g) { u.tones!.value = g.tones.map(v); u.dryTones!.value = g.dry.map(v); u.pathTones!.value = g.path.map(v); u.speck!.value = g.specks.map(([c, p]) => new T.Vector4(...hexRGB(c), p)); if (g.water) u.waterTones!.value = g.water.map(v); if (g.bank) u.bank!.value = v(g.bank); }
        this.requestRender();
    }
    setGround(g: Ground, look = this.look) { this.ground = g; this.look = look; this.relook(); }
    /** How long the shadows are, 1 as in every other game: the sun low in the morning or the evening, or high. It lasts until the stage is left. */
    setShade(length: number) { this.pipeline.shade = length; this.requestRender(); }
    setDim(on: boolean) { this.dim = on; this.relook(); }
    setWays(paths: number[][][], stream?: number[][], brook = false) {
        const u = this.pipeline.shader.uniforms, segs: number[][] = [];
        for (const p of paths) for (let i = 0; i < p.length - 1; i++) segs.push([...p[i]!, ...p[i + 1]!]);
        segs.slice(0, 12).forEach((s, i) => u.pathSeg!.value[i].set(s[0], s[1], s[2], s[3])); u.pathN!.value = Math.min(12, segs.length);
        u.streamOn!.value = stream ? 1 : 0; u.brook!.value = brook ? 1 : 0; u.streamN!.value = stream?.length ?? 0;
        stream?.forEach((p, i) => u.stream!.value[i].set(p[0]!, p[1]!));
    }
    private put(m: T.Mesh, boxes: Box[]) { m.geometry.dispose(); m.geometry = geometryOf(boxData(boxes)); m.visible = boxes.length > 0; }
    /** What does not move. `shade: false` leaves the shadow map alone (a store filling up a little). */
    setStatics(boxes: Box[], shade = true) { this.put(this.statics, boxes); if (shade) this.bake(boxes); this.requestRender(); }
    setCountry(boxes: Box[]) { this.put(this.far, boxes); this.requestRender(); }
    private burning(): Flame[] { return this.flames.flatMap(f => { if (!f.of) return [f]; const p = this.at(f.of); return p ? [{ x: p[0] + f.x, y: p[1] + f.y, z: p[2] + f.z, bare: f.bare }] : []; }); }
    setFlames(at: Flame[]) { this.flames = at; this.light(); this.requestRender(); }
    private light() { const at = this.burning(), u = this.pipeline.shader.uniforms.flames!.value as T.Vector3[]; u.forEach((f, i) => { const p = at[i]; f.set(p?.x ?? 0, p?.z ?? 0, p ? 1 : 0); }); }
    private bake(boxes: Box[]) {
        const X = 70, n = X * 4, data = new Float32Array(n * n); let max = 0;
        for (const box of boxes) {
            const [x, y, z, w, h, d] = box; if (UNSHADED.has(box) || h + y < .3 || (w < .5 && d < .5)) continue;
            max = Math.max(max, y + h);
            for (let i = Math.max(0, Math.floor((x + X) * 2)); i < Math.min(n, Math.ceil((x + w + X) * 2)); i++) for (let k = Math.max(0, Math.floor((z + X) * 2)); k < Math.min(n, Math.ceil((z + d + X) * 2)); k++) data[k * n + i] = Math.max(data[k * n + i]!, y + h);
        }
        this.pipeline.setHeights(data, n, n, -X, -X, max + .1);
    }
    // ── things and people ────────────────────────────────────────────────
    private shape(key: string, make: () => Box[]) { let g = this.shapes.get(key); if (!g) { g = geometryOf(boxData(make())); this.shapes.set(key, g); } return g; }
    /** A thing keeps its place on the texel grid: between two texels its edges would shiver as it moves. */
    private settle(t: Thing) {
        const [x, y, z] = t.at, s = Math.SQRT1_2, zoom = this.rig.zoom, u = Math.round((x - z) * s * zoom) / zoom, w = Math.round(((x + z) * s * -.5 + y * Math.sqrt(3) / 2) * zoom) / zoom;
        const sum = -(w - y * Math.sqrt(3) / 2) * 2, a = (sum + u) * s, b = (sum - u) * s;
        t.mesh.position.set(a + VIEW[0] * t.lift, y + VIEW[1] * t.lift, b + VIEW[2] * t.lift);
    }
    thing(id: string, shape: string, make: () => Box[], at: P3, lift = 0) {
        let t = this.things.get(id);
        if (!t) { t = { mesh: new T.Mesh(undefined, sharedMaterial(CLASS.figure)), at, key: '', lift }; t.mesh.frustumCulled = false; this.things.set(id, t); this.scene.add(t.mesh); }
        if (t.key !== shape) { t.mesh.geometry = this.shape(shape, make); t.key = shape; }
        t.at = at; t.lift = lift; t.mesh.visible = true; this.settle(t); this.requestRender();
    }
    at(id: string): P3 | undefined { return (this.things.get(id) ?? this.actors.get(id))?.at; }
    has(id: string) { return this.things.has(id) || this.actors.has(id); }
    move(id: string, at: P3, lift?: number) { const t = this.things.get(id) ?? this.actors.get(id); if (!t) return; t.at = at; if (lift !== undefined) t.lift = lift; this.settle(t); this.requestRender(); }
    drop(id: string) { for (const map of [this.things, this.actors] as Map<string, Thing>[]) { const t = map.get(id); if (t) { this.scene.remove(t.mesh); map.delete(id); } } const a = id; void a; this.requestRender(); }
    /** Open water to the horizon in place of the land (`rain` with it), or none. It lasts until the stage is left. */
    setSea(sea?: { tones: string[]; rain?: boolean; dull?: boolean }) {
        const u = this.pipeline.shader.uniforms; u.floodOn!.value = sea ? sea.dull ? 1 : .18 : 0; u.rain!.value = sea?.rain ? 1 : 0;
        u.waterTones!.value = (sea?.tones ?? ['#3a86ad', '#56a3c4', '#84c4d9']).map(h => new T.Vector3(...hexRGB(h))); this.requestRender();
    }
    /** Rain over the land as it is. It lasts until the stage is left. */
    setRain(on: boolean) { this.pipeline.shader.uniforms.rain!.value = on ? 1 : 0; this.requestRender(); }
    /** How far the whole picture rides up and down on the swell, in cubits: the water stays where it is. */
    sway = 0;
    private ride() { if (!this.sway || this.moved || this.tweens.length || !this.subject) return; const o = Math.sin(this.tick / 8 * 1.7) * this.sway + Math.sin(this.tick / 8 * .9 + 1) * this.sway * .5; this.rig.frame([this.home.x + o, this.home.z + o], this.home.zoom, Math.PI / 4); }
    clear() { this.setSea(); this.sway = 0; this.pipeline.shade = 1; if (this.dim) this.setDim(false); for (const id of [...this.things.keys(), ...this.actors.keys()]) this.drop(id); this.tweens = []; this.setFlames([]); }
    person(id: string, who: Folk, at: [number, number], q = 0, y = 0) { this.actor(id, who, at, q, y); }
    beast(id: string, who: Beast, at: [number, number], q = 0) { this.actor(id, who, at, q, 0); }
    private actor(id: string, who: Folk | Beast, at: [number, number], q: number, y: number) {
        let a = this.actors.get(id);
        if (!a) { a = { mesh: new T.Mesh(undefined, sharedMaterial(CLASS.figure)), at: [at[0], y, at[1]], key: '', lift: 0, who, q, step: 0, seed: this.actors.size * 7 + 3 }; a.mesh.frustumCulled = false; this.actors.set(id, a); this.scene.add(a.mesh); }
        a.who = who; a.q = q; a.at = [at[0], y, at[1]]; a.walk = undefined; a.step = 0; this.dress(a); this.settle(a); this.requestRender();
    }
    /** Another posture or another load, where the person stands. */
    act(id: string, change: Partial<Folk> | Partial<Beast>, q?: number) { const a = this.actors.get(id); if (!a) return; a.who = { ...a.who, ...change } as Folk | Beast; if (q !== undefined) a.q = q; this.dress(a); this.requestRender(); }
    private dress(a: Actor) {
        const w = a.who, key = `${JSON.stringify(w)}|${a.q}|${a.step}`;
        if (key === a.key) return;
        a.key = key; a.mesh.geometry = this.shape(key, () => 'kind' in w ? beastBoxes(w, a.q, a.step) : folkBoxes(w, a.q, a.step));
    }
    private idle() { for (const a of this.actors.values()) if (!a.walk && 'kind' in a.who) { const s = (this.tick / 4 + a.seed) % 7 < 2 ? 3 : 0; if (s !== a.step) { a.step = s; this.dress(a); } } }
    /** Walk along the points; resolves on arrival. With motion reduced the walker is simply there. */
    walk(id: string, path: [number, number][], speed = 7): Promise<void> {
        const a = this.actors.get(id); if (!a || !path.length) return Promise.resolve();
        const end = path.at(-1)!;
        if (this.hooks.reduced() || this.still) { a.at = [end[0], a.at[1], end[1]]; this.settle(a); this.requestRender(); return Promise.resolve(); }
        return new Promise(done => { a.walk?.done(); a.walk = { path, i: 0, speed, done }; this.requestRender(); });
    }
    facing(dx: number, dz: number) { return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 3 : 1) : dz > 0 ? 0 : 2; }
    private stride(dt: number) {
        let on = false;
        for (const a of this.actors.values()) {
            const w = a.walk; if (!w) continue; on = true;
            let left = w.speed * dt;
            while (left > 0 && w.i < w.path.length) {
                const [tx, tz] = w.path[w.i]!, dx = tx - a.at[0], dz = tz - a.at[2], d = Math.hypot(dx, dz);
                if (d <= left) { a.at = [tx, a.at[1], tz]; left -= d; w.i++; } else { a.at = [a.at[0] + dx / d * left, a.at[1], a.at[2] + dz / d * left]; const f = this.facing(dx, dz); a.q = 'kind' in a.who ? [3, 0, 1, 2][f]! : f; left = 0; }
            }
            a.step = Math.floor(performance.now() / 170) % 2 ? 1 : 2;
            if (w.i >= w.path.length) { a.walk = undefined; a.step = 0; this.dress(a); this.settle(a); w.done(); } else { this.dress(a); this.settle(a); }
        }
        return on;
    }
    tween(ms: number, f: (t: number) => void): Promise<void> {
        if (this.hooks.reduced() || this.still) { f(1); this.requestRender(); return Promise.resolve(); }
        return new Promise(done => { this.tweens.push({ t0: performance.now(), ms, f, done }); this.requestRender(); });
    }
    /** A thing flies in a small arc from where it is. */
    fly(id: string, to: P3, ms = 420, up = 2.4) { const from = this.at(id); if (!from) return Promise.resolve(); return this.tween(ms, t => { const s = smooth(t); this.move(id, [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s + Math.sin(t * Math.PI) * up, from[2] + (to[2] - from[2]) * s], 8 * (1 - t)); }); }
    puff(at: P3) { if (this.hooks.reduced() || this.still) return; this.fx.dust(at, this.rig.zoom * 1.6); this.requestRender(); }
    // ── the camera ───────────────────────────────────────────────────────
    resize(w: number, h: number) { this.cssW = w; this.cssH = h; this.pipeline.resize(w, h); this.relook(); this.reframe(true); }
    setSafe(s: Safe) { if (JSON.stringify(s) === JSON.stringify(this.safe)) return; this.safe = s; if (!this.moved) this.reframe(true); }
    frame(s: Subject, instant = false) { this.subject = s; this.moved = false; return this.reframe(instant); }
    private place() {
        const s = this.subject!, f = this.pipeline.dpr / this.pipeline.k, a = this.safe, sw = Math.max(40, (this.cssW - a.left - a.right) * f), sh = Math.max(40, (this.cssH - a.top - a.bottom) * f);
        const ex = ((a.left + this.cssW - a.right) / 2 - this.cssW / 2) * f, ey = ((a.top + this.cssH - a.bottom) / 2 - this.cssH / 2) * f;
        const zoom = Math.min((s.max ?? 30) * f, sw / (s.u[1] - s.u[0]), sh / (s.y[1] - s.y[0])), u = (s.u[0] + s.u[1]) / 2 - ex / zoom, v = -(s.y[0] + s.y[1]) - 2 * ey / zoom, k = Math.SQRT1_2, x = (u + v) * k, z = (v - u) * k;
        return { x, z, zoom };
    }
    private reframe(instant: boolean): Promise<void> {
        if (!this.subject) return Promise.resolve();
        const to = this.home = this.place(), from = { x: this.rig.target.x, z: this.rig.target.z, zoom: this.rig.zoom };
        const put = (x: number, z: number, zoom: number) => { this.rig.frame([x, z], zoom, Math.PI / 4); this.resettle(); };
        if (instant || this.hooks.reduced() || this.still) { put(to.x, to.z, to.zoom); this.requestRender(); return Promise.resolve(); }
        return this.tween(900, t => { const s = smooth(t); put(from.x + (to.x - from.x) * s, from.z + (to.z - from.z) * s, from.zoom + (to.zoom - from.zoom) * s); });
    }
    private resettle() { for (const map of [this.things, this.actors] as Map<string, Thing>[]) for (const t of map.values()) this.settle(t); }
    /** The player's own look round: never so far that the land runs out. */
    pan(dx: number, dy: number) {
        const m = 22; this.moved = true;
        this.rig.pan(-dx / this.perCubit(), -dy / this.perCubit());   // the land goes with the finger
        this.rig.target.x = Math.max(this.home.x - m, Math.min(this.home.x + m, this.rig.target.x)); this.rig.target.z = Math.max(this.home.z - m, Math.min(this.home.z + m, this.rig.target.z)); this.requestRender();
    }
    pinch(ratio: number) { this.moved = true; this.rig.zoom = Math.max(this.home.zoom * .8, Math.min(this.home.zoom * 2.4, this.rig.zoom * ratio)); this.resettle(); this.requestRender(); }
    center() { this.moved = false; void this.reframe(false); }
    perCubit() { return this.rig.zoom * this.pipeline.k / this.pipeline.dpr; }
    /** A world point on the glass, in CSS px. */
    project(p: P3) {
        const v = new T.Vector3(...p).project(this.rig.camera), q = this.pipeline, f = q.k / q.dpr;
        return { x: q.slide.x + (v.x + 1) / 2 * (q.w + 4) * f, y: q.slide.y + (1 - v.y) / 2 * (q.h + 4) * f };
    }
    ground2(px: number, py: number): [number, number] {
        const o = this.project([0, 0, 0]), k = this.perCubit(), u = (px - o.x) / k, v = (py - o.y) / k, s = Math.SQRT1_2;   // right = (s, -s), down = (s, s) / 2
        return [(u + 2 * v) * s, (2 * v - u) * s];
    }
    // ── drawing ──────────────────────────────────────────────────────────
    requestRender() { if (this.pending) return; this.pending = true; requestAnimationFrame(now => { this.pending = false; this.render(now); }); }
    private render(now: number) {
        const c0 = performance.now(), dt = Math.min(.05, Math.max(0, (now - this.last) / 1000)); this.last = now;
        const walking = this.stride(dt);
        for (const t of [...this.tweens]) { const p = Math.min(1, Math.max(0, (performance.now() - t.t0) / t.ms)); t.f(p); if (p >= 1) { this.tweens = this.tweens.filter(x => x !== t); t.done(); } }
        this.pipeline.prepare(this.rig); if (this.flames.some(f => f.of)) this.light();
        const i = this.pipeline.internal, v = new T.Vector3();
        const changed = this.fx.draw(i.viewW, i.viewH, (x, y, z) => { v.set(x, y, z).project(this.rig.camera); return { x: (v.x + 1) / 2 * i.viewW, y: (1 - v.y) / 2 * i.viewH }; }, this.rig.zoom, this.hooks.dark(), this.burning().filter(f => !f.bare));
        const u = this.pipeline.shader.uniforms; u.hasOverlay!.value = this.fx.active ? 1 : 0;
        this.pipeline.render(this.scene, this.rig, changed);
        this.metrics = { calls: this.pipeline.renderer.info.render.calls, triangles: this.pipeline.renderer.info.render.triangles, internalPixels: i.viewW * i.viewH, cpuMs: performance.now() - c0, frames: this.metrics.frames + 1 };
        this.hooks.onFrame();
        if (walking || this.tweens.length || this.fx.active && !this.flames.length) this.requestRender();
    }
    get busy() { return this.tweens.length > 0 || [...this.actors.values()].some(a => a.walk); }
    syncMotion() { this.clock.sync(); if (this.hooks.reduced()) for (const a of this.actors.values()) if (a.walk) { const e = a.walk.path.at(-1)!; a.at = [e[0], a.at[1], e[1]]; const d = a.walk.done; a.walk = undefined; a.step = 0; this.dress(a); this.settle(a); d(); } this.requestRender(); }
}
