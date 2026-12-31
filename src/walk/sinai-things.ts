// What stands at the foot of the mountain. Written: bounds round it (Ex 19:12, 23); an altar and twelve pillars (24:4), the altar of earth
// or unhewn stone, with no steps (20:24–26); the first tablets broken at the foot (32:19); the calf burnt, ground to powder and scattered
// on the water (32:20), so only ashes and water are here and no calf; two tablets cut like the first (34:1, 4). No letters are drawn on
// any tablet: what they looked like is not told.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { addSmoke } from './render/atmosphere.ts';
import { rockMaterial } from './sinai-rock.ts';
import { stoneForm, scatter, type Copy } from './sinai-kit.ts';
import { ALTAR, ASHES, BOUNDS_Z, BROOK, N, POOL, rnd, TABLETS } from './sinai-plan.ts';
import type { WalkState } from './sinai-states.ts';

export const NEW_TABLETS = { x: 13.2, z: -33.4 };
/** The line of the bounds: heaps of stones with a low row between them, open where the way goes up. */
export const boundsAt = (x: number) => BOUNDS_Z + 2.2 * N(x * 0.03, 1.7, 121) + Math.max(0, Math.abs(x) - 60) * 0.10;
/** how far the row goes to each side; the walk ends there too */
export const BOUNDS_END = 240;
const GAP: readonly [number, number] = [3.2, 10.6], BROOK_X = -28.6;

type Floor = (x: number, z: number) => number;
/** What stops a walker along the line of the bounds, but for the way up and the brook; and what closes those two before the covenant. */
export function boundsSolids(floor: Floor): THREE.Box3[] {
  const out: THREE.Box3[] = [];
  for (let a = -BOUNDS_END; a < BOUNDS_END; a += 2) {
    const b = a + 2; if ((b > GAP[0] && a < GAP[1]) || (a < BROOK_X + 1.4 && b > BROOK_X - 1.4)) continue;
    const z0 = boundsAt(a), z1 = boundsAt(b), y = floor(a + 1, (z0 + z1) / 2);
    out.push(new THREE.Box3(new THREE.Vector3(a, y - 1, Math.min(z0, z1) - 0.2), new THREE.Vector3(b, y + 1.0, Math.max(z0, z1) + 0.2)));
  }
  return out;
}
export const boundsClosed = (floor: Floor): THREE.Box3[] => ([[7, 4.8], [BROOK_X, 2.8]] as const).map(([x, half]) => { const z = boundsAt(x), y = floor(x, z); return new THREE.Box3(new THREE.Vector3(x - half, y - 1.5, z - 0.5), new THREE.Vector3(x + half, y + 1.2, z + 0.5)); });

/** A stone tablet with a rounded head: worn edges, faces left a little rough; `cut` keeps only a part of it. */
function tablet(seed: number, w: number, h: number, d: number, fine: number, cut?: (x: number, y: number) => boolean): THREE.BufferGeometry {
  const X = Math.round(16 * fine), Y = Math.round(24 * fine), pos: number[] = [], idx: number[] = [], R = w / 2, n = X + 1;
  const top = (x: number) => h - R * 0.55 + 0.55 * Math.sqrt(Math.max(0, R * R - x * x));
  const side = (s: number) => {
    const first = pos.length / 3;
    for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) {
      const x = (i / X * 2 - 1) * R, y = j / Y * top(x), e = Math.min(R - Math.abs(x), y, top(x) - y);
      pos.push(x, y, s * (d / 2 - Math.max(0, 0.018 - e) * 0.9 + 0.0025 * N(x * 30, y * 30, seed) + 0.004 * N(x * 9, y * 9, seed + 1)));
    }
    return first;
  };
  const f = side(1), b = side(-1);
  const keep = (i: number, j: number) => { if (i < 0 || j < 0 || i >= X || j >= Y) return false; const x = ((i + 0.5) / X * 2 - 1) * R; return !cut || cut(x, (j + 0.5) / Y * top(x)); };
  const quad = (a: number, c: number, e: number, g: number) => idx.push(a, c, e, a, e, g);
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
    if (!keep(i, j)) continue;
    const a = j * n + i, F = f + a, B = b + a;
    quad(F, F + 1, F + n + 1, F + n); quad(B + 1, B, B + n, B + n + 1);
    if (!keep(i - 1, j)) quad(B, F, F + n, B + n);
    if (!keep(i + 1, j)) quad(F + 1, B + 1, B + n + 1, F + n + 1);
    if (!keep(i, j - 1)) quad(B, B + 1, F + 1, F);
    if (!keep(i, j + 1)) quad(F + n, F + n + 1, B + n + 1, B + n);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const out = g.toNonIndexed(); out.computeVertexNormals(); return out;
}

export interface ThingsOptions { floor: (x: number, z: number) => number; stoneMat: THREE.Material; clear: (x: number, z: number, room: number) => boolean }
export function buildThings(stage: Stage, o: ThingsOptions) {
  const phone = stage.tier === 'phone', { floor } = o, group = new THREE.Group(); group.name = 'At the foot of the mountain';
  type Solid = { box: THREE.Box3; when?: (s: WalkState) => boolean };
  const solids: Solid[] = [], Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const post = (x: number, z: number, r: number, h: number, when?: Solid['when']) => { const y = floor(x, z); solids.push({ box: new THREE.Box3(new THREE.Vector3(x - r, y - 1, z - r), new THREE.Vector3(x + r, y + h, z + r)), when }); };
  const lay = (x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, tilt: number, i: number, cell: number, tone = 1): Copy => {
    E.set((rnd(i, 61) - 0.5) * tilt, yaw, (rnd(i, 62) - 0.5) * tilt); Q.setFromEuler(E); const v = tone * (0.86 + 0.3 * rnd(i, 63));
    return { m: new THREE.Matrix4().compose(P.set(x, y, z), Q, S.set(sx, sy, sz)), c: C.setRGB(v, v * (0.95 + 0.06 * rnd(i, 64)), v * 0.95).clone(), cell };
  };
  const forms = [0, 1, 2, 3].map((i) => stoneForm(410 + i, 0.6, 2)), fine = phone ? forms.slice(0, 2) : forms;

  // ── the bounds (19:12, 23). What marked them is not written; heaps of stones are the plainest thing. ──────────────────────────────
  {
    const list: Copy[] = [], cellOf = (x: number) => Math.floor((x + 280) / 40); let k = 0;
    const row = (x: number, on: number) => { const z = boundsAt(x) + (rnd(k, 65) - 0.5) * 0.25, s = 0.22 + 0.22 * rnd(k, 66); list.push(lay(x, floor(x, z) + s * 0.28 + on, z, s * 1.3, s * 0.85, s, rnd(k, 67) * 6.3, 0.6, k, cellOf(x))); k++; };
    for (let x = -BOUNDS_END; x <= BOUNDS_END; x += (phone ? 0.52 : 0.36) * (Math.abs(x) > 90 ? 1.5 : 1)) { if ((x > GAP[0] && x < GAP[1]) || Math.abs(x - BROOK_X) < 1.6) continue; row(x + (rnd(k, 68) - 0.5) * 0.2, 0); if (rnd(k, 69) < 0.4) row(x, 0.24); }
    for (let x = -234; x <= BOUNDS_END - 3; x += 7.4) {
      let hx = x + (rnd(k, 70) - 0.5) * 1.6; if (hx > GAP[0] - 1 && hx < GAP[1] + 1) hx = hx < 7 ? GAP[0] - 0.4 : GAP[1] + 0.4;
      if (Math.abs(hx - BROOK_X) < 2.6) continue;
      const z = boundsAt(hx), y = floor(hx, z), tall = 0.86 + 0.32 * rnd(k, 71);
      for (let c = 0, h = 0.02; h < tall; c++) {
        const n = Math.max(1, 6 - c * 2 + (c === 1 ? 1 : 0)), r = n > 1 ? 0.40 * (1 - h / tall * 0.86) : 0; let up = 0;
        for (let j = 0; j < n; j++, k++) { const a = j / n * 6.283 + c * 0.7, s = 0.30 + 0.12 * rnd(k, 72); list.push(lay(hx + Math.cos(a) * r, y + h + s * 0.30, z + Math.sin(a) * r, s * 1.35, s * 0.78, s, a + 1.57, 0.4, k, cellOf(hx))); up = Math.max(up, s * 0.52); }
        h += up;
      }
      post(hx, z, 0.55, 1.1);
    }
    // a phone draws whole stones where its camera stands by the row, and plainer ones along the rest
    const by = (q: Copy) => { const x = q.m.elements[12]!; return x > -30 && x < 14; }, name = 'The bounds round the mountain (19:12; stones illustrative)';
    if (phone) group.add(scatter(name, fine, o.stoneMat, list.filter(by)), scatter(name, [0, 1, 2].map((i) => stoneForm(440 + i, 0.5, 1, 0.8)), o.stoneMat, list.filter((q) => !by(q))));
    else group.add(scatter(name, fine, o.stoneMat, list));
    // nobody steps over the line: the way up is through the opening
    for (const box of boundsSolids(floor)) solids.push({ box });
  }

  // before the covenant nobody goes up (19:12): the opening is closed with a row of the same stones
  const shut = new THREE.Group(); shut.name = 'The bounds, closed'; const early = (s: WalkState) => s === 'camp' || s === 'third';
  {
    const list: Copy[] = []; let k = 9000;
    for (let x = GAP[0] - 0.2; x < GAP[1] + 0.2; x += 0.34) for (const on of [0, 0.22, 0.42]) { if (on && rnd(k, 69) < on * 0.9) { k++; continue; } const z = boundsAt(x) + (rnd(k, 65) - 0.5) * 0.22, s = 0.26 + 0.2 * rnd(k, 66); list.push(lay(x, floor(x, z) + s * 0.28 + on, z, s * 1.3, s * 0.85, s, rnd(k, 67) * 6.3, 0.6, k, 1)); k++; }
    shut.add(scatter('The bounds, closed (19:12)', fine, o.stoneMat, list));
    // and where the brook runs through, stones stand in the water and beside it
    const ford: Copy[] = []; for (let x = BROOK_X - 2.1; x < BROOK_X + 2.1; x += 0.36) for (const on of [0, 0.24, 0.44]) { if (on && rnd(k, 69) < on * 0.8) { k++; continue; } const z = boundsAt(x) + (rnd(k, 65) - 0.5) * 0.3, s = 0.36 + 0.22 * rnd(k, 66); ford.push(lay(x, floor(x, z) + s * 0.24 + on, z, s * 1.3, s * 0.9, s, rnd(k, 67) * 6.3, 0.5, k, 1)); k++; }
    shut.add(scatter('The bounds, closed at the brook (19:12)', fine, o.stoneMat, ford));
    for (const box of boundsClosed(floor)) solids.push({ box, when: early });
  }

  // ── the altar and the twelve pillars (24:4) ───────────────────────────────────────────────────────────────────────────────────────
  const covenant = new THREE.Group(); covenant.name = 'The altar and the twelve pillars (24:4)';
  const built = (s: WalkState) => s !== 'camp' && s !== 'third';
  {
    const list: Copy[] = [], y = floor(ALTAR.x, ALTAR.z), W = 2.3, D = 2.3, H = 1.25; let k = 5000;
    for (let c = 0, h = 0; h < H - 0.05; c++) {
      const s = 0.30 + 0.05 * rnd(c, 73), inset = c * 0.035;
      for (const [turned, len, off] of [[0, W, D / 2], [0, W, -D / 2], [1, D, W / 2], [1, D, -W / 2]] as const) for (let u = -len / 2 + 0.1 + 0.18 * (c % 2); u < len / 2;) {
        const l = 0.34 + 0.30 * rnd(k, 74), m = Math.min(len / 2, u + l) - l / 2, e = Math.sign(off) * (Math.abs(off) - inset - 0.14);
        list.push(lay(ALTAR.x + (turned ? e : m), y + h + s * 0.46, ALTAR.z + (turned ? m : e), l * 1.12, s * 1.16, 0.44, turned ? 1.571 : 0, 0.14, k, 1, 1.05)); k++; u += l * 0.98;
      }
      h += s;
    }
    for (let i = 0; i < 46; i++, k++) list.push(lay(ALTAR.x + (rnd(k, 75) - 0.5) * (W - 0.5), y + H - 0.16, ALTAR.z + (rnd(k, 76) - 0.5) * (D - 0.5), 0.42, 0.30, 0.38, rnd(k, 77) * 6.3, 0.4, k, 1));
    covenant.add(scatter('The altar (24:4; unhewn stone, 20:25)', forms, o.stoneMat, list));
    const wood = new THREE.MeshStandardMaterial({ name: 'Wood on the altar', color: '#4a3526', roughness: 0.95 }), logs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, 1, 7), wood, 22); logs.name = 'Wood laid on the altar';
    for (let i = 0; i < 22; i++) { const c = Math.floor(i / 6), j = i % 6 - 2.5, over = c % 2 === 1; Q.setFromEuler(E.set(Math.PI / 2, 0, (over ? Math.PI / 2 : 0) + 0.16 * (rnd(i, 78) - 0.5))); logs.setMatrixAt(i, new THREE.Matrix4().compose(P.set(ALTAR.x + (over ? 0 : j * 0.21), y + H + 0.08 + c * 0.10, ALTAR.z + (over ? j * 0.21 : 0)), Q, S.set(1, 1.25 + 0.3 * rnd(i, 79), 1))); }
    logs.castShadow = logs.receiveShadow = true; logs.userData.noLightmap = true; logs.computeBoundingSphere(); covenant.add(logs);
    post(ALTAR.x, ALTAR.z, 1.3, 1.4, built);
    const chocks: Copy[] = [];
    for (let i = 0; i < 12; i++) {
      const a = -2.72 + i / 11 * 2.30, r = 6.7 + 0.25 * (rnd(i, 81) - 0.5), x = ALTAR.x + Math.cos(a) * r, z = ALTAR.z + Math.sin(a) * r, h = 1.75 + 0.55 * rnd(i, 82), w = 0.52 + 0.16 * rnd(i, 83);
      const c = lay(x, floor(x, z) + h * 0.44, z, w * 1.18, h * 1.12, w * 0.92, -a + (rnd(i, 85) - 0.5) * 0.7, 0.13, 700 + i, 2, 1.06), m = new THREE.InstancedMesh(stoneForm(500 + i, 0.80, phone ? 3 : 5, 0.35), o.stoneMat, 1);
      m.name = 'A pillar of stone, one for each tribe (24:4)'; m.setMatrixAt(0, c.m); m.setColorAt(0, c.c); m.castShadow = m.receiveShadow = true; m.userData.noLightmap = m.userData.noWear = true; m.computeBoundingSphere(); covenant.add(m); post(x, z, 0.36, 2, built);
      for (let j = 0; j < 7; j++) { const b = j / 7 * 6.283, s = 0.16 + 0.12 * rnd(i * 9 + j, 86); chocks.push(lay(x + Math.cos(b) * w * 0.62, floor(x, z) + s * 0.25, z + Math.sin(b) * w * 0.6, s * 1.3, s, s, b, 0.6, 900 + i * 9 + j, 3)); }
    }
    covenant.add(scatter('Stones that hold the pillars', fine, o.stoneMat, chocks));
  }

  // ── the first tablets, broken (32:19) ─────────────────────────────────────────────────────────────────────────────────────────────
  const broken = new THREE.Group(); broken.name = 'The first tablets, broken under the mountain (32:19)';
  const slab = rockMaterial({ phone, stone: true, clean: true, name: 'Tablets of stone' });
  const one = (g: THREE.BufferGeometry, name: string, parent: THREE.Object3D, x: number, y: number, z: number, e: THREE.Euler, tone: number) => { const m = new THREE.InstancedMesh(g, slab, 1); m.name = name; m.setMatrixAt(0, new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(e), S.set(1, 1, 1))); m.setColorAt(0, C.setRGB(tone, tone, tone * 0.98)); m.castShadow = m.receiveShadow = true; m.userData.noLightmap = m.userData.noWear = true; m.computeBoundingSphere(); parent.add(m); };
  {
    // each tablet is cut by the same few cracks into pieces that would fit together again
    const T = { w: 0.46, h: 0.66, d: 0.075 }, over = (x: number, y: number, a: number, c: number) => (Math.cos(a) * x + Math.sin(a) * y > c ? 1 : 0);
    const parts: ((x: number, y: number) => number)[] = [(x, y) => over(x, y, 1.25 + 0.2 * Math.sin(y * 9), 0.34) + 2 * over(x, y, 0.35 + 0.15 * Math.sin(x * 13), 0.10), (x, y) => over(x, y, 1.9 + 0.2 * Math.sin(x * 11), 0.30) + 2 * over(x, y, -0.3 + 0.2 * Math.sin(y * 8), -0.12)];
    parts.forEach((id, t) => {
      const gx = TABLETS.x + (t ? 0.62 : -0.34), gz = TABLETS.z + (t ? 0.22 : -0.12), turn = t ? 0.5 : -0.35, cs = Math.cos(turn), sn = Math.sin(turn);
      for (let q = 0; q < 4; q++) {
        const g = tablet(640 + t, T.w, T.h, T.d, phone ? 2.2 : 4, (x, y) => id(x, y) === q); if ((g.attributes.position?.count ?? 0) < 9) continue;
        g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()), i = t * 9 + q; g.translate(-c.x, -c.y, -c.z);
        const out = 1.55 + 0.5 * rnd(i, 87), lx = c.x * out, ly = (c.y - T.h / 2) * out, x = gx + lx * cs + ly * sn, z = gz + lx * sn - ly * cs, lift = rnd(i, 88) < 0.35 ? 0.10 : 0;
        one(g, 'A piece of the first tablets', broken, x, floor(x, z) + T.d * 0.45 + lift * 0.6, z, new THREE.Euler(-Math.PI / 2 + (rnd(i, 89) - 0.5) * 0.2 + lift * 2.4, (rnd(i, 90) - 0.5) * 0.25, -turn + (rnd(i, 91) - 0.5) * 0.7), 0.80);
      }
    });
    const chips: Copy[] = [];
    for (let i = 0; i < 60; i++) { const a = rnd(i, 92) * 6.283, r = 0.2 + 1.3 * rnd(i, 93) ** 0.7, x = TABLETS.x + 0.1 + Math.cos(a) * r, z = TABLETS.z + Math.sin(a) * r * 0.8, s = 0.02 + 0.06 * rnd(i, 94) ** 2; chips.push(lay(x, floor(x, z) + s * 0.3, z, s * 1.6, s * 0.6, s, rnd(i, 95) * 6, 0.6, 1300 + i, 1, 0.8)); }
    broken.add(scatter('Chips of the tablets', fine, slab, chips, { cast: false }));
  }

  // ── the ashes (32:20) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const ash = new THREE.Group(); ash.name = 'Ashes, where the calf was burnt (32:20; no calf is shown)';
  {
    const p: number[] = [], ix: number[] = [], K = 14, U = 56;
    for (let r = 0; r <= K; r++) for (let u = 0; u < U; u++) {
      const a = u / U * 6.283, t = r / K, R = 1.75 * t * (1 + 0.30 * N(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 131)), x = ASHES.x + Math.cos(a) * R, z = ASHES.z + Math.sin(a) * R;
      p.push(x, floor(x, z) + 0.24 * (1 - t ** 1.7) * (0.75 + 0.5 * N(x * 2, z * 2, 133)) + 0.012 - 0.05 * t ** 6, z);
      if (r < K) { const q = r * U + u, b = r * U + (u + 1) % U; ix.push(q, b, b + U, q, b + U, q + U); }
    }
    const heap = new THREE.BufferGeometry(); heap.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); heap.setIndex(ix); heap.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ name: 'Ashes', color: '#6e6862', roughness: 1, side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 }); mat.userData.noWear = true;
    mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `{ vec3 p = vFogWorld; float a = walkNoise3(p * 2.3), b = walkNoise3(p * 7.7 + 3.0), c = walkNoise3(p * 57.0), e = walkNoise3(p * 131.0); float q = a * 0.45 + b * 0.35 + c * 0.20; vec3 k = mix(vec3(0.085, 0.074, 0.067), vec3(0.265, 0.245, 0.228), smoothstep(0.30, 0.68, q)); k *= 0.72 + 0.56 * e; k = mix(k, vec3(0.028), 0.8 * smoothstep(0.70, 0.84, c)); diffuseColor.rgb = k; float r = length(p.xz - vec2(${ASHES.x.toFixed(2)}, ${ASHES.z.toFixed(2)})); diffuseColor.a = 1.0 - smoothstep(0.70, 1.55, r + 0.75 * (b - 0.5) + 0.35 * (c - 0.5)); }`); };
    mat.customProgramCacheKey = () => 'sinai-ash';
    const m = new THREE.Mesh(heap, mat); m.name = 'Ashes'; m.receiveShadow = true; m.userData.noLightmap = m.userData.noWear = true; ash.add(m);
    const logs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.042, 1, 6), new THREE.MeshStandardMaterial({ name: 'Charred wood', color: '#17120f', roughness: 0.9 }), 12); logs.name = 'Charred wood';
    for (let i = 0; i < 12; i++) { const a = rnd(i, 101) * 6.283, r = 0.2 + 0.9 * rnd(i, 102), x = ASHES.x + Math.cos(a) * r, z = ASHES.z + Math.sin(a) * r; logs.setMatrixAt(i, new THREE.Matrix4().compose(P.set(x, floor(x, z) + 0.24 * (1 - r / 1.5) + 0.05, z), Q.setFromEuler(E.set(Math.PI / 2 + 0.2 * (rnd(i, 103) - 0.5), 0, rnd(i, 104) * 3.14)), S.set(1, 0.25 + 0.5 * rnd(i, 105), 1))); }
    logs.castShadow = logs.receiveShadow = true; logs.userData.noLightmap = true; logs.computeBoundingSphere(); ash.add(logs);
  }

  // ── the water (32:20; Deut 9:21: the brook that descended out of the mountain) ────────────────────────────────────────────────────
  const water = new THREE.Group(); water.name = 'The brook that came down from the mountain (Deut 9:21)';
  let wet: THREE.MeshStandardMaterial | undefined; const powder = { value: 0 }, time = { value: 0 };
  {
    const p: number[] = [], ix: number[] = [], curve = new THREE.CatmullRomCurve3(BROOK.slice(2).map(([x, z]) => new THREE.Vector3(x, 0, z))), n = 60, m = 6;
    for (let i = 0; i <= n; i++) {
      const c = curve.getPoint(i / n), t = curve.getTangent(i / n), y = floor(c.x, c.z) + 0.10, w = 0.62 + 0.25 * N(i * 0.2, 4, 141);
      for (let j = 0; j <= m; j++) { const e = (j / m - 0.5) * 2 * w; p.push(c.x - t.z * e, y, c.z + t.x * e); if (i < n && j < m) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
    }
    const first = p.length / 3, U = 40, y = floor(POOL.x, POOL.z) + 0.20;
    for (let r = 0; r <= 4; r++) for (let u = 0; u < U; u++) { const a = u / U * 6.283, t = r / 4 * (1.12 + 0.1 * N(Math.cos(a), Math.sin(a), 143)); p.push(POOL.x + Math.cos(a) * POOL.rx * t, y, POOL.z + Math.sin(a) * POOL.rz * t); if (r < 4) { const q = first + r * U + u, b = first + r * U + (u + 1) % U; ix.push(q, b, b + U, q, b + U, q + U); } }
    const g = new THREE.BufferGeometry(), up = new Float32Array(p.length); for (let i = 1; i < up.length; i += 3) up[i] = 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setIndex(ix);
    const mat = new THREE.MeshStandardMaterial({ name: 'Water of the brook', color: '#3d3a2c', roughness: 0.2, metalness: 0, envMapIntensity: 0.4, transparent: true, opacity: 0.72, side: THREE.DoubleSide }); mat.userData.noWear = true;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = time; sh.uniforms.uAsh = powder;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, uAsh;')
        .replace('#include <map_fragment>', `{ vec3 p = vFogWorld; float d = distance(p.xz, vec2(${POOL.x.toFixed(2)}, ${POOL.z.toFixed(2)}));
          float s = walkNoise3(vec3(p.xz * 1.4 + 0.5 * walkNoise3(vec3(p.xz * 0.9, uT * 0.05)), uT * 0.03)) * 0.6 + walkNoise3(vec3(p.xz * 5.0, uT * 0.06)) * 0.4;
          float k = uAsh * smoothstep(0.42, 0.66, s) * (1.0 - smoothstep(1.6, 3.4, d)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.28, 0.255), k); diffuseColor.a = mix(diffuseColor.a, 0.95, k); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 q = vFogWorld.xz, e = vec2(0.03, 0.0); vec2 f = vec2(5.0, 3.2); float a = walkNoise3(vec3(q * f, uT * 1.1)), b = walkNoise3(vec3((q + e.xy) * f, uT * 1.1)), c = walkNoise3(vec3((q + e.yx) * f, uT * 1.1));
          normal = normalize(faceDirection * (viewMatrix * vec4((a - b) * 0.45, 1.0, (a - c) * 0.45, 0.0)).xyz); }`);
    };
    wet = mat; mat.customProgramCacheKey = () => 'sinai-water'; stage.onFrame((_d, t) => { time.value = t; });
    const w = new THREE.Mesh(g, mat); w.name = 'Water'; w.receiveShadow = true; w.renderOrder = 2; w.userData = { noCast: true, noLightmap: true, noWear: true, dynamic: true }; water.add(w);
    const edge: Copy[] = [];
    for (let i = 0; i < (phone ? 120 : 240); i++) { const c = curve.getPoint(rnd(i, 111)), t = curve.getTangent(rnd(i, 111)), e = (rnd(i, 112) < 0.5 ? -1 : 1) * (0.7 + 0.7 * rnd(i, 113)), x = c.x - t.z * e, z = c.z + t.x * e, s = 0.12 + 0.34 * rnd(i, 114) ** 2; if (o.clear(x, z, 0.4)) continue; edge.push(lay(x, floor(x, z) + s * 0.18, z, s * 1.3, s * 0.8, s, rnd(i, 115) * 6.3, 0.5, 2000 + i, 4)); }
    water.add(scatter('Stones by the brook', fine, o.stoneMat, edge));
  }

  // ── the second tablets (34:1, 4), cut and not yet written on, by the way up ───────────────────────────────────────────────────────
  const second = new THREE.Group(); second.name = 'Two tablets cut like the first, not yet written on (34:1, 4)';
  {
    const { x, z } = NEW_TABLETS, y = floor(x, z), rest = lay(x, y + 0.36, z - 0.62, 2.5, 1.25, 1.05, 0.12, 0.05, 1501, 1);
    second.add(scatter('The rock they lean on', [stoneForm(431, 0.72, phone ? 3 : 4, 0.4)], o.stoneMat, [rest]));
    one(tablet(650, 0.46, 0.66, 0.075, 1.5), 'A new tablet', second, x - 0.32, y + 0.02, z + 0.12, new THREE.Euler(-0.30, 0.10, 0.03), 0.80);
    one(tablet(652, 0.46, 0.66, 0.075, 1.5), 'A new tablet', second, x + 0.33, y + 0.02, z + 0.10, new THREE.Euler(-0.27, -0.12, -0.04), 0.76);
    const chips: Copy[] = [];
    for (let i = 0; i < 150; i++) { const a = rnd(i, 117) * 6.283, r = 0.25 + 1.5 * rnd(i, 118), cx = x + Math.cos(a) * r, cz = z + 0.7 + Math.sin(a) * r * 0.7, s = 0.015 + 0.065 * rnd(i, 119) ** 2.4; chips.push(lay(cx, floor(cx, cz) + s * 0.3, cz, s * 1.8, s * 0.5, s, rnd(i, 116) * 6, 0.6, 1600 + i, 1, 0.8)); }
    second.add(scatter('Chips from the cutting', fine, slab, chips, { cast: false })); post(x, z - 0.5, 1.15, 1.0, (s) => s === 'second');
  }

  group.add(shut, covenant, broken, ash, second, water); stage.scene.add(group); stage.addStatic(group, { wear: false });
  const smoke = addSmoke(stage, { sources: [new THREE.Vector3(ASHES.x, floor(ASHES.x, ASHES.z) + 0.2, ASHES.z)], height: 2.6, puffs: 9, width: 0.9, opacity: 0.12, shear: [0.35, 0.1], speed: 0.4, color: 0xb9b3aa });
  return {
    group,
    /** what is there at each point of the account */
    setState(s: WalkState) {
      shut.visible = early(s); covenant.visible = built(s); broken.visible = s === 'broken'; ash.visible = s === 'broken' || s === 'second'; smoke.visible = s === 'broken'; second.visible = s === 'second';
      if (wet) wet.opacity = s === 'third' ? 0.2 : 0.72;
      powder.value = s === 'broken' ? 1 : s === 'second' ? 0.25 : 0;
    },
    /** the boxes a walker cannot pass, for the things that stand at that point of the account */
    solids: (s: WalkState) => solids.filter((b) => !b.when || b.when(s)).map((b) => b.box),
  };
}
