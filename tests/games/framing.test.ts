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
const { GameScene, ARK_SUBJECTS, ARK_PHONE_SUBJECTS = {} } = await import('../../src/games/scene.ts');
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
        pipeline: { ...p, internal: p, resize() {}, prepare: (r: { update: (a: number, b: number, c: number, d: number) => void }) => r.update(p.viewW, p.viewH, p.snapK, p.dpr) },
        questSubjects: game.id === 'ark' ? ARK_SUBJECTS : TABERNACLE_SUBJECTS,
        canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) },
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
            scene.frame({ quest: id, instant: true }); check(id, portrait && game.id === 'ark' && ARK_PHONE_SUBJECTS[id] ? ARK_PHONE_SUBJECTS[id] as Subject : id === 'a4.2' || id === 'a4.3' ? closeApron(sub, width!) : sub);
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
    /* 2026-12-27: a person is no longer always four cubits on the screen — far from the camera a living thing is drawn larger, up to 2.2 times,
       so that it still reads as a person (Paul, on a phone). What has not changed, and is what this line is for: a figure's own scale never
       stretches a person, and the growth is the same for every person in the picture. */
    const grow = (scene as unknown as { growFor(): number }).growFor();
    assert.ok(grow >= 1 && grow <= 2.2, `growth ${grow}`);
    assert.equal(render('person', .9, 0).y, 4 * grow); assert.equal(render('person', 1.1, 0).y, 4 * grow);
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

/* 2026-12-27: the owner looked at the games on his phone and could not make out the people or the animals. Drawing them larger was half of it;
   the other half is that in the quests whose subject IS the living things the camera comes in on them. These are the quests the player meets
   those in, and the rule must not touch the measuring quests, where the subject is a building a hundred cubits long. */
test('a quest about people is framed on the people, and a measuring quest is not', () => {
    const { scene, p } = harness(ark, 393, 852, 2);
    const safe = { left: 0, right: 0, top: 66 + 310 + 34, bottom: 100 };
    scene.setSafe(safe);
    scene.figs = [{ kind: 'person', x: 10, z: 36 }, { kind: 'person', x: 13, z: 38 }, { kind: 'person', x: 12, z: 37 }, { kind: 'person', x: 40, z: 60 }];
    const personPx = () => 4 * scene.rig.zoom * p.k / p.dpr;
    scene.frame({ quest: 'a1.1', instant: true });
    /* 2026-12-28, the owner's bar: in a quest about the people, a man stands at least an eighth of the screen height. The vertical of this
       view is foreshortened to sqrt(3)/2, so what the eye measures is that share of the raw figure, not the figure. */
    const onScreen = () => personPx() * Math.sqrt(3) / 2;
    assert.ok(onScreen() >= 852 / 8, `a person in a1.1 stands ${Math.round(onScreen())} px of 852, under an eighth of the screen`);
    assert.ok(personPx() < 150, `a person in a1.1 is ${Math.round(personPx())} px high, past what the quest's own ground can hold`);
    // the company the camera was aimed at stands inside the safe rectangle, not under the verse card and not off the screen
    const r = projected(scene, p, [9, 35, 14, 39, 4, 0]);
    assert.ok(r.top >= safe.top - 4 && r.bottom <= 852 - safe.bottom + 4 && r.left >= -4 && r.right <= 397, JSON.stringify(r));
    scene.frame({ quest: 'a1.2', instant: true });   // "mark out the length and breadth": three hundred cubits, and it stays that
    assert.ok(personPx() < 40, `a person in the measuring quest is ${Math.round(personPx())} px high`);
    /* Noah's household walks into the ark as the words are taken: when the last of them is inside there is nobody left to look at. The camera
       must hold the frame the quest opened with, not jump back across the plain (found in review, 2026-12-27). */
    scene.frame({ quest: 'a1.1', instant: true });   // back to the company's quest
    const heldZoom = scene.rig.zoom;
    scene.figs = [];                                  // and now they have all gone in
    scene.frame({ quest: 'a1.1', instant: true });
    assert.equal(scene.rig.zoom, heldZoom, 'the frame is held when the company has gone in');
    /* 2026-12-28: a company that has walked off the quest's own ground may now draw the camera after it — that is how a6.3 stopped showing
       bare grass while Noah's household gathered at the altar fifty cubits away. It must not do so here. This quest names the timber, the
       timber has not moved, and two men on their way to the door are not a reason to leave it: the camera stays where it was and keeps the
       close frame. The follow only takes effect where nothing else holds the frame. */
    const heldAt = { x: scene.rig.target.x, z: scene.rig.target.z };
    scene.figs = [{ kind: 'person', x: 86, z: 26 }, { kind: 'person', x: 88, z: 27 }];
    scene.frame({ quest: 'a1.1', instant: true });
    assert.equal(scene.rig.zoom, heldZoom, 'the company walking to the door is still framed close');
    /* It settles back on the timber the quest names, twelve cubits from where the company stood; the door is eighty cubits away, so a
       camera that had gone after the two of them would show here as a move of that order. */
    const moved = Math.hypot(scene.rig.target.x - heldAt.x, scene.rig.target.z - heldAt.z);
    assert.ok(moved < 15, `the camera followed two walkers ${Math.round(moved)} cubits across the plain and left the timber`);
    // a quest that never had a company of its own keeps its fitted frame
    const fresh = harness(ark, 393, 852, 2); fresh.scene.setSafe(safe); fresh.scene.figs = [{ kind: 'person', x: 30, z: 40 }];
    fresh.scene.frame({ quest: 'a4.2', instant: true });
    assert.ok(4 * fresh.scene.rig.zoom * fresh.p.k / fresh.p.dpr < 40, 'one figure alone is not a company');
});
test('W13: on a phone the pairs (a4.2) and the clean herds (a4.3) each fill the room the verse card leaves, whole, in two frames', async () => {
    const { arkWorld } = await import('../../src/games/games/ark/world.ts'), { animalBoxes, turn } = await import('../../src/games/engine/figures.ts'), { quests, correctChoice } = await import('../../src/games/core/state.ts');
    const all = quests(ark), seen: string[] = [];
    for (const [width, height] of [[380, 714], [375, 667], [430, 932]] as const) {
        const { scene, p } = harness(ark, width, height, 1.75);
        scene.setSafe({ left: 0, right: 0, top: 334, bottom: 106 });
        for (const [id, herds] of [['a4.2', ['waiting']], ['a4.3', ['meadow', 'clean']]] as const) {
            const i = all.findIndex(q => q.id === id), w = arkWorld(all.slice(0, i).map(q => ({ quest: q.id, choice: correctChoice(q, ark) })), { quest: id, choice: correctChoice(all[i]!, ark) });
            scene.frame({ quest: id, instant: true }); const long: number[] = [];
            for (const f of w.figs.filter(f => herds.includes(f.herd as never))) {
                const b = turn(animalBoxes(f.kind, 0, false), f.q ?? 0), k = f.scale ?? 1, lo = (n: number) => Math.min(...b.map(x => x[n] as number)) * k, hi = (n: number) => Math.max(...b.map(x => (x[n] as number) + (x[n + 3] as number))) * k;
                const r = projected(scene, p, [f.x + lo(0), f.z + lo(2), f.x + hi(0), f.z + hi(2), hi(1)]);
                assert.ok(r.left >= 0 && r.right <= width && r.top >= 334 && r.bottom <= height - 106, `${width}x${height} ${id}: the ${f.kind} at ${f.x.toFixed(0)}, ${f.z.toFixed(0)} is whole and clear of the cards: ${JSON.stringify(r)}`);
                if (f.kind === 'sheep') long.push(r.right - r.left);
            }
            assert.ok(Math.min(...long) >= 13, `${width}x${height} ${id}: a sheep is ${Math.min(...long).toFixed(0)} px across`);
            seen.push([scene.rig.target.x, scene.rig.target.z].map(n => n.toFixed(0)).join());
        }
        assert.notEqual(seen.at(-1), seen.at(-2), 'the two quests have two frames');
    }
});
