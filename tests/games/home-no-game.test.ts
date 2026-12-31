import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// 2027-01-01: Home's collection pictures share a chunk with src/games/main.ts, and as soon as one came into view the Ark game was put over the whole of Home.
test('a game starts only on a game page, though its code may be loaded elsewhere', () => {
  const s = readFileSync('src/games/main.ts', 'utf8'), at = s.indexOf('if (document.documentElement.dataset.game) start();'); assert.ok(at > 0);
  assert.doesNotMatch(s.slice(0, at).replace(/^import .*$/gm, ''), /document\.(body|createElement)/, 'nothing is put on the page before that line');
  for (const g of ['ark', 'tabernacle', 'temple']) assert.match(readFileSync(`game-${g}.html`, 'utf8'), new RegExp(`<html[^>]*data-game="${g}"`));
  assert.doesNotMatch(readFileSync('index.html', 'utf8').slice(0, 400), /data-game=/);
});
