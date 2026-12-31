import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
/* Paul, 2026-12-26: the hint says what it is, never a bare bulb. On a phone on its side the rule that hides the small buttons' words was the
   stronger one, and the bulb stood bare. */
const weight = (s: string) => (s.match(/\.[\w-]+|\[[^\]]+\]/g) ?? []).length * 100 + (s.replace(/:not\([^)]*\)/g, '').match(/(^|[\s>])[a-z]+/g) ?? []).length;
test('a phone on its side: the rule that shows the word of the hint outweighs the one that hides it', () => {
    const css = readFileSync(new URL('../../src/games/game.css', import.meta.url), 'utf8');
    const hide = '.g-actions.n4 .g-btn:not(.g-btn--go) span', show = css.match(/@media\(max-height:540px\) and \(orientation:landscape\)\{(\.g-actions\.n4 [^{]*g-btn--gold span)\{position:static/)![1]!;
    assert.ok(css.includes(`${hide}{position:absolute`)); assert.ok(weight(show) >= weight(hide) && css.lastIndexOf(hide) < css.indexOf(`${show}{position:static`), `${weight(show)} against ${weight(hide)}`);
});
