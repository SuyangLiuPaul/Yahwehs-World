import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const text = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
test('the name in the bar: two lines when one is not enough, never an ellipsis', () => {
    assert.match(text('src/games/main.ts'), /ui\.replaceChildren\(\.\.\.parts\);\s*const sign = [^\n]*toggle\('two', sign\.scrollWidth > sign\.clientWidth\)/);
    assert.match(text('src/games/game.css'), /\.g-top \.g-sign b\.two\{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2/);
});
