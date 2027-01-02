import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build, LANGS } from '../../scripts/build-checks.mjs';
const data = JSON.parse(readFileSync(new URL('../../src/checks/checks.json', import.meta.url), 'utf8'));
const has = (hay: string, needle: string) => hay.toLowerCase().includes(needle.toLowerCase());

test('one question for every stage of the games', () => {
  const stages = ['ark', 'tabernacle', 'temple'].flatMap((id) => JSON.parse(readFileSync(new URL(`../../src/games/data/${id}.json`, import.meta.url), 'utf8')).stages.map((s: { id: string }) => `${id}.${s.id}`));
  assert.deepEqual(data.map((q: any) => q.id), [...stages, ...['joseph.j', 'ruth.r', 'david.d', 'jonah.o', 'nehemiah.n', 'daniel.b', 'elijah.e', 'manna.m', 'esther.s', 'voyage.v', 'sower.w', 'samaritan.p', 'gideon.g', 'lost.l', 'rebekah.k', 'loaves.f', 'passover.p', 'builder.h'].flatMap((id) => [1, 2, 3, 4, 5].map((n) => id + n)), 'camp.tribes', 'camp.houses', 'camp.march']);
});

test('in every edition the right answer is in the verse and neither wrong one is', () => {
  for (const q of data) for (const [l] of LANGS) {
    for (const m of q.mark[l]) assert.ok(has(q.verse[l], m), `${q.id} ${l}: "${m}" is not in the verse`);
    for (const c of q.choices.slice(1)) assert.ok(!has(q.verse[l], c[l]), `${q.id} ${l}: wrong answer "${c[l]}" is in the verse`);
    assert.equal(new Set(q.choices.map((c: any) => c[l])).size, 3, `${q.id} ${l}: three different choices`);
    for (const s of [q.ask[l], q.ref[l], ...q.choices.map((c: any) => c[l])]) assert.ok(s && !/耶和华|耶和華|Jehovah|Иегов/.test(s), `${q.id} ${l}`);
  }
});

test('the committed questions match their source and the edition text', { skip: !existsSync(new URL('../../public/data/reader/text/rst-yhwh/11.json', import.meta.url)) }, () => {
  assert.deepEqual(data, build());
});

test('the answers stay where they are when a wrong one is touched: the card is set high enough at once for the verse that opens below them', () => {
  const src = readFileSync(new URL('../../src/checks/card.ts', import.meta.url), 'utf8');
  const top = new Function(`return ${src.match(/export const cardTop = (.*);/)![1]!.replace(/: number/g, '')}`)() as (screen: number, now: number, longest: number) => number;
  assert.equal(top(667, 236, 236), 216, 'in the middle while there is room');
  assert.equal(top(667, 236, 500), 155, 'higher for a long verse');
  assert.ok(top(667, 236, 500) + 500 <= 667 - 12, 'the whole card with the verse is on the screen');
  assert.equal(top(320, 236, 500), 12, 'never above the screen');
  assert.match(src, /dialog\.showModal\(\);\n  stand\(\);/, 'set when it opens');
  assert.match(src, /dialog\.style\.margin = `\$\{cardTop\(innerHeight, now, longest\)\}px auto auto`/);
});
