// ASSET_TOOLS=/path/to/asset-library/tools node scripts/cherub-oracle-pack.mjs <cherub-standing-r3-mid.glb>
// The oracle's carved cherub (2026-12-26): units are cubits, Y up, +Z front, head level, wings included (ten cubits high, ten from tip to tip).
// Quantized and meshopt-compressed only. Its baked occlusion (COLOR_0) and feather recess go into one attribute, `_FEATHERRECESS`, which the
// gold's shader already reads as "darken the reflection by .26 x this" (render/chunks.ts): occlusion only ever takes light away.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { statSync, writeFileSync } from 'node:fs';
const req = createRequire(process.env.ASSET_TOOLS ? resolve(process.env.ASSET_TOOLS, 'package.json') : import.meta.url);
const { NodeIO } = req('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTMeshoptCompression } = req('@gltf-transform/extensions');
const { quantize } = req('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder } = req('meshoptimizer');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const input = process.argv[2], output = fileURLToPath(new URL('../public/models/cherubim/cherub-oracle.glb', import.meta.url));
const AO = .85, DARK = .26, MAX = (1 - (1 - AO) * (1 - DARK)) / DARK;   // the largest value the attribute can take
const doc = await io.read(input); let tris = 0;
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  const ao = prim.getAttribute('COLOR_0'), recess = prim.getAttribute('_FEATHERRECESS'), c = [], out = new Uint8Array(ao.getCount());
  for (let i = 0; i < out.length; i++) {
    const kept = (1 - AO * (1 - ao.getElement(i, c)[0])) * (1 - DARK * Math.min(1, recess.getScalar(i)));
    out[i] = Math.max(2, Math.round(255 * ((1 - kept) / DARK) / MAX));   // never 0: every part is held at the wall's own level, none above it
  }
  recess.setArray(out).setNormalized(true);
  const fold = prim.getAttribute('_FOLDVALLEY'), f = new Int8Array(fold.getCount());
  for (let i = 0; i < f.length; i++) f[i] = Math.round(127 * Math.max(-1, Math.min(1, fold.getScalar(i))));
  fold.setArray(f).setNormalized(true);
  prim.setAttribute('COLOR_0', null); ao.dispose(); tris += prim.getIndices().getCount() / 3;
}
doc.getRoot().getAsset().extras = { ...doc.getRoot().getAsset().extras, recessScale: MAX };
await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeGeneric: 16 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const bytes = await io.writeBinary(doc);
writeFileSync(output, bytes);
console.log(JSON.stringify({ tris, MAX, bytes: [statSync(input).size, bytes.length] }));
