import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { steady } from '../../src/games/ui/steady.ts';
/* A word that is still in the air when the finger takes hold of the next one lands 0.5 s after it was taken, and the screen was built anew under
   the finger: the word hung on the screen for good, the card took no more taps, and only a reload helped. */
test('a paint waits for the finger: the button under it stays, and what was owed is painted when the finger is up', async () => {
    const root = new EventTarget(), page = new EventTarget(); let painted = 0, asked = 0;
    const s = steady(root, page, () => { asked++; if (!s.wait()) painted++; }), rest = (ms = 0) => new Promise(r => setTimeout(r, ms));
    assert.equal(s.wait(), false, 'nothing pressed: paint');
    root.dispatchEvent(new Event('pointerdown')); assert.equal(s.wait(), true, 'the word before it lands while the finger is down');
    page.dispatchEvent(new Event('pointerup')); page.dispatchEvent(new Event('click')); assert.equal(s.wait(), false, 'the button answers its click and paints at once');
    await rest(); assert.equal(asked, 0, 'and that paint was the one owed');
    root.dispatchEvent(new Event('pointerdown')); s.wait(); page.dispatchEvent(new Event('pointerup')); await rest(150); assert.equal(painted, 1, 'a finger that slid off the button');
    root.dispatchEvent(new Event('pointerdown')); s.wait(); page.dispatchEvent(new Event('pointercancel')); await rest(); assert.equal(painted, 2, 'the browser took the finger away');
    root.dispatchEvent(new Event('pointerdown')); s.wait(); s.up(); await rest(); assert.equal(painted, 3, 'a word let go');
});
test('the building games ask before they paint, and a word let go lets the paint through', () => {
    const main = readFileSync(new URL('../../src/games/main.ts', import.meta.url), 'utf8');
    assert.match(main, /function paint\(\) \{\s*if \([^\n]*finger\.wait\(\)\) return;/); assert.match(main, /end: \(\) => \{ finger\.up\(\);/);
});
