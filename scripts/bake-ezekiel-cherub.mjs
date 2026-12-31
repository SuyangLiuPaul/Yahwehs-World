// The cherub of Ezekiel 41:18-20, carved in wood: a man's face toward the palm tree on one side, a young lion's toward the palm tree on the other.
//   node scripts/bake-ezekiel-cherub.mjs [preview.pgm]   -> public/models/cherubim/relief-two-faces{,-s}.glb
// Drawn as one field of heights, as a carver works a panel: the two heads are the depth of our own meshes seen from the side (the head of cast-elder.glb and
// the head of walks-b/lion.glb), the robe and the feathers are code. The field is then made a mesh and thinned. The text gives the two faces and the palm
// trees; the robe and wings are likely (Ezekiel 1:6-11; 10:21 give cherubim wings), not stated in chapter 41.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const ARR = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

/** Every mesh of a packed file: its name, positions (three floats) and triangles. */
function meshes(path) {
  const b = readFileSync(path), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), views = new Map();
  const view = (i) => { if (!views.has(i)) { const v = j.bufferViews[i], x = v.extensions?.EXT_meshopt_compression; if (!x) views.set(i, bin.slice(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)); else { const out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter ?? 'NONE'); views.set(i, out); } } return views.get(i); };
  const acc = (i) => { const a = j.accessors[i], v = view(a.bufferView), T = ARR[a.componentType], n = N[a.type], stride = j.bufferViews[a.bufferView].byteStride ?? j.bufferViews[a.bufferView].extensions?.EXT_meshopt_compression?.byteStride ?? n * T.BYTES_PER_ELEMENT, out = new Float64Array(a.count * n), d = new DataView(v.buffer, v.byteOffset, v.byteLength), size = T.BYTES_PER_ELEMENT;
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const q = d[get]((a.byteOffset ?? 0) + k * stride + c * size, true); out[k * n + c] = a.normalized ? q / NORM[a.componentType] : q; } return out; };
  const out = [];
  for (const node of j.nodes) { if (node.mesh === undefined) continue; const s = node.scale ?? [1, 1, 1], t = node.translation ?? [0, 0, 0], q = node.rotation; if (q && Math.abs(q[3]) < 0.9999) throw Error('turned node'); for (const p of j.meshes[node.mesh].primitives) { const P = acc(p.attributes.POSITION), skinned = node.skin !== undefined; if (!skinned) for (let i = 0; i < P.length; i++) P[i] = P[i] * s[i % 3] + t[i % 3]; out.push({ name: node.name ?? '', P, I: acc(p.indices) }); } }
  return out;
}

// ── the field ──
const R = 720, W = Math.round(0.9 * R), T = R + 8, H = new Float32Array(W * T), X = (i) => i / R - 0.45, Y = (j) => j / R;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const each = (x0, y0, x1, y1, f) => { for (let j = Math.max(0, Math.floor(y0 * R)); j <= Math.min(T - 1, Math.ceil(y1 * R)); j++) for (let i = Math.max(0, Math.floor((x0 + 0.45) * R)); i <= Math.min(W - 1, Math.ceil((x1 + 0.45) * R)); i++) f(j * W + i, X(i), Y(j)); };
/** a mesh seen from the front, its nearest point kept: `at` turns a vertex into [x, y, z] of the panel */
function depth(list, at, keep) {
  const D = new Float32Array(W * T).fill(-9);
  for (const m of list) { const n = m.P.length / 3, V = new Float64Array(n * 3), ok = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]]; ok[i] = keep(p) ? 1 : 0; const q = at(p); V[i * 3] = q[0]; V[i * 3 + 1] = q[1]; V[i * 3 + 2] = q[2]; }
    for (let t = 0; t < m.I.length; t += 3) { const [a, b, c] = [m.I[t], m.I[t + 1], m.I[t + 2]]; if (!ok[a] || !ok[b] || !ok[c]) continue;
      const ax = V[a * 3], ay = V[a * 3 + 1], bx = V[b * 3], by = V[b * 3 + 1], cx = V[c * 3], cy = V[c * 3 + 1], den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-12) continue;
      each(Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.max(ax, bx, cx), Math.max(ay, by, cy), (k, x, y) => { const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den, w = 1 - u - v; if (u < -0.02 || v < -0.02 || w < -0.02) return; const z = u * V[a * 3 + 2] + v * V[b * 3 + 2] + w * V[c * 3 + 2]; if (z > D[k]) D[k] = z; }); } }
  return D;
}
const blur = (F, r) => { const pass = (src, w, h, sx, sy) => { const out = new Float32Array(src.length); for (let a = 0; a < h; a++) { let sum = 0; const at = (b) => src[a * sy + Math.min(w - 1, Math.max(0, b)) * sx]; for (let b = -r; b <= r; b++) sum += at(b); for (let b = 0; b < w; b++) { out[a * sy + b * sx] = sum / (2 * r + 1); sum += at(b + r + 1) - at(b - r); } } return out; }; let f = F; for (let n = 0; n < 2; n++) f = pass(pass(f, W, T, 1, W), T, W, W, 1); return f; };
/** locks and beards are loose cards in the mesh: their edge is drawn soft, their face one mass with strands cut in it */
const mass = (D, r) => { const m = Float32Array.from(D, (v) => (v > -8 ? 1 : 0)), h = Float32Array.from(D, (v) => (v > -8 ? v : 0)), bm = blur(m, r), bh = blur(h, r); return D.map((v, k) => (bm[k] > 0.42 ? bh[k] / bm[k] - 0.03 * (1 - Math.min(1, (bm[k] - 0.42) / 0.5)) ** 2 : -9)); };
const lay = (D, over = 0) => { for (let k = 0; k < H.length; k++) if (D[k] > -8 && D[k] === D[k]) H[k] = Math.max(H[k], D[k] + over); };
/** one feather over whatever is there: from (x, y) at an angle, `bend` radians round by its tip, with a quill and barbs */
function feather(x, y, angle, long, wide, bend, base, thick) {
  const n = 40, mid = []; let a = angle, px = x, py = y; for (let i = 0; i <= n; i++) { mid.push([px, py, a]); px += Math.cos(a) * long / n; py += Math.sin(a) * long / n; a += bend / n; }
  const xs = mid.map((m) => m[0]), ys = mid.map((m) => m[1]);
  each(Math.min(...xs) - wide, Math.min(...ys) - wide, Math.max(...xs) + wide, Math.max(...ys) + wide, (k, qx, qy) => {
    let best = 9, bi = 0; for (let i = 0; i <= n; i++) { const d = Math.hypot(qx - mid[i][0], qy - mid[i][1]); if (d < best) { best = d; bi = i; } }
    const [mx, my, ma] = mid[bi], along = (qx - mx) * Math.cos(ma) + (qy - my) * Math.sin(ma), t = bi / n + along / long, off = -(qx - mx) * Math.sin(ma) + (qy - my) * Math.cos(ma);
    if (t < 0) return; const w = wide * (0.62 + 0.38 * smooth(0, 0.35, t)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.8) / 0.2) ** 2)), u = off / w; if (t > 1 || Math.abs(u) > 1 || !(w > 0)) return;
    const barb = 0.5 + 0.5 * Math.sin((t * long + Math.abs(off) * 0.9) * 520), quill = Math.max(0, 1 - Math.abs(off) / 0.0028);
    H[k] = base + thick * (0.35 + 0.65 * Math.sqrt(1 - u * u)) - 0.0012 * barb * (1 - quill) + 0.0035 * quill * (1 - t * 0.6) + 0.006 * t;
  });
}

// the wings: behind the heads nothing, so both faces stand clear against the panel. Long feathers first, then two rows over their roots, then the arm of the wing
for (const s of [-1, 1]) {
  const A = (a) => (s > 0 ? a : Math.PI - a), wing = (n, from, to, x0, y0, x1, y1, l0, l1, wide, base, thick, bend) => { for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1); feather(s * mix(x0, x1, t), mix(y0, y1, t), A(mix(from, to, t)), mix(l0, l1, Math.sin(t * 1.9) / Math.sin(1.57)), wide, -s * bend, base + 0.004 * (1 - t), thick); } };
  wing(10, -1.62, -0.28, 0.085, 0.545, 0.235, 0.628, 0.27, 0.185, 0.0215, 0.012, 0.016, -0.18);
  wing(9, -1.6, -0.34, 0.08, 0.575, 0.225, 0.64, 0.135, 0.105, 0.0185, 0.027, 0.013, -0.1);
  wing(8, -1.55, -0.4, 0.075, 0.6, 0.205, 0.648, 0.07, 0.06, 0.016, 0.038, 0.011, 0);
  each(-0.45, 0.5, 0.45, 0.75, (k, x, y) => { const t = Math.min(1, Math.max(0, (x * s - 0.05) / 0.2)), cy = 0.625 + 0.032 * Math.sin(t * 2.4), r = mix(0.034, 0.017, t), dx = x * s < 0.05 ? 0.05 - x * s : Math.max(0, x * s - 0.25), d = Math.hypot(dx, y - cy) / r; if (d < 1) H[k] = Math.max(H[k], 0.036 + 0.026 * Math.sqrt(1 - d * d)); });
}
// the robe, in long folds, girded, and the feet
each(-0.2, 0.02, 0.2, 0.66, (k, x, y) => {
  const half = y > 0.42 ? mix(0.083, 0.106, smooth(0.42, 0.6, y)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 0.6) / 0.06) ** 2)) : mix(0.128, 0.083, smooth(0.02, 0.42, y)), u = x / half; if (Math.abs(u) > 1) return;
  const round = Math.sqrt(1 - u * u), fold = y < 0.42 ? Math.abs(Math.sin(u * 7.2 + 0.4 * Math.sin(y * 9))) * 0.012 * smooth(0.45, 0.25, y) : Math.abs(Math.sin(Math.abs(u) * 5 + (y - 0.42) * 16)) * 0.006 * smooth(0, 0.12, Math.abs(u));
  H[k] = Math.max(H[k], 0.03 + 0.048 * round + fold - (y < 0.045 ? 0.006 : 0) + (y > 0.028 && y < 0.05 ? 0.004 : 0));
});
each(-0.1, 0.395, 0.1, 0.435, (k, x, y) => { const u = x / 0.09, v = (y - 0.415) / 0.018; if (Math.abs(u) < 1 && Math.abs(v) < 1) H[k] = Math.max(H[k], 0.045 + 0.05 * Math.sqrt(1 - u * u) + 0.006 * Math.sqrt(1 - v * v) - 0.003 * (Math.abs(v) < 0.2 ? 1 : 0)); });
for (const s of [-1, 1]) each(-0.14, 0, 0.14, 0.05, (k, x, y) => { const d = Math.hypot((x - s * 0.06) / 0.042, (y - 0.012) / 0.024); if (d < 1) H[k] = Math.max(H[k], 0.028 + 0.034 * Math.sqrt(1 - d * d)); });
// two necks, parting from one breast
for (const s of [-1, 1]) each(-0.2, 0.56, 0.2, 0.8, (k, x, y) => { const t = Math.min(1, Math.max(0, (y - 0.6) / 0.15)), cx = s * mix(0.032, 0.096, t), r = mix(0.056, 0.046, t), d = Math.abs(x - cx) / r; if (y > 0.6 && y < 0.77 && d < 1) H[k] = Math.max(H[k], 0.03 + 0.036 * Math.sqrt(1 - d * d)); });

// the man's head, turned to the palm tree at the left
const TURN = 1.12, box = (l, keep) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const m of l) for (let i = 0; i < m.P.length; i += 3) { const p = [m.P[i], m.P[i + 1], m.P[i + 2]]; if (keep(p)) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c]); hi[c] = Math.max(hi[c], p[c]); } } return { lo, hi }; };
const man = meshes('public/models/walkers/cast-elder.glb').filter((m) => ['skin', 'hair', 'beard', 'eye'].includes(m.name));
{ const chin = 0.745, keep = (p) => p[1] > chin && Math.abs(p[0]) < 0.07, b = box(man, keep), k = 0.255 / (b.hi[1] - b.lo[1]), mx = (b.lo[0] + b.hi[0]) / 2, mz = (b.lo[2] + b.hi[2]) / 2, c = Math.cos(-TURN), s = Math.sin(-TURN);
  console.log('man', b, k); const see = (l) => depth(l, ([x, y, z]) => { const dx = x - mx, dz = z - mz; return [-0.114 + k * (dx * c + dz * s), 0.722 + k * (y - b.lo[1]), 0.03 + 0.8 * k * (dz * c - dx * s)]; }, keep), of = (n) => man.filter((m) => m.name === n);
  lay(see([...of('skin'), ...of('eye')]));
  for (const [n, r, over] of [['hair', 5, 0.004], ['beard', 6, 0.004]]) { const D = mass(see(of(n)), r); each(-0.45, 0.6, 0.45, 1, (k, x, y) => { if (D[k] > -8) D[k] += 0.0028 * Math.sin((x * 0.75 + y * (n === 'hair' ? 0.5 : 0.35) + 0.004 * Math.sin(y * 150 + x * 60)) * 760); }); lay(D, over); } }
// the young lion's, turned to the one at the right
const lion = meshes('public/models/walks-b/lion.glb');
{ const all = box(lion, () => true); console.log('lion', all); const L = all.hi[2] - all.lo[2], tall = all.hi[1] - all.lo[1], keep = (p) => p[2] > all.hi[2] - L * 0.3 && p[1] > all.lo[1] + tall * 0.56, b = box(lion, keep), k = 0.245 / (b.hi[1] - b.lo[1]), mx = (all.lo[0] + all.hi[0]) / 2, mz = (b.lo[2] + b.hi[2]) / 2, c = Math.cos(TURN), s = Math.sin(TURN);
  console.log('head', b, k); lay(depth(lion, ([x, y, z]) => { const dx = x - mx, dz = z - mz; return [0.118 + k * (dx * c + dz * s), 0.722 + k * (y - b.lo[1]), 0.03 + 0.8 * k * (dz * c - dx * s)]; }, keep)); }

{ let bad = 0; for (let k = 0; k < H.length; k++) if (!(H[k] === H[k]) || Math.abs(H[k]) > 1) { bad++; H[k] = 0; } if (bad) console.log('bad points', bad); }
// a carver cuts eyes, nose and mouth deeper than life, or they are lost across a room
{ const soft = blur(H, 7); for (let k = 0; k < H.length; k++) if (H[k] > 0.02) { const y = Y(Math.floor(k / W)); H[k] = Math.max(0.006, H[k] + 0.9 * smooth(0.715, 0.735, y) * Math.max(-0.012, Math.min(0.012, H[k] - soft[k]))); } }
// nothing falls straight down: a sheer side is seen by whoever stands along the wall, and there it has no carving on it, only stretched wood
{ const s = 3.6 / R, d = s * Math.SQRT2; for (let k = 0; k < H.length; k++) { const i = k % W; let h = H[k]; if (i) h = Math.max(h, H[k - 1] - s); if (k >= W) { h = Math.max(h, H[k - W] - s); if (i) h = Math.max(h, H[k - W - 1] - d); if (i < W - 1) h = Math.max(h, H[k - W + 1] - d); } H[k] = h; }
  for (let k = H.length - 1; k >= 0; k--) { const i = k % W; let h = H[k]; if (i < W - 1) h = Math.max(h, H[k + 1] - s); if (k < W * (T - 1)) { h = Math.max(h, H[k + W] - s); if (i) h = Math.max(h, H[k + W - 1] - d); if (i < W - 1) h = Math.max(h, H[k + W + 1] - d); } H[k] = h; } const soft = blur(H, 1); H.set(soft); }
// ── shade in the hollows, as old wood keeps it ──
const wide = blur(H, 16), close = blur(H, 4), shade = new Float32Array(H.length); for (let k = 0; k < H.length; k++) shade[k] = Math.min(1, Math.max(0.16, 0.86 - Math.max(0, wide[k] - H[k]) * 16 - (close[k] - H[k]) * 85 + H[k] * 1.6));
if (process.argv[2]) { const img = Buffer.alloc(W * T); for (let j = 0; j < T; j++) for (let i = 0; i < W; i++) { const k = j * W + i, gx = (H[k + 1] ?? 0) - (H[k - 1] ?? 0), gy = (H[k + W] ?? 0) - (H[k - W] ?? 0); const l = 0.62 - gx * R * 0.22 + -gy * R * 0.0 + gy * -R * 0.16; img[(T - 1 - j) * W + i] = H[k] > 0 ? Math.max(0, Math.min(255, 255 * Math.min(1, Math.max(0.05, l)) * shade[k])) : 40; } writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P5\n${W} ${T}\n255\n`), img])); }

// ── the mesh ──
const id = new Int32Array(W * T).fill(-1), pos = [], nor = [], col = [], idx = [];
const inside = (i, j) => i >= 0 && j >= 0 && i < W && j < T && H[j * W + i] > 0.004;
const vert = (i, j) => { const k = j * W + i; if (id[k] < 0) { id[k] = pos.length / 3; const h = (a, b) => H[Math.min(T - 1, Math.max(0, b)) * W + Math.min(W - 1, Math.max(0, a))], z = H[k], gx = (h(i + 1, j) - h(i - 1, j)) * R / 2, gy = (h(i, j + 1) - h(i, j - 1)) * R / 2, l = Math.hypot(gx, gy, 1); pos.push(X(i), Y(j), Math.max(0, z)); nor.push(-gx / l, -gy / l, 1 / l); col.push(shade[k]); } return id[k]; };
const STEP = 1; for (let j = 0; j + STEP < T; j += STEP) for (let i = 0; i + STEP < W; i += STEP) { if (!(inside(i, j) || inside(i + 1, j) || inside(i, j + 1) || inside(i + 1, j + 1))) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1); idx.push(a, b, c, a, c, d); }
const P = new Float32Array(pos), I = new Uint32Array(idx), A = new Float32Array(col.length * 4); for (let i = 0; i < col.length; i++) { A[i * 4] = nor[i * 3]; A[i * 4 + 1] = nor[i * 3 + 1]; A[i * 4 + 2] = nor[i * 3 + 2]; A[i * 4 + 3] = col[i]; if (P[i * 3 + 1] > 0.72) for (let c = 0; c < 4; c++) A[i * 4 + c] *= 2.6; }   // more of the triangles go to the two faces
console.log('field', I.length / 3, 'triangles');
for (const [end, want] of [['', 13000], ['-s', 6000]]) {
  const [J, err] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 4, [0.012, 0.012, 0.012, 0.02], null, want * 3, 0.2, []);
  const map = new Map(), out = []; for (const v of J) { if (!map.has(v)) map.set(v, map.size); out.push(map.get(v)); }
  const n = map.size, vb = Buffer.alloc(n * 16); for (const [v, k] of map) { for (let c = 0; c < 3; c++) vb.writeInt16LE(Math.round(P[v * 3 + c] * 32000), k * 16 + c * 2); for (let c = 0; c < 3; c++) vb.writeInt8(Math.round(nor[v * 3 + c] * 127), k * 16 + 8 + c); const q = Math.round(col[v] * 255); vb.writeUInt8(q, k * 16 + 12); vb.writeUInt8(q, k * 16 + 13); vb.writeUInt8(q, k * 16 + 14); vb.writeUInt8(255, k * 16 + 15); }
  const ib = Buffer.from(new Uint16Array(out).buffer), pad = Buffer.alloc((4 - (ib.length % 4)) % 4), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const v of map.keys()) for (let c = 0; c < 3; c++) { const q = Math.round(P[v * 3 + c] * 32000); lo[c] = Math.min(lo[c] === 9 ? 1e9 : lo[c], q); hi[c] = Math.max(hi[c] === -9 ? -1e9 : hi[c], q); }
  const bin = Buffer.concat([vb, ib, pad]), k = 32767 / 32000;
  const j = { asset: { version: '2.0', generator: 'bake-ezekiel-cherub' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'Cherub with two faces', mesh: 0, scale: [k, k, k] }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3 }] }],
    accessors: [{ bufferView: 0, byteOffset: 0, componentType: 5122, normalized: true, count: n, type: 'VEC3', min: lo, max: hi }, { bufferView: 0, byteOffset: 8, componentType: 5120, normalized: true, count: n, type: 'VEC3' }, { bufferView: 0, byteOffset: 12, componentType: 5121, normalized: true, count: n, type: 'VEC4' }, { bufferView: 1, componentType: 5123, count: out.length, type: 'SCALAR' }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: vb.length, byteStride: 16, target: 34962 }, { buffer: 0, byteOffset: vb.length, byteLength: ib.length, target: 34963 }], buffers: [{ byteLength: bin.length }] };
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); mid.writeUInt32LE(bin.length, 0); mid.write('BIN\0', 4);
  if (n > 65535) throw Error('too many vertices'); writeFileSync(`public/models/cherubim/relief-two-faces${end}.glb`, Buffer.concat([head, js, mid, bin])); console.log(end || 'near', out.length / 3, 'triangles', n, 'vertices', bin.length, 'bytes, error', err);
}
