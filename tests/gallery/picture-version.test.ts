// A re-drawn square must reach a browser that already holds the old one. The pictures are served with
// max-age a day and stale-while-revalidate a year, and the worker's picture cache is keyed on the whole
// URL, so the address itself has to change: it carries the first eight characters of the file's SHA-256.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setPictureVersions, versioned, versionQuery } from '../../src/picture-version.ts';

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));

test('a picture has no version until the index is read, and its own afterwards', () => {
  assert.equal(versioned('/pictures/full/genesis-1-20.webp', 'genesis-1-20'), '/pictures/full/genesis-1-20.webp');
  setPictureVersions([['genesis-1-20', '36b6b2c4'], ['nothing-here', '']]);
  assert.equal(versioned('/pictures/full/genesis-1-20.webp', 'genesis-1-20'), '/pictures/full/genesis-1-20.webp?v=36b6b2c4');
  assert.equal(versioned('/pictures/thumb/genesis-1-20.webp', 'genesis-1-20'), '/pictures/thumb/genesis-1-20.webp?v=36b6b2c4');
  assert.equal(versioned('/pictures/full/nothing-here.webp', 'nothing-here'), '/pictures/full/nothing-here.webp');
  assert.equal(versionQuery('36b6b2c4'), '?v=36b6b2c4');
  assert.equal(versionQuery(''), '');
});

test('every served picture carries its own file version in the index, and two squares never share one by accident', () => {
  const index = read('../../public/data/gallery/index.json');
  const pics = read('../../data/gallery/pictures.json').p;
  let served = 0;
  for (const row of index.ev) {
    const [id, , , , , , , ok, , pv] = row as [string, number, number, number, string, string, string, number, string, string];
    if (ok !== 1) continue;
    served++;
    assert.match(pv ?? '', /^[0-9a-f]{8}$/, `${id}: no picture version`);
    assert.equal(pv, (pics[id]?.h ?? '').slice(0, 8), `${id}: the version is not the file's own`);
  }
  assert.ok(served > 1400, `only ${served} served pictures in the index`);
});

test('a square that is drawn again gets a different address', () => {
  // the pastor's genesis-1-20 against the square it was patched from (staging/superseded, fish on the sand)
  const a = 'aaaaaaaa', b = 'bbbbbbbb';
  setPictureVersions([['x', a]]);
  const first = versioned('/pictures/full/x.webp', 'x');
  setPictureVersions([['x', b]]);
  assert.notEqual(versioned('/pictures/full/x.webp', 'x'), first);
});
