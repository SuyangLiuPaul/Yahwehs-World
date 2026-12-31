// Simpler forms by distance on a phone (render/lod.ts, public/walks/assets/lods.bin), the ground in tiles (render/tiles.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { packFromGltf, PROP_GEOMETRY } from '../../src/walk/ark-animals.ts';
import { faceted, roundFaceted } from '../../src/walk/ark-animals-coat.ts';

registerHooks({ load: (url, context, next) => (/src\/walk\/render\/(lod|tiles|slim)\.ts$/.test(url)
  ? { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8')).replaceAll('import.meta.env.DEV', 'false'), shortCircuit: true } : next(url, context)) });
const { Herd, Lods, PIXELS, levelsOf, pick, readLods, viewOf } = await import('../../src/walk/render/lod.ts');
const { tileGround } = await import('../../src/walk/render/tiles.ts');
await MeshoptDecoder.ready;
const file = (p: string) => { const b = readFileSync(new URL(`../../${p}`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
readLods(file('public/walks/assets/lods.bin'));
/** a glb's meshes, without its pictures */
const meshes = async (path: string) => {
  const b = Buffer.from(file(path)), n = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + n).toString());
  delete json.textures; delete json.images; json.materials = json.materials?.map(() => ({})); json.extensionsUsed = json.extensionsUsed?.filter((x: string) => !/texture/i.test(x)); json.extensionsRequired = json.extensionsRequired?.filter((x: string) => !/texture/i.test(x));
  let s = JSON.stringify(json); while (Buffer.byteLength(s) % 4) s += ' ';
  const head = Buffer.alloc(20), body = Buffer.from(s), rest = b.subarray(20 + n); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + body.length + rest.length, 8); head.writeUInt32LE(body.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const all = Buffer.concat([head, body, rest]), out: THREE.Mesh[] = [];
  (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(all.buffer.slice(all.byteOffset, all.byteOffset + all.length) as ArrayBuffer, '')).scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
};
const triangles = (g: THREE.BufferGeometry) => g.index!.count / 3;

test('the shipped lists fit the shipped models: every figure has them, full size and small copy alike', async () => {
  const figures = ['public/models/ox.glb', 'public/models/camel.glb', 'public/models/dove.glb', 'public/models/raven.glb', 'public/models/man.glb', 'public/models/woman.glb'];
  for (const path of [...figures, ...figures.map((p) => p.replace('public/', 'public/lite/')), 'public/models/walkers/man.glb', 'public/models/walkers/woman.glb', 'public/walks/assets/ph-shrub_03.glb', 'public/walks/assets/ph-shrub_04.glb']) {
    for (const m of await meshes(path)) {
      const { levels, shadow } = levelsOf(m.geometry);
      assert.ok(levels.length >= 1 && shadow, `${path} has simpler forms (run scripts/figure-lods.mjs)`);
      let last = triangles(m.geometry), error = 0;
      for (const l of levels) {
        const share = l.error / m.geometry.boundingSphere!.radius;   // the lite copies hold their places in other units
        assert.ok(share > 0.001 && share < 0.12, `${path}: strays by ${share} of its radius`);
        assert.ok(triangles(l.geometry) < last * 0.5 && l.error > error); last = triangles(l.geometry); error = l.error;
        assert.equal(l.geometry.attributes.position, m.geometry.attributes.position, 'the vertices are shared');
        assert.ok(Math.max(...l.geometry.index!.array) < m.geometry.attributes.position!.count);
      }
    }
  }
  const read = async () => { const m = (await meshes('public/models/ark-animals.glb'))[0]!; return packFromGltf({ scene: m.parent!.parent ?? m.parent! }); }, pack = await read();
  assert.ok(pack.size > 80);
  for (const [id, g] of pack) { const { levels, shadow } = levelsOf(g); if (triangles(g) > 520) assert.ok(shadow && triangles(shadow) <= 300 + triangles(g) * 0.1, id); if (id !== 'stag') assert.equal(levels.length, 0, `${id} is seen whole at any distance`); }
  // the beasts of flat planes are rounded first; the first list stands for the whole at any distance, so a herd of them is two draws at most
  const round = await read(); roundFaceted(round);
  for (const id of faceted) {
    const g = round.get(id)!, was = triangles(pack.get(id)!), { levels, shadow } = levelsOf(g);
    assert.ok(levels.length === 2 && shadow, `${id}: the rounded coat has its lists (run scripts/figure-lods.mjs)`);
    assert.equal(levels[0]!.error, 0); assert.ok(triangles(levels[0]!.geometry) <= 900 && triangles(levels[1]!.geometry) < was * 0.8 && triangles(shadow) <= 250, id);
    for (const l of levels) assert.ok(Math.max(...l.geometry.index!.array) < g.attributes.position!.count);
  }
  for (const shape of ['bales', 'sacks', 'jars'] as const) assert.equal(levelsOf(PROP_GEOMETRY[shape]()).levels.length, 2, shape);
});

test('a simpler form strays less than half a pixel, and standing at the line does not flicker', () => {
  const g = new THREE.BufferGeometry(), levels = [{ geometry: g, error: 0.005 }, { geometry: g, error: 0.03 }], px = 1300;
  let was = 0; const line: number[] = [];
  for (let d = 0.2; d < 120; d += 0.05) { const n = pick(levels, 1, d, px, was); if (n) assert.ok((levels[n - 1]!.error * px) / d <= PIXELS * 1.2 + 1e-9); if (n !== was) line.push(d); was = n; }
  assert.deepEqual(line.map(Math.round), [13, 78]);
  assert.equal(pick(levels, 1, 76, px, 2), 2); assert.equal(pick(levels, 1, 76, px, 1), 1);
});

function stage() {
  const camera = new THREE.PerspectiveCamera(50, 0.5, 0.1, 500), only: THREE.InstancedMesh[] = [], fits: ((f: THREE.Frustum, least: number) => void)[] = [];
  return { camera, height: 700, stats: { dpr: 2 }, onFrame() {}, cascades: { lights: [0, 1], castWith() {}, castOnly(o: THREE.InstancedMesh, _i: number, f: (x: THREE.Frustum, least: number) => void) { only.push(o); fits.push(f); } }, only, fits };
}
test('a herd draws each beast in view once, in the form its distance asks for, and casts all of them', async () => {
  const s = stage(), ox = (await meshes('public/models/ox.glb'))[0]!, scene = new THREE.Group(), all = new THREE.InstancedMesh(ox.geometry, new THREE.MeshBasicMaterial(), 40);
  for (let i = 0; i < 40; i++) { all.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, 40 - i * 4)); all.setColorAt(i, new THREE.Color(i / 40, 0, 0)); }
  all.castShadow = true; scene.add(all); scene.updateMatrixWorld(true);
  const lods = new Lods(s as never), herd = lods.herd(all); lods.update();
  assert.ok(!all.parent, 'the source itself is not drawn');
  assert.ok(new THREE.Box3().setFromObject(scene).equals(new THREE.Box3().setFromObject(all)), 'the scene keeps its bounds, which the sun\'s depth range is fitted to');
  const z = herd.parts.map((m: THREE.InstancedMesh) => Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[i * 16 + 14]!));
  assert.equal(new Set(z.flat()).size, z.flat().length);
  assert.ok(z.flat().every((v: number) => v <= 2) && z.flat().length >= 28, `in front of the eye only: ${z.flat().length}`);
  assert.ok(z[1]!.length > 3 && z[2]!.length > 3 && Math.min(...z[0]!) > Math.max(...z[1]!) && Math.min(...z[1]!) > Math.max(...z[2]!), 'nearest whole, then simpler');
  const first = z[1]![0]!, part = herd.parts[1]!; assert.ok(Math.abs(part.instanceColor!.array[0]! - (40 - first) / 160) < 1e-6, 'each keeps its own colour');
  const everywhere = new THREE.Frustum().setFromProjectionMatrix(new THREE.OrthographicCamera(-500, 500, 500, -500, -500, 500).projectionMatrix);
  s.fits[0]!(everywhere, 0.1); assert.equal(s.only[0]!.count, 40, 'what is behind the eye still casts');
  void Herd; void viewOf;
});

test('a figure that cannot be seen is not drawn and still casts', async () => {
  const s = stage(), ox = (await meshes('public/models/ox.glb'))[0]!, scene = new THREE.Group(), whole = ox.geometry; scene.add(ox); ox.position.z = -40; scene.updateMatrixWorld(true);
  let cast: THREE.BufferGeometry | null = null, seen = false; s.cascades.castWith = ((_m: THREE.Mesh, g: THREE.BufferGeometry) => { cast = g; }) as never;
  const lods = new Lods(s as never); lods.add(scene, () => seen); lods.update();
  assert.ok(!lods.view.frustum.intersectsObject(ox) && ox.visible && triangles(cast!) < 2000);
  assert.deepEqual(Object.keys(ox.geometry.attributes), Object.keys(whole.attributes), 'the same vertex data: another set would build another shader in mid-walk');
  seen = true; lods.update();
  assert.ok(lods.view.frustum.intersectsObject(ox) && ox.geometry !== whole && ox.geometry.attributes.position === whole.attributes.position);
});

test('a person at arm\'s length is whole in every copy, at 60 m simpler', async () => {
  for (const path of ['public/models/man.glb', 'public/lite/models/man.glb']) {
    const s = stage(), man = (await meshes(path))[0]!, group = new THREE.Group(), whole = man.geometry; let root: THREE.Object3D = man; while (root.parent) root = root.parent;
    group.add(root); group.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(group); group.scale.setScalar(1.72 / (box.max.y - box.min.y));
    const lods = new Lods(s as never); lods.add(group); const at = (z: number) => { group.position.z = -z; group.updateMatrixWorld(true); lods.update(); return man.geometry; };
    assert.equal(at(1.5), whole, path); assert.equal(at(4), whole, path); assert.ok(triangles(at(60)) < 6000, path);
  }
});

test('ground tiles hold every triangle once', () => {
  const g = new THREE.PlaneGeometry(400, 400, 80, 80).rotateX(-Math.PI / 2); g.setAttribute('groundMask', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count * 3).fill(0.4), 3)); g.deleteAttribute('uv');
  const was = Array.from(g.index!.array), at = g.attributes.position!, ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial());
  const list = (i: ArrayLike<number>, from = 0, n = i.length) => Array.from({ length: n / 3 }, (_, t) => [0, 1, 2].map((k) => i[from + t * 3 + k]).join());
  const tiles = tileGround(ground, 60) as THREE.Mesh[], now = tiles.flatMap((m) => list(m.geometry.index!.array, m.geometry.drawRange.start, m.geometry.drawRange.count));
  assert.deepEqual(now.sort(), list(was).sort());
  assert.ok(tiles.length >= 36 && tiles.every((m) => m.geometry.boundingSphere!.radius < 60 && m.geometry.attributes.position === at));
  assert.equal(ground.geometry.index!.count, 0);
  const ahead = new THREE.Frustum().setFromProjectionMatrix(new THREE.PerspectiveCamera(60, 1, 0.1, 900).projectionMatrix); ground.position.z = -300; ground.updateMatrixWorld();
  assert.ok(!ahead.intersectsObject(ground), 'the empty shape is never in view (its shader would be built late)');
});

test('the shorter lists are served from a folder the gallery publishes, outside /models (which goes out gzipped)', async () => {
  const { isExcluded } = await import('../../scripts/lib/vite-gallery-surface.mjs');
  assert.equal(isExcluded('walks/assets/lods.bin'), false); assert.equal(isExcluded('models/lods.bin'), true);
  assert.match(Buffer.from(file('src/walk/render/lod.ts')).toString(), /fetch\('\/walks\/assets\/lods\.bin'\)/);
});
