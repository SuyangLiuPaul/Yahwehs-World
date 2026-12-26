import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R2 item 8: the take can be held in flight for a shot, in the dev capture route only', () => {
    const main = read('src/games/main.ts');
    assert.match(main, /const hold = capture && query\.get\('holdFlight'\)/);
    assert.match(main, /capture = import\.meta\.env\.DEV && query\.get\('game'\) === 'capture'/);
    assert.match(main, /a\.pause\(\); a\.currentTime = lift \+ flight \* hold;/);
});
