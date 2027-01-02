import test from 'node:test';
import assert from 'node:assert/strict';
import { searchResults } from '../../src/gallery/search-results.ts';

const found = (q: string) => searchResults(q, null, () => [], (s) => s)
  .flatMap((r) => ('activity' in r ? [r.activity.kind + ':' + r.activity.id] : []));

test('search knows people and things in a walk or game, with or without 的', () => {
  assert.ok(found('迷羊').includes('games:lost'));
  assert.ok(found('lost sheep').includes('games:lost'));
  assert.ok(found('波阿斯').includes('games:ruth'));
  assert.ok(found('以西结的圣殿').includes('places:ezekiel'));
  assert.ok(found('games').some((id) => id.startsWith('games:')));
  assert.ok(found('walks').some((id) => id.startsWith('places:')));
  assert.deepEqual(found('的'), []);
});
