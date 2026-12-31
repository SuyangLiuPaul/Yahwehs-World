import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { OPEN_WALKS } from '../../src/gallery/walks.ts';

test('a walk is on the unbaked list exactly when it has no bake folder', () => {
  const list = /UNBAKED = \[([^\]]*)\]/.exec(readFileSync('src/walk/render/lightmap.ts', 'utf8'))![1]!.match(/[a-z-]+/g) ?? [];
  for (const w of OPEN_WALKS) assert.equal(list.includes(w), !existsSync(`public/walks/bake/${w}/manifest.json`), w);
});
