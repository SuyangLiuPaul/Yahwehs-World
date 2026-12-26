import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const { SEA_OX, seaOxLocal } = await import('../../src/walk/temple-setting.ts');

// Round 6 step 16 (P1-11): the Sea's twelve oxen are cast from the project's own zebu, in the Sea's own bronze (1 Kgs 7:23-25).
test('the zebu stands in a coded ox\'s place: feet on the ground, facing the way the coded one faced, its hump where the bowl rests', () => {
  const b = readFileSync(new URL('../../public/models/ox.glb', import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(20 + n + 8);
  const prim = j.meshes[0].primitives[0], a = j.accessors[prim.attributes.POSITION], bv = j.bufferViews[a.bufferView], off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const pos = new Float32Array(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * 12));
  assert.ok(Math.abs((a.max[1] - a.min[1]) - SEA_OX.height) < 0.002 && Math.abs((a.max[2] - a.min[2]) - SEA_OX.length) < 0.002, 'the file is the one the measures were taken from');
  assert.equal((j.skins ?? []).length, 0, 'a still figure: cast alike, no pose');
  // the head is the end that carries the horns: the highest vertices lie toward -z in the file
  let hornZ = 0, top = -Infinity; for (let i = 0; i < pos.length; i += 3) if (pos[i + 1]! > top) { top = pos[i + 1]!; hornZ = pos[i + 2]!; }
  assert.ok(hornZ < -0.2, 'the file\'s ox faces -z');
  const m = seaOxLocal(a.min[1]), v = new THREE.Vector3(), box = new THREE.Box3(); let horn = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) { v.set(pos[i]!, pos[i + 1]!, pos[i + 2]!).applyMatrix4(m); box.expandByPoint(v); if (pos[i + 1] === top) horn = v.clone(); }
  assert.ok(Math.abs(box.min.y) < 1e-6, 'feet on the ground');
  assert.ok(Math.abs(box.max.y - SEA_OX.hump) < 1e-3 && SEA_OX.hump >= 0.86 && SEA_OX.hump <= 0.95, `horn tips at ${box.max.y.toFixed(3)}: the hump comes a little under, at about the coded ox's back (0.86) and the sculpt's 0.9`);
  assert.ok(horn.x > 0.25, 'head toward +x, as the coded ox: outward from under the bowl, hindquarters inward (1 Kgs 7:25)');
  assert.ok(box.max.x - box.min.x > 1.1 && box.max.x - box.min.x < 1.4 && box.max.z - box.min.z < 0.55, `a standing ox's proportions (${(box.max.x - box.min.x).toFixed(2)} long)`);
});
test('the oxen take the Sea\'s own bronze, and no texture of the zebu\'s is used', () => {
  const code = readFileSync(new URL('../../src/walk/temple-setting.ts', import.meta.url), 'utf8');
  const at = code.indexOf('loadAsync(SEA_OX.url)'), end = code.indexOf('}).catch(', at), block = code.slice(at, end);
  assert.ok(at > 0);
  assert.match(block, /return place\(geo, seaOxLocal\(box\.min\.y\), bronze,/, 'the material passed in: the bowl\'s');
  assert.doesNotMatch(block, /\.map\b|texture|uv/i, 'position and normal only');
  assert.match(code.slice(end, end + 400), /walks-b\/ox\.glb/, 'the sculpt is the fallback, the coded oxen behind it');
});

test('twelve shoulder lines leave a quarter cubit clear in four groups of three', async () => {
  const {seaOxPose}=await import('../../src/walk/temple-setting.ts');
  const {castBronze}=await import('../../src/walk/library/materials.ts');
  const metal=castBronze({name:'Molten bronze'});
  assert.equal(+metal.defines!.WALK_ROUGH_MIN,.48);
  assert.equal(+metal.defines!.WALK_ROUGH_MAX,.58);
  const transform=seaOxLocal(-.35172);
  for(let i=0;i<12;i++){
    const pose=seaOxPose(i,1), combined=pose.clone().multiply(transform);
    const head=new THREE.Vector3(0,0,-.4906).applyMatrix4(combined);
    assert.ok(Math.hypot(head.x,head.z)>5.5);
    const dir=new THREE.Vector3(1,0,0).transformDirection(pose);
    if(i%3===2) continue;
    const next=seaOxPose(i+1,1);
    assert.ok(dir.distanceTo(new THREE.Vector3(1,0,0).transformDirection(next))<1e-6);
    const lateral=new THREE.Vector3(-dir.z,0,dir.x);
    const separation=new THREE.Vector3().setFromMatrixPosition(next).sub(new THREE.Vector3().setFromMatrixPosition(pose)).dot(lateral);
    const width=(.19023+.18878)*2.29*SEA_OX.hump/SEA_OX.height;
    assert.ok(separation-width>=.25);
  }
});

test('the Sea bowl has a continuous normal at every ring on its lathe seam', async () => {
  const {buildSea} = await import('../../src/structures/temple-parts.ts');
  const {group} = buildSea({cubit:.445, diameter:10, height:5, girth:30},new THREE.MeshStandardMaterial());
  const bowl = group.children.find(o=>o instanceof THREE.Mesh && o.geometry instanceof THREE.LatheGeometry) as THREE.Mesh<THREE.LatheGeometry>;
  const normals = bowl.geometry.getAttribute('normal');
  const {points,segments} = bowl.geometry.parameters;
  for (let i=0;i<points.length;i++) {
    const first = new THREE.Vector3().fromBufferAttribute(normals,i);
    const last = new THREE.Vector3().fromBufferAttribute(normals,segments*points.length+i);
    assert.ok(first.distanceTo(last)<1e-6);
  }
});

test('an incomplete set keeps every fallback transform', async () => {
  const { swapSeaOxen } = await import('../../src/walk/temple-setting.ts');
  const sea = new THREE.Group();
  for (let i=0;i<11;i++) sea.add(new THREE.Group());
  assert.equal(await swapSeaOxen(sea,1,new THREE.MeshStandardMaterial()),false);
  for (const ox of sea.children) { ox.updateMatrix(); assert.deepEqual(ox.matrix.elements,new THREE.Matrix4().elements); }
});

test('cast bowl keeps its surface coordinates after atlas cloning and basin water reflects the scene',async () => {
  const {castBronze}=await import('../../src/walk/library/materials.ts');
  const {unbakedSurface}=await import('../../src/walk/render/lightmap.ts');
  const {basinWater}=await import('../../src/walk/sanctuary-furnishings.ts');
  const mat=unbakedSurface(castBronze({name:'Molten bronze',tile:2.4}));
  assert.equal(mat.defines!.WORLDMAP_SCALE,(1/2.4).toFixed(5));
  assert.ok('WALK_CAST_BOWL' in mat.defines!);
  const water=basinWater();
  assert.equal(water.normalMap,null); assert.equal(water.ior,1.333);
  assert.ok('WALK_BASIN_WATER' in water.defines! && water.roughness<.1);
});

// 2026-12-22: the site and the app ship public/lite/models/ox.glb (quantized vertices, the size on the node), and the loader measured raw vertices: it refused
// the file, and the crude fallback stood under the Sea in every shipped build. The form must come out of BOTH files at the measured size.
test('the zebu passes its measure from the full file and from the smaller copy that ships', async () => {
  const { castForm } = await import('../../src/walk/temple-setting.ts');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const size = async (file: string) => {
    const b = readFileSync(new URL(`../../public/${file}`, import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString());
    for (const k of ['materials', 'textures', 'images', 'samplers']) delete j[k];           // form only: no image decoding here
    for (const m of j.meshes) for (const p of m.primitives) delete p.material;
    const bin = b.subarray(20 + n + 8, 20 + n + 8 + b.readUInt32LE(20 + n));
    const text = Buffer.from(JSON.stringify(j)), json = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]), u32 = (v: number) => { const o = Buffer.alloc(4); o.writeUInt32LE(v); return o; };
    const glb = Buffer.concat([b.subarray(0, 8), u32(28 + json.length + bin.length), u32(json.length), Buffer.from('JSON'), json, u32(bin.length), Buffer.from('BIN\0'), bin]);
    const gltf = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length) as ArrayBuffer, '');
    const geo = castForm(gltf.scene)!; geo.computeBoundingBox();
    assert.ok(geo.attributes.position!.array instanceof Float32Array && geo.attributes.normal);
    return { geo, s: geo.boundingBox!.getSize(new THREE.Vector3()) };
  };
  for (const file of ['models/ox.glb', 'lite/models/ox.glb']) {
    const { geo, s } = await size(file);
    assert.ok(Math.abs(s.y - SEA_OX.height) < .02 && Math.abs(s.z - SEA_OX.length) < .03, `${file}: ${s.y.toFixed(3)} high, ${s.z.toFixed(3)} long`);
    const nrm = geo.attributes.normal!; assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(nrm, 7).length() - 1) < .02);
  }
});
