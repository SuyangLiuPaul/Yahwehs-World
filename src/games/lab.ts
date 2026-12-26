// Dev-only scene lab: drives GameScene with synthetic saves. Served by `npx vite` as /game-lab.html; never in the production build.
import { GameScene } from './scene.ts';
import { quests, correctChoice } from './core/state.ts';
import type { GameDef, ReplayEntry } from './core/contracts.ts';
const q = new URLSearchParams(location.search), gid = q.get('game') ?? 'ark', at = q.get('at') ?? 'a1.1', dark = q.get('dark') === '1', cut = q.get('cut') === '1', mo = q.get('moment'), mt = Number(q.get('t') ?? .5);
const mods: Record<string, () => Promise<{ default: unknown }>> = { ark: () => import('./data/ark.json'), tabernacle: () => import('./data/tabernacle.json'), temple: () => import('./data/temple.json') };
const game = (await mods[gid]!()).default as GameDef;
const canvas = document.getElementById('c') as HTMLCanvasElement;
const safe = { left: Number(q.get('sl') ?? 0), top: Number(q.get('st') ?? 0), right: Number(q.get('sr') ?? 0), bottom: Number(q.get('sb') ?? 0) };
const scene = new GameScene(canvas, game, { reduced: () => q.get('reduced') === '1', dark: () => dark, sound: () => { } });
scene.resize(innerWidth, innerHeight); scene.setSafe(safe);
const all = quests(game), idx = at === 'finish' ? all.length : all.findIndex(v => v.id === at);
const replay: ReplayEntry[] = all.slice(0, idx).map(v => ({ quest: v.id, choice: correctChoice(v, game) }));
const cur = idx < all.length && q.get('draft') !== '0' ? { quest: all[idx]!.id, choice: q.get('draft') === 'empty' ? {} : correctChoice(all[idx]!, game) } : undefined;
scene.setBuild(replay, cur, { cutaway: cut });
if (mo) scene.applyLab(mo, mt);
else if (at === 'finish') { scene.setFinished(true); }
else scene.frame({ quest: at, instant: true, title: q.get('title') === '1' });
// Close-ups for review: &zoom=8&tx=48&tz=24 puts the camera on a spot of the world.
if (q.get('zoom')) { scene.rig.zoom = Number(q.get('zoom')); scene.rig.target.set(Number(q.get('tx') ?? 0), 0, Number(q.get('tz') ?? 0)); if (q.get('yaw')) scene.rig.yaw = Number(q.get('yaw')); scene.requestRender?.(); }
Object.assign(window, { scene });
if (q.get('rot')) { scene.rotate(Number(q.get('rot')) as 1 | -1); await new Promise(r => setTimeout(r, 300)); }
const fxs = q.get('fx');
if (fxs === 'grow') { scene.frame({ quest: at, instant: true }); scene.setBuild(replay, undefined, { cutaway: cut }); scene.grow(all[idx]!.id, undefined, correctChoice(all[idx]!, game)); await new Promise(r => setTimeout(r, Number(q.get('wait') ?? 700))); }
if (fxs === 'lapse') { const full = all.map(v => ({ quest: v.id, choice: correctChoice(v, game) })); scene.playTimelapse(full, () => { }); await new Promise(r => setTimeout(r, Number(q.get('wait') ?? 9000))); }
if (fxs === 'rain') { scene.setWatch('a6.1', .35); await new Promise(r => setTimeout(r, 900)); }
await new Promise(r => setTimeout(r, 600));
document.body.dataset.ready = '1';
if (q.get('api') === '1') {
    const out: Record<string, unknown> = {};
    const first = all.find(v => v.mech === 'measure')!;
    out.handles = scene.handlePoints(first.id, {});
    const bad: string[] = [];
    for (const v of all) { scene.frame({ quest: v.id, instant: true }); if (!scene.subjectInSafe(v.id)) bad.push(v.id); }
    out.outsideSafe = bad;
    const t0 = performance.now();
    const ms = await new Promise<number>(res => { const d = scene.grow(first.id, undefined, correctChoice(first, game), () => res(performance.now() - t0)); out.growMs = d; });
    out.growDone = ms;
    out.metrics = scene.metrics;
    (window as unknown as { __api: unknown }).__api = out;
    document.body.dataset.api = JSON.stringify(out);
}
