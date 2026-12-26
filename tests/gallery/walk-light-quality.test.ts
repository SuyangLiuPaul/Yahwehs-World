import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWalks } from './fixtures/walk-builders.ts';

const C = .445;
const walks = await buildWalks();
const volumes = {
  tabernacle: new THREE.Box3(new THREE.Vector3(-35*C, .75*C, -5*C), new THREE.Vector3(-25*C, 10*C, 5*C)),
  temple: new THREE.Box3(new THREE.Vector3(-30*C, .75*C, -10*C), new THREE.Vector3(-10*C, 20*C, 10*C)),
};
function emitters(root: THREE.Object3D, volume: THREE.Box3) {
  const bad: string[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const p = o.getWorldPosition(new THREE.Vector3());
    if ((o as THREE.Light).isLight && volume.containsPoint(p)) bad.push(`light ${o.name}`);
    const m = o as THREE.Mesh;
    const materials = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    const glowing = materials.some((m) => (m as THREE.MeshStandardMaterial).emissive?.getHex() > 0 && (m as THREE.MeshStandardMaterial).emissiveIntensity > 0 || m.blending === THREE.AdditiveBlending);
    if (glowing && volume.intersectsBox(new THREE.Box3().setFromObject(o))) bad.push(`emitter ${o.name}`);
  });
  return bad;
}
for (const name of ['tabernacle', 'temple'] as const) {
  test(`${name}: no light, emissive surface or additive sprite in the Most Holy Place above the ark`, () => {
    assert.deepEqual(emitters(walks[name].group, volumes[name]), []);
    // Prove the scan sees nested world transforms and each forbidden kind.
    for (const object of [new THREE.PointLight(), new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.1), new THREE.MeshStandardMaterial({emissive: 0xffaa44})), new THREE.Sprite(new THREE.SpriteMaterial({blending: THREE.AdditiveBlending}))]) {
      const root = new THREE.Group(); root.position.copy(volumes[name].getCenter(new THREE.Vector3())); root.add(object);
      assert.equal(emitters(root, volumes[name]).length, 1);
    }
  });
  test(`${name}: shadowless sanctuary lamp points cannot shine through the veil`, () => {
    const points: THREE.PointLight[] = [];
    walks[name].group.traverse((o) => { if ((o as THREE.PointLight).isPointLight && !(o as THREE.PointLight).castShadow) points.push(o as THREE.PointLight); });
    assert.equal(points.length, 0, `${points.length} shadowless point sources; use shadowed bake lamps`);
  });
}

test('incense is low, grey and normal-blended with depth testing', () => {
  const wisps: THREE.Mesh[] = [];
  walks.temple.group.traverse((o) => { if ((o as THREE.Mesh).material && ((o as THREE.Mesh).material as THREE.Material).name === 'Incense wisps') wisps.push(o as THREE.Mesh); });
  assert.equal(wisps.length, 3);
  for (const wisp of wisps) {
    const mat = wisp.material as THREE.MeshBasicMaterial;
    assert.equal(mat.blending, THREE.NormalBlending);
    assert.ok(mat.opacity <= .06); assert.equal(mat.depthTest, true); assert.equal(mat.depthWrite, false);
    assert.ok(mat.color.r < .25 && mat.color.g < .25 && mat.color.b < .25);
    assert.ok(new THREE.Box3().setFromObject(wisp).max.y < 2, 'no column rising to veil top');
  }
});

test('cherubim wings are closed three-dimensional carvings with separated rounded feathers', async () => {
  const { buildStandingCherub } = await import('../../src/structures/temple-parts.ts');
  const gold = new THREE.MeshStandardMaterial({metalness: 1, roughness: .6});
  const cherub = buildStandingCherub(C, gold);
  const wings = cherub.children.filter((o) => o.name === 'Carved gilded wing') as THREE.Mesh[];
  assert.equal(wings.length, 2);
  for (const wing of wings) {
    const g = wing.geometry; g.computeBoundingBox();
    assert.ok(g.boundingBox!.max.x - g.boundingBox!.min.x > C * .2, 'cambered depth');
    const edges = new Map<string, number>();
    for (let i = 0; i < g.index!.count; i += 3) for (let j = 0; j < 3; j++) {
      const a = g.index!.getX(i+j), b = g.index!.getX(i+(j+1)%3);
      const key = [a,b].sort((a,b)=>a-b).join(','); edges.set(key, (edges.get(key) ?? 0)+1);
    }
    assert.ok([...edges.values()].every((n) => n === 2), 'closed manifold, no open flat membrane');
  }
  assert.equal(cherub.children.filter((o) => o.name === 'Gilded carved feather').length, 96);
});

test('layout 3 separates sub-millimetre surfaces and keeps padded chart rectangles disjoint', async () => {
  const { packLayout } = await import('../../src/walk/render/lightmap.ts');
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  const surface = () => new THREE.PlaneGeometry(2, 2).rotateY(Math.PI/2);
  const geometry = mergeGeometries([surface(), surface().translate(.0004,0,0)])!;
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial()); mesh.updateMatrixWorld(true);
  assert.equal(packLayout([mesh],512,.02,3,false).charts.length, 1, 'legacy scan reproduces overlapping islands');
  const layout = packLayout([mesh],512,.02,10,true);
  assert.equal(layout.charts.length, 2);
  const [a,b] = layout.charts;
  assert.ok(a.x+a.w <= b.x || b.x+b.w <= a.x || a.y+a.h <= b.y || b.y+b.h <= a.y);
  for (let i=0;i<layout.meshes[0].uv1.length;i+=2) {
    const x = layout.meshes[0].uv1[i]*512, y = layout.meshes[0].uv1[i+1]*512;
    assert.ok(layout.charts.some((r) => x>=r.x+9.99 && y>=r.y+9.99 && x<=r.x+r.w-9.99 && y<=r.y+r.h-9.99));
  }
});

test('real sanctuary geometry fits the new padded 4096 interior atlas', async () => {
  const { lightmapTargets, packLayout } = await import('../../src/walk/render/lightmap.ts');
  for (const name of ['tabernacle','temple'] as const) {
    const targets = lightmapTargets([walks[name].group]);
    const layout = packLayout(targets,4096,.02,10,true);
    assert.ok(layout.density > 0);
    assert.ok(layout.charts.every((r) => Number.isFinite(r.x) && Number.isFinite(r.y) && r.x+r.w<=4096 && r.y+r.h<=4096));
    console.info(`${name}: padded atlas charts=${layout.charts.length}, density=${layout.density.toFixed(2)} texels/m`);
  }
});

test('altar fires use solid flame tongues and coals, with no additive flare stacking', async () => {
  const { addFire } = await import('../../src/walk/render/atmosphere.ts');
  const frames: ((dt:number,t:number)=>void)[] = [];
  const stage = { scene: new THREE.Scene(), rng: () => () => .5, onFrame: (fn:any) => frames.push(fn) };
  const fire = addFire(stage as any, {position: new THREE.Vector3(2,1,3), light:false, embers:false});
  assert.equal(fire.children.filter((o) => (o as THREE.Sprite).isSprite).length, 0);
  assert.equal(fire.children.length, 31, '22 coals and 9 shader flame tongues');
  for (const object of fire.children as THREE.Mesh[]) {
    assert.equal((object.material as THREE.Material).blending, THREE.NormalBlending);
    assert.equal(object.userData.bakeIgnore, true);
    assert.equal(object.userData.dynamic, true);
  }
  frames.forEach((fn) => fn(0,4));
  assert.ok(fire.children.every((o) => o.scale.toArray().every(Number.isFinite)));
});

test('procedural instanced materials include instance transforms and avoid WebKit reserved identifiers', async () => {
  const { timberMaterial, plasterMaterial } = await import('../../src/walk/jerusalem-surfaces.ts');
  const { masonryMaterial } = await import('../../src/walk/jerusalem-masonry.ts');
  for (const mat of [timberMaterial('#987754',()=>C), plasterMaterial('#b39a78',()=>C), masonryMaterial({kind:'sawn'},()=>C)]) {
    const shader = {uniforms:{},vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader:THREE.ShaderLib.standard.fragmentShader};
    mat.onBeforeCompile(shader as any, {} as any);
    assert.match(shader.vertexShader,/surfacePosition = instanceMatrix \* surfacePosition/);
    assert.match(shader.vertexShader,/objectNormal \/ max/);
    assert.doesNotMatch(shader.vertexShader+shader.fragmentShader,/\b(?:float|vec[234]|mat[234]|sampler2D)\s+(?:patch|sample|input|filter|texture)\b/);
  }
});

test('sub-texel charts use probe shading, never overlapping neutral islands', async () => {
  const { packLayout } = await import('../../src/walk/render/lightmap.ts');
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.05),new THREE.MeshStandardMaterial());mesh.updateMatrixWorld(true);
  const layout = packLayout([mesh],512,.02,10,true);
  assert.deepEqual(layout.neutral, []);
  assert.deepEqual(layout.charts, []);
  assert.ok(Array.from(mesh.geometry.attributes.lightmapOff.array).every((x) => x === 1));
});

test('the hand-painted contact blob effect is disabled on crowds', () => {
  // Since the realistic rig crowd replaced the mannequins, palace and nehemiah may carry no blob mesh at all;
  // any that remains must stay hidden and out of shadows and bakes.
  let meshes = 0;
  for (const w of [walks.nehemiah, walks.palace]) w.group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes++;
    if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry?.attributes?.aBlob) {
      assert.equal(o.visible,false);assert.equal(o.userData.noCast,true);assert.equal(o.userData.bakeIgnore,true);
    }
  });
  assert.ok(meshes>0, 'the real palace and Nehemiah scenes were inspected');
});

test('unlit flock materials become shaded wool while preserving geometry, maps and transforms', async () => {
  const { conformModel } = await import('../../src/walk/render/life.ts');
  const map = new THREE.Texture();
  const geometry = new THREE.BoxGeometry();
  const sheep = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xffffff,map}));
  sheep.position.set(2,3,4);
  conformModel(sheep,'#cfc6b2',.6);
  const mat = sheep.material as unknown as THREE.MeshStandardMaterial;
  assert.equal(mat.isMeshStandardMaterial,true);assert.equal(mat.map,map);
  assert.equal(sheep.geometry,geometry);assert.deepEqual(sheep.position.toArray(),[2,3,4]);
  assert.equal(mat.emissive.getHex(),0);assert.ok(mat.color.r<1);
});

test('bird effects start outside the load-time probes and preserve their flock count when drawn', async () => {
  const { addBirds } = await import('../../src/walk/render/life.ts');
  const frames: ((dt:number,t:number)=>void)[] = [];
  const stage = {scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(60,1,.1,1000),height:812,rng:()=>()=>.5,onFrame:(fn:any)=>frames.push(fn)};
  const birds = addBirds(stage as any,{kind:'dove',count:3,centre:new THREE.Vector3(),radius:30,height:10});
  assert.equal(birds.count,0);assert.equal(birds.userData.bakeIgnore,true);
  assert.equal(birds.geometry.attributes.position.count,18,'narrow body and swept wings replace diamond quads');
  frames.forEach((fn)=>fn(0,3));assert.equal(birds.count,3);
});

test('layout 3 charts a curved column as a few real strips, not one sub-texel sliver per facet (the black palace pillars)', async () => {
  const { packLayout } = await import('../../src/walk/render/lightmap.ts');
  const column = new THREE.Mesh(new THREE.CylinderGeometry(.28, .33, 12.9, 40, 4).toNonIndexed(), new THREE.MeshStandardMaterial());
  column.updateMatrixWorld(true);
  const layout = packLayout([column], 4096, .02, 10, true);
  assert.ok(layout.charts.length <= 12, `${layout.charts.length} charts for one column`);
  const density = layout.density;
  for (const chart of layout.charts) {
    const w = (chart.w - 20) / density;
    if (chart.cls < 4 || chart.cls > 5) assert.ok(chart.w - 20 >= 2, `chart ${JSON.stringify(chart)} is at least two texels wide`);
    void w;
  }
});

test('the illumination floors survive the lightmap clone (Material.copy() resets defines, which silently disabled every floor)', async () => {
  const { prepareIllumination, INDIRECT_FLOORS } = await import('../../src/walk/render/illumination.ts');
  const { unbakedSurface } = await import('../../src/walk/render/lightmap.ts');
  const root = new THREE.Group();
  const interior = new THREE.MeshStandardMaterial({ name: 'Interior cedar' });
  const bronze = new THREE.MeshStandardMaterial({ name: 'Molten bronze', metalness: 1 });
  for (const m of [interior, bronze]) root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m));
  prepareIllumination([root], 'palace');
  const a = unbakedSurface(interior), b = unbakedSurface(bronze);
  assert.equal(a.defines!.WALK_INDIRECT_FLOOR, INDIRECT_FLOORS.palace.toFixed(3));
  assert.ok('WALK_INTERIOR_FILL' in a.defines!);
  assert.ok('WALK_RADIANCE_FLOOR' in b.defines!, 'metals keep a broad reflection floor outside rooms too');
  assert.ok('LIGHTMAP_OFF' in a.defines!);
});

test('the even sanctuary fill is a shader irradiance bounded to the oracle box: no light object, no emissive, nothing above the ark', async () => {
  const { readFileSync } = await import('node:fs');
  const chunks = readFileSync(new URL('../../src/walk/render/chunks.ts', import.meta.url), 'utf8');
  const uses = chunks.match(/walkEnv\.evenRoom > 0\.0 && walkEnv\.probeOn > \.?0?\.5/g) ?? [];
  assert.ok(uses.length >= 2, 'both the baked and the probe path take the fill only inside the probe box');
  assert.match(chunks, /step\(walkEnv\.probeMin - \.3, vWalkWorld\)/);
  const { EVEN_SANCTUARY_IRRADIANCE } = await import('../../src/walk/render/illumination.ts');
  assert.ok(EVEN_SANCTUARY_IRRADIANCE > 0 && EVEN_SANCTUARY_IRRADIANCE <= 2, 'a uniform level, never a hot spot');
});
