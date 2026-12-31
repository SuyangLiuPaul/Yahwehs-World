// The eyes drawn on the ark's animals (src/walk/ark-animals-coat.ts) are placed by position, so the positions must be the ones they expect.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packFromGltf } from '../../src/walk/ark-animals.ts';
import { eyeOf, refineCoats } from '../../src/walk/ark-animals-coat.ts';
await MeshoptDecoder.ready;

test('every eye given to an animal sits on its hide, in front, and rounding the coat neither tears it nor moves it', async () => {
  const b = readFileSync(new URL('../../public/models/ark-animals.glb', import.meta.url));
  const load = async () => packFromGltf(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, ''));
  const pack = await load(), fine = await load(); refineCoats(fine, new Set());
  let eyed = 0;
  for (const [id, g] of pack) {
    const e = eyeOf(g, id), size = g.boundingBox!.getSize(new THREE.Vector3()), long = Math.max(size.x, size.z);
    if (e[3]) {
      eyed++;
      const r = Math.abs(e[3]) % 1000, across = e[3] < 0, p = g.getAttribute('position'), ix = g.index!.array, t = new THREE.Triangle(), at = new THREE.Vector3(), eye = new THREE.Vector3(...e.slice(0, 3)); let near = Infinity;
      for (let i = 0; i < ix.length; i += 3) {
        [t.a, t.b, t.c].forEach((q, k) => { q.fromBufferAttribute(p, ix[i + k]!); if (across) q.set(q.z, q.y, q.x); if (q.x < 0) q.x = -q.x; });
        const d = t.closestPointToPoint(eye, at).distanceTo(eye); if (d < near) near = d;   // a flat sliver gives no number
      }
      assert.ok(near < r * 1.2 + long * 0.004, `${id}: the eye hangs ${(near / long).toFixed(4)} of the length off the hide`);
      assert.ok(Math.abs(e[2]) > long * 0.2, `${id}: the eye is on the head`);
    }
    const f = fine.get(id)!, now = f.boundingBox!.getSize(new THREE.Vector3());
    for (const k of ['x', 'y', 'z'] as const) assert.ok(Math.abs(now[k] - size[k]) < long * 0.03, `${id}: rounded, ${k} went from ${size[k]} to ${now[k]}`);
    assert.ok(f.boundingBox!.min.y > -1e-6, `${id}: feet not through the floor`);
    for (const name of ['position', 'normal', 'color', 'habit']) assert.ok(f.getAttribute(name).count === f.getAttribute('position').count && Array.from(f.getAttribute(name).array).every(Number.isFinite), `${id}: ${name}`);
  }
  assert.equal(eyed, 55);
});
