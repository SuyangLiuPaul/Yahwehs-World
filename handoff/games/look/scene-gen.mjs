#!/usr/bin/env node
// Reference renderer for LOOK-SPEC.md. It draws the target scene look (ramps, sun, shadow, edges, ground pattern,
// dithered island edge, backdrop) as plain pixel art, so the mock-ups show the real composition instead of a grey box.
// It is NOT game code: a CPU ray-caster over the same box lists the engine uses. Numbers here are the spec's numbers.
// Ramp, shadow-tint and edge rules adapted from pixel-plays (c) AmirMushich, MIT — https://github.com/amirmushichge/pixel-plays
// Run: node handoff/games/look/scene-gen.mjs   → scene-*.png, scenes.css, icons.css, anchors.json
import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const OUT = path.dirname(fileURLToPath(import.meta.url));

// ── palette (LOOK-SPEC §2.1) ────────────────────────────────────────────────
const P = {
  gopher: 0xc08a52, gopherB: 0xa8743f, pitch: 0x6a4a36, pitchB: 0x573b2b, post: 0x3d2a1f, gap: 0x2a1c16, door: 0x4a3218,
  deck: 0xd9ad6c, deckB: 0xcc9f60, roof: 0x7a5740, roofB: 0x6a4a36, beam: 0x6f4d2c, trunk: 0x6b4a2c, log: 0xb98550, logEnd: 0xe0b878,
  leaf: 0x4f8a3c, leafD: 0x3d7434, leafL: 0x6aa548, leafB: 0x6f9f3e, leafBL: 0x8bb84c, bush: 0x5c9440, bushL: 0x7cae4a,
  stone: 0x9a968f, stoneL: 0xb5b0a6, hay: 0xe0bf5e, tent: 0xe9dcc0, tentB: 0xd3c3a2, linen: 0xf2e9d4, scarlet: 0xb95044, wicker: 0xc79c58,
  wool: 0xf2ece0, face: 0x5a4a3c, hide: 0x9c6b3f, skin: 0xd9a97e, robeRed: 0xa2503c, robeBlue: 0x41618c, robeGreen: 0x5d7a4a, robeGrey: 0xb9b2a4,
  robeOchre: 0xc2913f, hairWhite: 0xe6e1d6, goat: 0xb9a88c, ass: 0x8d8378, ox: 0x8a5a3a, horse: 0x6b4630, camel: 0xcda56a, eleph: 0x9c9892,
  giraffe: 0xe0bd5a, spot: 0xa8743f, wolf: 0x77716a, swine: 0xcf9f8c, charcoal: 0x2a2320, fire: 0xff8a2a, flame: 0xffd452, iron: 0x4a4644, clay: 0xb5673f,
};
const G = { // ground tones are final colours: A 70 %, B 22 %, C 8 %
  grass: ['#93b44c', '#8aac47', '#9cbc54'], dry: ['#a9b955', '#a0b150', '#b3c25e'], tuft: '#6c963c', flowerW: '#f6efd9', flowerY: '#edc346',
  path: ['#cfa970', '#c6a068', '#d8b47c'], pebble: '#a88a5e', bank: '#8d7a52', water: ['#3a86ad', '#56a3c4', '#84c4d9'], sparkle: '#e6f4ee',
};
const hx = h => typeof h === 'string' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
const COOL = [46 / 255, 38 / 255, 84 / 255], WARM = [1, 232 / 255, 180 / 255], SHADOW = [.54, .52, .72], SIL = [.68, .66, .76], LRD = [.74, .72, .82], INK = [.34, .32, .40];
const rampOf = c => [[.40, .34], [.62, .18], [.84, .05], [1, 0], [1.10, .22]].map(([s, m], i) => c.map((n, k) => Math.min(1, n * s * (1 - m) + (i === 4 ? WARM : COOL)[k] * m)));
const RAMP = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rampOf(hx(v))]));
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bayer = (x, y) => (BAY[(y & 3) * 4 + (x & 3)] + .5) / 16;
const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
const vnoise = (x, z, s) => { const X = x / s, Z = z / s, xi = Math.floor(X), zi = Math.floor(Z), fx = X - xi, fz = Z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return hash(xi, zi) * (1 - u) * (1 - v) + hash(xi + 1, zi) * u * (1 - v) + hash(xi, zi + 1) * (1 - u) * v + hash(xi + 1, zi + 1) * u * v; };
const fbm1 = x => vnoise(x, 3.3, 1) * .65 + vnoise(x * 2.3, 9.1, 1) * .35;
const mul = (c, t) => [c[0] * t[0], c[1] * t[1], c[2] * t[2]];
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const segDist = (x, z, pts) => { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };

// ── ark world (cubits; +x east, +z south) ──────────────────────────────────
const BOUNDS = [-172, -44, 172, 65], MARGIN = 48, ISL = [BOUNDS[0] - MARGIN, BOUNDS[1] - MARGIN, BOUNDS[2] + MARGIN, BOUNDS[3] + MARGIN];
const STREAM = [[60, -140], [95, -92], [150, -74], [196, -40], [222, 10], [260, 40]];
const PATHS = [[[30, 27], [36, 40], [80, 47], [138, 53]], [[30, 27], [20, 38], [-40, 42], [-96, 46]], [[-96, 46], [-130, 40], [-160, 20]]];
const coast = (x, z) => Math.max(ISL[0] - x, x - ISL[2], ISL[1] - z, z - ISL[3]) + (vnoise(x, z, 26) - .5) * 16;

function quad(o) { // facing -x; origin at the middle of the feet
  const { L, H, W, leg, key, lw = Math.max(.3, W * .28) } = o, b = [], x0 = -L / 2, z0 = -W / 2, lk = o.legKey ?? key;
  b.push([x0, leg, z0, L, H - leg, W, key]);
  for (const lx of [x0, x0 + L - lw]) for (const lz of [z0, z0 + W - lw]) b.push([lx, 0, lz, lw, leg, lw, lk]);
  const [hl, hh, hw] = o.head, hy = o.headY ?? H - hh * .55;
  if (o.neck) b.push([x0 - o.neck[0] * .2, H - .4, -o.neck[2] / 2, o.neck[0], o.neck[1], o.neck[2], key]);
  b.push([x0 - hl + (o.headIn ?? .2), hy, -hw / 2, hl, hh, hw, o.headKey ?? key]);
  for (const e of o.extra ?? []) b.push(e);
  return b;
}
const ANIMALS = {
  sheep: () => quad({ L: 2.2, H: 1.7, W: 1.2, leg: .55, key: 'wool', legKey: 'face', head: [.7, .7, .7], headKey: 'face' }),
  goat: () => quad({ L: 2.2, H: 1.7, W: .9, leg: .8, key: 'goat', head: [.7, .7, .6], extra: [[-1.6, 1.9, -.3, .25, .5, .2, 'face'], [-1.6, 1.9, .1, .25, .5, .2, 'face']] }),
  ass: () => quad({ L: 3, H: 2.6, W: 1, leg: 1.2, key: 'ass', head: [1, .9, .7], headY: 2.3, extra: [[-1.9, 3.2, -.3, .25, .7, .2, 'ass'], [-1.9, 3.2, .1, .25, .7, .2, 'ass'], [1.5, 1.4, -.1, .2, 1, .2, 'face']] }),
  ox: () => quad({ L: 4.4, H: 3.2, W: 1.7, leg: 1.2, key: 'ox', head: [1.2, 1.2, 1.2], headY: 2.2, extra: [[-3, 3.3, -1, .3, .3, .5, 'wool'], [-3, 3.3, .5, .3, .3, .5, 'wool'], [2.2, 1.6, -.1, .2, 1.4, .2, 'post']] }),
  horse: () => quad({ L: 4.2, H: 3.4, W: 1.2, leg: 1.7, key: 'horse', neck: [1, 1.6, .8], head: [1.3, .9, .7], headY: 4.3, extra: [[-2.1, 3.4, -.15, 1.1, 1.8, .3, 'post'], [2.1, 1.6, -.15, .25, 1.7, .3, 'post']] }),
  camel: () => quad({ L: 5, H: 4.2, W: 1.5, leg: 2.2, key: 'camel', neck: [.9, 2.4, .8], head: [1.4, .9, .8], headY: 6.1, extra: [[-.6, 4.2, -.6, 2, 1.1, 1.2, 'camel']] }),
  elephant: () => quad({ L: 7, H: 6.5, W: 3.4, leg: 2.4, lw: 1.2, key: 'eleph', head: [2.4, 3.2, 3], headY: 3.6, headIn: .4, extra: [[-6.2, .6, -.5, 1, 3.4, 1, 'eleph'], [-4.6, 3.8, -2.3, .5, 2.6, .9, 'eleph'], [-4.6, 3.8, 1.4, .5, 2.6, .9, 'eleph'], [-6.4, 2.8, -1.1, 1.3, .35, .35, 'wool'], [-6.4, 2.8, .75, 1.3, .35, .35, 'wool']] }),
  giraffe: () => quad({ L: 4.6, H: 6, W: 1.4, leg: 3.6, key: 'giraffe', neck: [.9, 4.6, .9], head: [1.5, .9, .8], headY: 10.3, extra: [[-.9, 4.2, -.72, 1.2, 1, 1.44, 'spot'], [.8, 4.6, -.72, 1, 1, 1.44, 'spot'], [-2.4, 7.2, -.47, .98, 1, .94, 'spot'], [-2.4, 9, -.47, .98, .7, .94, 'spot']] }),
  wolf: () => quad({ L: 2.6, H: 1.7, W: .8, leg: .8, key: 'wolf', head: [.9, .7, .6], extra: [[1.3, 1.2, -.1, .9, .3, .2, 'wolf']] }),
  swine: () => quad({ L: 2.2, H: 1.4, W: 1, leg: .45, key: 'swine', head: [.7, .8, .8] }),
  bird: k => [[-.4, 0, -.25, .8, .5, .5, k ?? 'wool'], [-.6, .4, -.2, .4, .4, .4, k ?? 'wool']],
};
const turn = (bs, q) => q ? bs.map(([x, y, z, w, h, d, k]) => q === 1 ? [-z - d, y, x, d, h, w, k] : q === 2 ? [-x - w, y, -z - d, w, h, d, k] : [z, y, -x - w, d, h, w, k]) : bs;
function person(robe, o = {}) { // 4 cubits tall, front = +z
  const b = [[-.42, 0, -.25, .36, 1, .5, 'hide'], [.06, 0, -.25, .36, 1, .5, 'hide'], [-.5, 1, -.38, 1, 1.75, .76, robe], [-.52, 1.85, -.4, 1.04, .25, .8, 'beam'],
    [-.76, 1.3, -.25, .26, 1.4, .5, 'skin'], [.5, 1.3, -.25, .26, 1.4, .5, 'skin'], [-.38, 2.75, -.38, .76, .85, .76, 'skin'], [-.5, 3.5, -.5, 1, .5, 1, o.cloth ?? 'linen'], [-.5, 2.75, -.5, 1, .8, .2, o.cloth ?? 'linen']];
  if (o.beard) b.push([-.3, 2.7, .38, .6, .55, .14, 'hairWhite']);
  if (o.staff) b.push([.86, 0, .1, .16, 4.6, .16, 'trunk']);
  if (o.carry) b.push([-1.4, 3.3, -.3, 2.8, .5, .6, 'log']);
  return b;
}
const personFar = robe => [[-.55, 0, -.55, 1.1, 2.7, 1.1, robe], [-.5, 2.7, -.5, 1, 1.3, 1, 'skin']];

function buildScene(stage, zoom) {
  const b = [], flames = [], r = rng(11), put = (bs, x, z, cls = 2, y = 0) => { for (const [bx, by, bz, w, h, d, k] of bs) b.push([bx + x, by + y, bz + z, w, h, d, k, cls]); };
  const done = stage !== 'floor', pitched = done;
  // hull — one measured box, 300 × 50 × 30; detail is colour only, nothing sticks out of the envelope
  for (let i = 0; i < 30; i++) b.push([-150 + i * 10, 0, -25, 10, .8, 50, i % 2 ? 'deck' : 'deckB', 2]);
  if (!done) {
    for (let i = 0; i < 30; i++) b.push([-150 + i * 10, 0, 26.5, 10, .6, 1, i % 2 ? 'linen' : 'scarlet', 2]);
    for (let i = 0; i < 5; i++) b.push([151.5, 0, -25 + i * 10, 1, .6, 10, i % 2 ? 'linen' : 'scarlet', 2]);
    for (const [x, z] of [[-151, -26], [150, -26], [-151, 25], [150, 25]]) b.push([x, 0, z, 1, 3, 1, 'beam', 2]);
  } else {
    const A = pitched ? 'pitch' : 'gopher', B = pitched ? 'pitchB' : 'gopherB', top = 28.5;
    b.push([-149, 0, -24, 298, top, 48, B, 2], [-149, top, -24, 298, 1, 48, 'gap', 2]);
    for (let c = 0, y = 0; y < top; c++, y += 5) {
      const h = Math.min(5, top - y), key = c % 2 ? B : A;
      for (let k = 0; k < 12; k++) b.push([-150 + k * 25, y, 24, 1, h, 1, 'post', 2], [-149 + k * 25, y, 24, 24, h, 1, key, 2]);
      b.push([149, y, -25, 1, h, 1, 'post', 2], [149, y, -24, 1, h, 24, key, 2], [149, y, 0, 1, h, 1, 'post', 2], [149, y, 1, 1, h, 23, key, 2], [149, y, 24, 1, h, 1, 'post', 2]);
    }
    for (let i = 0; i < 30; i++) b.push([-150 + i * 10, 29.5, -25, 10, .5, 50, i % 2 ? 'roof' : 'roofB', 2]);
    b.push([26.5, 0, 24.9, 7, 8.5, .2, 'post', 2], [27, 0, 24.95, 6, 8, .2, stage === 'pairs' ? 'gap' : 'door', 2]);
    if (stage === 'pairs') b.push([26, 0, 25.1, 8, .4, 6, 'deck', 2]);
  }
  // set dressing — never inside a zone or a part's footprint (keep-out = hull + apron)
  const KO = [-182, -54, 184, 72], inKO = (x, z) => x > KO[0] && x < KO[2] && z > KO[1] && z < KO[3], wet = (x, z) => segDist(x, z, STREAM) < 9;
  const tree = (x, z, h, kind) => {
    put([[-.6, 0, -.6, 1.2, h * .3, 1.2, 'trunk']], x, z);
    if (kind) for (let i = 0; i < 3; i++) { const rr = (3.4 - i * 1) * h / 12; put([[-rr, h * .22 + i * h * .25, -rr, rr * 2, h * .3, rr * 2, ['leafD', 'leaf', 'leafL'][i]]], x, z); }
    else { const rr = h * .3; put([[-rr, h * .3, -rr, rr * 2, h * .42, rr * 2, 'leafB'], [-rr * .62, h * .72, -rr * .62, rr * 1.24, h * .26, rr * 1.24, 'leafBL'], [rr * .5, h * .36, -rr * .5, rr * .9, h * .3, rr * .9, 'leafB']], x, z); }
  };
  for (let n = 0, tries = 0; n < 64 && tries < 4000; tries++) {
    const back = r() < .6, x = ISL[0] + r() * (ISL[2] - ISL[0]), z = back ? ISL[1] + r() * 44 : ISL[1] + r() * (ISL[3] - ISL[1]);
    if (inKO(x, z) || coast(x, z) > -7 || wet(x, z)) continue;
    tree(x, z, 9 + r() * 8, r() < .55); n++;
  }
  for (let n = 0, tries = 0; n < 46 && tries < 3000; tries++) {
    const x = ISL[0] + r() * (ISL[2] - ISL[0]), z = ISL[1] + r() * (ISL[3] - ISL[1]), s = 1 + r() * 1.4;
    if ((x > -152 && x < 152 && z > -27 && z < 62) || coast(x, z) > -4 || wet(x, z)) continue;
    put([[-s, 0, -s, s * 2, s * 1.1, s * 2, 'bush'], [-s * .5, s * 1.1, -s * .5, s, s * .5, s, 'bushL']], x, z); n++;
  }
  for (let n = 0, tries = 0; n < 22 && tries < 2000; tries++) {
    const x = ISL[0] + r() * (ISL[2] - ISL[0]), z = ISL[1] + r() * (ISL[3] - ISL[1]), s = .8 + r() * 1.6;
    if ((x > -152 && x < 152 && z > -27 && z < 30) || coast(x, z) > -3) continue;
    put([[-s, 0, -s * .7, s * 2, s, s * 1.4, 'stone'], [-s * .3, s, -s * .4, s, s * .5, s * .8, 'stoneL']], x, z); n++;
  }
  for (let i = 0; i < 9; i++) put([[-.9, 0, -.9, 1.8, 1, 1.8, 'trunk'], [-.7, 1, -.7, 1.4, .15, 1.4, 'logEnd']], -168 + r() * 26, 36 + r() * 30);
  const pile = (x, z, n = 3) => { for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) put([[0, 0, 0, 12, 1.4, 1.4, 'log'], [12, .2, .2, .15, 1, 1, 'logEnd']], x, z + row * .8 + i * 1.6, 2, row * 1.4); };
  pile(-78, 34); pile(-60, 40, 4); pile(-44, 33); if (!done) { pile(-20, 36, 4); pile(4, 34); pile(64, 36); }
  for (const [x, z] of [[-30, 44], [-12, 46], [52, 34]]) put([[0, 0, 0, 2.2, 1.6, 1.6, 'wicker'], [.2, 1.6, .2, 1.8, .2, 1.2, 'deck']], x, z);
  for (const [x, z] of [[-92, 36], [16, 44]]) put([[0, 0, 0, .4, 1.6, 2.4, 'beam'], [3.6, 0, 0, .4, 1.6, 2.4, 'beam'], [-.6, 1.6, .7, 5.2, .5, 1, 'deck']], x, z);
  for (const [x, z] of [[126, 50], [140, 58], [154, 48]]) { for (let i = 0; i < 4; i++) put([[i * .9, i * 1.5, 0, 9 - i * 1.8, 1.5, 8, i % 2 ? 'tentB' : 'tent']], x, z); put([[3.2, 0, 8, 2.6, 4, .2, 'gap']], x, z); }
  put([[0, 0, 0, 2.4, .5, 2.4, 'stone'], [.5, .5, .5, 1.4, .6, 1.4, 'charcoal']], 142, 46); b.push([142.8, 1.1, 46.8, .8, 1, .8, 'fire', 5], [143, 2.1, 47, .4, .7, .4, 'flame', 5]); flames.push([143.2, 47.2]);
  if (stage !== 'finish') { put([[0, 0, 0, 2.6, 2, 2.6, 'iron'], [.3, 2, .3, 2, .3, 2, 'post']], -8, 36); b.push([-7.6, 0, 38.7, 1.8, .6, .6, 'fire', 5]); flames.push([-6.7, 38.7]); }
  const fence = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 4); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; b.push([x - .3, 0, z - .3, .6, 2.2, .6, 'beam', 2]); } const w = Math.abs(x1 - x0) || .3, d = Math.abs(z1 - z0) || .3; for (const y of [.8, 1.7]) b.push([Math.min(x0, x1), y, Math.min(z0, z1), w, .3, d, 'log', 2]); };
  if (stage === 'pairs') {
    fence(-132, 34, -100, 34); fence(-132, 58, -100, 58); fence(-132, 34, -132, 58); fence(-100, 34, -100, 44);
    for (let i = 0; i < 9; i++) put([[0, 0, 0, 2.6, 1.6, 1.8, 'hay'], [0, .7, -.02, 2.6, .2, 1.84, 'wicker']], 58 + (i % 3) * 3, 52 + Math.floor(i / 3) * 2.2, 2, 0);
    for (let i = 0; i < 6; i++) put([[0, 0, 0, 1.6, 2, 1.6, 'clay'], [.3, 2, .3, 1, .4, 1, 'post']], 40 + i * 2.4, 30 + (i % 2) * 1.2);
  }
  // figures: Noah's household of eight, and nothing more (Gen 7:13)
  const robes = ['robeBlue', 'robeRed', 'robeGreen', 'robeOchre', 'robeGrey', 'robeRed', 'robeBlue', 'robeGreen'], far = zoom < 2;
  const who = (i, x, z, o = {}) => put(far ? personFar(robes[i]) : person(robes[i], { beard: i === 0, staff: i === 0, cloth: i % 2 ? 'linen' : 'tentB', ...o }), x, z, 3);
  const spots = stage === 'floor' ? [[2, 36], [6, 37], [-58, 46], [-52, 37], [-24, 42], [22, 45], [60, 42], [138, 54]] : stage === 'pairs' ? [[36, 33], [39, 34.5], [22, 31], [24.5, 32.5], [44, 46], [47, 47], [134, 55], [148, 54]] : [[58, 40], [61, 41.5], [55, 43], [64, 44], [52, 39.5], [67, 40.5], [59, 46], [63, 37.5]];
  spots.forEach(([x, z], i) => who(i, x, z, { carry: stage === 'floor' && (i === 2 || i === 3) }));
  if (stage === 'pairs') {
    const queue = ['sheep', 'goat', 'ass', 'ox', 'camel', 'horse', 'elephant', 'giraffe']; let x = 42;
    for (const kind of queue) { const m = ANIMALS[kind](), L = Math.max(...m.map(v => v[0] + v[3])) * 2; x += L * .5 + 3.2; const w = kind === 'elephant' ? 2.4 : 1; put(m, x, 35.5 - w, 3); put(m, x + 1.2, 41 + w, 3); x += L * .5 + 2; }
    for (const [kind, x, z, q] of [['wolf', -112, 40, 1], ['wolf', -116, 43, 1], ['swine', -122, 50, 0], ['swine', -119, 53, 0], ['sheep', 96, 52, 2], ['sheep', 101, 55, 2], ['sheep', 92, 57, 1], ['goat', 108, 51, 2], ['ox', 84, 58, 2], ['ox', 112, 60, 2]]) put(turn(ANIMALS[kind](), q), x, z, 3);
    for (const [x, z, k] of [[-40, 10, 'wool'], [-36, 12, 'wool'], [70, -8, 'charcoal'], [74, -6, 'charcoal'], [118, 12, 'hide'], [121, 14, 'hide']]) put(ANIMALS.bird(k), x, z, 3, 30);
  }
  if (stage === 'finish') {
    put([[0, 0, 0, 5, 1.2, 5, 'stone'], [.4, 1.2, .4, 4.2, 1, 4.2, 'stoneL'], [1, 2.2, 1, 3, .5, 3, 'log']], 56, 30); b.push([57.4, 2.7, 31.4, 1.6, 1.2, 1.6, 'fire', 5], [57.9, 3.9, 31.9, .7, .9, .7, 'flame', 5]); flames.push([58.4, 32.4]);
    for (const [kind, x, z, q] of [['sheep', 16, 44, 1], ['sheep', 20, 47, 0], ['ox', -6, 52, 0], ['ox', -1, 56, 0], ['camel', -40, 42, 2], ['camel', -34, 46, 2], ['elephant', -78, 50, 0], ['elephant', -68, 57, 0], ['giraffe', 96, 62, 2], ['giraffe', 103, 58, 2], ['horse', 132, 40, 2], ['horse', 138, 44, 2], ['goat', 30, 56, 1], ['goat', 34, 58, 1], ['ass', -118, 38, 0], ['ass', -113, 41, 0], ['wolf', -150, 58, 0], ['wolf', -146, 61, 0]]) put(turn(ANIMALS[kind](), q), x, z, 3);
    for (const [x, z] of [[-90, -12], [-86, -10], [40, 6], [43, 8]]) put(ANIMALS.bird('wool'), x, z, 3, 30);
  }
  return { boxes: b, flames };
}

// ── camera: yaw 45°, elevation 30°, orthographic; zoom = texels per cubit ──
const S = Math.SQRT1_2, R = [S, 0, -S], U = [-S * .5, Math.sqrt(3) / 2, -S * .5], F = [-S * Math.sqrt(3) / 2, -.5, -S * Math.sqrt(3) / 2];
const SUN = [-S, S], RISE = Math.tan(28 * Math.PI / 180); // toward the sun: screen-left; shadows fall screen-right, 1.88 × height

function backdrop(px, py, W, H, hz, night, bow) {
  const sky = night ? ['#081a30', '#0c2440', '#143252', '#27425f', '#4d5068'] : ['#86c2ea', '#a2d2ee', '#bfe1ef', '#dcedde', '#f5e9c4'];
  const plain = night ? ['#33485a', '#2d4254', '#283c4e', '#24384a'] : ['#d6e2a4', '#c9da96', '#bdd28a', '#b3cb80'];
  const hillFar = night ? '#2b4560' : '#a8c7c4', hillNear = night ? '#254055' : '#8fb98a', line = night ? '#1c3447' : '#5f9a52';
  if (py >= hz) { const v = Math.min(.999, (py - hz) / (H * .42)) * (plain.length - 1), i = Math.floor(v); let c = hx(plain[Math.min(plain.length - 1, i + ((v - i - .25) / .5 > bayer(px, py) ? 1 : 0))]);
    const cx = Math.floor(px / 3), cy = Math.floor((py - hz) / 2); if (hash(cx, cy) > .93 + .06 * (py - hz) / H && (py - hz) < H * .3 && px % 3 < 2) c = hx(line).map((n, k) => n * .5 + c[k] * .5); return c; }
  const v = py / hz * (sky.length - 1), i = Math.floor(v); let c = hx(sky[Math.min(sky.length - 1, i + ((v - i - .3) / .4 > bayer(px, py) ? 1 : 0))]);
  if (night) { if (hash(px, py) > .9965 && py < hz * .8) c = hx('#f4f0df'); }
  else for (const [fx, fy, w] of [[.12, .3, 34], [.44, .16, 26], [.7, .42, 40], [.93, .22, 22]]) { const cxp = fx * W, cyp = fy * hz, dy = cyp - py; if (dy >= 0 && dy < 5 && Math.abs(px - cxp) < w * [1, .92, .62, .34, .16][dy] / 2 + (dy === 2 ? 0 : 0)) c = hx(dy === 0 ? '#e6efe9' : '#fdf8ea'); }
  const far = hz - (5 + 15 * fbm1(px / 58 + 3)), near = hz - (2 + 9 * fbm1(px / 26 + 11));
  if (bow && py < far) { const d = Math.hypot(px - bow[0], (py - bow[1]) * 1.05) - bow[2]; if (d >= 0 && d < 5 && (far - py > 6 || bayer(px, py) < (far - py) / 6)) c = hx(['#d9705e', '#edc346', '#8bb84c', '#56a3c4', '#76577c'][4 - Math.floor(d)]).map((n, k) => n * .62 + c[k] * .38); }
  if (py >= hz - 1 - Math.floor(hash(Math.floor(px / 2), 5) * 2.2)) return hx(line);
  if (py >= near) return hx(hillNear);
  if (py >= far) return hx(hillFar);
  return c;
}

function render({ name, W, H, zoom, target, cx, cy, stage, night = false, hz, bow }) {
  const { boxes, flames } = buildScene(stage, zoom), T = [target[0], 0, target[1]];
  // height map for the fixed sun (0.5-cubit cells)
  const HX0 = -280, HZ0 = -180, HW = 1120, HD = 720, hm = new Float32Array(HW * HD);
  for (const [x, y, z, w, h, d] of boxes) for (let iz = Math.max(0, Math.floor((z - HZ0) * 2)); iz < Math.min(HD, Math.ceil((z + d - HZ0) * 2)); iz++) for (let ix = Math.max(0, Math.floor((x - HX0) * 2)); ix < Math.min(HW, Math.ceil((x + w - HX0) * 2)); ix++) hm[iz * HW + ix] = Math.max(hm[iz * HW + ix], y + h);
  const shadowed = (x, y, z) => { for (let t = .6; t < 115; t += .5) { const ix = Math.floor((x + SUN[0] * t - HX0) * 2), iz = Math.floor((z + SUN[1] * t - HZ0) * 2); if (ix < 0 || iz < 0 || ix >= HW || iz >= HD) return false; if (hm[iz * HW + ix] > y + RISE * t + .06) return true; } return false; };
  const N = W * H, depth = new Float32Array(N).fill(1e6), bid = new Int32Array(N).fill(-2), face = new Uint8Array(N), origin = (px, py) => { const a = (px + .5 - cx) / zoom, c = (cy - py - .5) / zoom; return [T[0] + R[0] * a + U[0] * c, U[1] * c, T[2] + R[2] * a + U[2] * c]; };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const o = origin(px, py), t = 2 * o[1], gx = o[0] + F[0] * t, gz = o[2] + F[2] * t, d = coast(gx, gz); if (d <= 0 || d / 12 <= bayer(px, py)) { depth[py * W + px] = t; bid[py * W + px] = -1; } }
  boxes.forEach((bx, i) => {
    const [x, y, z, w, h, d] = bx; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let k = 0; k < 8; k++) { const p = [x + (k & 1 ? w : 0) - T[0], y + (k & 2 ? h : 0), z + (k & 4 ? d : 0) - T[2]], sx = (p[0] * R[0] + p[2] * R[2]) * zoom + cx, sy = cy - (p[0] * U[0] + p[1] * U[1] + p[2] * U[2]) * zoom; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    for (let py = Math.max(0, Math.floor(y0)); py <= Math.min(H - 1, Math.ceil(y1)); py++) for (let px = Math.max(0, Math.floor(x0)); px <= Math.min(W - 1, Math.ceil(x1)); px++) {
      const o = origin(px, py), tx = (x + w - o[0]) / F[0], ty = (y + h - o[1]) / F[1], tz = (z + d - o[2]) / F[2], te = Math.max(tx, ty, tz), tl = Math.min((x - o[0]) / F[0], (y - o[1]) / F[1], (z - o[2]) / F[2]);
      if (te <= tl && te < depth[py * W + px]) { depth[py * W + px] = te; bid[py * W + px] = i; face[py * W + px] = te === ty ? 0 : te === tz ? 1 : 2; }
    }
  });
  const rgb = new Float32Array(N * 3), cls = new Uint8Array(N), sh = new Uint8Array(N), wp = new Float32Array(N * 2), cs = zoom <= 1.5 ? 2 : zoom <= 4 ? 1 : .5;
  for (let i = 0; i < N; i++) { if (bid[i] === -2) continue; const px = i % W, py = (i / W) | 0, o = origin(px, py), t = depth[i], x = o[0] + F[0] * t, y = o[1] + F[1] * t, z = o[2] + F[2] * t; wp[i * 2] = x; wp[i * 2 + 1] = z; if (bid[i] === -1 || face[i] !== 2) sh[i] = shadowed(x, Math.max(0, y), z + (face[i] === 1 && bid[i] >= 0 ? .1 : 0)) ? 1 : 0; }
  for (let i = 0; i < N; i++) {
    const px = i % W, py = (i / W) | 0; let c;
    if (bid[i] === -2) { c = backdrop(px, py, W, H, hz, night, bow); cls[i] = 0; }
    else {
      let s = sh[i]; if (s && bayer(px, py) > .5) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && (bid[j] === -1) === (bid[i] === -1) && !sh[j] && bid[j] !== -2) { s = 0; break; }
      const x = wp[i * 2], z = wp[i * 2 + 1];
      if (bid[i] === -1) {
        cls[i] = 1; const gx = Math.floor(x / cs), gz = Math.floor(z / cs), h = hash(gx, gz), tone = h < .7 ? 0 : h < .92 ? 1 : 2, ds = segDist(x, z, STREAM) + (vnoise(x, z, 9) - .5) * 3;
        const dp = Math.min(...PATHS.map(p => segDist(x, z, p))) + (vnoise(x, z, 5) - .5) * 3, hull = Math.max(-152 - x, x - 152, -27 - z, z - 29) + (vnoise(x, z, 7) - .5) * 7;
        if (ds < 5.5) { const band = ds < 2 ? 0 : ds < 4 ? ((ds - 2) / 2 > bayer(px, py) ? 1 : 0) : ((ds - 4) / 1.5 > bayer(px, py) ? 2 : 1); c = hx(hash(gx * 3 + 1, gz + (ds < 4 ? 7 : 0)) > .965 ? G.sparkle : G.water[band]); cls[i] = 4; }
        else if (ds < 7) c = hx(G.bank);
        else if (dp < 2.6 || hull < 3 || (hull < 9 && (9 - hull) / 6 > bayer(px, py))) c = hx(hash(gx + 9, gz) > .97 ? G.pebble : G.path[tone]);
        else { const dry = vnoise(x, z, 34) > .6; c = hx((dry ? G.dry : G.grass)[tone]); const f = hash(Math.floor(x / (cs * .5)) + 31, Math.floor(z / (cs * .5))); if (f > .986) c = hx(G.tuft); else if (f < .004) c = hx(G.flowerW); else if (f < .0065) c = hx(G.flowerY); }
        if (s) c = mul(c, SHADOW);
      } else {
        const bx = boxes[bid[i]], ramp = RAMP[bx[6]]; cls[i] = bx[7];
        c = bx[7] === 5 ? ramp[3] : face[i] === 0 ? (s ? mul(ramp[3], SHADOW) : ramp[3]) : face[i] === 1 ? ramp[s ? 1 : 2] : ramp[1];
      }
    }
    rgb.set(c, i * 3);
  }
  // final pass: asymmetric depth edges on depth *discontinuities* only (second difference), figure ink outside the figure
  const out = new Float32Array(rgb), e = 3 / zoom, at = (px, py) => px < 0 || py < 0 || px >= W || py >= H ? -1 : py * W + px;
  for (let i = 0; i < N; i++) {
    const px = i % W, py = (i / W) | 0, ul = at(px - 1, py - 1), lr = at(px + 1, py + 1); if (ul < 0 || lr < 0) continue;
    if (cls[i] === 2) {
      const d = depth[i], a = depth[ul] - d, b = depth[lr] - d; let c = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
      if (a + b > e) { c = b >= a ? mul(c, cls[lr] === 1 || cls[lr] === 4 ? SIL : LRD) : c.map((n, k) => n * .7 + WARM[k] * .3); out.set(c, i * 3); }
    }
    if (cls[i] !== 3 && zoom >= 2) for (const [dx, dy] of zoom >= 3 ? [[-1, 0], [0, -1], [1, 0], [0, 1]] : [[-1, 0], [0, -1]]) { const j = at(px + dx, py + dy); if (j >= 0 && cls[j] === 3 && depth[j] < depth[i] + .5) { out.set(mul([rgb[j * 3], rgb[j * 3 + 1], rgb[j * 3 + 2]], INK), i * 3); break; } }
  }
  if (night) for (let i = 0; i < N; i++) { if (cls[i] === 0 || cls[i] === 5) continue; const px = i % W, py = (i / W) | 0; let lit = 0; for (const [fx, fz] of flames) { const d = Math.hypot(wp[i * 2] - fx, wp[i * 2 + 1] - fz) / 11; if (d < 1 && 1 - d > bayer(px, py) * .8) lit = d < .45 ? 2 : Math.max(lit, 1); }
    const tint = lit === 2 ? [1, .86, .62] : lit ? [.78, .68, .62] : [.46, .52, .78]; for (let k = 0; k < 3; k++) out[i * 3 + k] *= tint[k]; }
  const px8 = Buffer.alloc(N * 4); for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) px8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(out[i * 3 + k] * 255))); px8[i * 4 + 3] = 255; }
  const project = (x, y, z) => [Math.round(((x - T[0]) * R[0] + (z - T[2]) * R[2]) * zoom + cx), Math.round(cy - ((x - T[0]) * U[0] + y * U[1] + (z - T[2]) * U[2]) * zoom)];
  return { name, W, H, png: png(W, H, px8), boxes: boxes.length, anchors: { length: project(0, 0, 28), width: project(153, 0, 0), door: project(30, 4, 26), hullTop: project(0, 30, 0), family: project(60, 4, 42) } };
}
function png(w, h, rgba) {
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) raw[y * (w * 3 + 1) + 1 + x * 3 + k] = rgba[(y * w + x) * 4 + k];
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ── shots: internal size = what the engine renders on that device (LOOK-SPEC §4) ──
const SHOTS = [
  { name: 'phone', W: 293, H: 633, zoom: 1, target: [0, 6], cx: 146, cy: 412, stage: 'floor', hz: 150 },
  { name: 'phone-dark', W: 293, H: 633, zoom: 1, target: [0, 6], cx: 146, cy: 412, stage: 'floor', hz: 150, night: true },
  { name: 'land', W: 422, H: 195, zoom: 1, target: [0, 6], cx: 268, cy: 98, stage: 'floor', hz: 30 },
  { name: 'desktop', W: 480, H: 300, zoom: 3, target: [76, 36], cx: 300, cy: 196, stage: 'pairs', hz: 40 },
  { name: 'desktop-dark', W: 480, H: 300, zoom: 3, target: [76, 36], cx: 300, cy: 196, stage: 'pairs', hz: 40, night: true },
  { name: 'finish-desktop', W: 480, H: 300, zoom: 1.25, target: [0, 8], cx: 240, cy: 132, stage: 'finish', hz: 62, bow: [250, 96, 84] },
  { name: 'finish-phone', W: 293, H: 633, zoom: 1, target: [0, 8], cx: 146, cy: 236, stage: 'finish', hz: 120, bow: [150, 150, 96] },
];
const only = process.argv[2]; let css = '/* generated by scene-gen.mjs — target scene look as pixel art; do not edit */\n'; const anchors = {};
for (const shot of SHOTS) { if (only && !shot.name.startsWith(only)) continue; const t = Date.now(), r = render(shot); fs.writeFileSync(path.join(OUT, `scene-${r.name}.png`), r.png); anchors[r.name] = { internal: [r.W, r.H], boxes: r.boxes, ...r.anchors }; css += `.scene--${r.name}{background-image:url(data:image/png;base64,${r.png.toString('base64')})}\n`; console.log(r.name, `${r.W}x${r.H}`, r.boxes, 'boxes', (r.png.length / 1024).toFixed(0) + ' KiB', Date.now() - t, 'ms'); }
if (!only) { fs.writeFileSync(path.join(OUT, 'scenes.css'), css); fs.writeFileSync(path.join(OUT, 'anchors.json'), JSON.stringify(anchors, null, 1)); }

// ── icons: 24 px, 2 px round stroke, used as CSS masks so they take currentColor ──
const ICON = {
  home: 'M3 11l9-7 9 7M5.5 9.5V20h13V9.5M10 20v-6h4v6', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5',
  settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM8 14.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z', quests: 'M4 5h4v4H4zM4 15h4v4H4zM12 7h8M12 17h8M4.8 16.8l1.2 1.2 2.4-2.6',
  undo: 'M8 6L3 11l5 5M3 11h11a5 5 0 010 10h-3', build: 'M13.5 3.5l7 7-2.5 2.5-7-7zM12.5 8L4 16.5 7.5 20l8.5-8.5', learn: 'M12 6.5C10 5 7 4.5 4 4.5v14c3 0 6 .5 8 2 2-1.5 5-2 8-2v-14c-3 0-6 .5-8 2zM12 6.5v14',
  show: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z', look: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  rotl: 'M4 4.5V10h5.5M4.6 10A8 8 0 114 13.5', rotr: 'M20 4.5V10h-5.5M19.4 10A8 8 0 1020 13.5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', frame: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 10a2 2 0 100 4 2 2 0 000-4z',
  cutaway: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z', replay: 'M4.5 12a7.5 7.5 0 107.5-7.5H8M11 1.5l-3 3 3 3',
  walk: 'M6 21V4h12v17M3.5 21h17M14.5 12v1.5', again: 'M20 12a8 8 0 11-3-6.2M20 3.5V9h-5.5', rod: 'M3 15L15 3l6 6L9 21zM7.5 13.5l2 2M10.5 10.5l2 2M13.5 7.5l2 2', time: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4.5l3 2', roll: 'M6 15l6-6 6 6',
};
fs.writeFileSync(path.join(OUT, 'icons.css'), '/* generated by scene-gen.mjs — original 24 px stroke icons, used as masks (take currentColor) */\n.ico{display:inline-block;flex:none;width:24px;height:24px;background:currentColor;-webkit-mask:var(--i) center/contain no-repeat;mask:var(--i) center/contain no-repeat}\n' + Object.entries(ICON).map(([k, d]) => `.i-${k}{--i:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")}`).join('\n') + '\n');
