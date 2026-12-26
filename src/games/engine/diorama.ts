import * as T from 'three';
import type { GameDef, Box } from '../core/contracts.ts';
import type { CollectionItem } from '../core/collection.ts';
import { PixelPipeline } from './pixel.ts';
import { CameraRig, fitZoom, targetFor } from './camera.ts';
import { boxGeometry, material, CLASS } from './mesh.ts';
import { LOOKS } from './look.ts';
import { dioramaModel, type DioramaModel } from './diorama-model.ts';
import { stillVessel } from './water.ts';

type Job = { canvas: HTMLCanvasElement; game: GameDef; item: CollectionItem; reduced(): boolean; visible: boolean; model?: DioramaModel };
const jobs = new Set<Job>();
let painter: DioramaPainter | undefined, timer: ReturnType<typeof setInterval> | undefined, tick = 0;
/** One shared WebGL context paints visible shelf cards into plain 2D canvases.
 * No context per card, no RAF, no hidden-page/scroll-offscreen animation. */
class DioramaPainter {
    source = document.createElement('canvas');
    pipeline = new PixelPipeline(this.source);
    scene = new T.Scene();
    rig = new CameraRig([-20, -20, 20, 20]);
    solids = new T.Mesh(new T.BufferGeometry(), material(CLASS.architecture));
    water = new T.Mesh(new T.BufferGeometry(), material(CLASS.water));
    fire = new T.Mesh(new T.BufferGeometry(), material(CLASS.flame));
    private stillOf: ReturnType<typeof stillVessel>;
    constructor() {
        // 96×72 visible texels (2 px each) plus the renderer's two-texel gutter, independent of DPR (B4 P1-8).
        this.pipeline.resize(200 / (devicePixelRatio || 1), 152 / (devicePixelRatio || 1));
        this.scene.add(this.solids, this.water, this.fire);
    }
    draw(job: Job) {
        const m = job.model ??= dioramaModel(job.game, job.item), t = job.item.built && !job.reduced() ? tick : 0;
        const soil = ({ grass: 'leafB', earth: 'goat', sand: 'tentB', paving: 'stoneL', water: 'gap' } as Record<string, string>)[m.base]!;
        const boxes: Box[] = [...m.boxes.map(b => [b[0], b[1] + (m.loop === 'bob' ? Math.sin(t * Math.PI / 16) * .12 : 0), b[2], b[3], b[4], b[5], b[6]] as Box),
            ...(m.base === 'water' ? [[-9, 0, -9, 18, .4, 18, 'gap'] as Box] : [[-9, 0, -9, 18, .6, 18, soil] as Box])];
        if (job.item.built && m.smoke.length) boxes.push(...m.smoke.map((b, i) => [b[0] + Math.sin(t / 8 + i) * .3, b[1] + (t % 16) / 16, b[2], b[3], b[4], b[5], b[6]] as Box));
        const yaw = m.view?.yaw ?? Math.PI / 4;   /* B4R4 item 3: a scene may be seen from its own quarter and fitted to its own subject */
        const set = (mesh: T.Mesh, bs: Box[]) => { mesh.geometry.dispose(); mesh.geometry = boxGeometry(bs, false, yaw); };
        if (!job.item.built) for (const b of boxes) b[6] = 'charcoal';
        set(this.solids, boxes); set(this.water, job.item.built ? m.water : []);
        set(this.fire, job.item.built ? m.flames.map((b, i) => [b[0], b[1], b[2], b[3], b[4] + (t + i) % 2 * .1, b[5], b[6]] as Box) : []);
        const dark = document.documentElement.dataset.surf === 'dark';
        this.pipeline.setLook(LOOKS[job.game.id]!, dark);
        this.pipeline.u('time').value = t / 8;
        // Explicit tile geometry supplies the shoreline; do not dither holes into a small basin.
        /* B4R4 item 13 (R3-P3-3): a flood tile is the swell; still water in a vessel is one tone with its three crest runs */
        this.pipeline.u('swellOn').value = m.base === 'water' ? 1 : 0;
        this.stillOf = m.base === 'water' ? undefined : stillVessel(job.item.built ? m.water : []);
        this.pipeline.u('coast').value.set(-100, -100, 100, 100);
        this.pipeline.u('site').value.set(-9, -9, 9, 9);
        // a6.4: the bow is five flat two-texel bands in the backdrop sky (the scene's own bow), with the horizon lowered so the sky holds it.
        const bow = !!m.bow && job.item.built;
        this.pipeline.horizonOverride = m.bow ? .5 : undefined;
        (this.pipeline.u('bow').value as T.Vector3).set(bow ? 50 : 0, bow ? 37 : 0, bow ? 31 : 0); (this.pipeline.u('bowI').value as T.Vector3).set(5, 2, 0);
        const height = m.view?.height ?? Math.max(1, ...boxes.map(b => b[1] + b[4]));
        const bound: [number, number, number, number] = m.view?.bound ?? [-9, -9, 9, 9];
        const zoom = fitZoom(bound, height, yaw, 96, 72, .9, .9);
        this.rig.frame(targetFor(bound, height, yaw, zoom, 0, 0), zoom, yaw);
        const sv = this.pipeline.u('still').value as T.Vector3, st = this.stillOf;
        if (st) { this.pipeline.prepare(this.rig); const pr = (x: number, y: number, z: number) => { const q = new T.Vector3(x, y, z).project(this.rig.camera), i = this.pipeline.internal; return { x: (q.x + 1) / 2 * i.viewW + 2, y: (1 - q.y) / 2 * i.viewH + 2 }; }, c = pr(st.x, st.y, st.z), a = pr(st.x + st.r, st.y, st.z), b = pr(st.x, st.y, st.z + st.r); sv.set(c.x, c.y, Math.hypot(a.x - c.x, b.x - c.x)); } else sv.set(0, 0, 0);
        this.pipeline.render(this.scene, this.rig);
        const ctx = job.canvas.getContext('2d')!; ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.source, 2, 2, 96, 72, 0, 0, 96, 72);
        if (!job.item.built) {   // N-P1-5: a piece not yet built is a grey silhouette, ground and sky included
            const img = ctx.getImageData(0, 0, 96, 72), d = img.data;
            for (let i = 0; i < d.length; i += 4) { const g = d[i]! * .3 + d[i + 1]! * .59 + d[i + 2]! * .11; d[i] = d[i + 1] = d[i + 2] = g; }
            ctx.putImageData(img, 0, 0);
        }
    }
    dispose() {
        for (const mesh of [this.solids, this.water, this.fire]) { mesh.geometry.dispose(); (mesh.material as T.Material).dispose(); }
        this.pipeline.dispose();
    }
}
function draw(job: Job) { if (!document.hidden && job.visible && job.canvas.isConnected) (painter ??= new DioramaPainter()).draw(job); }
function sync() {
    clearInterval(timer); timer = undefined;
    if (document.hidden) return;
    for (const job of jobs) draw(job);
    if ([...jobs].some(j => j.visible && j.item.built && !j.reduced() && j.model?.loop !== 'none')) timer = setInterval(() => {
        tick++; for (const job of jobs) if (job.item.built && !job.reduced() && job.model?.loop !== 'none') draw(job);
    }, 125);
}
document.addEventListener('visibilitychange', sync);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync);
document.addEventListener('games-motion-change', sync);
new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-surf'] });
window.addEventListener('pagehide', event => { if (!event.persisted) { clearInterval(timer); painter?.dispose(); painter = undefined; } });
/** Returns an explicit disposer owned by the shelf/dialog. */
export function mountDiorama(canvas: HTMLCanvasElement, game: GameDef, item: CollectionItem, reduced: () => boolean) {
    canvas.width = 96; canvas.height = 72;
    const job: Job = { canvas, game, item, reduced, visible: false }; jobs.add(job);
    const observer = new IntersectionObserver(entries => { job.visible = entries.some(e => e.isIntersecting); sync(); });
    observer.observe(canvas);
    return () => {
        observer.disconnect(); jobs.delete(job); sync();
        // Retain the one context across stage cards; making a context at every stage
        // can evict the playing scene on WebKit even after renderer.dispose().
    };
}
