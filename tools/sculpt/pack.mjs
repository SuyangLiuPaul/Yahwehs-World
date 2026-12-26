// node tools/sculpt/pack.mjs <mesh.json> <out.glb> [triangles]  - simplifies a sculpt (tools/sculpt/lion.py) and writes a plain .glb: positions, normals, 16-bit indices, no texture
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
const [src, out, want = '14000'] = process.argv.slice(2), m = JSON.parse(readFileSync(src, 'utf8'));
const P = new Float32Array(m.position), N = new Float32Array(m.normal), I = new Uint32Array(m.index);
await MeshoptSimplifier.ready;
const [idx, err] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, N, 3, [.35, .35, .35], null, want * 3, .02);
const map = new Map(), pos = [], nrm = [], ix = new Uint16Array(idx.length);
idx.forEach((v, i) => { if (!map.has(v)) { map.set(v, map.size); pos.push(...P.subarray(v * 3, v * 3 + 3)); nrm.push(...N.subarray(v * 3, v * 3 + 3)); } ix[i] = map.get(v); });
if (map.size > 65535) throw Error('too many vertices for 16-bit indices');
const buf = [new Float32Array(pos), new Float32Array(nrm), ix].map((a) => Buffer.from(a.buffer)), min = [9, 9, 9], max = [-9, -9, -9];
pos.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], Math.fround(v)); max[i % 3] = Math.max(max[i % 3], Math.fround(v)); });
const pad = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]), bin = pad(Buffer.concat(buf), 0); let at = 0;
const j = { asset: { version: '2.0', generator: 'tools/sculpt' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'lion', mesh: 0 }], meshes: [{ name: 'lion', primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2 }] }],
  accessors: [{ bufferView: 0, componentType: 5126, count: map.size, type: 'VEC3', min, max }, { bufferView: 1, componentType: 5126, count: map.size, type: 'VEC3' }, { bufferView: 2, componentType: 5123, count: ix.length, type: 'SCALAR' }],
  bufferViews: buf.map((b, i) => { const v = { buffer: 0, byteOffset: at, byteLength: b.length, target: i < 2 ? 34962 : 34963 }; at += b.length; return v; }), buffers: [{ byteLength: bin.length }] };
const js = pad(Buffer.from(JSON.stringify(j)), 32), u = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; };
writeFileSync(out, Buffer.concat([u(0x46546c67, 2, 28 + js.length + bin.length, js.length, 0x4e4f534a), js, u(bin.length, 0x004e4942), bin]));
console.log(ix.length / 3, 'triangles', map.size, 'vertices, error', err.toFixed(4));
