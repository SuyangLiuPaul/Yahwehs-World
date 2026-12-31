// What a phone leaves out of the ark's picture (src/walk/ark-lean.ts): only what the hull or a deck hides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import * as THREE from 'three';

registerHooks({ load: (url, context, next) => (/src\/walk\/.*\.ts$/.test(url)
  ? { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8')).replaceAll('import.meta.env.DEV', 'false'), shortCircuit: true } : next(url, context)) });
const { arkSight } = await import('../../src/walk/ark-lean.ts');
const C = 0.445, sight = arkSight(C), at = (x: number, y: number, z: number) => new THREE.Vector3(x * C, y * C, z * C), EYE = 3.7;
const seen = (eye: THREE.Vector3, thing: THREE.Vector3, r = 0.5) => sight.seen(eye, thing, r);

test('through the open door the stalls opposite are seen, the ones to the side are not', () => {
  const yard = at(0, 1.1, -62);
  assert.ok(seen(yard, at(0, 2, 14)) && seen(yard, at(3, 2, 0)));
  assert.ok(!seen(yard, at(60, 2, 14)) && !seen(yard, at(-100, 2, -14)));
  assert.ok(seen(yard, at(-3.6, 0, -46)) && seen(yard, at(200, 0, -90)), 'what stands outside is always seen');
});
test('from the plain and the air nothing inside shows through the planking', () => {
  for (const eye of [at(-232, 40, -196), at(104, 1.1, -39), at(0, 1.1, 90)]) for (const x of [-120, -40, 100, 120]) for (const y of [1, 11, 21]) assert.ok(!seen(eye, at(x, y, 14)), `${eye.toArray()} ${x} ${y}`);
  assert.ok(seen(at(40, 60, -20), at(40, 21, -9)), 'but the window in the roof shows the deck under it');
});
test('aboard, a deck shows its own stalls to 55 m and hides the others', () => {
  const second = at(-22, 10.5 + EYE, -2);
  assert.ok(seen(second, at(60, 11.5, 14)) && seen(second, at(-100, 11.5, -14)));
  assert.ok(!seen(second, at(-22, 1.5, 14)) && !seen(second, at(-22, 21.5, 14)) && seen(second, at(148, 11.5, 2)), 'people at any distance');
  const raised = at(-16, 16, 0);   // the eye over the eight
  assert.ok(sight.stalls(raised, at(20, 11.5, 14), 0.5) && !sight.stalls(raised, at(20, 21, 14), 0.5) && sight.stalls(at(-125, 16, 0), at(-135, 21, 14), 0.5), 'the stores overhead only by the ramp');
  assert.ok(sight.stalls(second, at(60, 11.5, 14), 0.5) && !sight.stalls(second, at(148, 11.5, 14), 0.5));
});
test('aboard, the plain shows through the door from the lowest deck and the light opening from the highest', () => {
  assert.equal(sight.openings(at(0, 0.5 + EYE, 0)).length, 1);
  assert.equal(sight.openings(at(0, 10.5 + EYE, 0)).length, 0);
  assert.equal(sight.openings(at(0, 20.5 + EYE, 0)).length, 3);
  assert.ok(seen(at(0, 0.5 + EYE, 0), at(0, 0, -120)) && !seen(at(0, 0.5 + EYE, 0), at(120, 0, 160)));
  assert.ok(seen(at(0, 20.5 + EYE, -20), at(0, 26, -400), 3), 'a tree crown past the light opening');
});
