// Packs the tailored cast (public/models/springs/*.glb: MakeHuman CC0 bodies, sewn tunics, six motions) for the walks:
//   node scripts/pack-cast.mjs            → public/models/walkers/cast-{young,elder,woman}{,-s}.glb, crowd-{young,elder,priest,woman}.glb
// One mesh per finish instead of one per garment part (a person is 7 draws, not 25); the part a vertex belongs to rides in
// COLOR_0.g, so one cloth material can dye tunic, trim, girdle and mantle apart. Lighter triangle lists over the same
// vertices ride in the mesh extras as accessors (lods). Positions are halved into 16 bits; the inverse binds take it back.
// The two figures with a painted (generated) face, man and old-man, lend no picture here; old-man lends the shape of his coat.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const ARR = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
export const PART = { tunic: 0, trim: 1, girdle: 2, mantle: 3, cap: 4, sash: 5 };
export const UV_SCALE = 8;
const CLIPS = ['idle', 'walk', 'look', 'speak'];
const FINISH = [
  [/^(base|Hands|Face)$/, 'skin', 0], [/^high-poly$/, 'eye', 0], [/^eyebrow/, 'brow', 0], [/^eyelash/, 'lash', 0],
  [/^beard_sigmund$/, 'beard', 0], [/wisps$/, 'wisps', 0], [/^short/, 'hair', 0],
  [/^(Hem|Collar|Cuff|TrimMantle|TrimVeil)/, 'cloth', PART.trim], [/^Girdle/, 'cloth', PART.girdle], [/^Sash/, 'cloth', PART.sash], [/^MantleShoulder/, 'cloth', PART.tunic],
  [/^(Mantle|Veil)/, 'cloth', PART.mantle], [/^(Tunic|Sleeve)/, 'cloth', PART.tunic],
];
// triangles kept at each level: near (within 6 m), middle, far
const LEVELS = { skin: [21000, 6000, 1500], cloth: [42000, 15000, 3400], hair: [4000, 1500, 500], beard: [900, 400, 150], eye: [2100, 300, 60], cap: [15400, 4200, 1000], figure: [14000, 8000, 4000, 1900, 900] };
function read(path) {
  const b = readFileSync(path), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
  const acc = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = a.count * N[a.type], T = ARR[a.componentType], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  const img = (i) => { const v = j.bufferViews[j.images[i].bufferView], o = v.byteOffset ?? 0; return Buffer.from(bin.subarray(o, o + v.byteLength)); };
  return { j, acc, img };
}
/** Pictures as WebP (cwebp, `brew install webp`): a person was four megabytes of PNG on a phone's link. */
const tmp = mkdtempSync(join(tmpdir(), 'cast-')); let count = 0;
const webp = (b, fine, small) => { const a = join(tmp, `${count++}`); writeFileSync(a, b); execFileSync('cwebp', ['-quiet', '-exact', '-m', '6', '-q', fine ? '88' : '82', '-alpha_q', '90', ...(small ? ['-resize', '512', '512'] : []), a, '-o', a + '.webp']); return readFileSync(a + '.webp'); };
const append = (list) => { const T = list[0].constructor, r = new T(list.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of list) { r.set(a, at); at += a.length; } return r; };

/** A linen head-covering wound round the head (Ex 28:40, 39:28: "bonnets of fine linen"; the text gives the stuff, not the form:
 *  illustrative). Shaped on the head and hair it covers, five turns, each lying a little over the last. */
function cap(heads, headJoint) {
  const c = [0, 1.655, .035], pts = [];
  for (const P of heads) for (let i = 0; i < P.length; i += 3) if (P[i + 1] > 1.6) pts.push([P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]]);
  const U = 120, V = 64, pos = [], uv = [], idx = [], ao = [];
  // support: how far the head reaches along a direction, smoothed over a cone so the linen spans hollows
  const support = (d) => { let r = 0; for (const p of pts) { const l = Math.hypot(...p), k = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l; if (k > .9) r = Math.max(r, l * (1 - (1 - k) * 1.1)); } return r; };
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const u = i / U * Math.PI * 2, v = j / V;                      // v 0 at the rim, 1 at the crown
    const low = .16 * Math.cos(u) - .07 + .010 * Math.sin(u * 3 + 1) + .005 * Math.sin(u * 8);                           // rim: higher over the brow (+z), low on the nape
    const e = low + (Math.PI / 2 - low) * v, d = [Math.sin(u) * Math.cos(e), Math.sin(e), Math.cos(u) * Math.cos(e)];
    // seven narrow turns, each climbing as it goes round and crossing the last over the brow
    const lean = .35 * Math.sin(u - .5) + .22 * Math.cos(u * 2 + v * 3) * (1 - v), turn = (v * 7 + lean + u / (2 * Math.PI) + 9) % 1, roll = (1 - turn) ** .8 * Math.min(1, turn * 9);
    const crease = .0011 * Math.sin(u * 19 + v * 47 + 3 * Math.sin(u * 4 + v * 9)) + .0007 * Math.sin(u * 53 - v * 80 + 2 * Math.sin(u * 7));
    const edge = Math.min(1, v * 14), r = support(d) + .0035 + (.0075 * roll + .004 * Math.sin(Math.PI * Math.min(1, v * 1.6)) + crease) * edge * (1 - v * .35);
    pos.push(c[0] + d[0] * r, c[1] + d[1] * r + .004 * v, c[2] + d[2] * r); uv.push(u / (2 * Math.PI) * 1.3, v * .5 + u * .02);
    ao.push(.55 + .45 * Math.min(1, roll * 1.6));
  }
  // the rim is a fold, not a cut: rolled under and tucked in against the head, so nothing shows between the linen and the brow
  { const W = U + 1, ring = (inward, down, shade) => { const p = [], t = [], a = []; for (let i = 0; i <= U; i++) { const d = [pos[i * 3] - c[0], pos[i * 3 + 1] - c[1], pos[i * 3 + 2] - c[2]], l = Math.hypot(...d), k = (l - inward) / l;
      p.push(c[0] + d[0] * k, c[1] + d[1] * k - down, c[2] + d[2] * k); t.push(uv[i * 2], uv[i * 2 + 1] - .004 - inward * .4); a.push(shade); } return [p, t, a]; };
    const rings = [ring(.045, .001, .30), ring(.008, .0045, .42), ring(.0015, .0050, .62), ring(-.0018, .0028, .85)];
    for (const [p, t, a] of rings.reverse()) { pos.unshift(...p); uv.unshift(...t); ao.unshift(...a); } }
  const V2 = V + 4;
  const W = U + 1; for (let j = 0; j < V2; j++) for (let i = 0; i < U; i++) { const a = j * W + i; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const P = new Float32Array(pos), I = new Uint32Array(idx), nor = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, d] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], e = [0, 1, 2].map((k) => P[b + k] - P[a + k]), f = [0, 1, 2].map((k) => P[d + k] - P[a + k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const q of [a, b, d]) for (let k = 0; k < 3; k++) nor[q + k] += n[k];
  }
  for (let j = 0; j <= V2; j++) { const a = j * W * 3, b = a + U * 3; for (let k = 0; k < 3; k++) nor[a + k] = nor[b + k] = nor[a + k] + nor[b + k]; }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
  const n = P.length / 3, J = new Uint8Array(n * 4), w = new Float32Array(n * 4), C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { J[i * 4] = headJoint; w[i * 4] = 1; C.fill(ao[i], i * 3, i * 3 + 3); }
  return { P, N: nor, T: new Float32Array(uv), J, W: w, C, I };
}

/** MakeHuman's eyes stand wide open: rotate the upper lid (and its lashes) down over the ball about the eye's own axis, most at
 *  the margin and dying out toward the brow, and the lower one up a little. A calm eye covers the top of the iris. */
function restLids(groups) {
  const E = groups.eye[0].P, down = .165, up = .045;
  for (const s of [-1, 1]) {
    let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < E.length; i += 3) if (Math.sign(E[i]) === s) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], E[i + k]); hi[k] = Math.max(hi[k], E[i + k]); }
    const r = (hi[0] - lo[0]) / 2, c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] - r * 1.1];
    for (const part of [...groups.skin, ...groups.lash]) {
      const P = part.P, N = part.N, lash = groups.lash.includes(part);
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i] - c[0], y = P[i + 1] - c[1], z = P[i + 2] - c[2], d = Math.hypot(y, z), side = Math.abs(x) / r;
        if (Math.sign(P[i]) !== s || z < 0 || side > 1.15 || d > r * (lash ? 1.9 : 1.55) || d < r * .5) continue;
        const e = Math.atan2(y, z), corner = 1 - Math.min(1, Math.max(0, (side - .35) / .8)) ** 2;
        // from the margin (about 25 degrees up) the turn fades over the next forty
        const w = e > 0 ? (lash ? 1 : Math.min(1, Math.max(0, (e - .12) / .2)) * (1 - Math.min(1, Math.max(0, (e - .5) / .75)))) : -(lash ? 1 : Math.min(1, Math.max(0, (-e - .08) / .15)) * (1 - Math.min(1, Math.max(0, (-e - .4) / .6)))) * up / down;
        const near = lash ? 1 : 1 - Math.min(1, Math.max(0, (d / r - 1.14) / .2)), a = -down * w * corner * near,   // the lid lies on the ball; the brow stays
          k = Math.cos(a), q = Math.sin(a);
        P[i + 1] = c[1] + y * k + z * q; P[i + 2] = c[2] + z * k - y * q;
        const ny = N[i + 1], nz = N[i + 2]; N[i + 1] = ny * k + nz * q; N[i + 2] = nz * k - ny * q;
      }
    }
  }
}

/** A picture's colour (0..1, as stored) and cover at (u, v); `side`: averaged down to that many pixels first. */
function sampler(png, side) {
  const a = join(tmp, `${count++}`); writeFileSync(a, png); execFileSync('cwebp', ['-quiet', '-lossless', '-exact', ...(side ? ['-resize', `${side}`, `${side}`] : []), a, '-o', a + '.webp']); execFileSync('dwebp', ['-quiet', '-pam', a + '.webp', '-o', a + '.pam']);
  const b = readFileSync(a + '.pam'), h = b.toString('latin1', 0, 200), end = h.indexOf('ENDHDR\n') + 7, w = +/WIDTH (\d+)/.exec(h)[1], t = +/HEIGHT (\d+)/.exec(h)[1];
  return (u, v) => { const x = Math.floor((u - Math.floor(u)) * w) % w, y = Math.floor((v - Math.floor(v)) * t) % t, k = end + (y * w + x) * 4; return [b[k] / 255, b[k + 1] / 255, b[k + 2] / 255, b[k + 3] / 255]; };
}
/** Points on the covered part of a hair piece. */
function covered(group, png) {
  const at = sampler(png), dots = [];
  for (const { P, T, I } of group) for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[.33, .33], [.1, .1], [.8, .1], [.1, .8], [.45, .1], [.1, .45], [.45, .45]]) {
    const c = 1 - a - b, mix = (S, w, k) => S[I[i] * w + k] * a + S[I[i + 1] * w + k] * b + S[I[i + 2] * w + k] * c;
    if (at(mix(T, 2, 0), mix(T, 2, 1))[3] > .45) dots.push([mix(P, 3, 0), mix(P, 3, 1), mix(P, 3, 2)]);
  }
  return dots;
}
/** For each point of P, 1 on one of the dots falling to 0 at `cell` metres. */
function nearness(P, dots, cell) {
  const grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`, R = new Float32Array(P.length / 3); if (!dots.length) return R;
  for (const d of dots) { const k = key(...d); (grid.get(k) ?? grid.set(k, []).get(k)).push(d); }
  for (let i = 0; i < R.length; i++) {
    const [x, y, z] = P.subarray(i * 3, i * 3 + 3); let best = cell;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const d of grid.get(key(x + a * cell, y + b * cell, z + c * cell)) ?? []) best = Math.min(best, Math.hypot(d[0] - x, d[1] - y, d[2] - z));
    R[i] = 1 - best / cell;
  }
  return R;
}
/** Hair does not start at a cut edge: mark the skin (COLOR_0.b) where hair and beard cover it and a centimetre beyond, for the roots drawn there. */
function rootShade(groups, maps) {
  const dots = ['hair', 'beard'].flatMap((name) => (groups[name] && maps[name]?.map ? covered(groups[name], maps[name].map) : []));
  for (const g of groups.skin) g.R = nearness(g.P, dots, .024);
}
/** A tunic or a veil without its dark lining, for the forms seen past arm's length: thinned out, the lining broke through the cloth in grey shards. */
const unlined = (g, ix) => (g.part !== PART.tunic && !g.veil ? ix : ix.filter((_, i) => { const t = i - i % 3; return g.C[ix[t] * 3] + g.C[ix[t + 1] * 3] + g.C[ix[t + 2] * 3] > 1.8; }));
/** One of a crowd, seen from three metres and more: the whole person as one mesh without pictures. The pictures' colours, the brows, the irises and
 *  the shade are painted on the vertices (COLOR_0.rgb, square root of linear); COLOR_0.a says what may be dyed (part + 1; 0: skin, hair, a priest's girdle). */
function figure(groups, maps, woman, priest) {
  const lin = (x) => x ** 2.2, list = [], brows = covered(groups.brow, maps.brow.map), tex = {}, hairs = {}; for (const n of ['skin', 'cloth']) tex[n] = sampler(maps[n].map, 256);
  const eyes = [-1, 1].map((s) => { let lo = [9, 9, 9], hi = [-9, -9, -9]; const P = groups.eye[0].P; for (let i = 0; i < P.length; i += 3) if (Math.sign(P[i]) === s) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); } return { x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, r: (hi[0] - lo[0]) / 2 }; });
  for (const name of ['skin', 'eye', 'hair', 'beard', 'cloth', 'cap']) for (const g of groups[name] ?? []) {
    if (name === 'hair' || name === 'beard') {   // the picture cut the ragged edge out; here the triangles must
      const at = hairs[name] ??= sampler(maps[name].map), keep = []; for (let i = 0; i < g.I.length; i += 3) { const m = (k) => (g.T[g.I[i] * 2 + k] + g.T[g.I[i + 1] * 2 + k] + g.T[g.I[i + 2] * 2 + k]) / 3; if (at(m(0), m(1))[3] > .4) keep.push(g.I[i], g.I[i + 1], g.I[i + 2]); }
      g.I = new Uint32Array(keep);
    }
    if (name === 'cloth') g.I = unlined(g, g.I);
    const n = g.P.length / 3, D = new Uint8Array(n * 4), near = name === 'skin' && nearness(g.P, brows, .005);
    for (let i = 0; i < n; i++) {
      const [x, y] = [g.P[i * 3], g.P[i * 3 + 1]], ao = g.C[i * 3], u = g.T[i * 2], v = g.T[i * 2 + 1]; let c, dye = 0;
      if (name === 'skin') { const t = tex.skin(u, v), grey = .3 * lin(t[0]) + .6 * lin(t[1]) + .1 * lin(t[2]), dark = Math.min(1, Math.max(0, (g.R[i] - .3) / .5)), brow = Math.min(1, near[i] * 1.6) * .8;
        c = [.53, .43, .35].map((k, m) => (lin(t[m]) * .66 + grey * .34) * k * ao ** (m ? 1.1 : .92)); c = c.map((q, m) => q + ([.035, .024, .018][m] - q) * Math.max(dark, brow, woman && y > 1.70 - 6 * x * x ? 1 : 0)); }
      else if (name === 'eye') { const e = eyes[x < 0 ? 0 : 1], d = Math.hypot(x - e.x, y - e.y) / e.r; c = d < .45 ? [.02, .012, .008] : [.24, .20, .17]; }
      else if (name === 'hair') c = [.036, .024, .018].map((k) => k * (.5 + ao)); else if (name === 'beard') c = [.05, .034, .025].map((k) => k * (.4 + ao));
      else { const t = tex.cloth(u, v), w = (lin(t[0]) + lin(t[1]) + lin(t[2])) / 3, shade = (.5 + .5 * w / .6) * (.42 + .58 * Math.min(1, Math.max(0, (ao - .36) / .59)));
        if (priest && (g.part === PART.girdle || g.part === PART.sash)) { const b = (((g.part === PART.girdle ? v * 3.95 : u * 2.94) % 1) + 1) % 1; c = (b < .33 ? [.03, .05, .17] : b < .67 ? [.11, .022, .105] : [.30, .026, .02]).map((k) => k * shade); }
        else { c = [shade, shade, shade]; dye = g.part + 1; } }
      for (let k = 0; k < 3; k++) D[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, Math.max(0, c[k]))) * 255); D[i * 4 + 3] = dye;
    }
    list.push({ ...g, D, share: { skin: 1.7, eye: .5, cap: .5, cloth: .8 }[name] ?? 1 });
  }
  return list;
}

function pack(from, to, opts = {}) {
  const main = read(from), { j } = main, groups = {}, maps = {};
  // the clothes and limbs may come from another of the cast (one skeleton serves all five; only shapes are taken, never a picture)
  const other = opts.wear && read(opts.wear), limbs = /^(base|Hands)$/;
  const bones = (g) => g.j.skins[0].joints.map((i) => g.j.nodes[i].name).join();
  if (other && bones(other) !== bones(main)) throw Error('another skeleton');
  const from2 = (m) => other && (limbs.test(m.name) || FINISH.find(([re]) => re.test(m.name))?.[1] === 'cloth');
  for (const [g, m] of [...j.meshes.filter((m) => !from2(m)).map((m) => [main, m]), ...(other ? other.j.meshes.filter(from2).map((m) => [other, m]) : [])]) {
    const { acc, j } = g;
    const hit = FINISH.find(([re]) => re.test(m.name)); if (!hit) { console.log('  left out', m.name); continue; }
    const p = m.primitives[0], a = p.attributes, P = acc(a.POSITION), mat = j.materials[p.material];
    (groups[hit[1]] ??= []).push({ P, N: acc(a.NORMAL), T: acc(a.TEXCOORD_0), J: acc(a.JOINTS_0), W: acc(a.WEIGHTS_0), C: a.COLOR_0 === undefined ? new Float32Array(P.length).fill(1) : acc(a.COLOR_0), I: new Uint32Array(acc(p.indices)), part: hit[2], veil: /^Veil/.test(m.name) });
    const tex = (t) => (t === undefined ? undefined : g.img(j.textures[t.index].source));
    if (g === main || hit[1] === 'cloth') maps[hit[1]] ??= hit[1] === 'eye' ? {} : { map: tex(mat.pbrMetallicRoughness.baseColorTexture), normal: tex(mat.normalTexture) };
  }
  const acc = main.acc;
  for (const g of groups.brow) for (let i = 0; i < g.P.length; i++) g.P[i] += g.N[i] * .0009 * (g.N[i - i % 3 + 2] < 0 ? -1 : 1);   // off the skin by a hair
  restLids(groups);
  rootShade(groups, maps);
  const head = j.skins[0].joints.findIndex((i) => /Head$/.test(j.nodes[i].name));
  if (opts.cap) { groups.cap = [{ ...cap([...groups.skin.map((g) => g.P), ...groups.hair.map((g) => g.P)], head), part: PART.cap }]; maps.cap = maps.cloth; }
  if (opts.crowd) { const f = figure(groups, maps, opts.crowd === 'woman', opts.crowd === 'priest'); for (const k of Object.keys(groups)) delete groups[k]; groups.figure = f; maps.figure = {}; }
  const out = { asset: { version: '2.0', generator: 'scripts/pack-cast.mjs' }, scene: 0, scenes: j.scenes, nodes: [], meshes: [], accessors: [], bufferViews: [], images: [], textures: [], materials: [], skins: [], animations: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
    extensionsUsed: ['EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired: ['EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp'] };
  const pictures = new Map(), bufs = []; let len = 0, plain = 0;
  const push = (b) => { const pad = (4 - len % 4) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); len += pad; } const at = len; bufs.push(b); len += b.length; return at; };
  const u8 = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const raw = (a) => out.bufferViews.push({ buffer: 0, byteOffset: push(Buffer.from(u8(a))), byteLength: a.byteLength }) - 1;
  const coded = (a, count, stride, mode) => {
    const enc = Buffer.from(mode === 'TRIANGLES' ? MeshoptEncoder.encodeIndexBuffer(u8(a), count, stride) : MeshoptEncoder.encodeVertexBuffer(u8(a), count, stride));
    const v = { buffer: 1, byteOffset: plain, byteLength: a.byteLength, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: push(enc), byteLength: enc.length, byteStride: stride, count, mode } } };
    if (mode !== 'TRIANGLES') v.byteStride = stride; plain += (a.byteLength + 3) & ~3; return out.bufferViews.push(v) - 1;
  };
  const q = (src, k, w, T, lim) => { const n = src.length / k, r = new T(n * w); for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) r[i * w + c] = Math.round(Math.max(-1, Math.min(1, src[i * k + c])) * lim); return r; };
  const attr = (a, count, w, type, ct, extra = {}) => out.accessors.push({ bufferView: coded(a, count, a.byteLength / count, 'ATTRIBUTES'), componentType: ct, count, type, ...extra }) - 1;
  // skeleton: the source's nodes that are not meshes, in order
  const keep = j.nodes.map((n, i) => (n.mesh === undefined ? i : -1)).filter((i) => i >= 0), at = new Map(keep.map((o, i) => [o, i]));
  out.nodes = keep.map((i) => { const n = { ...j.nodes[i] }; if (n.children) n.children = n.children.filter((c) => at.has(c)).map((c) => at.get(c)); if (!n.children?.length) delete n.children; return n; });
  const root = new Set(out.nodes.map((_, i) => i)); out.nodes.forEach((n) => n.children?.forEach((c) => root.delete(c)));
  // the toes, which the source has not: where the walks lay the shade under a sole (render/shadows.ts, rig-crowd.ts)
  const binds = [...acc(j.skins[0].inverseBindMatrices)], feet = [];
  for (const side of ['Left', 'Right']) {
    const f = j.skins[0].joints.findIndex((i) => j.nodes[i].name.endsWith(side + 'Foot')), m = binds.slice(f * 16, f * 16 + 16);   // model to ankle, by columns
    const ankle = [0, 1, 2].map((r) => -(m[r * 4] * m[12] + m[r * 4 + 1] * m[13] + m[r * 4 + 2] * m[14])), toe = [ankle[0], .02, ankle[2] + .10];
    const l = [0, 1, 2].map((r) => m[r] * toe[0] + m[4 + r] * toe[1] + m[8 + r] * toe[2] + m[12 + r]);
    binds.push(...m.slice(0, 12), m[12] - l[0], m[13] - l[1], m[14] - l[2], 1);
    const node = out.nodes.push({ name: `mixamorig:${side}ToeBase`, translation: l }) - 1; (out.nodes[at.get(j.skins[0].joints[f])].children ??= []).push(node); feet.push(node);
  }
  const ibm = Float32Array.from(binds); for (let i = 0; i < ibm.length; i++) if (i % 16 < 12) ibm[i] *= 2;
  out.skins = [{ joints: [...j.skins[0].joints.map((i) => at.get(i)), ...feet], inverseBindMatrices: out.accessors.push({ bufferView: raw(ibm), componentType: 5126, count: ibm.length / 16, type: 'MAT4' }) - 1 }];
  if (j.skins[0].skeleton !== undefined) out.skins[0].skeleton = at.get(j.skins[0].skeleton);
  const total = {};
  for (const [name, list] of Object.entries(groups)) {
    const P = append(list.map((g) => g.P)), Nn = append(list.map((g) => g.N)), T = append(list.map((g) => g.T)), J = append(list.map((g) => g.J)), W = append(list.map((g) => g.W)), n = P.length / 3;
    const C = new Uint8Array(n * 4); let v0 = 0; const I = [];
    for (const g of list) { const k = g.P.length / 3; for (let i = 0; i < k; i++) { C[(v0 + i) * 4] = Math.round(g.C[i * 3] * 255); C[(v0 + i) * 4 + 1] = g.part; if (g.R) C[(v0 + i) * 4 + 2] = Math.round(g.R[i] * 255); C[(v0 + i) * 4 + 3] = 255; } if (g.D) C.set(g.D, v0 * 4); I.push(g.I.map((x) => x + v0)); v0 += k; }
    const w8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { let s = 0, big = 0; for (let c = 0; c < 4; c++) { w8[i * 4 + c] = Math.round(W[i * 4 + c] * 255); s += w8[i * 4 + c]; if (W[i * 4 + c] > W[i * 4 + big]) big = c; } w8[i * 4 + big] += 255 - s; }
    // Each garment part is thinned by itself: thinned as one, the lining came through the veil and the trims frayed. The shade at each
    // vertex counts as much as its normal, so outside and lining stay apart.
    const all = I.reduce((t, a, k) => t + a.length / 3 * (list[k].share ?? 1), 0), levels = [], tone = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { tone.set(Nn.subarray(i * 3, i * 3 + 3), i * 4); tone[i * 4 + 3] = C[i * 4] / 255; }
    let was = I;
    const plan = LEVELS[name] ?? [Infinity], from1 = opts.small && plan.length > 1;
    plan.forEach((t, level) => {
      if (level === 1 && name === 'cloth') { let v = 0; was = was.map((ix, k) => { const at = v; v += list[k].P.length / 3; return unlined(list[k], ix.map((i) => i - at)).map((i) => i + at); }); }
      was = was.map((ix, k) => {
        const own = I[k].length / 3, want = Math.max(level === 1 && name !== 'figure' ? Math.min(own, 700) : 16, Math.round(own * (list[k].share ?? 1) * t / all));   // a trim keeps its edge
        if (ix.length / 3 <= want) return ix;
        const far = level > 1 || name === 'figure'; let [r] = MeshoptSimplifier.simplifyWithAttributes(ix, P, 3, tone, 4, [.6, .6, .6, .8], null, want * 3, far ? .12 : .03, far ? ['Prune'] : []);
        if (far && r.length > want * 4.5) [r] = MeshoptSimplifier.simplify(ix, P, 3, want * 3, .2, ['Prune']);
        return new Uint32Array(r);
      });
      if (level || !from1) levels.push(append(was));
    });
    total[name] = levels.map((l) => l.length / 3).join('/');
    // vertices the near level never uses are dropped
    const used = new Int32Array(n).fill(-1); let m = 0; for (const i of levels[0]) if (used[i] < 0) used[i] = m++;
    const pick = (a, k) => { const r = new a.constructor(m * k); for (let i = 0; i < n; i++) if (used[i] >= 0) for (let c = 0; c < k; c++) r[used[i] * k + c] = a[i * k + c]; return r; };
    const uvs = Float32Array.from(T, (x) => x / UV_SCALE), half = Float32Array.from(P, (x) => x / 2), qp = q(pick(half, 3), 3, 4, Int16Array, 32767), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (let i = 0; i < m; i++) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], qp[i * 4 + c]); hi[c] = Math.max(hi[c], qp[i * 4 + c]); }
    const prim = { attributes: {
      POSITION: attr(qp, m, 4, 'VEC3', 5122, { normalized: true, min: lo, max: hi }), NORMAL: attr(q(pick(Nn, 3), 3, 4, Int16Array, 32767), m, 4, 'VEC3', 5122, { normalized: true }),
      TEXCOORD_0: attr(q(pick(uvs, 2), 2, 2, Int16Array, 32767), m, 2, 'VEC2', 5122, { normalized: true }), JOINTS_0: attr(pick(J, 4), m, 4, 'VEC4', 5121), WEIGHTS_0: attr(pick(w8, 4), m, 4, 'VEC4', 5121, { normalized: true }),
      COLOR_0: attr(pick(C, 4), m, 4, 'VEC4', 5121, { normalized: true }) } };
    const lists = levels.map((l) => { const big = m > 65535, ix = (big ? Uint32Array : Uint16Array).from(l, (i) => used[i]); return out.accessors.push({ bufferView: coded(ix, ix.length, big ? 4 : 2, 'TRIANGLES'), componentType: big ? 5125 : 5123, count: ix.length, type: 'SCALAR' }) - 1; });
    prim.indices = lists[0];
    const mt = { name, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .8 } };
    const tex = (b, fine = false) => {
      const key = b.toString('latin1'); let at = pictures.get(key);
      if (at === undefined) { pictures.set(key, at = out.images.push({ mimeType: 'image/webp', bufferView: raw(webp(b, fine, opts.small && b.readUInt32BE(16) > 512)) }) - 1); out.textures.push({ sampler: 0, extensions: { EXT_texture_webp: { source: at } } }); }
      return { index: at };
    };
    if (maps[name].map) mt.pbrMetallicRoughness.baseColorTexture = tex(maps[name].map); if (maps[name].normal) mt.normalTexture = tex(maps[name].normal, true);
    prim.material = out.materials.push(mt) - 1;
    const extras = { lods: lists.slice(1) };
    if (name === 'eye') {   // each eyeball: its centre (sphere fitted), radius and the way it looks, in the bind pose
      extras.eyes = [-1, 1].map((s) => {
        const v = []; for (let i = 0; i < n; i++) if (Math.sign(P[i * 3]) === s) v.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], T[i * 2], T[i * 2 + 1]]);
        const A = Array.from({ length: 4 }, () => new Float64Array(5)); for (const [x, y, z] of v) { const r = [2 * x, 2 * y, 2 * z, 1, x * x + y * y + z * z]; for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) A[a][b] += r[a] * r[b]; }
        for (let a = 0; a < 4; a++) { let k = a; for (let b = a; b < 4; b++) if (Math.abs(A[b][a]) > Math.abs(A[k][a])) k = b; [A[a], A[k]] = [A[k], A[a]]; for (let b = 0; b < 4; b++) if (b !== a) { const f = A[b][a] / A[a][a]; for (let c = 0; c < 5; c++) A[b][c] -= f * A[a][c]; } }
        const c = [0, 1, 2].map((a) => A[a][4] / A[a][a]), r = Math.sqrt(A[3][4] / A[3][3] + c[0] ** 2 + c[1] ** 2 + c[2] ** 2);
        let front = v[0]; for (const p of v) if (p[2] > front[2]) front = p;
        return { c, r, front, n: v.length, lo: [0, 1, 2].map((k) => Math.min(...v.map((p) => p[k]))), hi: [0, 1, 2].map((k) => Math.max(...v.map((p) => p[k]))) };
      });
    }
    const mesh = out.meshes.push({ name, primitives: [prim], extras }) - 1; out.nodes.push({ name, mesh, skin: 0 }); root.add(out.nodes.length - 1);
  }
  for (const a of j.animations) if (CLIPS.includes(a.name)) out.animations.push({ name: a.name, channels: a.channels.map((c) => ({ sampler: c.sampler, target: { path: c.target.path, node: at.get(c.target.node) } })),
    samplers: a.samplers.map((s) => { const c = (i) => { const o = j.accessors[i]; return out.accessors.push({ bufferView: raw(acc(i)), componentType: o.componentType, count: o.count, type: o.type, ...(o.min ? { min: o.min, max: o.max } : {}) }) - 1; }; return { input: c(s.input), output: c(s.output), interpolation: s.interpolation }; }) });
  out.scenes = [{ nodes: [...root] }];
  out.buffers = [{ byteLength: len }, { byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  const pad = (b, f) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, f)]), jb = pad(Buffer.from(JSON.stringify(out)), 0x20), bb = pad(Buffer.concat(bufs), 0), h = Buffer.alloc(20), g = Buffer.alloc(8);
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bb.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4e4f534a, 16); g.writeUInt32LE(bb.length, 0); g.writeUInt32LE(0x004e4942, 4);
  writeFileSync(to, Buffer.concat([h, jb, g, bb])); console.log(to, h.readUInt32LE(8), JSON.stringify(total));
}
const S = 'public/models/springs/', D = 'public/models/walkers/cast-';
for (const [end, small] of [['', false], ['-s', true]]) {   // -s: the phone's, without the nearest form and with half the picture
  pack(S + 'young-man.glb', D + `young${end}.glb`, { small });
  pack(S + 'elijah.glb', D + `elder${end}.glb`, { small, cap: true, wear: S + 'old-man.glb' });   // Elijah's hairy mantle is his alone (2 Kgs 1:8): the priest wears the long coat
  pack(S + 'woman.glb', D + `woman${end}.glb`, { small });
}
for (const [who, from, o] of [['young', 'young-man', {}], ['elder', 'elijah', { wear: S + 'old-man.glb' }], ['priest', 'elijah', { cap: true, wear: S + 'old-man.glb' }], ['woman', 'woman', {}]]) pack(S + `${from}.glb`, D.replace('cast', 'crowd') + `${who}.glb`, { ...o, crowd: who });
