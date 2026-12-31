import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import type { Box } from '../../src/games/core/contracts.ts';
registerHooks({ load(url, context, next) {
    if (url.includes('/src/games/') && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }) as string, shortCircuit: true };
    return next(url, context);
} });
const { PALETTE } = await import('../../src/games/engine/palette.ts');
const { arkWorld } = await import('../../src/games/games/ark/world.ts');
const { tabernacleWorld } = await import('../../src/games/games/tabernacle/world.ts');
const { templeWorld } = await import('../../src/games/games/temple/world.ts');
const { ZOOMS, USER_MIN_ZOOM, CameraRig } = await import('../../src/games/engine/camera.ts');

/* 2026-12-27, Paul, pinched out on his phone: zoom out 外面就是一片地了 — beyond the site there was one flat field. */
const worlds = () => [
    { id: 'ark', w: arkWorld([], { quest: 'a1.1', choice: {} }) as { props: Box[]; country?: Box[] } },
    { id: 'tabernacle', w: tabernacleWorld([], { quest: 't1.2', choice: {} }, undefined, { near: { x: 1, z: 1 } }) as { props: Box[]; country?: Box[] } },
    { id: 'temple', w: templeWorld([], { quest: 's1.2', choice: {} }, undefined, { dark: false, near: { x: 1, z: 1 } }) as { props: Box[]; country?: Box[] } },
];
test('every game has country beyond its site, in all four quarters of the picture and in sound palette tones', () => {
    for (const { id, w } of worlds()) {
        /* The camera looks from +x and +z: (x - z) runs across the picture and (x + z) into it, so the far and near edges of the view
           are where x + z is large, and country laid out only in a square of world coordinates leaves them bare. */
        /* The country is kept apart from the props: nobody walks in it, no tap may take it, and the scene draws it in a mesh of its
           own that is built once (2026-12-27). */
        const out = (w.country ?? []).filter(b => Math.abs(b[0]) > 110 || Math.abs(b[2]) > 110);
        assert.ok(out.length > 250 && (w.country ?? []).length > w.props.length / 4, `${id}: the country is in w.country, not in the props`);
        assert.ok(out.length > 250, `${id}: ${out.length} boxes outside the site`);
        const quarters = [0, 0, 0, 0];
        for (const b of out) { const u = b[0] - b[2], v = b[0] + b[2]; quarters[v < -180 ? 0 : v > 180 ? 1 : u < 0 ? 2 : 3]!++; }
        for (let q = 0; q < 4; q++) assert.ok(quarters[q]! > 20, `${id}: quarter ${q} of the picture holds only ${quarters[q]} boxes`);
        for (const b of [...w.props, ...(w.country ?? [])]) assert.ok(b[6].split('@')[0]! in PALETTE, `${id}: ${b[6]}`);
        const tall = out.filter(b => b[1] + b[4] > 14);   // a hill is a stack of steps: what matters is how high the top one stands
        assert.ok(tall.length > 20, `${id}: the land beyond rises — ${tall.length} boxes over fourteen cubits`);
    }
});
test('the country is scenery only: it never reaches the ground the quests are played on', () => {
    const site: Record<string, [number, number, number, number]> = { ark: [-180, -50, 180, 70], tabernacle: [-86, -64, 86, 64], temple: [-96, -84, 116, 84] };
    for (const { id, w } of worlds()) {
        const [x0, z0, x1, z1] = site[id]!;
        const rings = (w.country ?? []).filter(b => b[6].includes('@2'));   // the palest step belongs to the far country alone
        for (const b of rings) assert.ok(b[0] + b[3] < x0 || b[0] > x1 || b[2] + b[5] < z0 || b[2] > z1, `${id}: far scenery at ${b[0]},${b[2]} stands on the playing ground`);
        assert.ok(rings.length > 30, `${id}: ${rings.length} boxes in the palest step`);
    }
});
test('the player cannot pinch out past the country, however often they pinch', () => {
    assert.equal(USER_MIN_ZOOM, .75);
    assert.ok(ZOOMS.every((z, i) => i === 0 || z > ZOOMS[i - 1]!));
    const rig = new CameraRig();
    for (let i = 0; i < 20; i++) rig.stepZoom(-1);
    assert.equal(rig.zoom, USER_MIN_ZOOM, 'twenty pinches out stop at the widest step that still shows a filled picture');
    rig.stepZoom(1); assert.ok(rig.zoom > USER_MIN_ZOOM, 'and pinching in still works from there');
});

/* 2026-12-28: the waters covered the mountains, so nothing of the country may stand out of the flood. */
test('the country goes under the flood', () => {
    const dry = arkWorld([], { quest: 'a5.2', choice: {} }) as { country?: Box[]; flood: number };
    assert.ok((dry.country ?? []).length > 100, 'the country stands on a dry day');
    for (const t of [.2, .4, .5, .6, .8]) {
        const w = arkWorld([], { quest: 'a5.2', choice: {} }, { kind: 'flood', t }) as { country?: Box[]; flood: number };
        assert.ok(w.flood > 1, `the water is up at ${t}`);
        assert.equal((w.country ?? []).length, 0, `nothing of the country stands in the flood at ${t}`);
    }
});

