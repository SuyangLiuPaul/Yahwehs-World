import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import type { Choice, GameDef, Take } from '../../src/games/core/contracts.ts';
import { initial, quests, reduce, correctChoice } from '../../src/games/core/state.ts';
import { answer } from '../../src/games/core/validate.ts';
import { slotFor, wrongSlots } from '../../src/games/core/guide.ts';
import { arrangeLabels, type Box } from '../../src/games/engine/handle-layout.ts';
import { STACKED } from '../../src/games/engine/handle-anchors.ts';
import { ark, read } from './helpers.ts';
registerHooks({ load(url, context, next) {
    if (url.includes('/src/games/') && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }), shortCircuit: true };
    return next(url, context);
} });
const { GameScene, ARK_SUBJECTS } = await import('../../src/games/scene.ts');
const { TEMPLE_SUBJECTS } = await import('../../src/games/games/temple/world.ts');
const { TABERNACLE_SUBJECTS } = await import('../../src/games/games/tabernacle/world.ts');
const { CameraRig, lookFrame } = await import('../../src/games/engine/camera.ts');
const games = [ark, read('src/games/data/tabernacle.json') as GameDef, read('src/games/data/temple.json') as GameDef];
const EDITIONS = ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'] as const;
function* orders<T>(list: T[]): Generator<T[]> { if (list.length < 2) { yield list; return; } for (let i = 0; i < list.length; i++) for (const rest of orders([...list.slice(0, i), ...list.slice(i + 1)])) yield [list[i]!, ...rest]; }

test('measures: the words may be taken in any order at all, each goes to its own place, and Build then accepts (Paul, 2026-12-26: temple s2.3)', () => {
    let runs = 0;
    for (const g of games) for (const q of quests(g)) {
        if (Object.keys(q.expect.dims ?? {}).length < 1) continue;
        for (const ed of EDITIONS) {
            const takes = q.takes[ed] as Take[]; if (takes.length < 2) continue;
            for (const order of orders(takes)) {
                let s = { ...initial(g), phase: 'playing' as const, at: quests(g).indexOf(q) };
                for (const t of order) s = reduce(g, s, { type: 'take', take: t, slot: slotFor(t) }).state as typeof s;
                assert.ok(answer(q, s.choice, g), `${q.id} ${ed} ${order.map(t => t.slot).join('>')}`);
                assert.deepEqual(wrongSlots(q, s.choice), []); runs++;
            }
        }
    }
    assert.ok(runs > 200, `${runs} orders tried`);
});
test('a storey with the wrong measure is named, and only that one', () => {
    const q = quests(games[2]!).find(v => v.id === 's2.3')!;
    assert.deepEqual(wrongSlots(q, { dims: { width1: 6, width2: 7, width3: 5 } }), ['width1', 'width2', 'width3']);   // Paul's screen
    assert.deepEqual(wrongSlots(q, { dims: { width1: 5, width2: 7, width3: 7 } }), ['width2']);
});

const SIZES = [[375, 667, 3], [375, 812, 3], [393, 660, 3], [393, 852, 3], [430, 932, 3], [768, 1024, 2], [820, 1180, 2], [1024, 768, 2], [844, 390, 3], [667, 375, 2], [1280, 720, 1], [1440, 900, 2]];
test('on every screen each label is nearest to its own part, no two lines are crossed, and the storeys keep their order', t => {
    const bad: string[] = []; let n = 0, far = 0;
    for (const game of games) for (const [W, H, dpr] of SIZES as [number, number, number][]) {
        const p = lookFrame(W, H, dpr, false), scene = Object.create(GameScene.prototype);
        const land = H <= 540 && W > H, phone = W < 768 && H > W;
        const top = phone ? 66 + Math.min(H * .4 - 88, 310) + 34 : land ? 56 : 76, left = phone ? 0 : land ? 324 : W >= 1100 ? 429 : 409, bottom = land ? 76 : 100;
        Object.assign(scene, { game, rig: new CameraRig(game.world.bounds), cssW: W, cssH: H, safe: { left, right: 0, top, bottom }, hooks: { reduced: () => false, sound() {} },
            pipeline: { ...p, w: p.viewW - 4, h: p.viewH - 4, internal: p, resize() {} }, questSubjects: game.id === 'ark' ? ARK_SUBJECTS : game.id === 'temple' ? TEMPLE_SUBJECTS : TABERNACLE_SUBJECTS,
            canvas: { getBoundingClientRect: () => ({ left: 0, top: 0 }) }, fx: { set() {} }, requestRender() {}, recompute() {} });
        for (const q of quests(game)) {
            const keys = Object.keys(q.expect.dims ?? {}); if (keys.length < 2) continue;
            scene.frame({ quest: q.id, instant: true }); scene.rig.update(p.viewW, p.viewH, p.snapK, p.dpr);
            for (const choice of [{}, { dims: Object.fromEntries(keys.slice(0, 1).map(k => [k, q.expect.dims![k]])) }, correctChoice(q, game)] as Choice[]) {
                const pts = scene.handlePoints(q.id, choice), obstacles: Box[] = phone ? [{ left: 0, top: 0, right: W, bottom: top }, { left: 0, top: H - bottom, right: W, bottom: H }] : [{ left: 0, top: 0, right: left, bottom: H }, { left: 0, top: H - bottom, right: W, bottom: H }, { left: 0, top: 0, right: W, bottom: top }];
                const labels = keys.map(k => ({ ...pts[k], w: 118, h: 42 })), at = arrangeLabels(labels, obstacles, { width: W, height: H }, STACKED.has(q.id)); n++;
                const tag = `${q.id} ${W}x${H} ${Object.keys(choice.dims ?? {}).length} taken`;
                if (STACKED.has(q.id)) {
                    const ys = keys.map((_, i) => at[i]!.y), ays = labels.map(l => l.ay);
                    if (!(ys[0]! > ys[1]! && ys[1]! > ys[2]! && ays[0]! > ays[1]! && ays[1]! > ays[2]!)) bad.push(`${tag}: storeys out of order ${ys}`);
                }
                else keys.forEach((k, i) => {
                    // the end of the line: the point of the label's edge nearest to a part
                    const gap = (j: number) => { const l = labels[j]!, dx = Math.max(0, Math.abs(at[i]!.x - l.ax) - l.w / 2), dy = Math.max(0, Math.abs(at[i]!.y - l.ay) - l.h / 2); return Math.hypot(dx, dy); };
                    for (let j = 0; j < keys.length; j++) if (j !== i && gap(j) < gap(i) - 1) bad.push(`${tag}: ${k} is ${gap(i).toFixed(0)} px from its part but ${gap(j).toFixed(0)} px from ${keys[j]}`);
                });
                const cross = (a: number, b: number) => { const A = at[a]!, B = { x: labels[a]!.ax, y: labels[a]!.ay }, C = at[b]!, D = { x: labels[b]!.ax, y: labels[b]!.ay }, s = (p: any, q: any, r: any) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return s(A, B, C) !== s(A, B, D) && s(C, D, A) !== s(C, D, B); };
                for (let a = 0; a < keys.length; a++) for (let b = a + 1; b < keys.length; b++) if (cross(a, b)) bad.push(`${tag}: the lines of ${keys[a]} and ${keys[b]} cross`);
                at.forEach((s, i) => { far = Math.max(far, Math.hypot(s.x - labels[i]!.ax, s.y - labels[i]!.ay)); });
            }
        }
    }
    t.diagnostic(`${n} pictures, longest line ${far.toFixed(0)} px`);
    assert.equal(bad.length, 0, `${bad.length} of ${n}\n${bad.slice(0, 40).join('\n')}`);
});
