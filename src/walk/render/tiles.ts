// The terrain kit's ground in tiles, for the phone tier: one mesh 1 km across is drawn whole wherever the eye looks; in tiles, only what is in
// view. Call after the bake has been applied (the bake hashes the ground's vertices). The vertices are the same ones, packed smaller.
import * as THREE from 'three';
import { freeOnUpload } from './slim.ts';

/** Replaces `ground` by tiles about `size` metres across (whole grid cells, so no seams) and returns them. */
export function tileGround(ground: THREE.Mesh, size = 60): THREE.Mesh[] {
  const g = ground.geometry, pos = g.attributes.position as THREE.BufferAttribute, index = g.index!, tri = index.count / 3;
  const box = new THREE.Box3().setFromBufferAttribute(pos), nx = Math.max(1, Math.round((box.max.x - box.min.x) / size)), nz = Math.max(1, Math.round((box.max.z - box.min.z) / size));
  const cell = (v: number, lo: number, hi: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * n)));
  // a cell's two triangles share their first vertex's row and column neighbours: sort by the pair's middle
  const home = new Uint16Array(tri), count = new Uint32Array(nx * nz + 1), i = index.array;
  for (let t = 0; t < tri; t += 2) {
    const a = i[t * 3]!, d = i[t * 3 + 5]!, x = (pos.getX(a) + pos.getX(d)) / 2, z = (pos.getZ(a) + pos.getZ(d)) / 2;
    home[t] = home[t + 1] = cell(z, box.min.z, box.max.z, nz) * nx + cell(x, box.min.x, box.max.x, nx);
    count[home[t]! + 1]! += 2;
  }
  for (let k = 0; k < nx * nz; k++) count[k + 1]! += count[k]!;
  const sorted = new (pos.count > 65535 ? Uint32Array : Uint16Array)(index.count), next = count.slice();
  for (let t = 0; t < tri; t++) { const at = next[home[t]!]!++ * 3; sorted[at] = i[t * 3]!; sorted[at + 1] = i[t * 3 + 1]!; sorted[at + 2] = i[t * 3 + 2]!; }
  const attrs: Record<string, THREE.BufferAttribute> = {}, order = new THREE.BufferAttribute(sorted, 1);
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    if (name === 'normal') { const n = new Int16Array(a.count * 4); for (let k = 0; k < a.count; k++) for (let j = 0; j < 3; j++) n[k * 4 + j] = Math.round(a.getComponent(k, j) * 32767); attrs[name] = new THREE.BufferAttribute(n, 4, true); }
    else if (name === 'uv1') { const n = new Uint16Array(a.count * 2); for (let k = 0; k < n.length; k++) n[k] = Math.round(THREE.MathUtils.clamp(a.array[k]!, 0, 1) * 65535); attrs[name] = new THREE.BufferAttribute(n, 2, true); }
    else if (name === 'groundMask') { const n = new Uint8Array(a.count * 4); for (let k = 0; k < a.count; k++) for (let j = 0; j < 3; j++) n[k * 4 + j] = Math.round(THREE.MathUtils.clamp(a.getComponent(k, j), 0, 1) * 255); attrs[name] = new THREE.BufferAttribute(n, 4, true); }
    else attrs[name] = a;
  }
  const out: THREE.Mesh[] = [], v = new THREE.Vector3();
  for (let k = 0; k < nx * nz; k++) {
    const from = count[k]! * 3, to = count[k + 1]! * 3;
    if (to === from) continue;
    const form = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(attrs)) form.setAttribute(name, a);
    form.setIndex(order); form.setDrawRange(from, to - from);
    form.boundingBox = new THREE.Box3(); for (let j = from; j < to; j++) form.boundingBox.expandByPoint(v.fromBufferAttribute(pos, sorted[j]!));
    form.boundingSphere = form.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(form, ground.material);
    m.name = `${ground.name} · tile`; m.receiveShadow = ground.receiveShadow; m.castShadow = ground.castShadow; m.userData = { ...ground.userData }; delete m.userData.lightmapPlanar;
    ground.add(m); out.push(m);
  }
  for (const m of out) freeOnUpload(m.geometry);
  // the ground itself stays in the scene (the walk may move or hide it) with nothing of its own to draw
  const none = new THREE.BufferGeometry(); none.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); none.setIndex([]); none.boundingSphere = new THREE.Sphere(new THREE.Vector3(), -1e9);
  g.dispose(); ground.geometry = none;
  return out;
}
