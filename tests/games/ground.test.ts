import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { ark } from './helpers.ts';

// The scene's own camera arithmetic, without a DOM, WebGL or a debug camera.
registerHooks({ load(url, context, next) {
    if (url.includes('/src/games/') && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }), shortCircuit: true };
    return next(url, context);
} });
const { GameScene, ARK_SUBJECTS } = await import('../../src/games/scene.ts');
const { CameraRig, lookFrame } = await import('../../src/games/engine/camera.ts');
const { TABERNACLE_SUBJECTS } = await import('../../src/games/games/tabernacle/world.ts');
const { TEMPLE_SUBJECTS } = await import('../../src/games/games/temple/world.ts');
const { read } = await import('./helpers.ts');

function harness(width: number, height: number, dpr: number) {
    const p = lookFrame(width, height, dpr, false);
    const scene: any = Object.create(GameScene.prototype);
    Object.assign(scene, { game: ark, rig: new CameraRig(ark.world.bounds), cssW: width, cssH: height,
        safe: { left: 0, right: 0, top: 64, bottom: 80 }, hooks: { reduced: () => false, sound() {} },
        pipeline: { ...p, internal: p, resize() {} }, questSubjects: ARK_SUBJECTS,
        canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height, right: width, bottom: height }) },
        fx: { set() {} }, requestRender() {}, recompute() {} });
    scene.rig.update(p.viewW, p.viewH, p.snapK, p.dpr);
    return scene;
}
/* Step B: a finger pushes a thing about the ground, so the scene must read a world point back out of a screen point. If this is wrong by even a
   little, what the player sets down lands somewhere other than under their finger. The two must be each other's inverse, at every zoom and from
   every quarter the camera can look from. */
test('the ground under a finger is the exact point that projects to it, at every zoom and quarter', () => {
    const scene = harness(393, 852, 2);
    for (const zoom of [0.75, 1, 2, 4, 11.666666666666666]) {
        for (const yaw of [Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4]) {
            scene.rig.zoom = zoom; scene.rig.yaw = yaw; scene.rig.target.set(12, 0, -7); scene.rig.update(scene.pipeline.viewW, scene.pipeline.viewH, scene.pipeline.snapK, scene.pipeline.dpr);
            for (const [x, y, z] of [[0, 0, 0], [30, 0, 18], [-44, 0, 25], [7, 6, -13]] as [number, number, number][]) {
                const p = scene.project(x, y, z);
                const back = scene.groundAt(p.x, p.y, y);
                assert.ok(back, `no ground under ${p.x},${p.y}`);
                assert.ok(Math.hypot(back.x - x, back.z - z) < 0.02, `zoom ${zoom} yaw ${Math.round(yaw * 180 / Math.PI)}: ${x},${z} came back as ${back.x.toFixed(2)},${back.z.toFixed(2)}`);
            }
        }
    }
});
test('a finger an inch to the right lands further east, not nearer or at random', () => {
    const scene = harness(393, 852, 2);
    scene.rig.zoom = 2; scene.rig.yaw = Math.PI / 4; scene.rig.target.set(0, 0, 0);
    scene.rig.update(scene.pipeline.viewW, scene.pipeline.viewH, scene.pipeline.snapK, scene.pipeline.dpr);
    const a = scene.groundAt(180, 500)!, b = scene.groundAt(260, 500)!;
    assert.ok(b.x > a.x && b.z < a.z, `a finger moved right went ${(b.x - a.x).toFixed(1)} east and ${(a.z - b.z).toFixed(1)} north`);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 80 / (scene.pipeline.k / scene.pipeline.dpr) / 2) < 1, 'eighty pixels is the width of the ground it covers at this zoom');
});

/* Step B: a thing that is set in its place must start where the camera is looking, or the first press of an arrow — or a finger reaching for
   it — finds nothing there. (The altar of Genesis 8:20 was drawn 56 cubits east of where the arrows thought it stood, so pressing "east" once
   threw it across the plain and off the screen.) */
test('every quest that sets a thing in its place starts it inside the frame that quest is given', () => {
    const subjects: Record<string, Record<string, number[]>> = { ark: ARK_SUBJECTS, tabernacle: TABERNACLE_SUBJECTS, temple: TEMPLE_SUBJECTS };
    let checked = 0;
    for (const id of ['ark', 'tabernacle', 'temple']) {
        const game: any = id === 'ark' ? ark : read(`src/games/data/${id}.json`);
        for (const stage of game.stages) for (const quest of stage.quests) {
            if (quest.mech !== 'place' || !quest.expect.zone) continue;
            const zone = game.zones[quest.expect.zone];
            const x = quest.start?.x ?? (zone.rect[0] + zone.rect[2]) / 2, z = quest.start?.z ?? (zone.rect[1] + zone.rect[3]) / 2;
            assert.ok(x >= zone.rect[0] && x <= zone.rect[2] && z >= zone.rect[1] && z <= zone.rect[3], `${id} ${quest.id} starts outside its own zone`);
            const sub = subjects[id]![quest.id];
            if (!sub) continue;   // a quest framed on a moment of its own rather than a box
            checked++;
            assert.ok(x >= sub[0]! - 2 && x <= sub[2]! + 2 && z >= sub[1]! - 2 && z <= sub[3]! + 2,
                `${id} ${quest.id} starts at ${x},${z}, outside the box the camera frames (${sub.slice(0, 4).join(', ')})`);
        }
    }
    assert.ok(checked >= 8, `only ${checked} placing quests were checked`);
});
