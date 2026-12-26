import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { BufferGeometry, Mesh, Vector3 } from 'three';
import { COURT, TENT, TABERNACLE_SUBJECTS } from '../../src/games/games/tabernacle/world.ts';
import { ark, read } from './helpers.ts';
import type { GameDef } from '../../src/games/core/contracts.ts';

// Run the actual scene camera methods without a DOM, WebGL, timers or a debug camera.
registerHooks({ load(url, context, next) {
    if (url.includes('/src/games/') && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }), shortCircuit: true };
    return next(url, context);
} });
const { GameScene, ARK_SUBJECTS } = await import('../../src/games/scene.ts');
const { TEMPLE_SUBJECTS, HOUSE: TEMPLE_HOUSE, FINISHED } = await import('../../src/games/games/temple/world.ts');
const { templeMomentSubject } = await import('../../src/games/games/temple/presentation.ts');
const { CameraRig, lookFrame } = await import('../../src/games/engine/camera.ts');
type Subject = [number, number, number, number, number];
const island: Subject = [-200, -80, 200, 100, 30], hull: Subject = [-150, -25, 150, 25, 30];
const sizes = [[390, 844, 3], [375, 667, 3], [375, 812, 3], [768, 1024, 2], [1024, 768, 2], [1440, 900, 1], [1440, 900, 2], [844, 390, 3]];
const games = [ark, read('src/games/data/tabernacle.json') as GameDef];
function harness(game: GameDef, width: number, height: number, dpr: number) {
    const p = lookFrame(width, height, dpr, false);
    const scene = Object.create(GameScene.prototype);
    Object.assign(scene, { game, rig: new CameraRig(game.world.bounds), cssW: width, cssH: height,
        safe: { left: 0, right: 0, top: 64, bottom: 80 }, hooks: { reduced: () => false, sound() {} },
        pipeline: { ...p, internal: p, resize() {} }, questSubjects: game.id === 'ark' ? ARK_SUBJECTS : TABERNACLE_SUBJECTS,
        fx: { set() {} }, requestRender() {}, recompute() {} });
    scene.pipeline.resize = (w: number, h: number) => { Object.assign(p, lookFrame(w, h, dpr, false)); Object.assign(scene.pipeline, p); };
    return { scene, p };
}
function projected(scene: any, p: ReturnType<typeof lookFrame>, subject: Subject) {
    scene.rig.update(p.viewW, p.viewH, p.snapK, p.dpr);
    const corners = Array.from({ length: 8 }, (_, i) => new Vector3(i & 1 ? subject[2] : subject[0], i & 4 ? subject[4] : subject[5] ?? 0, i & 2 ? subject[3] : subject[1]).project(scene.rig.camera));
    const x = corners.map(v => (v.x + 1) / 2 * p.viewW * p.k / p.dpr), y = corners.map(v => (1 - v.y) / 2 * p.viewH * p.k / p.dpr);
    return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) };
}
/** B4R4 item 10: on a screen 1100 px wide or more stage 4 frames the middle 70 % of the apron, on its ground (scene.ts apronZoom). */
const closeApron = (sub: Subject, width: number): Subject => { if (width < 1100) return sub; const cx = (sub[0] + sub[2]) / 2, cz = (sub[1] + sub[3]) / 2, hx = (sub[2] - sub[0]) * .35, hz = (sub[3] - sub[1]) * .35; return [cx - hx, cz - hz, cx + hx, cz + hz, 0]; };
function momentSubject(game: GameDef, kind: string, t: number): Subject {
    if (game.id === 'tabernacle') return kind === 'overflow' ? TABERNACLE_SUBJECTS['t1.2']! : kind === 'court' ? COURT : kind === 'lamps' ? [-19.8, -5, 0, 5, 10] : TENT;
    if (kind === 'scale') {
        const start: Subject = [48, 32, 90, 56, 5], u = Math.max(0, (t - .6) / .4), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
        return start.map((n, i) => n + (island[i]! - n) * e) as Subject;
    }
    return kind === 'parade' ? ARK_SUBJECTS['a4.2']! : kind === 'hush' ? ARK_SUBJECTS['a5.2']! : kind === 'bow' || kind === 'flood' ? island : hull;
}

test('every ark/tabernacle moment and quest end fits and fills at least 35% of a viewport axis', t => {
    const bad: string[] = []; let count = 0, minFill = Infinity;
    for (const game of games) for (const [width, height, dpr] of sizes) {
        const { scene, p } = harness(game, width!, height!, dpr!);
        const check = (tag: string, sub: Subject) => {
            count++;
            const r = projected(scene, p, sub), s = scene.safe;
            const fill = Math.max((r.right - r.left) / width!, (r.bottom - r.top) / height!); minFill = Math.min(minFill, fill);
            if (fill < .35 || r.left < s.left - 4 || r.right > width! - s.right + 4 || r.top < s.top - 4 || r.bottom > height! - s.bottom + 4) bad.push(`${game.id} ${width}x${height}@${dpr} ${tag}: ${(fill * 100).toFixed(1)}%, ${JSON.stringify(r)}`);
        };
        for (const [id, sub] of Object.entries(game.id === 'ark' ? ARK_SUBJECTS : TABERNACLE_SUBJECTS)) {
            // Quest ends use the same safe area as play (a verse scroll is still present).
            const portrait = width! < 768 && height! > width!, land = height! <= 540 && width! > height!;
            scene.mo = undefined;
            scene.setSafe({ left: portrait ? 0 : land ? 324 : width! >= 1100 ? 429 : 409, right: 0,
                top: portrait ? 66 + Math.min(height! * .4 - 88, 310) + 34 : land ? 56 : 76, bottom: land ? 76 : 100 });
            scene.frame({ quest: id, instant: true }); check(id, id === 'a4.2' || id === 'a4.3' ? closeApron(sub, width!) : sub);
        }
        const moments = game.id === 'ark' ? ['scale', 'pitch', 'daylight', 'parade', 'hush', 'bow', 'flood'] : ['overflow', 'bars', 'colour', 'lamps', 'court'];
        for (const kind of moments) for (let i = 0; i <= 20; i++) {
            const u = i / 20;
            scene.setSafe({ left: 0, right: 0, top: 64, bottom: 80 }); scene.applyLab(kind, u);
            check(`${kind}/${u}`, kind === 'parade' ? closeApron(momentSubject(game, kind, u), width!) : momentSubject(game, kind, u));
            // The stage card appears and the device can resize after a held moment.
            scene.setSafe({ left: 0, right: 0, top: 64, bottom: Math.min(220, height! * .28) });
            check(`${kind}/${u}/card`, kind === 'parade' ? closeApron(momentSubject(game, kind, u), width!) : momentSubject(game, kind, u));
        }
    }
    t.diagnostic(`${count} projections; ${bad.length} failures; minimum occupancy ${(minFill * 100).toFixed(2)}%`);
    assert.equal(bad.length, 0, bad.slice(0, 12).join('\n'));
});

test('a moment cancels an in-flight quest camera move before the next renderer frame', () => {
    const { scene } = harness(games[1]!, 390, 844, 3);
    scene.frame({ quest: 't1.1' });
    scene.applyLab('court', .55);
    const before = [scene.rig.target.x, scene.rig.target.z, scene.rig.zoom];
    scene.stepMove(performance.now() + 500);
    assert.deepEqual([scene.rig.target.x, scene.rig.target.z, scene.rig.zoom], before);
});

test('reduced-motion stills retain their subject after geometry is released, the safe area changes and the viewport rotates', () => {
    for (const game of games) for (const kind of game.id === 'ark' ? ['scale', 'hush', 'bow'] : ['court', 'lamps']) {
        const { scene } = harness(game, 390, 844, 3);
        scene.hooks.reduced = () => true;
        scene.frame({ quest: game.id === 'ark' ? 'a1.1' : 't1.1', instant: true });
        scene.showMomentStill(kind, 0);
        scene.resize(768, 1024);
        const safe = { left: 0, right: 0, top: 64, bottom: 220 };
        scene.setSafe(safe);
        const { scene: expected } = harness(game, 768, 1024, 3);
        expected.setSafe(safe); expected.showMomentStill(kind, 0);
        assert.deepEqual([scene.rig.target.x, scene.rig.target.z, scene.rig.zoom], [expected.rig.target.x, expected.rig.target.z, expected.rig.zoom], `${game.id}/${kind}`);
    }
});

test('animal sizes and held grazing poses reach the rendered geometry; people remain exactly four cubits', () => {
    const { scene } = harness(games[1]!, 390, 844, 3);
    scene.rig.zoom = 4; scene.frozen = true; scene.modelCache = new Map(); scene.figMesh = new Mesh(new BufferGeometry());
    const render = (kind: string, scale: number, pose: number) => {
        scene.figs = [{ kind, x: 0, z: 0, seed: 1, role: 'graze', scale, pose }];
        scene.buildFigures(); scene.figMesh.geometry.computeBoundingBox();
        return scene.figMesh.geometry.boundingBox!.getSize(new Vector3());
    };
    const small = render('sheep', .9, 0), large = render('sheep', 1.1, 0);
    assert.ok(Math.abs(large.y / small.y - 1.1 / .9) < 1e-6);
    assert.equal(render('person', .9, 0).y, 4); assert.equal(render('person', 1.1, 0).y, 4);
    const sheep = { kind: 'sheep', x: 0, z: 0, seed: 1, role: 'graze', pose: 1 };
    assert.equal(scene.poseOf(sheep, 0).pose, 1);
    scene.frozen = false; scene.hooks.reduced = () => true;
    assert.equal(scene.poseOf(sheep, 200).pose, 1);
});

test('temple: every moment and quest end frames its subject; the finished temple opens the procession centred and filling the phone', () => {
    const temple = read('src/games/data/temple.json') as GameDef, bad: string[] = [];
    for (const [width, height, dpr] of sizes) {
        const { scene, p } = harness(temple, width!, height!, dpr!); scene.questSubjects = TEMPLE_SUBJECTS;
        const portrait = width! < 768 && height! > width!, land = height! <= 540 && width! > height!;
        const check = (tag: string, sub: Subject, minFill = .35) => {
            const r = projected(scene, p, sub), s = scene.safe, fillW = (r.right - r.left) / width!, fill = Math.max(fillW, (r.bottom - r.top) / height!);
            if (fill < minFill || r.left < s.left - 4 || r.right > width! - s.right + 4 || r.top < s.top - 4 || r.bottom > height! - s.bottom + 4) bad.push(`${width}x${height} ${tag}: fill ${(fill * 100).toFixed(1)}%, box ${JSON.stringify(r)}`);
        };
        for (const [id, sub] of Object.entries(TEMPLE_SUBJECTS)) {
            scene.mo = undefined;
            scene.setSafe({ left: portrait ? 0 : land ? 324 : width! >= 1100 ? 429 : 409, right: 0, top: portrait ? 66 + Math.min(height! * .4 - 88, 310) + 34 : land ? 56 : 76, bottom: land ? 76 : 100 });
            scene.frame({ quest: id, instant: true }); check(id, id === 'a4.2' || id === 'a4.3' ? closeApron(sub, width!) : sub);
        }
        for (const kind of ['silence', 'offsets', 'gold', 'pillars', 'oxen', 'procession']) for (let i = 0; i <= 20; i++) {
            const u = i / 20;
            scene.setSafe({ left: 0, right: 0, top: 64, bottom: 80 }); scene.applyLab(kind, u); check(`${kind}/${u}`, templeMomentSubject(kind, u));
            scene.setSafe({ left: 0, right: 0, top: 64, bottom: Math.min(220, height! * .28) }); scene.applyLab(kind, u); check(`${kind}/${u}/card`, templeMomentSubject(kind, u));
        }
        if (width === 390 && height === 844) {
            // The establishing frame: the finished temple, centred within 15% of the viewport and at least 55% of its width.
            scene.setSafe({ left: 0, right: 0, top: 64, bottom: 80 }); scene.applyLab('procession', .1);
            const r = projected(scene, p, TEMPLE_HOUSE), mid = (r.left + r.right) / 2, fill = (r.right - r.left) / width;
            if (Math.abs(mid - width / 2) > width * .15) bad.push(`procession opening not centred: ${mid.toFixed(0)} of ${width}`);
            if (fill < .55) bad.push(`procession opening fills only ${(fill * 100).toFixed(1)}% of the width`);
            // The held end of the procession, with its Skip plate, is the finished temple too.
            scene.setSafe({ left: 0, right: 0, top: 64, bottom: 12 }); scene.applyLab('procession', .999);
            const e = projected(scene, p, FINISHED), emid = (e.left + e.right) / 2, efill = (e.right - e.left) / width;
            if (Math.abs(emid - width / 2) > width * .15) bad.push(`procession end not centred: ${emid.toFixed(0)} of ${width}`);
            if (efill < .55) bad.push(`procession end fills only ${(efill * 100).toFixed(1)}% of the width`);
            // The s6.3 watch (the priests come out) frames the finished temple the same way.
            scene.mo = undefined; scene.setSafe({ left: 0, right: 0, top: 66, bottom: 100 }); scene.frame({ quest: 's6.3', instant: true });
            const f = projected(scene, p, FINISHED), fmid = (f.left + f.right) / 2, ffill = (f.right - f.left) / width;
            if (Math.abs(fmid - width / 2) > width * .15) bad.push(`s6.3 watch not centred: ${fmid.toFixed(0)} of ${width}`);
            if (ffill < .55) bad.push(`s6.3 watch fills only ${(ffill * 100).toFixed(1)}% of the width`);
        }
    }
    assert.equal(bad.length, 0, bad.slice(0, 10).join('\n'));
});
