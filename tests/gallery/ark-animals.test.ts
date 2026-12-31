// The ark's animals (Gen 6:19–20; 7:2–3, 8–9): at least 30 kinds aboard, in pairs, every one dynamic and never baked.
// No browser: the pack is parsed from the shipped file, the layout is run on a stall grid shaped like ark.ts's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const lightmapUrl = new URL('../../src/walk/render/lightmap.ts', import.meta.url).href;
const moduleUrl = (source: string) => `data:text/javascript,${encodeURIComponent(source)}`;
const stubs: Record<string, string> = {
  '../quality.ts': moduleUrl("export const QUALITY = { tier: 'desktop' };"),
  './chunks.ts': moduleUrl('export const WALK_ENV = {};'),
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === lightmapUrl && stubs[specifier]) return { url: stubs[specifier], shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === lightmapUrl) {
      const source = stripTypeScriptTypes(readFileSync(new URL(url), 'utf8')).replaceAll('import.meta.env.DEV', 'true');
      return { format: 'module', source, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
const { lightmapTargets } = await import(lightmapUrl);
const { batchStatic } = await import('../../src/walk/craft.ts');
const { ANIMAL_KINDS, PACK_KINDS, animalTally } = await import('../../src/walk/ark-animals-data.ts');
const { ANIMAL_CREDITS } = await import('../../src/walk/ark-animals-credits.ts');
const { buildArkAnimals, packFromGltf } = await import('../../src/walk/ark-animals.ts');

const root = new URL('../../', import.meta.url);
const packFile = new URL('public/models/ark-animals.glb', root);
const MiB = 1024 * 1024;

const pack = await new Promise<ReturnType<typeof packFromGltf>>((resolve, reject) => {
  const b = readFileSync(packFile);
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', (g) => resolve(packFromGltf(g)), reject);
});

// A stall grid shaped like ark.ts's rooms: 5 cubits apart, 16 deep, the nave between; the ox and camels' stalls and the
// second deck's provision bays taken, as ark.ts takes them.
const C = 0.445;
function spaces() {
  const pens: any[] = [];
  for (const deck of [0, 1, 2]) for (const side of [1, -1]) for (let k = 0; k < 58; k++) {
    if (deck === 0 && (k === 30 || k === 31)) continue;            // the cross-aisle
    pens.push({ deck, side, k, cx: (-146.5 + 5 * k) * C, frontZ: side * 8 * C, backZ: side * 24 * C, y: (deck * 10 + 0.5) * C,
      trough: deck === 0 && ((k >= 7 && k <= 17) || (k >= 20 && k <= 28)), railTop: ((deck * 10 + 0.5) + 1.65 + 0.12) * C });
  }
  const occupied = new Set<string>();
  for (let n = 8; n <= 14; n++) for (const sz of [1, -1]) occupied.add(`0:${sz}:${n}`);
  occupied.add('0:1:21'); occupied.add('0:-1:23');
  for (const p of pens) if (p.deck === 1 && p.k % 3 === 0 && Math.abs(p.cx) < 108 * C) occupied.add(`1:${p.side}:${p.k}`);
  return { cubit: C, pens, occupied, gangway: { footZ: -40 * C, headZ: -25.5 * C, y0: -2.6 * C, y1: 0.5 * C, halfW: 3.2 * C, surface: 0.3 * C } };
}

const CLEAN_BEASTS = ['ox', 'sheep', 'goat', 'gazelle', 'stag', 'ibex', 'roedeer', 'antelope', 'bighorn', 'muledeer', 'reindeer', 'bison', 'ankole', 'elk'];
const CLEAN_BIRDS = ['dove', 'pigeon', 'turtledove', 'quail', 'partridge', 'hen', 'rooster', 'duck', 'goose', 'pheasant'];
const UNCLEAN_BIRDS = ['raven', 'eagle', 'ostrich', 'emu', 'hornbill', 'barnowl', 'hornedowl', 'stork', 'heron', 'macaw', 'toucan', 'flamingo', 'pelican', 'hawk', 'osprey', 'vulture', 'crane'];
const UNCLEAN_OTHERS = ['camel', 'rabbit', 'hare', 'fox', 'raccoon', 'beaver', 'squirrel', 'hedgehog', 'mouse', 'badger', 'otter', 'hyena', 'snowleopard', 'polarbear', 'sloth', 'armadillo', 'anteater', 'porcupine',
  'cobra', 'anaconda', 'lizard', 'gecko', 'frog', 'treefrog', 'alligator', 'pig', 'elephant', 'lion', 'horse', 'donkey'];

test('there are at least 70 kinds aboard, and every count follows the clean and unclean rule (Gen 7:2–3)', () => {
  const t = animalTally();
  assert.ok(t.kindsInside + t.kindsYard >= 70, `${t.kindsInside + t.kindsYard} kinds in all`);
  assert.ok(t.kindsInside >= 70, `${t.kindsInside} kinds inside`);
  assert.equal(new Set(ANIMAL_KINDS.map((k: any) => k.id)).size, ANIMAL_KINDS.length, 'duplicate kind');
  // clean = seven and seven; unclean = one pair; nothing in between, for every kind
  for (const k of ANIMAL_KINDS) assert.equal(k.count, k.clean ? 14 : 2, `${k.id}: ${k.count} but ${k.clean ? 'clean' : 'unclean'}`);
  const kind = (id: string) => ANIMAL_KINDS.find((k: any) => k.id === id);
  for (const id of CLEAN_BEASTS) { assert.ok(kind(id)?.clean, `${id} is clean (chews the cud, parts the hoof)`); assert.equal(kind(id)!.count, 14); }
  for (const id of CLEAN_BIRDS) { assert.ok(kind(id)?.clean, `${id} is a clean bird`); assert.equal(kind(id)!.count, 14); }
  for (const id of [...UNCLEAN_BIRDS, ...UNCLEAN_OTHERS]) { assert.ok(kind(id), id); assert.ok(!kind(id)!.clean, `${id} is unclean`); assert.equal(kind(id)!.count, 2); }
  // an unclean bird never comes in sevens
  for (const k of ANIMAL_KINDS.filter((k: any) => k.perch || (k.pen === 'cage'))) assert.equal(k.count, 2, k.id);
  for (const k of ANIMAL_KINDS) assert.ok(k.h || k.len, `${k.id} has no size`);
  assert.ok(t.kindsYard >= 4, 'a line of pairs on the gangway (Gen 7:8–9)');
});

test('every pack kind is in the shipped pack, and the pack is small', () => {
  assert.ok(existsSync(packFile));
  assert.ok(statSync(packFile).size <= 8 * MiB, 'the animals\' share is 8 MiB at most');
  for (const k of PACK_KINDS) {
    const g = pack.get(k.id);
    assert.ok(g, `${k.id} is not in public/models/ark-animals.glb`);
    assert.ok(g.getAttribute('color') && g.getAttribute('normal'), `${k.id}: baked colour and normals`);
    assert.ok(g.index!.count / 3 <= 2300, `${k.id}: ${g.index!.count / 3} triangles`);
  }
  for (const k of ANIMAL_KINDS.filter((k: any) => k.legacy)) assert.ok(existsSync(new URL(`public/models/${k.id}.glb`, root)), `${k.id}.glb`);
});

test('every pack kind has a CC0 or CC-BY credit, and nothing else', () => {
  for (const k of PACK_KINDS) assert.ok(ANIMAL_CREDITS.some((c: any) => c.id === k.id), `${k.id} has no credit`);
  for (const c of ANIMAL_CREDITS) {
    assert.ok(c.licence === 'CC0 1.0' || c.licence === 'CC-BY 3.0', `${c.id}: ${c.licence}`);
    assert.ok(c.author && c.title && /^https:\/\//.test(c.url), `${c.id}: incomplete credit`);
  }
});

test('the ark\'s animals are all dynamic, instanced, and never baked', () => {
  const a = buildArkAnimals(pack, spaces());
  const kinds = new Set<string>();
  a.group.traverse((o: any) => {
    if (!o.isMesh) return;
    assert.ok(o.isInstancedMesh, `${o.name}: one draw per kind`);
    assert.equal(o.userData.dynamic, true, `${o.name}: dynamic`);
    assert.equal(o.userData.bakeIgnore, true, `${o.name}: not a bake occluder`);
    if (o.userData.animalKind) kinds.add(o.userData.animalKind);
  });
  const legacyKinds = new Set(a.legacy.map((l: any) => l.id));
  assert.ok(kinds.size + legacyKinds.size + 2 >= 70, `${kinds.size} pack kinds + ${legacyKinds.size} legacy + ox + camel`);
  assert.equal(a.stats.draws, kinds.size + new Set(a.group.children.map((c: any) => c.userData.animalFitting).filter(Boolean)).size, 'one draw per kind, and one per kind of fitting');
  // not a lightmap target, and batchStatic leaves it alone
  const wrap = new THREE.Group(); wrap.add(a.group);
  assert.deepEqual(lightmapTargets([wrap]), []);
  const before = a.group.children.length;
  batchStatic(wrap);
  assert.equal(a.group.children.length, before, 'batchStatic took animals into a static batch');
});

const sizes0 = new Map<string, any>(); for (const [id, g] of pack) { g.computeBoundingBox(); const b = g.boundingBox!; sizes0.set(id, { w: +(b.max.x - b.min.x).toFixed(2), l: +(b.max.z - b.min.z).toFixed(2), h: +(b.max.y - b.min.y).toFixed(2) }); }
test('animals stand in pairs, in their stalls, clear of each other and of the hull', () => {
  const sp = spaces();
  const reserved = new Set(sp.occupied);   // buildArkAnimals takes the stalls it uses: keep what was the ark's own
  const a = buildArkAnimals(pack, sp);
  const kinds = new Map<string, { n: number; pos: THREE.Vector3[]; yaw: number[]; scale: number[] }>();
  const all: THREE.Vector3[] = [];
  const ids: string[] = [];
  for (const mesh of a.group.children as THREE.InstancedMesh[]) {
    const m = new THREE.Matrix4(), p = new THREE.Vector3();
    if (!mesh.userData.animalKind) continue;                 // a fitting, not an animal
    const e = { n: mesh.count, pos: [] as THREE.Vector3[], yaw: [] as number[], scale: [] as number[] };
    const q = new THREE.Quaternion(), sc = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m); m.decompose(p, q, sc); eu.setFromQuaternion(q);
      e.pos.push(p.clone()); e.yaw.push(eu.y); e.scale.push(sc.x); all.push(p.clone()); ids.push(mesh.userData.animalKind);
    }
    kinds.set(mesh.userData.animalKind, e);
  }
  for (const k of PACK_KINDS) {
    const e = kinds.get(k.id);
    assert.ok(e, `${k.id} was not placed`);
    assert.equal(e.n, k.count, `${k.id}: ${e.n} of ${k.count}`);
  }
  // a pair stands together: no two of a pair are further apart than neighbouring stalls (a pair on the gangway: one lane apart)
  for (const k of PACK_KINDS.filter((k: any) => k.count === 2)) {
    const [p, q] = kinds.get(k.id)!.pos;
    assert.ok(p!.distanceTo(q!) <= (k.aisle ? 7.5 : 16 * C + 0.3), `${k.id}: the pair stands ${p!.distanceTo(q!).toFixed(1)} m apart`);
  }
  // the stall's front board never runs through the pair in a low pen, and the pair stays inside its pen
  for (const k of PACK_KINDS.filter((k: any) => k.count === 2 && k.pen === 'low')) {
    const mesh = a.group.children.find((o: any) => o.name === `animals:${k.id}`) as THREE.InstancedMesh, m = new THREE.Matrix4(), P = mesh.geometry.getAttribute('position'), v = new THREE.Vector3();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      let near = 9, far = 0;
      for (let j = 0; j < P.count; j++) { const z = Math.abs(v.fromBufferAttribute(P, j).applyMatrix4(m).z); near = Math.min(near, z); far = Math.max(far, z); }
      assert.ok(far < 8 * C - 0.02 && near > 8 * C - 0.56, `${k.id}#${i} reaches from ${near.toFixed(2)} to ${far.toFixed(2)} m; the board is at ${(8 * C).toFixed(2)}`);
    }
  }
  // not through each other, not through the hull
  for (let i = 0; i < all.length; i++) {
    const p = all[i]!;
    assert.ok(Math.abs(p.x) < 150 * C && Math.abs(p.z) < 24 * C + 40 * C, `animal at ${p.x.toFixed(1)},${p.z.toFixed(1)} outside the ark and its gangway`);
    for (let j = i + 1; j < all.length; j++) assert.ok(Math.hypot(p.x - all[j]!.x, p.z - all[j]!.z) > 0.2 || Math.abs(p.y - all[j]!.y) > 0.3, `two animals at ${p.x.toFixed(2)},${p.z.toFixed(2)}: ${ids[i]}#${i} and ${ids[j]}#${j} y ${p.y.toFixed(2)} ${all[j]!.y.toFixed(2)} dist ${Math.hypot(p.x - all[j]!.x, p.z - all[j]!.z).toFixed(3)}`);
  }
  // a clean kind's fourteen are a herd or a flock, not one long single file of clones: they stand in several rows, turned
  // differently, sized within about ±10 %
  for (const k of PACK_KINDS.filter((k: any) => k.clean && !k.pen && k.deck !== 'yard')) {
    const e = kinds.get(k.id)!;
    const zs = e.pos.map((p) => Math.abs(p.z));
    assert.ok(Math.max(...zs) - Math.min(...zs) >= 0.6, `${k.id}: the herd is one row`);
    assert.ok(new Set(e.yaw.map((y) => Math.round(y * 10))).size >= 3, `${k.id}: every one faces the same way ${e.yaw.map((y) => y.toFixed(2)).join(",")} ${JSON.stringify(sizes0.get(k.id))}`);
    assert.ok(Math.max(...e.scale) / Math.min(...e.scale) >= 1.08 && Math.max(...e.scale) / Math.min(...e.scale) <= 1.25, `${k.id}: sizes`);
    for (const side of [1, -1]) {                  // bulls one side of the nave, cows the other: each seven stand within a few stalls
      const xs = e.pos.filter((p) => Math.sign(p.z) === side).map((p) => p.x);
      assert.ok(xs.length === 0 || Math.max(...xs) - Math.min(...xs) <= 5 * 5 * C, `${k.id}: the herd is strung out ${(Math.max(...xs) - Math.min(...xs)).toFixed(0)} m on side ${side}`);
    }
  }
  for (const k of PACK_KINDS.filter((k: any) => k.clean && k.pen)) {
    const e = kinds.get(k.id)!;
    assert.ok(Math.max(...e.pos.map((p) => Math.abs(p.z))) - Math.min(...e.pos.map((p) => Math.abs(p.z))) >= 0.3, `${k.id}: the flock is one row`);
    assert.ok(Math.max(...e.pos.map((p) => p.x)) - Math.min(...e.pos.map((p) => p.x)) <= 2.4, `${k.id}: the flock leaves its pen`);
  }
  // kinds are mixed along each deck: neighbouring stalls (in a row along one side) hold different kinds
  {
    const at = new Map<string, string>();
    for (const [id, e] of kinds) for (const p of e.pos) for (const pen of sp.pens) if (Math.abs(p.x - pen.cx) < 1.1 && Math.sign(p.z) === pen.side && Math.abs(p.z) > 8 * C && Math.abs(p.y - pen.y) < 1.2) at.set(`${pen.deck}:${pen.side}:${pen.k}`, id);
    let windows = 0, varied = 0;
    for (const pen of sp.pens) {
      const ids5 = [0, 1, 2, 3, 4].map((i) => at.get(`${pen.deck}:${pen.side}:${pen.k + i}`));
      const got = ids5.filter(Boolean);
      if (got.length < 4) continue;
      windows++;
      const n = new Set(got).size;
      if (n >= 2) varied++;
      const six = [0, 1, 2, 3, 4, 5].map((i) => at.get(`${pen.deck}:${pen.side}:${pen.k + i}`));
      assert.ok(!(six.every(Boolean) && new Set(six).size === 1), `six stalls in a row hold only ${six[0]} (deck ${pen.deck}, room ${pen.k})`);
    }
    assert.ok(windows > 25, `${windows} windows`);
    assert.ok(varied / windows >= 0.6, `${varied} of ${windows} runs of five stalls hold two kinds or more`);
  }
  // nobody stands through a partition between stalls
  {
    const geo = new Map(PACK_KINDS.map((k: any) => [k.id, pack.get(k.id)!.boundingBox!]));
    for (const mesh of a.group.children as THREE.InstancedMesh[]) {
      const id = mesh.userData.animalKind; if (!id) continue;
      const bb = geo.get(id)!; const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m); m.decompose(p, q, sc); eu.setFromQuaternion(q);
        const pen = sp.pens.filter((r: any) => Math.abs(r.y - p.y) < 0.05 && Math.sign(p.z) === r.side && Math.abs(p.z) > 8 * C + 0.1 && Math.abs(p.z) < 24 * C).sort((x: any, y: any) => Math.abs(x.cx - p.x) - Math.abs(y.cx - p.x))[0];
        if (!pen) continue;
        const w = (bb.max.x - bb.min.x) * sc.x, l = (bb.max.z - bb.min.z) * sc.x;
        const hx = Math.abs(Math.cos(eu.y)) * w / 2 + Math.abs(Math.sin(eu.y)) * l / 2;
        assert.ok(Math.abs(p.x - pen.cx) + hx <= 2.5 * C - 0.04, `${id} at ${p.x.toFixed(2)},${p.z.toFixed(2)} reaches the partition (${(Math.abs(p.x - pen.cx) + hx).toFixed(2)} of ${(2.5 * C).toFixed(2)})`);
      }
    }
  }
  // the legacy figures: the doves' fourteen are a flock in a pen, the ravens a pair
  assert.equal(a.legacy.filter((l: any) => l.id === 'dove').length, 14);
  assert.equal(a.legacy.filter((l: any) => l.id === 'raven').length, 2);
  // the stalls are the ark's own: nobody stands in the ox's or camels' stalls
  for (const pen of sp.pens) if (reserved.has(`${pen.deck}:${pen.side}:${pen.k}`) && pen.deck === 0) {
    for (const p of all) assert.ok(!(Math.abs(p.x - pen.cx) < 1 && Math.sign(p.z) === pen.side && Math.abs(p.z) > 8 * C && Math.abs(p.z) < 24 * C && Math.abs(p.y - pen.y) < 0.1), `an animal in the reserved stall ${pen.k}`);
  }
});

test('phone and desktop both retain every pair and all fourteen of every clean kind', () => {
  const full = buildArkAnimals(pack, spaces());
  const half = buildArkAnimals(pack, spaces(), { phone: true });
  assert.equal(half.stats.animals,full.stats.animals);
  for(const mesh of half.group.children as THREE.InstancedMesh[]) {
    const id=mesh.userData.animalKind;if(!id)continue;
    assert.equal(mesh.count,ANIMAL_KINDS.find(k=>k.id===id)!.count,id);
    const desktop=full.group.children.find(m=>m.userData.animalKind===id) as THREE.InstancedMesh;
    assert.deepEqual(mesh.instanceMatrix.array,desktop.instanceMatrix.array,id+' placements match');
  }
  assert.equal(half.stats.kinds, full.stats.kinds, 'no kind is dropped');
});
