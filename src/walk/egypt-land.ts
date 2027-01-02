// The low land by the river: the silt of the fields between their banks, the river and the canal, and the flat country to the horizon. In the lean years the same
// land lies dry and cracked and the water is low. That the river ran low is only likely: Genesis speaks of the east wind (41:6) and of no harvest (45:6).
import * as THREE from 'three';
import { N, rnd } from './voyage-plan.ts';
import { canvasTexture, libraryMaterial } from './library/materials.ts';
import { water } from './babylon-surfaces.ts';
import { CAMP, canalZ, CANAL, CUT, dyke, ground, inFields, PEN, RIVER, riverE, roadZ, standing, TENTS_AT } from './egypt-plan.ts';

const ss = THREE.MathUtils.smoothstep;
/** 0 in good years, 1 in the famine: read by the soil, the far country and all that grows */
export const DRY = { value: 0 };
export const NEAR = { x0: -196, x1: 300, z: 122 } as const;
const NOISE = /* glsl */`float gh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float gn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); return mix(mix(gh(i), gh(i+vec2(1,0)), u.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), u.x), u.y); }`;
/** the far country: flat, patched with fields, paler and barer toward the east */
const country = (x: number, z: number) => { const r = Math.hypot(x, z); return -0.25 + ss(r, 900, 5000) * 9 * N(x * 0.0007, z * 0.0007, 21) + ss(x, 1200, 4800) * (26 + 20 * N(x * 0.0012, z * 0.0012, 22)); };
const land = (x: number, z: number) => { const k = Math.max(ss(x, NEAR.x1 - 24, NEAR.x1), 1 - ss(x, NEAR.x0, NEAR.x0 + 24), ss(Math.abs(z), NEAR.z - 14, NEAR.z)); return ground(x, z) * (1 - k) + country(x, z) * k; };

function farCountry(phone: boolean): THREE.Mesh {
  const na = phone ? 150 : 300, nr = phone ? 34 : 60, row = nr + 1, pos = new Float32Array((na + 1) * row * 3), idx: number[] = [], cx = 50;
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const a = i / na * 6.28319, r = 96 + 8900 * (j / nr) ** 2.7, x = cx + r * Math.cos(a), z = r * Math.sin(a), inner = x > NEAR.x0 + 1 && x < NEAR.x1 - 1 && Math.abs(z) < NEAR.z - 1 ? 7 : 0, k = i * row + j; pos.set([x, country(x, z) - inner, z], k * 3); if (i && j) { const p = k - row - 1, q = k - row, s = k - 1; idx.push(p, s, q, q, s, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); { const n = g.attributes.normal!; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
  const m = new THREE.MeshStandardMaterial({ name: 'The far country', roughness: 1 }); m.userData.noWear = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uDry = DRY; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vOwn; uniform float uDry; ${NOISE}`).replace('#include <map_fragment>', /* glsl */`{
      vec2 p = vOwn, q = p + 14.0 * vec2(gn(p * 0.006), gn(p * 0.006 + 9.0)); float fp = max(length(fwidth(p)), 0.01), a = gn(p * 0.0031), b = gn(p * 0.019 + 5.0);
      vec2 cell = vec2(58.0, 34.0), c = floor(q / cell), f = (0.5 - abs(fract(q / cell) - 0.5)) * cell; float id = gh(c), edge = 1.0 - smoothstep(1.2, 2.4 + fp, min(f.x, f.y));
      vec3 corn = mix(vec3(0.46, 0.34, 0.135), vec3(0.38, 0.30, 0.13), gh(c + 7.0)), green = mix(vec3(0.125, 0.165, 0.050), vec3(0.19, 0.21, 0.075), gh(c + 3.0)), soil = vec3(0.23, 0.165, 0.105), good = id < 0.48 ? corn : id < 0.86 ? green : soil; good = mix(good, vec3(0.155, 0.160, 0.070), 0.75 * edge * smoothstep(40.0, 8.0, fp));
      vec3 dust = mix(vec3(0.42, 0.325, 0.215), vec3(0.34, 0.26, 0.17), id * 0.6 + 0.4 * b), sand = vec3(0.56, 0.435, 0.29) * (0.88 + 0.24 * a);
      float east = smoothstep(700.0, 2600.0, p.x + 900.0 * (a - 0.5)); good = mix(good, sand, max(east, 0.5 * smoothstep(0.62, 0.8, a))); vec3 col = mix(good, mix(dust, sand, 0.35 + 0.5 * east), 0.94 * uDry);
      diffuseColor.rgb *= col * (0.82 + 0.34 * b); }`);
  }; m.customProgramCacheKey = () => 'egypt-far';
  const o = new THREE.Mesh(g, m); o.name = 'The flat country beside the river (illustrative)'; o.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; return o;
}
/** the edge of the land, seen far off: palms and sycamore figs standing in lines along the banks, drawn once as an outline */
function treeLines(phone: boolean): THREE.Mesh {
  const W = phone ? 1024 : 2048, tex = canvasTexture(W, (c, s) => { c.clearRect(0, 0, s, s); const H = s / 8;
    for (let row = 0; row < 8; row++) { const y0 = (row + 1) * H; for (let i = 0; i < 150; i++) { const k = i + row * 200, x = s * rnd(k, 501), q = rnd(k, 502), tone = `hsl(${72 + 18 * rnd(k, 503)},${16 + 9 * rnd(k, 504)}%,${18 + 9 * rnd(k, 505)}%)`; c.fillStyle = tone; c.strokeStyle = tone;
      for (const X of [x, x - s, x + s]) if (q < 0.5) { const h = H * (0.40 + 0.34 * rnd(k, 506)), r = H * 0.15; c.lineWidth = H * 0.022; c.beginPath(); c.moveTo(X, y0); c.quadraticCurveTo(X + H * 0.03 * (q - 0.25) * 8, y0 - h / 2, X + H * 0.05 * (q - 0.25) * 4, y0 - h); c.stroke(); const px = X + H * 0.05 * (q - 0.25) * 4, py = y0 - h; c.lineWidth = H * 0.032; for (let l = 0; l < 11; l++) { const a = -0.35 + l / 10 * 3.84; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(a) * r * 0.7, py - Math.sin(a) * r * 0.9 - r * 0.15, px + Math.cos(a) * r * 1.25, py - Math.sin(a) * r * 0.55 + r * 0.25); c.stroke(); } }
      else { const r = H * (0.09 + 0.13 * rnd(k, 507)); for (let l = 0; l < 7; l++) { c.beginPath(); c.ellipse(X + r * 2.1 * (rnd(k * 9 + l, 508) - 0.5), y0 - r * (0.35 + 0.95 * rnd(k * 9 + l, 509)), r * 0.72, r * 0.55, 0, 0, 7); c.fill(); } } }
      c.fillRect(0, y0 - H * 0.045, s, H * 0.045); } });
  tex.wrapS = THREE.RepeatWrapping; const pos: number[] = [], uv: number[] = [], idx: number[] = [], tone: number[] = [];
  const line = (pts: [number, number][], high: number, row: number, pale: number) => { let run = rnd(row, 510) * 900; pts.forEach(([x, z], i) => { if (i) run += Math.hypot(x - pts[i - 1]![0], z - pts[i - 1]![1]); const y = country(x, z) - 0.4, u = run / (high * 8), end = ss(Math.min(i, pts.length - 1 - i), -1, 4); for (const t of [0, 1]) { pos.push(x, y + t * high * end, z); uv.push(u, 1 - (row % 8 + 1) / 8 + 0.004 + t / 8 * 0.94); tone.push(pale, pale, pale); } if (i) { const b = pos.length / 3 - 4; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }); };
  const arc = (r: number, a0: number, a1: number, wob: number, k: number): [number, number][] => Array.from({ length: 26 }, (_, i) => { const a = a0 + (a1 - a0) * i / 25, q = r + wob * N(a * 5, k, 23); return [50 + q * Math.cos(a), q * Math.sin(a)]; });
  let n = 0; for (const [r, high, pale] of [[250, 13, 0.78], [340, 14, 0.86], [470, 14, 0.94], [680, 15, 1.02], [980, 16, 1.1], [1500, 18, 1.2], [2300, 20, 1.3]] as const) for (let s = 0; s < 6; s++) { const a = s / 6 * 6.283 + rnd(n, 511), long = 0.55 + 0.42 * rnd(n, 512), pts = arc(r * (0.94 + 0.16 * rnd(n, 513)), a, a + long, r * 0.16, n); n++; if (pts.some(([x, z]) => x > NEAR.x0 + 2 && x < NEAR.x1 - 2 && Math.abs(z) < NEAR.z - 2 || x < -40 && x > -170 && Math.abs(z) > 60) || rnd(n, 514) < (pts[12]![0] > 500 ? 0.55 : 0.04)) { const cut = pts.filter(([x, z]) => !(x > NEAR.x0 - 6 && x < NEAR.x1 + 6 && Math.abs(z) < NEAR.z + 6 || x < -44 && x > -166)); if (pts[12]![0] > 500) continue; let run: [number, number][] = []; for (const q of cut) { if (run.length && Math.hypot(q[0] - run.at(-1)![0], q[1] - run.at(-1)![1]) > r * 0.12) { if (run.length > 1) line(run, high, n, pale); run = []; } run.push(q); } if (run.length > 1) line(run, high, n, pale); continue; } line(pts, high, n, pale); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ name: 'Lines of trees far off', map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, vertexColors: true }); m.userData.noWear = true; const o = new THREE.Mesh(g, m); o.name = 'Lines of trees far off (illustrative)'; o.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; return o;
}

export function buildLand(phone: boolean) {
  const all = new THREE.Group(); all.name = 'The land by the river';
  // ── the near ground: closer where a bank or a shore has to be drawn ──
  const fine = phone ? 1.02 : 0.62, xs: number[] = [], zs: number[] = [];
  for (let x = NEAR.x0; x < NEAR.x1;) { xs.push(x); x += x < -160 ? 4 : x < -148 ? 1.6 : x < -74 ? 8 : x < -44 ? fine * 0.9 : x < 9 ? fine : x < 80 ? (phone ? 3 : 1.7) : x < 150 ? (phone ? 4 : 2.6) : x < 262 ? (phone ? 1.7 : 1.05) : 4; } xs.push(NEAR.x1);
  for (let z = -NEAR.z; z < NEAR.z;) { zs.push(z); const a = Math.abs(z); z += a > 84 ? 3 : z > 34 && z < 84 ? fine : z > -68 ? fine * 1.15 : 2; } zs.push(NEAR.z);
  const pos: number[] = [], col: number[] = [], dry: number[] = [], idx: number[] = [], c = new THREE.Color(), C = (q: string) => new THREE.Color(q), silt = C('#8a7154'), path = C('#cdb48c'), yard = C('#bb9f78'), corn = C('#b8985a'), stub = C('#cfae66'), till = C('#6f563e'), grass = C('#7d8c42'), lush = C('#5f7a30'), wet = C('#5b4a35'), dung = C('#8b7455'), R = zs.length;
  xs.forEach((x, i) => zs.forEach((z, j) => {
    const n = N(x * 0.13, z * 0.13) * 0.8 + N(x * 1.3, z * 1.3) * 0.26, d = x - riverE(z), w = -d - RIVER.wide, bank = Math.max(d, w), canal = x > riverE(z) ? Math.abs(z - canalZ(x)) + 9 * ss(x, CANAL.x1 - 6, CANAL.x1 + 8) : 99, e = dyke(x, z); let g = 0;
    c.copy(silt).lerp(grass, 0.45 + 0.4 * ss(N(x * 0.05, z * 0.05, 31) + n * 0.3, -0.3, 0.4)); g = 0.8;
    if (inFields(x, z)) { c.copy(e < 0.7 ? grass : standing(x, z) ? corn : till); g = 1; if (x > CUT.x0 - 0.5 && x < CUT.x1 + 0.5 && z > CUT.z0 - 0.5 && z < CUT.z1 + 0.5 && e > 0.6) c.copy(stub); if (e < 1.1) c.lerp(path, 0.5 * ss(n, -0.3, 0.4)); }
    const goshen = ss(x, 140, 165) * (1 - ss(x, 258, 280)) * ss(z, -70, -50); if (goshen > 0) { c.lerp(grass, 0.5 * goshen).lerp(lush, goshen * 0.75 * ss(N(x * 0.045, z * 0.045, 32) + n * 0.3, -0.25, 0.35)); g = g * (1 - goshen) + 0.62 * goshen; }
    c.lerp(lush, 0.85 * (1 - ss(canal, 7.5, 15 + 3 * n))); c.lerp(lush, 0.75 * (1 - ss(bank, 8, 16 + 4 * n)) * +(bank > 0));
    const town = ss(-Math.max(8.5 - x, x - 77, -62 - z, z - 34) + 2 * n, -2, 2); c.lerp(yard, town * 0.94); g *= 1 - town;
    const trod = (r: number, a: number, b: number, s = 2.2) => 1 - ss(Math.hypot(x - a, z - b) + 1.5 * n, r, r + s), way = Math.max(x > 62 ? 1 - ss(Math.abs(z - roadZ(x)), 1.1, 2.6 + n) : 0, x > 4.5 && x < 12 ? 1 - ss(Math.abs(z - 4), 1.6, 3.4 + n) : 0, x > 5 && x < 9 ? 1 : 0, x > -46 && x < 6 ? 1 - ss(Math.abs(z - 0) + 0.4 * n, 0.5, 1.1) : 0); c.lerp(path, way * 0.85); g *= 1 - 0.7 * way;
    let camp = Math.max(trod(9, CAMP.x + 2, CAMP.z - 5, 9) * 0.8, trod(PEN.r, PEN.x, PEN.z)); for (const t of TENTS_AT) camp = Math.max(camp, trod(3.6, t[0], t[1], 2.5) * 0.9); c.lerp(dung, 0.75 * camp); g *= 1 - 0.6 * camp;
    c.lerp(wet, Math.max(1 - ss(bank, 1, 5 + n), 1 - ss(canal, 4.4, 6.2 + 0.6 * n)) * 0.9);
    c.multiplyScalar(0.95 + n * 0.26); pos.push(x, land(x, z), z); col.push(c.r, c.g, c.b); dry.push(g); if (i && j) { const a = (i - 1) * R + j - 1; idx.push(a, a + 1, a + R, a + 1, a + R + 1, a + R); }
  }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('sown', new THREE.Float32BufferAttribute(dry, 1)); g.setIndex(idx); g.computeVertexNormals();
  const soil = libraryMaterial('desert-ground', { tile: 2.9, albedo: '#ab9a82', roughness: [0.9, 1], normalScale: 0.75, name: 'River silt' }); soil.vertexColors = true; soil.userData.noWear = true; const own = soil.onBeforeCompile;
  soil.onBeforeCompile = (s, r) => {
    own.call(soil, s, r); s.uniforms.uDry = DRY; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sown; varying float vSown; varying vec3 earthP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nearthP = position; vSown = sown;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 earthP; varying float vSown; uniform float uDry; ${NOISE}
      // the edge of the nearest clod where mud has dried and split
      float crack(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 r = o + vec2(gh(i + o), gh(i + o + 17.0)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { vec2 e = earthP.xz; float a = gn(e * 1.1 + 3.0), b = gn(e * 4.7 + 9.0), fp = length(fwidth(e)), dr = uDry * clamp(vSown * 1.25, 0.0, 1.0);
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 dust = vec3(0.60, 0.455, 0.305) * (0.35 + 1.15 * lum); diffuseColor.rgb = mix(diffuseColor.rgb, dust, 0.93 * dr);
        diffuseColor.rgb *= 0.84 + 0.20 * a + 0.14 * b; diffuseColor.rgb *= 1.0 + 0.20 * (gh(floor(e * 110.0)) - 0.5) * smoothstep(0.012, 0.003, fp);
        // the silt split into plates: wherever water stood and went, and over all the fields in the lean years
        float low = smoothstep(-0.55, -1.0, earthP.y), k = max(dr * smoothstep(0.25, 0.6, 0.75 * gn(e * 0.13 + 2.0) + 0.35 * vSown), low * (0.35 + 0.65 * uDry)) * smoothstep(0.20, 0.03, fp); if (k > 0.01) { float cr = 1.0 - smoothstep(0.03, 0.10 + fp * 2.0, crack(e * 4.1 + 0.3 * b)); diffuseColor.rgb *= 1.0 - 0.42 * k * cr; } }`);
  }; soil.customProgramCacheKey = () => 'egypt-soil';
  const earth = new THREE.Mesh(g, soil); earth.name = 'The ground by the river'; earth.receiveShadow = true; earth.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; all.add(earth, farCountry(phone), treeLines(phone));

  // ── the water of the river and of the canal: one sheet each, raised and lowered with the years ──
  const wet1 = water(), strip = (pts: [number, number, number, number][], name: string) => { const p: number[] = [], uv: number[] = [], ix: number[] = [], K = 4; let run = 0; pts.forEach(([x, z, half, y], i) => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) run += Math.hypot(x - pts[i - 1]![0], z - pts[i - 1]![1]); for (let k = 0; k <= K; k++) { const q = k / K * 2 - 1; p.push(x + nx * q * half, y, z + nz * q * half); uv.push(run, q); if (i && k) { const t = i * (K + 1) + k; ix.push(t - K - 2, t - 1, t, t - K - 2, t, t - K - 1); } } });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); if (q.attributes.normal!.getY(0) < 0) { q.setIndex(ix.map((_, i) => ix[i - i % 3 + [0, 2, 1][i % 3]!]!)); q.computeVertexNormals(); }
    const m = new THREE.Mesh(q, wet1.material); m.name = name; m.receiveShadow = true; m.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true, noWear: true }; all.add(m); return m; };
  // far off, where the ground is drawn without a bed, the river lies just above it. It flows north: uv runs from south to north
  const river = strip(Array.from({ length: 29 }, (_, i) => { const z = 108 - i * 7.7; return [riverE(z) - RIVER.wide / 2, z, RIVER.wide / 2 + 9, 0]; }), 'The river');
  for (const side of [1, -1]) strip(Array.from({ length: 24 }, (_, i) => { const k = (side > 0 ? 23 - i : i) / 23, z = side * (95 + 30 * k + 2900 * k ** 2.4); return [riverE(z) - RIVER.wide / 2 + 260 * N(z * 0.0011, 3, 24) * ss(Math.abs(z), 200, 1200), z, RIVER.wide / 2 + 5 * (1 - ss(Math.abs(z), 110, 150)), -1.6 + 1.75 * ss(Math.abs(z), 97, 116)]; }), 'The river farther on');
  const canal = strip(Array.from({ length: 82 }, (_, i) => { const x = -60 + i * 4; return [Math.min(x, CANAL.x1), canalZ(x), CANAL.half + 1.6, 0]; }), 'The canal');
  return { land: all, time: wet1.time, set(level: number) { river.position.y = level; canal.position.y = Math.max(level, -1.95); } };
}
