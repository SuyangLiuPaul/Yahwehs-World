import * as T from 'three';
import type { Box, Choice, GameDef, Moment, ReplayEntry } from './core/contracts.ts';
import { quests } from './core/state.ts';
import { PixelPipeline } from './engine/pixel.ts';
import { CameraRig, ZOOMS, fitZoom, nearestZoom, targetFor, titleFrame, bowPlace } from './engine/camera.ts';
import { LOOKS } from './engine/look.ts';
import { CLASS, boxData, geometryOf, rampFor, sharedMaterial, type MeshData } from './engine/mesh.ts';
import { animalBoxes, personBoxes, turn } from './engine/figures.ts';
import { ambient } from './engine/ambient.ts';
import { bindInput } from './engine/input.ts';
import { arkWorld, ISL, PATHS, STREAM, WAITING, type ArkWorld, type Fig } from './games/ark/world.ts';
import { KIDRON } from './games/temple/site.ts';
import { templeWorld, TEMPLE_SUBJECTS, QUEST_YAW as TEMPLE_QUEST_YAW, EXACT_FIT as TEMPLE_EXACT_FIT, OX_SIDES as TEMPLE_OX_SIDES, OX_HANDLE as TEMPLE_OX_HANDLE, nearOf, lampPlace, altarGrate, HOUSE as TEMPLE_HOUSE, COURT as TEMPLE_COURT, PATHS as TEMPLE_PATHS, STILL_QUESTS, type TempleWorld } from './games/temple/world.ts';
import { placedFurnishing } from './games/temple/parts.ts';
import { TEMPLE_MOMENT_MS, templeMomentSubject, templeSoundAllowed } from './games/temple/presentation.ts';
import { Fx } from './engine/fx.ts';
import { stillVessel } from './engine/water.ts';
import { tabernacleWorld, arkDraft, ARK_DRAFT, TABERNACLE_SUBJECTS, EXACT_FIT as TABERNACLE_EXACT_FIT, TENT, COURT, PATHS as TAB_PATHS, type SceneWorld, type TabernacleWorld } from './games/tabernacle/world.ts';
import { furnishingBoxes } from './games/tabernacle/parts.ts';
import { ReplayPlayback } from './engine/playback.ts';
import { SceneDissolve } from './engine/dissolve.ts';
export interface SceneHooks {
    reduced(): boolean; dark(): boolean;
    sound(id: string, rate?: number): void;
    onFrame?(): void;
    onKey?(key: string): void;
}
export interface Safe { left: number; top: number; right: number; bottom: number }
type Subject = [number, number, number, number, number, number?];
const HULL: Subject = [-150, -25, 150, 25, 30], ISLAND: Subject = [-200, -80, 200, 100, 30];
/** The top bar's lower edge, in CSS px from the top of the screen (8 px margin and the 44 px bar). */
export const BOW_CLEAR = 52;
/** The bow's crown stands this far (CSS px) under whatever is above the safe rectangle: the top bar, or the verse card on a phone. */
export const BOW_GAP = 24;
/** B4R3 item 12 (R2-P2-9): stage 4 frames the door (x 30), the way up to it and the waiting ground beside it, and nothing wider: on a 1440 screen
 *  that is 6.6 px to the cubit at the exact fit, so an elephant (10.8 cubits from trunk to tail) is 50 px long. */
export const APRON: Subject = [22, 18, 115, 58, 12];
/** B4R4 item 10 (R3-P2-4): on a screen 1100 px wide or more the stage-4 frame is closer: 70 % of the apron's width fills the room the whole apron
 *  filled, about its centre. The door (x 30) and the waiting ground (WAITING) stay inside; the hull's wall and roof leave the frame but for its
 *  top edge; an elephant is 60 px long or more at 1440. (At the whole apron it was 38 px on the real screen and the roof took half the frame.) */
export const APRON_WIDE_FROM = 1100, APRON_SHARE = .7;
/** Never under this many texels to the cubit on such a screen, whatever room the cards leave: `perPx` is texels to the CSS px, and an elephant
 *  (10.8 cubits, 7.6 on the screen when it stands side on) is then 48 px long or more. */
export const APRON_MIN_PX = 6.4;
export function apronZoom(sw: number, sh: number, cssW: number, perPx: number, yaw = Math.PI / 4) {
    const z = fitZoom([APRON[0], APRON[1], APRON[2], APRON[3]], APRON[4], yaw, sw, sh, .9, .84, true);
    return cssW >= APRON_WIDE_FROM ? Math.max(z / APRON_SHARE, APRON_MIN_PX * perPx) : z;
}
/** Quests framed at the exact fit of their subject, not at the ladder step below it. */
export const ARK_EXACT_FIT: ReadonlySet<string> = new Set(['a4.2', 'a4.3']);
/** LOOK-SPEC §4.2 subject boxes: [x0, z0, x1, z1, height]. */
export const ARK_SUBJECTS: Record<string, Subject> = {
    'a1.1': [-90, 28, 30, 50, 6], 'a1.2': [-152, -27, 153, 29, 3], 'a1.3': HULL, 'a2.1': HULL, 'a2.2': [-50, -25, 50, 25, 30], 'a2.3': HULL,
    'a3.1': [-10, 20, 70, 34, 30], 'a3.2': HULL, 'a4.1': HULL, 'a4.2': APRON, 'a4.3': APRON, 'a5.1': [10, 22, 60, 46, 12],
    'a5.2': [-10, 20, 70, 34, 30], 'a6.1': ISLAND, 'a6.2': [-20, 20, 60, 60, 36], 'a6.3': [40, 24, 76, 50, 8], 'a6.4': ISLAND,
};
const ease = (t: number) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
/** Colours of the one-texel lines (B4R3 item 10): a cord is the UI's third ink (#7d6a52), the hem the outer covering two steps down, the eave shadow
 *  the dark post tone; a peg is bronze one step down (Exod 27:19: all the pegs are bronze). */
const rgb = (c: number[]) => [c[0]!, c[1]!, c[2]!];
export const LINE_COLOUR = { cord: [0x7d / 255, 0x6a / 255, 0x52 / 255], hem: rgb(rampFor('hide').ramp[0]!), eave: rgb(rampFor('post').ramp[1]!), peg: rgb(rampFor('bronze').ramp[1]!) };
/** The flood level is sin(min(1, 1.15 t) pi) x 20 (ark/world.ts): it peaks at t = .5 / 1.15. */
export const FLOOD_PEAK = .5 / 1.15;
export const MOMENT_MS: Record<string, number> = { scale: 6500, pitch: 5200, daylight: 5200, parade: 9000, hush: 3500, bow: 6000, flood: 7000, overflow: 6500, bars: 5200, colour: 7000, lamps: 6000, court: 9000, ...TEMPLE_MOMENT_MS };
/** B4R4 item 6 (after looking): a piece under half a cubit both in height and in one width (a link of the gold chain before the oracle, a grate bar,
 *  a rail) casts no shadow. The height map's cell is half a cubit: such a piece threw a shadow four times its own width, and a row of them (the
 *  chain's links, a cubit apart) a striped one that read as hatching on the nave floor. */
export const SHADE_MIN = .5;
/** A thin wall (5 cubits high or more, 4 long or more) stands a full cubit thick in the shadow height map. Past 14 cubits the shadow ray steps a
 *  cubit at a time (pixel.ts SHADOW_FRAG), .71 of a cubit across a wall: a wall one half-cubit cell thick was hit by every other ray, and its far
 *  shadow was hatched (the nave floor at s6.1). Two cells cannot be stepped over. */
export const WALL_HIGH = 5, WALL_LONG = 4, WALL_THICK = 1.01;
export class GameScene {
    readonly pipeline: PixelPipeline;
    readonly rig: CameraRig;
    readonly scene = new T.Scene();
    cutaway = false;
    metrics = { calls: 0, triangles: 0, internalPixels: 0, cpuMs: 0 };
    private ground: T.Mesh; private water: T.Mesh; private basinMesh = new T.Mesh();
    private structMesh = new T.Mesh(); private propsMesh = new T.Mesh(); private figMesh = new T.Mesh(); private flameMesh = new T.Mesh();
    private world: SceneWorld | undefined; private tabernacle: TabernacleWorld | undefined; private temple: TempleWorld | undefined;
    private replay: ReplayEntry[] = []; private current: { quest: string; choice: Choice } | undefined; private opts: { cutaway?: boolean; grid?: boolean; stageId?: string } = {};
    private safe: Safe = { left: 0, top: 0, right: 0, bottom: 0 };
    private momentCamera: { kind: string; t: number } | undefined;
    private cssW = 390; private cssH = 844; private userMoved = false; private pending = false;
    private tick = 0; private lastKey = ''; private propKey = '';
    private mo: { kind: string; t: number; from?: string[] } | undefined; private finished = false; private moTimer = 0; private moDone: (() => void) | undefined; private tl = 0;
    private move: { t0: number; dur: number; from: { x: number; z: number; zoom: number }; to: { x: number; z: number; zoom: number } } | undefined;
    private growing = 0; private bowN = 0; private bowFive = false; private offInput: () => void; private clock: { sync(): void; dispose(): void };
    private fx: Fx; private hushed = false; private flames: { x: number; y: number; z: number; big?: boolean }[] = []; private figs: Fig[] = [];
    private frozen = false; private playback = new ReplayPlayback();
    private dissolve = new SceneDissolve();
    private chapter = '';
    private modelCache = new Map<string, MeshData>(); private questSubjects: Record<string, Subject>;
    private lookKey = ''; private hasStream: boolean;
    constructor(readonly canvas: HTMLCanvasElement, readonly game: GameDef, readonly hooks: SceneHooks) {
        this.pipeline = new PixelPipeline(canvas);
        this.rig = new CameraRig(game.world.bounds);
        this.hasStream = game.id === 'ark';
        const look = LOOKS[game.id]!, b = game.world.bounds, m = look.margin;
        const ext = game.id === 'ark' ? ISL : [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
        this.isl = ext as [number, number, number, number];
        const g = new T.PlaneGeometry(ext[2]! - ext[0]! + 48, ext[3]! - ext[1]! + 48).rotateX(-Math.PI / 2).translate((ext[0]! + ext[2]!) / 2, 0, (ext[1]! + ext[3]!) / 2);
        this.ground = new T.Mesh(g, sharedMaterial(CLASS.ground)); this.ground.frustumCulled = false;
        this.water = new T.Mesh(new T.PlaneGeometry(ext[2]! - ext[0]! + 48, ext[3]! - ext[1]! + 48).rotateX(-Math.PI / 2).translate((ext[0]! + ext[2]!) / 2, 0, (ext[1]! + ext[3]!) / 2), sharedMaterial(CLASS.water));
        this.water.visible = false; this.water.frustumCulled = false;
        for (const m2 of [this.structMesh, this.propsMesh, this.figMesh, this.flameMesh]) m2.frustumCulled = false;
        this.structMesh.material = this.propsMesh.material = sharedMaterial(CLASS.architecture);
        this.figMesh.material = sharedMaterial(CLASS.figure); this.flameMesh.material = sharedMaterial(CLASS.flame);
        this.basinMesh.material = sharedMaterial(CLASS.water); this.basinMesh.frustumCulled = false;
        this.scene.add(this.ground, this.water, this.basinMesh, this.structMesh, this.propsMesh, this.figMesh, this.flameMesh);
        this.questSubjects = game.id === 'ark' ? ARK_SUBJECTS : game.id === 'tabernacle' ? TABERNACLE_SUBJECTS : TEMPLE_SUBJECTS;
        this.fx = new Fx(this.pipeline.overlayCanvas);
        this.offInput = bindInput(canvas, this.rig, () => { this.userMoved = true; this.move = undefined; this.requestRender(); }, key => this.hooks.onKey?.(key));
        this.clock = ambient(tick => this.onTick(tick), () => hooks.reduced() || this.frozen);
        this.motion = matchMedia('(prefers-reduced-motion: reduce)'); this.motion.addEventListener('change', this.syncMotion);
        this.pipeline.resize(this.cssW, this.cssH);
        this.configureWorld();
        this.rig.frame([0, 0], 1, Math.PI / 4);
    }
    private motion: MediaQueryList; syncMotion = () => {
        this.clock.sync();
        if (this.hooks.reduced() && this.move) { const to = this.move.to; this.move = undefined; this.rig.target.set(to.x, 0, to.z); this.rig.zoom = to.zoom; }
        if (this.watchQuest) { this.moTimer++; this.watchQuest = ''; this.syncWatch(); }
        this.requestRender();
    };
    private isl: [number, number, number, number];
    private configureWorld() {
        const u = this.pipeline.shader.uniforms, look = LOOKS[this.game.id]!;
        u.coast!.value.set(...this.isl);
        const brook = this.game.id === 'temple' ? KIDRON : undefined;
        u.streamOn!.value = this.hasStream || brook ? 1 : 0; u.brook!.value = brook && !this.hasStream ? 1 : 0;  // B4 P2-8: the Kidron is a 4-cubit brook, mid and light water only
        if (this.hasStream) {
            STREAM.forEach((p, i) => u.stream!.value[i].set(p[0]!, p[1]!)); u.streamN!.value = STREAM.length;
            u.site!.value.set(-152, -27, 152, 29);
        } else {
            u.streamN!.value = 0;
            if (brook) { brook.forEach((p, i) => u.stream!.value[i].set(p[0]!, p[1]!)); u.streamN!.value = brook.length; }
            if (this.game.id === 'tabernacle') u.site!.value.set(-30, -5, 0, 5); else u.site!.value.set(-31, -11, 41, 11);
        }
        const segs: number[][] = [], paths = this.hasStream ? PATHS : this.game.id === 'tabernacle' ? TAB_PATHS : TEMPLE_PATHS;
        for (const p of paths) for (let i = 0; i < p.length - 1; i++) segs.push([...p[i]!, ...p[i + 1]!]);
        segs.forEach((s, i) => u.pathSeg!.value[i].set(s[0], s[1], s[2], s[3])); u.pathN!.value = segs.length;
        const holy = this.game.zones.holiest ?? this.game.zones.sanctuary;
        if (holy) u.noPool!.value.set(...holy.rect);
        if (this.game.id === 'temple') u.noPool!.value.set(-31, -11, -9.5, 11);
        this.pipeline.setLook(look, this.hooks.dark());
    }
    // ---------------------------------------------------------------- layout
    resize(cssW: number, cssH: number) { this.cssW = cssW; this.cssH = cssH; this.pipeline.resize(cssW, cssH); this.lastKey = ''; this.reframe(); this.requestRender(); }
    setSafe(s: Safe) { this.safe = s; this.reframe(); }
    private reframe() {
        if (this.userMoved) return;
        if (this.momentCamera) { this.frameMoment(this.momentCamera.kind, this.momentCamera.t); this.requestRender(); }
        else if (this.lastFrame) this.frame({ ...this.lastFrame, instant: true });
    }
    private lastFrame: { quest?: string; box?: 'island' | 'hull'; fill?: boolean; title?: boolean } | undefined;
    /** What the last title framing achieved (for the checks): zoom, share of the safe width the subject fills, share of the horizon row the island covers. */
    titleReport: { zoom: number; fill: number; cover: number } | undefined;
    private safeTexels() { const f = this.pipeline.dpr / this.pipeline.k, s = this.safe; return { sw: Math.max(40, (this.cssW - s.left - s.right) * f), sh: Math.max(40, (this.cssH - s.top - s.bottom) * f), ex: ((s.left + this.cssW - s.right) / 2 - this.cssW / 2) * f, ey: -((s.top + this.cssH - s.bottom) / 2 - this.cssH / 2) * f }; }
    private subjectFor(quest?: string, box?: 'island' | 'hull'): Subject | undefined {
        if (this.game.id === 'tabernacle') { if (box === 'island') return COURT; if (box === 'hull') return TENT; }
        if (this.game.id === 'temple') { if (box === 'island') return TEMPLE_COURT; if (box === 'hull') return TEMPLE_HOUSE; }
        if (box === 'island') return ISLAND; if (box === 'hull') return HULL; return quest ? this.questSubjects[quest] : undefined;
    }
    /** §4.1: centre the subject in the safe rectangle at the largest ladder zoom that fits 90 % × 84 % (96 % tall on the finish). */
    frame(target: { quest?: string; box?: 'island' | 'hull'; instant?: boolean; fill?: boolean; title?: boolean }) {
        this.momentCamera = undefined;
        this.lastFrame = { quest: target.quest, box: target.box, fill: target.fill, title: target.title }; this.userMoved = false; this.titleReport = undefined;
        /* B4R2: s4.3 looks at the capital from the north-east: from the default south-east a porch pier stands in front of it */
        const yaw = this.game.id === 'temple' && target.quest === 's4.3' && !target.box ? TEMPLE_QUEST_YAW['s4.3']! : Math.PI / 4, st = this.safeTexels(); let x: number, z: number, zoom: number;
        const sub = this.subjectFor(target.quest, target.box);
        const tall = this.finished || target.fill || target.box === 'island' && !target.quest ? .96 : .84, wide = target.fill ? .96 : .9;
        const tf = sub && target.title ? (() => { const p = this.pipeline.internal, f = this.pipeline.dpr / this.pipeline.k; return titleFrame([sub[0], sub[1], sub[2], sub[3]], sub[4], yaw, this.isl, { W: p.viewW, H: p.viewH }, { top: this.safe.top * f, bottom: p.viewH - this.safe.bottom * f, sw: st.sw, sh: st.sh, ex: st.ex }); })() : undefined;
        if (sub && tf) {   /* B4R2 P2-2: the title shows the horizon; the first-quest subject sits low, above the card */
            zoom = tf.zoom; this.titleReport = { zoom: tf.zoom, fill: tf.fill, cover: tf.cover };
            [x, z] = targetFor([sub[0], sub[1], sub[2], sub[3]], sub[4], yaw, zoom, st.ex, this.pipeline.internal.viewH / 2 - tf.cy);
        }
        else if (sub) { const box: [number, number, number, number] = [sub[0], sub[1], sub[2], sub[3]]; const y0 = sub[5] ?? 0, rise = sub[4] - y0; zoom = fitZoom(box, rise, yaw, st.sw, st.sh, wide, tall, !target.box && !!target.quest && (this.game.id === 'temple' ? TEMPLE_EXACT_FIT : this.game.id === 'tabernacle' ? TABERNACLE_EXACT_FIT : ARK_EXACT_FIT).has(target.quest)); if (this.game.id === 'ark' && target.quest === 'a6.2') zoom = Math.min(zoom, 2); /* B4 P1-12: roof line and sky both in frame */ const close = sub === APRON && this.cssW >= APRON_WIDE_FROM; if (sub === APRON) zoom = apronZoom(st.sw, st.sh, this.cssW, this.pipeline.dpr / this.pipeline.k, yaw); /* B4R4 item 10: closer on a wide screen, and centred on the ground of the apron (not 6 cubits up: that brought the roof down into the frame) */ [x, z] = targetFor(box, close ? 0 : rise, yaw, zoom, st.ex, st.ey - y0 * Math.sqrt(3) / 2 * zoom); /* a subject that starts above the ground (B4R2: the capital of s4.3) */ }
        else {
            const q = quests(this.game).find(v => v.id === target.quest), cam = q?.cam ?? { target: [0, 0] as [number, number], zoom: 1 };
            zoom = ZOOMS[nearestZoom(cam.zoom * st.sw / 288)]!; const f = (tx: number, tz: number) => [tx, tz] as [number, number];
            [x, z] = f(cam.target[0], cam.target[1]);
            const c = Math.cos(yaw), s = Math.sin(yaw); x += (c * st.ex - 2 * s * -st.ey * -1) / zoom * 0; z += 0; void c; void s;
        }
        this.rig.yaw = yaw;
        this.go(x, z, zoom, target.instant);
    }
    private go(x: number, z: number, zoom: number, instant = false) {
        if (instant || this.hooks.reduced()) { this.move = undefined; this.rig.target.set(x, 0, z); this.rig.zoom = zoom; this.requestRender(); return; }
        this.move = { t0: performance.now(), dur: 400, from: { x: this.rig.target.x, z: this.rig.target.z, zoom: this.rig.zoom }, to: { x, z, zoom } };
        this.requestRender();
    }
    private stepMove(now: number) {
        const m = this.move; if (!m) return;
        const u = Math.min(1, (now - m.t0) / m.dur), e = ease(u), i0 = nearestZoom(m.from.zoom), i1 = nearestZoom(m.to.zoom);
        this.rig.target.set(m.from.x + (m.to.x - m.from.x) * e, 0, m.from.z + (m.to.z - m.from.z) * e);
        this.rig.zoom = u >= 1 ? m.to.zoom : ZOOMS[Math.round(i0 + (i1 - i0) * e)]!;
        if (u >= 1) this.move = undefined; else this.requestRender();
    }
    rotate(dir: 1 | -1) { this.rig.yaw += dir * Math.PI / 2; this.userMoved = true; this.requestRender(); }
    zoomStep(dir: 1 | -1) { this.rig.stepZoom(dir); this.userMoved = true; this.requestRender(); }
    setCutaway(on: boolean) { this.cutaway = on; this.lastKey = ''; this.requestRender(); }
    // ---------------------------------------------------------------- build
    setBuild(replay: ReplayEntry[], current?: { quest: string; choice: Choice }, opts: { cutaway?: boolean; grid?: boolean; stageId?: string } = {}) {
        const chapter = opts.stageId ?? current?.quest.split('.')[0] ?? '';
        if (chapter && this.chapter && chapter !== this.chapter) this.chapterCut();
        if (chapter) this.chapter = chapter;
        if (current?.quest !== this.current?.quest || replay.length !== this.replay.length) {
            this.growing++;
            if (this.mo?.kind === 'enter') { this.moTimer++; this.mo = undefined; }
        }
        this.replay = replay; this.current = current; this.opts = opts;
        if (opts.cutaway !== undefined) this.cutaway = opts.cutaway;
        this.pipeline.shader.uniforms.grid!.value = opts.grid ? 1 : 0;
        this.pipeline.shader.uniforms.wet!.value = this.game.id === 'ark' && current?.quest === 'a6.2' ? 1 : 0; /* B4 P1-12: water still stands on the low ground at Gen 8:11 */
        const wid = current?.quest ?? '';
        if (!this.moDone && this.watchQuest !== wid && this.mo) { this.mo = undefined; this.hushed = false; if (!this.finished && !['a6.4'].includes(wid)) this.setBow(0, false); }
        this.recompute();
        this.syncWatch();
    }
    private watchQuest = '';
    private chapterCut() {
        this.render(); // Read the WebGL buffer synchronously, before it is cleared by the compositor.
        this.dissolve.play(this.canvas, this.hooks.reduced(), 8);
    }
    /** Watch quests play themselves when they become current: a5.2 hush, a6.1 flood (quest.watch.ms), a6.4 bow. */
    private syncWatch() {
        const id = this.current?.quest ?? '', kinds: Record<string, string> = { 'a5.2': 'hush', 'a6.1': 'flood', 'a6.4': 'bow' }, kind = this.game.id === 'ark' ? kinds[id] : undefined;
        if (!kind) {
            if (this.watchQuest && !this.moDone) { this.watchQuest = ''; this.moTimer++; this.mo = undefined; this.hushed = false; if (!this.finished) this.setBow(0, false); this.recompute(); }
            return;
        }
        if (this.watchQuest === id) return;
        this.watchQuest = id;
        if (this.hooks.reduced()) { this.applyMoment(kind, kind === 'flood' ? .5 : kind === 'bow' ? .999 : .5); return; }
        const ms = quests(this.game).find(v => v.id === id)?.watch?.ms ?? 4000;
        if (kind === 'hush') { this.applyMoment('hush', .5); return; }
        this.timeline(ms, t => this.applyMoment(kind, t), () => { if (kind === 'flood') this.clearWatch(); });
    }
    private recompute() {
        this.buildWorld();
        this.lastKey = '';
        this.requestRender();
    }
    /** The quarter the camera looks from. The temple world is built for it (B4R3 item 5: an ox's far legs are toned down; item 7: the cutaway opens the two walls nearest the camera). */
    private nearKey = '';
    private buildWorld() {
        const near = nearOf(this.rig.yaw); this.nearKey = `${near.x},${near.z}`;
        if (this.mo?.kind !== 'flood') this.setRain(false);   /* the rain belongs to the flood alone */
        if (this.game.id === 'ark') this.world = arkWorld(this.finishedReplay(), this.current, this.mo);
        else if (this.game.id === 'tabernacle') { this.tabernacle = tabernacleWorld(this.replay, this.current, this.mo, { near }); this.world = this.tabernacle; }
        else { this.temple = templeWorld(this.replay, this.current, this.mo, { dark: this.hooks.dark(), near }); this.world = this.temple; }
    }
    private finishedReplay() { return this.replay; }
    private sound(id: string, rate?: number) { if (this.game.id !== 'temple' || templeSoundAllowed(id, this.mo?.kind, this.mo?.t)) this.hooks.sound(id, rate); }
    private figBoxes(f: Fig, pose: number): Box[] {
        const far = this.rig.zoom < 2;
        const m = f.kind === 'person' ? personBoxes(f.robe ?? 'robeBlue', { ...f.opts, pose }, this.rig.zoom) : animalBoxes(f.kind, pose, far);
        return turn(m, f.q ?? 0);
    }
    private poseOf(f: Fig, tick: number): { pose: number; x: number; z: number; q: number } {
        let pose = f.pose ?? 0, x = f.x, z = f.z, q = f.q ?? 0; const s = f.seed;
        if (this.hooks.reduced() || this.hushed || this.frozen) return { pose, x, z, q };
        if (f.role === 'stand') { const per = 32 + s * 7 % 25; pose = (tick + s * 11) % per < 8 ? 1 : 0; }
        else if (f.role === 'work') pose = ((tick + s) >> 2) & 1;
        else if (f.role === 'carry' && f.path) {
            const len = Math.hypot(f.path[0] - f.x, f.path[1] - f.z) || 1, step = Math.floor((tick + s * 3) / 2), cyc = step % (2 * Math.floor(len)), p = cyc < len ? cyc : 2 * Math.floor(len) - cyc, ux = (f.path[0] - f.x) / len, uz = (f.path[1] - f.z) / len;
            x += ux * p; z += uz * p; pose = step & 1; q = (cyc < len ? ux > 0 : ux < 0) ? 3 : 1;
        } else if (f.role === 'graze') { const per = 40 + s * 5 % 33; pose = ((tick + s * 13) % per < 16 ? 1 : 0) | ((tick + s * 5) % 28 === 0 ? 2 : 0); if (f.kind === 'elephant') pose = ((tick >> 3) & 1) * 2; if (f.kind === 'giraffe') pose = ((tick + s) % 48 < 4 ? 2 : 0); }
        else if (f.role === 'hop') pose = (tick + s * 3) % 7 === 0 ? 1 : 0;
        else if (f.role === 'fly') { const u = (tick % 80) / 80; x = f.x + (u - .5) * 70; z = f.z + Math.sin(u * Math.PI) * -12; pose = (tick & 1); q = 3; }
        else if (f.role === 'walk') pose = (Math.floor(performance.now() / 220) + s) & 1;
        return { pose, x, z, q };
    }
    private buildFigures() {
        const arr: MeshData = { pos: [], col: [], aux: [] };
        for (const f of this.figs) {
            if (!f.kind) continue;
            const p = this.poseOf(f, this.tick), ff = { ...f, q: p.q };
            const key = `${f.kind}|${f.robe}|${p.pose}|${p.q}|${this.rig.zoom < 2}|${this.rig.zoom >= 4}|${f.opts?.carry}|${f.opts?.work}|${f.opts?.beard}|${f.id === 'p0'}|${this.rig.yaw.toFixed(2)}`;
            let m = this.modelCache.get(key);
            if (!m) { m = boxData(this.figBoxes(ff, p.pose), this.rig.yaw); this.modelCache.set(key, m); }
            const n = m.pos.length / 3, scale = f.kind === 'person' ? 1 : f.scale ?? 1;
            for (let i = 0; i < n; i++) arr.pos.push(m.pos[i * 3]! * scale + p.x, m.pos[i * 3 + 1]! * scale + (f.y ?? 0), m.pos[i * 3 + 2]! * scale + p.z);
            for (const c of m.col) arr.col.push(c);
            for (const c of m.aux) arr.aux.push(c);
        }
        this.figMesh.geometry.dispose(); this.figMesh.geometry = geometryOf(arr);
        this.figMeshData = arr;
    }
    private figMeshData: MeshData = { pos: [], col: [], aux: [] };
    private rebuildGeometry() {
        const yaw = this.rig.yaw, w = this.world, cut = this.cutaway || !!w?.forceCut;
        /* B4R4 item 6: shadows inside the open room are flat (pixel.ts `room`): the temple's house, the tent of the tabernacle */
        { const r = this.pipeline.shader.uniforms.room!.value as T.Vector4; if (cut && this.game.id === 'temple') r.set(-31, -11, 31, 11); else if (cut && this.game.id === 'tabernacle') r.set(TENT[0], TENT[1], TENT[2], TENT[3]); else r.set(0, 0, 0, 0); }
        let structure: Box[], props: Box[], flames: ArkWorld['flames'];
        if (w) {
            structure = cut ? w.structure : [...w.structure, ...w.near]; props = w.props; flames = w.flames; this.figs = w.hideAll ? [] : w.figs;
            this.water.visible = w.flood > .1; this.water.position.y = w.flood;
            this.pipeline.shader.uniforms.floodOn!.value = Math.min(1, Math.max(0, (w.flood - 1) / 13));  /* N-P1-1: the plain itself goes under water */
            this.structMesh.position.y = w.lift;
            if (w.structure.length || w.near.length) { /* hull lift applies */ }
        } else { structure = []; props = []; flames = []; this.figs = []; this.water.visible = false; }
        if (this.tabernacle) {
            structure = [...structure];
            for (const p of [...this.tabernacle.pieces, ...(!cut ? this.tabernacle.nearPieces : [])]) {
                if (p.scale.some(s => s <= 0)) continue;
                for (const b of furnishingBoxes(p.kind, 1 / Math.max(.5, this.rig.zoom) / Math.max(.2, p.scale[0]))) structure.push([p.x + b[0] * p.scale[0], b[1] * p.scale[1], p.z + b[2] * p.scale[2], b[3] * p.scale[0], b[4] * p.scale[1], b[5] * p.scale[2], b[6]]);
            }
            if (this.tabernacle.draft) structure.push(...arkDraft(1 / Math.max(.5, this.rig.zoom), this.tabernacle.draft.measured, nearOf(yaw)));
            this.basinMesh.geometry.dispose(); this.basinMesh.geometry = geometryOf(boxData(this.tabernacle.water, yaw));
        }
        /* B4R3 item 10: the tent's cords, hem and eave shadows are one-texel lines of the post pass; the near side's go with it in the cutaway */
        this.pipeline.setLines(this.tabernacle ? this.tabernacle.lines.filter(l => !(cut && l.near)).sort((p, q) => Number(p.kind === 'cord') - Number(q.kind === 'cord')) /* B4R4 item 9 (R3-P3-7): cords are drawn last, so a cord is one unbroken line where it crosses the hem */.map(l => ({ a: l.a, b: l.b, colour: LINE_COLOUR[l.kind], peg: l.kind === 'cord' })) : [], LINE_COLOUR.peg);
        if (this.temple) { structure = [...structure]; for (const p of this.temple.furnishings) { if (cut && p.hidden) continue; structure.push(...placedFurnishing(p, 1 / Math.max(.5, this.rig.zoom))); } for (const pl of this.temple.places) structure.push(...lampPlace(pl.x, pl.z, 1 / Math.max(.5, this.rig.zoom), this.hooks.dark())); if (this.temple.grate) structure.push(...altarGrate(1 / Math.max(.5, this.rig.zoom))); this.basinMesh.geometry.dispose(); this.basinMesh.geometry = geometryOf(boxData(this.temple.water, yaw)); }
        this.flames = flames;
        this.structMesh.geometry.dispose(); this.structMesh.geometry = geometryOf(boxData(structure, yaw));
        const pk = JSON.stringify([props, yaw]);
        if (pk !== this.propKey) { this.propKey = pk; this.propsMesh.geometry.dispose(); this.propsMesh.geometry = geometryOf(boxData(props, yaw)); }
        this.buildFigures();
        this.buildFlames();
        this.bakeHeights(structure, props, w?.lift ?? 0);
    }
    private buildFlames() {
        const boxes: Box[] = [];
        for (const f of this.flames) { const s = f.big ? 1.6 : this.game.id === 'tabernacle' && f.x < 0 && f.z > -20 ? .17 : 1, flick = this.hooks.reduced() || this.frozen ? 0 : (this.tick >> 1) & 1; boxes.push([f.x - .4 * s, f.y, f.z - .4 * s, .8 * s, (1 + flick * .3) * s, .8 * s, 'fire'], [f.x - .2 * s, f.y + s, f.z - .2 * s, .4 * s, (.7 + (1 - flick) * .3) * s, .4 * s, 'flame']); }
        if (this.hushed || this.fx.fireOn && this.game.id === 'ark') boxes.length = 0;
        this.flameMesh.geometry.dispose(); this.flameMesh.geometry = geometryOf(boxData(boxes, this.rig.yaw));
        const fl = this.pipeline.shader.uniforms.flames!.value as T.Vector3[];
        const pools = this.game.id !== 'ark' ? this.flames.filter(f => f.x >= 0 || Math.abs(f.z) > 25) : this.flames;
        fl.forEach((v, i) => { const f = pools[i]; v.set(f ? f.x : 0, f ? f.z : 0, f ? 1 : 0); });
    }
    private bakeHeights(structure: Box[], props: Box[], lift: number) {
        const [x0, z0, x1, z1] = [this.isl[0] - 30, this.isl[1] - 30, this.isl[2] + 30, this.isl[3] + 30], cell = .5, w = Math.ceil((x1 - x0) / cell), d = Math.ceil((z1 - z0) / cell);
        const hm = new Float32Array(w * d); let maxH = 0;
        const add = (bs: Box[], dy: number) => { for (let [x, y, z, bw, bh, bd] of bs) { if (bh < SHADE_MIN && Math.min(bw, bd) < SHADE_MIN) continue; if (bh >= WALL_HIGH && Math.max(bw, bd) >= WALL_LONG) { if (bw < WALL_THICK) { x -= (WALL_THICK - bw) / 2; bw = WALL_THICK; } else if (bd < WALL_THICK) { z -= (WALL_THICK - bd) / 2; bd = WALL_THICK; } } const top = y + bh + dy; if (top > maxH) maxH = top; for (let iz = Math.max(0, Math.floor((z - z0) / cell)); iz < Math.min(d, Math.ceil((z + bd - z0) / cell)); iz++) { const row = iz * w; for (let ix = Math.max(0, Math.floor((x - x0) / cell)); ix < Math.min(w, Math.ceil((x + bw - x0) / cell)); ix++) if (hm[row + ix]! < top) hm[row + ix] = top; } } };
        add(structure, lift); add(props, 0);
        const fa = this.figMeshData.pos; const figBoxes: Box[] = [];
        for (let i = 0; i + 17 < fa.length; i += 18) { /* top quads only are enough: use bbox of each figure part via 6-vertex top faces */ }
        void figBoxes;
        for (let i = 0; i < fa.length; i += 18) { const xs = [fa[i]!, fa[i + 3]!, fa[i + 6]!, fa[i + 9]!, fa[i + 12]!, fa[i + 15]!], zs = [fa[i + 2]!, fa[i + 5]!, fa[i + 8]!, fa[i + 11]!, fa[i + 14]!, fa[i + 17]!], ys = fa[i + 1]!, a = Math.min(...xs), c = Math.min(...zs); if (this.figMeshData.aux[i / 3 * 2] === 1) add([[a, ys - .01, c, Math.max(...xs) - a, .01, Math.max(...zs) - c, '']], 0); }
        this.pipeline.setHeights(hm, w, d, x0, z0, maxH + 1);
    }
    // ---------------------------------------------------------------- growth
    /** §6.3: whole cubits from the fixed corner; time clamp(600, 240 + 12 × cubits, 1600) ms; at most 16 rod ticks. */
    grow(questId: string, from: Choice | undefined, to: Choice, done?: () => void): number {
        if (questId === 'a5.1' && !this.hooks.reduced() && (to.set?.length ?? 0) > (from?.set?.length ?? 0)) {
            const id = ++this.growing; this.current = { quest: questId, choice: to };
            this.timeline(1600, t => { if (id !== this.growing) return; this.mo = { kind: 'enter', t, from: from?.set ?? [] }; this.recomputeKeepFigs(); }, () => { if (id !== this.growing) return; this.mo = undefined; this.setBuild(this.replay, { quest: questId, choice: to }, this.opts); done?.(); });
            return 1600;
        }
        const fd = from?.dims ?? {}, td = to.dims ?? {}, keys = Object.keys(td);
        const cubits = Math.max(0, ...keys.map(k => Math.abs((td[k] ?? 0) - (fd[k] ?? 0)))), counts = (to.count ?? 0) - (from?.count ?? 0);
        const finish = () => { this.growing++; this.setBuild(this.replay, { quest: questId, choice: to }, this.opts); done?.(); };
        if (this.hooks.reduced() || (!cubits && counts <= 0)) { this.setBuild(this.replay, { quest: questId, choice: to }, this.opts); done?.(); return 0; }
        const id = ++this.growing, t0 = performance.now(); let dur: number, ticksDone = 0;
        const timber = /^(a1\.|t2|s1\.1)/.test(questId);
        if (counts > 0 && !cubits) dur = counts * 120; else dur = Math.max(600, Math.min(1600, 240 + 12 * cubits));
        const step = Math.max(1, Math.ceil(cubits / 16)), totalTicks = Math.floor(cubits / step);
        if (timber && cubits) this.sound('saw');
        const frame = () => {
            if (id !== this.growing) return;
            const u = this.hooks.reduced() ? 1 : Math.min(1, (performance.now() - t0) / dur), e = u < .85 ? u : .85 + (1 - (1 - (u - .85) / .15) ** 2) * .15;
            const cur: Choice = { ...to, dims: Object.fromEntries(keys.map(k => [k, Math.max(1, Math.floor((fd[k] ?? 0) + ((td[k] ?? 0) - (fd[k] ?? 0)) * e))])) };
            if (counts > 0 && !cubits) cur.count = Math.floor((from?.count ?? 0) + counts * Math.min(1, u)); else if (to.count !== undefined) cur.count = to.count;
            const want = cubits ? Math.floor(Math.floor(e * cubits) / step) : 0;
            while (ticksDone < Math.min(want, totalTicks)) { this.sound('knock', 1 + .5 * ticksDone / Math.max(1, totalTicks - 1)); ticksDone++; }
            this.current = { quest: questId, choice: cur }; this.recomputeKeepFigs();
            if (cubits && u < 1) this.fx.dust(this.edgePoint(questId, cur), this.rig.zoom);
            if (u < 1) requestAnimationFrame(frame); else finish();
        };
        requestAnimationFrame(frame);
        return dur;
    }
    private edgePoint(questId: string, c: Choice): [number, number, number] { const p = this.handleWorld(questId, c); const first = Object.values(p)[0]; return first ?? [0, 0, 0]; }
    private recomputeKeepFigs() { this.recompute(); }
    settle() {
        if (this.hooks.reduced()) return;
        const sc = this.structMesh.scale.y, amount = 1 / Math.max(1, this.rig.zoom * 30);
        this.structMesh.scale.y = sc - amount; this.fx.dust([0, 0, (this.world?.width ?? 50) / 2 + 3], this.rig.zoom); this.requestRender();
        requestAnimationFrame(() => { this.structMesh.scale.y = sc; this.requestRender(); });
    }
    // ---------------------------------------------------------------- handles & projection
    private handleWorld(questId: string, c: Choice): Record<string, [number, number, number]> {
        const q = quests(this.game).find(v => v.id === questId), out: Record<string, [number, number, number]> = {};
        if (!q) return out;
        const exp = q.expect.dims ?? {}, w = this.world, d = { ...exp, ...(w?.length ? { length: w.length } : {}), ...(w?.width ? { width: w.width } : {}), ...(w?.height ? { height: w.height } : {}), ...(c.dims ?? {}) } as Record<string, number>;
        const L = d.length ?? 300, W = d.width ?? 50, H = d.height ?? 30;
        for (const k of Object.keys(exp)) {
            if (this.game.id === 'ark') out[k] = k === 'length' ? [0, 0, W / 2 + 3] : k === 'width' ? [L / 2 + 3, 0, 0] : k === 'height' ? [L / 2 + 1, H / 2, W / 2 + 1] : [0, (d.height ?? H), W / 2];
            else if (questId === 't4.1') { const a = ARK_DRAFT; out[k] = k === 'length' ? [a.x, 0, a.z + a.width / 2] : k === 'width' ? [a.x + a.length / 2, 0, a.z] : [a.x + a.length / 2, a.height / 2, a.z + a.width / 2]; }   // B4R4 item 12: the pills sit on the drafted ark's own edges
            else { const b = (this.subjectFor(questId) ?? [-10, -10, 10, 10, 8]); out[k] = k === 'length' ? [(b[0] + b[2]) / 2, 0, b[3] + 1] : k === 'width' ? [b[2] + 1, 0, (b[1] + b[3]) / 2] : [b[2], b[4] / 2, b[3]]; }
        }
        /* B4R3 item 6: the four groups of oxen each carry a handle (s5.2) */
        for (const side of this.groupSides(questId)) out[side] = TEMPLE_OX_HANDLE[side]!;
        return out;
    }
    /** Groups in the scene that a quest turns one by one (temple s5.2: the oxen's four compass groups), in order. */
    groupSides(questId: string): string[] { return this.game.id === 'temple' && questId === 's5.2' && !!this.temple?.counts.oxen ? [...TEMPLE_OX_SIDES] : []; }
    handlePoints(questId: string, choice: Choice): Record<string, { x: number; y: number }> {
        const out: Record<string, { x: number; y: number }> = {};
        for (const [k, p] of Object.entries(this.handleWorld(questId, choice))) out[k] = this.project(...p);
        /* B4R4 item 12 (after looking): the drafted ark is smaller than its three pills, so each stands off its own edge and the outline stays in view */
        if (questId === 't4.1') for (const [k, o] of Object.entries(DRAFT_PILL_OFFSET)) { const p = out[k]; if (p) { p.x += o[0]; p.y += o[1]; } }
        return out;
    }
    project(x: number, y: number, z: number) {
        const v = new T.Vector3(x, y, z).project(this.rig.camera), r = this.canvas.getBoundingClientRect(), p = this.pipeline, f = p.k / p.dpr;
        return { x: r.left + (v.x + 1) / 2 * (p.w + 4) * f, y: r.top + (1 - v.y) / 2 * (p.h + 4) * f };
    }
    subjectInSafe(questId: string) {
        const s = this.questSubjects[questId]; if (!s) return true;
        const sf = this.safe; let ok = true;
        /* B4R4 item 10: on a wide screen stage 4 is framed closer than the whole apron; what must be inside is the middle of the waiting ground and, to within the cards' margin, the door */
        if (s === APRON && this.cssW >= APRON_WIDE_FROM) { const inside = (p: { x: number; y: number }, m: number) => p.x >= sf.left - m && p.x <= this.cssW - sf.right + m && p.y >= sf.top - m && p.y <= this.cssH - sf.bottom + m; return inside(this.project(WAITING[0], 2, WAITING[1]), 1) && inside(this.project((this.world as ArkWorld | undefined)?.doorX ?? 30, 4, 25), 32); }
        for (let i = 0; i < 8; i++) { const p = this.project(i & 1 ? s[2] : s[0], i & 4 ? s[4] : s[5] ?? 0, i & 2 ? s[3] : s[1]); if (p.x < sf.left - 1 || p.x > this.cssW - sf.right + 1 || p.y < sf.top - 1 || p.y > this.cssH - sf.bottom + 1) ok = false; }
        return ok;
    }
    // ---------------------------------------------------------------- moments
    private timeline(ms: number, step: (t: number) => void, end: () => void) {
        const id = ++this.moTimer, t0 = performance.now();
        const run = () => { if (id !== this.moTimer) return; const t = this.hooks.reduced() ? 1 : Math.min(1, (performance.now() - t0) / ms); step(t); if (t < 1) requestAnimationFrame(run); else end(); };
        requestAnimationFrame(run);
    }
    momentStills(m: Moment) { return m === 'scale' || m === 'procession' ? 2 : 1; }
    get momentProgress() { return this.mo?.t ?? 0; }
    private applyMoment(kind: string, t: number) {
        this.mo = { kind, t }; this.hushed = kind === 'hush'; this.setRain(kind === 'flood' && t < FLOOD_PEAK);   /* B4R3 item 8: rain from the first frame until the water peaks, in a still too */
        // A pending quest transition must not overwrite this shot in render.stepMove().
        this.move = undefined; this.userMoved = false; this.momentCamera = { kind, t };
        this.frameMoment(kind, t);
        if (this.game.id === 'tabernacle' && kind === 'court') this.cutaway = false;
        if (kind === 'scale' && t > .2 && t < .6 && Math.floor(t * 20) % 4 === 0) this.hooks.sound('knock', .9);
        if (kind === 'bow') this.setBow(Math.floor(t * 7.99) + 1, false);
        this.recompute();
    }
    /** All moment cameras use the same projected bounds/aspect fit as quests, including held stills. */
    private frameMoment(kind: string, t: number) {
        const st = this.safeTexels(), yaw = Math.PI / 4;
        const place = (sub: Subject, viewYaw = yaw, zoom?: number, rise = sub[4]) => { const box: [number, number, number, number] = [sub[0], sub[1], sub[2], sub[3]], z = zoom ?? fitZoom(box, sub[4], viewYaw, st.sw, st.sh, .9, .84), [x, zz] = targetFor(box, rise, viewYaw, z, st.ex, st.ey); this.rig.yaw = viewYaw; this.rig.target.set(x, 0, zz); this.rig.zoom = z; };
        if (this.game.id === 'tabernacle') {
            if (kind === 'overflow') place(TABERNACLE_SUBJECTS['t1.2']!);
            else if (kind === 'lamps') place([-19.8, -5, 0, 5, 10]);
            else if (kind === 'court') {
                const a = .45, b = .95, turn = Math.floor(Math.max(0, Math.min(1, (t - a) / (b - a))) * 4);
                const viewYaw = Math.PI / 4 + turn * Math.PI / 2;
                place(COURT, viewYaw);
            } else place(TENT);
        } else if (this.game.id === 'temple') {
            this.cutaway = ['offsets', 'gold', 'procession'].includes(kind) && !(kind === 'procession' && t >= .92);
            place(templeMomentSubject(kind, t));
        } else if (kind === 'scale') {
            // Fit the expanding subject itself; interpolating targets independently of a stepped
            // zoom clipped intermediate frames. The initial box includes the whole walking family.
            const start: Subject = [48, 32, 90, 56, 5], e = ease(Math.max(0, Math.min(1, (t - .6) / .4)));
            place(start.map((n, i) => n! + (ISLAND[i]! - n!) * e) as Subject);
        } else if (kind === 'parade') place(APRON, yaw, apronZoom(st.sw, st.sh, this.cssW, this.pipeline.dpr / this.pipeline.k), this.cssW >= APRON_WIDE_FROM ? 0 : APRON[4]);  /* B4R1 N-P2-15: the whole line, from the waiting ground to the door (B4R3 item 12: the quest's own frame; B4R4 item 10: at the quest's own zoom) */
        else if (kind === 'hush') place(ARK_SUBJECTS['a5.2']!);
        else if (kind === 'bow') place(ISLAND);
        else if (kind === 'flood') place(ISLAND);
        else if (kind === 'pitch' || kind === 'daylight') place(HULL);
    }
    /** The rain of the flood is drawn by the post pass (engine/water.ts), so it shows in a still and under reduced motion. */
    private setRain(on: boolean) { const u = this.pipeline?.shader?.uniforms.rain; if (u && u.value !== (on ? 1 : 0)) { u.value = on ? 1 : 0; this.requestRender(); } }
    /** Dev lab: show a moment at progress t. */
    applyLab(kind: string, t: number) { this.applyMoment(kind, t); }
    private setBow(n: number, five: boolean) { this.bowN = n; this.bowFive = five; this.lastKey = ''; }
    playMoment(m: Moment, done: () => void): number {
        const ms = MOMENT_MS[m] ?? 4000;
        if (this.hooks.reduced()) { this.showMomentStill(m, this.momentStills(m) - 1); done(); return 0; }
        this.moDone = done;
        const cues: Record<string, [string, number][]> = { pitch: [['cloth', .8]], daylight: [['saw', 1]], parade: [['ox', 1], ['sheep', 1], ['dove', 1], ['camel', 1]], overflow: [['take', 1], ['take', 1.15], ['take', 1.3], ['page', 1]], bars: [['saw', 1], ['saw', 1.1], ['saw', 1.2]], colour: [['cloth', 1], ['cloth', 1], ['cloth', 1], ['cloth', 1]], court: [['cloth', .8], ['chime', .8]] };
        if (this.game.id === 'temple') Object.assign(cues, { silence: [['knock', .8], ['saw', .8], ['knock', .9], ['saw', .9], ['knock', 1], ['saw', 1]], offsets: [['stone', .6], ['stone', .6], ['stone', .6]], gold: [['cloth', 1.2]], oxen: [['ox', .6], ['stone', .6], ['stone', .6], ['stone', .6]], procession: Array.from({ length: 12 }, () => ['knock', .6]) });
        const fired = new Set<number>();
        this.timeline(ms, t => {
            this.applyMoment(m, t);
            (cues[m] ?? []).forEach(([id, r], i) => { if (t > (m === 'silence' ? i / 16 : i / (cues[m]!.length + 1)) && !fired.has(i)) { fired.add(i); this.sound(id, r); } });
            if (m === 'bow') { const n = Math.floor(t * 7.99) + 1; if (!fired.has(100 + n)) { fired.add(100 + n); this.sound('chime', .8 + n * .07); } }
            if (m === 'lamps') { const n = Math.min(7, Math.floor(t * 7.99) + 1); if (!fired.has(200 + n)) { fired.add(200 + n); this.sound('chime', .7 + n * .1); } }
        }, () => { this.moDone = undefined; if (m !== 'hush') this.endMoment(m); else this.mo = { kind: 'hush', t: 1 }; done(); });
        return ms;
    }
    private endMoment(m: string) { if (this.game.id !== 'ark') { this.mo = { kind: m, t: .999 }; this.recompute(); } else if (m === 'bow') { this.mo = undefined; this.setBow(7, false); this.recompute(); } else { this.mo = undefined; this.hushed = false; this.recompute(); } }
    skipMoment() { this.moTimer++; const d = this.moDone; this.moDone = undefined; if (this.mo) { const k = this.mo.kind; this.applyMoment(k, .999); this.endMoment(k); } d?.(); }
    showMomentStill(m: Moment, i: number) { this.moTimer++; this.applyMoment(m, m === 'procession' ? (i ? .999 : .65) : m === 'scale' ? (i ? 1 : 0) : m === 'hush' ? .5 : .999); if (m !== 'hush' && m !== 'procession') this.endMoment(m); }
    /** Watch quests (a5.2, a6.1, a6.4, tabernacle/temple watches): the scene at progress t, 0 → 1. */
    setWatch(questId: string, t: number) {
        if (questId === 'a6.1') this.applyMoment('flood', t);
        else if (questId === 'a6.4') this.applyMoment('bow', t);
        else if (questId === 'a5.2') this.applyMoment('hush', .5);
        else this.requestRender();
    }
    clearWatch() { this.setRain(false); this.mo = undefined; this.hushed = false; this.recompute(); }
    /** Stop *all* ambient movement, flames and camera motion for the silent held frame/final card. */
    freeze(on: boolean) { this.frozen = on; if (on) { this.move = undefined; this.setRain(false); } this.clock.sync(); this.requestRender(); }
    playTimelapse(replay: ReplayEntry[], done: () => void) {
        this.playback.start(replay, done);
        this.finished = false; this.mo = undefined; this.setBow(0, false);
        this.finished = true; this.frame({ box: 'hull', instant: true });
        let last = -1; const n = replay.length;
        this.timeline(this.hooks.reduced() ? 1 : 20000, t => {
            const i = Math.min(n, Math.floor(t * (n + 1)));
            if (i !== last) { const chapter = replay[Math.max(0, i - 1)]?.quest.split('.')[0] ?? ''; if (last >= 0 && chapter !== this.chapter) this.chapterCut(); this.chapter = chapter; last = i; this.replay = replay.slice(0, i); this.current = undefined; this.setBow(i >= n ? 5 : 0, true); this.recompute(); if (i > 0) this.sound('knock', 1); }
        }, () => this.finishTimelapse());
        this.tl++;
    }
    private finishTimelapse() { this.playback.finish(replay => { this.replay = replay; this.current = undefined; this.setBow(5, true); this.recompute(); }); }
    skipTimelapse() { this.moTimer++; this.finishTimelapse(); }
    showTimelapseStill(replay: ReplayEntry[], i: number) {
        if (i > 0) this.chapterCut();
        this.mo = undefined; this.hushed = false;
        const marks = this.game.id === 'temple' ? STILL_QUESTS : this.game.id === 'tabernacle' ? ['t2.2', 't3.3', 't4.5', 't5.5'] : ['a1.3', 'a3.2', 'a4.3', 'a6.4'], upto = replay.findIndex(e => e.quest === marks[i]); this.replay = replay.slice(0, upto < 0 ? replay.length : upto + 1); this.current = undefined; this.setBow(i === 3 ? 5 : 0, true);
        this.finished = true; this.recompute(); this.frame({ ...(this.game.id === 'temple' || this.game.id === 'tabernacle' && i < 3 ? { quest: marks[i] } : { box: 'island' as const }), instant: true });
    }
    setFinished(on: boolean) { this.finished = on; if (on) this.mo = undefined; this.setBow(on && this.game.id === 'ark' ? 5 : 0, true); if (on) this.frame({ box: this.game.id === 'tabernacle' ? 'island' : 'hull', instant: true }); this.recompute(); }
    // ---------------------------------------------------------------- loop
    private onTick(tick: number) { this.tick = tick; this.fx.tick(); if (document.hidden) return; this.lastKey = this.lastKey + ''; this.tickDirty = true; this.requestRender(); }
    private tickDirty = false;
    requestRender() { if (this.pending || document.hidden) return; this.pending = true; requestAnimationFrame(() => { this.pending = false; this.render(); }); }
    private render() {
        const start = performance.now();
        this.stepMove(start);
        const yaw = this.rig.yaw, zoomLod = (this.rig.zoom < 2 ? 0 : this.rig.zoom < 4 ? 1 : 2);
        /* B4R3 item 11: the lines of the gold furniture (lampstand branches, poles) follow the texel, so the geometry is rebuilt when the zoom steps */
        const key = `${yaw}|${this.cutaway}|${zoomLod}|${this.hushed}|${this.game.id === 'ark' ? 0 : Math.round(40 / Math.max(.5, this.rig.zoom))}`;
        { const near = nearOf(yaw); if (this.world && this.game.id !== 'ark' && `${near.x},${near.z}` !== this.nearKey) { this.buildWorld(); this.lastKey = ''; } }   /* the camera turned a quarter: the world follows it */
        if (key !== this.lastKey) { this.lastKey = key; this.modelCacheClear(key); this.rebuildGeometry(); this.tickDirty = false; }
        else if (this.tickDirty) { this.tickDirty = false; this.buildFigures(); if (this.flames.length) this.buildFlames(); this.pipeline.shader.uniforms.time!.value = this.tick; }
        const u = this.pipeline.shader.uniforms, dark = this.hooks.dark();
        if (this.lookKey !== `${dark}`) { const first = !this.lookKey; this.lookKey = `${dark}`; this.pipeline.setLook(LOOKS[this.game.id]!, dark); if (!first && this.game.id === 'temple') this.recompute(); /* the lampstand outlines follow the theme (B4R2) */ }
        this.setBowUniform();
        this.setStillUniform();
        const fxFlames = this.game.id === 'ark' ? this.flames : [];
        const fxDirty = this.fx.draw(this.pipeline.internal.viewW, this.pipeline.internal.viewH, this.project3.bind(this), this.rig.zoom, dark, fxFlames);
        u.hasOverlay!.value = this.fx.active ? 1 : 0;
        this.pipeline.render(this.scene, this.rig, fxDirty);
        this.metrics = { calls: this.pipeline.renderer.info.render.calls, triangles: this.pipeline.renderer.info.render.triangles, internalPixels: this.pipeline.w * this.pipeline.h, cpuMs: performance.now() - start };
        this.hooks.onFrame?.();
        if (!this.frozen && (this.move || this.fx.active)) this.requestRender();
    }
    private modelCacheClear(key: string) { if (key !== this.modelKey) { this.modelKey = key; this.modelCache.clear(); } }
    private modelKey = '';
    private project3(x: number, y: number, z: number) { const v = new T.Vector3(x, y, z).project(this.rig.camera), p = this.pipeline.internal; return { x: (v.x + 1) / 2 * p.viewW, y: (1 - v.y) / 2 * p.viewH }; }
    /** B4R4 item 7 (R3-P1-6): the bow stands inside the safe rectangle, over the ark framed in the same rectangle (camera.ts bowPlace). */
    private bowPlaced(): ReturnType<typeof bowPlace> | undefined {
        if (!this.bowN || this.game.id !== 'ark') return undefined;
        const p = this.pipeline, f = p.dpr / p.k, st = this.safeTexels(), th = this.bowFive ? 1 : 2, bands = (this.bowFive ? 5 : 7) * th;
        return bowPlace({ left: this.safe.left * f, top: this.safe.top * f, width: st.sw, height: st.sh }, bands, BOW_GAP * f, this.arkOnScreen());
    }
    /** The ark's box on the screen in texels (centre and half-width), as the camera stands now. */
    private arkOnScreen() {
        const w = this.world; if (!w?.length || !w.width) return undefined;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (let i = 0; i < 8; i++) { const p = this.project3((i & 1 ? .5 : -.5) * w.length, i & 2 ? w.height : 0, (i & 4 ? .5 : -.5) * w.width); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
        return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, half: (x1 - x0) / 2 };
    }
    /** The bow's box on the screen in CSS px (the layout check asserts it lies inside the safe rectangle); undefined when no bow shows. */
    bowRect() { const b = this.bowPlaced(); if (!b) return undefined; const f = this.pipeline.k / this.pipeline.dpr; return { left: b.left * f, right: b.right * f, top: b.crown * f, bottom: b.foot * f, span: b.span, fits: b.fits, safe: { ...this.safe, width: this.cssW, height: this.cssH } }; }
    /** B4R4 item 13 (R3-P3-3): the still water of the largest vessel in the scene (the Sea, the basin) carries its three crest runs (pixel.ts). */
    private setStillUniform() {
        const v = this.pipeline.shader.uniforms.still!.value as T.Vector3, s = stillVessel((this.temple ?? this.tabernacle)?.water ?? []);
        if (!s) { v.set(0, 0, 0); return; }
        const c = this.project3(s.x, s.y, s.z), a = this.project3(s.x + s.r, s.y, s.z), b = this.project3(s.x, s.y, s.z + s.r);
        v.set(c.x + 2, c.y + 2, Math.hypot(a.x - c.x, b.x - c.x));
    }
    private setBowUniform() {
        const u = this.pipeline.shader.uniforms, p = this.pipeline.internal, W = p.viewW, H = p.viewH, hz = (W < H ? .24 : .13) * H, b = this.bowPlaced();
        if (!b) { (u.bow!.value as T.Vector3).set(0, 0, 0); if (this.game.id === 'ark') this.pipeline.horizonOverride = undefined; return; }
        // The bow is drawn over the sky, the far hills, the plain and the island's ground alike (pixel.ts bowOn), and behind the ark. So that its
        // crown stands in the sky, the horizon row is lowered, while the bow shows, to 45 % of the way from the crown to the feet (never past 56 %
        // of the screen, never raised).
        const row = b.crown + (b.foot - b.crown) * .45;
        this.pipeline.horizonOverride = row > hz ? Math.min(.56, row / H) : undefined;
        (u.bow!.value as T.Vector3).set(b.cx, b.cy, b.r); (u.bowI!.value as T.Vector3).set(this.bowFive ? 5 : this.bowN, this.bowFive ? 1 : 2, this.bowFive ? 0 : 1);
    }
    /** Dev/test: an effect on the overlay (rain for the flood). */
    effect(name: 'rain' | 'dust' | 'birds', on: boolean) { this.fx.set(name, on); this.requestRender(); }
    dispose() { this.dissolve.cancel(); this.moTimer++; this.growing++; this.offInput(); this.clock.dispose(); this.motion.removeEventListener('change', this.syncMotion); this.pipeline.dispose(); }
}

/** B4R4 item 12: where each pill of the drafted ark (t4.1) stands from the middle of its edge, in CSS px: length down-left, width down-right, height up-right. */
export const DRAFT_PILL_OFFSET: Record<string, [number, number]> = { length: [-62, 38], width: [62, 38], height: [66, -30] };
