import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Cards, GameDef } from '../../src/games/core/contracts.ts';
import { initial, reduce, quests, correctChoice, replay } from '../../src/games/core/state.ts';
import { freshSave, load, save, MAX_SAVE_BYTES, SAVE_KEY } from '../../src/games/core/save.ts';
import { tabernacleWorld, QUEST_ORDER, TABERNACLE_SUBJECTS } from '../../src/games/games/tabernacle/world.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';
import { EXPLICIT_RAMPS } from '../../src/games/engine/look.ts';
import { fitZoom, targetFor, CameraRig } from '../../src/games/engine/camera.ts';
import { Vector3 } from 'three';
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const g = read('src/games/data/tabernacle.json') as GameDef, cards = read('public/data/games/tabernacle-cards.json') as Cards;
const all = quests(g), full = all.map(q => ({ quest: q.id, choice: correctChoice(q, g) }));
const at = (id: string) => { const i = all.findIndex(q => q.id === id); return tabernacleWorld(full.slice(0, i), full[i]); };

for (const ed of ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'] as const) {
    test(`P2b ${ed}: all 17 quests complete from actual card takes, and every saved prefix resumes identically`, async () => {
        let state = reduce(g, initial(g), { type: 'start' }).state;
        const values = new Map<string, string>(), db = { get: async (k: string) => values.get(k) ?? null, set: async (k: string, v: string) => { values.set(k, v); } };
        for (const q of all) {
            assert.equal(all[state.at]!.id, q.id);
            for (const c of cards[q.id]![ed]) for (const t of c.takes) state = reduce(g, state, { type: 'take', take: t, slot: t.slot }).state;
            state = reduce(g, state, { type: 'check' }).state;
            assert.equal(state.at, all.indexOf(q) + 1, q.id);
            const snapshot = freshSave(); snapshot.games.tabernacle = state.progress;
            await save(db, snapshot); const restored = replay(g, (await load(db)).games.tabernacle!);
            assert.equal(restored.at, state.at);
            assert.deepEqual(tabernacleWorld(restored.progress.replay), tabernacleWorld(state.progress.replay));
            assert.ok(Buffer.byteLength(values.get(SAVE_KEY)!) < MAX_SAVE_BYTES);
            assert.doesNotMatch(JSON.stringify([q, cards[q.id]![ed]]), /TODO[_-]CONTENT/);
            if (state.phase === 'reveal') state = reduce(g, state, { type: 'next' }).state;
        }
        assert.equal(state.phase, 'finished');
        assert.deepEqual(state.progress.replay.map(e => e.quest), QUEST_ORDER);
        assert.ok(cards.final![ed].every(c => c.takes.length === 0 && c.text.length > 20));
    });
}

test('P2b: measured frame, coverings, furnishings, gate and court are real parts with exact counts', () => {
    const w = at('t5.5');
    assert.deepEqual(w.counts, { boards: 48, sockets: 96, bars: 15, curtains: 10, goatCurtains: 11, clasps: 50, posts: 60, veilPosts: 4, screenPosts: 5, lamps: 7 });
    assert.deepEqual(w.pieces.map(p => p.kind).sort(), ['altar', 'ark', 'incense', 'lampstand', 'table']);
    assert.ok(w.water.length > 0);
    const posts = [...w.structure, ...w.near].filter(b => b[6] === 'bronze' && b[3] === .44);
    assert.equal(posts.length, 60);
    assert.equal(new Set(posts.map(b => `${b[0]},${b[2]}`)).size, 60, 'no doubled corner posts');
    for (const q of all) {
        const scene = at(q.id);
        assert.ok(scene.props.length > 150, q.id);
        for (const b of [...scene.structure, ...scene.near, ...scene.props]) {
            assert.ok(b.slice(0, 6).every(Number.isFinite), `${q.id}: finite`);
            assert.ok(b[3] > 0 && b[4] > 0 && b[5] > 0, `${q.id}: positive extents`);
            { const name = b[6].split(/[@#]/)[0]!; assert.ok(name in PALETTE || name in EXPLICIT_RAMPS, `${q.id}: ${b[6]}`); }   // B4R4 item 9: the inside linen is a ramp given tone by tone (look.ts)
        }
    }
});

test('P2b: partial counts build progressively; wrong measures and chosen placements remain visible', () => {
    const i = all.findIndex(q => q.id === 't2.2');
    assert.deepEqual([0, 1, 20, 40, 48].map(count => tabernacleWorld(full.slice(0, i), { quest: 't2.2', choice: { count } }).counts.boards), [0, 1, 20, 40, 48]);
    const j = all.findIndex(q => q.id === 't4.1');
    const wrong = tabernacleWorld(full.slice(0, j), { quest: 't4.1', choice: { dims: { length: 5, width: 1.5, height: 3 } } });
    assert.deepEqual(wrong.pieces.find(p => p.kind === 'ark')!.scale, [2, 2, 1]);
    const custom = structuredClone(full); custom.find(e => e.quest === 't5.1')!.choice.x = 24;
    assert.equal(tabernacleWorld(custom).pieces.find(p => p.kind === 'altar')!.x, 24);
});

test('P2b: all five moments change geometry and the lamps shot omits the space behind the closed veil', () => {
    for (const [quest, kind] of [['t1.2', 'overflow'], ['t2.2', 'bars'], ['t3.3', 'colour'], ['t4.5', 'lamps'], ['t5.5', 'court']]) {
        const n = all.findIndex(q => q.id === quest), prefix = full.slice(0, n + 1);
        const a = tabernacleWorld(prefix, undefined, { kind: kind!, t: .05 }), b = tabernacleWorld(prefix, undefined, { kind: kind!, t: .95 });
        assert.notDeepEqual(a, b, kind);
        if (kind === 'lamps') {
            assert.equal(b.flames.filter(f => f.x < 0 && f.z > -20).length, 7);
            assert.ok(b.pieces.every(p => p.x > -20));
            assert.ok(b.structure.every(box => box[0] >= -20.2));
            assert.ok(b.structure.some(box => box[0] === -20.03), 'closed veil remains');
        }
    }
    for (const q of all) {
        const w = at(q.id);
        assert.ok(w.flames.every(f => f.x > -20 || f.z < -5 || f.z > 5), q.id);
        if (q.id !== 't5.5') assert.ok(!w.flames.some(f => f.big), 'altar flame starts at t5.5 only');
    }
});

test('P2b: all subject corners fit at the actual ladder, FOV and three reader viewports', () => {
    for (const [width, height, dpr, safe] of [[375, 812, 3, [0, 420, 0, 100]], [768, 1024, 2, [410, 76, 0, 110]], [1440, 900, 1, [430, 76, 0, 110]]] as const) {
        // Same resolution selection and projection as the renderer, including its 2-texel border.
        let k = 2; while ((Math.ceil(width * dpr / k) + 4) * (Math.ceil(height * dpr / k) + 4) > (width < 768 ? 200000 : 250000)) k++;
        const f = dpr / k, [left, top, right, bottom] = safe, sw = (width - left - right) * f, sh = (height - top - bottom) * f;
        const ex = (left - right) / 2 * f, ey = (bottom - top) / 2 * f;
        for (const [id, s] of Object.entries(TABERNACLE_SUBJECTS)) {
            const box = s.slice(0, 4) as [number, number, number, number], yaw = Math.PI / 4, zoom = fitZoom(box, s[4], yaw, sw, sh);
            const target = targetFor(box, s[4], yaw, zoom, ex, ey), rig = new CameraRig(g.world.bounds);
            rig.frame(target, zoom, yaw); rig.update(Math.ceil(width * f) + 4, Math.ceil(height * f) + 4, k, dpr);
            for (let n = 0; n < 8; n++) {
                const v = new Vector3(n & 1 ? s[2] : s[0], n & 4 ? s[4] : 0, n & 2 ? s[3] : s[1]).project(rig.camera);
                const px = (v.x + 1) / 2 * (Math.ceil(width * f) + 4) / f, py = (1 - v.y) / 2 * (Math.ceil(height * f) + 4) / f;
                assert.ok(px >= left - 5 && px <= width - right + 5 && py >= top - 5 && py <= height - bottom + 5, `${width} ${id}: ${px},${py}`);
            }
        }
    }
});
