import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';

test('palace: lighter drawing on the phone tier alone, after the bake has been matched and before the warm-up draw', () => {
  const s = readFileSync(new URL('../../src/walk/palace-main.ts', import.meta.url), 'utf8');
  const bake = s.indexOf('await stage.useBake()'), call = s.indexOf("if (PHONE) { await lighten("), warm = s.indexOf('await stage.precompile()');
  assert.ok(bake > 0 && call > bake && warm > call); assert.equal(s.split('await lighten(').length, 2);
  assert.ok(s.indexOf("if (PHONE) freePictures(") > warm);
});

test('the three hundred bucklers: the same dish as before on a desktop and beside the visitor, a sixth of it or less far off', async () => {
  const { buildPalace } = await import('../../src/walk/palace.ts'), form = (phone: boolean) => { let g: any; buildPalace(.445, { phone }).group.traverse((o: any) => { if (o.name === 'Gold bucklers') g = o; }); return g; };
  const desktop = form(false).geometry, mesh = form(true), geo = mesh.geometry, camera = { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, projectionMatrix: { elements: [0, 0, 0, 0, 0, 1.235] } } as any;
  const { useLevels } = await import('../../src/walk/phone-lod.ts'), full = desktop.index.count; assert.ok(desktop.index && desktop.drawRange.count === Infinity);
  assert.equal(geo.drawRange.count, full); const p = geo.attributes.position, q = desktop.attributes.position;
  for (let i = 0; i < full; i += 97) for (const k of [0, 1, 2]) assert.equal(p.getComponent(i, k), q.getComponent(desktop.index.getX(i), k));
  useLevels(mesh); mesh.boundingSphere = { center: { x: 0, y: 0, z: 0 }, radius: 0 }; const { Sphere, Vector3 } = await import('three');
  for (const [d, most] of [[2, 1], [8, .55], [20, .17]] as const) { mesh.boundingSphere = new Sphere(new Vector3(0, 0, -d), 0); mesh.matrixWorld.identity(); mesh.onBeforeRender(null, null, camera, geo); assert.ok(geo.drawRange.count <= full * most, `${geo.drawRange.count / 3} triangles at ${d} m`); }
});
