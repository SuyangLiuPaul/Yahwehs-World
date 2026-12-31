import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, reduce, quests, correctChoice, replay } from '../../src/games/core/state.ts';
import { ark, fixture, perfect } from './helpers.ts';
import { arkBuild } from '../../src/games/games/ark/parts.ts';
import { arkWorld } from '../../src/games/games/ark/world.ts';
test('scripted Ark Take → Build → Reveal run builds 300 × 50 × 30, 3 decks, door, roof opening', () => { let s = reduce(ark, initial(ark), { type: 'start' }).state; let reveals = 0; for (const q of quests(ark)) {
    for (const take of q.takes['bsb-yhwh']) {
        s = reduce(ark, s, { type: 'take', take, slot: take.slot }).state;
    }
    s = reduce(ark, s, { type: 'check' }).state;
    assert.equal(s.at, quests(ark).indexOf(q) + 1);
    if (s.phase === 'reveal') {
        reveals++;
        s = reduce(ark, s, { type: 'next' }).state;
    }
} assert.equal(s.phase, 'finished'); assert.equal(reveals, ark.stages.length); const b = arkBuild(s.progress.replay); assert.deepEqual([b.length, b.width, b.height, b.decks, b.door, b.roof, b.opening], [300, 50, 30, 3, true, true, 1]); assert.equal(Math.max(...b.boxes.map(box => box[1] + box[4])), 30);
    const hull = b.boxes.filter(box => box[2] < 25);
    assert.equal(Math.max(...hull.map(box => box[0] + box[3])) - Math.min(...hull.map(box => box[0])), 300);
    assert.equal(Math.max(...hull.map(box => box[2] + box[5])) - Math.min(...hull.map(box => box[2])), 50); });
/* The door frame grew on 27 Dec so that the opening could be seen for what it is. The hull may not grow with it: a door set at either end of
   the side it is allowed must still leave the ark 300 cubits long (Gen 6:15), and the frame stands in the plane of the planking. */
test('the ark is 300 cubits long with the door at either end of its side, and its household is eight', () => {
    let st = reduce(ark, initial(ark), { type: 'start' }).state;   // play as far as the door quest, then set the door at each end
    for (let guard = 0; quests(ark)[st.at]!.id !== 'a3.1' && guard < 100; guard++) {
        if (st.phase === 'reveal') { st = reduce(ark, st, { type: 'next' }).state; continue; }
        const q = quests(ark)[st.at]!;
        st = reduce(ark, st, { type: 'choose', choice: correctChoice(q, ark) }).state;
        st = reduce(ark, st, { type: 'check' }).state;
    }
    assert.equal(quests(ark)[st.at]!.id, 'a3.1');
    for (const x of [-85, 145, 0]) {
        const b = arkBuild(st.progress.replay, { quest: 'a3.1', choice: { x, z: 25 } });
        const hull = b.boxes.filter(box => box[2] < 25);
        assert.equal(Math.round(Math.max(...hull.map(b => b[0] + b[3])) - Math.min(...hull.map(b => b[0]))), 300, `door at x ${x}`);
        assert.equal(Math.round(Math.max(...hull.map(b => b[2] + b[5])) - Math.min(...hull.map(b => b[2]))), 50, `door at x ${x}`);
        const w = arkWorld(st.progress.replay, { quest: 'a3.1', choice: { x, z: 25 } });
        assert.equal(w.figs.filter(f => f.kind === 'person').length, 8, `Noah, his wife, his three sons and their wives: eight (Gen 7:13), door at x ${x}`);
    }
});
test('all seven actions plus watch finish through the same reducer for each game id', () => { for (const id of ['ark', 'tabernacle', 'temple'] as const) {
    const g = fixture();
    g.id = id;
    assert.equal(perfect(g).phase, 'finished');
} });
test('wrong Takes visibly build the wrong dimensions; Undo is one event; the hint may be asked for at any time (2026-12-26)', () => { let s = reduce(ark, initial(ark), { type: 'start' }).state; s = { ...s, at: 1 }; const fifty = quests(ark)[1]!.takes['bsb-yhwh'][1]!; s = reduce(ark, s, { type: 'take', take: fifty, slot: 'length' }).state; s = reduce(ark, s, { type: 'take', take: fifty, slot: 'width' }).state; assert.equal(arkBuild([], { quest: 'a1.2', choice: s.choice }).length, 50); assert.equal(reduce(ark, s, { type: 'hint' }).state.hinted, true); s = reduce(ark, s, { type: 'check' }).state; assert.equal(s.misses, 1); s = reduce(ark, s, { type: 'check' }).state; s = reduce(ark, s, { type: 'hint' }).state; assert.equal(s.hinted, true); assert.equal(s.progress.hints, 1); s = reduce(ark, s, { type: 'undo' }).state; assert.equal(s.choice.dims?.width, undefined); s = reduce(ark, s, { type: 'choose', choice: correctChoice(quests(ark)[1]!, ark) }).state; assert.equal(reduce(ark, s, { type: 'check' }).state.at, 2); });
test('reducer is pure and replay rebuilds identical boxes, invalid suffix is discarded', () => { const before = initial(ark), copy = structuredClone(before); reduce(ark, before, { type: 'start' }); assert.deepEqual(before, copy); const done = perfect(); assert.deepEqual(arkBuild(replay(ark, done.progress).progress.replay), arkBuild(done.progress.replay)); const bad = structuredClone(done.progress); bad.replay[1]!.choice = { dims: { length: 299, width: 50 } }; assert.equal(replay(ark, bad).progress.replay.length, 1); });
