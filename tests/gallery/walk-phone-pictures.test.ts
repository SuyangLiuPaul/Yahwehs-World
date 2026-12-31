// A phone's textures: smaller relief where asked, and decoded model pictures let go once they are on the card (render/pictures.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { releasePictures, shrinkRelief } from '../../src/walk/render/pictures.ts';

class Bitmap { closed = false; width: number; height: number; constructor(w: number, h = w) { this.width = w; this.height = h; } close() { this.closed = true; } }
const G = globalThis as Record<string, unknown>;
function scene(name: string, size: number) {
  const pics = ['map', 'normalMap', 'roughnessMap'].map(() => new Bitmap(size)), [map, normalMap, rough] = pics.map((p) => { const t = new THREE.Texture(p as never); t.needsUpdate = true; return t; });
  const m = new THREE.MeshStandardMaterial({ name, map, normalMap, roughnessMap: rough, metalnessMap: rough }), root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.BufferGeometry(), m), new THREE.Mesh(new THREE.BufferGeometry(), m.clone()));
  return { root, m, pics };
}
test('relief and roughness shrink to the size asked, colour never, and only where asked', (t) => {
  const saved = G.document; t.after(() => { G.document = saved; });
  G.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }) }) };
  const a = scene('shrub_03', 512), b = scene('hide', 512);
  shrinkRelief(a.root, /shrub/, 256); shrinkRelief(b.root, /shrub/, 256);
  for (const mesh of a.root.children as THREE.Mesh[]) { const m = mesh.material as THREE.MeshStandardMaterial; assert.deepEqual([m.map, m.normalMap, m.roughnessMap, m.metalnessMap].map((x) => (x!.image as Bitmap).width), [512, 256, 256, 256]); }
  assert.deepEqual(a.pics.map((p) => p.closed), [false, true, true]);
  assert.ok(b.pics.every((p) => !p.closed) && (b.m.normalMap!.image as Bitmap).width === 512);
});
test('a picture is let go only when every texture on it has been uploaded, and keeps its size', (t) => {
  const saved = G.ImageBitmap; t.after(() => { G.ImageBitmap = saved; }); G.ImageBitmap = Bitmap;
  const { root, m, pics } = scene('hide', 1024), sent = new Set<unknown>([m.map, m.roughnessMap]);
  const renderer = { properties: { get: (x: THREE.Texture) => (sent.has(x) ? { __version: x.version } : {}) } } as unknown as THREE.WebGLRenderer;
  assert.equal(releasePictures(renderer, root), 2 * 1024 * 1024 * 4);
  assert.deepEqual(pics.map((p) => p.closed), [true, false, true]);
  assert.equal((m.map!.image as Bitmap).width, 1024);
  assert.equal(releasePictures(renderer, root), 0);
});
