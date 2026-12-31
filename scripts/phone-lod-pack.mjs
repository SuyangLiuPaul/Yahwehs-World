#!/usr/bin/env node
// Packs the lighter triangle lists the phone tier draws for far figures and in shadow maps (src/walk/phone-lod.ts):
//
//   ASSET_TOOLS=/path/to/tools node scripts/phone-lod-pack.mjs public/walks/assets/phone-lod.bin
//
// ASSET_TOOLS holds @gltf-transform/*, meshoptimizer (this repo does not carry them; as scripts/ark-animals-pack.mjs).
// Only INDICES are written: each level picks from the model's own vertices, so a level costs no vertex memory, keeps the
// model's UVs, skin weights and shading, and fits every pose of it. File: u32 length of a JSON head, the head, then each
// level as [indices, vertices, offset, bytes, bytes, metres], meshopt-coded. A model is known at run time by its vertex count and the hash of its triangle list.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const req = createRequire(resolve(process.env.ASSET_TOOLS ?? '', 'package.json'));
const { NodeIO } = req('@gltf-transform/core'), { ALL_EXTENSIONS } = req('@gltf-transform/extensions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = req('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
// triangles of each level, and from how many metres it serves: its worst error is then about a pixel on a phone
const figure = [[5000, 5], [2500, 12], [1200, 25], [450, 50]];
const MODELS = [
  ...['man', 'woman', 'priest'].flatMap((k) => [[`models/walkers/${k}`, figure], [`lite/models/${k}`, figure]]),
  ['lite/models/ox', [[5000, 5], [1500, 20]]], ['lite/models/lamb', [[4000, 6], [1200, 20]]], ['lite/models/goat', [[6000, 6], [1500, 22]]], ['models/walks-b/lion', [[4000, 6], [1200, 20]]], ['models/walks-b/ox', [[1500, 8]]],
  ['walks/assets/ph-shrub_04', [[900, 15], [300, 50]]],
];
export function indexHash(a) { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619); return h >>> 0; }
const head = [], parts = []; let at = 0;
for (const [id, targets] of MODELS) {
  const prim = (await io.read(`public/${id}.glb`)).getRoot().listMeshes()[0].listPrimitives()[0];
  const P = prim.getAttribute('POSITION'), n = P.getCount(), pos = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) pos.set(P.getElement(i, v), i * 3);
  const full = new Uint32Array(prim.getIndices().getArray()), levels = [];
  for (const [t, from] of targets) {
    let [ix] = MeshoptSimplifier.simplify(full, pos, 3, t * 3, 0.12, []);
    if (ix.length > t * 3 * 1.1) [ix] = MeshoptSimplifier.simplify(full, pos, 3, t * 3, 0.12, ['Prune']);   // hems and hair of many small shells
    if (ix.length > t * 3 * 1.1) [ix] = MeshoptSimplifier.simplifySloppy(full, pos, 3, null, t * 3, 0.2);
    // a level is its own small vertex list (which of the model's vertices it uses, in cache order) and triangles over that list
    const local = new Uint32Array(ix), [remap, count] = MeshoptEncoder.reorderMesh(local, true, true), pick = new Uint32Array(count);
    remap.forEach((to, from) => { if (to !== 0xffffffff) pick[to] = from; });
    const a = MeshoptEncoder.encodeIndexSequence(new Uint8Array(pick.buffer), count, 4), b = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(local.buffer), local.length, 4);
    levels.push([local.length, count, at, a.length, b.length, from]); parts.push(a, b); at += a.length + b.length;
  }
  head.push({ id, vertices: n, full: full.length, hash: indexHash(full), levels });
  console.log(id, full.length / 3, levels.map((l) => `${l[0] / 3} (${l[3] + l[4]} bytes)`).join(' '));
}
const json = Buffer.from(JSON.stringify(head).padEnd(Math.ceil(JSON.stringify(head).length / 4) * 4)), len = Buffer.alloc(4); len.writeUInt32LE(json.length);
writeFileSync(process.argv[2], Buffer.concat([len, json, ...parts]));
