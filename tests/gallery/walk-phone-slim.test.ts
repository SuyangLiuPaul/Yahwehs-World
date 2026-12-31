// The phone's slim built geometry (render/slim.ts): the same boxes with fewer triangles, edges, texture places and light places kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { batchStatic, bevelBox, marking } from '../../src/walk/craft.ts';
import { NEAR, slimStatics } from '../../src/walk/render/slim.ts';

const wood = new THREE.MeshStandardMaterial({ name: 'wood' });
/** a row of twenty rails along x, one long beam, one turned box and one lamp cage that is no box */
function row() {
  const g = new THREE.Group();
  for (let i = 0; i < 20; i++) { const b = bevelBox(0.3, 1, 0.2, wood, 0.02); b.position.set(i * 3, 0.5, 0); g.add(b); }
  const beam = bevelBox(60, 0.2, 0.2, wood, 0.02); beam.position.set(28, 2, 0); g.add(beam);
  const turned = bevelBox(0.4, 0.4, 0.4, wood, 0.05); turned.rotation.set(0.3, 0.7, 0.1); turned.position.set(10, 3, 1); g.add(turned);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 7), wood); cage.position.set(5, 3, 0); g.add(cage);
  return g;
}
const batched = (on: boolean) => { marking.on = on; const g = row(); batchStatic(g); marking.on = false; return g.children[0] as THREE.Mesh; };
/** as if the bake had given it light places */
const light = (m: THREE.Mesh) => { const p = m.geometry.attributes.position!, uv1 = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv1[i * 2] = p.getX(i) / 64 + 0.01; uv1[i * 2 + 1] = p.getY(i) / 64 + 0.1; } m.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); };
const drawn = (m: THREE.Mesh) => (m.visible ? Math.min(m.geometry.drawRange.count, m.geometry.index!.count - m.geometry.drawRange.start) / 3 : 0);
const area = (m: THREE.Mesh) => {
  const i = m.geometry.index!, p = m.geometry.attributes.position as THREE.BufferAttribute, t = new THREE.Triangle(); let s = 0;
  for (let k = m.geometry.drawRange.start, n = k + drawn(m) * 3; k < n; k += 3) { t.setFromAttributeAndIndices(p, i.getX(k), i.getX(k + 1), i.getX(k + 2)); s += t.getArea(); }
  return s;
};

test('without the phone stage a batch is exactly what it was', () => {
  const m = batched(false);
  assert.deepEqual(Object.keys(m.geometry.attributes), ['position', 'normal', 'uv']);
  assert.deepEqual(batched(true).geometry.attributes.position!.array, m.geometry.attributes.position!.array, 'the marks leave the baked vertices alone');
});

test('near the eye every vertex is one the full box had, with its normal, texture place and light place', async () => {
  const m = batched(true); light(m);
  const p = m.geometry.attributes.position!, n = m.geometry.attributes.normal!, u = m.geometry.attributes.uv!, l = m.geometry.attributes.uv1!, was = new Map<string, number[]>();
  const key = (a: number[]) => a.map((v) => Math.round(v * 2000)).join();
  for (let i = 0; i < p.count; i++) { const k = key([p.getX(i), p.getY(i), p.getZ(i)]); was.set(k, [...(was.get(k) ?? []), i]); }
  // (on the edge itself bevelBox takes its texture place from either face, as the rounding falls)
  const flat = (j: number) => Math.max(Math.abs(n.getX(j)), Math.abs(n.getY(j)), Math.abs(n.getZ(j))) > 0.99;
  const slim = await slimStatics([m.parent!], () => {}, () => {}), run = slim.runs[0]!, q = run.near.geometry, at = q.attributes.position as THREE.BufferAttribute;
  let checked = 0, off = 0;
  for (const g of [q, m.geometry]) for (let i = 0; i < g.index!.count; i++) {
    const v = g.index!.getX(i); checked++;
    const same = (was.get(key([at.getX(v), at.getY(v), at.getZ(v)])) ?? []).some((j) => Math.hypot(n.getX(j) - q.attributes.normal!.getX(v), n.getY(j) - q.attributes.normal!.getY(v), n.getZ(j) - q.attributes.normal!.getZ(v)) < 1e-3
      && Math.hypot(l.getX(j) - q.attributes.uv1!.getX(v), l.getY(j) - q.attributes.uv1!.getY(v)) < 1e-3 && (!flat(j) || Math.hypot(u.getX(j) - q.attributes.uv!.getX(v), u.getY(j) - q.attributes.uv!.getY(v)) < 1e-3));
    if (!same) off++;
  }
  // rounding to the 0.5 mm grid may miss a few
  assert.ok(checked > 1000 && off / checked < 0.04, `${off} of ${checked} vertices are not the box's own`);
});

test('edges are rounded within NEAR of the eye and plain beyond, never missing and never twice', async () => {
  const m = batched(true), before = m.geometry.attributes.position!.count / 3, full = area(Object.assign(new THREE.Mesh(m.geometry.clone().setIndex([...Array(m.geometry.attributes.position!.count).keys()])), {}));
  const slim = await slimStatics([m.parent!], () => {}, () => {}), [run] = slim.runs;
  const all = () => [m, run!.near, run!.before, run!.after];
  for (const x of [-100, 0, 27, 57, 200]) {
    slim.update(new THREE.Vector3(x, 1.6, 3));
    const rails = [...Array(20).keys()].filter((i) => Math.abs(i * 3 - x) < NEAR - 0.5).length;
    assert.ok(drawn(run!.near) >= rails * 108, `at x ${x} the ${rails} near rails keep their edges`);
    assert.ok(Math.abs(all().reduce((s, o) => s + area(o), 0) / full - 1) < 0.03, 'the same surface is covered once');
    assert.ok(all().reduce((s, o) => s + drawn(o), 0) < before * 0.2, 'a fifth of the triangles at most');
  }
});

test('a small batch stays one mesh, plain from afar and in the shadow maps', async () => {
  const five = (cast: boolean) => { marking.on = true; const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = bevelBox(0.3, 1, 0.2, wood, 0.02); b.position.x = i * 3; b.userData.noCast = !cast; g.add(b); } batchStatic(g); marking.on = false; return g; };
  const shapes: THREE.BufferGeometry[] = [], g = five(true), slim = await slimStatics([g], () => assert.fail('no shape of its own'), (_m, s) => shapes.push(s)), m = g.children[0] as THREE.Mesh;
  assert.deepEqual([g.children.length, slim.runs.length], [1, 0]);
  slim.update(new THREE.Vector3(12, 1, 6)); assert.equal(drawn(m), 5 * 108);
  slim.update(new THREE.Vector3(12, 1, 9)); assert.equal(drawn(m), 5 * 12);
  assert.deepEqual(shapes.map((s) => s.index!.count / 3), [5 * 12]);
  const quiet = five(false); await slimStatics([quiet], () => assert.fail('nothing casts'), () => assert.fail('nothing casts')); assert.equal(quiet.children[0]!.castShadow, false);
});

test('the shadow maps get plain boxes, all of them, and the picture none', async () => {
  const m = batched(true), only: THREE.Object3D[] = [], own: [THREE.Mesh, number][] = [];
  const slim = await slimStatics([m.parent!], (o) => only.push(o), (o, s) => own.push([o, s.index!.count / 3]));
  assert.deepEqual(own, [[m, 4 * 2 + 28]], 'the beam\'s sides and the cage cast as they are, but for the rounded edges');
  assert.deepEqual(only, slim.casters);
  const box = new THREE.Box3(); let tri = 0;
  for (const c of slim.casters) { assert.ok(c.castShadow); box.union(c.geometry.boundingBox!); tri += c.geometry.attributes.position!.count / 3; }
  assert.equal(tri, 22 * 12 - 4 * 2, 'every face but the long beam\'s four sides');
  assert.ok(Math.abs(box.max.x - 58) < 0.01 && Math.abs(box.min.x + 2) < 0.01);
  m.parent!.traverse((o) => { if ((o as THREE.Mesh).isMesh && !only.includes(o)) assert.equal(o.castShadow, o === m); });
  assert.equal(drawn(m), 4 * 18 + 28);
});
