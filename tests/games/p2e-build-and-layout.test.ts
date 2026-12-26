import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameDef, Take } from '../../src/games/core/contracts.ts';
import { initial, reduce, quests, handleSlots } from '../../src/games/core/state.ts';
import { layoutHandles, type Box } from '../../src/games/engine/handle-layout.ts';
import { trapIndex } from '../../src/games/ui/focus-trap.ts';
import { read } from './helpers.ts';

/** Mirrors main.ts take(): numbers aim at the open handle; after a correct value lands the aim moves to the next unfilled one. */
function playAllTakes(g: GameDef, edition: 'bsb-yhwh' | 'cuvs-yhwh' | 'cuvs-yhwh-tr' | 'rst-yhwh', questId: string) {
    let s = reduce(g, initial(g), { type: 'start' }).state;
    const all = quests(g);
    // fast-forward through the earlier quests with their correct answers
    for (const q of all) {
        if (q.id === questId) break;
        if (s.phase === 'reveal') s = reduce(g, s, { type: 'next' }).state;
        s = reduce(g, { ...s, phase: 'playing' }, { type: 'choose', choice: correct(q, g) }).state;
        s = reduce(g, s, { type: 'check' }).state;
    }
    if (s.phase === 'reveal') s = reduce(g, s, { type: 'next' }).state;
    const q = all[s.at]!;
    assert.equal(q.id, questId);
    const slots = handleSlots(q);
    let slot = '';
    for (const t of q.takes[edition] as Take[]) {
        const aimed = typeof t.value === 'number' && slots.includes(t.slot), target = aimed ? slot || slots[0]! : t.slot;
        s = reduce(g, s, { type: 'take', take: t, slot: target }).state;
        if (aimed && t.value === q.expect.dims![target]) slot = slots.find(k => s.choice.dims?.[k] !== q.expect.dims![k]) ?? target;
        else if (aimed) slot = target;
    }
    return { q, before: s, after: reduce(g, s, { type: 'check' }).state };
}
import { correctChoice } from '../../src/games/core/state.ts';
const correct = correctChoice;

for (const id of ['tabernacle', 'ark'] as const) {
    test(`${id}: after all of its takes, one Build advances every quest that has takes (all four editions)`, () => {
        const g = read(`src/games/data/${id}.json`) as GameDef;
        let n = 0;
        for (const q of quests(g)) {
            if (q.mech === 'watch' || !q.takes['bsb-yhwh'].length) continue;
            for (const ed of ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'] as const) {
                const { before, after } = playAllTakes(g, ed, q.id);
                assert.equal(after.at, before.at + 1, `${id}/${q.id}/${ed}: Build advanced`);
                assert.equal(after.misses, 0, `${id}/${q.id}/${ed}: no miss`);
                n++;
            }
        }
        assert.ok(n > 10);
    });
}
test('a miss from Build with a take still unread never advances and counts one miss', () => {
    const g = read('src/games/data/tabernacle.json') as GameDef, q = quests(g).find(x => x.id === 't3.1')!;
    let s = initial(g); s = reduce(g, s, { type: 'start' }).state;
    for (const p of quests(g)) { if (p.id === q.id) break; if (s.phase === 'reveal') s = reduce(g, s, { type: 'next' }).state; s = reduce(g, s, { type: 'choose', choice: correctChoice(p, g) }).state; s = reduce(g, s, { type: 'check' }).state; }
    if (s.phase === 'reveal') s = reduce(g, s, { type: 'next' }).state;
    const miss = reduce(g, s, { type: 'check' }).state;
    assert.equal(miss.at, s.at); assert.equal(miss.misses, 1);
});

const view = { width: 375, height: 667 };
const overlap = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
test('handle layout: none covers a control or another handle, in a crowded phone view', () => {
    const card: Box = { left: 8, top: 330, right: 367, bottom: 560 }, roll: Box = { left: 160, top: 560, right: 216, bottom: 588 }, actions: Box = { left: 8, top: 600, right: 367, bottom: 659 }, top: Box = { left: 8, top: 8, right: 367, bottom: 52 };
    const obstacles = [card, roll, actions, top];
    // three handles all wanting the same spot, one under the roll tab, one under the card
    const want = [{ x: 190, y: 580, w: 120, h: 36 }, { x: 190, y: 580, w: 110, h: 36 }, { x: 200, y: 420, w: 100, h: 36 }, { x: 190, y: 300, w: 120, h: 36 }];
    const out = layoutHandles(want, obstacles, view);
    const boxes = out.map((p, i) => ({ left: p.x - want[i]!.w / 2, top: p.y - want[i]!.h / 2, right: p.x + want[i]!.w / 2, bottom: p.y + want[i]!.h / 2 }));
    boxes.forEach((b, i) => {
        assert.ok(out[i]!.free, `handle ${i} found a place`);
        assert.ok(b.left >= 0 && b.right <= view.width && b.top >= 0 && b.bottom <= view.height);
        for (const o of obstacles) assert.ok(!overlap(b, o), `handle ${i} clear of an obstacle`);
        for (let j = i + 1; j < boxes.length; j++) assert.ok(!overlap(b, boxes[j]!), `handles ${i}/${j} apart`);
    });
});
test('handle layout keeps a free handle exactly where the scene put it', () => {
    const [p] = layoutHandles([{ x: 100, y: 200, w: 80, h: 36 }], [{ left: 0, top: 400, right: 375, bottom: 667 }], view);
    assert.deepEqual([p!.x, p!.y, p!.free], [100, 200, true]);
});
test('focus trap wraps at both ends and recovers when focus is outside', () => {
    assert.equal(trapIndex(4, 3, false), 0); assert.equal(trapIndex(4, 0, true), 3);
    assert.equal(trapIndex(4, 1, false), 2); assert.equal(trapIndex(4, 2, true), 1);
    assert.equal(trapIndex(4, -1, false), 0); assert.equal(trapIndex(4, -1, true), 3); assert.equal(trapIndex(0, -1, false), -1);
});
