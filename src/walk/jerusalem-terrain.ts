import * as THREE from 'three';
import { FOOTING, Tracks } from './terrain/ground.ts';
import { TIER } from './quality.ts';

// The Jerusalem hills (walks spec §2.5) — one height function for the three walks set on them: Solomon's temple,
// Solomon's royal precinct and Nehemiah's Jerusalem, so the three are recognisably the same place.
//
// The base form is Nehemiah's `naturalCubits` (the best of the three before; it moved here unchanged so Nehemiah's plan
// — wallTop, gates, towers, collision — is byte-for-byte what it was). Coordinates are Nehemiah's: cubits, east = +x,
// north = +z, the second temple's house centred at (112, 250). Each walk maps its own local frame onto these with a
// FRAME below, and levels its own built platform; everything outside that is this ground.
//
// What is ours and not the text's: every height here. Scripture puts the house on Mount Moriah (2 Chr 3:1), the city
// on its ridge with the Kidron east and the valleys of Hinnom and the Tyropoeon west and south (Neh 2:13–15; 3:15); the
// shape of the ground is illustrative, as the Evidence dialogs say.
//
// Surface: rounded limestone hills, convex shoulders, V valleys. No peaks, no dunes. Slopes over ~22° break into
// horizontal limestone ledges (the bedding of the Judean hills) — geometry in the near field, banding in the shader
// beyond — terra rossa in the hollows, pale outcrop on the shoulders, dry summer grass at 30–50 % cover, deeper green
// only in the King's Garden and the Kidron bed. All procedural: zero shipped bytes, no painted or generated images.

const gauss = (x: number, z: number, cx: number, cz: number, r: number): number =>
  Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

const smax = (a: number, b: number, k = 0.18): number => {
  const m = Math.max(a, b);
  // One exponent is always exp(0). Save eight calls per terrain sample.
  return m + Math.log(1 + Math.exp(k * (Math.min(a, b) - m))) / k;
};

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Ophel and City of David ridge descending south from Mount Moriah toward Siloam. */
function cityOfDavidRidge(x: number, z: number): number {
  const ax = 115;
  const az = 170;
  const bx = 10;
  const bz = -330;
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq));
  const dist = Math.hypot(x - (ax + dx * u), z - (az + dz * u));
  return (58 - 40 * u) * Math.exp(-((dist / 100) ** 2));
}

/** Sculpted Jerusalem hills & surrounding Kidron / Hinnom / Tyropoeon topography in cubits (Nehemiah's frame). */
export function naturalCubits(x: number, z: number): number {
  let h = 0;
  h = smax(h, 66 * gauss(x, z, 135, 250, 160)); // Mount Moriah / Temple summit
  h = smax(h, 64 * gauss(x, z, -135, 160, 165)); // Western hill (Mishneh)
  h = smax(h, 56 * gauss(x, z, -125, -90, 140)); // SW shoulder above Hinnom
  h = smax(h, cityOfDavidRidge(x, z)); // Ophel & City of David spur
  h = smax(h, 86 * gauss(x, z, 540, 250, 240)); // Mount of Olives across Kidron
  h = smax(h, 60 * gauss(x, z, 60, -640, 260)); // Southern rise beyond Hinnom
  h = smax(h, 58 * gauss(x, z, -560, 40, 280)); // Western ridge
  h = smax(h, 52 * gauss(x, z, -60, 600, 280)); // Northern plateau
  return h - 14;
}

// ── deterministic noise (no Math.random: a screenshot must repeat) ────────────────────────────────────────────────
function hash2(ix: number, iz: number): number {
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function vnoise(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
export function fbm(x: number, z: number, oct = 4): number {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f + i * 17.3, z * f - i * 9.1); n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}
export const rand = (n: number): number => hash2(n, n * 7 + 3);

/** Each walk's frame on the shared hills: local cubits → Nehemiah cubits, and the local height that is "zero". */
export interface JerusalemFrame { ox: number; oz: number; level: number }
/** Solomon's temple walk: the house centred at the origin, floor at 0, front to the east — over the second temple's house. */
export const TEMPLE_FRAME: JerusalemFrame = { ox: 112, oz: 250, level: naturalCubits(124, 250) };
/** Solomon's royal precinct: the Great Court centred at the origin at 0, the temple 222 cubits north. */
export const PALACE_FRAME: JerusalemFrame = { ox: 112, oz: 28, level: naturalCubits(112, 28) };

/** Natural ground in a walk's own frame and cubits, relative to its zero. */
export const localNatural = (f: JerusalemFrame, x: number, z: number): number => naturalCubits(x + f.ox, z + f.oz) - f.level;

const LEDGE_START = .36;

/**
 * Limestone ledges on the steeper ground (spec §2.5): a mean-neutral offset, cubits, to add to a height on slopes over
 * about 22°. `slope` is rise over run. Ledge risers are ~2.4 cubits (1.1 m) apart in height, with noise in the phase so
 * they read as bedding that comes and goes, not contour lines. Callers fade it out near anything walkable or built.
 */
export function ledgeOffset(x: number, z: number, h: number, slope: number): number {
  const k = smoothstep(LEDGE_START, 0.62, slope);
  if (k <= 0) return 0;
  const STEP = 2.4;
  const hp = h + (fbm(x * 0.012, z * 0.012, 2) - 0.5) * 3.2;
  const q = hp / STEP;
  const f = q - Math.floor(q);
  // Flat tread for 70 % of the interval, steep riser for the rest; centred so the mean offset is ~0.
  const prof = f < 0.3 ? f / 0.3 : 1;
  const terraced = (Math.floor(q) + prof * 1.0) * STEP;
  const off = (terraced - hp) + STEP * 0.35;
  return off * k * (0.55 + 0.45 * vnoise(x * 0.03, z * 0.03));
}

const C_SOIL = new THREE.Color('#8a5a3c');     // terra rossa
const C_OUTCROP = new THREE.Color('#cdbfa3');  // limestone outcrop
const C_GRASS = new THREE.Color('#b9a46a');    // dry summer grass, thorn
const C_GREEN = new THREE.Color('#6f7752');    // olive / garden green (≤ 45 % saturation)
const C_EARTH = new THREE.Color('#b7a080');    // trodden earth inside a city
const tmpA = new THREE.Color();

export interface ColourOpts {
  /** 0..1: how much of this point is inside a built city (beaten earth). */
  city?: number;
  /** 0..1: irrigated garden (King's Garden, Kidron bed). */
  garden?: number;
}

/** Albedo of the ground at a point, Nehemiah-frame cubits; h = height there, slope = rise/run. Inside the walk's palette. */
export function groundColour(x: number, z: number, h: number, slope: number, out: THREE.Color, o: ColourOpts = {}): THREE.Color {
  const mask = fbm(x * 0.022, z * 0.022, 3);            // 30–60 m patches
  const fine = vnoise(x * 0.21, z * 0.21);
  // Outcrop on shoulders and steep ground; soil collects in hollows and on gentle ground.
  const rock = THREE.MathUtils.clamp(smoothstep(0.22, 0.6, slope) * 0.85 + (mask - 0.55) * 0.9, 0, 1);
  const grass = THREE.MathUtils.clamp(0.42 + (fine - 0.5) * 0.5 + (0.5 - mask) * 0.4 - rock * 0.6, 0, 1);
  out.copy(C_SOIL).lerp(C_GRASS, grass).lerp(C_OUTCROP, rock);
  // Valleys a little greener (Kidron bed); summits paler.
  const low = 1 - smoothstep(-6, 14, h);
  out.lerp(C_GREEN, low * 0.32 + (o.garden ?? 0) * 0.75);
  if (o.city) out.lerp(tmpA.copy(C_EARTH).multiplyScalar(0.94 + fine * 0.1), o.city * 0.78);
  // Macro value variation ±8 %, hue held.
  out.multiplyScalar(0.92 + mask * 0.16);
  // hold saturation under the palette's 30 % for earth: a little toward its own grey
  const g = (out.r + out.g + out.b) / 3;
  out.lerp(tmpA.setRGB(g, g, g), 0.18);
  return out;
}

// The ground and the works receive the same per-city cubit getter. Key the
// hand-off by that getter so a second build cannot paint another city's map.
const cityMaterials = new WeakMap<() => number, THREE.Material>();
export function cityFooting(cubit: () => number, phone: boolean) {
  const material = cityMaterials.get(cubit);
  if (!material) return;
  const tracks = new Tracks([-272,-376,512,800], 1.5 * FOOTING.scale[phone ? 'phone' : TIER]);
  tracks.bind(material, 'city');
  return { tracks, height: material.userData.stoneHeight as TerrainBuild['heightAt'] };
}

/**
 * The ground material: vertex albedo, with a world-scale detail layer in the shader — two noise scales cross-faded so
 * nothing tiles, and horizontal bedding bands on the steep faces, so ledges continue as tone where the mesh is too
 * coarse to carry them. `open`: open hillside, with scrub and stones as tone where they are too far off to be drawn (hill-dress.ts draws the near ones).
 * `unit` = metres per local unit of the mesh it is used on (the world position is converted
 * back to cubits for the pattern, so it survives the Measures cubit slider).
 */
export function jerusalemGroundMaterial(unitMetresPerCubit: () => number, open = false): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.93, metalness: 0 });
  const uCubit = { value: unitMetresPerCubit() };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uJCubit = uCubit;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vJWorld;\nvarying vec3 vJNormalW;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vJWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vJNormalW = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vJWorld;
        varying vec3 vJNormalW;
        uniform float uJCubit;
        float jh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float jn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
          return mix(mix(jh(i), jh(i+vec2(1,0)), u.x), mix(jh(i+vec2(0,1)), jh(i+vec2(1,1)), u.x), u.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 pc = vJWorld / uJCubit;
          float d = length(cameraPosition - vJWorld);
          // detail ×3 finer and carried further, macro variation ±8 % (the review: a blurred beige sheet)
          float n1 = jn(pc.xz * 2.7) * 0.6 + jn(pc.xz * 8.1) * 0.4;           // gravel, tufts
          float n2 = jn(pc.xz * 0.11 + 3.7);                                    // 4 m patches
          float near = 1.0 - smoothstep(40.0, 220.0, d);
          diffuseColor.rgb *= mix(1.0, 0.86 + n1 * 0.26, near) * (0.92 + n2 * 0.16);
          ${open ? `
          // Scrub and stones as tone: clumps two to five cubits across, thicker in some places than in others, melting to their mean with distance.
          float sc = jn(pc.xz * 0.62 + 31.0) * 0.55 + jn(pc.xz * 1.55 - 17.0) * 0.45 + (jn(pc.xz * 0.045) - 0.5) * 0.42;
          float far = smoothstep(260.0, 620.0, d), scrub = mix(smoothstep(0.56, 0.68, sc), 0.30, far) * (1.0 - smoothstep(0.25, 0.6, 1.0 - abs(vJNormalW.y)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.118, 0.115, 0.062) * (0.75 + 0.5 * n1), scrub * 0.62);
          float st = smoothstep(0.73, 0.79, jn(pc.xz * 1.9 + 71.0)) * (1.0 - far) * (1.0 - scrub);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.47, 0.42, 0.335), st * 0.5);` : ''}
          // Bedding: pale faces, darker overhang lines, on steep ground only.
          float steep = smoothstep(0.55, 0.85, 1.0 - abs(vJNormalW.y));
          float band = fract(pc.y / 2.4 + jn(pc.xz * 0.05) * 0.8);
          float ledge = smoothstep(0.0, 0.06, band) * (1.0 - smoothstep(0.82, 1.0, band));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(0.62, 1.08, ledge) + vec3(0.03, 0.028, 0.02) * ledge, steep * 0.7);
        }`);
  };
  mat.customProgramCacheKey = () => open ? 'jerusalem-ground-open-1' : 'jerusalem-ground-v1';
  if (!open) cityMaterials.set(unitMetresPerCubit, mat);
  mat.userData.setCubit = (c: number) => { uCubit.value = c; };
  return mat;
}

export interface TerrainBuild {
  /** Local frame: side length and samples per side of the near grid, and its centre. */
  size: number; seg: number; cx?: number; cz?: number;
  /** Height in the local frame's units at a local point (already including any levelling of the walk's platforms). */
  heightAt: (x: number, z: number) => number;
  /** Local → Nehemiah cubits, for the colour pattern. */
  toNeh: (x: number, z: number) => [number, number];
  /** Local units per cubit (1 when the mesh is built in cubits; the cubit in metres when in metres). */
  unitsPerCubit: number;
  colourOpts?: (nx: number, nz: number) => ColourOpts;
  /** 0..1 where geometric ledges are allowed (fade to 0 near anything walkable or built). Default: none. */
  ledgeMask?: (x: number, z: number) => number;
}

/** A grid mesh of the hills in a walk's local frame. Returns the mesh and the height function it drew (ledges included). */
export function buildJerusalemTerrain(b: TerrainBuild, material: THREE.Material): { mesh: THREE.Mesh; drawnHeight: (x: number, z: number) => number } {
  const cx = b.cx ?? 0, cz = b.cz ?? 0, u = b.unitsPerCubit;
  const geo = new THREE.PlaneGeometry(b.size, b.size, b.seg, b.seg);
  geo.rotateX(-Math.PI / 2);
  geo.translate(cx, 0, cz);
  const p = geo.attributes.position!;
  const row = b.seg + 1, step = b.size / b.seg;
  const base = new Float32Array(p.count);
  // Only the palace has the stone ascent. Keep the earth below the bottom of
  // each riser, allowing a whole grid cell at either cheek on the phone grid.
  const [ox, oz] = b.toNeh(0, 0);
  const ascent = ox === PALACE_FRAME.ox && oz === PALACE_FRAME.oz;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let h = b.heightAt(x, z);
    if (ascent && z > 118 && z < 180 && Math.abs(x) < 24) {
      const bed = .9 + (z - 125.5) * 17 / (13 * 3.7);
      h -= Math.max(0, h - bed) * (1 - smoothstep(13, 24, Math.abs(x)));
    }
    base[i] = h;
  }
  const slopeAt = (i: number): number => {
    const c = i % row, r = (i / row) | 0;
    const hx = (base[i + (c < b.seg ? 1 : 0)]! - base[i - (c > 0 ? 1 : 0)]!) / (2 * step);
    const hz = (base[i + (r < b.seg ? row : 0)]! - base[i - (r > 0 ? row : 0)]!) / (2 * step);
    return Math.hypot(hx, hz);
  };
  const colors = new Float32Array(p.count * 3);
  const col = new THREE.Color();
  const drawn = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const s = slopeAt(i);
    const [nx, nz] = b.toNeh(x, z);
    const hC = base[i]! / u;
    // A gentle slope has zero ledge offset. Avoid the city wall distance
    // search on those vertices, which include every level pad.
    const lm = b.ledgeMask && s > LEDGE_START ? b.ledgeMask(x, z) : 0;
    const off = lm > 0 ? ledgeOffset(nx, nz, hC, s) * lm * u : 0;
    drawn[i] = base[i]! + off;
    p.setY(i, drawn[i]!);
    groundColour(nx, nz, hC, s + Math.abs(off) * 0.08, col, b.colourOpts?.(nx, nz));
    col.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.userData.dynamic = true;
  mesh.name = 'Jerusalem hills (illustrative ground)';
  // Bilinear lookup on the drawn grid, so the walker stands on what is drawn.
  const drawnHeight = (x: number, z: number): number => {
    const fx = (x - cx + b.size / 2) / step, fz = (z - cz + b.size / 2) / step;
    if (fx < 0 || fz < 0 || fx >= b.seg || fz >= b.seg) return b.heightAt(x, z);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const i = iz * row + ix;
    const a = drawn[i]!, bb = drawn[i + 1]!, c = drawn[i + row]!, d = drawn[i + row + 1]!;
    return (a * (1 - tx) + bb * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  };
  if (ascent) {
    const tracks = new Tracks([-84,92,168,104], 3 * FOOTING.scale[TIER]);
    tracks.stroke('wear', 6, .83, [[0,104],[.7,115],[0,124]]);
    for (const side of [-1,1]) {
      tracks.stroke('edge', 2.1, .94, [[side*7,122],[side*7,173]]);
      tracks.stroke('edge', 2.4, .7, [[side*7,176],[side*58,176]]);
      for (let i = 0; i < 88; i++) {
        const x = side * (7.2 + rand(710+i)**2*26), z = 122 + rand(930+i)*51;
        tracks.dab('fines', x, z, .6 + rand(620+i)*2, .44);
        tracks.dab('edge', x+.44, z-.34, .93, .66);
      }
    }
    tracks.bind(material, 'ascent');
  } else if (ox === 0 && oz === 0) {
    // The diagonals in PlaneGeometry run from top right to bottom left.
    material.userData.stoneHeight = (x: number, z: number) => {
      const fx = (x - cx + b.size/2)/step, fz = (z - cz + b.size/2)/step;
      const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx-ix, tz = fz-iz;
      const i = iz*row + ix;
      return tx+tz <= 1 ? drawn[i]!*(1-tx-tz)+drawn[i+1]!*tx+drawn[i+row]!*tz
        : drawn[i+row+1]!*(tx+tz-1)+drawn[i+1]!*(1-tz)+drawn[i+row]!*(1-tx);
    };
  }
  return { mesh, drawnHeight };
}

/** A coarse outer ring of the same hills to the haze line (~1.4 km), so the horizon is ground fading into air, never an edge. */
export function buildJerusalemOuterRing(b: Omit<TerrainBuild, 'seg' | 'ledgeMask'> & { inner: number; seg?: number }, material: THREE.Material): THREE.Mesh {
  const seg = b.seg ?? 96;
  const cx = b.cx ?? 0, cz = b.cz ?? 0, u = b.unitsPerCubit;
  const geo = new THREE.PlaneGeometry(b.size, b.size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  geo.translate(cx, 0, cz);
  const p = geo.attributes.position!;
  const colors = new Float32Array(p.count * 3);
  const col = new THREE.Color();
  // A constant drop alone lets the unlevelled ridge break through the
  // palace stairs. Omit whole cells inside the near grid, retaining an
  // overlapping skirt one coarse cell wide around the join.
  const step = b.size / seg, half = b.inner / 2 - step * .5;
  const index = geo.index!;
  let next = 0;
  for (let i = 0; i < index.count; i += 6) {
    const a = index.getX(i);
    if (Math.abs(p.getX(a) + step / 2 - cx) < half - step &&
        Math.abs(p.getZ(a) + step / 2 - cz) < half - step) continue;
    for (let j = 0; j < 6; j++) index.setX(next++, index.getX(i + j));
  }
  geo.setIndex(new THREE.BufferAttribute(index.array.subarray(0, next), 1));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    // Under the near grid the ring drops away, so the two never fight for the same pixels.
    const inside = Math.abs(x - cx) < half && Math.abs(z - cz) < half;
    const h = b.heightAt(x, z) - (inside ? 6 * u : 0);
    p.setY(i, h);
    // Keep the height grid intact under the court, even where no triangles are drawn.
    if (Math.abs(x - cx) < half - 2 * step && Math.abs(z - cz) < half - 2 * step) continue;
    const [nx, nz] = b.toNeh(x, z);
    const e = 4 * u;
    const s = Math.hypot(b.heightAt(x + e, z) - b.heightAt(x - e, z), b.heightAt(x, z + e) - b.heightAt(x, z - e)) / (2 * e);
    groundColour(nx, nz, h / u, s, col);
    col.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.userData.dynamic = true;
  mesh.name = 'Jerusalem hills, outer ring';
  return mesh;
}
