import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packIndex, unpackIndex, type RawIndex } from '../../src/gallery/index-pack.ts';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../public/data/gallery/${f}`, import.meta.url), 'utf8'));

test('the columns the pages fetch hold the same scenes as index.json, row for row', () => {
  const rows = read('index.json') as RawIndex;
  assert.deepEqual(unpackIndex(read('index-pack.json')), rows);
});

test('an id that is not made from its first verse, and empty fields, come back as they were', () => {
  const rows: RawIndex = { v: 1, n: 2, ok: 1, books: [2], jr: {}, ev: [
    ['genesis-1-1', 1, 1001001, 1001013, '甲', 'a', '', 0, '', ''],
    ['genesis-1-20b', 1, 1001020, 1002003, '乙', 'b', 'mLK2a4x4', 1, 'б', 'cef72e37'],
  ] };
  assert.deepEqual(unpackIndex(JSON.parse(JSON.stringify(packIndex(rows)))), rows);
});
