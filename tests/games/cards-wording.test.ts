import test from 'node:test';
import assert from 'node:assert/strict';
import { cardAllow, allowedCard, wordingHits } from '../../scripts/lib/game-wording.mjs';
import { verse } from '../../scripts/build-game-cards.mjs';
import { EDITIONS } from '../../src/games/core/validate.ts';
import { quests } from '../../src/games/core/state.ts';
import { read } from './helpers.ts';
for (const id of ['ark', 'tabernacle', 'temple'])
    test(`${id}: card wording and every edition-specific range`, () => { const g = read(`src/games/data/${id}.json`), cards = read(`public/data/games/${id}-cards.json`); for (const q of quests(g))
        for (const ed of EDITIONS)
            for (const [i, c] of cards[q.id][ed].entries()) {
                assert.deepEqual(wordingHits(c, ed), []);
                assert.equal(c.takes.length, q.takes[ed].filter((t: any) => (t.ref ?? 0) === i).length);
            } });
test('Q1 only allows the exact reviewed edition and ref, never neighbouring verses or editions', () => { assert.equal(cardAllow.length, 1); const ref = { b: 1, c: 7, v: [16, 16] }, text = verse(ref, 'rst-yhwh'); assert.match(text, /Господ/); assert.equal(allowedCard(ref, 'rst-yhwh'), true); assert.deepEqual(wordingHits({ ref, text }, 'rst-yhwh'), []); assert.ok(wordingHits({ ref: { ...ref, v: [15, 16] }, text }, 'rst-yhwh').length); assert.ok(wordingHits({ ref, text }, 'bsb-yhwh').length); assert.equal(allowedCard(ref, 'rst-yhwh', [{ ...cardAllow[0], reviewer: '' }]), false); assert.equal(allowedCard(ref, 'rst-yhwh', [{ ...cardAllow[0], date: '' }]), false); });
