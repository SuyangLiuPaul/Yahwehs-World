// The camp of Israel (src/camp): the board's numbers are Numbers 2's own, so they must add up as the chapter does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOUSES, SIDES, TENT_ORDER, TOTAL, TRIBES, type Side } from '../../src/camp/data.ts';
import { firstRange } from '../../src/walk/ui/passage.ts';
import { parseReference } from '../../src/reader/books.ts';

test('three tribes a side, and each side’s total is the sum of its tribes (Numbers 2:9, 16, 24, 31)', () => {
  for (const [side, s] of Object.entries(SIDES)) {
    const own = TRIBES.filter((t) => t.side === (side as Side));
    assert.equal(own.length, 3, side);
    assert.equal(own.reduce((n, t) => n + t.count, 0), s.total, side);
    assert.equal(HOUSES.filter((h) => h.side === side).length, 1, side);
  }
  assert.equal(TRIBES.reduce((n, t) => n + t.count, 0), TOTAL);   // 2:32
});
test('the march: east, south, the tent, west, north (Numbers 2:9, 16, 17, 24, 31)', () => {
  assert.deepEqual([SIDES.east.order, SIDES.south.order, TENT_ORDER, SIDES.west.order, SIDES.north.order], [1, 2, 3, 4, 5]);
});
test('every verse the board cites opens in the reader', () => {
  for (const x of [...TRIBES, ...HOUSES, ...Object.values(SIDES)]) assert.equal(parseReference(x.verse)?.book, 4, x.verse);
});
test('a walk caption’s first range is what the passage opens, in every language', () => {
  for (const [s, book, ch] of [['出 25:23–40、26:35、30:1–6', 2, 25], ['Ex 27:9–18', 2, 27], ['王上 7:15', 11, 7], ['1 Kgs 6:2', 11, 6], ['創 6:14–16', 1, 6]] as const) {
    const r = parseReference(firstRange(s));
    assert.equal(r?.book, book, s);
    assert.equal(r?.chapter, ch, s);
  }
});
// The Synodal short names are not the parser's: passage.ts keeps the English reference beside each shown one (rememberRef).
