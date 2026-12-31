// The mountain as it stands: one mesh, close where the path goes and wider farther off, its walls pushed out and in so that they
// overhang; the rock with the cleft (33:22) as its own wall; and the fallen blocks at the foot, each its own stone.
import * as THREE from 'three';
import { stoneForm, scatter, type Copy } from './sinai-kit.ts';
import { rockMaterial } from './sinai-rock.ts';
import { LOOKS } from './render/looks.ts';
import { ALTAR, ASHES, CLEFT, mountain, N, offBrook, offPath, PATH, plain, POOL, rnd, SHELF, shelfEdge, TABLETS } from './sinai-plan.ts';

const ss = THREE.MathUtils.smoothstep;
/** Lines of the grid: `fine` apart from a to b, growing outward to at most `most`. */
function lines(from: number, a: number, b: number, to: number, fine: number, grow: number, most: number): number[] {
  const mid: number[] = [], n = Math.round((b - a) / fine); for (let i = 0; i <= n; i++) mid.push(a + (b - a) * i / n);
  const lo: number[] = [], hi: number[] = [];
  for (let x = a, s = fine; x > from;) { s = Math.min(most, s * grow); x -= s; lo.unshift(x); }
  for (let x = b, s = fine; x < to;) { s = Math.min(most, s * grow); x += s; hi.push(x); }
  return [...lo, ...mid, ...hi];
}
const at = (l: number[], x: number) => { let a = 0, b = l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l[m]! <= x) a = m; else b = m; } return a; };

export function buildMountain(o: { phone: boolean; clear: (x: number, z: number, room: number) => boolean }) {
  const { phone } = o, group = new THREE.Group(); group.name = 'The mountain (its place is debated; this is no survey)';
  const xs = lines(-760, -52, 52, 760, phone ? 1.7 : 1.05, phone ? 1.055 : 1.035, phone ? 13 : 6), zs = lines(-860, -182, -44, -26, phone ? 1.7 : 1.05, phone ? 1.05 : 1.032, phone ? 13 : 6);
  const nx = xs.length, nz = zs.length, y0 = new Float32Array(nx * nz), pos = new Float32Array(nx * nz * 3), scree = new Float32Array(nx * nz), info = { scree: 0 };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = xs[i]!, z = zs[j]!, k = j * nx + i; y0[k] = Math.max(mountain(x, z, info), plain(x, z) - 2.5); scree[k] = info.scree; }
  // the walls lean out and in: each point is moved along the fall of the slope by a noise that changes with height, never near the path
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = xs[i]!, z = zs[j]!, h = y0[k]!, a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(nz - 1, j + 1);
    const gx = (y0[j * nx + b]! - y0[j * nx + a]!) / (xs[b]! - xs[a]!), gz = (y0[d * nx + i]! - y0[c * nx + i]!) / (zs[d]! - zs[c]!), g = Math.hypot(gx, gz);
    const free = Math.abs(x) < 70 && z > -195 ? ss(Math.min(offPath(x, z).d - 4, (shelfEdge(x, z) - 1.15) * 11), 0, 9) : 1;
    const push = free * ss(g, 1.1, 3) * (3.2 * N(h * 0.085 + x * 0.013, z * 0.017 + x * 0.02, 81) + 1.4 * N(h * 0.27, x * 0.07 + z * 0.05, 83));
    pos[k * 3] = x + gx / (g || 1) * push; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z + gz / (g || 1) * push;
  }
  // Which places the sun reaches, for each of the three suns, and how much sky each sees: marched over the heights once. The shadow map
  // reaches only the people's own ground; a mountain that throws no shadow on itself is a picture of one.
  const shade = new Float32Array(nx * nz * 4).fill(1);
  {
    const L = LOOKS.sinai, suns = [L.sun, L.variants!.cloud!.sun!, L.variants!.late!.sun!].map((s) => { const e = s.elevation * Math.PI / 180, a = s.azimuth * Math.PI / 180; return [Math.sin(a), Math.tan(e), Math.cos(a)] as const; });
    // an even copy of the heights, quick to read
    const G = phone ? 7 : 4, gw = Math.ceil(1520 / G), gh = Math.ceil(840 / G), H = new Float32Array(gw * gh); { let j = 0; for (let b = 0; b < gh; b++) { const z = -860 + b * G; while (j < nz - 2 && zs[j + 1]! < z) j++; let i = 0; for (let a = 0; a < gw; a++) { const x = -760 + a * G; while (i < nx - 2 && xs[i + 1]! < x) i++; H[b * gw + a] = y0[j * nx + i]!; } } }
    const high = (x: number, z: number) => { const a = Math.round((x + 760) / G), b = Math.round((z + 860) / G); return a < 0 || b < 0 || a >= gw || b >= gh ? -99 : H[b * gw + a]!; };
    const ways = phone ? 6 : 8;
    for (let k = 0; k < nx * nz; k++) {
      const x = pos[k * 3]!, y = pos[k * 3 + 1]!, z = pos[k * 3 + 2]!; if (y < -1) continue;
      suns.forEach(([dx, dy, dz], s) => { let lit = 1; for (let d = G * 1.6, st = G; d < 460; d += st, st *= 1.13) { const r = y + 1 + dy * d, q = high(x + dx * d, z + dz * d); if (r > 600) break; const e = (r - q) / (d * 0.045 + 1.2); if (e < 1) { lit = Math.min(lit, Math.max(0, 0.5 + e * 0.5)); if (lit <= 0) break; } } shade[k * 4 + s] = lit; });
      let sky = 0; for (let w = 0; w < ways; w++) { const a = w / ways * 6.283 + 0.3, dx = Math.cos(a), dz = Math.sin(a); let t = 0; for (let d = G * 1.3; d < 150; d *= 1.75) t = Math.max(t, (high(x + dx * d, z + dz * d) - y) / d); sky += 1 / (1 + t * t); } shade[k * 4 + 3] = sky / ways;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; let up = false;
    for (const q of [a, b, c, d]) if (y0[q]! > plain(pos[q * 3]!, pos[q * 3 + 2]!) - 0.9) { up = true; break; }
    if (!up) continue;
    if (Math.abs(y0[a]! - y0[d]!) < Math.abs(y0[b]! - y0[c]!)) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('scree', new THREE.BufferAttribute(scree, 1)); g.setAttribute('shade', new THREE.BufferAttribute(shade, 4)); g.setIndex(idx); g.computeVertexNormals();
  const mat = rockMaterial({ phone }); mat.shadowSide = THREE.BackSide;   // the slopes turned from the sun throw the shadow: a lit slope never throws one on itself
  // parts, so that only what is in the picture is drawn
  const parts = new Map<string, number[]>();
  for (let t = 0; t < idx.length; t += 3) { const q = idx[t]! * 3, x = pos[q]!, z = pos[q + 2]!, key = `${x < -190 ? 0 : x < -60 ? 1 : x < 60 ? 2 : x < 190 ? 3 : 4}:${z > -200 ? 0 : z > -400 ? 1 : 2}`; let l = parts.get(key); if (!l) parts.set(key, l = []); l.push(idx[t]!, idx[t + 1]!, idx[t + 2]!); }
  for (const [key, l] of parts) {
    const part = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'scree', 'shade']) part.setAttribute(n, g.attributes[n]!); part.setIndex(l);
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (const q of l) box.expandByPoint(v.set(pos[q * 3]!, pos[q * 3 + 1]!, pos[q * 3 + 2]!)); part.boundingBox = box; part.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(part, mat); m.name = `The mountain ${key}`; m.receiveShadow = true; m.castShadow = true; m.userData.dynamic = m.userData.noLightmap = m.userData.noWear = true; group.add(m);
  }
  /** height of the drawn ground (between the lines, as the triangles have it, near the path where nothing is pushed aside) */
  const drawn = (x: number, z: number): number => {
    if (z > zs[nz - 1]! || z < zs[0]! || x < xs[0]! || x > xs[nx - 1]!) return -99;
    const i = at(xs, x), j = at(zs, z), u = (x - xs[i]!) / (xs[i + 1]! - xs[i]!), v = (z - zs[j]!) / (zs[j + 1]! - zs[j]!), k = j * nx + i;
    return (y0[k]! * (1 - u) + y0[k + 1]! * u) * (1 - v) + (y0[k + nx]! * (1 - u) + y0[k + nx + 1]! * u) * v;
  };

  // ── the rock with a cleft (33:21–22): a wall of its own over the shelf. Which rock it was is not written. ─────────────────────────
  {
    const W = 36, H = 27, us: number[] = [], hs: number[] = [], du = phone ? 0.55 : 0.32, dh = phone ? 0.6 : 0.36;
    for (let u = -W / 2; u <= W / 2;) { us.push(u); u += Math.abs(u) < 2.6 ? (phone ? 0.16 : 0.085) : du; } for (let h = -2; h <= H; h += dh) hs.push(h);
    const p: number[] = [], sc: number[] = [], sh: number[] = [], ix: number[] = [];
    for (const h of hs) for (const u of us) {
      const mid = 0.5 * N(h * 0.22, 3.3, 91) + 0.05 * h * 0.6 - 0.3, t = h / H, half = Math.max(0.001, (1.45 - 0.062 * Math.max(0, h)) * (1 + 0.22 * N(h * 0.5, 9.1, 93))), e = Math.abs(u - mid) / half;
      let out = 1.9 * N(u * 0.11, h * 0.10, 95) + 0.8 * N(u * 0.32, h * 0.27, 97) + 0.28 * N(u * 0.9, h * 0.8, 99);
      const q = u / 4.3 + 0.35 * N(h * 0.1, 1.1, 101); out += 1.1 * Math.abs((q - Math.floor(q)) - 0.5) - 0.5 * ss((h / 5.2 + 0.3 * N(u * 0.12, 2.2, 103)) % 1, 0.86, 1);
      out -= 9.5 * Math.max(0, t) ** 2.1 + 0.012 * u * u + 0.4 + 5 * ss(Math.abs(u) / (W / 2) + 0.10 * N(h * 0.05, 6.6, 107) + 0.16 * t, 0.62, 1.1);                                                        // leans back, and rounds off at the ends and the top
      const deep = 5.6 * (1 - ss(e, 0.62, 1.12)) * ss(H * 0.80 - h, 0, 2.5) * (0.88 + 0.2 * N(h * 0.6, 4.4, 105)); out -= deep;
      const x = CLEFT.x + u - 0.06 * out, z = CLEFT.z + out; p.push(x, SHELF.y + h * (1 - 0.34 * ss(Math.abs(u + 3), 3, 17) - 0.22 * (0.5 + 0.5 * N(u * 0.16, 8.8, 109)) * ss(h, 6, 20)), z); sc.push(0);
      { const i = at(xs, x), j = at(zs, SHELF.z - 5), q = (j * nx + i) * 4, open = 1 - 0.72 * Math.min(1, deep / 4.5); sh.push(shade[q]!, shade[q + 1]!, shade[q + 2]!, open * (0.62 + 0.3 * ss(h, 0, 5))); }
    }
    const n = us.length; for (let j = 0; j < hs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    const wall = new THREE.BufferGeometry(); wall.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); wall.setAttribute('scree', new THREE.Float32BufferAttribute(sc, 1)); wall.setAttribute('shade', new THREE.Float32BufferAttribute(sh, 4)); wall.setIndex(ix); wall.computeVertexNormals();
    const m = new THREE.Mesh(wall, mat); m.name = 'A cleft in the rock (33:22; which rock is not written)'; m.castShadow = m.receiveShadow = true; m.userData.dynamic = m.userData.noLightmap = m.userData.noWear = true; group.add(m);
  }

  // ── fallen blocks ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const stoneMat = rockMaterial({ phone, stone: true, name: 'Fallen granite' }), list: Copy[] = [], small: Copy[] = [], blocks: { x: number; z: number; r: number; y: number }[] = [];
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const floor = (x: number, z: number) => Math.max(plain(x, z), drawn(x, z));
  const put = (to: Copy[], x: number, z: number, s: number, i: number, sink: number) => {
    E.set((rnd(i, 21) - 0.5) * 0.7, rnd(i, 22) * 6.283, (rnd(i, 23) - 0.5) * 0.7); Q.setFromEuler(E); const h = s * (0.62 + 0.4 * rnd(i, 24)), y = floor(x, z) + h * (0.5 - sink), v = 0.86 + 0.3 * rnd(i, 25);
    to.push({ m: new THREE.Matrix4().compose(P.set(x, y, z), Q, S.set(s * (0.95 + 0.5 * rnd(i, 26)), h, s)), c: C.setRGB(v, v * (0.95 + 0.06 * rnd(i, 27)), v * 0.95).clone(), cell: Math.floor((x + 400) / 70) * 50 + Math.floor((z + 400) / 60) });
  };
  const kept = (x: number, z: number, r: number) => o.clear(x, z, r + 0.6) || offPath(x, z).d < 1.5 + r || shelfEdge(x, z) < 1.02 + r / 9 || offBrook(x, z) < 0.5 + r * 0.6 || Math.hypot(x - ALTAR.x, z - ALTAR.z) < 11.5 + r || Math.hypot(x - TABLETS.x, z - TABLETS.z) < 3.4 + r || Math.hypot(x - ASHES.x, z - ASHES.z) < 2.2 + r || Math.hypot(x - POOL.x, z - POOL.z) < 3 + r;
  for (let i = 0, n = 0; n < (phone ? 420 : 1000) && i < 9000; i++) {
    const wide = rnd(i, 11) < 0.4 ? 58 : 250, x = 4 + (rnd(i, 12) - 0.5) * 2 * wide, z = -36 - 125 * rnd(i, 13) ** 1.5 + 8 * (rnd(i, 14) - 0.5); if (z < -178) continue;
    const s = 0.45 + 4.6 * rnd(i, 15) ** 5 + 0.9 * rnd(i, 16) ** 2, hill = Math.abs(floor(x + 1.5, z) - floor(x - 1.5, z)) + Math.abs(floor(x, z + 1.5) - floor(x, z - 1.5)); if (hill > 4.4 || kept(x, z, s * 0.62)) continue;
    n++; put(list, x, z, s, i, 0.2 + 0.18 * rnd(i, 17)); if (s > 0.75) blocks.push({ x, z, r: s * 0.55, y: floor(x, z) + s * 0.4 });
  }
  const spots: [number, number, number][] = [[-14, -22, 18], [28, -30, 20], [12, -56, 20], [18, -100, 22], [-4, -140, 18], [0, -160, 13], [6, -36, 12]];
  spots.forEach(([cx, cz, r], c) => { for (let i = 0; i < (phone ? 170 : 460); i++) { const k = 20000 + c * 1000 + i, a = rnd(k, 31) * 6.283, d = Math.sqrt(rnd(k, 32)) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, s = 0.03 + 0.24 * rnd(k, 33) ** 4; if (offPath(x, z).d < 0.7 && s > 0.08 || Math.hypot(x - ALTAR.x, z - ALTAR.z) < 2.2) continue; put(small, x, z, s, k, 0.12); } });
  // broken stone along the way up: thrown to its sides, small enough to step over (the trodden middle is clear)
  const edge: Copy[] = [];
  for (let l = 2; l < PATH.length; l++) { const a = PATH[l - 1]!, b = PATH[l]!, n = phone ? 56 : 300; for (let i = 0; i < n; i++) { const k = 40000 + l * 400 + i, t = rnd(k, 41), side = rnd(k, 42) < 0.5 ? -1 : 1, d = side * (0.8 + 8 * rnd(k, 43) ** 1.6), len = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / len * d, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / len * d, s = 0.07 + 0.48 * rnd(k, 44) ** 3.2; if (offPath(x, z).d < 0.65 + s * 0.6 || o.clear(x, z, s * 0.4)) continue; put(edge, x, z, s, k, 0.2); } }
  const forms = [0, 1, 2, 3, 4].map((i) => stoneForm(300 + i, 0.62 + 0.1 * (i % 3), phone ? 3 : 5, 0.38)), fine = [0, 1, 2].map((i) => stoneForm(330 + i, 0.45, 1));
  group.add(scatter('Stones beside the way', [0, 1, 2, 3].map((i) => stoneForm(350 + i, 0.55, phone ? 2 : 3, 0.3)), stoneMat, edge), scatter('Fallen blocks', forms, stoneMat, list), scatter('Small stones', fine, stoneMat, small, { cast: false }));
  return { group, material: mat, stoneMat, drawn, floor, blocks };
}

/** What of the mountain a walker cannot pass: the rock with the cleft, and the fallen blocks. */
export function mountainSolids(blocks: readonly { x: number; z: number; r: number; y: number }[]): THREE.Box3[] {
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  return [box(CLEFT.x - 17, CLEFT.x + 17, 40, 76, CLEFT.z - 14, CLEFT.z + 1), ...blocks.map((b) => box(b.x - b.r, b.x + b.r, b.y - 3, b.y + b.r * 0.7, b.z - b.r, b.z + b.r))];
}
