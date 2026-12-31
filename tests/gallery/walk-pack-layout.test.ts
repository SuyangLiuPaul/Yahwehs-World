import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { packLayout, packLayoutAsync, type Layout } from '../../src/walk/render/lightmap.ts';
import { packLayoutFirst } from './fixtures/pack-layout-first.ts';

const first = (...args: Parameters<typeof packLayoutFirst>): Layout => { const g = packLayoutFirst(...args); for (;;) { const r = g.next(); if (r.done) return r.value; } };
const scene = () => {
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mat = new THREE.MeshBasicMaterial(), kinds = [() => new THREE.BoxGeometry(r() * 4 + .1, r() * 4 + .1, r() + .02), () => new RoundedBoxGeometry(1 + r(), 1, .4, 2, .05),
    () => new THREE.CylinderGeometry(.3, .35, 4, 24, 3), () => new THREE.TorusGeometry(1, .2, 8, 20), () => new THREE.SphereGeometry(.7, 16, 10), () => new THREE.PlaneGeometry(9, 7, 6, 5)];
  return Array.from({ length: 5 }, (_, m) => {
    const parts = Array.from({ length: 40 }, (_, i) => { const g = kinds[(i + m) % kinds.length]!(); g.rotateY(i % 3 ? 0 : r() * 6).rotateX(i % 4 ? 0 : r()).translate(r() * 40 - 20, r() * 8, r() * 30 - 15); return g.toNonIndexed(); });
    const mesh = new THREE.Mesh(mergeGeometries(parts), mat); mesh.position.set(m * 3.1, -m, 2); mesh.rotation.y = m * .3; mesh.updateMatrixWorld(true); return mesh;
  });
};
for (const precise of [false, true]) test(`the fast packer lands on the first one's layout, bit for bit (${precise ? 'layout 3' : 'layout 1'})`, () => {
  const a = first(scene(), 2048, .25, precise ? 10 : 3, precise), b = packLayout(scene(), 2048, .25, precise ? 10 : 3, precise);
  assert.equal(b.density, a.density); assert.deepEqual(b.charts, a.charts); assert.ok(a.charts.length > 100);
  a.meshes.forEach((m, i) => {
    const n = b.meshes[i]!; assert.equal(n.hash, m.hash); assert.deepEqual(n.uv1, m.uv1);
    assert.deepEqual(n.mesh.geometry.attributes.lightmapOff?.array, m.mesh.geometry.attributes.lightmapOff?.array);
  });
});

test('a screen hung in folds is lit one way all over: no facet of it takes the bake while its neighbour does not', async () => {
  const cloth = (name: string) => {
    const g = new THREE.PlaneGeometry(4, 4, 72, 24), p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) p.setZ(i, (Math.sin(p.getX(i) * 20) * .043 + Math.sin(p.getX(i) * 8 + .5) * .022) * (.7 + .3 * (p.getY(i) + 2) / 4));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name })); m.updateMatrixWorld(true); return m;
  };
  const share = async (name: string) => {
    const mesh = cloth(name), layout = await packLayoutAsync([mesh], 2048, .02, 10, true), off = mesh.geometry.attributes.lightmapOff, n = mesh.geometry.attributes.position!.count;
    let k = 0; if (off) for (let i = 0; i < n; i++) k += off.getX(i); return { live: k / n, charts: layout.charts.length, hash: layout.meshes[0]!.hash };
  };
  const wall = await share('Wall'), screen = await share('Screen cloth');
  assert.ok(wall.live > 0 && wall.live < 1, `the folds do tear the bake (${wall.live})`);
  assert.equal(screen.live, 1);
  assert.deepEqual([screen.charts, screen.hash], [wall.charts, wall.hash], 'the baked picture is laid out as before');
});
