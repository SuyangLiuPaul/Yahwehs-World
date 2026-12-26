import test from 'node:test';
import assert from 'node:assert/strict';
import { tabernacleWorld } from '../../src/games/games/tabernacle/world.ts';
import type { Fig } from '../../src/games/games/ark/world.ts';
import { read } from './helpers.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';

function stripWidth(pts: Fig[]) {
    let width = Infinity;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i]!, b = pts[j]!, dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        const offsets = pts.map(p => ((p.x - a.x) * dz - (p.z - a.z) * dx) / len);
        width = Math.min(width, Math.max(...offsets) - Math.min(...offsets));
    }
    return width;
}
test('people form spaced, varied groups rather than rows, including frozen covering/overflow moments', t => {
    const g = read('src/games/data/tabernacle.json'), all = quests(g);
    let groups = 0, minWidth = Infinity;
    for (const quest of all) {
        const prefix = all.slice(0, all.indexOf(quest) + 1).map(q => ({ quest: q.id, choice: correctChoice(q, g) }));
        for (const moment of [undefined, { kind: 'colour', t: .7 }, { kind: 'overflow', t: .8 }]) {
            const world = tabernacleWorld(prefix, { quest: quest.id, choice: correctChoice(quest, g) }, moment);
            const people = world.figs.filter(f => f.kind === 'person');
            assert.equal(new Set(people.map(f => f.z.toFixed(3))).size, people.length, `${quest.id}: no repeated rows`);
            for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) assert.ok(Math.hypot(people[i]!.x - people[j]!.x, people[i]!.z - people[j]!.z) >= 2.2, `${quest.id}: personal space`);
            const byGroup = Map.groupBy(people, f => f.id);
            for (const h of byGroup.values()) if (h.length >= 3) {
                groups++; minWidth = Math.min(minWidth, stripWidth(h));
                assert.ok(stripWidth(h) > 1, `${quest.id}: any-line collinearity`);
                assert.ok(new Set(h.map(f => f.q)).size > 1, `${quest.id}: facing`);
                assert.ok(new Set(h.map(f => f.pose)).size > 1, `${quest.id}: held poses`);
            }
        }
    }
    const workers = tabernacleWorld([], { quest: 't3.3', choice: {} }).figs.filter(f => f.kind === 'person');
    assert.ok(workers.some(f => f.opts?.carry)); assert.ok(workers.some(f => f.opts?.work));
    assert.equal(workers.length, 8);
    t.diagnostic(`${groups} groups checked; minimum containing strip ${minWidth.toFixed(3)} cubits; t3.3 distinct rows ${new Set(workers.map(f => f.z)).size}, facings ${new Set(workers.map(f => f.q)).size}`);
});
