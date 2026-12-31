import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWalks } from './fixtures/walk-builders.ts';
import * as THREE from 'three';

// A ramp or a straight stair is a solid thing: you go up it from its foot, never into it from beside. The treads were platforms only (controls.ts: they hold you up
// and never block you), so the walker went into the bronze altar's ramp from the west and came out on the east. The page's own Walker walks these lines.
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { nehemiahPlan } = await import('../../src/walk/nehemiah.ts');
const walks = await buildWalks();
const C = .445, EYE = 1.65;

/** Set the walker down at (x, z), walk straight toward (tx, tz) for `seconds`, and say where they end: x, z and the height of the feet, metres. */
function walk(id: 'temple' | 'nehemiah', x: number, z: number, tx: number, tz: number, seconds: number, ceiling: number) {
  const w = walks[id], walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, w.colliders, { platforms: w.platforms, floorY: w.floorY });
  walker.moveTo(x, z, Math.atan2(x - tx, z - tz), ceiling);
  const from = walker.position.y - EYE;
  (walker as any).keys.add('KeyW');
  for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60);
  return { x: walker.position.x, z: walker.position.z, feet: walker.position.y - EYE, from };
}

test('the temple: the bronze altar\'s ramp is climbed from its foot and closed from both sides', () => {
  // the ramp: x 25.8 to 28.5 m, its foot at z -14.2, its head at the altar, z -4.5 and 4.45 m up
  for (const z of [-11, -9, -7, -5.5]) for (const [from, to] of [[24.4, 30.4], [30.4, 24.4]] as const) {
    const end = walk('temple', from, z, to, z, 3, 1);
    assert.ok(from < to ? end.x < 25.8 : end.x > 28.5, `from x ${from} at z ${z} the walker ends at x ${end.x.toFixed(2)}, feet ${end.feet.toFixed(2)}`);
  }
  assert.ok(walk('temple', 27.1, -15.5, 27.1, 0, 4, 1).feet > 4.4, 'the ramp is still climbed to the hearth');
});

test('Nehemiah: the podium\'s and the temple\'s steps and the stepped street are climbed, and closed from beside', () => {
  const plan = nehemiahPlan(), { square, temple, citySteps } = plan, pd = square.podium, max = 40;
  const mid = (pd.z0 + pd.z1) / 2;
  // beside the podium's ten west steps, at the eighth: north and south of them
  for (const side of [-1, 1]) {
    const x = pd.x0 - 2, edge = mid + side * ((pd.z1 - pd.z0) / 2 - 1.8);
    const end = walk('nehemiah', x * C, (edge + side * 4) * C, x * C, mid * C, 2, (square.level + .3) * C);
    assert.ok(side * (end.z - edge * C) > 0, `beside the podium's steps the walker ends ${((edge * C - end.z) * side).toFixed(2)} m inside them`);
  }
  assert.ok(walk('nehemiah', (pd.x0 - 11) * C, mid * C, pd.x1 * C, mid * C, 2.2, max).feet > (square.level + pd.h - .1) * C, 'the podium is still climbed');
  // beside the ten porch steps east of the temple (z 240 to 260)
  for (const [z, to, edge] of [[236, 250, 240], [264, 250, 260]] as const) {
    const x = temple.x1 + 4.5, end = walk('nehemiah', x * C, z * C, x * C, to * C, 2, (temple.level + .3) * C);
    assert.ok(z < edge ? end.z < edge * C : end.z > edge * C, `beside the porch steps the walker ends at z ${(end.z / C).toFixed(1)} cubits`);
  }
  assert.ok(walk('nehemiah', (temple.x1 + 14) * C, 250 * C, 138 * C, 250 * C, 3, max).feet > (temple.level + temple.podium - .1) * C, 'the porch is still reached');
  const street = (citySteps.x0 + citySteps.x1) / 2;
  assert.ok(walk('nehemiah', street * C, (citySteps.z0 - 3) * C, street * C, citySteps.z1 * C, 7.5, (citySteps.y0 + 1) * C).feet > (citySteps.y1 - .1) * C, 'the stepped street is still climbed');
});
