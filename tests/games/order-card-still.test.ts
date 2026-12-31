import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
/* Paul, 2026-12-26: nothing may move when a word is taken. On a 390 x 844 phone the cedar of temple s4.1, taken first, brought the order chips, the card
   passed 42 % of the screen, dropped its stage line and its prompt, and the word still to take jumped 61 px up. */
test('an order quest has its small card before the first word is taken', () => {
    const main = readFileSync(new URL('../../src/games/main.ts', import.meta.url), 'utf8');
    assert.match(main, /const tight = current\.mech === 'order' \|\| card\.getBoundingClientRect\(\)\.height > innerHeight \* FITS;/);
});
