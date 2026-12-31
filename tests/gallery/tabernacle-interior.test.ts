import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

const C = .445;
const { buildTabernacle, linenUnderside, coveringSag, COVERING_SAG } = await import('../../src/walk/tabernacle.ts');
const { bevelBox } = await import('../../src/walk/craft.ts');
const { installChunks, AO_OFF_GLSL } = await import('../../src/walk/render/chunks.ts');
const { SILVER, sanctuarySilver } = await import('../../src/walk/render/illumination.ts');
const { sanctuaryInteriorEnv, ENV_COLOR, interiorLevel } = await import('../../src/walk/render/interior-env.ts');
installChunks();
const built = buildTabernacle(C);
const meshes: THREE.Mesh[] = [];
built.group.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
const named = (re: RegExp) => meshes.filter((m) => re.test((m.material as THREE.Material).name));

// Round 6 step 14 (P2-1, P3-4): the boards stand on ninety-six silver sockets, two to a board, in one unbroken course (Ex 26:19).
test('step 14: ninety-six sockets, two under each board, contiguous: no gap over 2 cm along either long wall or the rear wall', () => {
  assert.equal(built.counts.sockets, 96);
  const batch = named(/^Interior socket silver$/).filter(m => !(m instanceof THREE.InstancedMesh));
  assert.equal(batch.length, 1, 'one batch of socket silver');
  const pos = batch[0]!.geometry.attributes.position as THREE.BufferAttribute;
  const one = bevelBox(1, 1, 1, new THREE.MeshBasicMaterial()).geometry.toNonIndexed().attributes.position!.count;
  // the batch is the 96 blocks (each `one` vertices) and the veil pillars' four round sockets
  const boxes: THREE.Box3[] = [];
  for (let i = 0; i < 96; i++) { const b = new THREE.Box3(); for (let k = 0; k < one; k++) b.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, i * one + k)); boxes.push(b); }
  assert.ok(pos.count > 96 * one, 'and the four veil-pillar sockets are in the same silver (Ex 26:32)');
  const boardW = 1.5 * C;
  for (const b of boxes) { assert.ok(b.min.y >= -1e-6 && b.max.y <= 0.23 * C, 'on the ground, under a quarter cubit high'); }
  const course = (pick: (b: THREE.Box3) => boolean, axis: 'x' | 'z', n: number, from: number, to: number) => {
    const row = boxes.filter(pick).sort((a, b) => a.min[axis] - b.min[axis]);
    assert.equal(row.length, n, `${n} sockets in the course`);
    assert.ok(Math.abs(row[0]!.min[axis] - from) <= 0.02 && Math.abs(row.at(-1)!.max[axis] - to) <= 0.02, `the course runs the wall's length (${row[0]!.min[axis].toFixed(3)} to ${row.at(-1)!.max[axis].toFixed(3)})`);
    for (let i = 1; i < row.length; i++) { const gap = row[i]!.min[axis] - row[i - 1]!.max[axis]; assert.ok(gap <= 0.02 + 1e-6 && gap >= 0.002, `joint ${i}: ${(gap * 1000).toFixed(1)} mm (a visible joint, no gap over 2 cm, no overlap)`); }
    for (const b of row) assert.ok(Math.abs((b.max[axis] - b.min[axis]) - (boardW / 2 - 0.008)) < 1e-3, 'half a board long, less the joint');
  };
  const longWall = (side: number) => (b: THREE.Box3) => Math.abs((b.min.z + b.max.z) / 2 - side * 5 * C) < 0.01 && b.max.x - b.min.x > b.max.z - b.min.z;
  course(longWall(-1), 'x', 40, -35 * C, -5 * C); course(longWall(1), 'x', 40, -35 * C, -5 * C);
  const rear = boxes.filter((b) => Math.abs((b.min.x + b.max.x) / 2 + 35 * C) < 0.01);
  assert.equal(rear.length, 16, 'six rear boards and the two corner boards (26:22-23)');
  // no two socket tops share a plane where they overlap (the corner boards' sockets overlap the rear row: they would flicker)
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i]!, b = boxes[j]!;
    const overlap = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) > 0.01 && Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) > 0.01;
    if (overlap) assert.ok(Math.abs(a.max.y - b.max.y) > 0.002, 'overlapping sockets differ in height');
  }
});

test('step 14: socket silver is a conductor lit by an authored, elevation-only environment: no map, no emission, and never above the gold wall\'s level', () => {
  const m = sanctuarySilver();
  assert.equal(m.metalness, 1); assert.ok(m.roughness >= 0.35 && m.roughness <= 0.5, 'the spec\'s roughness'); assert.equal(m.emissive.getHex(), 0);
  assert.ok('WALK_AUTHORED_ENV' in m.defines! && m.userData.authoredEnv === true && m.envMap, 'its own environment, kept by the stage');
  assert.ok(!('WALK_LEAF' in m.defines!), 'cast, not beaten leaf: no sheets, no seams');
  assert.ok(m.name.startsWith('Interior '), 'the rooms\' fills reach it');
  // the reflected level against the gold wall's (F0 luminance x environment level x intensity): tops no brighter than the wall, sides a shade under
  const lum = (hex: number, env: readonly number[]) => { const c = new THREE.Color(hex); return 0.2126 * c.r * env[0]! + 0.7152 * c.g * env[1]! + 0.0722 * c.b * env[2]!; };
  const weight = SILVER.f0.reduce((v,c,i)=>v+c*SILVER.environment[i]!*([.2126,.7152,.0722][i]!),0);
  const wall = lum(0xbc8a2e,ENV_COLOR)*interiorLevel(0);
  const top = weight*interiorLevel(35*Math.PI/180)*SILVER.env;
  const side = weight*interiorLevel(-25*Math.PI/180)*SILVER.env;
  assert.ok(top <= wall && side < top);
  assert.equal(m.envMap,sanctuaryInteriorEnv(1,{color:SILVER.environment}));
  assert.ok(SILVER.environment[2] >= .75 && SILVER.environment[2] < SILVER.environment[0]);
  assert.deepEqual(m.color.toArray(),[.97,.96,.91]);
  const joints = named(/^Interior silver joint$/);
  assert.equal(joints.length,1);
  assert.equal((joints[0] as THREE.InstancedMesh).count,91);
  assert.equal((joints[0]!.material as THREE.MeshStandardMaterial).roughness,.8);
  const lips=named(/^Interior socket silver$/).find(m=>m instanceof THREE.InstancedMesh) as THREE.InstancedMesh;
  assert.equal(lips.count,182);
  const left=new THREE.Matrix4(), right=new THREE.Matrix4();
  for (let i=0; i<lips.count; i+=2) {
  lips.getMatrixAt(i,left); lips.getMatrixAt(i+1,right);
  const box = new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5));
  const a = box.clone().applyMatrix4(left), b = box.clone().applyMatrix4(right);
  const gap = Math.max(b.min.x-a.max.x,a.min.x-b.max.x,b.min.z-a.max.z,a.min.z-b.max.z);
  assert.ok(Math.abs(gap-.004)<1e-5);
  }
});

// Round 6 step 14 (N3): nothing stands through the linen ceiling, and the ceiling takes no baked occlusion.
test('step 14: the coverings\' sag is one function, and no pillar, hanging or clasp stands through the linen ceiling', () => {
  assert.ok(Math.abs(coveringSag(0, 0) - COVERING_SAG) < 1e-9 && coveringSag(7, 5) === 0, 'deepest in mid-span at the door, none at the walls');
  assert.ok(Math.abs(linenUnderside(-25 * C, 0, C) - (C * (10 - coveringSag(20, 0)) + .025)) < 1e-9);
  assert.ok(Math.abs(linenUnderside(-20 * C, 5 * C, C) - (10 * C + .025)) < 1e-9, 'on the board tops at the walls');
  const skip = /veil|Goat hair|Rams|Outer hides|sheet gold/;   // the coverings themselves (the ceiling uses the veil's weave) and the boards the cloth lies on
  let checked = 0, over = 0, worst = 0, who = '';
  const v = new THREE.Vector3();
  for (const m of meshes) {
    const name = (m.material as THREE.Material).name;
    const hangs = !!m.userData.rest;   // the veil and the door screen: dynamic or static cloth panels, checked by vertex
    if (skip.test(name) && !hangs) continue;
    m.updateWorldMatrix(true, false);
    const p = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (v.x > -5.05 * C || v.x < -34.8 * C || Math.abs(v.z) > 4.8 * C || v.y < 8 * C) continue;   // inside the room, near the ceiling
      checked++;
      const d = v.y - linenUnderside(v.x, v.z, C);
      if (d > 0.06) { over++; if (d > worst) { worst = d; who = name; } }
    }
  }
  assert.ok(checked > 500, `vertices near the ceiling were checked (${checked})`);
  assert.equal(over, 0, `${over} vertices stand through the linen, the worst ${worst.toFixed(3)} m (${who})`);
});
test('step 14: the veil and the door screen still close the room to the ceiling and to both walls', () => {
  const hung = meshes.filter((m) => m.userData.rest && Math.abs(new THREE.Vector3().setFromMatrixPosition(m.matrixWorld).x + 25 * C) < 0.5);
  assert.ok(hung.length >= 1, 'the veil');
  for (const m of hung) {
    m.updateWorldMatrix(true, false);
    const p = m.geometry.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    const tops = new Map<number, number>(); let zMin = 9, zMax = -9;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const k = Math.round(v.z * 20); tops.set(k, Math.max(tops.get(k) ?? 0, v.y)); zMin = Math.min(zMin, v.z); zMax = Math.max(zMax, v.z); }
    assert.ok(zMin <= -4.95 * C && zMax >= 4.95 * C, 'wall to wall');
    for (const [k, top] of tops) { const z = k / 20; if (Math.abs(z) > 4.8 * C) continue; const gap = linenUnderside(-25 * C, z, C) - top; assert.ok(gap >= 0 && gap <= 0.05, `the veil's top is within 5 cm under the ceiling at z ${z.toFixed(2)} (${gap.toFixed(3)})`); }
    assert.deepEqual(Array.from((m.userData.rest as Float32Array).slice(0, 30)), Array.from((p.array as Float32Array).slice(0, 30)), 'its rest shape is the hung shape (the crossing presses and releases it)');
  }
});
test('step 14: the linen ceiling takes no baked occlusion, by a define the batched clone keeps; nothing else does', async () => {
  const AO = (THREE.ShaderChunk as Record<string, string>).aomap_fragment!;
  assert.match(AO_OFF_GLSL, /^#ifdef WALK_AO_OFF\s+ambientOcclusion = 1\.0;\s+#endif$/);
  assert.ok(AO.indexOf(AO_OFF_GLSL) > AO.indexOf('float ambientOcclusion') && AO.indexOf(AO_OFF_GLSL) < AO.indexOf('reflectedLight.indirectDiffuse *= ambientOcclusion;'), 'before any use of the occlusion');
  const off = new Set<string>();
  for (const m of meshes) if ('WALK_AO_OFF' in ((m.material as THREE.MeshStandardMaterial).defines ?? {})) off.add((m.material as THREE.Material).name);
  assert.deepEqual([...off], ['Interior veil'], 'only the ceiling linen (it shares the veil\'s name, not its material)');
  const ceilings = meshes.filter((m) => 'WALK_AO_OFF' in ((m.material as THREE.MeshStandardMaterial).defines ?? {}));
  for (const m of ceilings) { const b = new THREE.Box3().setFromObject(m); assert.ok(b.max.y > 9 * C && b.max.x - b.min.x > 20 * C, 'it is the ceiling, not the veil'); }
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../../src/walk/render/lightmap.ts', import.meta.url), 'utf8'), /WALK_\([A-Z_|]*\bAO_OFF\b[A-Z_|]*\)/);
});

test('linen replaces its baked texel with the room fill before the inner-room override', () => {
  const chunk = THREE.ShaderChunk.lights_fragment_maps;
  const start = chunk.indexOf('#if defined(WALK_AO_OFF) && defined(WALK_INTERIOR_FILL)');
  assert.ok(start > chunk.indexOf('vec3 lightMapIrradiance'));
  assert.match(chunk.slice(start), /lightMapIrradiance = vec3\(WALK_INTERIOR_FILL\);/);
  assert.ok(start < chunk.indexOf('lightMapIrradiance = vec3(walkEnv.evenRoom)'));
});

test('roof linen keeps flat fill and shadow isolation through stage setup and atlas cloning', async () => {
  const { Stage } = await import('../../src/walk/render/stage.ts');
  const { prepareIllumination } = await import('../../src/walk/render/illumination.ts');
  const { unbakedSurface } = await import('../../src/walk/render/lightmap.ts');
  const linen=meshes.filter(m=>m.userData.noReceiveShadow);
  assert.equal(linen.length,1);
  Stage.prototype.addStatic.call({statics:[]} as never,built.group);
  prepareIllumination([built.group],'tabernacle');
  const material=linen[0]!.material as THREE.MeshPhysicalMaterial;
  assert.equal(linen[0]!.receiveShadow,false);
  for(const m of [material,unbakedSurface(material)]) {
    assert.equal(+m.defines!.WALK_LINEN_FILL,1.24);
    assert.ok('WALK_AO_OFF' in m.defines!);
  }
  const layers=[/^Goat hair$/, /^Rams' skins$/, /^Outer hides$/].map(named);
  let closest=Infinity;
  for(let x=-34;x<=-6;x+=2) for(let z=-4.75;z<=4.75;z+=.95) {
    const ray=new THREE.Raycaster(new THREE.Vector3(x*C,8*C,z*C), new THREE.Vector3(0,1,0));
    const cloth=ray.intersectObjects(linen)[0]!;
    for (const layer of layers) {
      const covering=ray.intersectObjects(layer)[0]!;
      closest=Math.min(closest,(covering.distance-cloth.distance)/C);
    }
  }
  console.info('MIN_ROOF_CLEARANCE_CUBITS',closest);
  assert.ok(closest>.02);
});

test('all 96 cast blocks retain their own coordinates through batching', () => {
  const mesh=named(/^Interior socket silver$/).find(m=>!(m instanceof THREE.InstancedMesh))!;
  const p=mesh.geometry.getAttribute('socketOrigin'), origins=new Set<string>();
  for(let i=0;i<p.count;i++) if(p.getX(i)<0) origins.add(p.getX(i)+','+p.getY(i));
  assert.equal(origins.size,96);
  assert.equal(+(mesh.material as THREE.MeshStandardMaterial).defines!.WALK_OBJ_CEIL,1.10);
  assert.match(THREE.ShaderChunk.normal_fragment_maps,/socketPoint \+ socketSeed/);
  assert.match(THREE.ShaderChunk.normal_fragment_maps,/\.46631 \* inward/);
});

test('the shipped atlas still identifies every static tabernacle builder batch', async()=>{
  const {readFileSync}=await import('node:fs');
  const {Stage}=await import('../../src/walk/render/stage.ts');
  const {lightmapTargets,splitBySet}=await import('../../src/walk/render/lightmap.ts');
  await built.ready;
  const inside=(p:THREE.Vector3)=>p.x< -5*C && p.x> -35*C && Math.abs(p.z)<5*C && p.y<10*C;
  const interior=Stage.prototype.interiorTest.call({zones:[{fog:false,test:inside}]} as never);
  const sets=splitBySet(lightmapTargets([built.group]),interior);
  const manifest=JSON.parse(readFileSync(new URL('../../public/walks/bake/tabernacle/manifest.json',import.meta.url),'utf8'));
  let checked=0;
  for (const [set,meshes] of Object.entries(sets)) for(const mesh of meshes) {
    const p=mesh.geometry.getAttribute('position'), vertex=new THREE.Vector3();
    let hash=2166136261;
    for(let i=0;i<p.count;i++) {
      vertex.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
      for(const value of [vertex.x,vertex.y,vertex.z]) hash=Math.imul(hash^Math.round(value*1000),16777619)>>>0;
    }
    // the page tells a batch by its shape, not its name (loadLightmap): the screens' cloth took a name of its own after the bake (31 Dec)
    assert.ok(manifest.meshes.some((m:{name:string;set:string;hash:string;vertices:number})=>
      (m.name===mesh.name || mesh.name==='Batched · Screen cloth') && m.set===set && m.vertices===p.count && m.hash===hash.toString(16)),mesh.name);
    checked++;
  }
  assert.equal(checked,23);
});
