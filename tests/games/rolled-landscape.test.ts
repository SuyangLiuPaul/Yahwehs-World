import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('a phone on its side: the rolled card gives the picture back its room', () => {
    const css = readFileSync(new URL('../../src/games/game.css', import.meta.url), 'utf8');
    assert.match(css, /@media\(max-height:540px\) and \(orientation:landscape\)\{\.game-page \.g-card\.rolled\{bottom:auto\}\}/);
});
