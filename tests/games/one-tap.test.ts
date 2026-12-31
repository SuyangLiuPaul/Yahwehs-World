/* 2026-12-27, Paul: he wants every value to go in by one tap on the word — no dragging, no choosing the place first — and everything he must
   press to be marked, "or I have to try them one by one". This walks every quest of all three games in all four editions: it taps the words
   alone, in the order they stand and in the reverse order, and asks whether the quest is then answered. */
import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameDef, Take } from '../../src/games/core/contracts.ts';
import { initial, quests, reduce } from '../../src/games/core/state.ts';
import { answer } from '../../src/games/core/validate.ts';
import { slotFor } from '../../src/games/core/guide.ts';
import { ark, read } from './helpers.ts';
const games = [ark, read('src/games/data/tabernacle.json') as GameDef, read('src/games/data/temple.json') as GameDef];
const EDITIONS = ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'] as const;

const played = (g: GameDef, q: ReturnType<typeof quests>[number], takes: Take[]) => {
    let s = { ...initial(g), phase: 'playing' as const, at: quests(g).indexOf(q) };
    for (const t of takes) s = reduce(g, s, { type: 'take', take: t, slot: slotFor(t) }).state as typeof s;
    return answer(q, s.choice, g);
};

test('every quest is answered by tapping its words alone, forwards and backwards (no drag, no place chosen first)', () => {
    const bad: string[] = []; let n = 0;
    for (const g of games) for (const q of quests(g)) {
        if (q.mech === 'watch') continue;   // nothing to take: the player watches and presses on
        for (const ed of EDITIONS) {
            const takes = (q.takes[ed] ?? []) as Take[];
            if (!takes.length) { bad.push(`${g.id} ${q.id} ${ed}: no words to tap`); continue; }
            n++;
            if (!played(g, q, takes)) bad.push(`${g.id} ${q.id} ${ed}: tapping the words in order does not answer it`);
            /* An order quest is the one place where the order is the question itself: t3.3 lays the four coverings one on another, and laying
               them backwards is a wrong answer, not a trap of the interface. Every other quest must take its words in any order at all. */
            if (q.mech !== 'order' && !played(g, q, [...takes].reverse())) bad.push(`${g.id} ${q.id} ${ed}: tapping the words backwards does not answer it`);
        }
    }
    assert.deepEqual(bad, []);
    assert.ok(n > 150, `${n} quest-editions walked`);
});
