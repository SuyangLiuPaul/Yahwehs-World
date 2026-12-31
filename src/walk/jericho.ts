// Jericho, with its wall standing (Josh 6:1) and with its wall fallen flat (6:20).
//
// Written: the city was shut (6:1); Rahab's house was on the wall, with a window in it (2:15); the scarlet cord was tied in that window
// (2:18, 21); the wall fell down flat (6:20); she and her household were brought out of the house (6:22–23). Not written: any
// measurement, the shape of the wall, where the gate or the house was. The two walls on a slope follow the digs at Tell es-Sultan,
// whose dating is debated. That her stretch of the wall was still standing is an inference from 6:22–23.
import * as THREE from 'three';
import { libraryMaterial } from './library/materials.ts';
import { earthAttribute, earthMaterial } from './jericho-surfaces.ts';
import { Faces, rnd, scatter, stoneForm, sweep } from './jericho-kit.ts';
import { along, downAt, floorAt, GATE_S, ground, heapTop, mound, N, nearRahab, RAHAB_HALF, RAHAB_S, ring, ringAt, ringOf, ROUND, upperHeap, W, type WallState } from './jericho-plan.ts';

const GATE_HALF = 1.85;
type Put = { m: THREE.Matrix4; c: THREE.Color; cell: number };
const UP = new THREE.Vector3(0, 1, 0);

export interface JerichoOptions { phone?: boolean }

export function buildJericho(o: JerichoOptions = {}) {
  const phone = !!o.phone;
  const group = new THREE.Group(); group.name = 'Jericho';
  const always = new THREE.Group(), standing = new THREE.Group(), fallen = new THREE.Group();
  always.name = 'Jericho · mound, footing and Rahab\'s house'; standing.name = 'Jericho · the wall standing'; fallen.name = 'Jericho · the wall fallen';
  group.add(always, standing, fallen);

  const brick = earthMaterial('brick', { name: 'Mudbrick wall' }), broken = earthMaterial('brick', { name: 'Broken wall', bare: 0.5 });
  const plaster = earthMaterial('plaster', { name: 'House plaster', color: '#bfa27c' }), stone = earthMaterial('stone', { name: 'Field stone', color: '#b3a287' });
  const heapMat = earthMaterial('heap', { name: 'Fallen brick' }), slopeMat = earthMaterial('slope', { name: 'Plastered slope' });
  const timber = libraryMaterial('weathered-timber', { tile: 0.9, albedo: '#6d5038', roughness: [0.75, 0.95], name: 'Jericho timber' });
  const dark = new THREE.MeshStandardMaterial({ name: 'Shade of an opening', color: '#1d1610', roughness: 1 });

  const towerBeams = new Faces(), shelfHoles = new Faces(), wall = new Faces(), city = new Faces(), beams = new Faces(), holes = new Faces(), rahabWall = new Faces(), rahabHouse = new Faces(), rahabWood = new Faces(), gateWood = new Faces(), shelfHouses = new Faces(), shelfWood = new Faces();
  const stones: Put[] = [], gateStones: Put[] = [];
  const solidStanding: THREE.Box3[] = [], solidFallen: THREE.Box3[] = [];

  // ── field stones: laid in rough courses against a face ───────────────────────────────────────────────────────────────
  const tint = (k: number) => new THREE.Color().setRGB(0.92 + 0.22 * rnd(k, 1), 0.90 + 0.20 * rnd(k, 1), 0.86 + 0.16 * rnd(k, 1)).multiplyScalar(rnd(k, 2) < 0.14 ? 0.72 : 0.94);
  let laid = 0;
  /** `at(u, y)`: the face's own point and outward normal, u metres along it. */
  const lay = (out: Put[], length: number, y0: (u: number) => number, y1: number, at: (u: number, y: number) => { x: number; z: number; nx: number; nz: number }, cell: (u: number) => number) => {
    const q = new THREE.Quaternion(), roll = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1);
    for (let y = -0.35, row = 0; y < y1 - 0.12; row++) {
      const h = Math.min(y1 - y + 0.05, (y < 1.6 ? 0.66 : 0.50) + 0.20 * rnd(row, 77));
      for (let u = -0.3 * rnd(row, 5); u < length;) {
        const k = ++laid, w = h * (1.05 + 0.75 * rnd(k, 3));
        const m = u + w / 2; u += w * 0.97;
        if (y + h < y0(m) - 0.1 || m > length + 0.2) continue;
        const a = at(m, y + h / 2);
        q.setFromAxisAngle(UP, Math.atan2(a.nx, a.nz)); roll.setFromAxisAngle(FWD, (rnd(k, 6) - 0.5) * 0.16);
        const bulge = 0.06 * (rnd(k, 7) - 0.5);
        P.set(a.x + a.nx * (bulge - 0.10), y + h / 2 + (rnd(k, 8) - 0.5) * 0.05, a.z + a.nz * (bulge - 0.10));
        S.set(w * 1.10, h * 1.14, 0.62 + 0.2 * rnd(k, 9));
        out.push({ m: new THREE.Matrix4().compose(P, q.clone().multiply(roll), S), c: tint(k), cell: cell(m) });
      }
      y += h * 0.95;
    }
  };
  // the footing of the lower wall, all the way round but for the gate
  const footFace = (s0: number, len: number, cellSize = 34) => lay(stones, len, (u) => { const p = ringAt(s0 + u); return ground(p.x, p.z) - 0.35; }, W.stone, (u, y) => ringAt(s0 + u, 0.16 - 0.085 * y), (u) => Math.floor(((s0 + u) % ROUND) / cellSize));
  footFace(GATE_S + 8, ROUND - 16);

  // behind the stones: the packed core, so no gap shows daylight
  const core = new Faces(); core.tone = -0.45;
  sweep(core, GATE_S + 7.8, GATE_S + ROUND - 7.8, 3, () => [[0.12, -0.6], [0.42, W.stone - 0.02], [W.thick, W.stone - 0.02], [W.thick, 3.4]], false);

  // ── the brick wall on it ──────────────────────────────────────────────────────────────────────────────────────────────
  const section = (s: number): [number, number][] => {
    const t = 0.10 * N(s * 0.11, 3.1, 51) + 0.05 * N(s * 0.5, 6.1, 53), h = W.parapet + 1.4 * t;
    return [[0.34 + t * 0.4, W.stone - 0.05], [0.36 + 0.5 * t, 6.4], [0.52 + 0.4 * t, h - 0.10], [0.60, h], [0.96, h], [1.04, h - 0.08], [1.06, W.walk], [W.thick - 0.1, W.walk - 0.06], [W.thick, W.walk - 0.2], [W.thick + 0.06, W.shelfIn - 0.6]];
  };
  const run0 = GATE_S + 7.6, run1 = GATE_S + ROUND - 7.6;                      // from the gate round to the gate
  const rA = RAHAB_S - RAHAB_HALF, rB = RAHAB_S + RAHAB_HALF;
  const inRun = (s: number) => { let v = s; while (v < run0) v += ROUND; return v; };
  sweep(wall, run0, inRun(rA), 1.5, section); sweep(wall, inRun(rB), run1, 1.5, section);
  // her stretch: whole in both states, its ends broken in steps where the rest came away
  const house = { w: 7.6, d: 6.4, top: 12.6 };
  sweep(rahabWall, rA, rA + 0.9, 0.45, (s) => { const q = section(s), cut = 6.1; return q.map(([e, y]) => [e, Math.min(y, cut)]); });
  sweep(rahabWall, rA + 0.9, rA + 2.0, 0.55, (s) => section(s).map(([e, y]) => [e, Math.min(y, 7.8)]));
  sweep(rahabWall, rA + 2.0, rB - 1.7, 0.8, section);
  sweep(rahabWall, rB - 1.7, rB - 0.7, 0.5, (s) => section(s).map(([e, y]) => [e, Math.min(y, 7.4)]));
  sweep(rahabWall, rB - 0.7, rB, 0.35, (s) => section(s).map(([e, y]) => [e, Math.min(y, 5.6)]));
  // while the wall stands these ends are filled
  const infill = new Faces(); sweep(infill, rA - 0.02, rA + 2.1, 0.7, (s) => section(s).map(([e, y]) => [e + 0.004, y - 0.004]), false); sweep(infill, rB - 1.8, rB + 0.02, 0.6, (s) => section(s).map(([e, y]) => [e + 0.004, y - 0.004]), false);

  /** A tower that stands out from a wall: its place on the ring, how far out, how high. */
  const tower = (f: Faces, s: number, w: number, out: number, back: number, y0: number, top: number, inset = 0) => {
    const mid = (out - back) / 2 - inset, a = ringAt(s, mid), yaw = Math.atan2(a.nx, a.nz);
    f.tone = (rnd(Math.round(s * 7), 3) - 0.5) * 0.10;
    f.block(a.x, y0, a.z, w, top - y0, out + back, yaw, { r: 0.16, lean: 0.14, u: s * 1.7, v: y0, top: true });
    // breastwork round its roof
    const cs = Math.cos(yaw), sn = Math.sin(yaw), hw = w / 2 - 0.34, hd = (out + back) / 2 - 0.34;
    for (const [lx, lz, bw, bd] of [[0, hd, w - 0.3, 0.42], [0, -hd, w - 0.3, 0.42], [hw, 0, 0.42, out + back - 1.1], [-hw, 0, 0.42, out + back - 1.1]] as const)
      f.block(a.x + lx * cs + lz * sn, top - 0.04, a.z - lx * sn + lz * cs, bw, 0.95 + 0.1 * rnd(Math.round(s + lx * 9), 5), bd, yaw, { r: 0.10, u: s + lx, v: top });
    // beam ends under it
    for (let i = 0; i < 5; i++) { const lx = (i - 2) * (w / 5.4), z = (out + back) / 2 - 0.05; towerBeams.block(a.x + lx * cs + z * sn, top - 0.42, a.z - lx * sn + z * cs, 0.17, 0.17, 0.5, yaw, { r: 0.05, bottom: true }); }
    f.tone = 0;
  };
  const towers: number[] = [];
  for (let s = GATE_S + 38; s < GATE_S + ROUND - 26; s += 35.5) { const t = s + 5 * (rnd(Math.round(s), 9) - 0.5); if (!nearRahab(t, 6)) towers.push(t); }
  for (const s of towers) {
    tower(wall, s, 5.4, 1.5, 2.9, W.stone - 0.1, 11.4);
    const f = ring(s), tx = -f.nz, tz = f.nx, c = (u: number, off: number) => ({ x: f.x + tx * u + f.nx * off, z: f.z + tz * u + f.nz * off });
    lay(stones, 5.5, (u) => { const p = c(u - 2.75, 1.7); return ground(p.x, p.z) - 0.3; }, W.stone, (u, y) => ({ ...c(u - 2.75, 1.74 - 0.05 * y), nx: f.nx, nz: f.nz }), () => Math.floor((s % ROUND) / 34));
    for (const d of [-1, 1]) lay(stones, 1.6, () => -0.6, W.stone, (u, y) => ({ ...c(d * (2.78 - 0.04 * y), 0.1 + u), nx: tx * d, nz: tz * d }), () => Math.floor((s % ROUND) / 34));
    core.block(c(0, 0.6).x, -0.6, c(0, 0.6).z, 5.1, W.stone + 0.55, 1.9, Math.atan2(f.nx, f.nz), { r: 0.05 });
  }

  // ── the gate, shut (6:1) ──────────────────────────────────────────────────────────────────────────────────────────────
  const G = ring(GATE_S), gy = ground(G.x + G.nx * 2, G.z + G.nz * 2), gYaw = Math.atan2(G.nx, G.nz), gc = (u: number, off: number) => ({ x: G.x - G.nz * u + G.nx * off, z: G.z + G.nx * u + G.nz * off });
  {
    for (const d of [-1, 1]) {
      const t = GATE_S + d * 5.0, c0 = gc(d * 5.0, 0);
      tower(wall, t, 6.2, 2.9, 3.0, 3.1, 13.2); void c0;
      const face = (u: number, y: number) => ({ ...gc(d * 5.0 + u - 3.2, 3.02 - 0.03 * y), nx: G.nx, nz: G.nz });
      lay(gateStones, 6.4, () => gy - 0.4, 3.2, face, () => 0);
      for (const e of [-1, 1]) lay(gateStones, 3.4, () => gy - 0.4, 3.2, (u, y) => ({ ...gc(d * 5.0 + e * (3.16 - 0.02 * y), 2.9 - u), nx: -G.nz * e, nz: G.nx * e }), () => 0);
      core.block(gc(d * 5, 0.2).x, -0.6, gc(d * 5, 0.2).z, 5.9, 3.95, 5.2, gYaw, { r: 0.05 });
    }
    // over the doorway: the lintel beams and the brick they carry
    const y1 = gy + 4.15;
    for (let i = 0; i < 5; i++) { const p = gc(0, 0.35 - i * 0.36); gateWood.block(p.x, y1, p.z, 4.6, 0.32, 0.31, gYaw, { r: 0.05, bottom: true }); }
    { const p = gc(0, -0.45); wall.block(p.x, y1 + 0.3, p.z, 4.6, 11.2 - y1 - 0.3, 2.3, gYaw, { r: 0.1, u: 3, v: 5, bottom: true }); wall.block(gc(0, 0.5).x, 11.1, gc(0, 0.5).z, 4.4, 0.95, 0.4, gYaw, { r: 0.1 }); }
    // the two leaves, planked and ledged, met in the middle
    for (const d of [-1, 1]) {
      for (let i = 0; i < 6; i++) { const p = gc(d * (0.17 + i * 0.305), -0.72 + (rnd(i + (d > 0 ? 9 : 0), 4) - 0.5) * 0.02); gateWood.tone = (rnd(i + d * 3, 8) - 0.5) * 0.3; gateWood.block(p.x, gy + 0.04, p.z, 0.297, 4.08, 0.11, gYaw, { r: 0.018, u: i * 0.31 }); }
      gateWood.tone = -0.12;
      for (const y of [0.55, 1.95, 3.4]) { const p = gc(d * 0.93, -0.62); gateWood.block(p.x, gy + y, p.z, 1.74, 0.26, 0.10, gYaw, { r: 0.03, bottom: true }); }
      const post = gc(d * 1.92, -0.66); gateWood.block(post.x, gy - 0.1, post.z, 0.26, 4.3, 0.30, gYaw, { r: 0.04 }); gateWood.tone = 0;
    }
    const sill = gc(0, 0.1); city.block(sill.x, gy - 0.25, sill.z, 3.9, 0.30, 2.2, gYaw, { r: 0.08 });
    const back = gc(0, -1.5); holes.block(back.x, gy, back.z, 4.4, 4.4, 0.2, gYaw, { r: 0.01 });
  }

  // ── the mound ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const f = new Faces(), aN = phone ? 200 : 320, es = [2.4, 4, 6, 8, 10, 11.5, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 32.5, 34.5, 38, 43, 49, 56];
    const rows = [];
    for (let i = 0; i <= aN; i++) {
      const s = i / aN * ROUND, p = ring(s), row = [];
      for (const e of es) { const k = Math.min(1, e / 72), x = p.x - p.nx * e, z = p.z - p.nz * e; void k; row.push({ p: [x, mound(e, x, z), z] as [number, number, number], u: s, v: e }); }
      rows.push(row);
    }
    f.loft(rows);
    // the crown, where the inward normals would cross: a fan to the spine
    const inner = es[es.length - 1]!, spine = (z: number) => THREE.MathUtils.clamp(z, -52, 52), crown = [];
    for (let i = 0; i <= aN; i++) { const p = ringAt(i / aN * ROUND, -inner), zc = spine(p.z), row = []; for (const t of [0, 0.35, 0.7, 1]) { const x = p.x * (1 - t), z = THREE.MathUtils.lerp(p.z, zc, t); const e = -ringOf(x, z).off; row.push({ p: [x, mound(e, x, z), z] as [number, number, number], u: x, v: z }); } crown.push(row); }
    f.loft(crown);
    const m = f.build(slopeMat, 'The mound'), soil = m.geometry.attributes.earth as THREE.BufferAttribute, uv = m.geometry.attributes.uv!;
    // bare earth on the shelf and in the streets, lime only on the slope
    for (let i = 0; i < soil.count; i++) { const e = i < es.length * (aN + 1) ? uv.getY(i) : 60; soil.setY(i, 1 - THREE.MathUtils.smoothstep(e, W.shelf - 1.5, W.shelf + 1.5) * (1 - THREE.MathUtils.smoothstep(e, W.crest - 2.5, W.crest + 0.5))); }
    always.add(m);
  }

  // ── the upper wall ────────────────────────────────────────────────────────────────────────────────────────────────────
  sweep(wall, 0, ROUND, 3, (s) => {
    const t = 0.14 * N(s * 0.08, 9.1, 55), p = ringAt(s, -W.crest), y0 = mound(W.crest, p.x, p.z) - 0.5, h = W.top + W.upperH + t;
    return [[W.crest - 0.05, y0], [W.crest + 0.18, h], [W.crest + 0.60, h], [W.crest + 0.66, h - 1.0], [W.crest + 2.1, h - 1.05], [W.crest + 2.2, W.top - 0.3]];
  }, false);
  for (let i = 0; i < 13; i++) { const s = (i + 0.35) / 13 * ROUND; tower(wall, s, 5.2, 1.3, 3.0, W.top - 1.2, W.top + W.upperH + 1.9, W.crest); }

  // ── houses ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  type House = { x: number; z: number; y: number; w: number; d: number; h: number; yaw: number; k: number };
  const homes: House[] = [];
  const build = (f: Faces, wood: Faces, q: House, box?: THREE.Box3[], hole = holes) => {
    const cs = Math.cos(q.yaw), sn = Math.sin(q.yaw), at = (lx: number, lz: number) => ({ x: q.x + lx * cs + lz * sn, z: q.z - lx * sn + lz * cs });
    f.tone = (rnd(q.k, 21) - 0.5) * 0.26;
    f.block(q.x, q.y - 0.8, q.z, q.w, q.h + 0.8, q.d, q.yaw, { r: 0.12, lean: 0.05, u: q.k * 3.1, v: -0.8 });
    const t = 0.30;
    for (const [lx, lz, bw, bd] of [[0, q.d / 2 - t / 2 - 0.05, q.w - 0.1, t], [0, -q.d / 2 + t / 2 + 0.05, q.w - 0.1, t], [q.w / 2 - t / 2 - 0.05, 0, t, q.d - 0.6], [-q.w / 2 + t / 2 + 0.05, 0, t, q.d - 0.6]] as const) { const p = at(lx, lz); f.block(p.x, q.y + q.h - 0.05, p.z, bw, 0.50 + 0.12 * rnd(q.k, lx > 0 ? 3 : 4), bd, q.yaw, { r: 0.07, u: q.k + lx }); }
    if (rnd(q.k, 22) < 0.34) { const p = at((rnd(q.k, 23) - 0.5) * (q.w - 3.2), (rnd(q.k, 24) - 0.5) * (q.d - 3)); f.block(p.x, q.y + q.h - 0.05, p.z, 2.7, 2.1, 2.5, q.yaw, { r: 0.10, lean: 0.04, u: q.k * 5 }); }
    // the front faces +z of the house: a door, a high slit of a window, the ends of the roof beams
    const face = q.d / 2 + 0.015, dx = (rnd(q.k, 25) - 0.5) * (q.w - 2.4);
    { const p = at(dx, face - 0.03); hole.block(p.x, q.y - 0.05, p.z, 0.92, 1.85, 0.08, q.yaw, { r: 0.005 }); const l = at(dx, face + 0.02); wood.block(l.x, q.y + 1.80, l.z, 1.36, 0.16, 0.16, q.yaw, { r: 0.03, bottom: true });
      if (rnd(q.k, 26) < 0.7) { const v = at(dx - 0.02, face + 0.02); wood.block(v.x, q.y, v.z, 0.88, 1.78, 0.06, q.yaw, { r: 0.01 }); } }
    for (const e of [-1, 1]) if (rnd(q.k, 27 + e) < 0.7) { const wx = dx + e * (1.5 + rnd(q.k, 29) * 0.8); if (Math.abs(wx) < q.w / 2 - 0.5) { const p = at(wx, face - 0.02); hole.block(p.x, q.y + q.h - 1.15, p.z, 0.42, 0.52, 0.07, q.yaw, { r: 0.005 }); const l = at(wx, face); wood.block(l.x, q.y + q.h - 0.64, l.z, 0.72, 0.09, 0.12, q.yaw, { r: 0.02, bottom: true }); } }
    const bn = Math.floor(q.w / 0.95); for (let i = 0; i < bn; i++) { const p = at((i - (bn - 1) / 2) * 0.93, face + 0.08); wood.block(p.x, q.y + q.h - 0.30, p.z, 0.13, 0.13, 0.34, q.yaw, { r: 0.04, bottom: true }); }
    f.tone = 0;
    if (box) { const c = Math.abs(cs) * q.w / 2 + Math.abs(sn) * q.d / 2, d = Math.abs(sn) * q.w / 2 + Math.abs(cs) * q.d / 2, k = 0.86; box.push(new THREE.Box3(new THREE.Vector3(q.x - c * k, q.y - 1, q.z - d * k), new THREE.Vector3(q.x + c * k, q.y + q.h + 0.5, q.z + d * k))); }
  };
  // on the shelf between the walls: a row that turns its back to the lower wall
  for (let s = GATE_S + 9, i = 0; s < GATE_S + ROUND - 9; i++) {
    const w = 5 + 2.6 * rnd(i, 31), gap = rnd(i, 32) < 0.22 ? 5 : 0.7; const m = s + w / 2; s += w + gap;
    if (nearRahab(m, 5.5)) continue;
    const e = 7.1 + rnd(i, 33) * 0.7, p = ringAt(m, -e), d = 5 + rnd(i, 34);
    const q: House = { x: p.x, z: p.z, y: mound(e, p.x, p.z) - 0.1, w, d, h: 2.7 + 1.5 * rnd(i, 35), yaw: Math.atan2(-p.nx, -p.nz), k: 1000 + i };
    // those nearest a fallen wall went with it; two in three are left
    if (rnd(i, 36) < 0.62) build(city, beams, q, solidFallen); else build(shelfHouses, shelfWood, q, undefined, shelfHoles);
  }
  // the city on the crown of the mound, in rough lanes
  for (let r = 0, k = 0; r < 4; r++) {
    const e = 39 + r * 9.6; const len = ROUND - 2 * Math.PI * e; if (len < 40) break;
    for (let i = 0; i < Math.floor(len / 9.2); i++, k++) {
      if (rnd(k, 41) < 0.10) continue;
      const s = (i + 0.5 + 0.3 * (rnd(k, 42) - 0.5)) / Math.floor(len / 9.2) * ROUND, p = ringAt(s, -e - 1.4 * rnd(k, 43));
      if (Math.abs(p.x) > 60 || homes.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 6.9)) continue;
      const ee = -ringOf(p.x, p.z).off, q: House = { x: p.x, z: p.z, y: mound(ee, p.x, p.z) - 0.1, w: 5.4 + 2.4 * rnd(k, 44), d: 5 + 1.6 * rnd(k, 45), h: 3 + 2.6 * rnd(k, 46) * (rnd(k, 47) < 0.5 ? 1 : 0.4), yaw: Math.atan2(p.nx, p.nz) + (rnd(k, 48) < 0.25 ? Math.PI / 2 : 0) + (rnd(k, 49) - 0.5) * 0.12, k };
      homes.push(q); build(city, beams, q, solidFallen);
    }
  }

  // ── Rahab's house, in the wall (2:15) ─────────────────────────────────────────────────────────────────────────────────
  const R = ring(RAHAB_S), rYaw = Math.atan2(R.nx, R.nz), rc = (u: number, off: number) => ({ x: R.x - R.nz * u + R.nx * off, z: R.z + R.nx * u + R.nz * off });
  // `u` runs south along the wall; seen from outside it runs to the left
  const WIN = { u: -0.9, y: 9.35, w: 0.95, h: 1.20 };
  {
    const f = rahabHouse, out = -0.18, t = 0.55, y0 = W.stone - 0.05, H = house.top;
    f.tone = 0.10;
    const piece = (u0: number, u1: number, a: number, b: number) => { const p = rc((u0 + u1) / 2, out - t / 2); f.block(p.x, a, p.z, Math.abs(u1 - u0), b - a, t, rYaw, { r: 0.02, u: 40 - u1, v: a, top: true, bottom: true }); };
    const L = -house.w / 2, Rr = house.w / 2, wL = WIN.u - WIN.w / 2, wR = WIN.u + WIN.w / 2;
    piece(L, wL, y0, H); piece(wR, Rr, y0, H); piece(wL, wR, y0, WIN.y); piece(wL, wR, WIN.y + WIN.h, H);
    // the body behind the front wall, hollow at the window
    const body = rc(0, out - t - 0.9 - (house.d - t - 0.9) / 2); f.block(body.x, W.shelfIn - 1, body.z, house.w, H - W.shelfIn + 1, house.d - t - 0.9, rYaw, { r: 0.12, u: 60 });
    for (const [u0, u1] of [[L, wL - 0.5], [wR + 0.5, Rr]] as const) { const p = rc((u0 + u1) / 2, out - t - 0.46); f.block(p.x, W.shelfIn - 1, p.z, u1 - u0, H - W.shelfIn + 1, 0.98, rYaw, { r: 0.02, u: 80 + u0 }); }
    { const p = rc(WIN.u, out - t - 0.46); f.block(p.x, W.shelfIn - 1, p.z, WIN.w + 1.1, WIN.y - 0.15 - W.shelfIn + 1, 0.98, rYaw, { r: 0.01 }); f.block(p.x, WIN.y + WIN.h + 0.35, p.z, WIN.w + 1.1, H - WIN.y - WIN.h - 0.35, 0.98, rYaw, { r: 0.01, bottom: true }); const q = rc(WIN.u, out - t - 0.88); holes.block(q.x, WIN.y - 0.2, q.z, WIN.w + 1.2, WIN.h + 0.6, 0.12, rYaw, { r: 0.005 }); }
    // breastwork of the roof (Deut 22:8 asks for one; the form is ours)
    for (const [u, off, w, d] of [[0, out - 0.2, house.w - 0.05, 0.36], [0, out - house.d + 0.2, house.w - 0.05, 0.36], [L + 0.2, out - house.d / 2, 0.36, house.d - 0.74], [Rr - 0.2, out - house.d / 2, 0.36, house.d - 0.74]] as const) { const p = rc(u, off); f.block(p.x, H - 0.04, p.z, w, 0.66, d, rYaw, { r: 0.09, u: 20 + u }); }
    f.tone = 0;
    const wood = rahabWood, wp = (u: number, off: number, y: number, w: number, h: number, d: number, tone = 0) => { const p = rc(u, off); wood.tone = tone; wood.block(p.x, y, p.z, w, h, d, rYaw, { r: Math.min(w, h, d) * 0.22, bottom: true }); wood.tone = 0; };
    wp(WIN.u, out + 0.02, WIN.y + WIN.h - 0.02, WIN.w + 0.62, 0.20, 0.34); wp(WIN.u, out + 0.06, WIN.y - 0.14, WIN.w + 0.44, 0.15, 0.40);
    for (const d of [-1, 1]) wp(WIN.u + d * (WIN.w / 2 + 0.05), out + 0.01, WIN.y, 0.11, WIN.h, 0.20);
    // one shutter folded back against the wall
    for (let i = 0; i < 3; i++) wp(WIN.u + WIN.w / 2 + 0.28 + i * 0.165, out + 0.05, WIN.y + 0.02, 0.158, WIN.h - 0.06, 0.05, (rnd(i, 61) - 0.5) * 0.3);
    for (const y of [0.22, 0.86]) wp(WIN.u + WIN.w / 2 + 0.45, out + 0.10, WIN.y + y, 0.52, 0.09, 0.05, -0.1);
    // the bar across the opening that the cord is tied to
    wp(WIN.u, out - 0.10, WIN.y + 0.16, WIN.w + 0.06, 0.08, 0.08);
    for (let i = 0; i < 8; i++) wp(L + 0.55 + i * 0.93, out + 0.12, H - 0.48, 0.15, 0.15, 0.46);
    // stalks of flax laid in order on the roof (2:6)
    const flax = new Faces(); for (let i = 0; i < 26; i++) { const p = rc(-2.4 + (i % 13) * 0.37 + rnd(i, 71) * 0.1, out - 1.7 - Math.floor(i / 13) * 1.7 - rnd(i, 72) * 0.12); flax.tone = (rnd(i, 73) - 0.5) * 0.3; flax.block(p.x, H + rnd(i, 74) * 0.1, p.z, 0.30, 0.24, 1.35, rYaw + (rnd(i, 75) - 0.5) * 0.12, { r: 0.09 }); }
    always.add(flax.build(earthMaterial('plaster', { color: '#b8a062', name: 'Flax on the roof' }), 'Stalks of flax (Josh 2:6)'));
  }
  // the scarlet cord (2:18, 21): two strands laid together, tied round the bar and let down the wall
  {
    const cordMat = new THREE.MeshStandardMaterial({ name: 'Scarlet cord', color: '#a3150f', roughness: 0.78 }), g = new THREE.Group(); g.name = 'The scarlet cord (Josh 2:18, 21)';
    const P = (u: number, off: number, y: number) => { const p = rc(u, off); return new THREE.Vector3(p.x, y, p.z); };
    for (const k of [0, Math.PI]) {
      const pts: THREE.Vector3[] = []; const add = (u: number, off: number, y: number, a: number, r = 0.026) => pts.push(P(u + r * Math.cos(a + k), off + r * Math.sin(a + k), y));
      for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2 * 3; pts.push(P(WIN.u - 0.09 + i * 0.007 + 0.02 * Math.cos(a * 5 + k), -0.28 + 0.068 * Math.cos(a), WIN.y + 0.20 + 0.068 * Math.sin(a))); }
      for (let i = 0; i <= 6; i++) add(WIN.u + 0.10, -0.24 + i * 0.05, WIN.y + 0.16 - i * 0.012, i * 1.3);
      const n = 64, len = 4.35; for (let i = 0; i <= n; i++) { const t = i / n, y = WIN.y + 0.03 - t * len; add(WIN.u + 0.10 + 0.05 * Math.sin(t * 5) * t, (y > W.stone + 0.1 ? 0.085 : 0.12) + 0.012 * Math.sin(t * 17), y, i * 1.05); }
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), phone ? 200 : 380, 0.031, 6, false), cordMat); m.castShadow = m.receiveShadow = true; m.userData.noWear = true; m.name = 'Scarlet cord'; g.add(m);
    }
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.055, 0.028, 40, 6, 2, 3), cordMat); knot.position.copy(P(WIN.u + 0.08, -0.20, WIN.y + 0.22)); knot.name = 'Scarlet cord'; g.add(knot);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 7, 1, true), cordMat); tail.position.copy(P(WIN.u + 0.06, 0.12, WIN.y - 4.42)); tail.name = 'Scarlet cord'; g.add(tail);
    always.add(g);
  }

  // ── the wall fallen ───────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const f = new Faces(), rows = [], step = phone ? 2.2 : 1.35, n = Math.round(ROUND / step), offs = [12.5, 11, 9.6, 8.2, 6.9, 5.7, 4.6, 3.6, 2.7, 1.8, 0.9, 0.05, -0.9, -1.9, -2.9, -4.2, -5.8, -7.6];
    for (let i = 0; i <= n; i++) { const s = i / n * ROUND; rows.push(offs.map((off) => { const p = ringAt(s, off); return { p: [p.x, heapTop(i === n ? 0 : s, off, p.x, p.z), p.z] as [number, number, number], u: s, v: off }; })); }
    f.loft(rows);
    const up = [], e2 = [37.5, 35.5, 34, 32.5, 31, 29.5, 28, 26, 24, 22, 20, 18];
    for (let i = 0; i <= n; i++) { const s = i / n * ROUND; up.push(e2.map((e) => { const p = ringAt(s, -e); return { p: [p.x, mound(e, p.x, p.z) + upperHeap(i === n ? 0 : s, e, p.x, p.z) - 0.06, p.z] as [number, number, number], u: s, v: e }; })); }
    f.loft(up, true);
    fallen.add(f.build(heapMat, 'Fallen brick'));
    // pieces of wall that came down whole, and loose brick
    const slabs = new Faces(), loose: Put[] = [], q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
    const M = new THREE.Matrix4(), put = (f2: Faces, w: number, h: number, d: number, u: number) => {
      // a broken lump: the block's corners pulled about, then set down with M
      const g2 = new THREE.BoxGeometry(w, h, d, 4, 3, 1), p = g2.attributes.position!, v = new THREE.Vector3(), idx = g2.index!, uv = g2.attributes.uv!, nn = g2.attributes.normal!;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const key = Math.round(v.x * 40) * 7 + Math.round(v.y * 40) * 131 + Math.round(v.z * 40) * 17; const edge = Math.max(Math.abs(v.x) / (w / 2), Math.abs(v.y) / (h / 2)); if (edge > 0.98) { v.x += (rnd(key + laid, 81) - 0.5) * w * 0.20; v.y += (rnd(key + laid, 82) - 0.5) * h * 0.26; } v.z += (rnd(key + laid, 83) - 0.5) * 0.08; const nx = Math.abs(nn.getX(i)), ny = Math.abs(nn.getY(i)); uv.setXY(i, u + (nx > 0.5 ? v.z : v.x), 6 + (ny > 0.5 ? v.z : v.y)); v.applyMatrix4(M); p.setXYZ(i, v.x, v.y, v.z); }
      const at = (i: number): [number, number, number] => [p.getX(i), p.getY(i), p.getZ(i)], U = (i: number): [number, number] => [uv.getX(i), uv.getY(i)];
      for (let i = 0; i < idx.count; i += 6) { const [a, b, c, , e, ff] = [0, 1, 2, 3, 4, 5].map((k) => idx.getX(i + k)) as [number, number, number, number, number, number]; void ff; f2.quad(at(a), at(b), at(e), at(c), [U(a), U(b), U(e), U(c)]); void c; }
    };
    const near = (s: number) => { const d = along(s, (GATE_S + RAHAB_S + ROUND) / 2 % ROUND); return Math.abs(d) < 95; };
    for (let i = 0, k = 0; i < (phone ? 150 : 260); i++) {
      const s = rnd(i, 91) * ROUND, low = rnd(i, 92) < 0.66; if (downAt(s) < 0.98) continue;
      const off = low ? 0.5 + 6.5 * rnd(i, 93) ** 1.2 : -(22 + 9 * rnd(i, 93)), p = ringAt(s, off), y = floorAt(p.x, p.z, 'fallen');
      const w = 1.1 + 2.3 * rnd(i, 94), h = 0.8 + 1.3 * rnd(i, 95), d = 0.45 + 0.5 * rnd(i, 96);
      // most lie flat on the heap, their face up; a few stand on edge
      const flat = rnd(i, 97) < 0.78; E.set(flat ? -Math.PI / 2 + 0.42 * (rnd(i, 98) + 0.15) : -0.5 * rnd(i, 98), Math.atan2(p.nx, p.nz) + (rnd(i, 99) - 0.5) * 1.3, (rnd(i, 100) - 0.5) * 0.35, 'YXZ');
      M.compose(P.set(p.x, y + (flat ? 0.10 : 0.28), p.z), q.setFromEuler(E), S.set(1, 1, 1)); slabs.tone = (rnd(i, 101) - 0.5) * 0.2; laid++; put(slabs, w, h, d, k++ * 5.3);
    }
    fallen.add(slabs.build(broken, 'Pieces of the wall'));
    const count = phone ? 1500 : 5200, C = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const s = rnd(i, 111) < 0.72 ? RAHAB_S - 100 + 160 * rnd(i, 112) : rnd(i, 112) * ROUND; if (downAt(s) < 0.4) continue;
      const off = rnd(i, 113) < 0.86 ? -1 + 13 * rnd(i, 114) ** 1.35 : -(19 + 15 * rnd(i, 114)), p = ringAt(s, off), k = 0.55 + 0.75 * rnd(i, 115), y = floorAt(p.x, p.z, 'fallen');
      E.set((rnd(i, 116) - 0.5) * 1.1, rnd(i, 117) * 6.3, (rnd(i, 118) - 0.5) * 1.1);
      C.setRGB(0.95, 0.90, 0.85).multiplyScalar(0.72 + 0.5 * rnd(i, 119));
      loose.push({ m: new THREE.Matrix4().compose(P.set(p.x, y + 0.03, p.z), q.setFromEuler(E), S.set(0.40 * k, 0.15 * k, 0.28 * k)), c: C.clone(), cell: Math.floor((s % ROUND + ROUND) % ROUND / 45) });
    }
    void near;
    const clod = [1, 2].map((k) => { const g2 = stoneForm(300 + k, 0.92); const lo = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); return phone ? earthAttribute(lo) : g2; });
    const lm = earthMaterial('heap', { name: 'Loose brick' }); fallen.add(scatter('Loose brick', clod, lm, loose, { cast: !phone }));
    // beams from the wall-walk and the houses that went with it
    const sticks = new Faces();
    for (let i = 0; i < 60; i++) { const s = rnd(i, 121) * ROUND; if (downAt(s) < 0.9) continue; const p = ringAt(s, 6 * rnd(i, 122) - 4), y = floorAt(p.x, p.z, 'fallen'), l = 1.6 + 2.4 * rnd(i, 123), a = rnd(i, 124) * 6.3, d = 0.3 * rnd(i, 125);
      const c = Math.cos(a) * l / 2, z = Math.sin(a) * l / 2, w = 0.08, X = -Math.sin(a) * w, Z = Math.cos(a) * w, A: [number, number, number] = [p.x - c, y + 0.06, p.z - z], B: [number, number, number] = [p.x + c, y + 0.10 + d * l, p.z + z];
      const v = (q2: [number, number, number], sx: number, sy: number): [number, number, number] => [q2[0] + X * sx, q2[1] + w * sy, q2[2] + Z * sx];
      sticks.quad(v(A, 1, 1), v(B, 1, 1), v(B, -1, 1), v(A, -1, 1), [[0, 0], [l, 0], [l, 0.2], [0, 0.2]]); sticks.quad(v(A, 1, -1), v(B, 1, -1), v(B, 1, 1), v(A, 1, 1), [[0, 0], [l, 0], [l, 0.2], [0, 0.2]]); sticks.quad(v(A, -1, 1), v(B, -1, 1), v(B, -1, -1), v(A, -1, -1), [[0, 0], [l, 0], [l, 0.2], [0, 0.2]]); sticks.quad(v(B, 1, -1), v(B, -1, -1), v(B, -1, 1), v(B, 1, 1), [[0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2]]); }
    fallen.add(sticks.build(timber, 'Fallen beams'));
  }

  // ── what blocks the way ───────────────────────────────────────────────────────────────────────────────────────────────
  const wallBox = (s: number, half: number, e0: number, e1: number, top: number) => { const b = new THREE.Box3(); for (const u of [-half, half]) for (const e of [e0, e1]) { const p = ringAt(s + u, -e); b.expandByPoint(new THREE.Vector3(p.x, -2, p.z)); } b.max.y = top; return b; };
  for (let s = 0; s < ROUND; s += 1) { const b = wallBox(s, 0.5, 0.05, W.thick, nearRahab(s) ? 12 : 11); solidStanding.push(b); if (Math.abs(along(s, RAHAB_S)) < RAHAB_HALF) solidFallen.push(b); }
  for (const s of towers) solidStanding.push(wallBox(s, 2.7, -1.6, 2, 12));
  for (const d of [-1, 1]) solidStanding.push(wallBox(GATE_S + d * 5, 3.1, -3, 2, 14));
  { const b = new THREE.Box3(); for (const u of [-3.6, 3.6]) for (const off of [-0.2, -6.4]) { const p = rc(u, off); b.expandByPoint(new THREE.Vector3(p.x, 0, p.z)); } b.max.y = 13; solidFallen.push(b); }

  const stoneForms = [1, 2, 3, 4].map((k) => stoneForm(k));
  always.add(core.build(earthMaterial('heap', { name: 'Core of the footing' }), 'Core of the footing'), scatter('Field stones of the footing', stoneForms, stone, stones));
  always.add(rahabWall.build(brick, 'Rahab\'s stretch of the wall'), rahabHouse.build(plaster, 'Rahab\'s house (Josh 2:15)'), rahabWood.build(timber, 'Rahab\'s window'), city.build(plaster, 'Houses of the city'), beams.build(timber, 'House beams'), holes.build(dark, 'Doorways and windows'));
  standing.add(wall.build(brick, 'City wall of mudbrick'), infill.build(brick, 'City wall of mudbrick'), gateWood.build(timber, 'The shut gate (Josh 6:1)'), scatter('Gate footing', stoneForms, stone, gateStones), shelfHouses.build(plaster, 'Houses by the wall'), shelfWood.build(timber, 'House beams'), shelfHoles.build(dark, 'Doorways and windows'), towerBeams.build(timber, 'Tower beams'));
  group.traverse((m) => { m.userData.noLightmap = true; });
  void N;

  let state: WallState = 'standing';
  const colliders: THREE.Box3[] = [], extra: Record<WallState | 'both', THREE.Box3[]> = { standing: [], fallen: [], both: [] };
  const setState = (s: WallState) => {
    state = s; standing.visible = s === 'standing'; fallen.visible = s === 'fallen';
    colliders.length = 0; colliders.push(...(s === 'standing' ? solidStanding : solidFallen), ...extra.both, ...extra[s]);
  };
  setState('standing');
  return {
    group, always, standing, fallen, colliders, platforms: [] as THREE.Box3[], setState,
    get state() { return state; },
    /** more things that block the way: people, tents, trees */
    block(boxes: THREE.Box3[], when: WallState | 'both' = 'both') { extra[when].push(...boxes); setState(state); },
    floorY: (x: number, z: number) => floorAt(x, z, state),
    gate: { x: G.x, z: G.z, y: gy, nx: G.nx, nz: G.nz, half: GATE_HALF }, window: { ...rc(WIN.u, 0), y: WIN.y + WIN.h / 2, nx: R.nx, nz: R.nz },
    counts: { stones: stones.length + gateStones.length, houses: homes.length, towers: towers.length },
  };
}
export type Jericho = ReturnType<typeof buildJericho>;
