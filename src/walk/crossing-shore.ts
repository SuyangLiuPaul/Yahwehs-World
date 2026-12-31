// The two shores, the bed of the sea and the hills that shut the camp in (Ex 14:2-3, 9, 21-22, 29), the tents by the water, and what was seen of
// the Egyptians from the camp: dust far off, and lights (14:9-10). Written are the camp by the sea, the dry ground and the far shore; how any of
// it looked is not. What the sea leaves on its bed - ribbed sand, shells, weed, wet edges - is what sea beds have.
import * as THREE from 'three';
import { buildGround, Tracks } from './terrain/ground.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import { addFire, addSmoke } from './render/atmosphere.ts';
import { conformModel, loadModel } from './render/life.ts';
import { libraryMaterial } from './library/materials.ts';
import { buildHillDress } from './hill-dress.ts';
import { FOOTING } from './terrain/ground.ts';
import { rockMaterial } from './sinai-rock.ts';
import { type Copy, scatter, stoneForm } from './sinai-kit.ts';
import { CLOTH, roofAt, tentForm, TENTS } from './sinai-tents.ts';
import type { Stage } from './render/stage.ts';
import type { Look } from './render/looks.ts';
import { sunVector } from './render/looks.ts';
import { CROSSING_LOOK } from './crossing-look.ts';
import { BOWLS, farHeight, ground, HALF, halfWidth, height, hills, MOSES, N, offshore, PILLAR, rnd, routeAt } from './crossing-plan.ts';
import type { WalkState } from './crossing-states.ts';

const ss = THREE.MathUtils.smoothstep;
export type Clear = (x: number, z: number, room: number) => boolean;
type Tent = { x: number; z: number; yaw: number; l: number; w: number; h: number; form: number };
const lines = (a: number, b: number, fine: number, end: [number, number], grow: number) => { const n = Math.round((b - a) / fine), out = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); for (let v = b, s = fine; v < end[1];) { s *= grow; v = Math.min(end[1], v + s); out.push(v); } for (let v = a, s = fine; v > end[0];) { s *= grow; v = Math.max(end[0], v - s); out.unshift(v); } return out; };

export function buildShore(stage: Stage, o: { clear: Clear; still: boolean }) {
  const phone = stage.tier === 'phone', group = new THREE.Group(); group.name = 'The shores and the bed of the sea';

  // ── where feet, water and wind have been ─────────────────────────────────────────────────────────────────────────────────────────
  const tracks = new Tracks([-264, -64, 528, 128], phone ? 2 : 4);
  for (let i = 0; i < 7; i++) { const lane = -0.9 + i * 0.3, pts: [number, number][] = []; for (let k = 0; k <= 26; k++) { const x = -214 + 17.4 * k; pts.push([x, routeAt(x, lane) + 1.3 * (rnd(i * 40 + k, 2) - 0.5)]); } tracks.stroke('wear', 0.6 + 0.5 * rnd(i, 3), 0.42 + 0.30 * rnd(i, 4), pts); }
  for (let i = 0; i < 420; i++) { const x = -258 + 124 * rnd(i, 5), z = (rnd(i, 6) - 0.5) * 100; tracks.dab('wear', x, z, 0.8 + 1.8 * rnd(i, 7), 0.25 + 0.3 * rnd(i, 8)); }
  for (let i = 0; i < 300; i++) { const x = HALF + 8 + 74 * rnd(i, 15), z = (rnd(i, 16) - 0.5) * 84; tracks.dab('wear', x, z, 0.8 + 1.6 * rnd(i, 17), 0.25 + 0.25 * rnd(i, 18)); }
  // damp along the water's foot, and pools it has left in the hollows of the bed
  for (let x = -HALF - 4; x <= HALF + 4; x += 1.2) for (const s of [-1, 1]) tracks.dab('wet', x, s * (halfWidth(x) + 0.4), 2.2 + 1.7 * (0.5 + 0.5 * N(x * 0.13, s * 9, 21)), 0.95);
  for (let i = 0; i < 46; i++) { const x = -HALF + 16 + (2 * HALF - 32) * rnd(i, 25), s = rnd(i, 26) < 0.5 ? -1 : 1, z = s * (halfWidth(x) - 1 - 6.5 * rnd(i, 27) ** 1.4); tracks.dab('wet', x, z, 0.9 + 2.4 * rnd(i, 28), 0.8, 0.5 + 1.1 * rnd(i, 29)); }
  for (let z = -62; z <= 62; z += 1.4) { tracks.dab('wet', -HALF - 1, z, 3.2, 0.8); tracks.dab('wet', HALF + 1, z, 3.2, 0.8); }

  // ── the ground, from the walker's feet outward in one sheet ──────────────────────────────────────────────────────────────────────
  const kit = buildGround({ height: ground, core: 2, extent: 4, coreStep: 2, outerStep: 2, layer1: { id: 'desert-ground', tile: 2.3, albedo: '#b3957a' }, layer2: { id: 'sand-dune', tile: 2.6, albedo: '#c3a680' }, variation: 1.5, roughness: 0.95 });
  const fine = phone ? 2.4 : 1.5, xs = lines(-264, 204, fine, [-440, 440], 1.3), zs = lines(-60, 60, fine, [-440, 440], 1.22), nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3), mask = new Float32Array(nx * nz * 3), bed = new Float32Array(nx * nz), idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0, n = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i]!, z = zs[j]!, k = j * nx + i, d = offshore(x, z), rim = i === 0 || j === 0 || i === nx - 1 || j === nz - 1;
    pos.set([x, ground(x, z) - (rim ? 30 : 0), z], k * 3); bed[k] = ss(d, 1, 10);
    const lane = Math.exp(-(((z - routeAt(x, 0)) / 6) ** 2)) * (x > -220 && x < 190 ? 1 : 0);
    mask.set([lane * (d < 0 ? 0.7 : 0.4), Math.min(1, ss(d, -30, -4) * 0.9 + 0.5 * ss(N(x * 0.02, z * 0.03, 95), -0.05, 0.4)), 0], k * 3);
    if (i && j) { const a = (j - 1) * nx + i - 1; idx.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], n); n += 6; }
  }
  const sheet = new THREE.BufferGeometry(); kit.mesh.geometry.dispose(); kit.mesh.geometry = sheet;
  for (const [name, list, size] of [['position', pos, 3], ['groundMask', mask, 3], ['bed', bed, 1]] as const) sheet.setAttribute(name, new THREE.BufferAttribute(list, size));
  sheet.setIndex(new THREE.BufferAttribute(idx, 1)); sheet.computeVertexNormals(); sheet.computeBoundingSphere(); kit.mesh.name = 'Shores and the bed of the sea';
  /** the drawn triangles under a place, so that a foot or a stone stands on what is seen */
  const x0 = xs.indexOf(-264), z0 = zs.indexOf(-60), stepX = xs[x0 + 1]! - xs[x0]!, stepZ = zs[z0 + 1]! - zs[z0]!;
  const drawn = (x: number, z: number) => {
    const fx = (x + 264) / stepX, fz = (z + 60) / stepZ, ix = Math.floor(fx), iz = Math.floor(fz); if (ix < 0 || iz < 0 || x > 203 || z > 59) return ground(x, z);
    const k = ((z0 + iz) * nx + x0 + ix) * 3 + 1, tx = fx - ix, tz = fz - iz, b = pos[k + 3]!, c = pos[k + nx * 3]!;
    return tx + tz <= 1 ? pos[k]! * (1 - tx - tz) + b * tx + c * tz : pos[k + (nx + 1) * 3]! * (tx + tz - 1) + b * (1 - tz) + c * (1 - tx);
  };
  const wind = { value: 0 }, blow = { value: 0 }, paint = kit.material.onBeforeCompile;
  kit.material.onBeforeCompile = function (sh, renderer) {
    paint.call(this, sh, renderer); sh.uniforms.uWind = wind; sh.uniforms.uBlow = blow;
    sh.vertexShader = sh.vertexShader.replace('attribute vec3 groundMask;', 'attribute vec3 groundMask; attribute float bed; varying float vBed;').replace('vGroundMask = groundMask;', 'vGroundMask = groundMask; vBed = bed;');
    sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vGroundMask;', `varying vec3 vGroundMask; varying float vBed; uniform float uWind, uBlow;
      float bedEdge(vec2 p){ return 11.8 + 1.3 * sin(p.x / 21.0 + 2.4) + 0.9 * sin(p.x / 8.3 + 1.1) + 6.0 * exp(-max(0.0, ${HALF.toFixed(1)} - abs(p.x)) / 11.0) - abs(p.y); }
      // ribs the sea has combed into its sand: they run across the way, bend, fork and die out
      float ribs(vec2 p){ float w = walkNoise3(vec3(p * 0.21, 3.0)) * 2.8 + walkNoise3(vec3(p * 0.83, 5.0)) * 0.75; return p.x * 15.0 + p.y * 2.6 + w * 5.0; }
      // prints of many feet, one to a cell, going east
      float prints(vec2 p, float cell){ vec2 g = p / vec2(cell, cell * 0.72), i = floor(g), f = fract(g) - 0.5; float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), b = fract(a * 57.3); f += vec2(a - 0.5, b - 0.5) * 0.42; f *= vec2(cell, cell * 0.72); float s = (a - 0.5) * 0.7; f = mat2(cos(s), -sin(s), sin(s), cos(s)) * f; float w = 0.046 + 0.016 * smoothstep(-0.02, 0.09, f.x) - 0.012 * smoothstep(0.03, -0.05, abs(f.x + 0.02)); return step(b, 0.82) * (1.0 - smoothstep(0.55, 1.05, length(f / vec2(0.125, w)))); }`)
      .replace('diffuseColor.rgb = gcol;', `float px = length(fwidth(gp)), ribOn = 0.0, ribAt = 0.0, print_ = 0.0;
        if (vBed > 0.01) {
          ribAt = ribs(gp); ribOn = (1.0 - smoothstep(0.25, 1.5, fwidth(ribAt))) * vBed * (0.10 + 0.90 * smoothstep(0.34, 0.62, walkNoise3(vec3(gp * 0.17, 9.0)))) * (1.0 - 0.75 * smoothstep(6.0, 3.5, abs(gp.y) + 2.4 * (walkNoise3(vec3(gp * 0.3, 2.0)) - 0.5)));
          gcol *= mix(vec3(1.0), vec3(0.90, 0.88, 0.84), vBed); gcol *= 1.0 + 0.12 * ribOn * sin(ribAt);
          float patch_ = walkNoise3(vec3(gp * 0.42, 31.0)) * 0.6 + walkNoise3(vec3(gp * 1.3, 33.0)) * 0.4; gcol = mix(gcol, gcol * vec3(0.66, 0.67, 0.68), smoothstep(0.52, 0.70, patch_) * 0.55 * vBed);   // silt between the sand
          float grit = walkNoise3(vec3(gp * 41.0, 1.0)); gcol *= 1.0 + vBed * (1.0 - smoothstep(0.004, 0.018, px)) * (0.40 * smoothstep(0.70, 0.92, grit) - 0.30 * smoothstep(0.30, 0.08, grit));
        }
        float trod = (1.0 - smoothstep(0.010, 0.045, px)) * smoothstep(0.10, 0.5, vGroundMask.r);
        if (trod > 0.0) { print_ = max(prints(gp, 0.44), prints(gp + 3.7, 0.57)) * trod; gcol *= 1.0 - 0.30 * print_; }
        diffuseColor.rgb = gcol;`)
      .replace('normal = normalize( ( viewMatrix * vec4( nB, 0.0 ) ).xyz );', 'float rb = cos(ribAt) * 0.30 * ribOn; nB = normalize(nB + vec3(-rb, 0.0, -rb * 0.2)); normal = normalize( ( viewMatrix * vec4( nB, 0.0 ) ).xyz );');
  };
  kit.material.customProgramCacheKey = () => 'walk-ground-crossing'; tracks.bind(kit.material, 'yard');
  {
    const inner = kit.material.onBeforeCompile, key = kit.material.customProgramCacheKey();
    kit.material.customProgramCacheKey = () => key + '|wind';
    kit.material.onBeforeCompile = function (sh, renderer) {
      inner.call(this, sh, renderer);
      // the bed by the water shines while it is wet; and the east wind drives a skin of dry sand west over all of it
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>').replace('#include <lights_physical_fragment>', `
        { float damp_ = smoothstep(0.30, 0.72, texture2D(uTracks, (gp - uTrackBox.xy) * uTrackBox.zw).b + 1.3 * (walkNoise3(vec3(gp * 1.15, 7.0)) * 0.7 + walkNoise3(vec3(gp * 3.6, 8.0)) * 0.3 - 0.52)) * step(0.02, vBed); roughnessFactor = mix(roughnessFactor, 0.27 + 0.14 * walkNoise3(vec3(gp * 2.1, 3.0)), damp_ * 0.92); normal = normalize(mix(normal, nonPerturbedNormal, damp_ * 0.72)); diffuseColor.rgb *= 1.0 - 0.22 * damp_;
          if (uBlow > 0.0) { vec2 s = vec2(gp.x * 0.16 + uWind * 0.62, gp.y * 0.95 + 0.35 * sin(gp.x * 0.22 + uWind * 0.2)); float run = walkNoise3(vec3(s, uWind * 0.10)) * 0.62 + walkNoise3(vec3(s * vec2(2.4, 2.9), uWind * 0.16 + 5.0)) * 0.38, veil_ = smoothstep(0.50, 0.74, run) * uBlow * (1.0 - 0.8 * damp_) * smoothstep(220.0, 60.0, gd); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.50, 0.37), veil_ * 0.30); normal = normalize(mix(normal, nonPerturbedNormal, veil_ * 0.6)); } }
        #include <lights_physical_fragment>`);
    };
  }
  stage.scene.add(kit.mesh); stage.addStatic(kit.mesh, { wear: false }); stage.waitFor(kit.ready);

  // ── the hills ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const rock = rockMaterial({ phone, name: 'Rock of the hills', color: '#e9e4da' }), L = CROSSING_LOOK, suns = [L.sun, L.variants!.night!.sun!, L.variants!.morning!.sun!].map((sun) => sunVector({ sun } as Look));
  const stepH = phone ? 5 : 3, range = new THREE.Group(); range.name = 'The hills round the camp and behind the far shore';
  for (const [xa, xb] of [[-428, -118], [134, 428]] as const) for (const side of [-1, 1]) {
    const nX = Math.ceil((xb - xa) / stepH) + 1, nZ = Math.ceil(300 / stepH) + 1, H = new Float32Array(nX * nZ), S = new Float32Array(nX * nZ), P = new Float32Array(nX * nZ * 3), shade = new Float32Array(nX * nZ * 4), out = { scree: 0 }, ix: number[] = [], show = new Uint8Array(nX * nZ);
    for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) { const n = j * nX + i, x = xa + i * stepH, z = side * (24 + j * stepH), h = hills(x, z, out), g = ground(x, z); H[n] = h; S[n] = out.scree; show[n] = +(h > g - 0.4); P.set([x, h > g - 6 ? h : g - 6, z], n * 3); }
    const at = (x: number, z: number) => { const i = Math.round((x - xa) / stepH), j = Math.round((Math.abs(z) - 24) / stepH); return i < 0 || j < 0 || i >= nX || j >= nZ || z * side < 0 ? -40 : H[j * nX + i]!; };
    for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) {
      const n = j * nX + i, x = P[n * 3]!, y = P[n * 3 + 1]!, z = P[n * 3 + 2]!; if (!show[n]) { shade.set([1, 1, 1, 1], n * 4); continue; }
      suns.forEach((s, q) => { const flat = Math.hypot(s.x, s.z); let lit = 1; for (let k = 1, d = stepH * 1.6; k < 13; k++, d *= 1.42) lit = Math.min(lit, ss(y + 0.8 + s.y / flat * d - at(x + s.x / flat * d, z + s.z / flat * d), -1.5, 2.5)); shade[n * 4 + q] = q === 1 ? lit * Math.exp(-Math.max(0, Math.hypot(x - PILLAR.night.x, z - PILLAR.night.z) - 60) / 150) : lit; });   // the fire is a fire and no sun: far off it is dim
      let shut = 0; for (let q = 0; q < 6; q++) { const a = q * 1.047; let up = 0; for (const d of [stepH * 1.5, stepH * 4]) up = Math.max(up, (at(x + Math.cos(a) * d, z + Math.sin(a) * d) - y) / d); shut += Math.atan(up) / 1.571; } shade[n * 4 + 3] = 1 - 0.85 * shut / 6;
      if (i && j && (show[n]! | show[n - 1]! | show[n - nX]! | show[n - nX - 1]!)) { const a = n - nX - 1; if (side > 0) ix.push(a, n - 1, n - nX, n - nX, n - 1, n); else ix.push(a, n - nX, n - 1, n - nX, n, n - 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('scree', new THREE.BufferAttribute(S, 1)); g.setAttribute('shade', new THREE.BufferAttribute(shade, 4)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, rock); m.name = 'Hills'; m.receiveShadow = false; m.castShadow = false; m.userData = { dynamic: true, noCast: true, noLightmap: true, noWear: true }; range.add(m);
  }
  stage.scene.add(range); stage.addStatic(range, { wear: false });

  // ── the camp by the sea ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  const camp = new THREE.Group(), tents: Tent[] = [], P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(); camp.name = 'The camp by the sea (14:2, 9; tents and spacing illustrative)';
  const off = (p: { x: number; z: number }, x: number, z: number) => Math.hypot(p.x - x, p.z - z);
  for (let i = 0; i < 9000 && tents.length < (phone ? 74 : 104); i++) {
    const x = -266 + 122 * rnd(i, 31), z = (rnd(i, 32) - 0.5) * 148; if (Math.abs(z) < 8.5 || hills(x, z) > ground(x, z) - 0.5 || Math.abs(z + 27) < 4 || off(PILLAR.camp, x, z) < 19 || off(PILLAR.night, x, z) < 30 || off(BOWLS, x, z) < 5 || o.clear(x, z, 5.4) || tents.some((t) => off(t, x, z) < 9.6)) continue;
    tents.push({ x, z, yaw: (z > 0 ? Math.PI : 0) + (rnd(i, 33) - 0.5) * 1.5, l: 5.8 + 3.2 * rnd(i, 34), w: 3.8 + 1.2 * rnd(i, 35), h: 1.75 + 0.45 * rnd(i, 36), form: Math.floor(rnd(i, 37) * TENTS.length) });
  }
  const hair = libraryMaterial('goat-hair-cloth', { tile: 0.3, albedo: '#6a5c50', roughness: [0.9, 0.97], side: THREE.DoubleSide, name: 'Camp goat hair' }); hair.vertexColors = true;
  const cells = new Map<string, Tent[]>(); for (const t of tents) { const k = `${t.form}:${Math.floor(t.x / 60)}`, l = cells.get(k); if (l) l.push(t); else cells.set(k, [t]); }
  const forms = TENTS.map((f) => tentForm(f, phone ? 6 : 9, phone ? 4 : 6));
  for (const [k, part] of cells) {
    const m = new THREE.InstancedMesh(forms[Number(k.split(':')[0])]!, hair, part.length); m.name = 'Tents';
    part.forEach((t, i) => { Q.setFromAxisAngle(Y, t.yaw); m.setMatrixAt(i, M.compose(P.set(t.x, drawn(t.x, t.z) - 0.06, t.z), Q, S.set(t.l, t.h, t.w))); const s = Math.round(t.x * 7 + t.z * 13), [r, g, b] = CLOTH[Math.floor(rnd(s, 41) ** 1.1 * CLOTH.length)]!, v = 0.90 + 0.34 * rnd(s, 42); m.setColorAt(i, C.setRGB(r * v, g * v, b * v)); });
    m.castShadow = m.receiveShadow = true; m.userData.noLightmap = true; m.computeBoundingSphere(); camp.add(m);
  }
  {
    const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true); g.translate(0, 0.5, 0); const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
    const ropes = new THREE.InstancedMesh(g, libraryMaterial('rope-hemp', { tile: 0.05, albedo: '#a08a6a' }), tents.length * 6), poles = new THREE.InstancedMesh(g, libraryMaterial('acacia-wood', { tile: 0.5, albedo: '#8d6f4e', roughness: [0.8, 0.95] }), tents.length * 3); ropes.name = 'Guy ropes'; poles.name = 'Tent poles';
    tents.forEach((t, i) => {
      const f = TENTS[t.form]!, cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), at = (x: number, y: number, z: number, out: THREE.Vector3) => { const lx = x * t.l, lz = z * t.w; out.set(t.x + lx * cs + lz * sn, 0, t.z - lx * sn + lz * cs); out.y = y < 0 ? drawn(out.x, out.z) - 0.04 : drawn(t.x, t.z) - 0.06 + y * t.h; return out; };
      [f.ridge[0]![0], f.ridge[Math.floor(f.ridge.length / 2)]![0], f.ridge[f.ridge.length - 1]![0]].forEach((u, k) => {
        for (const v of [0, 1]) { const p = roofAt(f, u, v), away = 1.3 / t.w + 0.10 * rnd(i * 7 + k, 29); at(p.x, p.y, p.z, A); at(p.x * 1.16, -1, p.z + (v ? away : -away), B); D.copy(A).sub(B); Q.setFromUnitVectors(Y, D.clone().normalize()); ropes.setMatrixAt(i * 6 + k * 2 + v, M.compose(B, Q, S.set(0.016, D.length(), 0.016))); }
        const p = roofAt(f, u, 1); at(p.x * 0.985, -1, p.z * 0.97, B); at(p.x * 0.985, p.y + 0.05, p.z * 0.985, A); D.copy(A).sub(B); Q.setFromUnitVectors(Y, D.clone().normalize()); poles.setMatrixAt(i * 3 + k, M.compose(B, Q, S.set(0.042, D.length(), 0.042)));
      });
    });
    for (const m of [ropes, poles]) { m.castShadow = false; m.userData.noCast = m.userData.noLightmap = true; m.computeBoundingSphere(); camp.add(m); }
  }
  {
    // the kneading bowls, bound up in the clothes (12:34): one still open with its dough, and two tied up to be carried
    const wood = libraryMaterial('olive-wood', { tile: 0.35, albedo: '#7d5a38', roughness: [0.6, 0.85], side: THREE.DoubleSide, name: 'Kneading bowl' }), y = drawn(BOWLS.x, BOWLS.z), put = (m: THREE.Mesh, dx: number, dy: number, dz: number, name: string) => { m.position.set(BOWLS.x + dx, y + dy, BOWLS.z + dz); m.castShadow = true; m.name = name; camp.add(m); return m; };
    const bowl = new THREE.LatheGeometry([[0, 0.012], [0.13, 0.012], [0.19, 0.05], [0.245, 0.13], [0.262, 0.165], [0.248, 0.168], [0.225, 0.13], [0.17, 0.062], [0, 0.05]].map(([a, b]) => new THREE.Vector2(a!, b!)), 22); bowl.scale(1.25, 1, 0.9); put(new THREE.Mesh(bowl, wood), 0.1, 0, 0.28, 'Kneading bowl');
    const dough = put(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'Dough', color: '#dccaa2', roughness: 0.8 })), 0.1, 0.07, 0.28, 'Dough'); dough.scale.set(1.2, 0.52, 0.9);
    const linen = libraryMaterial('linen-cloth', { tile: 0.5, albedo: '#b7a27e', roughness: [0.88, 0.97], name: 'Clothes round the bowls' });
    for (const [dx, dz, k] of [[-0.5, -0.05, 1], [0.48, -0.42, 0.86]] as const) put(new THREE.Mesh(sack(0.3, dx * 9), linen), dx, 0.175 * k, dz, 'Bowl bound up in clothes').scale.setScalar(k);
  }
  group.add(camp);
  const hearths = [[-204, 7.4], [-164, -10.5], [-226, -11.5]].map(([x, z]) => new THREE.Vector3(x, drawn(x!, z!) + 0.05, z)), fires = hearths.slice(0, 2).map((position, i) => addFire(stage, { position, size: 0.5, intensity: 3.6, distance: 8, light: !phone && i === 0, embers: false, name: `Camp fire ${i + 1}` }));
  const smoke = addSmoke(stage, { sources: [...hearths, ...tents.filter((_, i) => i % (phone ? 16 : 9) === 4).map((t) => new THREE.Vector3(t.x + 4, drawn(t.x + 4, t.z + 3) + 0.2, t.z + 3))], height: 4, puffs: 7, width: 1.5, opacity: 0.13, shear: [-0.45, 0.08], speed: 0.7, color: 0xcfc8bd });

  // ── stones on the shores and on the bed, shells and weed ─────────────────────────────────────────────────────────────────────────
  const stoneMat = rockMaterial({ phone, stone: true, name: 'Shore stones', color: '#cfe6ea' }); stoneMat.shadowSide = THREE.BackSide;
  const big: Copy[] = [], small: Copy[] = [], blocks: { x: number; z: number; r: number; y: number }[] = [], E = new THREE.Euler();
  const lay = (to: Copy[], x: number, z: number, s: number, i: number, sink: number) => { E.set((rnd(i, 21) - 0.5) * 0.6, rnd(i, 22) * 6.283, (rnd(i, 23) - 0.5) * 0.6); Q.setFromEuler(E); const h = s * (0.55 + 0.4 * rnd(i, 24)), v = 0.80 + 0.36 * rnd(i, 25); to.push({ m: new THREE.Matrix4().compose(P.set(x, Math.max(drawn(x, z), hills(x, z)) + h * (0.5 - sink), z), Q, S.set(s * (0.95 + 0.5 * rnd(i, 26)), h, s)), c: C.setRGB(v, v * (0.95 + 0.06 * rnd(i, 27)), v * 0.95).clone(), cell: Math.floor((x + 400) / 80) * 50 + +(z > 0) }); };
  const kept = (x: number, z: number, r: number) => o.clear(x, z, r + 0.5) || off(MOSES, x, z) < 2.5 + r || off(BOWLS, x, z) < 2 + r || off(PILLAR.camp, x, z) < 11 || tents.some((t) => off(t, x, z) < 5 + r);
  for (let i = 0, n = 0; n < (phone ? 300 : 640) && i < 9000; i++) {
    const onBed = rnd(i, 1) < 0.42, x = onBed ? -HALF + 9 + (2 * HALF - 18) * rnd(i, 2) : rnd(i, 3) < 0.55 ? -262 + 134 * rnd(i, 4) : HALF + 8 + 86 * rnd(i, 4), side = rnd(i, 5) < 0.5 ? -1 : 1, z = onBed ? side * (4.6 + (halfWidth(x) - 5.2) * rnd(i, 6) ** 0.7) : side * (6 + 66 * rnd(i, 6) ** 1.3), s = onBed ? 0.14 + 1.15 * rnd(i, 7) ** 4 : 0.16 + 2.0 * rnd(i, 7) ** 5;
    if (kept(x, z, s * 0.6) || !onBed && offshore(x, z) > -3) continue; n++; lay(big, x, z, s, i, 0.24); if (s > 0.62) blocks.push({ x, z, r: s * 0.52, y: drawn(x, z) + s * 0.35 });
  }
  for (let i = 0, n = 0; n < (phone ? 1000 : 3000) && i < 12000; i++) { const x = -250 + 430 * rnd(i, 11), wide = Math.abs(x) < HALF ? halfWidth(x) - 0.4 : 24, z = (rnd(i, 12) - 0.5) * 2 * wide; if (N(x * 0.09, z * 0.09, 81) < -0.02 && rnd(i, 13) < 0.8) continue; n++; lay(small, x, z, 0.025 + 0.13 * rnd(i, 14) ** 3, 30000 + i, 0.15); }
  group.add(scatter('Shore stones', [0, 1, 2, 3].map((i) => stoneForm(500 + i, 0.42, phone ? 2 : 4, 0.3)), stoneMat, big), scatter('Pebbles', [0, 1].map((i) => stoneForm(520 + i, 0.25, 1)), stoneMat, small, { cast: false }));
  {
    const fan = new THREE.BufferGeometry(), p: number[] = [0, 0.004, 0], ix: number[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 2.5, r = 1 - 0.05 * (i % 2); p.push(Math.sin(a) * r * 0.5, 0.10 * (i % 2 ? 0.6 : 1), Math.cos(a) * r * 0.55, Math.sin(a) * r, 0.02, Math.cos(a) * r * 1.05); if (i) { const k = 1 + (i - 1) * 2; ix.push(0, k, k + 2, k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    fan.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fan.setIndex(ix); fan.computeVertexNormals();
    const ribbon = new THREE.BufferGeometry(), q: number[] = [], jx: number[] = []; for (let b = 0; b < 7; b++) { const a = b * 0.93 + 0.4; for (let i = 0; i <= 5; i++) { const u = i / 5, w = 0.045 * Math.sin(Math.PI * (0.12 + 0.82 * u)), bend = a + 1.1 * u * (b % 2 ? 1 : -1), X = Math.sin(bend) * u, Z = Math.cos(bend) * u, y = 0.02 + 0.05 * Math.sin(u * 5 + b); q.push(X + Math.cos(bend) * w, y, Z - Math.sin(bend) * w, X - Math.cos(bend) * w, y + 0.012, Z + Math.sin(bend) * w); if (i) { const k = (b * 6 + i - 1) * 2; jx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
    ribbon.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); ribbon.setIndex(jx); ribbon.computeVertexNormals();
    const strew = (g: THREE.BufferGeometry, name: string, rough: number, n: number, seed: number, size: (i: number) => number, spread: (i: number) => number, colour: (i: number) => THREE.Color) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ name, roughness: rough, side: THREE.DoubleSide }), n); m.name = name; for (let i = 0; i < n; i++) { const k = seed + i, x = (rnd(k, 1) * 2 - 1) * (HALF - 6), z = (rnd(k, 2) < 0.5 ? -1 : 1) * (halfWidth(x) - 1) * spread(k); Q.setFromAxisAngle(Y, rnd(k, 3) * 6.283); m.setMatrixAt(i, M.compose(P.set(x, drawn(x, z) + 0.012, z), Q, S.setScalar(size(k)))); m.setColorAt(i, colour(k)); } m.receiveShadow = true; m.userData = { noCast: true, noLightmap: true, noWear: true }; m.computeBoundingSphere(); group.add(m); };
    strew(fan, 'Shells on the bed', 0.55, phone ? 200 : 420, 60000, (k) => 0.04 + 0.06 * rnd(k, 4), (k) => 0.1 + 0.9 * rnd(k, 5), (k) => C.setHSL(0.07 + 0.04 * rnd(k, 6), 0.22, 0.70 + 0.2 * rnd(k, 7)));
    strew(ribbon, 'Weed on the bed', 0.42, phone ? 130 : 260, 70000, (k) => 0.3 + 0.75 * rnd(k, 4), (k) => 0.42 + 0.58 * rnd(k, 5) ** 0.6, (k) => C.setHSL(0.14 + 0.09 * rnd(k, 6), 0.34, 0.055 + 0.07 * rnd(k, 7)));
  }
  stage.scene.add(group); stage.addStatic(group);
  const bare = (x: number, z: number) => offshore(x, z) < -7 && hills(x, z) < ground(x, z) + 1.5 && Math.abs(z - routeAt(x, 0)) > 7 && !kept(x, z, 1);
  for (const [cx, hx] of [[-206, 70], [HALF + 62, 52]] as const) stage.scene.add(buildHillDress({ heightAt: (x, z) => Math.max(drawn(x, z), hills(x, z)), clear: bare, cx, cz: 0, hx, hz: 84, u: 1, phone, seed: cx < 0 ? 21 : 22, walls: 0, scrub: 0, boulders: 0, tracks, gravel: FOOTING.gravel[stage.tier] * 0.6 }));
  stage.waitFor((async () => {
    const src = await loadModel('/walks/assets/ph-shrub_04.glb'), spots: THREE.Vector3[] = [];
    for (let i = 0; spots.length < (phone ? 16 : 54) && i < 5000; i++) { const x = rnd(i, 53) < 0.6 ? -262 + 122 * rnd(i, 51) : HALF + 16 + 80 * rnd(i, 51), z = (rnd(i, 52) - 0.5) * 150, y = Math.max(drawn(x, z), hills(x, z)); if (!bare(x, z) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < 2)) continue; spots.push(new THREE.Vector3(x, y - 0.04, z)); }
    src.scene.traverse((q) => { const from = q as THREE.Mesh; if (!from.isMesh) return; const m = new THREE.InstancedMesh(from.geometry, from.material as THREE.Material, spots.length); conformModel(m, '#867f5c', 0.55); spots.forEach((s, i) => { Q.setFromAxisAngle(Y, rnd(i, 55) * 6.28); m.setMatrixAt(i, M.compose(s, Q, S.setScalar(0.45 + 0.6 * rnd(i, 54)))); }); m.name = 'Broom on the shores'; m.castShadow = !phone; m.userData.noLightmap = true; m.computeBoundingSphere(); stage.scene.add(m); });
    stage.markShadowsDirty();
  })().catch(() => { /* dressing only */ }));

  // ── to the horizon ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const SAND = new THREE.Color('#b59a80'), STONE = new THREE.Color('#93705a'), DARK = new THREE.Color('#5c4133');
  const share = { value: 1 };
  addFarLayers(stage, { tuneApron(m) {
    // rock where it is steep, and at night no more of the fire's light than reaches so far
    const own = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, renderer) => {
      own.call(m, sh, renderer); sh.uniforms.uShare = share; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAp = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAp; uniform float uShare; float aH(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float aN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(aH(i), aH(i + vec3(1,0,0)), f.x), mix(aH(i + vec3(0,1,0)), aH(i + vec3(1,1,0)), f.x), f.y), mix(mix(aH(i + vec3(0,0,1)), aH(i + vec3(1,0,1)), f.x), mix(aH(i + vec3(0,1,1)), aH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ float r = aN(vec3(vAp.x * 0.11, vAp.y * 0.018, vAp.z * 0.11)) * 0.6 + aN(vec3(vAp.x * 0.31, vAp.y * 0.07, vAp.z * 0.31)) * 0.4; diffuseColor.rgb *= 0.62 + 0.72 * r; }')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= uShare; reflectedLight.directSpecular *= uShare;');
    };
    m.customProgramCacheKey = () => `${key}|crossing`;
  }, height: farHeight, ...farLayout(stage, 345), sharp: true, crags: true, color: (x, z, h, slope, out) => { const r = ss(slope, 0.18, 0.55); out.copy(SAND).lerp(STONE, Math.min(1, ss(h, 8, 60) * 0.8 + r * 0.45)).lerp(DARK, r * 0.5); return out.multiplyScalar((0.8 + 0.4 * (0.5 + 0.5 * N(x * 0.02, z * 0.02, 105)) * (1 - r * 0.5)) * (0.92 + 0.16 * (0.5 + 0.5 * N(x * 0.01, z * 0.01, 109)))); } });

  // ── Egypt, from afar: dust under the evening, lights in the dark beyond the pillar. Nothing nearer of them is ever drawn. ─────────
  const farU = { uTime: { value: 0 }, uDust: { value: new THREE.Color('#a07c58') } };
  const dust = new THREE.Mesh(new THREE.PlaneGeometry(330, 34).rotateY(Math.PI / 2).translate(0, 15, 0), new THREE.ShaderMaterial({ name: 'Dust far off', uniforms: farU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = vec2(position.z, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uDust; varying vec2 vP; float h1(vec2 p){ vec3 h = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); h += dot(h, h.yzx + 33.33); return fract((h.x + h.y) * h.z); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
      void main(){ vec2 q = vec2(vP.x * .034 + uTime * .02, vP.y * .075 - uTime * .03); float n = n2(q) * .5 + n2(q * 2.3 + 3.) * .3 + n2(q * 5.1 + 8.) * .2, a = smoothstep(.26, .80, n + .34 * (1. - vP.y / 22.)) * (1. - smoothstep(3., 27., vP.y + 9. * n)) * (1. - smoothstep(80., 160., abs(vP.x))); gl_FragColor = vec4(uDust * (.75 + .5 * n), a * .62); }` }));
  dust.position.set(-640, farHeight(-640, 0) - 2, 4); dust.name = 'The dust of the Egyptians, far off (14:9–10)'; dust.renderOrder = 1; dust.userData = { noCast: true, dynamic: true };
  const count = 70, at = new Float32Array(count * 3), seed = new Float32Array(count); for (let i = 0; i < count; i++) { const x = -470 - 110 * rnd(i, 71), z = (rnd(i, 72) - 0.5) * 120; at.set([x, farHeight(x, z) + 2.2 + 0.8 * rnd(i, 73), z], i * 3); seed[i] = rnd(i, 74) * 40; }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(at, 3)); lg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const lights = new THREE.Points(lg, new THREE.ShaderMaterial({ name: 'Lights far off', uniforms: farU, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute float seed; uniform float uTime; varying float vF; void main(){ vF = .72 + .28 * sin(uTime * 7. + seed) * sin(uTime * 3.1 + seed * 2.); vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = max(${phone ? '2.6' : '3.0'}, projectionMatrix[1][1] * 770. / -p.z); }`,
    fragmentShader: 'varying float vF; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.5, .62, .18) * vF, 1. - smoothstep(.18, .5, d)); }' }));
  lights.name = 'Lights of the other camp, far off (14:20)'; lights.renderOrder = 2; lights.frustumCulled = false; lights.userData = { noCast: true, dynamic: true }; stage.scene.add(dust, lights);
  stage.onFrame((_dt, t) => { farU.uTime.value = wind.value = o.still ? 12 : t; });
  return {
    drawn, floor: (x: number, z: number) => Math.max(drawn(x, z), hills(x, z)), height, tents, blocks, hearths,
    setState(s: WalkState) { share.value = s === 'night' || s === 'watch' ? 0.08 : 1; dust.visible = s === 'camp'; lights.visible = s === 'night'; blow.value = s === 'night' || s === 'watch' ? 1 : 0.25; smoke.visible = s === 'camp'; for (const f of fires) f.visible = s === 'camp' || s === 'night'; },
  };
}

/** a tied cloth bundle: a sphere pressed by its own weight, gathered at the top */
export function sack(r: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 14, 10), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) / r, z = p.getZ(i); const a = Math.atan2(z, x), f = 1 + 0.07 * Math.sin(a * 5 + seed) * (1 - y * y) + 0.05 * Math.sin(a * 9 + seed * 2 + y * 4), pinch = y > 0.66 ? 1 - 0.62 * Math.sin(Math.min(1, (y - 0.66) / 0.22) * Math.PI / 2) + 0.5 * Math.max(0, y - 0.9) * 4 : 1; x *= f * pinch; z *= f * pinch; y = Math.max(y, -0.62); p.setXYZ(i, x, y * r, z); }
  g.computeVertexNormals(); return g;
}
