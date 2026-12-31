// Everyone the Nehemiah walk sets on the bare ground stands on it: a carpenter at the Sheep Gate stood in it to the waist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWalks } from './fixtures/walk-builders.ts';
import type { FigureSpec } from '../../src/walk/figures-data.ts';
const { nehemiahPlan } = await import('../../src/walk/nehemiah.ts');

test('the carpenters at the gates\' door leaves stand on the ground under their own feet', async () => {
  const { nehemiah } = await buildWalks(), plan = nehemiahPlan() as unknown as { terrainVisualC(x: number, z: number): number; gates: { id: string; x: number; z: number }[] };
  const specs: FigureSpec[] = [];
  (nehemiah as unknown as { works: { building: import('three').Object3D } }).works.building.traverse((o) => { const s = (o as { specs?: readonly FigureSpec[] }).specs; if (s) specs.push(...s); });
  const gates = plan.gates.filter((g) => ['sheep', 'fish', 'old'].includes(g.id)), inside = (s: FigureSpec) => gates.some((g) => Math.hypot(g.x - s.x, g.z - s.z) < 34);
  const near = specs.filter((s) => !(s as { fixed?: boolean }).fixed && inside(s));
  assert.ok(near.length >= 6, `${near.length} at work by the three gates of ${specs.length}`);
  const bad = near.map((s) => [s, s.y - plan.terrainVisualC(s.x, s.z)] as const).filter(([, d]) => Math.abs(d) > .1 && Math.abs(d) < 3).map(([s, d]) => `${s.action} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}: ${(d * .445).toFixed(2)} m off the ground (below 0: sunk)`);
  assert.deepEqual(bad, []);
});
