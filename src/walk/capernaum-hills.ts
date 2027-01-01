// The country round the lake, by bearing, as it is seen from Capernaum: the long level wall of the Golan to the east and south-east, the cliff of
// Arbel and its gap to the south-west, the hills over Tiberias, low land far to the south, and stony pasture rising behind the village.
// Distances are drawn in to less than half, heights with them, so that each stands about as high to the eye as it does there. Worked out in code; no survey.
import * as THREE from 'three';
import { beach, ground } from './capernaum-plan.ts';
import { N } from './voyage-plan.ts';

const ss = (x: number, a: number, b: number) => a < b ? THREE.MathUtils.smoothstep(x, a, b) : 1 - THREE.MathUtils.smoothstep(x, b, a), D = 180 / Math.PI;
/** bearing (0 east, 90 south, 180 west) and how far off the other shore is there */
const SHORE = [[-180, 60], [-8, 60], [2, 900], [8, 1750], [18, 2700], [32, 3700], [50, 4900], [72, 7400], [90, 8600], [104, 7800], [118, 5400], [131, 3900], [146, 2700], [158, 1500], [170, 480], [180, 120]] as const;
function across(a: number) { let i = 1; while (i < SHORE.length - 1 && a > SHORE[i]![0]) i++; const [x, p] = SHORE[i - 1]!, [y, q] = SHORE[i]!; return p + (q - p) * ss(a, x, y); }
export function hills(x: number, z: number): number {
  const a = Math.atan2(z, x) * D, r = Math.hypot(x, z), q = r - across(a); if (q < 0 && a > -8) return -6 - 8 * ss(-q, 0, 200);
  const big = N(x * 0.0011, z * 0.0011, 51), mid = N(x * 0.0042, z * 0.0042, 52), fine = N(x * 0.014, z * 0.014, 53);
  const north = ss(a, 6, -24) * ss(a, -186, -150) + ss(a, 166, 182) ; let h = 0;
  // stony pasture: long low swells that climb away from the lake
  h += Math.min(1, north) * (118 * ss(r, 140, 2300) + 62 * ss(r, 2200, 6000) + (9 + 30 * ss(r, 300, 1600)) * big + 9 * ss(r, 150, 700) * mid + 1.6 * fine);
  // the Golan: a narrow green shore, a steep furrowed face, and a top that runs level
  const gol = ss(a, -30, -6) * ss(a, 92, 74); if (gol > 0) { const along = r * a / D, rib = Math.abs(N(along * 0.0042, 3.1, 54)) * 2, gully = Math.abs(N(along * 0.0125, r * 0.0008, 55)) * 2, top = 232 + 26 * big + 8 * mid, face = ss(q - 260 * (1 - rib) - 110 * (1 - gully), 120, 1050); h += gol * (top * (0.20 * ss(q, 20, 520) + 0.80 * face) + 5 * fine * face); }
  // the far south
  h += ss(a, 76, 88) * ss(a, 112, 98) * (46 + 26 * big + 12 * mid) * ss(q, 0, 700);
  // over Tiberias
  h += ss(a, 96, 108) * ss(a, 134, 126) * (150 + 46 * big + 22 * mid) * ss(q - 90 * mid, 0, 900);
  // Arbel: it climbs slowly from the south and ends in a cliff to the north, over the gap; beyond the gap a smaller brother
  { const k = ss(a, 126, 138.4) * ss(a, 140.1, 139.2), c = ss(q + 60 * mid, 260, 420); h += k * (206 + 8 * mid) * c * (1 - 0.35 * ss(q, 900, 2200)); const m = ss(a, 141.6, 142.5) * ss(a, 153, 145); h += m * (152 + 12 * mid) * ss(q + 50 * mid, 420, 600); h += ss(a, 137, 142) * ss(a, 176, 160) * (78 + 40 * big + 18 * mid) * ss(q, 700, 2400); }
  return h + 0.6;
}
/** the near ground passes into the hills */
export const land = (x: number, z: number) => { const r = Math.hypot(x, z), k = ss(r, 105, 190); return k <= 0 ? ground(x, z) : k >= 1 ? hills(x, z) : ground(x, z) * (1 - k) + Math.max(hills(x, z), z > beach(x) ? -6 : 0.5) * k; };

function hillside(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name: 'Hills', roughness: 0.97 }); m.userData.noWear = true;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vOwn; float hH = 0.0; float hr(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
      float hn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hr(i), hr(i + vec2(1,0)), f.x), mix(hr(i + vec2(0,1)), hr(i + 1.0), f.x), f.y); }`)
      .replace('#include <map_fragment>', /* glsl */`{
        vec3 p = vOwn; float fp = max(length(dFdx(p)), length(dFdy(p))), up = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz).y;
        float a = hn(p.xz * 0.0031 + 3.0), b = hn(p.xz * 0.019 + 7.0), c = hn(vec2((p.x + p.z) * 0.05, p.y * 0.16) + 11.0), e = mix(0.5, hn(p.xz * 0.34 + 17.0), smoothstep(6.0, 1.0, fp));
        vec3 green = mix(vec3(0.115, 0.135, 0.050), vec3(0.235, 0.215, 0.090), b * 0.6 + a * 0.5), dry = mix(vec3(0.30, 0.235, 0.125), vec3(0.37, 0.30, 0.175), b), rock = mix(vec3(0.105, 0.092, 0.080), vec3(0.24, 0.205, 0.165), c);
        vec3 col = mix(green, dry, smoothstep(0.38, 0.70, a * 0.7 + b * 0.35));
        // tilled strips on the level land by the shore
        vec2 f = vec2(p.x * 0.94 + p.z * 0.34, p.z * 0.94 - p.x * 0.34) / vec2(150.0, 62.0); f.x += 0.5 * mod(floor(f.y), 2.0); vec2 cell = floor(f); float who = hr(cell), edge = min(min(fract(f.x), 1.0 - fract(f.x)) * 150.0, min(fract(f.y), 1.0 - fract(f.y)) * 62.0), flat_ = smoothstep(0.955, 0.985, up) * smoothstep(70.0, 30.0, p.y) * step(0.35, who);
        col = mix(col, mix(vec3(0.19, 0.135, 0.085), mix(vec3(0.15, 0.19, 0.055), vec3(0.36, 0.29, 0.13), step(0.72, who)), step(0.5, who)) * (0.86 + 0.28 * b), 0.72 * flat_); col *= 1.0 - 0.38 * flat_ * smoothstep(4.0, 1.5, edge) * smoothstep(5.0, 2.0, fp);
        float steep = smoothstep(0.93, 0.74, up + 0.12 * (c - 0.5)); col = mix(col, rock, steep * 0.88); hH = 1.6 * c * steep + 0.35 * e;
        // dark boulders lying in the grass, and bushes
        float st = smoothstep(0.80, 0.86, hn(p.xz * 0.55 + 31.0)) * smoothstep(3.2, 0.8, fp); col = mix(col, vec3(0.085, 0.078, 0.072), 0.8 * st * (1.0 - flat_)); float bu = smoothstep(0.66, 0.78, hn(p.xz * 0.085 + 41.0) * 0.7 + 0.3 * e) * (1.0 - flat_) * smoothstep(40.0, 12.0, fp); col = mix(col, vec3(0.075, 0.092, 0.040), 0.72 * bu);
        diffuseColor.rgb *= col * (0.84 + 0.32 * e); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(hH) * r1 + dFdy(hH) * r2) * 2.2 * smoothstep(14.0, 2.0, length(fwidth(vOwn)))); }');
  };
  m.customProgramCacheKey = () => 'capernaum-hills'; return m;
}
export function buildHills(phone: boolean): THREE.Mesh {
  // finer round Arbel's cliff, so that its edge is an edge
  const na = phone ? 300 : 620, nr = phone ? 34 : 66, turn: number[] = []; for (let i = 0; i <= na; i++) turn.push(-Math.PI + 2 * Math.PI * i / na); for (const e of [138.6, 139.0, 139.3, 139.6, 139.9, 141.8, 142.1, 142.4]) turn.push(e / D); turn.sort((a, b) => a - b);
  const row = nr + 1, pos = new Float32Array(turn.length * row * 3), nor = new Float32Array(pos.length), idx: number[] = [];
  turn.forEach((a, i) => { for (let j = 0; j <= nr; j++) {
    const t = j / nr, deg = a * D, far = deg > 2 && deg < 168, start = far ? Math.max(120, across(deg) - 160) : 120, r = start + (far ? 3600 : 7600) * t ** (far ? 1.35 : 2.3), x = r * Math.cos(a), z = r * Math.sin(a), k = i * row + j, inner = Math.abs(x) < 154 && z > -190 && z < 52 ? 1.4 : 0, y = land(x, z), e = Math.max(1.5, r * 0.004);
    pos.set([x, y - inner, z], k * 3); const nx = land(x - e, z) - land(x + e, z), nz = land(x, z - e) - land(x, z + e), l = Math.hypot(nx, 2 * e, nz); nor.set([nx / l, 2 * e / l, nz / l], k * 3);
    if (i && j) { const p = k - row - 1, q = k - row, s = k - 1; if (Math.max(pos[p * 3 + 1]!, pos[q * 3 + 1]!, pos[s * 3 + 1]!, y) > -3) idx.push(p, s, q, q, s, k); }
  } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, hillside()); m.name = 'The hills round the lake (illustrative)'; m.receiveShadow = false; m.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; return m;
}
