import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWalks } from './fixtures/walk-builders.ts';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const at = (p: string) => new URL(`../../${p}`, import.meta.url), text = (p: string) => readFileSync(at(p), 'utf8');
const packFile = readFileSync(at('public/walks/assets/phone-lod.bin'));
const packBytes = packFile.buffer.slice(packFile.byteOffset, packFile.byteOffset + packFile.length) as ArrayBuffer;
globalThis.fetch = (async () => new Response(packBytes)) as typeof fetch;
const L = await import('../../src/walk/phone-lod.ts'), W = await import('../../src/walk/phone-walks.ts');

/** the model as the page's loader hands it over, its pictures left out */
async function model(path: string) {
  const b = readFileSync(at(path)), n = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + n).toString());
  delete json.images; delete json.textures; json.materials = [{ pbrMetallicRoughness: {} }];
  const raw = JSON.stringify(json), chunk = Buffer.from(raw + ' '.repeat((4 - Buffer.byteLength(raw) % 4) % 4)), data = Buffer.concat([Buffer.alloc(20), chunk, b.subarray(20 + n)]);
  data.write('glTF'); data.writeUInt32LE(2, 4); data.writeUInt32LE(data.length, 8); data.writeUInt32LE(chunk.length, 12); data.writeUInt32LE(0x4e4f534a, 16);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer, '');
  let mesh!: THREE.Mesh; g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh ??= o as THREE.Mesh; }); return mesh;
}
const camera = (x: number, y: number, z: number, tx: number, ty: number, tz: number) => { const c = new THREE.PerspectiveCamera(78, 380 / 714, .04, 6000); c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.updateMatrixWorld(true); return c; };
/** triangles three.js would send for one picture (or one shadow map, by its hook) from this eye */
function drawn(root: THREE.Object3D, cam: THREE.Camera, shadow = false) {
  const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert())); let n = 0;
  root.traverseVisible((o) => {
    const m = o as THREE.InstancedMesh; if (!m.isMesh || (shadow ? !m.castShadow : !f.intersectsObject(m))) return;
    if (shadow) m.onBeforeShadow(null as never, m, cam, cam, m.geometry, null as never, null as never); else m.onBeforeRender(null as never, null as never, cam, m.geometry, null as never, null as never);
    n += Math.min(m.geometry.drawRange.count, m.geometry.index?.count ?? m.geometry.attributes.position!.count) / 3 * (m.isInstancedMesh ? m.count : 1);
  });
  return Math.round(n);
}

test('every packed level belongs to a model that is shipped, picks only its vertices, and gets lighter', async () => {
  const pack = await L.readPack(packBytes);
  for (const path of ['models/walkers/man', 'models/walkers/woman', 'models/walkers/priest', 'models/man', 'models/woman', 'models/priest', 'models/lamb', 'models/goat', 'lite/models/man', 'lite/models/woman', 'lite/models/priest', 'lite/models/lamb', 'lite/models/goat', 'models/walks-b/lion', 'walks/assets/ph-shrub_04']) {
    const mesh = await model(`public/${path}.glb`), full = mesh.geometry.index!.count, vertices = mesh.geometry.attributes.position!.count, before = Array.from(mesh.geometry.index!.array);
    assert.ok(L.withLevels(mesh.geometry, pack), `${path}: no levels; run scripts/phone-lod-pack.mjs again`);
    const index = mesh.geometry.index!; assert.deepEqual(Array.from(index.array.slice(0, full)), before, 'the full model comes first, untouched');
    for (let i = full; i < index.count; i++) assert.ok(index.getX(i) < vertices);
    L.useLevels(mesh); mesh.geometry.computeBoundingSphere(); mesh.scale.setScalar(1 / mesh.geometry.boundingSphere!.radius); mesh.position.copy(mesh.geometry.boundingSphere!.center).multiplyScalar(-mesh.scale.x);
    const from = (d: number, shadow = false) => drawn(mesh, camera(0, 0, d, 0, 0, 0), shadow); mesh.updateMatrixWorld(true);
    assert.equal(from(3), full / 3, `${path}: the whole model beside the visitor`);
    assert.ok(from(60) < full / 3 * .14, `${path}: ${from(60)} triangles at sixty metres`);
    assert.ok(from(3, true) <= Math.max(6000, full / 3 * .4), `${path}: ${from(3, true)} triangles in a shadow map`);
  }
});

test('splitting a batch keeps every triangle once, in pieces that say truly where they are', () => {
  const geo = new THREE.TorusKnotGeometry(20, 4, 400, 24).toNonIndexed(), key = (g: THREE.BufferGeometry, i: number) => [0, 1, 2].map((k) => { const v = g.index ? g.index.getX(i + k) : i + k, p = g.attributes.position!; return `${p.getX(v)},${p.getY(v)},${p.getZ(v)}`; }).join(' ');
  const want = Array.from({ length: geo.attributes.position!.count / 3 }, (_, t) => key(geo, t * 3)).sort(), mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial()), pieces = L.splitMesh(mesh, 1500), got: string[] = [];
  assert.ok(pieces.length > 8 && pieces[0] === mesh);
  for (const p of pieces) {
    const { start, count } = p.geometry.drawRange, v = new THREE.Vector3(); assert.ok(count <= 4500);
    for (let i = start; i < start + count; i += 3) got.push(key(p.geometry, i));
    for (let i = start; i < start + count; i++) assert.ok(p.geometry.boundingSphere!.distanceToPoint(v.fromBufferAttribute(p.geometry.attributes.position as THREE.BufferAttribute, p.geometry.index!.getX(i))) < 1e-3);
  }
  assert.deepEqual(got.sort(), want);
  assert.ok(pieces[0]!.geometry.attributes.position!.count < want.length, 'equal vertices are joined');
});

test('a small batch that keeps rounded and flat edges in one list is lightened from its rounded ones alone', async () => {
  // two faces: 54 numbers each rounded, one triangle always drawn, 6 each flat, as render/slim.ts writes them
  const list = [...Array(108).fill(0).map((_, i) => i % 9), 9, 10, 11, ...Array(12).fill(0).map((_, i) => 12 + i % 4)];
  for (const [start, count] of [[108, 15], [0, 111]] as const) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48).map((_, i) => (i * 7) % 5), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(48), 3));
    g.setIndex(list); g.setDrawRange(start, count);
    const scene = new THREE.Scene(), held = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); held.name = 'batch'; scene.add(held);
    await L.lighten(scene, new THREE.PerspectiveCamera(), [scene]);
    g.setDrawRange(0, 1);   // whoever holds the batch goes on switching it
    const drawn = scene.children.filter((o) => o.name === 'batch') as THREE.Mesh[], used = drawn.flatMap((m) => [...m.geometry.index!.array].slice(m.geometry.drawRange.start, Math.min(1e9, m.geometry.drawRange.start + m.geometry.drawRange.count)));
    assert.equal(used.length, 111); assert.ok(used.every((v) => v < 12), 'a flat face lies over the rounded edges');
  }
});
test('thinning never opens a closed form, and never joins the two sides of a seam in a picture', () => {
  const open = (g: THREE.BufferGeometry, tri: Uint32Array) => { const e = new Map<string, number>(), p = g.attributes.position!, k = (i: number) => `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`; for (let t = 0; t < tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = k(tri[t + j]!), b = k(tri[t + (j + 1) % 3]!); if (a === b) continue; const s = a < b ? `${a}|${b}` : `${b}|${a}`; e.set(s, (e.get(s) ?? 0) + 1); } return [...e.values()].filter((n) => n % 2).length; };
  const ball = new THREE.SphereGeometry(.4, 200, 140).toNonIndexed(), tri = L.weld(ball);
  for (const size of [.016, .03, .06]) { const l = L.cluster(ball, tri, size, true); assert.ok(l.length < tri.length * .9); assert.equal(open(ball, l), 0, `the ball stays closed at ${size}`); }
  // a roof with rounded edges: its broad top keeps facing up
  const roof = new RoundedBoxGeometry(6, .3, 3, 3, .02).toNonIndexed(), rt = L.weld(roof), N = roof.attributes.normal!, rp = roof.attributes.position!, top = L.cluster(roof, rt, .055); assert.ok(top.length < rt.length * .8);
  for (let t = 0; t < top.length; t += 3) { const v = [0, 1, 2].map((j) => top[t + j]!); const e = Math.max(...[0, 1, 2].map((j) => Math.hypot(rp.getX(v[j]!) - rp.getX(v[(j + 1) % 3]!), rp.getZ(v[j]!) - rp.getZ(v[(j + 1) % 3]!)))); if (e > 6.5 && v.every((i) => rp.getY(i) > .12)) for (const i of v) assert.ok(N.getY(i) > .97, `a corner of the roof looks ${N.getY(i).toFixed(2)} up`); }
  // two halves of one plate, each on its own part of the atlas: no triangle left may run from one part to the other
  const plate = new THREE.PlaneGeometry(1, 1, 60, 60).toNonIndexed(), uv = plate.attributes.uv!, uv1 = new Float32Array(uv.count * 2);
  for (let t = 0; t < uv.count; t += 3) { const right = (uv.getX(t) + uv.getX(t + 1) + uv.getX(t + 2)) / 3 > .5; for (let j = 0; j < 3; j++) { uv1[(t + j) * 2] = uv.getX(t + j) * .2 + (right ? .7 : 0); uv1[(t + j) * 2 + 1] = uv.getY(t + j) * .2; } }
  plate.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); const pt = L.weld(plate), a = plate.attributes.uv1!;
  const l = L.cluster(plate, pt, .055); assert.ok(l.length < pt.length * .6);
  for (let t = 0; t < l.length; t += 3) { const u = [0, 1, 2].map((j) => a.getX(l[t + j]!)); assert.ok(Math.max(...u) - Math.min(...u) < .1); }
});

const walks = await buildWalks(), C = .445;
const cases = [
  // [walk, its group, settings, eyes (metres): x y z, looking at, most triangles, and the share of before]
  ['temple', walks.temple.group, W.templeOnPhone(C, walks.temple.anchors.lampstands), [[60, 1.7, 0, 0, 4, 0], [12, 3, 0, -4, 2, 0], [-6, 3, 0, -12, 3, 0]], 960_000, .4],
  ['tabernacle', walks.tabernacle.group, W.tabernacleOnPhone(C), [[33, 1.7, 0, 0, 1.7, 0], [-4, 1.7, 0, -12, 1.5, 0]], 330_000, .82],
  ['palace', walks.palace.group, W.palaceOnPhone(), [[0, 8, -72 * C, 40, 6, -72 * C], [0, 3, -30, 0, 3, 0]], 720_000, .62],
] as const;
for (const [name, group, options, eyes, most, share] of cases) test(`the ${name}: a phone sends fewer triangles, and nothing that can be seen is gone`, async () => {
  const scene = new THREE.Scene(); scene.add(group); scene.updateMatrixWorld(true);
  group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = m.userData.noCast !== true; });
  const cams = eyes.map((e) => camera(...(e as [number, number, number, number, number, number]))), before = cams.map((c) => drawn(scene, c)), shade = drawn(scene, cams[0]!, true);
  const eye = new THREE.PerspectiveCamera(), rooms = await L.lighten(scene, eye, [group], options);
  const covers: THREE.Mesh[] = []; group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && /Goat hair|skins|curtain|Limestone|paving/i.test(`${m.name} ${(m.material as THREE.Material).name}`)) covers.push(m); });
  cams.forEach((c, i) => {
    eye.position.copy(c.position); eye.updateMatrixWorld(true); rooms(); const n = drawn(scene, c);
    assert.ok(n < most && n < before[i]! * share, `${name} from ${eyes[i]}: ${n} triangles, ${before[i]} before`);
    for (const m of covers) assert.ok(m.visible, `${m.name} is hidden from ${eyes[i]}`);
  });
  assert.ok(drawn(scene, cams[0]!, true) < shade * .6, `shadows: ${drawn(scene, cams[0]!, true)} triangles, ${shade} before`);
});

test('the tabernacle lightens itself on the phone tier alone, after the bake has been matched and before the warm-up draw', () => {
  const s = text('src/walk/main.ts'), bake = s.indexOf('await stage.useBake()'), call = s.indexOf("if (stage.tier === 'phone') { toRooms = await lighten("), warm = s.indexOf('await stage.precompile()');
  assert.ok(bake > 0 && call > bake && warm > call); assert.equal(s.split('await lighten(').length, 2);
  assert.ok(s.indexOf("if (stage.tier === 'phone') freePictures(") > warm);
  for (const line of text('src/walk/hill-dress.ts').split('\n')) if (line.includes('joinLevels([')) assert.match(line, /o\.phone \? joinLevels/);
});
