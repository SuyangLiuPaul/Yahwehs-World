// The country round Bethlehem, by bearing: to the east the land breaks up and falls away as bare pale wilderness toward the Salt Sea, and beyond it the
// high land of Moab stands along the sky as one level blue wall; on the other sides are the rounded, stepped hills of Judah. Distances are drawn in to
// about a third. Worked out in code from what one sees there; it is no survey.
import * as THREE from 'three';
import { ground } from './bethlehem-plan.ts';
import { NOISE } from './bethlehem-stone.ts';
import { N } from './voyage-plan.ts';

const ss = (x: number, a: number, b: number) => a < b ? THREE.MathUtils.smoothstep(x, a, b) : 1 - THREE.MathUtils.smoothstep(x, b, a), D = 180 / Math.PI, CX = 44, lerp = THREE.MathUtils.lerp;
/** how far a bearing (0 east, 90 south) looks to the wilderness, 0 to 1 */
const wild = (a: number) => ss(a, -72, -34) * ss(a, 84, 46);
export function hills(x: number, z: number): number {
  const dx = x - CX, a = Math.atan2(z, dx) * D, r = Math.hypot(dx, z), w = wild(a);
  const big = N(x * 0.0011, z * 0.0011, 61), mid = N(x * 0.0038, z * 0.0038, 62), fine = N(x * 0.013, z * 0.013, 63);
  // Judah: one rounded hill behind another, a little higher than the village to the north and west
  const judah = -14 * ss(r, 90, 260) + 62 * ss(r, 260, 1500) + 70 * ss(r, 1500, 5000) + (20 + 70 * ss(r, 250, 1400)) * big * 1.3 + 26 * ss(r, 150, 700) * mid + 3 * fine;
  if (w <= 0) return judah;
  // the wilderness: ridges that run down to the east, cut by dry gullies, each lower than the last
  const along = dx * 0.96 + z * 0.22, across = z * 0.96 - dx * 0.22, sway = 90 * N(along * 0.0016, across * 0.0011, 64), ridge = 1 - Math.abs(N((across + sway) * 0.0031, along * 0.0009, 65)) * 2, rib = 1 - Math.abs(N((across + sway) * 0.011, along * 0.0042, 66)) * 2, gully = 1 - Math.abs(N(along * 0.0062, across * 0.0052, 67)) * 2;
  let east = -12 - 30 * ss(r, 100, 520) - 250 * ss(r, 420, 4700) + ss(r, 150, 600) * (54 * (ridge - 0.45) + 24 * (rib - 0.5) + 13 * gully * ss(r, 250, 1200) + 8 * mid) + 1.5 * fine;
  // the deep of the Salt Sea is hidden; over it stands Moab, furrowed and level
  const far = 6900 + 260 * N(a * 0.05, 1, 68), q = r - far; if (q > -900) { const along2 = r * a / D, f = Math.abs(N(along2 * 0.0021, 2.2, 69)) * 2, g = Math.abs(N(along2 * 0.0066, r * 0.0004, 70)) * 2, top = 104 + 22 * N(along2 * 0.00055, 4, 71) + 5 * f; east = lerp(east, top * (0.18 * ss(q, -700, 0) + 0.82 * ss(q - 300 * (1 - f) - 130 * (1 - g), 0, 900)) - 250 * (1 - ss(q, -800, 300)), ss(q, -900, -300)); }
  return lerp(judah, east, w);
}
/** the near ground passes into the hills */
export const land = (x: number, z: number) => { const r = Math.hypot(x - CX, z), k = ss(r, 92, 175); return k <= 0 ? ground(x, z) : k >= 1 ? hills(x, z) : ground(x, z) * (1 - k) + hills(x, z) * k; };

function hillside(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name: 'Hills', roughness: 0.97 }); m.userData.noWear = true;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOwn; float hH = 0.0; ${NOISE}`)
      .replace('#include <map_fragment>', /* glsl */`{
        vec3 p = vOwn; float fp = max(length(dFdx(p)), length(dFdy(p))), up = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz).y;
        float r = length(p.xz - vec2(${CX.toFixed(1)}, 0.0)), a = rn(p.xz * 0.0037 + 3.0), b = rn(p.xz * 0.021 + 7.0), e = mix(0.5, rn(p.xz * 0.34 + 17.0), smoothstep(6.0, 1.0, fp));
        float bear = atan(p.z, p.x - ${CX.toFixed(1)}) * 57.2958, w = smoothstep(-66.0, -36.0, bear + 10.0 * (a - 0.5)) * (1.0 - smoothstep(48.0, 82.0, bear + 10.0 * (a - 0.5))) * smoothstep(150.0, 520.0, r + 180.0 * (b - 0.5));
        // Judah: grey rock in level steps, thin grass turned yellow, dark scrub and olives
        float stepY = p.y * 0.42 + 0.9 * b, ledge = smoothstep(0.30, 0.48, abs(fract(stepY) - 0.5)) * smoothstep(0.995, 0.93, up) * smoothstep(9.0, 2.0, fp);
        vec3 grass = mix(vec3(0.30, 0.255, 0.135), vec3(0.235, 0.225, 0.110), a), stone = vec3(0.40, 0.365, 0.30) * (0.8 + 0.4 * b); vec3 judah = mix(grass, stone, clamp(0.25 + 0.55 * ledge + 0.35 * (b - 0.5), 0.0, 1.0));
        float bu = smoothstep(0.56, 0.70, rn(p.xz * 0.095 + 41.0) * 0.66 + 0.36 * a) * smoothstep(60.0, 14.0, fp); judah = mix(judah, vec3(0.105, 0.115, 0.060), 0.72 * bu);
        // the wilderness: chalk and marl, cream to ash, in level bands where the slopes are cut
        float band = rn(vec2(p.y * 0.15 + 1.4 * b, 3.0)), fine_ = rn(vec2(p.y * 0.55 + b, 9.0)); vec3 chalk = mix(vec3(0.50, 0.415, 0.30), vec3(0.62, 0.535, 0.405), a * 0.6 + band * 0.5); chalk *= 0.84 + 0.20 * band + 0.10 * fine_ * smoothstep(8.0, 2.0, fp); chalk = mix(chalk, vec3(0.36, 0.30, 0.20), 0.45 * smoothstep(0.55, 0.8, b) * smoothstep(0.90, 0.99, up));
        vec3 moab = mix(vec3(0.36, 0.26, 0.20), vec3(0.46, 0.35, 0.265), band); chalk = mix(chalk, moab, smoothstep(5600.0, 6600.0, r));
        vec3 col = mix(judah, chalk, w); hH = (0.9 * ledge + 0.35 * e) * (1.0 - w) + 0.5 * b * w;
        float st = smoothstep(0.80, 0.86, rn(p.xz * 0.55 + 31.0)) * smoothstep(3.2, 0.8, fp); col = mix(col, vec3(0.52, 0.48, 0.40), 0.7 * st * (1.0 - w));
        diffuseColor.rgb *= col * (0.84 + 0.32 * e); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(hH) * r1 + dFdy(hH) * r2) * 2.0 * smoothstep(14.0, 2.0, length(fwidth(vOwn)))); }');
  };
  m.customProgramCacheKey = () => 'bethlehem-hills'; return m;
}
/** the near ground is a sheet of its own inside this box; here the hills lie just under it */
export const NEAR = { x0: -74, x1: 150, z: 92 } as const;
export function buildHills(phone: boolean): THREE.Mesh {
  // finer to the east, where the furrows are
  const na = phone ? 250 : 560, nr = phone ? 46 : 92, turn: number[] = []; for (let i = 0; i <= na; i++) { const k = i / na, q = -Math.PI + 2 * Math.PI * k; turn.push(q - 0.42 * Math.sin(q)); }
  const row = nr + 1, pos = new Float32Array(turn.length * row * 3), nor = new Float32Array(pos.length), idx: number[] = [];
  turn.forEach((a, i) => { for (let j = 0; j <= nr; j++) {
    const t = j / nr, r = 78 + 8600 * t ** 2.5, x = CX + r * Math.cos(a), z = r * Math.sin(a), k = i * row + j, inner = x > NEAR.x0 && x < NEAR.x1 && Math.abs(z) < NEAR.z ? 2.2 : 0, y = land(x, z), e = Math.max(1.5, r * 0.006);
    pos.set([x, y - inner, z], k * 3); const nx = land(x - e, z) - land(x + e, z), nz = land(x, z - e) - land(x, z + e), l = Math.hypot(nx, 2 * e, nz); nor.set([nx / l, 2 * e / l, nz / l], k * 3);
    if (i && j) { const p = k - row - 1, q = k - row, s = k - 1; idx.push(p, s, q, q, s, k); }
  } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, hillside()); m.name = 'The hills of Judah, the wilderness and Moab (illustrative)'; m.receiveShadow = false; m.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; return m;
}
