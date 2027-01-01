// The two lands of Acts 27: the bay of Fair Havens in Crete (27:8) and the bay with a beach on Malta (27:39; 28:1). Neither is copied from a real
// coast: which bay it was is not known for certain. Pale limestone, thin soil, low scrub, and on Malta sand between two arms of rock.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { type Copy, scatter, stoneForm } from './sinai-kit.ts';
import { crete, malta, N, rnd, shoreX } from './voyage-plan.ts';
import { LEVEL } from './voyage-sea.ts';
import type { WalkState } from './voyage-states.ts';

/** smooth from 0 at `a` to 1 at `b`, whichever of the two is the greater */
const ss = (x: number, a: number, b: number) => a < b ? THREE.MathUtils.smoothstep(x, a, b) : 1 - THREE.MathUtils.smoothstep(x, b, a);
/** Limestone, soil and scrub by slope and height; `sand` 0..1 comes from the mesh. */
function coast(name: string, wet: THREE.IUniform<number>): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name, color: 0xffffff, roughness: 0.95, metalness: 0 }); m.userData.noWear = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRainy = wet;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sand; varying float vSand; varying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSand = sand; vOwn = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying float vSand; varying vec3 vOwn; uniform float uRainy; float cWet = 0.0, cH = 0.0;
      float ch(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float cn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ch(i), ch(i + vec3(1,0,0)), f.x), mix(ch(i + vec3(0,1,0)), ch(i + vec3(1,1,0)), f.x), f.y), mix(mix(ch(i + vec3(0,0,1)), ch(i + vec3(1,0,1)), f.x), mix(ch(i + vec3(0,1,1)), ch(i + 1.0), f.x), f.y), f.z); }`)
      .replace('#include <map_fragment>', /* glsl */`{
        vec3 p = vOwn; float fp = max(length(dFdx(p)), length(dFdy(p))), up = normalize(vNormal * mat3(viewMatrix)).y, fine = smoothstep(0.7, 0.1, fp), mid = smoothstep(6.0, 1.0, fp);
        float a = cn(p * 0.021 + 3.0), b = cn(p * 0.11 + 7.0), c = cn(p * vec3(0.55, 1.3, 0.55) + 11.0), e = mix(0.5, cn(p * 3.1 + 17.0), fine);
        // beds of stone lie level and stand out as ledges
        float bed = p.y * 0.42 + 1.3 * (a - 0.5) + 0.5 * (b - 0.5), ledge = abs(fract(bed) - 0.5) * 2.0, joint = smoothstep(0.80, 0.97, ledge) * mid;
        vec3 stone = mix(vec3(0.245, 0.20, 0.14), vec3(0.40, 0.345, 0.26), 0.55 * b + 0.45 * c) * (0.86 + 0.28 * e); stone = mix(stone, vec3(0.36, 0.27, 0.19), 0.45 * smoothstep(0.55, 0.8, a)); stone *= 1.0 - 0.42 * joint * (0.4 + 0.6 * c);
        vec3 soil = mix(vec3(0.20, 0.13, 0.072), vec3(0.285, 0.205, 0.12), b) * (0.82 + 0.36 * e);
        float flat_ = smoothstep(0.66, 0.90, up + 0.24 * (b - 0.5)); vec3 col = mix(stone, soil, flat_ * smoothstep(0.30, 0.62, c * 0.6 + a * 0.5));
        // scrub: low grey-green cushions, close together where there is soil
        float bush = cn(p * vec3(0.62, 0.3, 0.62) + 23.0) * 0.6 + cn(p * vec3(1.7, 0.7, 1.7) + 29.0) * 0.4, green = smoothstep(0.42, 0.58, bush * 0.8 + 0.26 * a) * smoothstep(0.55, 0.85, up) * (1.0 - vSand); green = mix(0.62 * smoothstep(0.35, 0.65, a) * flat_ * (1.0 - vSand), green, mid);
        col = mix(col, mix(vec3(0.105, 0.125, 0.060), vec3(0.20, 0.205, 0.115), e * 0.7 + 0.3 * b), green * 0.88);
        vec3 sand_ = mix(vec3(0.60, 0.485, 0.33), vec3(0.69, 0.575, 0.41), cn(p * 0.35)) * (0.90 + 0.20 * e); float rip_ = sin(p.x * 5.2 + 3.0 * cn(p * 0.5)) * fine; sand_ *= 1.0 + 0.045 * rip_; col = mix(col, sand_, vSand); cH = mix(0.05 * c + 0.012 * e - 0.05 * joint, 0.004 * rip_ + 0.003 * e, vSand);
        cWet = max(smoothstep(1.0, 0.15, p.y - (${LEVEL.beach.toFixed(2)}) + 0.5 * (b - 0.5)), 0.30 * uRainy); col *= 1.0 - 0.42 * cWet; diffuseColor.rgb *= col; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, 0.42, cWet * mix(0.45, 1.0, vSand));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(cH) * r1 + dFdy(cH) * r2) * smoothstep(0.5, 0.05, length(fwidth(vOwn)))); }');
  };
  m.customProgramCacheKey = () => 'voyage-coast'; return m;
}
function ground(nu: number, nv: number, at: (i: number, j: number) => readonly [number, number], high: (x: number, z: number) => number, keep: number, sand: (x: number, z: number, y: number) => number) {
  const pos = new Float32Array(nu * nv * 3), nor = new Float32Array(pos.length), s = new Float32Array(nu * nv), idx: number[] = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const [x, z] = at(i, j), y = high(x, z), k = i * nv + j, e = Math.max(0.6, Math.hypot(x, z) * 0.006), nx = high(x - e, z) - high(x + e, z), nz = high(x, z - e) - high(x, z + e), l = Math.hypot(nx, 2 * e, nz);
    pos.set([x, y, z], k * 3); nor.set([nx / l, 2 * e / l, nz / l], k * 3); s[k] = sand(x, z, y); if (i && j) { const a = k - nv - 1, b = k - nv, c = k - 1; if (Math.max(pos[a * 3 + 1]!, pos[b * 3 + 1]!, pos[c * 3 + 1]!, y) > keep) idx.push(a, b, c, b, k, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('sand', new THREE.BufferAttribute(s, 1)); g.setIndex(idx);
  // the way round is found from one cell, so that both lands are seen from above
  const [a, b, c] = [idx[0]!, idx[1]!, idx[2]!], ax = pos[b * 3]! - pos[a * 3]!, az = pos[b * 3 + 2]! - pos[a * 3 + 2]!, bx = pos[c * 3]! - pos[a * 3]!, bz = pos[c * 3 + 2]! - pos[a * 3 + 2]!; if (az * bx - ax * bz < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]!; idx[i] = idx[i + 1]!; idx[i + 1] = t; } g.setIndex(idx); g.computeBoundingSphere(); return g;
}

export function buildLand(stage: Stage, clear: (x: number, z: number, room: number) => boolean) {
  const phone = stage.tier === 'phone', rainy = { value: 0 }, homes: Record<'crete' | 'malta', THREE.Group> = { crete: new THREE.Group(), malta: new THREE.Group() }; homes.crete.name = 'Fair Havens (27:8; the coast is illustration)'; homes.malta.name = 'Malta (28:1; which bay is not certain)';
  const mat = coast('Limestone, soil and sand', rainy), land = (g: THREE.BufferGeometry, name: string, to: THREE.Group) => { const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.castShadow = false; m.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; to.add(m); return m; };
  const na = phone ? 150 : 260, nr = phone ? 40 : 74, A = 2.55; land(ground(na, nr, (i, j) => { const a = -A + 2 * A * i / (na - 1), r = 66 + 2500 * (j / (nr - 1)) ** 2.3; return [r * Math.sin(a), r * Math.cos(a)]; }, crete, -2.5, (_x, _z, y) => 0.35 * ss(y, 1.6, 0.4)), 'The hills of Crete', homes.crete);
  const zs = phone ? 84 : 150, xs = phone ? 58 : 104; land(ground(xs, zs, (i, j) => { const v = j / (zs - 1) * 2 - 1, z = Math.sign(v) * (Math.abs(v) * 70 + Math.abs(v) ** 3.4 * 640), u = i / (xs - 1), base = shoreX(z); return [base - 17 + 62 * u + 760 * u ** 3.4, z]; }, malta, -2.4, (x, z, y) => ss(Math.abs(z), 88, 58) * ss(y, 8.5, 5.5)), 'The beach and the hills of Malta', homes.malta);

  // stones, and bushes near enough to be seen as bushes
  const stones: Record<'crete' | 'malta', Copy[]> = { crete: [], malta: [] }, bushes: Record<'crete' | 'malta', Copy[]> = { crete: [], malta: [] }, blocks: { x: number; y: number; z: number; r: number }[] = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  const copy = (x: number, y: number, z: number, s: number, i: number, c: THREE.Color, cell: number, flat = 1): Copy => ({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0.4 * (rnd(i, 5) - 0.5), rnd(i, 6) * 6.283, 0.4 * (rnd(i, 7) - 0.5))), new THREE.Vector3(s, s * flat * (0.7 + 0.5 * rnd(i, 8)), s * (0.8 + 0.4 * rnd(i, 9)))), c, cell });
  for (let i = 0, n = 0; n < (phone ? 260 : 620) && i < 9000; i++) { const a = -2.35 + 4.7 * rnd(i, 21), r = 95 + 330 * rnd(i, 22) ** 1.4, x = r * Math.sin(a), z = r * Math.cos(a), y = crete(x, z); if (y < 1.4) continue; n++; const c = new THREE.Color('#4a5230').multiplyScalar(0.65 + 0.7 * rnd(i, 23)); bushes.crete.push(copy(x, y + 0.25, z, 1.2 + 2.6 * rnd(i, 24) ** 2, i, c, Math.floor(a), 0.62)); }
  for (let i = 0, n = 0; n < (phone ? 90 : 200) && i < 5000; i++) { const a = -2.3 + 4.6 * rnd(i, 31), r = 70 + 190 * rnd(i, 32), x = r * Math.sin(a), z = r * Math.cos(a), y = crete(x, z); if (y < -0.9 || y > 9) continue; n++; stones.crete.push(copy(x, y, z, 0.8 + 3.8 * rnd(i, 33) ** 3, i, new THREE.Color('#a89a82').multiplyScalar(0.6 + 0.5 * rnd(i, 34)), Math.floor(a))); }
  for (let i = 0, n = 0; n < (phone ? 240 : 560) && i < 9000; i++) { const z = (rnd(i, 41) - 0.5) * 420, x = shoreX(z) + 26 + 260 * rnd(i, 42) ** 1.6, y = malta(x, z); if (y < 3.0 || clear(x, z, 3)) continue; n++; bushes.malta.push(copy(x, y + 0.2, z, 0.8 + 2.4 * rnd(i, 43) ** 2, i + 7000, new THREE.Color('#515a37').multiplyScalar(0.6 + 0.7 * rnd(i, 44)), Math.floor(z / 60), 0.6)); }
  for (let i = 0, n = 0; n < (phone ? 170 : 400) && i < 9000; i++) {
    const arm = i % 3, z = arm ? (rnd(i, 51) < 0.5 ? -1 : 1) * (66 + 130 * rnd(i, 52)) : (rnd(i, 51) - 0.5) * 130, x = shoreX(z) + (arm ? -9 + 30 * rnd(i, 53) : 1 + 34 * rnd(i, 53)), y = malta(x, z), s = arm ? 0.9 + 4.2 * rnd(i, 54) ** 2.6 : 0.12 + 1.1 * rnd(i, 54) ** 5; if (clear(x, z, s + 1.2)) continue; n++;
    stones.malta.push(copy(x, y + s * 0.12, z, s, i + 9000, new THREE.Color('#a59a86').multiplyScalar(0.55 + 0.45 * rnd(i, 55)), Math.floor(z / 50))); if (s > 0.7 && Math.abs(z) < 90) blocks.push({ x, y, z, r: s * 0.55 });
  }
  const rock = new THREE.MeshStandardMaterial({ name: 'Loose stone', roughness: 0.92 }), leaf = new THREE.MeshStandardMaterial({ name: 'Scrub', roughness: 1 }), forms = [0, 1, 2].map((i) => stoneForm(i + 3, 0.45, phone ? 2 : 3));
  const cushion = (seed: number) => { const g = new THREE.IcosahedronGeometry(0.5, phone ? 1 : 2), p = g.attributes.position!, nn = g.attributes.normal!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.55 * N(x * 5.1 + seed, z * 5.1, y * 6) + 0.25 * N(x * 11 + seed, z * 11, y * 13); p.setXYZ(i, x * k, Math.max(-0.2, y * k), z * k); nn.setXYZ(i, x + 0.5 * (k - 1), y + 0.35, z - 0.5 * (k - 1)); } g.normalizeNormals(); return g; }, tufts = [cushion(1), cushion(5)];
  for (const k of ['crete', 'malta'] as const) { homes[k].add(scatter('Shore stones', forms, rock, stones[k], { cast: k === 'malta' }), scatter('Scrub', tufts, leaf, bushes[k], { cast: k === 'malta' })); stage.scene.add(homes[k]); }
  return { homes, blocks, set(s: WalkState) { homes.crete.visible = s === 'harbour'; homes.malta.visible = s === 'beach'; rainy.value = s === 'beach' ? 1 : 0; } };
}
