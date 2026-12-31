// Earth, mudbrick and field stone for Jericho, drawn in the shader: courses, joints, flaking mud plaster and straw are made from numbers,
// so they hold up with the eye against the wall, and fade to an even tone before they are too fine for the screen. No picture is loaded.
//
// Brick and plaster read the mesh's uv: metres along the wall, metres above its foot. Everything else reads the place in the world.
import * as THREE from 'three';

const GLSL = /* glsl */`
  float eh1(float n){ vec3 p = fract(vec3(n) * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float eh2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float en2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(eh2(i), eh2(i+vec2(1,0)), u.x), mix(eh2(i+vec2(0,1)), eh2(i+vec2(1,1)), u.x), u.y); }
  float ef2(vec2 p){ return en2(p) * 0.52 + en2(p * 2.13 + 7.7) * 0.28 + en2(p * 4.4 + 3.1) * 0.14 + en2(p * 9.1 + 1.3) * 0.06; }
  float ef3(vec3 p){ return walkNoise3(p) * 0.55 + walkNoise3(p * 2.2 + 5.0) * 0.28 + walkNoise3(p * 4.7 + 9.0) * 0.17; }
`;

type Kind = 'brick' | 'plaster' | 'heap' | 'stone' | 'slope';

const BODY: Record<Kind, string> = {
  // Sun-dried brick in courses, with the mud coat still on in most places and gone in patches, more so at the foot and the head.
  brick: /* glsl */`
    vec2 bp = vEarth;
    float fp = max(length(fwidth(bp)), 1e-4);
    float cH = 0.135, cL = 0.40, row = floor(bp.y / cH);
    float bu = bp.x / cL + 0.5 * mod(row, 2.0) + 0.10 * (eh1(row) - 0.5);
    float id = eh2(vec2(floor(bu), row));
    float wob = 0.012 * (en2(bp * 9.0) - 0.5);
    float jx = (0.5 - abs(fract(bu) - 0.5)) * cL + wob, jy = (0.5 - abs(fract(bp.y / cH) - 0.5)) * cH + wob;
    float jd = min(jx, jy), fine = 1.0 - smoothstep(0.010, 0.036, fp);
    float joint = (1.0 - smoothstep(0.004, 0.016 + fp, jd)) * fine;
    float broad = ef2(bp * vec2(0.34, 0.46) + 11.0), edgeN = ef2(bp * 2.3 + 31.0);
    float bare = smoothstep(0.0, 0.05, broad * 0.72 + edgeN * 0.28 - (0.565 - EARTH_BARE));
    vec3 brickCol = mix(vec3(0.335, 0.232, 0.146), vec3(0.455, 0.335, 0.215), id) * (0.86 + 0.28 * ef2(bp * 5.0 + id * 40.0));
    brickCol = mix(brickCol, vec3(0.50, 0.40, 0.275) * (0.9 + 0.2 * en2(bp * 14.0)), joint * 0.75);
    vec3 coat = vec3(0.545, 0.425, 0.290) * (0.80 + 0.36 * ef2(bp * vec2(0.8, 1.1) + 3.0));
    coat *= mix(vec3(1.0), vec3(1.05, 0.98, 0.90), en2(bp * 0.21));
    // chopped straw in the coat, near to the eye only
    float st = en2(vec2(bp.x * 26.0 + 9.0 * en2(bp * 5.0), bp.y * 120.0)), nearK = 1.0 - smoothstep(0.004, 0.014, fp);
    coat += vec3(0.10, 0.085, 0.045) * smoothstep(0.80, 0.95, st) * nearK;
    float crack = 1.0 - smoothstep(0.0, 0.035, abs(ef2(bp * 1.7 + 50.0) - 0.5));
    coat *= 1.0 - 0.18 * crack * (1.0 - smoothstep(0.01, 0.05, fp));
    // rain has run down it, and the foot is dark with splash and dust
    float run = en2(vec2(bp.x * 2.6, bp.y * 0.16)) * en2(vec2(bp.x * 0.8, 4.0));
    vec3 col = mix(coat, brickCol, bare);
    col *= 1.0 - 0.24 * smoothstep(0.22, 0.62, run);
    col = mix(col, col * vec3(0.80, 0.74, 0.66), (1.0 - smoothstep(0.1, 1.1 + en2(bp * 0.7), bp.y)) * 0.7);
    float round2 = smoothstep(0.0, 0.05, jd);
    eBump = mix(0.030 + 0.012 * ef2(bp * 3.0) + 0.004 * en2(bp * 22.0) - 0.004 * crack, (0.016 * round2 + 0.010 * id + 0.006 * en2(bp * 16.0)) * fine, bare);
    diffuseColor.rgb = col * vTone;`,
  // House fronts and roofs: the coat is whole and hand-smoothed.
  plaster: /* glsl */`
    vec2 bp = vEarth; float fp = max(length(fwidth(bp)), 1e-4);
    vec3 col = diffuseColor.rgb * (0.80 + 0.36 * ef2(bp * vec2(0.7, 0.9)));
    float bare = smoothstep(0.0, 0.05, ef2(bp * 0.62 + 19.0) - 0.62);
    float row = floor(bp.y / 0.135), bu = bp.x / 0.40 + 0.5 * mod(row, 2.0);
    float jd = min((0.5 - abs(fract(bu) - 0.5)) * 0.40, (0.5 - abs(fract(bp.y / 0.135) - 0.5)) * 0.135);
    float fine = 1.0 - smoothstep(0.010, 0.036, fp);
    vec3 br = vec3(0.40, 0.285, 0.18) * (0.85 + 0.3 * eh2(vec2(floor(bu), row)));
    br = mix(br, vec3(0.50, 0.40, 0.275), (1.0 - smoothstep(0.004, 0.018, jd)) * fine * 0.7);
    col = mix(col, br, bare);
    float run = en2(vec2(bp.x * 3.1, bp.y * 0.2));
    col *= 1.0 - 0.16 * smoothstep(0.5, 0.85, run);
    col = mix(col, col * vec3(0.78, 0.71, 0.62), (1.0 - smoothstep(0.05, 0.8, bp.y)) * 0.65);
    eBump = 0.02 * ef2(bp * 2.2) + 0.004 * en2(bp * 24.0) - 0.016 * bare + 0.012 * bare * smoothstep(0.0, 0.05, jd) * fine;
    diffuseColor.rgb = col * vTone;`,
  // Broken brick, brick dust and clods.
  heap: /* glsl */`
    vec3 wp = vFogWorld; float fp = max(length(fwidth(wp)), 1e-4);
    float a = ef3(wp * vec3(0.55, 0.9, 0.55)), b = ef3(wp * 2.6 + 4.0), c = walkNoise3(wp * 11.0);
    vec3 col = mix(vec3(0.36, 0.250, 0.158), vec3(0.545, 0.415, 0.275), smoothstep(0.30, 0.68, a));
    col = mix(col, vec3(0.44, 0.285, 0.185), 0.5 * smoothstep(0.52, 0.72, b));
    // broken brick at arm's length: one piece to a cell, each lying its own way, so no course or grid is left in it
    vec3 cp = mat3(0.79, -0.21, 0.57, 0.38, 0.90, -0.19, -0.47, 0.37, 0.80) * wp * 4.6 + 0.55 * vec3(b, a, c), ci = floor(cp), cf = fract(cp) - 0.5;
    float cell = walkHash3(ci), turn = 6.283 * walkHash3(ci + 17.0), lean = 1.2 * (walkHash3(ci + 31.0) - 0.5);
    cf.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * cf.xz; cf.xy = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * cf.xy;
    vec3 half3 = vec3(0.30, 0.17, 0.21) * (0.75 + 0.45 * cell); vec3 over = abs(cf) - half3 + 0.03 * (c - 0.5);
    float lump = (1.0 - smoothstep(-0.03, 0.05, max(over.x, max(over.y, over.z)))) * step(0.30, cell) * (1.0 - smoothstep(0.03, 0.10, fp));
    col *= 0.80 + 0.26 * b + 0.12 * c;
    col = mix(col, col * (0.80 + 0.5 * cell), lump);
    eBump = 0.10 * b + 0.025 * c * (1.0 - smoothstep(0.02, 0.07, fp)) + 0.035 * lump * cell;
    diffuseColor.rgb = col * vTone;`,
  // Field stone from the hills: pale limestone, pitted, lichen-dark in the hollows.
  stone: /* glsl */`
    vec3 wp = vFogWorld; float fp = max(length(fwidth(wp)), 1e-4);
    float a = ef3(wp * 1.7), b = ef3(wp * 6.3 + 7.0), c = walkNoise3(wp * 31.0);
    vec3 col = diffuseColor.rgb * (0.70 + 0.52 * a);
    col = mix(col, vec3(0.235, 0.205, 0.165), 0.5 * smoothstep(0.55, 0.80, b));
    col = mix(col, vec3(0.62, 0.53, 0.40), 0.30 * smoothstep(0.55, 0.75, walkNoise3(wp * 0.9 + 3.0)));
    float near = 1.0 - smoothstep(0.006, 0.030, fp);
    col *= 1.0 - 0.20 * near * smoothstep(0.62, 0.85, c);
    eBump = 0.045 * b + 0.008 * c * near;
    diffuseColor.rgb = col * vTone;`,
  // The slope between the walls: beaten earth under a lime coat that the rain has cut.
  slope: /* glsl */`
    vec3 wp = vFogWorld; float fp = max(length(fwidth(wp)), 1e-4);
    float a = ef2(wp.xz * 0.16 + 5.0), b = ef2(wp.xz * 0.9 + 9.0), c = en2(wp.xz * 7.0);
    float gully = en2(vec2(vEarth.x * 0.55, vEarth.y * 0.05)) * 0.6 + en2(vec2(vEarth.x * 1.7, vEarth.y * 0.10)) * 0.4;
    float worn = smoothstep(0.44, 0.60, 0.55 * a + 0.45 * gully);
    vec3 lime = vec3(0.665, 0.565, 0.425) * (0.82 + 0.30 * b), soil = vec3(0.460, 0.345, 0.225) * (0.78 + 0.40 * b);
    vec3 col = mix(lime, soil, max(worn, vSoil));
    col *= 1.0 - 0.14 * smoothstep(0.55, 0.80, gully);
    float near = 1.0 - smoothstep(0.02, 0.08, fp);
    col *= 0.93 + 0.14 * c * near;
    eBump = 0.05 * b - 0.05 * worn + 0.010 * c * near;
    diffuseColor.rgb = col * vTone;`,
};

export interface EarthOptions { color?: THREE.ColorRepresentation; roughness?: number; bare?: number; name?: string; side?: THREE.Side }
export function earthMaterial(kind: Kind, o: EarthOptions = {}): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ name: o.name ?? `Jericho ${kind}`, color: o.color ?? 0xffffff, roughness: o.roughness ?? 0.95, metalness: 0, side: o.side ?? THREE.FrontSide });
  const bare = (o.bare ?? 0).toFixed(3);
  mat.userData.noWear = true;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec2 vEarth; varying float vTone; varying float vSoil;
        attribute vec2 earth;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vEarth = uv; vTone = 1.0 + earth.x; vSoil = earth.y;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vEarth; varying float vTone; varying float vSoil;
        float eBump = 0.0;`)
      .replace('void main() {', `${GLSL.replaceAll('EARTH_BARE', bare)}\nvoid main() {`)
      .replace('#include <map_fragment>', `{ ${BODY[kind].replaceAll('EARTH_BARE', bare)} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 ex = dFdx(-vViewPosition), ey = dFdy(-vViewPosition);
          vec3 r1 = cross(ey, normal), r2 = cross(normal, ex);
          float det = dot(ex, r1);
          vec3 grad = sign(det) * (dFdx(eBump) * r1 + dFdy(eBump) * r2) / max(abs(det), 1e-8);
          normal = normalize(normal - clamp(grad, -0.9, 0.9) * (1.0 - smoothstep(30.0, 90.0, length(vViewPosition))));
        }`);
  };
  mat.customProgramCacheKey = () => `jericho-${kind}-${bare}`;
  return mat;
}
/** Every mesh drawn with the materials above carries a tone (x) and a soil share (y) per vertex. */
export function earthAttribute(g: THREE.BufferGeometry, tone: (i: number) => number = () => 0, soil: (i: number) => number = () => 0): THREE.BufferGeometry {
  const n = g.attributes.position!.count, a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = tone(i); a[i * 2 + 1] = soil(i); }
  g.setAttribute('earth', new THREE.BufferAttribute(a, 2));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
