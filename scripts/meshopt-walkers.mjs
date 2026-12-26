// After scripts/pack-walkers.py: EXT_meshopt_compression on the vertex and index views of
// public/models/walkers/*.glb (the walks' loader already installs MeshoptDecoder, render/life.ts).
// Lossless: it only entropy-codes the already-quantized bytes. Idempotent (skips compressed files).
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';
await MeshoptEncoder.ready;
for (const name of ['man', 'priest', 'woman']) {
  const path = new URL(`../public/models/walkers/${name}.glb`, import.meta.url);
  const b = readFileSync(path);
  const jl = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jl).toString());
  if (j.extensionsUsed?.includes('EXT_meshopt_compression')) { console.log(name, 'already compressed'); continue; }
  const bin = b.subarray(28 + jl, 28 + jl + b.readUInt32LE(20 + jl));
  const attr = new Set(), idx = new Set();
  for (const m of j.meshes) for (const p of m.primitives) {
    for (const a of Object.values(p.attributes)) attr.add(j.accessors[a].bufferView);
    idx.add(j.accessors[p.indices].bufferView);
  }
  const out = []; let len = 0;
  const push = (buf) => { const p = (4 - len % 4) % 4; out.push(Buffer.alloc(p)); len += p; out.push(buf); len += buf.length; return len - buf.length; };
  j.bufferViews.forEach((v, i) => {
    const raw = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
    const fallbackOffset = v.byteOffset ?? 0;
    if (attr.has(i) || idx.has(i)) {
      const isIdx = idx.has(i);
      const acc = j.accessors.find((a) => a.bufferView === i);
      const size = isIdx ? (acc.componentType === 5125 ? 4 : 2) : v.byteStride ?? ({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[acc.type] * ({5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[acc.componentType]));
      const count = isIdx ? acc.count : v.byteLength / size;
      const enc = Buffer.from(isIdx ? MeshoptEncoder.encodeIndexBuffer(new Uint8Array(raw), count, size) : MeshoptEncoder.encodeVertexBuffer(new Uint8Array(raw), count, size));
      const off = push(enc);
      v.extensions = { EXT_meshopt_compression: { buffer: 0, byteOffset: off, byteLength: enc.length, byteStride: size, count, mode: isIdx ? 'TRIANGLES' : 'ATTRIBUTES' } };
      v.buffer = 1; v.byteOffset = fallbackOffset;
    } else {
      const off = push(Buffer.from(raw));
      v.buffer = 0; v.byteOffset = off;
    }
  });
  const fallbackLen = bin.length;
  j.buffers = [{ byteLength: len }, { byteLength: fallbackLen, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = [...new Set([...(j[k] ?? []), 'EXT_meshopt_compression'])].sort();
  const jb = Buffer.from(JSON.stringify(j)); const jpad = Buffer.alloc((4 - jb.length % 4) % 4, 0x20);
  const bpad = Buffer.alloc((4 - len % 4) % 4);
  const body = Buffer.concat(out);
  const total = 12 + 8 + jb.length + jpad.length + 8 + body.length + bpad.length;
  const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8);
  head.writeUInt32LE(jb.length + jpad.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(body.length + bpad.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  writeFileSync(path, Buffer.concat([head, jb, jpad, bh, body, bpad]));
  console.log(name, b.length, '->', total);
}
