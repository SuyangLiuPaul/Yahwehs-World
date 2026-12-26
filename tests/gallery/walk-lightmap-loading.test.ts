// Exercise the atlas loader without a browser or WebGL; actual pixels and frame times need a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import * as THREE from 'three';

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
      return { format: 'module', source: `${source}\nexport { loadAtlas, planarUv, setVisibility };`, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
const { loadAtlas, setLightmapRenderer, applyLightmap, preloadBake, lightmapTargets, splitBySet, packLayout, planarUv, setVisibility } = await import(lightmapUrl);
const { batchStatic } = await import('../../src/walk/craft.ts');

function harness(t: any) {
  const saved = { fetch: globalThis.fetch, createImageBitmap: globalThis.createImageBitmap,
    requestAnimationFrame: globalThis.requestAnimationFrame, document: globalThis.document,
    loadAsync: THREE.TextureLoader.prototype.loadAsync, info: console.info };
  t.after(() => {
    Object.assign(globalThis, { fetch: saved.fetch, createImageBitmap: saved.createImageBitmap,
      requestAnimationFrame: saved.requestAnimationFrame, document: saved.document });
    THREE.TextureLoader.prototype.loadAsync = saved.loadAsync;
    console.info = saved.info;
  });
  const frames: FrameRequestCallback[] = [], uploads: { tex: THREE.Texture; frame: number }[] = [];
  const fences: { signaled: boolean; failed: boolean; deleted: boolean }[] = [];
  const bitmaps: { url: string; closed: boolean; close(): void }[] = [];
  const options: unknown[] = [], logs: string[] = [], imageLoads: string[] = [];
  const fail = new Set<string>();
  const manifest = { atlas: 2048, meshes: [], scale: 1, encoding: 'cube', version: 2,
    int: { atlas: 4096, scale: 1 }, ground: { vertices: 0, hash: 'x', scale: 1 } };
  let frame = 0, bitmapMode: 'supported' | 'ignored' | 'rejected' = 'supported', imageDecodes = 0;
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, ALREADY_SIGNALED: 2, CONDITION_SATISFIED: 3, WAIT_FAILED: 4, TIMEOUT_EXPIRED: 5,
    fenceSync() { const f = { signaled: false, failed: false, deleted: false }; fences.push(f); return f; },
    flush() {}, isContextLost: () => false,
    clientWaitSync(f: { signaled: boolean; failed: boolean }) { return f.failed ? 4 : f.signaled ? 3 : 5; },
    deleteSync(f: { deleted: boolean }) { f.deleted = true; },
  };
  const makeRenderer = () => ({ initTexture(tex: THREE.Texture) { uploads.push({ tex, frame }); }, getContext: () => gl });
  const renderer = makeRenderer();
  setLightmapRenderer(renderer);
  globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => { frames.push(cb); return frames.length; }) as typeof requestAnimationFrame;
  globalThis.fetch = (async (url: string) => {
    if (url.endsWith('manifest.json')) return { ok: true, json: async () => manifest };
    if (fail.has(url)) return { ok: false, status: 404 };
    return { ok: true, blob: async () => ({ url }) };
  }) as typeof fetch;
  globalThis.createImageBitmap = (async (blob: { url: string }, opts: ImageBitmapOptions) => {
    if (bitmapMode === 'rejected') throw new TypeError('options unsupported');
    if (bitmapMode === 'supported') options.push([opts.imageOrientation, opts.premultiplyAlpha, opts.colorSpaceConversion]);
    const bitmap = { url: blob.url, closed: false, close() { this.closed = true; } };
    bitmaps.push(bitmap);
    return bitmap;
  }) as typeof createImageBitmap;
  THREE.TextureLoader.prototype.loadAsync = (async (url: string) => {
    imageLoads.push(url);
    return new THREE.Texture({ url, decode: async () => { imageDecodes++; } });
  }) as typeof THREE.TextureLoader.prototype.loadAsync;
  globalThis.document = { getElementById: () => null, dispatchEvent: () => true, body: { dataset: {} } } as unknown as Document;
  console.info = (...args: unknown[]) => logs.push(args.join(' '));
  // microtasks, and the macrotask yields loading takes between heavy steps (src/walk/yield.ts)
  const settle = async () => { for (let j = 0; j < 6; j++) { for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((r) => setTimeout(r, 0)); } };
  const tick = async () => {
    await settle();
    assert.ok(frames.length, 'a frame is scheduled');
    const pending = frames.splice(0);
    frame++;
    pending.forEach((cb) => cb(frame * 16));
    await settle();
  };
  return { frames, uploads, fences, bitmaps, options, logs, imageLoads, fail, manifest, renderer, makeRenderer, tick, settle,
    mode: (value: typeof bitmapMode) => { bitmapMode = value; }, imageDecodes: () => imageDecodes };
}

test('concurrent decodes upload one per frame and wait for GPU completion before resolving or starting another', async (t) => {
  const h = harness(t);
  const first = loadAtlas('/walks/bake/ark/light-int.webp');
  const cached = loadAtlas('/walks/bake/ark/light-int.webp');
  const second = loadAtlas('/walks/bake/ark/ao-int.webp');
  assert.equal(first, cached);
  let resolved = false;
  void first.then(() => { resolved = true; });
  await h.settle();
  assert.equal(h.frames.length, 1);
  assert.deepEqual(h.options, [['none', 'none', 'none'], ['none', 'none', 'none']]);
  await h.tick();
  assert.equal(h.uploads.length, 1);
  assert.equal(resolved, false);
  assert.equal(h.frames.length, 1);
  const tex = h.uploads[0]!.tex;
  assert.equal(tex.flipY, false);
  assert.equal(tex.premultiplyAlpha, false);
  assert.equal(tex.colorSpace, THREE.NoColorSpace);
  assert.equal(tex.channel, 1);
  assert.equal(tex.generateMipmaps, true);
  assert.equal(tex.minFilter, THREE.LinearMipmapLinearFilter);
  assert.equal(tex.magFilter, THREE.LinearFilter);
  assert.equal(tex.anisotropy, 4);
  h.fences[0]!.signaled = true;
  await h.tick();
  assert.equal(resolved, true);
  assert.equal(h.fences[0]!.deleted, true);
  assert.equal(h.uploads.length, 1);
  await h.tick();
  assert.equal(h.uploads.length, 2);
  assert.ok(h.uploads[1]!.frame > h.uploads[0]!.frame);
  h.fences[1]!.signaled = true;
  await h.tick();
  await Promise.all([first, second]);
  assert.match(h.logs[0]!, /^walk-atlas ark\/light-int\.webp decode=\d+\.\d upload=\d+\.\d ready=\d+\.\d$/);

  // A texture belongs to its renderer, not just its URL.
  setLightmapRenderer(h.makeRenderer());
  const otherRenderer = loadAtlas('/walks/bake/ark/light-int.webp');
  assert.notEqual(otherRenderer, first);
  await h.tick();
  h.fences[2]!.signaled = true;
  await h.tick();
  assert.notEqual(await otherRenderer, await first);
});

test('unsupported or ignored bitmap options fall back to the image-element path', async (t) => {
  const h = harness(t);
  for (const mode of ['ignored', 'rejected', 'missing'] as const) {
    if (mode === 'missing') globalThis.createImageBitmap = undefined as unknown as typeof createImageBitmap;
    else h.mode(mode);
    const url = `/walks/bake/fallback-${mode}/ground.webp`;
    const result = loadAtlas(url, true, true);
    await h.tick();
    const fence = h.fences.at(-1)!;
    fence.signaled = true;
    await h.tick();
    const tex = await result;
    assert.equal(tex.flipY, false);
    assert.equal(tex.premultiplyAlpha, false);
    assert.equal(tex.colorSpace, THREE.SRGBColorSpace);
    assert.equal(tex.wrapS, THREE.ClampToEdgeWrapping);
    assert.equal(tex.wrapT, THREE.ClampToEdgeWrapping);
    assert.equal((tex.image as { url: string }).url, url);
  }
  assert.equal(h.bitmaps.length, 1);
  assert.equal(h.bitmaps[0]!.closed, true);
  assert.equal(h.imageLoads.length, 3);
  assert.equal(h.imageDecodes(), 3);
  assert.ok(h.logs.every((line) => line.endsWith(' fallback=image')));
});

test('the bake does not resolve before every exterior and interior upload finishes', async (t) => {
  const h = harness(t);
  delete (h.manifest as { ground?: unknown }).ground;
  let resolved = false;
  const result = applyLightmap('complete-test', [], null, () => false).then((value: boolean) => { resolved = true; return value; });
  for (let i = 0; i < 4; i++) {
    await h.tick();
    assert.equal(h.uploads.length, i + 1);
    assert.equal(resolved, false);
    h.fences[i]!.signaled = true;
    await h.tick();
  }
  assert.equal(await result, true);
  assert.deepEqual(h.uploads.map(({ tex }) => (tex.image as { url: string }).url.split('/').at(-1)),
    ['light.webp', 'ao.webp', 'light-int.webp', 'ao-int.webp']);
  assert.equal(document.body.dataset.lightmap, 'ready');
});

test('a failed atlas still waits for its sibling uploads before the bake falls back', async (t) => {
  const h = harness(t);
  delete (h.manifest as { ground?: unknown }).ground;
  h.fail.add('/walks/bake/failure-test/ao.webp');
  let resolved = false;
  const result = applyLightmap('failure-test', [], null, () => false).then((value: boolean) => { resolved = true; return value; });
  for (let i = 0; i < 3; i++) {
    await h.tick();
    assert.equal(resolved, false);
    h.fences[i]!.signaled = true;
    await h.tick();
  }
  assert.equal(await result, false);
  assert.equal(h.uploads.length, 3);
});

test('a failed GPU upload releases the queue, closes its bitmap, and can be retried', async (t) => {
  const h = harness(t);
  const url = '/walks/bake/retry/light.webp';
  const first = loadAtlas(url);
  const failed = assert.rejects(first, /atlas upload failed/);
  await h.tick();
  h.fences[0]!.failed = true;
  await h.tick();
  await failed;
  assert.equal(h.bitmaps[0]!.closed, true);
  assert.equal(h.fences[0]!.deleted, true);
  const retry = loadAtlas(url);
  await h.tick();
  h.fences[1]!.signaled = true;
  await h.tick();
  await retry;
  assert.equal(h.uploads.length, 2);
});

test('variant preloading includes the interior and ground atlases before it completes', async (t) => {
  const h = harness(t);
  let done = false;
  const result = preloadBake('variant-test', 'other').then(() => { done = true; });
  for (let i = 0; i < 6; i++) {
    await h.tick();
    assert.equal(done, false);
    h.fences[i]!.signaled = true;
    await h.tick();
  }
  await result;
  assert.equal(h.uploads.length, 6);
  assert.deepEqual(h.uploads.map(({ tex }) => (tex.image as { url: string }).url.split('/').at(-1)),
    ['light.webp', 'ao.webp', 'light-int.webp', 'ao-int.webp', 'ground.webp', 'ground-ao.webp']);
});

// userData.lightmapOff: a small mesh inside a baked set whose few texels hold bled light (the palace's pillar drums, ×44
// in the cedar hall) stays in the bake's layout, so the bake still matches, but renders lit like an unbaked prop.
async function applyAll(h: ReturnType<typeof harness>, walk: string, roots: THREE.Object3D[]) {
  const result = applyLightmap(walk, roots, null, () => true);
  for (let i = 0; i < 4; i++) { await h.tick(); h.fences[i]!.signaled = true; await h.tick(); }
  return result;
}
const isBaked = (m: THREE.Mesh) => Boolean((m.material as THREE.MeshStandardMaterial).lightMap);

test('a lightmapOff mesh batched into a baked set keeps the bake\'s layout but takes no atlas', async (t) => {
  const h = harness(t);
  delete (h.manifest as { ground?: unknown }).ground;
  const stone = new THREE.MeshStandardMaterial({ color: 0xe3d8c0 });
  const build = (flag: boolean) => {
    const root = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.5), stone);
    wall.position.set(0, 1.5, 0);
    const drum = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.17, 6, 16).rotateX(Math.PI / 2), stone);
    drum.position.set(2, 0.5, 2);
    if (flag) drum.userData.lightmapOff = true;
    root.add(wall, drum);
    batchStatic(root);
    return root;
  };
  // the bake was made before the flag: the flagged scene must pack to the same meshes, vertex counts and hashes
  const ref = packLayout(splitBySet(lightmapTargets([build(false)]), () => true).int, 4096);
  (h.manifest as { meshes: unknown[] }).meshes = ref.meshes.map(({ name, vertices, hash }: { name: string; vertices: number; hash: string }) => ({ name, vertices, hash, set: 'int' }));
  const root = build(true);
  assert.equal((root.children[0] as THREE.Mesh).geometry.attributes.lightmapOff!.count, 36 + 576);
  assert.equal(await applyAll(h, 'lightmap-off-batched', [root]), true);
  const meshes = root.children as THREE.Mesh[];
  const baked = meshes.filter(isBaked), off = meshes.filter((m) => !isBaked(m));
  assert.equal(baked.length, 1);
  assert.equal(off.length, 1);
  // the wall keeps the atlas and the room gain; the drum is its own mesh on the plain (unbaked) material: no lightmap,
  // no gain, lit by the environment, which indoors is the room's probe
  assert.equal(baked[0]!.geometry.attributes.position!.count, 36);
  assert.ok(baked[0]!.geometry.attributes.uv1);
  assert.ok('LIGHTMAP_GAIN' in ((baked[0]!.material as THREE.MeshStandardMaterial).defines ?? {}));
  assert.equal(off[0]!.geometry.attributes.position!.count, 576);
  const plain = off[0]!.material as THREE.MeshStandardMaterial;
  assert.equal(plain.lightMap, null);
  assert.equal(plain.aoMap, null);
  assert.ok(!('LIGHTMAP_GAIN' in (plain.defines ?? {})));
  assert.ok('LIGHTMAP_OFF' in (plain.defines ?? {}), 'room light only from inside the room');
  assert.ok(plain.color.equals(stone.color));
  assert.equal(stone.lightMap, null);
  assert.equal(off[0]!.castShadow, baked[0]!.castShadow);
  off[0]!.geometry.computeBoundingBox();
  const c = off[0]!.geometry.boundingBox!.getCenter(new THREE.Vector3());
  assert.ok(c.distanceTo(new THREE.Vector3(2, 0.5, 2)) < 1e-4, 'the drum stays where it was');
  assert.ok(off[0]!.geometry.boundingSphere, 'bounds recomputed for culling');
  for (const m of meshes) assert.equal(m.geometry.attributes.lightmapOff, undefined);
});

function pegScene(h: ReturnType<typeof harness>, flag: boolean) {
  delete (h.manifest as { ground?: unknown }).ground;
  const stone = new THREE.MeshStandardMaterial({ color: 0xe3d8c0 });
  const build = (f: boolean) => {
    const root = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.5), stone);
    const peg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), stone);
    peg.position.set(1, 1, 1);
    if (f) peg.userData.lightmapOff = true;
    root.add(wall, peg);
    return root;
  };
  const ref = packLayout(splitBySet(lightmapTargets([build(false)]), () => true).int, 4096);
  (h.manifest as { meshes: unknown[] }).meshes = ref.meshes.map(({ name, vertices, hash }: { name: string; vertices: number; hash: string }) => ({ name, vertices, hash, set: 'int' }));
  return { root: build(flag), stone };
}

test('an unbatched lightmapOff mesh keeps its plain material and the rest of the set is baked', async (t) => {
  const h = harness(t);
  const { root, stone } = pegScene(h, true);
  assert.ok(stone);
  const [wall, peg] = root.children as THREE.Mesh[];
  assert.equal(await applyAll(h, 'lightmap-off-whole', [root]), true);
  assert.equal(root.children.length, 2);
  assert.ok(isBaked(wall!));
  const plain = peg!.material as THREE.MeshStandardMaterial;
  assert.equal(plain.lightMap, null);
  assert.ok('LIGHTMAP_OFF' in (plain.defines ?? {}));
  assert.equal(stone.lightMap, null);
});

test('without the flag nothing is split off and every target takes the atlas', async (t) => {
  const h = harness(t);
  const { root } = pegScene(h, false);
  assert.equal(await applyAll(h, 'lightmap-off-none', [root]), true);
  assert.equal(root.children.length, 2);
  assert.ok((root.children as THREE.Mesh[]).every(isBaked));
});

for (const tier of ['desktop', 'phone']) test(`${tier}: separate visibility binds exterior/interior/ground, survives variant changes and reuses the upload cache`, async (t) => {
  const h = harness(t);
  const { QUALITY } = await import(stubs['../quality.ts']!);
  QUALITY.tier = tier;
  t.after(() => { QUALITY.tier = 'desktop'; });
  const material = new THREE.MeshStandardMaterial();
  material.onBeforeCompile = (shader) => { shader.uniforms.procedural = { value: 7 }; };
  material.customProgramCacheKey = () => 'procedural';
  const root = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 0.3), material);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 0.3), material); inner.position.x = -4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), material.clone());
  ground.userData.lightmapPlanar = { x0: -10, z0: -10, size: 20 };
  root.add(wall, inner, ground);
  const interior = (p: THREE.Vector3) => p.x < -2;
  const sets = splitBySet(lightmapTargets([root]), interior);
  const layouts = { ext: packLayout(sets.ext, 2048), int: packLayout(sets.int, 4096) };
  Object.assign(h.manifest, {
    vis: 'separate',
    meshes: (['ext', 'int'] as const).flatMap((set) => layouts[set].meshes.map(({ name, vertices, hash }: any) => ({ name, vertices, hash, set }))),
    ground: { ...planarUv(ground), ...ground.userData.lightmapPlanar, scale: 1 },
  });
  const suffix = tier === 'phone' ? '-half' : '';
  const drain = async (result: Promise<unknown>, count: number) => {
    for (let i = 0; i < count; i++) { await h.tick(); h.fences.at(-1)!.signaled = true; await h.tick(); }
    assert.equal(await result, true);
  };
  const walk = `separate-${tier}`;
  await drain(applyLightmap(walk, [root], null, interior), 9);
  const bindings = [[wall, 'vis'], [inner, 'vis-int'], [ground, 'ground-vis']] as const;
  const uniforms: { value: THREE.Texture }[] = [];
  for (const [mesh, name] of bindings) {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    assert.ok('WALK_SEPARATE_VIS' in mat.defines);
    const shader = { uniforms: {} } as THREE.WebGLProgramParametersWithUniforms;
    mat.onBeforeCompile(shader, h.renderer as unknown as THREE.WebGLRenderer);
    const uniform = shader.uniforms.walkVisibilityMap!;
    assert.ok((uniform.value.image as { url: string }).url.endsWith(`/${name}${suffix}.webp`));
    assert.equal(uniform.value.colorSpace, THREE.NoColorSpace);
    uniforms.push(uniform);
    if (mesh !== ground) {
      assert.equal(shader.uniforms.procedural!.value, 7);
      assert.equal(mat.customProgramCacheKey(), 'procedural|walk-visibility');
    }
  }
  assert.ok(h.uploads.every(({ tex }) => (tex.image as { url: string }).url.endsWith(`${suffix}.webp`)));
  await drain(applyLightmap(walk, [root], 'other', interior), 9);
  for (const uniform of uniforms) assert.ok((uniform.value.image as { url: string }).url.includes(`${walk}-other/`));
  const uploads = h.uploads.length;
  assert.equal(await applyLightmap(walk, [root], null, interior), true);
  assert.equal(h.uploads.length, uploads, 'switching back uploads nothing');
  for (const uniform of uniforms) assert.ok((uniform.value.image as { url: string }).url.includes(`${walk}/`));
});

test('separate visibility is also preloaded for every set', async (t) => {
  const h = harness(t);
  Object.assign(h.manifest, { vis: 'separate' });
  const result = preloadBake('separate-preload');
  for (let i = 0; i < 9; i++) { await h.tick(); h.fences.at(-1)!.signaled = true; await h.tick(); }
  await result;
  const urls = h.uploads.map(({ tex }) => (tex.image as { url: string }).url);
  for (const name of ['vis', 'vis-int', 'ground-vis']) assert.ok(urls.some((url) => url.endsWith(`/${name}.webp`)));
});


test('visibility wrapping preserves distinct implicit program keys and explicit keys that use this', () => {
  const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial();
  a.onBeforeCompile = (shader) => { shader.uniforms.a = { value: 1 }; };
  b.onBeforeCompile = (shader) => { shader.uniforms.b = { value: 2 }; };
  const beforeA = a.customProgramCacheKey(), beforeB = b.customProgramCacheKey();
  assert.notEqual(beforeA, beforeB);
  setVisibility(a, new THREE.Texture()); setVisibility(b, new THREE.Texture());
  assert.equal(a.customProgramCacheKey(), beforeA + '|walk-visibility');
  assert.equal(b.customProgramCacheKey(), beforeB + '|walk-visibility');
  assert.notEqual(a.customProgramCacheKey(), b.customProgramCacheKey());
  const c = new THREE.MeshStandardMaterial(); c.name = 'explicit';
  c.customProgramCacheKey = function() { return this.name; };
  setVisibility(c, null); assert.equal(c.customProgramCacheKey(), 'explicit|walk-visibility');
});

for (const missing of ['ground', 'ground-ao', 'ground-vis']) test(`missing optional ${missing} preserves the bake and omits planar bindings`, async (t) => {
  const h = harness(t);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 0.3), new THREE.MeshStandardMaterial());
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial());
  ground.userData.lightmapPlanar = { x0: -10, z0: -10, size: 20 };
  const root = new THREE.Group(); root.add(wall, ground);
  const layout = packLayout(splitBySet(lightmapTargets([root]), () => false).ext, 2048);
  Object.assign(h.manifest, { vis: 'separate', meshes: layout.meshes.map(({ name, vertices, hash }: any) => ({ name, vertices, hash, set: 'ext' })),
    ground: { ...planarUv(ground), ...ground.userData.lightmapPlanar, scale: 1 } });
  const walk = `optional-${missing}`;
  h.fail.add(`/walks/bake/${walk}/${missing}.webp`);
  const result = applyLightmap(walk, [root], null, () => false);
  for (let i = 0; i < 8; i++) { await h.tick(); h.fences.at(-1)!.signaled = true; await h.tick(); }
  assert.equal(await result, true);
  assert.equal(document.body.dataset.lightmap, 'ready');
  assert.ok((wall.material as THREE.MeshStandardMaterial).lightMap);
  assert.equal(ground.material.lightMap, null);
  assert.equal(ground.material.aoMap, null);
});

test('layout 3 loads its precise UVs, detaches sub-texel detail and reports actual atlas filenames', async (t) => {
  const h = harness(t);
  delete (h.manifest as { ground?: unknown }).ground;
  const material = new THREE.MeshStandardMaterial({ name: 'Interior gold', metalness: 1 });
  const make = () => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(3,2,.3), material));
    const trim = new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.05), material); trim.position.set(0,1.2,0);
    root.add(trim); batchStatic(root); return root;
  };
  const ref = packLayout(splitBySet(lightmapTargets([make()]),()=>true).int,4096,.02,10,true);
  Object.assign(h.manifest,{layout:3,meshes:ref.meshes.map(({name,vertices,hash}:any)=>({name,vertices,hash,set:'int'}))});
  const root = make();
  assert.equal(await applyAll(h,'layout-three',[root]),true);
  const meshes = root.children as THREE.Mesh[];
  assert.equal(meshes.filter(isBaked).length,1);
  assert.equal(meshes.filter((m)=>!isBaked(m)).length,1);
  const baked = meshes.find(isBaked)!;
  assert.deepEqual(Array.from(baked.geometry.attributes.uv1.array), Array.from(ref.meshes[0].uv1.slice(0,72)));
  assert.equal((baked.material as THREE.MeshStandardMaterial).aoMapIntensity,(await import('../../src/walk/render/illumination.ts')).AO_INTENSITY.int);
  assert.match(document.body.dataset.lightmapName!, /^\/walks\/bake\/layout-three\/\[light.webp,ao.webp,light-int.webp,ao-int.webp\]$/);
  assert.equal(document.body.dataset.lightmapLayout,'3');
});
