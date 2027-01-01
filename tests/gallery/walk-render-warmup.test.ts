// Exercise the warm-up's state handling without a WebGL context. GPU compilation is verified in the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';

const stageUrl = new URL('../../src/walk/render/stage.ts', import.meta.url).href;
const atmosphereUrl = new URL('../../src/walk/render/atmosphere.ts', import.meta.url).href;
const moduleUrl = (source: string) => `data:text/javascript,${encodeURIComponent(source)}`;
const stubs: Record<string, string> = {
  three: `
    export const DefaultLoadingManager = {};
    export class CanvasTexture { constructor(canvas) { this.image = canvas; } }
    export class WebGLRenderTarget { constructor(w, h) { this.width = w; this.height = h; } dispose() { this.disposed = true; } }
    export class Vector3 {
      constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
      copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
      setFromMatrixPosition(m) { return this.copy(m); }
      distanceToSquared(v) { return (this.x-v.x)**2 + (this.y-v.y)**2 + (this.z-v.z)**2; }
      distanceTo(v) { return Math.sqrt(this.distanceToSquared(v)); }
    }
    export class Color { constructor(value) { this.value = value; } copy(c) { this.value = c.value; return this; } }
    export class PointLight {
      constructor(color, intensity = 1, distance = 0, decay = 2) {
        this.color = new Color(color.value ?? color); this.intensity = intensity; this.distance = distance;
        this.decay = decay; this.position = new Vector3(); this.visible = true; this.castShadow = false;
      }
    }
  `,
  './chunks.ts': 'export const WALK_ENV = { dust: 7 }; export function installChunks() {}',
  './looks.ts': 'export function resolveLook() {} export function sunVector() {}',
  './sky.ts': 'export function buildSky() {} export function exportSkyHdr() {}',
  './shadows.ts': 'export class Cascades {}',
  './post.ts': 'export function buildPost() {}',
  '../quality.ts': "export const TIER = 'phone'; export const QUALITY = { maxPointLights: 2 };",
  // preloadBake and loadFarData: the stage asks for the bake's atlases and the hills' file as it is built (add1eb2, ea47b67)
  './lightmap.ts': 'export function applyLightmap() {} export function exportBakeScene() {} export function setLightmapRenderer() {} export function preloadBake() {}',
  './far-data.ts': 'export const NO_FAR = []; export function loadFarData() { return Promise.resolve(null); }',
  './probes.ts': 'export function captureProbes() {}',
  './warm-glyphs.ts': 'export async function warmGlyphs() {}', // laying out the buttons' signs needs a browser
};
const urls = Object.fromEntries(Object.entries(stubs).map(([name, source]) => [name, moduleUrl(source)]));
registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((context.parentURL === stageUrl || context.parentURL === atmosphereUrl) && urls[specifier]) {
      return { url: urls[specifier], shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === stageUrl || url === atmosphereUrl) {
      const source = stripTypeScriptTypes(readFileSync(new URL(url), 'utf8')).replaceAll('import.meta.env.DEV', 'true');
      return { format: 'module', source: source + (url === atmosphereUrl ? '\nexport { opaqueMaskTexture };' : ''), shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const { Stage } = await import(stageUrl);
const { addLamp, opaqueMaskTexture } = await import(atmosphereUrl);
const { Vector3 } = await import(urls.three!);
const { WALK_ENV } = await import(urls['./chunks.ts']!);

test('sprite mask conversion preserves every alpha value in opaque RGB for WebKit', () => {
  const pixels = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) pixels.set([255, 255, 255, i], i * 4);
  const canvas = { width: 256, height: 1, getContext: () => ({
    getImageData: () => ({ data: pixels }), putImageData: (image: { data: Uint8ClampedArray }) => assert.equal(image.data, pixels),
  }) };
  const texture = opaqueMaskTexture(canvas);
  assert.equal(texture.image, canvas);
  for (let i = 0; i < 256; i++) assert.deepEqual([...pixels.slice(i * 4, i * 4 + 4)], [i, i, i, 255]);
});

test('assets remain below completion during nested loader discovery, even when the first item reports 1/1', async (t) => {
  const previous = globalThis.document;
  t.after(() => { globalThis.document = previous; });
  const bar = { value: 0, dataset: {} };
  let signals = 0;
  globalThis.document = { getElementById: () => bar, dispatchEvent: () => { signals++; return true; } } as unknown as Document;
  const { DefaultLoadingManager } = await import(urls.three!);
  DefaultLoadingManager.onProgress('first', 1, 1);
  assert.equal(bar.value, 0.35 * 0.95);
  DefaultLoadingManager.onProgress('nested', 2, 8);
  assert.equal(bar.value, 0.35 * 0.95, 'nested jobs cannot regress or prematurely complete assets');
  assert.equal(signals, 2, 'every completed asset still heartbeats even while the fraction is capped');
});

test('warm-up restores hidden objects between async variants and renders shadows and post before handover', async (t) => {
  const previous = globalThis.document;
  t.after(() => { globalThis.document = previous; });
  const bar = { value: 0, dataset: {} };
  globalThis.document = { getElementById: () => bar, dispatchEvent: () => true } as unknown as Document;
  const stage = Object.create(Stage.prototype);
  const objects = [{ visible: true, frustumCulled: true }, { visible: false, frustumCulled: true }, { visible: false, frustumCulled: false }];
  const original = objects.map((o) => ({ ...o }));
  const light = { castShadow: true, shadow: { needsUpdate: false } };
  const originalTarget = {}, read = {}, write = {};
  let currentTarget: unknown = originalTarget, face = 2, mip = 1;
  const compiles: (string | null)[] = [], draws: (string | null)[] = [];
  const finish: (() => void)[] = [];
  let postDraws = 0;
  const composer = {
    renderToScreen: true, readBuffer: read, writeBuffer: write, passes: [{ renderToScreen: true }],
    render() {
      assert.deepEqual(objects, original);
      assert.equal(this.renderToScreen, true);
      postDraws++;
      this.readBuffer = write; this.writeBuffer = read; this.passes[0]!.renderToScreen = false;
    },
  };
  const renderer = {
    info: { programs: [{ id: 1 }] }, shadowMap: { autoUpdate: false }, extensions: { has: () => true },
    getRenderTarget: () => currentTarget,
    getActiveCubeFace: () => face, getActiveMipmapLevel: () => mip,
    setRenderTarget: (target: unknown, nextFace = 0, nextMip = 0) => { currentTarget = target; face = nextFace; mip = nextMip; },
    compileAsync() {
      assert.ok(objects.every((o) => o.visible && !o.frustumCulled));
      assert.notEqual(currentTarget, originalTarget);
      assert.equal(light.castShadow, stage.variant !== 'storm');
      compiles.push(stage.variant);
      return new Promise<void>((resolve) => finish.push(resolve));
    },
    render() {
      assert.ok(objects.every((o) => o.visible && !o.frustumCulled));
      assert.equal(this.shadowMap.autoUpdate, true);
      assert.equal(light.castShadow, stage.variant !== 'storm');
      assert.equal(light.shadow.needsUpdate, true);
      draws.push(stage.variant);
    },
  };
  Object.assign(stage, {
    bakeExport: false, warming: false, warmJobs: [], warmPrograms: null, warmVariants: new Set(['storm']), variant: null,
    look: { name: 'original' }, scene: { traverse: (fn: (o: object) => void) => objects.forEach(fn) }, camera: {},
    renderer, post: { composer }, variantFns: [],
    cascades: { lights: [light], invalidate() {}, update() {} },
    setVariant(variant: string | null) { this.variant = variant; this.look = { name: variant }; light.castShadow = variant !== 'storm'; WALK_ENV.dust = 99; },
    applyLook() { light.castShadow = this.variant !== 'storm'; WALK_ENV.dust = 99; },
  });
  const originalLook = stage.look;
  WALK_ENV.dust = 7;
  const job = stage.precompile();
  // Since 249e9ef the warm-up first awaits the jobs a walk asked it to wait for (the hills' file), so the
  // assets reach their end one microtask later rather than inside the call.
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(bar.value, 0.35, 'all asset jobs complete before shaders start');
  assert.deepEqual(compiles, [null]);
  assert.deepEqual(objects, original);
  stage.render(0); // No animation render may overwrite a program while compileAsync is pending.
  finish.shift()!();
  // the warm-up gives the main thread back between pieces (src/walk/yield.ts)
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(compiles, [null, 'storm']);
  assert.deepEqual(objects, original);
  assert.equal(stage.variant, null);
  assert.equal(stage.look, originalLook);
  assert.equal(WALK_ENV.dust, 7);
  finish.shift()!();
  await job;
  assert.deepEqual(draws, [null, 'storm']);
  assert.deepEqual(objects, original);
  assert.equal(postDraws, 1);
  assert.equal(currentTarget, originalTarget);
  assert.equal(face, 2);
  assert.equal(mip, 1);
  assert.equal(renderer.shadowMap.autoUpdate, false);
  assert.equal(composer.renderToScreen, true);
  assert.equal(composer.readBuffer, read);
  assert.equal(composer.writeBuffer, write);
  assert.equal(composer.passes[0]!.renderToScreen, true);
  assert.equal(light.castShadow, true);
  assert.equal(light.shadow.needsUpdate, true);
  assert.equal(stage.warming, false);
  assert.equal(stage.warmPrograms.size, 1);
});

test('moving between lamps keeps the shader light count fixed and turns distant slots off', () => {
  const lights: any[] = [], frames: ((dt: number, t: number) => void)[] = [];
  const cameraPosition = new Vector3();
  const stage = { scene: { add: (light: unknown) => lights.push(light) }, camera: { matrixWorld: cameraPosition },
    onFrame: (fn: (dt: number, t: number) => void) => frames.push(fn), rng: () => () => 0 };
  for (const x of [0, 10, 20]) addLamp(stage, { position: new Vector3(x, 0, 0), intensity: 2, distance: 5, flame: false });
  assert.equal(lights.length, 2);
  frames.forEach((fn) => fn(0, 0));
  assert.deepEqual(lights.map((l) => l.position.x), [0, 10]);
  assert.deepEqual(lights.map((l) => l.intensity), [2, 2]);
  cameraPosition.x = 18;
  frames.forEach((fn) => fn(0, 0));
  assert.deepEqual(lights.map((l) => l.position.x), [20, 10]);
  assert.equal(lights.length, 2);
  cameraPosition.x = 100;
  frames.forEach((fn) => fn(0, 0));
  assert.deepEqual(lights.map((l) => l.intensity), [0, 0]);
  assert.ok(lights.every((l) => l.visible));
});

test('failed compilation and drawing still restore the scene and renderer', async () => {
  const stage = Object.create(Stage.prototype);
  const hidden = { visible: false, frustumCulled: true };
  const light = { castShadow: true, shadow: { needsUpdate: false } };
  const originalTarget = {};
  let currentTarget: unknown = originalTarget, face = 3, mip = 2;
  const renderer = {
    info: { programs: [] }, shadowMap: { autoUpdate: false }, extensions: { has: () => true },
    getRenderTarget: () => currentTarget,
    getActiveCubeFace: () => face, getActiveMipmapLevel: () => mip,
    setRenderTarget: (target: unknown, nextFace = 0, nextMip = 0) => { currentTarget = target; face = nextFace; mip = nextMip; },
    compileAsync() { throw new Error('compile failed'); },
    render() { throw new Error('draw failed'); },
  };
  Object.assign(stage, {
    bakeExport: false, warming: false, warmJobs: [], warmPrograms: null, warmVariants: new Set(), variant: null,
    scene: { traverse: (fn: (o: object) => void) => fn(hidden) }, camera: {}, renderer,
    cascades: { lights: [light], invalidate() {} },
  });
  const warn = console.warn;
  console.warn = () => {};
  try { await stage.precompile(); } finally { console.warn = warn; }
  assert.deepEqual(hidden, { visible: false, frustumCulled: true });
  assert.equal(currentTarget, originalTarget);
  assert.equal(face, 3);
  assert.equal(mip, 2);
  assert.equal(renderer.shadowMap.autoUpdate, false);
  assert.equal(light.shadow.needsUpdate, true);
  assert.equal(stage.warming, false);
  assert.equal(stage.warmPrograms, null);
});


test('gl sampler reporting is opt-in, counts sampler arrays and takes the maximum program rather than the sum', (t) => {
  const saved = { document: globalThis.document, location: globalThis.location };
  t.after(() => Object.assign(globalThis, saved));
  const dataset: Record<string, string> = {};
  globalThis.document = { body: { dataset } } as unknown as Document;
  const gl = {
    SAMPLER_2D: 1, SAMPLER_CUBE: 2, SAMPLER_2D_ARRAY: 3, INT_SAMPLER_2D: 4, UNSIGNED_INT_SAMPLER_2D: 5,
    ACTIVE_UNIFORMS: 6, MAX_TEXTURE_IMAGE_UNITS: 7,
    getProgramParameter: (p: any[], kind: number) => { assert.equal(kind, 6); return p.length; },
    getActiveUniform: (p: any[], i: number) => p[i],
    getParameter: (kind: number) => { assert.equal(kind, 7); return 16; },
  };
  const stage = Object.create(Stage.prototype);
  let contextReads = 0;
  const uniforms = [{ type: 1, size: 3 }, { type: 2, size: 1 }, { type: 3, size: 1 },
    { type: 4, size: 1 }, { type: 5, size: 1 }, { type: 99, size: 64 }, null];
  stage.renderer = { getContext: () => { contextReads++; return gl; }, info: {
    programs: [{ program: uniforms }, { program: [{ type: 1, size: 2 }] }],
  } };
  for (const search of ['', '?gl=0', '?gl=reports']) {
    globalThis.location = { search } as Location;
    stage.reportGlUnits(); assert.equal(dataset.glUnits, undefined);
  }
  assert.equal(contextReads, 0);
  globalThis.location = { search: '?gl=report' } as Location;
  stage.reportGlUnits(); assert.equal(dataset.glUnits, '7/16');
  stage.renderer.info.programs.push({ program: [{ type: 1, size: 9 }] });
  stage.reportGlUnits(); assert.equal(dataset.glUnits, '9/16');
  assert.ok(readFileSync(new URL('../../src/walk/render/stage.ts', import.meta.url), 'utf8')
    .includes("if (ok) walkProgress('shaders', steps, steps);\n      this.reportGlUnits();"),
    'report runs after all warm-up draws, including shadow and post programs');
});

test('without KHR_parallel_shader_compile (WebKit) the warm-up compiles object by object, links each program, and yields', async (t) => {
  const previous = globalThis.document;
  t.after(() => { globalThis.document = previous; });
  globalThis.document = { getElementById: () => null, dispatchEvent: () => true } as unknown as Document;
  const stage = Object.create(Stage.prototype);
  const texture = { isTexture: true };
  const materials = Array.from({ length: 5 }, (_, i) => ({ id: i, map: texture }));
  const meshes = materials.map((material) => ({ visible: true, frustumCulled: true, material, traverse(fn: (o: object) => void) { fn(this); } }));
  const linked: number[] = [], initialised: unknown[] = [], order: string[] = [];
  let slow = true;
  const renderer = {
    info: { programs: [] }, shadowMap: { autoUpdate: false }, extensions: { has: () => false },
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget() {},
    initTexture(t: unknown) { initialised.push(t); },
    compile(object: { material: { id: number } }, _camera: unknown, target: unknown) {
      if (object === stage.scene) { order.push('compile scene'); return new Set(); } // the final catch-all, from the cache
      assert.equal(target, stage.scene, 'lights come from the whole scene');
      order.push(`compile ${object.material.id}`);
      // each compile takes 20 ms here: the 12 ms budget forces a yield after every one
      if (slow) { const end = performance.now() + 20; while (performance.now() < end) { /* busy */ } }
      return new Set([object.material]);
    },
    properties: { get: (m: { id: number }) => ({ currentProgram: { getUniforms: () => { linked.push(m.id); } } }) },
    render() { order.push('draw'); },
  };
  Object.assign(stage, {
    bakeExport: false, warming: false, warmJobs: [], warmPrograms: null, warmVariants: new Set(), variant: null,
    scene: { traverse: (fn: (o: object) => void) => meshes.forEach(fn) }, camera: {}, renderer,
    post: { composer: { passes: [], render() { order.push('post'); } } },
    cascades: { lights: [], invalidate() {}, update() {} },
  });
  let ticks = 0;
  const timer = setInterval(() => { ticks++; order.push('yield'); }, 0);
  try { await stage.precompile(); } finally { clearInterval(timer); slow = false; }
  assert.deepEqual(initialised, [texture], 'each sampled texture uploaded once, before the draws');
  assert.deepEqual(linked.slice(0, 5), [0, 1, 2, 3, 4], 'every program linked during the warm-up, not at the first frame');
  const compiles = order.filter((o) => o.startsWith('compile ')).length;
  assert.ok(compiles >= 5);
  // between two consecutive per-object compiles something else ran: the thread was given back
  const firstFive = order.slice(0, order.indexOf('compile 4') + 1);
  assert.ok(firstFive.filter((o) => o === 'yield').length >= 3, firstFive.join(','));
  assert.ok(ticks > 0);
  assert.equal(stage.warming, false);
  assert.ok(order.includes('compile scene') && order.indexOf('draw') > order.lastIndexOf('compile 4'));
});

test('without KHR_parallel_shader_compile the piecewise draws of another variant leave this variant\'s sky dome drawn', async (t) => {
  const previous = globalThis.document;
  t.after(() => { globalThis.document = previous; });
  globalThis.document = { getElementById: () => null, dispatchEvent: () => true } as unknown as Document;
  const node = (name: string, visible = true) => ({ name, visible, frustumCulled: true, material: { name }, traverse(fn: (o: object) => void) { fn(this); } });
  type Node = ReturnType<typeof node>;
  const day = node('day dome'), storm = node('storm dome'), hull = node('hull'), prop = node('storm prop', false);
  const props = Array.from({ length: 12 }, (_, i) => node(`mesh ${i}`)); // more than the first piece of 8
  const scene = { children: [day, hull, prop, ...props] as Node[], traverse(fn: (o: object) => void) { [...this.children].forEach(fn); } };
  const stage = Object.create(Stage.prototype);
  const drawn = new Map<string | null, Set<string>>([[null, new Set()], ['storm', new Set()]]);
  const renderer = {
    info: { programs: [] }, shadowMap: { autoUpdate: false }, extensions: { has: () => false },
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget() {}, initTexture() {},
    compile: () => new Set(), properties: { get: () => ({}) },
    render() { for (const o of scene.children) if (o.visible) drawn.get(stage.variant)!.add(o.name); },
  };
  Object.assign(stage, {
    bakeExport: false, warming: false, warmJobs: [], warmPrograms: null, warmVariants: new Set(['storm']), variant: null, look: {}, variantFns: [],
    scene, camera: {}, renderer,
    // the real applyLook takes the old dome out of the scene and puts the variant's own in
    applyLook() { scene.children = scene.children.filter((o) => o !== day && o !== storm); scene.children.push(this.variant === 'storm' ? storm : day); },
    setVariant(v: string | null) { this.variant = v; this.applyLook(); },
    post: { composer: { passes: [], render() {} } }, cascades: { lights: [], invalidate() {}, update() {} },
  });
  await stage.precompile();
  assert.equal(stage.variant, null);
  assert.ok(scene.children.includes(day) && !scene.children.includes(storm));
  assert.equal(day.visible, true, 'the opening variant keeps its sky');
  assert.equal(storm.visible, true, 'and the other variant has its own when it is switched to');
  assert.equal(prop.visible, false, 'what was hidden stays hidden');
  assert.ok(props.every((o) => o.visible));
  for (const seen of drawn.values()) assert.ok(props.every((o) => seen.has(o.name)), 'every object is still drawn in both variants');
});
