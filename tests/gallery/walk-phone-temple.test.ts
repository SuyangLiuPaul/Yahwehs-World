import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('temple: lighter drawing on the phone tier alone, after the bake has been matched and before the warm-up draw', () => {
  const s = readFileSync(new URL('../../src/walk/temple-main.ts', import.meta.url), 'utf8');
  const bake = s.indexOf('await stage.useBake()'), call = s.indexOf("if (stage.tier === 'phone') { toRooms = await lighten("), warm = s.indexOf('await stage.precompile()');
  assert.ok(bake > 0 && call > bake && warm > call); assert.equal(s.split('await lighten(').length, 2);
  assert.ok(s.indexOf("if (stage.tier === 'phone') freePictures(") > warm);
});
