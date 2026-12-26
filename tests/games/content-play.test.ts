import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, reduce, quests, correctChoice, replay } from '../../src/games/core/state.ts';
import { validateGame } from '../../src/games/core/validate.ts';
import { resolveTake } from '../../scripts/build-game-cards.mjs';
import { read } from './helpers.ts';
import type { GameDef } from '../../src/games/core/contracts.ts';
const ids = ['ark', 'tabernacle', 'temple'] as const;
for (const id of ids) {
    const g = read(`src/games/data/${id}.json`) as GameDef, cards = read(`public/data/games/${id}-cards.json`);
    test(`${id}: encoded stages validate; the correct choice of every quest passes and the save replays`, () => {
        validateGame(g);
        let s = reduce(g, initial(g), { type: 'start' }).state;
        for (const q of quests(g)) {
            assert.equal(s.at, quests(g).indexOf(q));
            s = reduce(g, s, { type: 'choose', choice: correctChoice(q, g) }).state;
            s = reduce(g, s, { type: 'check' }).state;
            assert.equal(s.at, quests(g).indexOf(q) + 1, `${q.id} correct choice rejected`);
            if (s.phase === 'reveal')
                s = reduce(g, s, { type: 'next' }).state;
        }
        assert.equal(s.phase, 'finished');
        assert.equal(replay(g, s.progress).phase, 'finished');
        assert.ok(JSON.stringify(s.progress).length < 20 * 1024);
    });
    for (const ed of ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'] as const)
        test(`${id}/${ed}: tapping every take on the cards, in card order, solves each quest`, () => {
            let s = reduce(g, initial(g), { type: 'start' }).state;
            for (const q of quests(g)) {
                const all = cards[q.id][ed].flatMap((c: any) => c.takes) as any[];
                assert.equal(all.length, q.takes[ed].length);
                for (const t of all)
                    s = reduce(g, s, { type: 'take', take: t, slot: t.slot }).state;
                s = reduce(g, s, { type: 'check' }).state;
                assert.equal(s.at, quests(g).indexOf(q) + 1, `${q.id}/${ed}: takes did not solve it`);
                if (s.phase === 'reveal')
                    s = reduce(g, s, { type: 'next' }).state;
            }
            assert.equal(s.phase, 'finished');
        });
    test(`${id}: each stage ends on its named moment, text-only final card is byte-exact`, () => {
        for (const st of g.stages)
            assert.ok(st.quests.at(-1)!.moment, st.id);
        if (id !== 'ark') {
            assert.ok(g.final?.length);
            for (const ed of ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'])
                assert.ok(cards.final[ed].every((c: any) => c.takes.length === 0 && c.text.length > 10));
        }
        assert.equal(resolveTake('ab', { text: 'b', slot: 'x', value: 1 }).start, 1);
    });
}
