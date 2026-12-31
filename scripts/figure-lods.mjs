#!/usr/bin/env node
// Writes public/walks/assets/lods.bin: shorter triangle lists for the figures, beasts, stores and shrubs the phone draws.
//
//   ASSET_TOOLS=/path/to/tools node scripts/figure-lods.mjs        (ASSET_TOOLS: a directory with @gltf-transform/* and meshoptimizer)
//
// A simpler form here is only a list of triangles over the vertices the full model already has (meshoptimizer never moves a vertex), so it
// costs a phone no new vertices, no textures and a few kilobytes, and the full model is still what stands near the eye. Each list says how
// far it strays from the full surface (`error`, as a share of the model's longest side: the lite copies are in other units); render/lod.ts takes the shortest list that strays less than a pixel.
// A list is found again by the model's vertex count, triangle count and a checksum of its triangles (lodKey), so a changed model simply gets none.
//
// File: uint32 length of the JSON head, the head [[key, [[bytes, triangles, error, 1 = for shadows only], …]], …], then the lists, each meshopt index-coded.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { lodKey } from '../src/walk/render/lod-table.ts';
import { packFromGltf, PROP_GEOMETRY } from '../src/walk/ark-animals.ts';
import { faceted, roundFaceted } from '../src/walk/ark-animals-coat.ts';
import * as THREE from 'three';

const tools = process.env.ASSET_TOOLS;
if (!tools) throw new Error('set ASSET_TOOLS to the asset library tools directory');
const req = createRequire(resolve(tools, 'package.json'));
const { NodeIO } = req('@gltf-transform/core'), { ALL_EXTENSIONS } = req('@gltf-transform/extensions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = req('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

/** file → the share of its triangles kept at each step */
const FIGURE = [0.3, 0.1], SHRUB = [0.4, 0.12], PROP = [0.4, 0.14];
const FILES = [...['ox', 'camel', 'dove', 'raven', 'man', 'woman'].map((n) => [`public/models/${n}.glb`, FIGURE]),
  ...['man', 'woman', 'priest'].map((n) => [`public/models/walkers/${n}.glb`, FIGURE]),
  // hard-edged low models already: a list for the shadow maps alone, over vertices joined by place (their normals and colours do not matter there)
  ['public/models/ark-animals.glb', null],
  ...['shrub_03', 'shrub_04', 'tree_stump_01', 'dead_tree_trunk', 'stone_fire_pit'].map((n) => [`public/walks/assets/ph-${n}.glb`, SHRUB])];
/** past this share of the model's size a list is not worth having: it would only ever stand for a speck */
const WORST = 0.06;

const head = [], blobs = [], seen = new Set();
function add(name, index, P, extra, width, weights, shares) {
  const key = lodKey(P.length / 3, index);
  if (seen.has(key)) return;
  seen.add(key);
  const levels = [], shadow = !shares;
  if (shadow) {
    const at = new Map(); index = index.map((v) => { const k = `${P[v * 3]},${P[v * 3 + 1]},${P[v * 3 + 2]}`; if (!at.has(k)) at.set(k, v); return at.get(k); });
    shares = [Math.min(0.5, 260 / (index.length / 3))];
  }
  let last = index.length / 3;
  for (const share of shares) {
    const goal = Math.max(8, Math.round(index.length / 3 * share)) * 3;
    const [list, error] = shadow ? MeshoptSimplifier.simplify(index, P, 3, goal, 0.03, ['Permissive', 'Prune']) : MeshoptSimplifier.simplifyWithAttributes(index, P, 3, extra, width, weights, null, goal, WORST, ['Prune']);
    if (!list.length || list.length / 3 > last * 0.8) continue;
    last = list.length / 3;
    const [remap] = MeshoptEncoder.reorderMesh(new Uint32Array(list), true, false);
    // the encoder wants the cache order, not the renumbering: keep the model's own vertex numbers
    const back = new Uint32Array(P.length / 3).fill(0xffffffff); remap.forEach((to, from) => { if (to !== 0xffffffff) back[to] = from; });
    const cached = new Uint32Array(list); MeshoptEncoder.reorderMesh(cached, true, false);
    const own = cached.map((v) => back[v]), bytes = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(own.buffer), own.length, 4);
    blobs.push(bytes); levels.push([bytes.length, last, +error.toPrecision(3), ...(shadow ? [1] : [])]);
  }
  if (levels.length) head.push([key, levels]);
  console.log(name.padEnd(26), `${index.length / 3} →`, levels.map(([, t, e]) => `${t} (±${(e * 100).toFixed(1)} %)`).join(', ') || 'none');
}
for (const [file, shares] of FILES) for (const mesh of (await io.read(file)).getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  const pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL'), other = prim.getAttribute('TEXCOORD_0') ?? prim.getAttribute('COLOR_0');
  const n = pos.getCount(), w = 3 + (other ? Math.min(3, other.getElementSize()) : 0), P = new Float32Array(n * 3), X = new Float32Array(n * w), e = [];
  for (let i = 0; i < n; i++) { P.set(pos.getElement(i, e).slice(0, 3), i * 3); X.set(nor.getElement(i, e).slice(0, 3), i * w); if (other) X.set(other.getElement(i, e).slice(0, w - 3), i * w + 3); }
  add(mesh.getName() || file, new Uint32Array(prim.getIndices().getArray()), P, X, w, [0.3, 0.3, 0.3, 0.5, 0.5, 0.5].slice(0, w), shares);
}
for (const shape of ['bales', 'sacks', 'jars', 'cage', 'crate']) {
  const g = PROP_GEOMETRY[shape](), n = g.attributes.position.count, X = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { X[i * 6 + j] = g.attributes.normal.getComponent(i, j); X[i * 6 + 3 + j] = g.attributes.color.getComponent(i, j); }
  add(`stores: ${shape}`, new Uint32Array(g.index.array), new Float32Array(g.attributes.position.array), X, 6, [0.3, 0.3, 0.3, 0.5, 0.5, 0.5], PROP);
}
// The beasts built of flat planes are rounded on the phone too (refineCoats) and drawn from fewer triangles than before from some metres off. The lists are taken from the
// coat as it is worn, normals and colours blended over the seams, so an edge may close across a seam; the last list is for the shadows.
{
  const scene = new THREE.Group();
  for (const mesh of (await io.read('public/models/ark-animals.glb')).getRoot().listNodes()) {
    const prim = mesh.getMesh()?.listPrimitives()[0]; if (!prim) continue;
    const g = new THREE.BufferGeometry(), e = [], m = new THREE.Mesh(g); m.name = mesh.getName() || mesh.getMesh().getName();
    for (const [to, from] of [['position', 'POSITION'], ['normal', 'NORMAL'], ['color', 'COLOR_0']]) { const a = prim.getAttribute(from); if (!a) continue; const w = a.getElementSize(), out = new Float32Array(a.getCount() * w); for (let i = 0; i < a.getCount(); i++) out.set(a.getElement(i, e).slice(0, w), i * w); g.setAttribute(to, new THREE.BufferAttribute(out, w)); }
    g.setIndex(Array.from(prim.getIndices().getArray())); m.applyMatrix4(new THREE.Matrix4().fromArray(mesh.getWorldMatrix())); scene.add(m);
  }
  const pack = new Map([...packFromGltf({ scene })].filter(([id]) => faceted.has(id)));
  if (pack.size !== faceted.size) throw new Error(`only ${[...pack.keys()]} of the faceted kinds found`);
  roundFaceted(pack);
  for (const [id, g] of pack) {
    const P = new Float32Array(g.attributes.position.array), n = P.length / 3, X = new Float32Array(n * 6), c = g.attributes.color;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { X[i * 6 + j] = g.attributes.normal.getComponent(i, j); X[i * 6 + 3 + j] = c.getComponent(i, j); }
    const index = new Uint32Array(g.index.array), key = lodKey(n, index), levels = []; let last = index.length / 3; const all = last;
    for (const goal of [900, 400, 250]) {
      const shadow = goal === 250, [list, error] = shadow ? MeshoptSimplifier.simplify(index, P, 3, goal * 3, 0.05, ['Permissive', 'Prune'])
        : MeshoptSimplifier.simplifyWithAttributes(index, P, 3, X, 6, [0.03, 0.03, 0.03, 0.12, 0.12, 0.12], null, goal * 3, WORST, ['Permissive', 'Prune']);
      if (list.length / 3 > last * 0.8) continue;
      last = list.length / 3; const own = new Uint32Array(list), bytes = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(own.buffer), own.length, 4);
      blobs.push(bytes); levels.push([bytes.length, last, goal === 900 ? 0 : +error.toPrecision(3), ...(shadow ? [1] : [])]);   // the first strays by millimetres: it stands for the whole at any distance, so that a herd is two draws at most
      if (goal === 900) console.log(`  ${id}: first list strays ${(error * 100).toFixed(2)} %`);
    }
    head.push([key, levels]); console.log(`rounded ${id}`.padEnd(26), `${all} →`, levels.map(([, t, e]) => `${t} (±${(e * 100).toFixed(1)} %)`).join(', '));
  }
}
const json = Buffer.from(JSON.stringify(head)), out = Buffer.alloc(4 + json.length + blobs.reduce((a, b) => a + b.length, 0));
out.writeUInt32LE(json.length, 0); json.copy(out, 4);
let at = 4 + json.length; for (const b of blobs) { out.set(b, at); at += b.length; }
writeFileSync('public/walks/assets/lods.bin', out);
console.log(`public/walks/assets/lods.bin: ${out.length} bytes, ${head.length} models, ${blobs.length} lists`);
