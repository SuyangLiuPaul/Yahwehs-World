#!/usr/bin/env node
// Packs the ark's animals into ONE glb: public/models/ark-animals.glb.
//
//   ASSET_TOOLS=/Volumes/androidbuild/cl-world-assets/tools \
//     node scripts/ark-animals-pack.mjs scripts/ark-animals-sources.json public/models/ark-animals.glb
//
// ASSET_TOOLS is the asset library's tools directory (it has @gltf-transform/*, meshoptimizer and sharp installed;
// this repo does not carry them). The sources file lists, per kind: the input file, the clip to pose from, a yaw
// that turns the model to face +Z, and a triangle cap.
//
// What it does to each source model (CC0 / CC-BY, see handoff/MANIFEST-assets.md):
//   1. poses it: the first keyframe of its Idle clip is applied to the skeleton and the vertices are skinned once
//      here, so the shipped mesh is static (no bones, no clips). The ark moves it as a whole (breathing, head-bob).
//   2. bakes every material's colour (factor × vertex colour × the palette texel under each vertex's UV) into one
//      COLOR_0 attribute, so ALL kinds share ONE untextured material: a kind is one draw (one InstancedMesh) and the
//      whole pack has no texture at all.
//   3. simplifies to the cap, stands the model on y = 0 centred on x/z, quantizes and meshopt-compresses.
// The geometry is otherwise unchanged; changes of this kind are permitted by CC0 and CC-BY (the credit stays).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const tools = process.env.ASSET_TOOLS;
if (!tools) throw new Error('set ASSET_TOOLS to the asset library tools directory');
const req = createRequire(resolve(tools, 'package.json'));
const core = req('@gltf-transform/core');
const ext = req('@gltf-transform/extensions');
const fns = req('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = req('meshoptimizer');
const sharp = req('sharp');

const [, , srcPath, outPath] = process.argv;
const sources = JSON.parse(readFileSync(srcPath, 'utf8'));
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new core.NodeIO().registerExtensions(ext.ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

// ── small matrix helpers (column-major 4×4, as glTF) ─────────────────────
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const xf = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const xfn = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

async function loadTexture(tex) {
  if (!tex) return null;
  const { data, info } = await sharp(Buffer.from(tex.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const sample = (t, u, v) => {
  const x = Math.min(t.w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * t.w)));
  const y = Math.min(t.h - 1, Math.max(0, Math.floor((v - Math.floor(v)) * t.h)));
  const i = (y * t.w + x) * 4;
  return [s2l(t.data[i] / 255), s2l(t.data[i + 1] / 255), s2l(t.data[i + 2] / 255)];
};

/** Reads one source model into a flat, posed, coloured triangle soup: {pos, nor, col, idx}. */
async function bake(entry) {
  const doc = await io.read(entry.file);
  const root = doc.getRoot();
  // pose: first keyframe of the named clip
  const clip = root.listAnimations().find((a) => new RegExp(entry.clip ?? 'idle', 'i').test(a.getName()));
  if (clip) {
    for (const ch of clip.listChannels()) {
      const node = ch.getTargetNode(); const path = ch.getTargetPath(); const s = ch.getSampler();
      if (!node) continue;
      const n = { translation: 3, rotation: 4, scale: 3 }[path];
      if (!n) continue;
      const off = s.getInterpolation() === 'CUBICSPLINE' ? n : 0;
      const stride = s.getInterpolation() === 'CUBICSPLINE' ? n * 3 : n;
      const kf = Math.min(s.getInput().getCount() - 1, Math.round((entry.frame ?? 0) * (s.getInput().getCount() - 1)));   // `frame`: 0..1 along the clip (a grazing pose, not just the first key)
      const v = Array.from(s.getOutput().getArray().slice(kf * stride + off, kf * stride + off + n));
      if (path === 'translation') node.setTranslation(v); else if (path === 'rotation') node.setRotation(v); else node.setScale(v);
    }
  }
  const pos = [], nor = [], col = [], idx = [];
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const skin = node.getSkin();
    const nodeM = node.getWorldMatrix();
    let boneM = null;
    if (skin) {
      const joints = skin.listJoints(); const ibm = skin.getInverseBindMatrices()?.getArray();
      boneM = joints.map((j, k) => mul(j.getWorldMatrix(), ibm ? Array.from(ibm.slice(k * 16, k * 16 + 16)) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
    }
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue;
      const P = prim.getAttribute('POSITION'); const N = prim.getAttribute('NORMAL');
      const C = prim.getAttribute('COLOR_0'); const J = prim.getAttribute('JOINTS_0'); const W = prim.getAttribute('WEIGHTS_0');
      const mat = prim.getMaterial();
      let base = mat ? mat.getBaseColorFactor() : [0.8, 0.8, 0.8, 1];
      // `colors`: a model whose palette did not survive its conversion (Quaternius FBX → glb lost the material colours)
      const hex = entry.colors?.[mat?.getName()];
      const override = hex ? [1, 3, 5].map((i) => s2l(parseInt(hex.slice(i, i + 2), 16) / 255)) : null;
      if (override) base = [...override, 1];
      const tex = await loadTexture(mat?.getBaseColorTexture());
      const uvSet = mat?.getBaseColorTextureInfo()?.getTexCoord() ?? 0;
      const UV = prim.getAttribute('TEXCOORD_' + uvSet);
      const first = pos.length / 3; const count = P.getCount();
      const p = [0, 0, 0], q = [0, 0, 0], c4 = [1, 1, 1, 1], j4 = [0, 0, 0, 0], w4 = [0, 0, 0, 0], uv = [0, 0];
      for (let i = 0; i < count; i++) {
        P.getElement(i, p); if (N) N.getElement(i, q); else { q[0] = 0; q[1] = 1; q[2] = 0; }
        let a, b;
        if (boneM && J && W) {
          J.getElement(i, j4); W.getElement(i, w4);
          a = [0, 0, 0]; b = [0, 0, 0];
          for (let k = 0; k < 4; k++) {
            if (!w4[k]) continue;
            const m = boneM[j4[k]]; const pa = xf(m, p[0], p[1], p[2]); const pb = xfn(m, q[0], q[1], q[2]);
            for (let d = 0; d < 3; d++) { a[d] += pa[d] * w4[k]; b[d] += pb[d] * w4[k]; }
          }
        } else { a = xf(nodeM, p[0], p[1], p[2]); b = xfn(nodeM, q[0], q[1], q[2]); }
        const l = Math.hypot(b[0], b[1], b[2]) || 1;
        pos.push(a[0], a[1], a[2]); nor.push(b[0] / l, b[1] / l, b[2] / l);
        let r = base[0], g = base[1], bl = base[2];
        if (C && !override) { C.getElement(i, c4); r *= c4[0]; g *= c4[1]; bl *= c4[2]; }
        if (tex && UV && !override) { UV.getElement(i, uv); const s = sample(tex, uv[0], uv[1]); r *= s[0]; g *= s[1]; bl *= s[2]; }
        col.push(r, g, bl);
      }
      const I = prim.getIndices();
      const n = I ? I.getCount() : count;
      for (let i = 0; i < n; i++) idx.push(first + (I ? I.getScalar(i) : i));
      if (!N) {
        // a model with no normals (some Poly Pizza exports): smooth normals from the posed faces, so it is lit and not flat
        for (let i = first * 3; i < pos.length; i++) nor[i] = 0;
        for (let t = idx.length - n; t < idx.length; t += 3) {
          const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
          const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
          const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
          const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
          for (const o of [a, b, c]) { nor[o] += fx; nor[o + 1] += fy; nor[o + 2] += fz; }
        }
        for (let i = first * 3; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
      }
    }
  }
  return { pos, nor, col, idx };
}

// ── assemble ─────────────────────────────────────────────────────────────
const out = new core.Document();
const buffer = out.createBuffer();
const mat = out.createMaterial('animal').setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.92).setMetallicFactor(0);
const scene = out.createScene('ark-animals');
const report = [];
for (const entry of sources) {
  const s = await bake(entry);
  const yaw = ((entry.yaw ?? 0) * Math.PI) / 180; const cy = Math.cos(yaw), sy = Math.sin(yaw);
  let minY = Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < s.pos.length; i += 3) {
    for (const arr of [s.pos, s.nor]) { const x = arr[i], z = arr[i + 2]; arr[i] = x * cy + z * sy; arr[i + 2] = -x * sy + z * cy; }
    minY = Math.min(minY, s.pos[i + 1]); minX = Math.min(minX, s.pos[i]); maxX = Math.max(maxX, s.pos[i]); minZ = Math.min(minZ, s.pos[i + 2]); maxZ = Math.max(maxZ, s.pos[i + 2]);
  }
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  for (let i = 0; i < s.pos.length; i += 3) { s.pos[i] -= cx; s.pos[i + 1] -= minY; s.pos[i + 2] -= cz; }
  const mk = (type, arr) => out.createAccessor().setType(type).setArray(arr).setBuffer(buffer);
  const prim = out.createPrimitive()
    .setAttribute('POSITION', mk('VEC3', new Float32Array(s.pos)))
    .setAttribute('NORMAL', mk('VEC3', new Float32Array(s.nor)))
    .setAttribute('COLOR_0', mk('VEC3', new Float32Array(s.col)))
    .setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(s.idx)).setBuffer(buffer))
    .setMaterial(mat);
  const mesh = out.createMesh(entry.id).addPrimitive(prim);
  const node = out.createNode(entry.id).setMesh(mesh).setExtras({ tris: s.idx.length / 3, source: entry.file.split('/').slice(-2).join('/') });
  scene.addChild(node);
  report.push({ id: entry.id, trisIn: s.idx.length / 3, cap: entry.maxTris ?? 2500 });
}
await out.transform(fns.weld({ tolerance: 0.0001 }), fns.dedup());
// simplify each kind to its cap (a static mesh now, so the simplifier is free to collapse), then drop the vertices it freed
for (const mesh of out.getRoot().listMeshes()) {
  const r = report.find((x) => x.id === mesh.getName());
  const p = mesh.listPrimitives()[0];
  const I = p.getIndices(); const P = p.getAttribute('POSITION');
  r.trisWelded = I.getCount() / 3;
  if (r.trisWelded <= r.cap) continue;
  const idxIn = new Uint32Array(I.getArray()); const posIn = new Float32Array(P.getArray()); const target = Math.floor(r.cap) * 3;
  let [ni] = MeshoptSimplifier.simplify(idxIn, posIn, 3, target, 0.03);
  if (ni.length > target * 1.15) [ni] = MeshoptSimplifier.simplifySloppy(idxIn, posIn, 3, null, target, 0.1); // feathers, fur cards: topology will not collapse politely
  const remap = new Map(); const order = [];
  for (const v of ni) if (!remap.has(v)) { remap.set(v, order.length); order.push(v); }
  for (const name of ['POSITION', 'NORMAL', 'COLOR_0']) {
    const acc = p.getAttribute(name); const n = acc.getElementSize(); const src = acc.getArray(); const dst = new Float32Array(order.length * n);
    order.forEach((v, k) => { for (let d = 0; d < n; d++) dst[k * n + d] = src[v * n + d]; });
    acc.setArray(dst);
  }
  I.setArray(Uint32Array.from(ni, (v) => remap.get(v)));
}
await out.transform(fns.prune(), fns.quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8 }));
out.createExtension(ext.EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: ext.EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(outPath, out);
const check = await io.read(outPath);
for (const m of check.getRoot().listMeshes()) {
  const r = report.find((x) => x.id === m.getName());
  r.tris = m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
}
console.log(JSON.stringify({ out: outPath, bytes: statSync(outPath).size, kinds: report }, null, 1));
