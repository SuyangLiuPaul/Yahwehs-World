import test from 'node:test';
import assert from 'node:assert/strict';
import { herdSpots } from '../../src/games/engine/props.ts';
import { tabernacleWorld } from '../../src/games/games/tabernacle/world.ts';
import { arkWorld, type Fig } from '../../src/games/games/ark/world.ts';
import { ark } from './helpers.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';

const spread = (pts: { x: number; z: number }[]) => {
    // Largest distance of any point from the best-fit line through the first and farthest point: a row has ~0.
    const a = pts[0]!, b = pts.reduce((m, p) => Math.hypot(p.x - a.x, p.z - a.z) > Math.hypot(m.x - a.x, m.z - a.z) ? p : m, a);
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
    return Math.max(...pts.map(p => Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / len));
};
test('a herd is a loose cluster: spaced apart, off a straight line, facing more than one way', () => {
    for (const seed of [41, 53, 67, 91]) {
        const h = herdSpots(7, 0, 0, 8, seed, 3.2);
        for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) assert.ok(Math.hypot(h[i]!.x - h[j]!.x, h[i]!.z - h[j]!.z) >= 2.2, 'animals do not stand inside each other');
        assert.ok(spread(h) > 2, `seed ${seed} is not a single-file line`);
        assert.ok(new Set(h.map(s => s.q)).size >= 2, 'not all facing one way');
        assert.deepEqual(h, herdSpots(7, 0, 0, 8, seed, 3.2), 'deterministic');
    }
});
test('the tabernacle camp has loose herds of mixed kinds, not one evenly spaced row', () => {
    const w = tabernacleWorld([]);
    const animals = w.figs.filter(f => f.kind !== 'person');
    assert.ok(new Set(animals.map(f => f.kind)).size >= 4, 'sheep, goats, donkeys and cattle');
    const flock = animals.filter(f => f.kind === 'sheep' || f.kind === 'goat');
    assert.ok(spread(flock) > 2);
    assert.ok(new Set(animals.map(f => f.q ?? 0)).size >= 2);
    assert.ok(new Set(animals.map(f => f.z.toFixed(1))).size === animals.length, 'no two animals share a row');
});

// Minimum width of a containing strip, over every pair's normal (includes every convex-hull edge).
// Width > 1 proves there is NO line within .5 tile of every point, including diagonal rows.
function stripWidth(pts: { x: number; z: number }[]) {
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i]!, b = pts[j]!, dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        if (!len) continue;
        const offsets = pts.map(p => ((p.x - a.x) * dz - (p.z - a.z) * dx) / len);
        best = Math.min(best, Math.max(...offsets) - Math.min(...offsets));
    }
    return best;
}
test('the herd scan rejects horizontal, diagonal and near-collinear clone rows', () => {
    for (const pts of [[{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }], [{ x: 0, z: 0 }, { x: 1, z: 1.2 }, { x: 2, z: 2 }]]) assert.ok(stripWidth(pts) <= 1);
});
test('every camp herd and ark waiting/clean herd has varied scale, facing and held pose; groups of 3+ cannot fit within .5 tile of any line', t => {
    let groups = 0, clusters = 0, minimumWidth = Infinity;
    const check = (tag: string, figs: Fig[]) => {
        const herds = Map.groupBy(figs.filter(f => f.herd), f => f.herd!);
        assert.ok(herds.size, `${tag}: explicit herd membership`);
        for (const [id, h] of herds) {
            groups++;
            assert.ok(new Set(h.map(f => f.q)).size > 1, `${tag}/${id}: varied facing`);
            assert.ok(new Set(h.map(f => f.pose)).size > 1, `${tag}/${id}: varied held poses`);
            assert.ok(new Set(h.map(f => f.scale)).size > 1, `${tag}/${id}: varied sizes`);
            assert.ok(h.every(f => f.scale! >= .9 && f.scale! <= 1.1));
            // Any two points define a line: pairs retain their counts and are checked for variation.
            if (h.length < 3) continue;
            clusters++;
            const width = stripWidth(h); minimumWidth = Math.min(minimumWidth, width);
            assert.ok(width > 1, `${tag}/${id}: minimum strip width ${width}`);
        }
    };
    for (const quest of ['t1.1', 't2.2', 't3.3', 't5.5']) check(quest, tabernacleWorld([], { quest, choice: {} }).figs);
    const all = quests(ark), idx = all.findIndex(q => q.id === 'a4.3'), replay = all.slice(0, idx).map(q => ({ quest: q.id, choice: correctChoice(q, ark) }));
    check('a4.3', arkWorld(replay, { quest: 'a4.3', choice: correctChoice(all[idx]!, ark) }).figs);
    t.diagnostic(`${groups} herds; ${clusters} clusters of 3+; minimum strip width ${minimumWidth.toFixed(3)} tiles`);
});
