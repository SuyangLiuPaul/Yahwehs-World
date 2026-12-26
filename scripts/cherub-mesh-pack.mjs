// ASSET_TOOLS=/path/to/asset-library/tools node scripts/cherub-mesh-pack.mjs
// Same offline toolchain as ark-animals-pack.mjs. Keep the original exports outside public/.
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';

const req = createRequire(process.env.ASSET_TOOLS ? resolve(process.env.ASSET_TOOLS, 'package.json') : import.meta.url);
const { NodeIO } = req('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTMeshoptCompression } = req('@gltf-transform/extensions');
const { quantize, getBounds } = req('@gltf-transform/functions');
const { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } = req('meshoptimizer');
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

// Count the same head box before and after, in Y-up coordinates. Quantization
// introduces a node scale/translation, so measure the decoded scene after writing.
function headBox(kind, x, y, z) {
  return kind === 'standing' ? Math.abs(x)<.08 && y>.845 : Math.abs(x)<.10 && y>.75 && z>.11;
}

function scan(doc, kind) {
  const node = doc.getRoot().listNodes().find(n => n.getMesh());
  const prim = node.getMesh().listPrimitives()[0], pos = prim.getAttribute('POSITION');
  const m = node.getWorldMatrix(), p = [];
  let head = 0;
  for (let i = 0; i < pos.getCount(); i++) {
    pos.getElement(i, p);
    const [x,y,z] = [0,1,2].map(k => m[k]*p[0]+m[k+4]*p[1]+m[k+8]*p[2]+m[k+12]);
    if (headBox(kind, x, y, z)) head++;
  }
  return { tris: prim.getIndices().getCount()/3, vertices: pos.getCount(), head, bounds: getBounds(node) };
}

const outputs = [];
for (const kind of ['standing','kneeling']) {
  const file = 'cherub-'+kind+'.glb';
  const input = fileURLToPath(new URL('./cherub-mesh-sources/'+file, import.meta.url));
  const output = fileURLToPath(new URL('../public/models/cherubim/'+file, import.meta.url));
  const doc = await io.read(input);
  const node = doc.getRoot().listNodes()[0];
  // Both exports have soles on raw Z=0 and their nose toward -Y.
  // Ship standard glTF coordinates, soles on Y=0 and nose toward +Z.
  node.setRotation([-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  const before = scan(doc, kind);
  // Sources are already simplified to budget by scripts/cherub-mesh-sources/simplify-trellis.py
  // (quadric, fast_simplification, from the raw TRELLIS output). B4a simplified here with
  // simplifySloppy and kept the old normals: in capture the robe read as crumpled foil.
  // So only quantize and compress unless a source arrives over budget.
  const prim = node.getMesh().listPrimitives()[0];
  if (prim.getIndices().getCount()/3 > 60000) throw Error(kind+': source over 60k triangles; re-run simplify-trellis.py');
  if (!prim.getAttribute('NORMAL')) throw Error(kind+': source has no normals');
  await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 10 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const bytes = await io.writeBinary(doc);
  const after = scan(await io.readBinary(bytes), kind);
  console.log(kind, JSON.stringify({ before, after, bytes: [statSync(input).size,bytes.length] }));
  if (after.tris < 40000 || after.tris > 60000 || after.head < before.head*.95)
    throw Error(kind+' exceeded triangle or head-detail budget');
  outputs.push({output, bytes});
}

// A failed geometry check leaves the previous pair in place.
for (const {output, bytes} of outputs) {
  mkdirSync(dirname(output), {recursive: true});
  writeFileSync(output, bytes);
}
