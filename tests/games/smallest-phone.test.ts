import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../../src/games/game.css', import.meta.url), 'utf8');
test('568 x 320: the four buttons share the room beside the card, and none is under 44', () => {
    const rule = css.match(/@media\(max-width:640px\) and \(max-height:540px\) and \(orientation:landscape\)\{(.*)\}/)![1]!;
    const left = Number(rule.match(/--sal,0px\) \+ (\d+)px/)![1]), right = Number(rule.match(/--sar,0px\) \+ (\d+)px/)![1]), [a, b, c, d] = rule.match(/columns:([\d.]+)px ([\d.]+)fr ([\d.]+)fr ([\d.]+)px;gap:6px/)!.slice(1).map(Number) as [number, number, number, number];
    const room = 568 - left - right - 18 - a - d; assert.ok(a >= 44 && d >= 44 && room * b / (b + c) >= 44, String(room)); assert.ok(left >= 12 + Number(rule.match(/\.g-card\{width:(\d+)px/)![1]) + 9, 'clear of the card and its rod');
});
test('667 x 375: Undo and Learn are their pictures alone, with the words kept for a screen reader', () => {
    assert.match(css, /@media\(max-width:767px\) and \(max-height:540px\) and \(orientation:landscape\)\{\.g-actions :is\(\[data-k=undo\],\[data-k=learn\]\) span\{position:absolute;width:1px;height:1px/);
});
test('the first card of a phone on its side is held by the right edge, not centred past it', () => {
    assert.match(css, /@media\(max-width:767px\) and \(max-height:540px\) and \(orientation:landscape\)\{\.g-start\{left:auto;right:/);
});
