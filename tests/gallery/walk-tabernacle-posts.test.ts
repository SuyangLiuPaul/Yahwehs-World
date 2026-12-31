import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

// Ex 27:16-17, 26:37: the gate's four pillars and the tent door's five are bronze and gilded wood, not mist. The page's own Walker walks at each of them, at the
// cloth beside them, and through the two ways in.
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { buildTabernacle } = await import('../../src/walk/tabernacle.ts');
const C = .445, { colliders } = buildTabernacle(C);

/** Walks due west from (x, z), cubits, for `seconds`; where it ends, in cubits. */
function west(x: number, z: number, seconds: number, boxes = colliders) {
  const walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, boxes);
  walker.moveTo(x * C, z * C, Math.PI / 2);
  (walker as any).keys.add('KeyW');
  for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60);
  return walker.position.x / C;
}

test('the four pillars of the court\'s gate and its two halves of cloth stop a walker; the parted middle does not', () => {
  for (const z of [-10, -10 / 3, 10 / 3, 10, -7, -2.6, 2.6, 7]) assert.ok(west(55, z, 1.5) > 50, `at z ${z.toFixed(1)} the walker ends at x ${west(55, z, 1.5).toFixed(1)} cubits, inside the court`);
  for (const z of [-.6, 0, .6]) assert.ok(west(55, z, 1.5) < 45, `the gate is open at z ${z}`);
});

test('the five pillars of the tent door stop a walker; the bays beside the middle one lead into the holy place', () => {
  for (const z of [-5, -2.5, 0, 2.5, 5, -3.7, 3.7]) assert.ok(west(0, z, 1.5) > -5.2, `at z ${z} the walker ends at x ${west(0, z, 1.5).toFixed(1)} cubits, inside the tent`);
  for (const z of [-1.25, 1.25]) assert.ok(west(0, z, 1.5) < -10, `the way in is open at z ${z}`);
});

test('a figure before the gate is walked round, not through and not over', async () => {
  const { figureBoxes } = await import('../../src/walk/stop-people.ts');
  const lamb = new THREE.Group(); lamb.add(new THREE.Mesh(new THREE.BoxGeometry(.3, .5, .8).translate(0, .25, 0))); lamb.position.set(57.2 * C, 0, .6 * C); lamb.rotation.y = -Math.PI / 2;
  const group = new THREE.Group(); group.add(lamb);
  const boxes = figureBoxes(group);
  assert.equal(boxes.length, 1);
  assert.ok(west(61, .6, 1.2, [...colliders, ...boxes]) > 57.2 + .4 / C, 'the walker stops at the lamb');
  // and the page gives those boxes to its walker, once everyone has arrived
  assert.match(readFileSync(new URL('../../src/walk/main.ts', import.meta.url), 'utf8'), /walker\.setColliders\(\[\.\.\.colliders, \.\.\.figures\]\)/);
});
