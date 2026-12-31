import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('where a scroll bar takes room, the verse card keeps that room from the start and the bar is as light as the card', () => {
    const css = readFileSync(new URL('../../src/games/game.css', import.meta.url), 'utf8');
    assert.match(css, /\.g-card--taps :is\(\.g-body,\.g-body>div\)\{scrollbar-gutter:stable\}/);
    assert.match(css, /html:not\(\[data-surf=dark\]\) :is\(\.g-card,\.g-sheet\)\{color-scheme:light\}/);
});
