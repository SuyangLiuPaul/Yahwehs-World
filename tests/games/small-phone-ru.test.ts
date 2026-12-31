import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../../src/games/game.css', import.meta.url), 'utf8');
test('Russian on a small phone: the help button may use two lines and no word of the last card is broken', () => {
    assert.match(css, /html\[lang=ru\] \.g-actions\.n4 \.g-btn\.g-btn--gold span\{white-space:normal;font-size:13px/);
    assert.match(css, /@media\(max-width:360px\)\{html\[lang=ru\] \.g-finish \.g-row \.g-btn:not\(\.g-btn--gold\)\{font-size:13px/);
});
