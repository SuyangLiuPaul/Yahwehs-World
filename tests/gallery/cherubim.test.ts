import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const C = .445;
const { MAN, WING_MARK, FEATHER_SECTION, featherWing, standingCherubGeometry, kneelingCherubGeometry, ROOT_DEPTH, KNEELING_HEIGHT, standCherubim, seatCherubim, coverGold, bringSculpt } = await import('../../src/walk/cherubim.ts');
await bringSculpt();   // these tests build the coded bodies straight from man.glb, without the loader that brings their shapes
const { buildTemple } = await import('../../src/walk/temple.ts');
const { buildArkChest } = await import('../../src/structures/ark-chest.ts');
const { applyArkGold } = await import('../../src/walk/render/illumination.ts');

/** the first primitive of a plain .glb */
function readGlb(path: string) {
  const b = readFileSync(new URL(path, import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(20 + n + 8);
  const acc = (i: number) => { const a = j.accessors[i], bv = j.bufferViews[a.bufferView], off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), nc = ({ SCALAR: 1, VEC2: 2, VEC3: 3 } as Record<string, number>)[a.type]!;
    const T = ({ 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array } as Record<number, Float32ArrayConstructor | Uint32ArrayConstructor | Uint16ArrayConstructor>)[a.componentType]!;
    return new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * nc * T.BYTES_PER_ELEMENT)); };
  const p = j.meshes[0].primitives[0];
  return { position: acc(p.attributes.POSITION) as Float32Array, index: acc(p.indices) as Uint32Array, textures: (j.textures ?? []).length };
}
const src = readGlb('../../public/models/man.glb');

test('the sculptor\'s model is the figure the builders were measured from', () => {
  let lo = Infinity, hi = -Infinity;
  for (let i = 1; i < src.position.length; i += 3) { lo = Math.min(lo, src.position[i]!); hi = Math.max(hi, src.position[i]!); }
  assert.ok(Math.abs(lo - MAN.feet) < 0.002 && Math.abs(hi - MAN.top) < 0.002, `feet ${lo}, crown ${hi}`);
  assert.ok(src.position.length / 3 > 10000 && src.index.length / 3 > 15000, 'the full figure, not a walker\'s reduced copy');
});

test('a wing ends exactly on its tip, nothing reaches past it, and it is built of feathers in tracts', () => {
  const L = 5 * C, root = new THREE.Vector3(0.1, 3, 0.2);
  const g = featherWing({ root, span: new THREE.Vector3(0, 0, 1), drop: new THREE.Vector3(0, -1, 0), rise: new THREE.Vector3(0, 1, 0), length: L, arch: 0.075 });
  const p = g.attributes.position as THREE.BufferAttribute; let far = -Infinity, low = Infinity;
  for (let i = 0; i < p.count; i++) { far = Math.max(far, p.getZ(i) - root.z); low = Math.min(low, p.getY(i) - root.y); }
  assert.ok(Math.abs(far - L) < 1e-4, `the outermost primary ends on the tip (${far} against ${L})`);
  assert.ok(-low > 0.3 * L && -low < 0.6 * L, `the flight feathers hang ${(-low / C).toFixed(2)} cubits: a wing, not a rod and not a curtain`);
  assert.ok(g.index!.count / 3 > 4000 && g.index!.count / 3 < 9000, `about a hundred feathers (${g.index!.count / 3} triangles)`);
});

test('the oracle\'s cherub: ten cubits high, five cubits from its middle to each wing tip, wings level, robed to the ankle, standing on its feet', () => {
  const g = standingCherubGeometry(src, C); const b = g.boundingBox!;
  assert.ok(Math.abs(b.max.y - 10 * C) < 0.02 * C && Math.abs(b.min.y) < 0.02 * C, `ten cubits (${(b.max.y / C).toFixed(3)})`);
  assert.ok(Math.abs(b.max.z - 5 * C) < 0.02 * C && Math.abs(b.min.z + 5 * C) < 0.02 * C, `five and five (${(b.min.z / C).toFixed(3)}, ${(b.max.z / C).toFixed(3)}; 1 Kgs 6:24)`);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  let tipY = 0, robe = 0, feet = 0, wingTop = -Infinity;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    if (v.z > 5 * C - 1e-3) tipY = v.y;
    if (Math.abs(v.z) > 1.2 * C) wingTop = Math.max(wingTop, v.y);
    if (v.y > 0.8 * C && v.y < 1.8 * C && Math.hypot(v.x, v.z) > 0.85 * C) robe++;     // between the ankle and the tunic's hem: cloth, wider than a leg
    if (v.y < 0.25 * C && v.x > 0.5 * C) feet++;                                          // the feet come out from under the hem (2 Chr 3:13)
  }
  assert.ok(tipY > 7.4 * C && tipY < 8.6 * C, `the wings are level at the shoulders, about eight cubits up (tip at ${(tipY / C).toFixed(2)})`);
  assert.ok(wingTop < 9.2 * C, 'no wing rises over the head: nothing crowns the figure');
  assert.ok(robe > 200, `robed to the ankle (${robe} vertices of robe below the tunic)`);
  assert.ok(feet > 50, 'standing on its feet');
  assert.ok(g.index!.count / 3 < 45000, `within the budget (${g.index!.count / 3} triangles)`);
});

function checkCoverGeometry(g: THREE.BufferGeometry) {
  const L = 2.5 * C, W = 1.5 * C, kneel = 1.04*C, reach = kneel - 0.015*C;
  const b = g.boundingBox!;
  assert.ok(Math.abs(b.min.y) < 1e-6, 'the robe meets the cover: of one piece, no plinth, no gap');
  assert.ok(b.max.x <= reach + 1e-4 && b.max.x > reach - 0.08 * C, `the wings stop short of the cover's middle: the two do not touch (${(b.max.x / C).toFixed(3)} of ${(reach / C).toFixed(3)})`);
  assert.ok(b.max.z <= W / 2 + 0.02 * C, 'the wings keep to the cover\'s width');
  const bodyBox=new THREE.Box3();
  for (let i=0;i<g.userData.bodyCount;i++) bodyBox.expandByPoint(new THREE.Vector3().fromBufferAttribute(g.attributes.position!,i));
  const depthRatio=(bodyBox.max.x-bodyBox.min.x)/(KNEELING_HEIGHT*C);
  assert.ok(depthRatio>=.60 && depthRatio<=.70, String(depthRatio));
  assert.ok(Math.abs((L/2-kneel+bodyBox.min.x)/C-.05)<=.01);
  assert.ok(b.max.y/C>=.78 && b.max.y/C<=.85);
  assert.ok(b.max.y < 1.1 * C, `the pair stand about a cubit over the cover, as before (${(b.max.y / C).toFixed(2)})`);
  // the head: the highest vertex within a hand of the body's axis
  const p = g.attributes.position as THREE.BufferAttribute; let head = 0;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < 0.012 * C && Math.abs(p.getX(i)) < 0.2 * C) head = Math.max(head, p.getY(i));   // between the wings' roots
  assert.ok(head > 0.5 * C && head <= KNEELING_HEIGHT * C + 0.03 * C, `the bowed head, ${(head / C).toFixed(2)} cubit up`);
  // in plan, the two figures and their wings overshadow the cover (Ex 25:20)
  const nx = 125, nz = 75, grid = new Uint8Array(nx * nz), idx = g.index!.array;
  const mark = (flip: boolean) => { for (let t = 0; t < idx.length; t += 3) {
    if(idx[t]! < g.userData.bodyCount) continue;
    const X: number[] = [], Z: number[] = [];
    for (let k = 0; k < 3; k++) { const x = p.getX(idx[t + k]!), z = p.getZ(idx[t + k]!); X.push(((flip ? kneel - x : x - kneel) + L / 2) / L * nx); Z.push(((flip ? -z : z) + W / 2) / W * nz); }
    const x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(nx - 1, Math.ceil(Math.max(...X))), z0 = Math.max(0, Math.floor(Math.min(...Z))), z1 = Math.min(nz - 1, Math.ceil(Math.max(...Z)));
    const den = (Z[1]! - Z[2]!) * (X[0]! - X[2]!) + (X[2]! - X[1]!) * (Z[0]! - Z[2]!); if (Math.abs(den) < 1e-12) continue;
    for (let a = x0; a <= x1; a++) for (let c = z0; c <= z1; c++) {
      const w0 = ((Z[1]! - Z[2]!) * (a + .5 - X[2]!) + (X[2]! - X[1]!) * (c + .5 - Z[2]!)) / den, w1 = ((Z[2]! - Z[0]!) * (a + .5 - X[2]!) + (X[0]! - X[2]!) * (c + .5 - Z[2]!)) / den;
      if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) grid[c * nx + a] = 1;
    } } };
  mark(false); mark(true);
  const share = grid.reduce((s, v) => s + v, 0) / grid.length;
  console.info('CHERUB_COVER_SHARE', share.toFixed(3));
  let covered = 0, between = 0;
  for (let x=0;x<nx;x++) if (Math.abs(((x+.5)/nx-.5)*L) < kneel) {
    for(let z=0;z<nz;z++) { covered += grid[z*nx+x]!; between++; }
  }
  console.info('BETWEEN_FIGURES',covered/between);
  // 0.60 before Round 6 B5 K4 (0.65 / 0.63 measured); the narrower wing root costs about 0.08 of it, and the lead's floor for that item is 0.55
  assert.ok(covered/between >= .55, 'at least 55% between the figures in plan');
  assert.ok(kneel-b.min.x <= L/2+.05*C && Math.max(b.max.z,-b.min.z) <= W/2+.05*C);
  const tip = new THREE.Vector3(), v = new THREE.Vector3();
  for(let i=g.userData.bodyCount;i<p.count;i++) {
    v.fromBufferAttribute(p,i);
    if(v.z>0 && v.x>tip.x) tip.copy(v);
  }
  assert.ok(tip.y/C>=.70 && tip.y/C<=.76);
  const ratio=tip.distanceTo(g.userData.wingRoots[1])/(KNEELING_HEIGHT*C);
  assert.ok(ratio>=1.75 && ratio<=2, `root to tip / kneeling height ${ratio}`);

}

test("the coded cover cherub kneels on the cover with its wings raised and brought forward", () => {
  checkCoverGeometry(kneelingCherubGeometry(src,C,1.025*C,.75*C));
});

test('placing them: the oracle keeps its baked layout (the placeholders stay as a ghost), the new figures are drawn lit, and nothing shines', async () => {
  const temple = buildTemple(C, { time: () => 0 });
  // the temple is not re-baked: every batch the bake's manifest names is still there with the same vertex count
  const manifest = JSON.parse(readFileSync(new URL('../../public/walks/bake/temple/manifest.json', import.meta.url), 'utf8')) as { meshes: { name: string; vertices: number }[] };
  const have = new Map<string, number[]>();
  temple.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name.startsWith('Batched')) { const n = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position!.count); have.set(m.name, [...(have.get(m.name) ?? []), n]); } });
  const ghost = manifest.meshes.find((m) => m.name === 'Batched · Interior Ark gold')!;
  assert.ok(ghost, 'the placeholders\' batch is in the bake');
  assert.ok((have.get('Batched · Interior Ark gold') ?? []).includes(ghost.vertices), `and still in the scene with its ${ghost.vertices} vertices`);
  const ghostMat = (() => { let g: THREE.Material | null = null; temple.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.userData.cherubGhost) g = m; }); return g as THREE.Material | null; })();
  assert.ok(ghostMat && ghostMat.visible, 'without the model the placeholders stay as they were (the unit tests load no model)');
  // with the model: two figures at the placeholders' feet, the ghost's material off
  const gold = new THREE.MeshStandardMaterial({ name: 'Interior Ark gold' });
  const spots = [new THREE.Vector3(-22 * C, 0, -5 * C), new THREE.Vector3(-22 * C, 0, 5 * C)];
  assert.equal(await standCherubim(temple.group, spots, C, gold, ghostMat!, Promise.resolve(src)), true);
  const figures: THREE.Mesh[] = []; temple.group.traverse((o) => { if (o.userData.cherub === 'standing') figures.push(o as THREE.Mesh); });
  assert.equal(figures.length, 2); assert.equal(ghostMat!.visible, false, 'the ghost is switched off, in every copy that shares its userData');
  for (const f of figures) {
    assert.equal(f.userData.dynamic, true, 'drawn lit: no bake holds them');
    const b = new THREE.Box3().setFromObject(f);
    assert.ok(Math.abs(b.max.y - 10 * C) < 0.02 * C);
    assert.ok(Math.min(Math.abs(b.min.z), Math.abs(b.max.z)) < 0.02 * C, 'the inner wing tips meet in the middle of the room');
    assert.ok(Math.abs(Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) - 10 * C) < 0.02 * C, 'and the outer ones touch the walls (1 Kgs 6:27)');
    assert.equal((f.material as THREE.MeshStandardMaterial).emissive.getHex(), 0);
  }
  assert.equal(await standCherubim(new THREE.Group(), spots, C, gold, new THREE.MeshStandardMaterial(), Promise.reject(new Error('no model'))), false, 'no model: nothing is changed');
});

test('placing them on the cover: still exactly two, at the two ends, facing each other, in the cover\'s own gold', async () => {
  const chest = buildArkChest(C); applyArkGold(chest);
  const gold = coverGold(chest);
  assert.ok('WALK_FEATHERS' in gold.defines!);
  chest.traverse(o => { if (o instanceof THREE.Mesh) assert.ok(!('WALK_FEATHERS' in o.material.defines)); });
  assert.ok('WALK_ONE_PIECE' in ((gold as THREE.MeshStandardMaterial).defines ?? {}), 'the cover\'s gold: one piece, no seam');
  assert.equal(await seatCherubim(chest, C, gold, Promise.resolve(src)), true);
  const two = chest.children.filter((c) => typeof c.userData.shimmer === 'number');
  assert.equal(two.length, 2, 'the chest is still found by its two cherubim (ark-term.ts, ark-gold.test.ts)');
  assert.deepEqual(two.map((c) => c.userData.shimmer).sort(), [1, 2]);
  assert.ok(two[0]!.position.x * two[1]!.position.x < 0 && Math.abs(Math.abs(two[0]!.position.x) - 1.04*C) < 1e-9, 'one at each end (Ex 25:19)');
  for (const c of two) {
    const face = new THREE.Vector3(1, 0, 0).applyEuler(c.rotation);
    assert.ok(face.x * c.position.x < 0, 'facing the other, toward the cover\'s middle (Ex 25:20)');
    c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { assert.equal(m.material, gold); assert.equal(m.userData.dynamic, true); } });
  }
  chest.updateWorldMatrix(true, true);
  const a = new THREE.Box3().setFromObject(two[0]!), b = new THREE.Box3().setFromObject(two[1]!);
  const gap = Math.max(a.min.x, b.min.x) - Math.min(a.max.x, b.max.x);
  assert.ok(Math.abs(gap/C - .03) < .002, `the wings come near over the middle and do not touch (${(gap / C).toFixed(3)} cubit apart): the space over the cover is left empty`);
});

test('the builders make geometry and nothing else: no light, no emission, no glow, no texture', () => {
  const code = readFileSync(new URL('../../src/walk/cherubim.ts', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(code, /Light\(|emissive|PointLight|SpotLight|AdditiveBlending|Sprite|bloom|halo|TextureLoader|\.map\s*=/i);
});

test('the floor supports both soles and the robe, with skin only at the neck and below the cuffs', () => {
  const g = standingCherubGeometry(src, C), p = g.attributes.position!;
  const {skinCount,robeCount,wristY,neckY} = g.userData;
  assert.ok(skinCount > 100 && robeCount > 200);
  for (let i=0;i<skinCount;i++)
    assert.ok(p.getY(i) <= wristY + 1e-5 || p.getY(i) >= neckY - .01*C, 'source skin exposed above cuff');
  const hem = Array.from({length:robeCount}, (_,i) => p.getY(skinCount+i));
  assert.ok(Math.abs(Math.min(...hem)) <= .01*C);
  const temple = buildTemple(C,{time:()=>0});
  assert.equal(temple.anchors.figureFeet.length, 2);
  for (const foot of temple.anchors.figureFeet) {
    assert.equal(Math.abs(foot.y),5*C);
    assert.ok(Math.abs(g.boundingBox!.min.y) <= .005*C);
  }
});

test('feather relief varies over the vanes and never darkens the robe; every wing vertex is marked as a wing\'s', () => {
  const g=standingCherubGeometry(src,C);
  const values=g.attributes.featherRecess!.array;
  assert.ok(values.slice(0,g.userData.bodyCount).every(v=>v===0),'the body is exactly 0: the shader tells wing from body by it');
  const wing=values.slice(g.userData.bodyCount);
  assert.ok(wing.every(v=>v>=WING_MARK-1e-7),'every wing vertex, arm included, is >= WING_MARK');
  assert.ok(wing.some(v=>v===1) && wing.some(v=>v<.05));
});

// Round 6 B5 items 5 (K7, K8): the wing's geometry. The hot pixel at tabernacle 11 desk (1540, 538) was one up-facing triangle of a feather whose vane-edge
// vertex normal pointed 80 degrees off its face (probe: face normal (0.17, 0.98, 0.05), vertex normals (0.10, 0.99, 0.09), (0.83, -0.46, -0.32), (0.08, 0.99, 0.10));
// the reflection swept the bright ceiling band across one pixel (217 against a limit of 200).
function testWing() {
  const L = 5 * C, root = new THREE.Vector3(0.1, 3, 0.2);
  return { L, root, g: featherWing({ root, span: new THREE.Vector3(0, 0, 1), drop: new THREE.Vector3(0, -1, 0), rise: new THREE.Vector3(0, 1, 0), length: L, arch: 0.075 }) };
}
test('wing vertex normals are unit length and no wing triangle is degenerate', () => {
  const { g } = testWing(), n = g.attributes.normal!, p = g.attributes.position!, idx = g.index!.array;
  for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); assert.ok(l > .99 && l < 1.01 && Number.isFinite(l), `normal ${i}: ${l}`); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    a.fromBufferAttribute(p, idx[t]!); b.fromBufferAttribute(p, idx[t + 1]!); c.fromBufferAttribute(p, idx[t + 2]!);
    const area = b.sub(a).cross(c.sub(a)).length() / 2;
    assert.ok(area >= 1e-8, `triangle ${t / 3} has area ${area}`);
  }
  const placed = standingCherubGeometry(src, C), pn = placed.attributes.normal!;
  for (let i = 0; i < pn.count; i++) { const l = Math.hypot(pn.getX(i), pn.getY(i), pn.getZ(i)); assert.ok(l > .99 && l < 1.01, `placed figure normal ${i}: ${l}`); }
});
test('a feather section has six vertices; a wing is its feathers, a few short coverts, and the arm', () => {
  const { g } = testWing(), { ring, stations, covertStations } = FEATHER_SECTION;
  assert.equal(ring, 6);
  // 16 secondaries and 11 primaries of `stations` stations, 72 coverts of `covertStations`, each ring `ring` vertices and a tip point; the arm is a tube (36 x 8)
  const vertices = 27 * (ring * stations + 1) + 72 * (ring * covertStations + 1) + (36 + 1) * (8 + 1);
  assert.equal(g.attributes.position!.count, vertices);
});
test('the wing\'s end is rounded: its last section is at most a quarter of its root section, and the tip is exactly on the tip', () => {
  const { L, root, g } = testWing(), p = g.attributes.position!;
  const width = (lo: number, hi: number) => { let a = Infinity, b = -Infinity; for (let i = 0; i < p.count; i++) { const s = (p.getZ(i) - root.z) / L; if (s >= lo && s <= hi) { a = Math.min(a, p.getY(i)); b = Math.max(b, p.getY(i)); } } return b - a; };
  const rootWidth = width(0, .03), tipWidth = width(.97, 1.0001);
  assert.ok(rootWidth > .2 * L);
  assert.ok(tipWidth <= .25 * rootWidth, `the last 3 % of the wing is ${(tipWidth / rootWidth).toFixed(2)} of its root`);
  assert.ok(width(.88, .92) > tipWidth * 3, 'it narrows toward the tip, it is not a rod');
});

// Round 6 B5 K2: the ellipse the floor is darkened under was the sole's bounding box x 0.575, which left 19 of the 370 sole vertices outside it (the robe hem's
// lobes). It is now the smallest axis-aligned ellipse holding the hull of the hem and toes below 0.05 cubit. For this hull (a rounded square with the toes
// and the hem's lobes: radius 0.78 to 0.97 cubit) no single ellipse, rotated or not, gets under 1.258 x the hull's area, so the bound is 1.27 (the old one: 1.271
// and not containing it).
test('the floor contact is the smallest ellipse that holds every sole vertex of the finished feet and hem', async () => {
  const { figureFootprint } = await import('../../src/walk/cherubim.ts');
  const { installCherubFiles } = await import('./fixtures/cherub-glbs.ts');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { loadCherubMesh } = await import('../../src/walk/cherub-mesh.ts');
  const previous = GLTFLoader.prototype.load;
  try {
    installCherubFiles();
    const geometries = [standingCherubGeometry(src,C), standingCherubGeometry(await loadCherubMesh('standing'),C)];
    for (const g of geometries) {
      const at = new THREE.Vector3(-22*C,.15*C,5*C), foot = figureFootprint(g,at,C), p = g.attributes.position!;
      const sole: [number, number][] = [];
      for (let i = 0; i < g.userData.bodyCount; i++) if (p.getY(i) <= .05*C) sole.push([p.getX(i)+at.x, p.getZ(i)+at.z]);
      assert.ok(sole.length > 100);
      let worst = 0;
      for (const [x, z] of sole) worst = Math.max(worst, ((x-foot.x)/foot.z)**2 + ((z-foot.y)/foot.w)**2);
      assert.ok(worst <= 1, `every sole vertex inside the ellipse (worst ${worst})`);
      // hull area by the shoelace formula over the monotone-chain hull of the same points
      const P = sole.slice().sort((a,b) => a[0]-b[0] || a[1]-b[1]);
      const cr = (o: number[], a: number[], b: number[]) => (a[0]!-o[0]!)*(b[1]!-o[1]!)-(a[1]!-o[1]!)*(b[0]!-o[0]!);
      const half = (l: [number, number][]) => { const o: [number, number][] = []; for (const q of l) { while (o.length>=2 && cr(o[o.length-2]!,o[o.length-1]!,q)<=0) o.pop(); o.push(q); } o.pop(); return o; };
      const H = [...half(P), ...half(P.slice().reverse())];
      let area = 0; for (let i = 0; i < H.length; i++) { const a = H[i]!, b = H[(i+1)%H.length]!; area += a[0]*b[1]-b[0]*a[1]; }
      area = Math.abs(area)/2;
      const ellipse = Math.PI*foot.z*foot.w;
      assert.ok(ellipse <= 1.27*area, `ellipse ${ (ellipse/(C*C)).toFixed(3)} vs hull ${(area/(C*C)).toFixed(3)} cubit^2 = ${(ellipse/area).toFixed(3)}`);
      console.info('FOOTPRINT_RATIO', (ellipse/area).toFixed(3), 'hull', (area/(C*C)).toFixed(3));
    }
  } finally { GLTFLoader.prototype.load = previous; }
});

test('standing robe sections, hair dome, eye recess and carved foot follow the sculpt measures', async () => {
  const { ROBE_PROFILE, standingRobe, codedHead, HEAD_HEIGHT, footFront } = await import('../../src/walk/cherub-sculpt.ts');
  const below = ROBE_PROFILE.filter(row => row[0]<.8);
  below.slice(1).forEach((row,i) => {
    assert.ok(row[1]>=below[i]![1]-.001 && row[2]>=below[i]![2]-.001);
  });
  for (const seed of [1,2]) {
    const robe=standingRobe(seed), idx=robe.index!.array, p=robe.getAttribute('position');
    const a=new THREE.Vector3(), b=a.clone(), c=a.clone(), n=a.clone();
    let total=0, down=0;
    for (let i=0;i<idx.length;i+=3) {
      a.fromBufferAttribute(p,idx[i]!); b.fromBufferAttribute(p,idx[i+1]!); c.fromBufferAttribute(p,idx[i+2]!);
      n.crossVectors(b.sub(a),c.sub(a)); const area=n.length()/2; total+=area;
      if (n.normalize().y < Math.sin(-Math.PI/18)) down+=area;
    }
    assert.ok(down/total<=.08);
    const attr=robe.getAttribute('foldValley'), hem=Array.from({length:128},(_,i)=>attr.getX(attr.count-128+i));
    const valleys=hem.filter((v,i)=>v>hem[(i+127)%128]! && v>hem[(i+1)%128]!);
    assert.equal(valleys.length, seed===1 ? 11 : 10);
  }
  const [face,dome,band,fall]=codedHead();
  const p=dome!.getAttribute('position'), r=.048;
  for (let i=0;i<p.count;i++) assert.ok(Math.abs(Math.hypot(p.getX(i),p.getY(i)-(1-r),p.getZ(i))-r)<=.002);
  const rim=Array.from({length:48},(_,i)=>Math.hypot(p.getX(p.count-48+i),p.getZ(p.count-48+i)));
  assert.ok((Math.max(...rim)-Math.min(...rim))/r<=.03);
  band!.computeBoundingBox(); fall!.computeBoundingBox();
  assert.ok(band!.boundingBox!.max.y<=1-r && fall!.boundingBox!.max.x<=-.00999);
  const eye=face!.getAttribute('position'), i=24*64+4;
  const depth=.33*HEAD_HEIGHT*Math.cos(Math.PI/8)-eye.getX(i);
  assert.ok(Math.abs(depth-.006)<=.001, String(depth));
  for(const side of [-1,1]) {
    const foot=footFront(side); foot.computeBoundingBox();
    assert.ok(Math.abs(foot.boundingBox!.min.y)<.00001);
    assert.ok(Math.abs(foot.boundingBox!.max.x-(.025+.097)-.035)<.005);
  }
  const figure=standingCherubGeometry(src,C), positions=figure.getAttribute('position');
  for(let i=0;i<figure.userData.skinCount;i++) assert.ok(positions.getY(i)<=figure.userData.wristY+.00001);
});

test("the modelled cover cherub passes the same section 5.7 wing and placement scan", async () => {
  const { installCherubFiles } = await import('./fixtures/cherub-glbs.ts');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { loadCherubMesh } = await import('../../src/walk/cherub-mesh.ts');
  const previous = GLTFLoader.prototype.load;
  try {
    installCherubFiles();
    checkCoverGeometry(kneelingCherubGeometry(await loadCherubMesh('kneeling'),C,1.025*C,.75*C));
  } finally {
    GLTFLoader.prototype.load = previous;
  }
});

// Round 6 B5 K6: the oracle's modelled figures are one carved body, so no world-aligned sheet grid (WALK_LEAF seams, drawn in world space at 0.52 m)
// crosses the robe. Their own clone of the statue gold carries WALK_ONE_PIECE.
test('the temple\'s standing figures and ark panels carry WALK_ONE_PIECE; the poles do not', async () => {
  const { installCherubFiles } = await import('./fixtures/cherub-glbs.ts');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { buildTemple } = await import('../../src/walk/temple.ts');
  const previous = GLTFLoader.prototype.load;
  try {
    installCherubFiles();
    const walk = buildTemple(C);
    await walk.ready;
    const standing: THREE.Mesh[] = [], chest: THREE.Mesh[] = [];
    walk.group.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (m.userData.cherub === 'standing') standing.push(m);
      else if (m.userData.arkPart === 'recess' || m.userData.arkPart === 'pole') chest.push(m);
    });
    assert.equal(standing.length, 2);
    assert.ok(chest.length > 0);
    for (const m of standing) {
      const d = (m.material as THREE.MeshStandardMaterial).defines!;
      assert.ok('WALK_ONE_PIECE' in d, 'standing figure: one piece, no sheet seams');
      assert.ok('WALK_FEATHERS' in d && 'WALK_LEAF' in d, 'still the statue gold with the feather finish');
    }
    assert.equal(standing[0]!.material, standing[1]!.material, 'one material for the pair');
    for (const m of chest) assert.equal('WALK_ONE_PIECE' in ((m.material as THREE.MeshStandardMaterial).defines ?? {}), m.userData.arkPart === 'recess');
  } finally {
    GLTFLoader.prototype.load = previous;
  }
});

// Round 6 B5 K4: the wing's vane over the kneeling head is narrow, so the head shows under it.
test('the kneeling wing\'s depth over the head at its root is 0.24 to 0.28 cubit over the first fifth of its length', async () => {
  const { installCherubFiles } = await import('./fixtures/cherub-glbs.ts');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { loadCherubMesh } = await import('../../src/walk/cherub-mesh.ts');
  const previous = GLTFLoader.prototype.load;
  try {
    installCherubFiles();
    const reach = 1.04*C-.015*C, g = kneelingCherubGeometry(await loadCherubMesh('kneeling'),C,reach,.75*C);
    const p = g.getAttribute('position'), roots = g.userData.wingRoots as THREE.Vector3[];
    for (const r of roots) {
      const side = Math.sign(r.z); let deepest = 0;
      for (let i = g.userData.bodyCount; i < p.count; i++) {
        const t = (p.getX(i)-r.x)/(reach-r.x);
        if (t < .2) deepest = Math.max(deepest, side*(p.getZ(i)-r.z)/C);
      }
      assert.ok(deepest >= ROOT_DEPTH[0]-.02 && deepest <= ROOT_DEPTH[1]+.005, `vane depth over the first fifth ${deepest.toFixed(3)} cubit`);
    }
  } finally { GLTFLoader.prototype.load = previous; }
});

// Stop 11 (2026-12-22). It used to be chosen by counting how much of each head a wing leaves clear, and that count led to the pair's own axis, where one
// figure stands in front of the other and a visitor saw a heap of feathers. What the stop must show is the verse: two cherubim, one at each end of the cover,
// facing one another over it (Ex 25:18-20). So: the bodies apart on the screen, both whole in the frame, each body mostly clear of the wings, seen from the side.
test('stop 11 on desk and phone: two whole figures, apart, facing one another across the cover', async () => {
  const { installCherubFiles } = await import('./fixtures/cherub-glbs.ts');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { settledCamera } = await import('../../src/walk/tour-framing.ts');
  const { TOUR } = await import('../../src/walk/tour.ts');
  const { buildTabernacle } = await import('../../src/walk/tabernacle.ts');
  const previous = GLTFLoader.prototype.load;
  try {
    installCherubFiles();
    const built = buildTabernacle(C); await built.ready;
    built.group.updateMatrixWorld(true);
    const figures: THREE.Mesh[] = []; built.group.traverse(o => { if (o.userData.cherub === 'kneeling') figures.push(o as THREE.Mesh); });
    assert.equal(figures.length, 2);
    const stop = TOUR[11]!;
    assert.ok(stop.y === undefined || stop.y*C >= 1.25, 'the eye is a person\'s, never below a kneeling one (1.25 m)');
    for (const [name, aspect] of [['desk', 1440/900], ['phone', 440/956]] as const) {
      const camera = settledCamera('tabernacle', 11, stop, aspect, C, built.colliders); camera.updateMatrixWorld(true);
      assert.ok(camera.position.y >= 1.25, `${name}: eye ${camera.position.y} m`);
      const spans: number[][] = [];
      const near = figures.reduce((a, b) => new THREE.Vector3().setFromMatrixPosition(a.matrixWorld).distanceTo(camera.position) < new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).distanceTo(camera.position) ? a : b);
      for (const f of figures) {
        const g = f.geometry, p = g.getAttribute('position'), bodyCount = g.userData.bodyCount as number;
        let top = -Infinity, bottom = Infinity;
        for (let i = 0; i < bodyCount; i++) { top = Math.max(top, p.getY(i)); bottom = Math.min(bottom, p.getY(i)); }
        const wings: number[] = [], idx = g.index!.array;
        for (let t = 0; t < idx.length; t += 3) if (idx[t]! >= bodyCount && idx[t+1]! >= bodyCount && idx[t+2]! >= bodyCount) wings.push(idx[t]!, idx[t+1]!, idx[t+2]!);
        const wingGeo = new THREE.BufferGeometry(); wingGeo.setAttribute('position', p); wingGeo.setIndex(wings);
        const wingMesh = new THREE.Mesh(wingGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); wingMesh.matrixAutoUpdate = false; wingMesh.matrixWorld.copy(f.matrixWorld);
        const head: number[] = [];
        for (let i = 0; i < bodyCount; i++) if (p.getY(i) > bottom + .85*(top-bottom)) head.push(i);
        const low: number[] = []; let frontX = -Infinity;
        for (let i = 0; i < bodyCount; i++) if (p.getY(i) < bottom + .4*(top-bottom)) { low.push(i); frontX = Math.max(frontX, p.getX(i)); }
        const knee = low.filter(i => p.getX(i) > frontX - .08*(top-bottom));
        const measure = (ids: number[]) => {
          let clear = 0, inFrame = 0; const ray = new THREE.Raycaster();
          for (const i of ids) {
            const w = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(f.matrixWorld), ndc = w.clone().project(camera);
            if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && ndc.z < 1) inFrame++;
            const d = w.distanceTo(camera.position); ray.set(camera.position, w.clone().sub(camera.position).normalize()); ray.near = .01; ray.far = d - .004;
            if (!ray.intersectObject(wingMesh, false).length) clear++;
          }
          return { clear: clear/ids.length, inFrame: inFrame/ids.length };
        };
        assert.ok(head.length > 500 && knee.length > 200, 'the head and knee samples exist');
        const all = Array.from({ length: Math.floor(bodyCount / 7) }, (_, i) => i * 7), body = measure(all), h = measure(head);
        assert.ok(body.inFrame >= .99 && h.inFrame >= .99, `${name}: the whole figure is in frame (${body.inFrame})`);
        assert.ok(body.clear >= .6, `${name}: body clear of wings ${body.clear.toFixed(3)}`);
        if (f === near) { const k = measure(knee); assert.ok(k.inFrame >= .99, `${name}: the near knee line is in frame (${k.inFrame})`); }
        const w = new THREE.Vector3(), xs = all.map(i => w.fromBufferAttribute(p, i).applyMatrix4(f.matrixWorld).project(camera).x);
        spans.push([Math.min(...xs), Math.max(...xs)]);
        const fwd = new THREE.Vector3(1, 0, 0).transformDirection(f.matrixWorld), look = camera.getWorldDirection(new THREE.Vector3());
        assert.ok(Math.abs(fwd.dot(look)) < .35, `${name}: seen from the side, not from behind or in front (${fwd.dot(look).toFixed(2)})`);
      }
      spans.sort((a, b) => a[0]! - b[0]!); assert.ok(spans[1]![0]! - spans[0]![1]! > .1, `${name}: the two bodies stand apart on the screen`);
    }
  } finally { GLTFLoader.prototype.load = previous; }
});
