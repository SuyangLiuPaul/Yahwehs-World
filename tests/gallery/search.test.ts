import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchIndex, searchIndex } from '../../src/gallery/search-index.ts';
import type { GalleryIndex, Scene } from '../../src/gallery/data.ts';

const scenes = Array.from({ length: 16 }, (_, i): Scene => ({ id: `scene-${i}`, i, b: 1, s: 1001001, e: 1001009,
  zh: '创造世界', en: 'Creation of the world', ru: 'Сотворение мира', q: '', ok: true }));
const ix = { scenes } as GalleryIndex;
const sums = { zh: scenes.map(() => '起初'), en: scenes.map(() => 'beginning'), ru: scenes.map(() => 'начало') };
let conversions = 0;
const index = buildSearchIndex(ix, sums, (_b, l) => ({ zh: '创世记', en: 'Genesis', ru: 'Бытие' }[l]), (s) => { conversions++; return s.replace('创造', '創造'); });
for (const q of ['creation', '创造', '創造', 'Сотворение', 'GENESIS beginning', 'Бытие начало', '创世记 起初']) {
  test(`search matches ${q} in canonical order with a 12-row cap`, () => {
    const before = conversions;
    assert.deepEqual(searchIndex(index, q).map((s) => s.i), Array.from({ length: 12 }, (_, i) => i));
    assert.equal(conversions, before, 'keystrokes never reconvert text');
  });
}
test('all terms required, blank and unmatched queries empty', () => {
  for (const q of ['', '   ', 'world nonexistent']) assert.deepEqual(searchIndex(index, q), []);
});
test('title matches outrank book and summary matches; ties use scene index', () => {
  const rows = [
    { scene: scenes[2]!, title: 'hit', book: '', body: '' },
    { scene: scenes[1]!, title: '', book: 'hit', body: '' },
    { scene: scenes[0]!, title: '', book: '', body: 'hit' },
  ];
  assert.deepEqual(searchIndex(rows, 'hit').map((s) => s.i), [2, 1, 0]);
});

import { searchResults } from '../../src/gallery/search-results.ts';
import { activities } from '../../src/gallery/activities.ts';
const john = { ...scenes[0]!, b: 43, s: 43003001, e: 43003036, id: 'john-3-1' };
const results = (q: string) => searchResults(q, { scenes: [john] } as GalleryIndex, () => scenes, s => s);
test('references in all four languages open the chapter before matching pictures', () => {
  for (const q of ['John 3', '约3', '約3', '約翰福音3', 'Ин 3']) {
    assert.deepEqual(results(q).map(r => r.href), ['/bible.html#ref=John%203', '/scenes.html#p=john-3-1'], q);
  }
  assert.equal(results('John 3:16')[0]?.href, '/bible.html#ref=John%203%3A16');
  assert.equal(results('1 Sam 3')[0]?.href, '/bible.html#ref=1%20Samuel%203');
  assert.equal(results('John 99').some(r => 'chapter' in r), false);
  assert.equal(searchResults('约3', null, () => [], s => s)[0]?.href, '/bible.html#ref=John%203');
});
test('matching pictures never crowd out any named walk, game or Camp', () => {
  for (const a of activities) for (const name of Object.values(a.title)) {
    const rows = results(name);
    assert.ok(rows.length <= 12 && rows.some(r => r.href === a.href), name);
  }
  assert.deepEqual(results("Paul's voyage").slice(0, 2).map(r => r.href), ['/voyage.html', '/game-voyage.html']);
});

test('the kind printed in search disambiguates walks and games with the same name', () => {
  for (const q of ['Noah’s Ark game', 'игра Ноев ковчег', '挪亚方舟游戏']) assert.equal(results(q)[0]?.href, '/game-ark.html', q);
  for (const q of ['3D walk Noah’s ark', 'прогулка Ноев ковчег', '挪亚方舟立体导览']) assert.equal(results(q)[0]?.href, '/ark.html', q);
  const convert = (s: string) => s.replaceAll('亚', '亞').replaceAll('游戏', '遊戲');
  assert.equal(searchResults('挪亞方舟遊戲', null, () => [], convert)[0]?.href, '/game-ark.html');
});
