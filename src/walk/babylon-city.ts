// The way, the great gate, the palace with its courts and throne room, Daniel's house and the streets round it. What comes from the dig and what is
// ours is said in babylon-plan.ts. No picture or figure of a god stands anywhere here, and no temple; the beasts on the gate are the ones that were dug up.
import * as THREE from 'three';
import { buildBeasts, type Beast, type BeastSpot } from './babylon-beasts.ts';
import { archFace, Bands, battlements, box, carve, face, Faces, lid, solid, vault } from './babylon-kit.ts';
import { CITY_WALL, DOORS, EAST_COURT, GATE, HALL, HOUSE, MAIN_COURT, NICHE, PALACE, PASSAGES, rnd, STAIR, WAY, type Rect } from './babylon-plan.ts';
import { brick, rosettes, stems } from './babylon-surfaces.ts';
import { earthMaterial } from './jericho-surfaces.ts';
import { libraryMaterial } from './library/materials.ts';

export function buildCity(o: { phone: boolean }) {
  const { phone } = o, group = new THREE.Group(), solids: THREE.Box3[] = [], platforms: THREE.Box3[] = []; group.name = 'Babylon';
  const blue = brick('glaze', { name: 'Blue glazed brick' }), baked = brick('baked', { name: 'Baked brick' }), court = brick('white', { name: 'Palace plaster', color: '#cdb892' }), hallWhite = brick('white', { name: 'Interior white plaster', color: '#e4dccb' });
  const slabs = brick('slabs', { name: 'Slabs of the way' }), tiles = brick('floor', { name: 'Interior floor tiles' }), courtTiles = brick('floor', { name: 'Court tiles' }), mud = earthMaterial('plaster', { name: 'House plaster of Babylon', color: '#b89a72' });
  const cedar = libraryMaterial('cedar-wood', { tile: 1.1, albedo: '#6d4529', roughness: [0.55, 0.8], name: 'Interior cedar' }), wood = libraryMaterial('weathered-timber', { tile: 0.9, albedo: '#6d5038', roughness: [0.75, 0.95], name: 'Babylon timber' }), dark = new THREE.MeshStandardMaterial({ name: 'Shade of an opening', color: '#1b1510', roughness: 1 });
  const rose = rosettes(phone), bands = new Bands(), glaze = new Faces(), plain = new Faces(), beasts: BeastSpot[] = [], lions: BeastSpot[] = [];
  const add = (f: Faces, m: THREE.Material, name: string) => { if (f.empty) return null; const q = f.build(m, name); group.add(q); return q; };

  // ── the way: its paving, its walls, the lions ───────────────────────────────────────────────────────────────────────────────────
  { const f = new Faces(); for (let z = WAY.north; z < 262; z += 26) lid(f, [z < 46 ? -WAY.half - 0.1 : -14, z < 46 ? WAY.half + 0.1 : 12.4, z, Math.min(262, z + 26)], 0.05); add(f, slabs, 'The paved way')!.castShadow = false; }
  for (const s of [-1, 1]) {
    const r: Rect = s > 0 ? [WAY.half, WAY.half + WAY.thick, WAY.north, 0] : [-WAY.half - WAY.thick, -WAY.half, WAY.north, 0], inner = s > 0 ? 'w' : 'e';
    box(plain, r, -0.6, WAY.high); solids.push(solid(r, -1, WAY.high));
    // a blue band carries the lions, a line of rosettes under it and one over it
    face(glaze, inner, s * (WAY.half - 0.03), WAY.north + 2, -0.2, 0.92, 2.82); bands.run(inner, s * (WAY.half - 0.03), WAY.north + 2, -0.2, 0.60, 0.32); bands.run(inner, s * (WAY.half - 0.03), WAY.north + 2, -0.2, 2.82, 0.32);
    for (let z = -4, i = 0; z > WAY.north + 4; z -= 2.92, i++) lions.push({ beast: 'lion', x: s * (WAY.half - 0.03), y: 1.02, z, face: s > 0 ? -Math.PI / 2 : Math.PI / 2, size: 2.35, right: s < 0, tint: i % 2 ? 1 : 0 });
    // turrets on the outer half of the wall, every 24 m
    for (let z = WAY.north + 4; z < -10; z += 24) { const t: Rect = s > 0 ? [WAY.half + 2.2, WAY.half + WAY.thick + 1.2, z, z + 7] : [-WAY.half - WAY.thick - 1.2, -WAY.half - 2.2, z, z + 7]; box(plain, t, -0.6, WAY.high + 2.6); }
  }

  // ── the gate ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  const PITCH = 1.46, F = GATE.front, B = GATE.back, G = GATE.open, size = 1.78;
  /** rows of beasts on one face, dragons and bulls turn about, all of a row going one way */
  const rows = (x: number, z: number, along: 'x' | 'z', u0: number, u1: number, facing: number, right: boolean, y0: number, n: number, pitch = PITCH) => {
    const m = Math.max(1, Math.floor((u1 - u0) / 1.95)), step = (u1 - u0) / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = u0 + (j + 0.5) * step; beasts.push({ beast: (i % 2 ? 'bull' : 'dragon') as Beast, x: along === 'x' ? u : x, y: y0 + i * pitch, z: along === 'x' ? z : u, face: facing, size, right, tint: (i >> 1) % 2 ? -1 : 0 }); }
  };
  const S = 0, NN = Math.PI, E = Math.PI / 2, W = -Math.PI / 2; void S;
  const house = (g: typeof F | typeof B, body: number, half: number, count: number) => {
    const { z0, z1, tower, out, high, arch } = g, t0 = G + 0.9;
    archFace(glaze, 'n', z0, half, body, G, arch); archFace(glaze, 's', z1, half, body, G, arch); vault(glaze, z0, z1, G, arch); lid(glaze, [-half, half, z0, z1], body);
    face(glaze, 'e', half, z0, z1, -0.6, body); face(glaze, 'w', -half, z0, z1, -0.6, body);
    solids.push(solid([-half, -G, z0, z1], -1, body), solid([G, half, z0, z1], -1, body));
    for (const s of [-1, 1]) {
      const r: Rect = s > 0 ? [t0, tower, z0 - out, z0 + 5.5] : [-tower, -t0, z0 - out, z0 + 5.5]; box(glaze, r, -0.6, high); solids.push(solid(r, -1, high));
      rows(0, z0 - out, 'x', r[0] + 0.15, r[1] - 0.15, NN, s > 0, 1.55, count); rows(r[0], 0, 'z', z0 - out, z0, W, false, 1.55, count); rows(r[1], 0, 'z', z0 - out, z0, E, true, 1.55, count);
      if (half - tower > 1.7) rows(0, z0, 'x', s > 0 ? tower : -half, s > 0 ? half : -tower, NN, s > 0, 1.55, Math.min(count, Math.floor((body - 3) / PITCH)));
      const top = 1.55 + count * PITCH + 0.1; for (const y of [0.95, top, high - 0.75]) { bands.run('n', z0 - out, r[0], r[1], y, 0.42); bands.run('w', r[0], r[2], y > body ? r[3] : z0, y, 0.42); bands.run('e', r[1], r[2], y > body ? r[3] : z0, y, 0.42); }
      if (half > tower) for (const y of [0.95, body - 0.75]) bands.run('n', z0, s > 0 ? tower : -half, s > 0 ? half : -tower, y, 0.42);
      // in the passage they come out to meet whoever goes in
      rows(s * G, 0, 'z', z0 + 0.6, z1 - 0.6, s > 0 ? W : E, s < 0, 1.55, 3); bands.run(s > 0 ? 'w' : 'e', s * G, z0, z1, 0.95, 0.42); bands.run(s > 0 ? 'w' : 'e', s * G, z0, z1, 5.95 - (g === F ? 0.62 : 0), 0.42);
    }
    // round the arch: a band of rosettes laid stone by stone
    const f = new Faces(), k = 20, R0 = G + 0.06, R1 = G + 0.62, sp = arch - G; for (let i = 0; i < k; i++) { const a = Math.PI * i / k, b = Math.PI * (i + 1) / k, p = (r: number, q: number): [number, number, number] => [Math.cos(q) * r, sp + Math.sin(q) * r, z0 - 0.02]; f.quad(p(R0, b), p(R0, a), p(R1, a), p(R1, b), [[i * 0.75 + 0.75, 0], [i * 0.75, 0], [i * 0.75, 1], [i * 0.75 + 0.75, 1]]); }
    const ring = f.build(rose, 'Rosettes round the arch'); ring.castShadow = false; ring.userData.noCast = true; group.add(ring);
  };
  house(F, 11.6, 10, 6); house(B, 15.4, 17, 9);
  // the open court between the two
  for (const s of [-1, 1]) {
    const r: Rect = s > 0 ? [8, 17, 8, 22] : [-17, -8, 8, 22]; box(glaze, r, -0.6, 11.6, s > 0 ? 'wet' : 'ewt'); solids.push(solid(r, -1, 11.6)); rows(s * 8, 0, 'z', 8.4, 18.6, s > 0 ? W : E, s < 0, 1.55, 6); bands.run(s > 0 ? 'w' : 'e', s * 8, 8, 22, 0.95, 0.42); bands.run(s > 0 ? 'w' : 'e', s * 8, 8, 22, 10.85, 0.42);
    box(glaze, s > 0 ? [10, 17, 0, 8] : [-17, -10, 0, 8], -0.6, 11.6); solids.push(solid(s > 0 ? [10, 17, 0, 8] : [-17, -10, 0, 8], -1, 11.6));
    // the leaves of the doors stand open against the passage
    for (const [z, h] of [[F.z1 + 0.2, F.arch - G], [B.z0 + 6, B.arch - G - 0.3]] as const) { const d = new Faces(); if (z > 10) { d.block(s * (G - 0.09), 0.06, z + 1.1, 0.14, h, 2.1, 0, { r: 0.02 }); for (const y of [0.7, 2.6, 4.6]) d.block(s * (G - 0.18), y, z + 1.1, 0.05, 0.28, 2.1, 0, { r: 0.01, bottom: true }); add(d, cedar, 'Leaf of the gate'); } }
  }
  add(glaze, blue, 'The great gate (height estimated)');
  const lines: [number, number, number, number, number][] = [];
  const crown = (r: Rect, y: number) => { const e = 0.28; lines.push([r[0], r[2] + e, r[1], r[2] + e, y], [r[0], r[3] - e, r[1], r[3] - e, y], [r[0] + e, r[2] + 1.4, r[0] + e, r[3] - 1.4, y], [r[1] - e, r[2] + 1.4, r[1] - e, r[3] - 1.4, y]); };
  for (const s of [-1, 1]) { for (const g of [F, B]) crown(s > 0 ? [G + 0.9, g.tower, g.z0 - g.out, g.z0 + 5.5] : [-g.tower, -G - 0.9, g.z0 - g.out, g.z0 + 5.5], g.high); lines.push([s > 0 ? 10.4 : -17, B.z0 + 0.3, s > 0 ? 17 : -10.4, B.z0 + 0.3, 15.4], [s * 8.3, 8, s * 8.3, 19, 11.6], [s > 0 ? 7.7 : -17, 0.3, s > 0 ? 17 : -7.7, 0.3, 11.6]); }
  lines.push([-17, B.z1 - 0.3, 17, B.z1 - 0.3, 15.4]);
  group.add(battlements('Battlements of the gate', lines, blue)); lines.length = 0;

  // ── the wall of the city, with a tower every 21 m ─────────────────────────────────────────────────────────────────────────────
  for (const [x0, x1] of [[17, 400], [-290, -17]] as const) {
    const r: Rect = [x0, x1, CITY_WALL.z0, CITY_WALL.z1]; box(plain, r, -0.6, CITY_WALL.high); solids.push(solid(r, -1, CITY_WALL.high)); lines.push([x0, CITY_WALL.z0 + 0.3, x1, CITY_WALL.z0 + 0.3, CITY_WALL.high]);
    for (let x = x0 + 9; x < x1 - 8; x += 21) { const t: Rect = [x, x + 7.2, CITY_WALL.z0 - 2.6, CITY_WALL.z1 + 0.8]; box(plain, t, -0.6, CITY_WALL.high + 3); lines.push([t[0], t[2] + 0.3, t[1], t[2] + 0.3, CITY_WALL.high + 3], [t[0] + 0.3, t[2] + 1, t[0] + 0.3, t[3] - 1, CITY_WALL.high + 3], [t[1] - 0.3, t[2] + 1, t[1] - 0.3, t[3] - 1, CITY_WALL.high + 3]); }
  }
  for (const s of [-1, 1]) lines.push([s * (WAY.half + 0.3), WAY.north, s * (WAY.half + 0.3), -0.5, WAY.high]);
  // along the river
  { const r: Rect = [-290, -283.5, CITY_WALL.z1, 270]; box(plain, r, -0.6, CITY_WALL.high); solids.push(solid(r, -1, CITY_WALL.high)); }

  // ── the palace ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const pal = new Faces(), P: Rect = [PALACE.x0, PALACE.x1, PALACE.z0, PALACE.z1], HH = 9.4;
  carve(pal, P, PALACE.high, [{ r: EAST_COURT }, { r: MAIN_COURT }, { r: HALL, from: HH }, ...PASSAGES.map((p) => ({ r: p.r, from: p.high })), { r: NICHE, from: 6.4 }], solids);
  // stepped buttresses, as every great wall there had
  const free = (dir: string, u: number) => !PASSAGES.some((p) => (dir === 'x' ? u > p.r[0] - 2.6 && u < p.r[1] + 2.6 : u > p.r[2] - 2.6 && u < p.r[3] + 2.6));
  const ribs = (dir: 'n' | 's' | 'e' | 'w', at: number, u0: number, u1: number, h = PALACE.high) => { for (let u = u0 + 2.2; u < u1 - 1.4; u += 4.4) { if (!free(dir === 'n' || dir === 's' ? 'x' : 'z', u)) continue; for (const [w, d] of [[2.2, 0.24], [1.2, 0.46]] as const) { const out = dir === 's' || dir === 'e' ? d : -d, a = Math.min(at, at + out), b = Math.max(at, at + out); box(pal, dir === 'n' || dir === 's' ? [u - w / 2, u + w / 2, a, b] : [a, b, u - w / 2, u + w / 2], -0.6, h - 0.5); } } };
  ribs('e', PALACE.x1, PALACE.z0, PALACE.z1); ribs('n', PALACE.z0, PALACE.x0, PALACE.x1);
  for (const c of [EAST_COURT, MAIN_COURT]) { ribs('e', c[0], c[2], c[3]); ribs('w', c[1], c[2], c[3]); ribs('s', c[2], c[0], c[1]); if (c === EAST_COURT) ribs('n', c[3], c[0], c[1]); crown([c[0] - 0.56, c[1] + 0.56, c[2] - 0.56, c[3] + 0.56], PALACE.high); }
  // rooms and stair-heads that stand above the roofs
  for (let i = 0; i < 26; i++) { const x = PALACE.x0 + 6 + rnd(i, 3) * 168, z = PALACE.z0 + 5 + rnd(i, 4) * 142, w = 5 + 7 * rnd(i, 5), d = 5 + 6 * rnd(i, 6), clash = [EAST_COURT, MAIN_COURT, HALL].some((r) => x + w > r[0] - 3 && x < r[1] + 3 && z + d > r[2] - 3 && z < r[3] + 3) || x + w > PALACE.x1 - 3; if (!clash) box(pal, [x, x + w, z, z + d], PALACE.high, PALACE.high + 2 + 2.6 * rnd(i, 7)); }
  add(pal, court, 'The palace (courts after the excavated plan; heights ours)');
  lines.push([PALACE.x1 - 0.3, PALACE.z0, PALACE.x1 - 0.3, PALACE.z1, PALACE.high]);
  { const f = new Faces(); for (const r of [EAST_COURT, MAIN_COURT, PASSAGES[0]!.r, PASSAGES[1]!.r]) lid(f, r, 0.05); add(f, courtTiles, 'Floors of the courts')!.castShadow = false; }
  { const f = new Faces(); for (const p of PASSAGES) { const [x0, x1, z0, z1] = p.r, ew = x1 - x0 > z1 - z0 || p === PASSAGES[0]; for (let k = 0; k < 2; k++) if (ew) f.block(k ? x1 + 0.14 : x0 - 0.14, p.high - 0.02, (z0 + z1) / 2, 0.36, 0.42, z1 - z0 + 1.4, 0, { r: 0.03, bottom: true }); else f.block((x0 + x1) / 2, p.high - 0.02, k ? z1 + 0.10 : z0 - 0.14, x1 - x0 + 1.4, 0.42, 0.36, 0, { r: 0.03, bottom: true }); } add(f, wood, 'Lintels of the palace'); }

  // the front of the throne room: stems and lions in glazed brick
  { const f = new Faces(), z = HALL[2] - 6 - 0.03, gl = new Faces(), spans: [number, number][] = [[MAIN_COURT[0], DOORS[0] - 2.2], [DOORS[0] + 2.2, DOORS[1] - 3.1], [DOORS[1] + 3.1, DOORS[2] - 2.2], [DOORS[2] + 2.2, MAIN_COURT[1]]];
    for (const [a, b] of spans) { const n = Math.max(1, Math.round((b - a) / 3.6)), w = (b - a) / n; for (let i = 0; i < n; i++) f.quad([a + (i + 1) * w, 3.3, z], [a + i * w, 3.3, z], [a + i * w, 7.9, z], [a + (i + 1) * w, 7.9, z], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      face(gl, 'n', z, a, b, 0.0, 3.3); face(gl, 'n', z, a, b, 7.9, 9.0); bands.run('n', z, a, b, 0.55, 0.36); bands.run('n', z, a, b, 2.94, 0.36); bands.run('n', z, a, b, 7.9, 0.42);
      const m = Math.max(1, Math.floor((b - a) / 2.7)); for (let i = 0; i < m; i++) { const x = a + (i + 0.5) * (b - a) / m; lions.push({ beast: 'lion', x, y: 1.08, z, face: NN, size: 2.2, right: x > DOORS[1], tint: i % 2 ? 1 : 0 }); } }
    for (const [i, x] of DOORS.entries()) { const h = i === 1 ? 7.4 : 5.6, w = i === 1 ? 3.1 : 2.2; face(gl, 'n', z, x - w, x + w, h + 0.42, 9.0); bands.run('n', z, x - w, x + w, h + 0.42, 0.36); }
    add(f, stems(phone), 'Stems and scrolls on the front of the throne room'); add(gl, blue, 'Blue ground of the front'); }
  // the throne room within
  { const f = new Faces(), [x0, x1, z0, z1] = HALL, e = 0.02, h = HH;
    face(f, 'e', x0 + e, z0, z1, 0, h); face(f, 'w', x1 - e, z0, z1, 0, h); let u = x0; for (const [i, x] of DOORS.entries()) { const w = i === 1 ? 2.8 : 1.9, top = i === 1 ? 7.4 : 5.6; face(f, 's', z0 + e, u, x - w, 0, h); face(f, 's', z0 + e, x - w, x + w, top, h); u = x + w; } face(f, 's', z0 + e, u, x1, 0, h);
    face(f, 'n', z1 - e, x0, NICHE[0], 0, h); face(f, 'n', z1 - e, NICHE[1], x1, 0, h); face(f, 'n', z1 - e, NICHE[0], NICHE[1], 6.4, h); face(f, 'n', NICHE[3] - e, NICHE[0], NICHE[1], 0, 6.4); face(f, 'e', NICHE[0] + e, z1, NICHE[3], 0, 6.4); face(f, 'w', NICHE[1] - e, z1, NICHE[3], 0, 6.4);
    add(f, hallWhite, 'White plaster of the throne room (dug up white; Dan 5:5)');
    const g = new Faces(); lid(g, [x0, x1, z0 - 6, z1 + 1.6], 0.05); add(g, tiles, 'Floor of the throne room');
    const c = new Faces(); lid(c, HALL, h - 0.02, false); for (let x = x0 + 1.3; x < x1; x += 2.6) c.block(x, h - 0.62, (z0 + z1) / 2, 0.42, 0.6, z1 - z0, 0, { r: 0.03, bottom: true, u: x }); add(c, cedar, 'Cedar beams of the throne room'); }

  group.add(battlements('Battlements', lines, baked)); add(plain, baked, 'Walls of baked brick');
  group.add(bands.build(rose, 'Bands of rosettes'));

  // ── Daniel's house (Dan 6:10) and the streets ───────────────────────────────────────────────────────────────────────────────
  const homes = new Faces(), beams = new Faces(), holes = new Faces(), H = HOUSE, [a0, a1, b0, b1] = H.room, top = H.floor + H.high;
  box(homes, [H.x0, H.x1, H.z0, H.z1], -0.4, H.floor); solids.push(solid([H.x0, H.x1, H.z0, H.z1], -1, H.floor - 0.35)); platforms.push(solid([H.x0, H.x1, H.z0, H.z1], H.floor - 0.4, H.floor));
  const piece = (r: Rect, y0: number, y1: number) => { box(homes, r, y0, y1, 'nsewtb'); solids.push(solid(r, y0, y1)); };
  { const t = H.wall, y = H.floor; let z = b0; for (const w of H.windows) { piece([a0, a0 + t, z, w - H.w / 2], y, top); piece([a0, a0 + t, w - H.w / 2, w + H.w / 2], y, y + H.sill); piece([a0, a0 + t, w - H.w / 2, w + H.w / 2], y + H.sill + H.h, top); z = w + H.w / 2; } piece([a0, a0 + t, z, b1], y, top);
    piece([a0 + t, a1, b0, b0 + t], y, top); piece([a0 + t, a1, b1 - t, b1], y, top); piece([a1 - t, a1, b0 + t, 208.2], y, top); piece([a1 - t, a1, 209.4, b1 - t], y, top); piece([a1 - t, a1, 208.2, 209.4], y + 2.1, top); piece([a0 - 0.12, a1 + 0.12, b0 - 0.12, b1 + 0.12], top, top + 0.34);
    const f = new Faces(), e = 0.012, X0 = a0 + t + e, X1 = a1 - t - e, Z0 = b0 + t + e, Z1 = b1 - t - e; face(f, 's', Z0, X0, X1, y, top); face(f, 'n', Z1, X0, X1, y, top); face(f, 'w', X1, Z0, 208.2, y, top); face(f, 'w', X1, 209.4, Z1, y, top); face(f, 'w', X1, 208.2, 209.4, y + 2.1, top); lid(f, [X0, X1, Z0, Z1], top - e, false); { const ground = new Faces(); lid(ground, [X0, X1, Z0, Z1], y + 0.006); add(ground, brick('earth', { name: 'Interior floor of trodden earth' }), 'Floor of the upper room'); }
    z = Z0; for (const w of [...H.windows, 0]) { face(f, 'e', X0, z, w ? w - H.w / 2 : Z1, y, top); if (w) { face(f, 'e', X0, w - H.w / 2, w + H.w / 2, y, y + H.sill); face(f, 'e', X0, w - H.w / 2, w + H.w / 2, y + H.sill + H.h, top); z = w + H.w / 2; } } add(f, brick('white', { name: 'Interior plaster of the upper room', color: '#d2c0a0' }), 'The upper room within');
    for (let q = b0 + 0.9; q < b1; q += 0.95) beams.block((a0 + a1) / 2, top - 0.17, q, a1 - a0 + 0.9, 0.17, 0.17, 0, { r: 0.05, bottom: true });
    // shutters of lattice, thrown back
    for (const w of H.windows) { for (const d of [-1, 1]) { const zz = w + d * (H.w / 2 + 0.30); for (let i = 0; i < 4; i++) beams.block(a0 + t + 0.05, y + H.sill + 0.05 + i * (H.h - 0.12) / 3, zz, 0.035, 0.05, 0.56, 0, { r: 0.006, bottom: true }); for (let i = 0; i < 4; i++) beams.block(a0 + t + 0.05, y + H.sill + 0.05, zz - 0.26 + i * 0.173, 0.03, H.h - 0.06, 0.035, 0, { r: 0.006 }); } beams.block(a0 + t / 2, y + H.sill, w, t + 0.12, 0.06, H.w + 0.1, 0, { r: 0.02, bottom: true }); beams.block(a0 + t / 2, y + H.sill + H.h - 0.08, w, t + 0.04, 0.10, H.w + 0.5, 0, { r: 0.02, bottom: true }); }
    // breastwork round the terrace, open where the stair comes up
    for (const r of [[a1, H.x1, H.z0, H.z0 + 0.3], [H.x1 - 0.3, H.x1, H.z0 + 0.3, H.z1 - 0.3], [H.x0, STAIR.x0 + STAIR.steps * STAIR.tread - 1.3, H.z1 - 0.3, H.z1], [H.x0, H.x0 + 0.3, b1, H.z1 - 0.3], [H.x1 - 0.3, H.x1, H.z1 - 0.3, STAIR.z1 - 0.2], [STAIR.x0 + STAIR.steps * STAIR.tread, H.x1, STAIR.z1 - 0.2, STAIR.z1]] as Rect[]) piece(r, y, y + 0.95);
    for (let i = 0; i < STAIR.steps; i++) { const r: Rect = [STAIR.x0 + i * STAIR.tread, STAIR.x0 + (i + 1) * STAIR.tread, STAIR.z0, STAIR.z1], s = (i + 1) * H.floor / STAIR.steps; box(homes, r, -0.3, s, 'nswt'); platforms.push(solid(r, s - 0.3, s)); } const last: Rect = [STAIR.x0 + STAIR.steps * STAIR.tread, H.x1, STAIR.z0, STAIR.z1]; box(homes, last, -0.3, H.floor); platforms.push(solid(last, H.floor - 0.3, H.floor)); solids.push(solid(last, -1, H.floor - 0.35)); }
  /** one plain house of the town: plastered brick, flat roof, a breastwork, a door on the street */
  const home = (x: number, z: number, w: number, d: number, h: number, k: number, door: 'n' | 's' | 'e' | 'w', f = homes) => {
    f.tone = (rnd(k, 21) - 0.5) * 0.3; f.block(x, -0.4, z, w, h + 0.4, d, 0, { r: 0.10, lean: 0.03, u: k * 3.1, v: -0.4 }); solids.push(solid([x - w / 2, x + w / 2, z - d / 2, z + d / 2], -1, h));
    for (const [lx, lz, bw, bd] of [[0, d / 2 - 0.2, w - 0.1, 0.3], [0, -d / 2 + 0.2, w - 0.1, 0.3], [w / 2 - 0.2, 0, 0.3, d - 0.6], [-w / 2 + 0.2, 0, 0.3, d - 0.6]] as const) f.block(x + lx, h - 0.05, z + lz, bw, 0.55, bd, 0, { r: 0.07, u: k + lx, v: h });
    if (rnd(k, 22) < 0.45) f.block(x + (rnd(k, 23) - 0.5) * (w - 4), h - 0.05, z + (rnd(k, 24) - 0.5) * (d - 4), 3.2, 2.2, 3.0, 0, { r: 0.08, u: k * 5 }); f.tone = 0;
    const nx = door === 'e' ? 1 : door === 'w' ? -1 : 0, nz = door === 's' ? 1 : door === 'n' ? -1 : 0, px = x + nx * w / 2, pz = z + nz * d / 2, side = nx ? 0 : 1, off = (rnd(k, 25) - 0.5) * 1.8;
    holes.block(px + side * off, 0, pz + (1 - side) * off, nx ? 0.08 : 1.05, 2.05, nx ? 1.05 : 0.08, 0, { r: 0.01 }); beams.block(px + side * off + nx * 0.05, 2.03, pz + (1 - side) * off + nz * 0.05, nx ? 0.2 : 1.6, 0.2, nx ? 1.6 : 0.2, 0, { r: 0.03, bottom: true });
    for (const q of [-1, 1]) if (rnd(k + q, 26) < 0.7) holes.block(px + side * (off + q * 2.3), h - 1.25, pz + (1 - side) * (off + q * 2.3), nx ? 0.08 : 0.42, 0.55, nx ? 0.42 : 0.08, 0, { r: 0.01, bottom: true });
    for (let q = -w / 2 + 0.7; q < w / 2 - 0.4; q += 1.15) beams.block(x + q, h - 0.5, z + (door === 'n' ? -1 : 1) * d / 2, 0.14, 0.14, 0.42, 0, { r: 0.04, bottom: true });
  };
  let k = 500;
  for (let ix = 0; ix < 9; ix++) for (let iz = 0; iz < 14; iz++) {
    const x = 20.5 + ix * 16.5, z = 44 + iz * 16.5; k++; if (x > 40 && x < 74 && z > 194 && z < 230) continue; const low = x < 52 && z > 180;
    home(x + (rnd(k, 1) - 0.5) * 1.2, z + (rnd(k, 2) - 0.5) * 1.4, 11.2 + 1.8 * rnd(k, 3), 11 + 2 * rnd(k, 4), low ? 2.9 : 3.1 + (rnd(k, 5) < 0.35 ? 2.7 : 0.5 * rnd(k, 6)), k, x < 24 ? 'w' : rnd(k, 7) < 0.5 ? 's' : 'e');
  }
  // the streets west of the way, south of the palace, which the upper room looks out over
  for (let ix = 0; ix < 16; ix++) for (let iz = 0; iz < 4; iz++) { k++; home(-24 - ix * 16 + (rnd(k, 1) - 0.5) * 1.4, 206 + iz * 15.5 + (rnd(k, 2) - 0.5) * 1.4, 10.8 + 1.8 * rnd(k, 3), 10 + 2 * rnd(k, 4), 2.5 + 0.7 * rnd(k, 6), k, ix ? (rnd(k, 7) < 0.5 ? 'n' : 'e') : 'e'); }
  add(homes, mud, "Daniel's house and the town (illustrative)"); add(beams, wood, 'Beams and shutters'); add(holes, dark, 'Openings');
  const gateBeasts = buildBeasts([...beasts, ...lions], phone, 'Bulls, dragons and lions in glazed brick (dug up at Babylon)'); group.add(gateBeasts);
  return { group, solids, platforms, home, mats: { mud, wood, dark, baked, cedar, court, hallWhite }, beasts: beasts.length, lions: lions.length };
}
