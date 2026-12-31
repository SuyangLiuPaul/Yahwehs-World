import test from 'node:test';
import assert from 'node:assert/strict';
import { altarHearth } from '../../src/walk/altar-hearth.ts';

test('both hearths fit the rim in one draw and at most 6000 triangles', () => {
  for (const [width, depth, scale, seed, rise] of [[19.2 * .445, 19.2 * .445, 1, 107], [4.74 * .445, 4.74 * .445, .64, 613, .42]] as const) {
    const mesh = altarHearth(width, depth, scale, seed, rise), g = mesh.geometry;
    assert.ok(mesh.userData.dynamic && mesh.userData.noCast && !mesh.castShadow);
    assert.ok(!mesh.children.length && !Array.isArray(mesh.material) && g.index!.count / 3 <= 6000);
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    assert.ok(Math.max(-min.x, max.x) <= width / 2 + 1e-6 && Math.max(-min.z, max.z) <= depth / 2 + 1e-6);
  }
});
