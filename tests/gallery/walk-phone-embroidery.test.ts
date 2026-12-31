import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const at = (p: string) => new URL(`../../${p}`, import.meta.url);
/** width and height of a lossy webp */
const size = (p: string) => { const b = readFileSync(at(p)), k = b.indexOf('VP8 ') + 14; return [b.readUInt16LE(k) & 0x3fff, b.readUInt16LE(k + 2) & 0x3fff]; };
test('the embroidered screen: a phone takes the picture at half its edge, every other device the whole one', () => {
  assert.deepEqual(size('public/materials/screen-embroidery-v1.webp'), [2048, 2048]); assert.deepEqual(size('public/materials/screen-embroidery-v1-phone.webp'), [1024, 1024]);
  // the module reads the tier once, at load: ask it in a page of each kind
  const ask = (tier: string) => execFileSync(process.execPath, ['--input-type=module', '-e', `
    globalThis.location = { search: '?tier=${tier}' }; const THREE = await import('three'), urls = [];
    THREE.TextureLoader.prototype.loadAsync = async (u) => { urls.push(u); throw Error('only asked'); };
    const { detailedSurface, materialsReady } = await import('${at('src/walk/materials.ts').href}');
    for (const n of ['screen-embroidery', 'veil-embroidery']) detailedSurface(new THREE.MeshStandardMaterial(), n, 1, .003);
    await materialsReady(); console.log(urls.join(' '));`], { encoding: 'utf8', cwd: at('').pathname, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  assert.equal(ask('phone'), '/materials/screen-embroidery-v1-phone.webp /materials/veil-embroidery-v1.webp');
  for (const tier of ['tablet', 'desktop']) assert.equal(ask(tier), '/materials/screen-embroidery-v1.webp /materials/veil-embroidery-v1.webp');
});
