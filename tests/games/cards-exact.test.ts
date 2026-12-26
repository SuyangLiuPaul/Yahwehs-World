import test from 'node:test';
import assert from 'node:assert/strict';
import { cardsFor, resolveTake, verse } from '../../scripts/build-game-cards.mjs';
import { quests } from '../../src/games/core/state.ts';
import { EDITIONS } from '../../src/games/core/validate.ts';
import { read } from './helpers.ts';
for (const id of ['ark', 'tabernacle', 'temple'])
    test(`${id}: generated cards match regenerated output and edition bytes`, () => { const g = read(`src/games/data/${id}.json`), cards = read(`public/data/games/${id}-cards.json`); assert.deepEqual(cards, cardsFor(g)); for (const q of quests(g))
        for (const ed of EDITIONS)
            for (const c of cards[q.id][ed]) {
                assert.ok(c.text);
                assert.ok(Buffer.from(c.text).equals(Buffer.from(verse(c.ref, ed))));
                for (const take of c.takes) {
                    assert.equal(c.text.slice(take.start, take.end), take.text);
                    assert.equal(take.end - take.start, take.text.length);
                }
            } });
test('missing, ambiguous and overlapping Take matches fail the build', () => { assert.throws(() => resolveTake('a', { text: 'missing', slot: 'x' }), /Missing/); assert.throws(() => resolveTake('a a', { text: 'a', slot: 'x' }), /Ambiguous/); assert.equal(resolveTake('a a', { text: 'a', slot: 'x', occurrence: 1 }).start, 2); const g = read('src/games/data/ark.json'); g.stages[0].quests[0].takes['bsb-yhwh'].push({ ...g.stages[0].quests[0].takes['bsb-yhwh'][0] }); assert.throws(() => cardsFor(g), /Overlapping/); });
