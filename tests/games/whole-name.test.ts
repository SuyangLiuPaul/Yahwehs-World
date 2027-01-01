import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const text = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
test('the name in the bar: two lines when one is not enough, never an ellipsis', () => {
    // both kinds of game ask for it, and again whenever the name's size changes (fitName, ui/dom.ts)
    assert.match(text('src/games/main.ts'), /ui\.replaceChildren\(\.\.\.parts\);\s*fitName\(ui\);/);
    assert.match(text('src/games/field/shell.ts'), /fitName\(top\); return top;/);
    assert.match(text('src/games/ui/dom.ts'), /scrollWidth > name\.clientWidth\) name\.classList\.add\('two'\)/);
    assert.match(text('src/games/game.css'), /\.g-top \.g-sign b\.two\{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2/);
    // a third line only where two would still cut: large text
    assert.match(text('src/games/ui/dom.ts'), /scrollHeight > name\.clientHeight \+ parseFloat[^\n]*name\.classList\.add\('three'\)/);
});
