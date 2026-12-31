// On a phone the bake's grey atlases take one byte a texel, and the decoded pictures are let go once uploaded (render/lightmap.ts loadAtlas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import * as THREE from 'three';

const lightmapUrl = new URL('../../src/walk/render/lightmap.ts', import.meta.url).href;
const moduleUrl = (source: string) => `data:text/javascript,${encodeURIComponent(source)}`;
const stubs: Record<string, string> = { '../quality.ts': moduleUrl('export const QUALITY = { get tier() { return globalThis.testTier; } };'), './chunks.ts': moduleUrl('export const WALK_ENV = {};') };
registerHooks({
  resolve: (specifier, context, next) => (context.parentURL?.startsWith(lightmapUrl) && stubs[specifier] ? { url: stubs[specifier]!, shortCircuit: true } : next(specifier, context)),
  load: (url, context, next) => (url.startsWith(lightmapUrl)
    ? { format: 'module', source: `${stripTypeScriptTypes(readFileSync(new URL(lightmapUrl), 'utf8')).replaceAll('import.meta.env.DEV', 'false')}\nexport { loadAtlas };`, shortCircuit: true } : next(url, context)),
});

for (const tier of ['phone', 'desktop']) test(`atlases on a ${tier}`, async (t) => {
  (globalThis as Record<string, unknown>).testTier = tier;
  const saved = { fetch: globalThis.fetch, createImageBitmap: globalThis.createImageBitmap }; t.after(() => Object.assign(globalThis, saved));
  const closed: string[] = [], sent: THREE.Texture[] = [];
  globalThis.fetch = (async (url: string) => ({ ok: true, blob: async () => ({ url }) })) as unknown as typeof fetch;
  globalThis.createImageBitmap = (async (b: { url: string }, o: ImageBitmapOptions) => { void [o.imageOrientation, o.premultiplyAlpha, o.colorSpaceConversion]; return { width: 1024, height: 1024, close() { closed.push(b.url); } }; }) as unknown as typeof createImageBitmap;
  const { loadAtlas, setLightmapRenderer } = await import(`${lightmapUrl}?${tier}`);
  setLightmapRenderer({ initTexture(tex: THREE.Texture) { assert.equal(closed.length, tier === 'phone' ? sent.length : 0, 'nothing is let go before its upload'); sent.push(tex); }, getContext: () => ({ flush() {} }) });
  const grey = ['ao-half', 'ao-int-half', 'vis-half', 'vis-int-half', 'ground-ao-half', 'ground-vis-half', 'ao', 'vis-int'], colour = ['light-half', 'light-int-half', 'ground-half'];
  for (const name of [...grey, ...colour]) {
    const tex = await loadAtlas(`/walks/bake/ark/${name}.webp`) as THREE.Texture;
    assert.equal(tex.format, tier === 'phone' && grey.includes(name) ? THREE.RedFormat : THREE.RGBAFormat, name);
    assert.equal(tex.image.width, 1024);
  }
  assert.equal(closed.length, tier === 'phone' ? sent.length : 0);
});
