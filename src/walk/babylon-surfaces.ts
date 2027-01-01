// Glazed and baked brick, the slabs of the way, white gypsum plaster and slow water for Babylon, made from numbers in the shader; and the bands
// of rosettes, drawn once. No picture is loaded. Walls read the mesh's uv: metres along the wall, metres above the paving.
import * as THREE from 'three';
import { canvasTexture } from './library/materials.ts';

const GLSL = /* glsl */`
  float bh2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float bn2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); return mix(mix(bh2(i), bh2(i+vec2(1,0)), u.x), mix(bh2(i+vec2(0,1)), bh2(i+vec2(1,1)), u.x), u.y); }
  float bf2(vec2 p){ return bn2(p) * 0.55 + bn2(p * 2.13 + 7.7) * 0.29 + bn2(p * 4.6 + 3.1) * 0.16; }`;
type Kind = 'glaze' | 'baked' | 'white' | 'slabs' | 'floor' | 'earth' | 'reed';
const BODY: Record<Kind, string> = {
  // deep blue glaze, no two bricks of one blue; here and there the glaze is gone from an edge
  glaze: /* glsl */`
    vec2 p = vWall; float fp = max(length(fwidth(p)), 1e-4), row = floor(p.y / 0.083), bu = p.x / 0.33 + 0.5 * mod(row, 2.0), id = bh2(vec2(floor(bu), row)), id2 = bh2(vec2(row, floor(bu) + 9.0));
    float jd = min((0.5 - abs(fract(bu) - 0.5)) * 0.33, (0.5 - abs(fract(p.y / 0.083) - 0.5)) * 0.083), near = 1.0 - smoothstep(0.008, 0.028, fp);
    vec3 col = mix(vec3(0.007, 0.038, 0.150), vec3(0.016, 0.098, 0.262), id); col = mix(col, vec3(0.022, 0.165, 0.270), step(0.88, id2) * 0.6); col = mix(col, vec3(0.006, 0.022, 0.088), step(id2, 0.12) * 0.7);
    col = mix(mix(vec3(0.012, 0.070, 0.205), col, 0.45 + 0.55 * near), col, near); col *= 0.80 + 0.42 * bf2(p * vec2(0.35, 0.5) + 3.0);
    float joint = (1.0 - smoothstep(0.0012, 0.0045 + fp * 0.8, jd)) * near; col = mix(col, vec3(0.34, 0.29, 0.22), joint * 0.62);
    float chip = smoothstep(0.70, 0.76, bn2(p * 7.0) * 0.6 + bn2(p * 23.0) * 0.4) * (1.0 - smoothstep(0.0, 0.03, jd)) * near; col = mix(col, vec3(0.45, 0.34, 0.23), chip * 0.8);
    col = mix(col, col * vec3(0.80, 0.76, 0.70) + vec3(0.040, 0.032, 0.022), (1.0 - smoothstep(0.0, 1.3, p.y - 0.4 * bn2(p * 0.8))) * 0.8);
    wBump = (0.0035 * smoothstep(0.0, 0.006, jd) + 0.0022 * id - 0.003 * chip) * near; wRough = 0.20 + 0.22 * bn2(p * 3.0) + 0.5 * max(joint, chip); diffuseColor.rgb = col;`,
  // plain baked brick, buff to tan, with its thin dark joints of bitumen and mud
  baked: /* glsl */`
    vec2 p = vWall; float fp = max(length(fwidth(p)), 1e-4), row = floor(p.y / 0.083), bu = p.x / 0.33 + 0.5 * mod(row, 2.0), id = bh2(vec2(floor(bu), row));
    float jd = min((0.5 - abs(fract(bu) - 0.5)) * 0.33, (0.5 - abs(fract(p.y / 0.083) - 0.5)) * 0.083), near = 1.0 - smoothstep(0.009, 0.032, fp);
    vec3 col = mix(vec3(0.39, 0.275, 0.170), vec3(0.545, 0.415, 0.275), mix(0.5, id, near)); col *= 0.80 + 0.42 * bf2(p * vec2(0.30, 0.42) + 5.0);
    col = mix(col, vec3(0.20, 0.155, 0.110), (1.0 - smoothstep(0.0015, 0.006 + fp, jd)) * near * 0.62);
    col *= 1.0 - 0.20 * smoothstep(0.45, 0.8, bn2(vec2(p.x * 1.9, p.y * 0.14))); col = mix(col, col * vec3(0.76, 0.70, 0.62), (1.0 - smoothstep(0.0, 1.2, p.y - 0.5 * bn2(p * 0.7))) * 0.7);
    wBump = (0.006 * smoothstep(0.0, 0.010, jd) + 0.004 * id + 0.002 * bn2(p * 40.0)) * near; wRough = 0.92; diffuseColor.rgb = col;`,
  // white gypsum plaster, smoothed by hand: faint sweeps and dust at the foot. No cracks: a line on this wall could be taken for writing
  white: /* glsl */`
    vec2 p = vWall; float fp = max(length(fwidth(p)), 1e-4), a = bf2(p * vec2(0.42, 0.6)), b = bf2(p * vec2(2.6, 1.1) + 4.0), near = 1.0 - smoothstep(0.006, 0.030, fp);
    vec3 col = diffuseColor.rgb * (0.86 + 0.20 * a + 0.05 * b);
    col = mix(col, col * vec3(0.80, 0.73, 0.63), (1.0 - smoothstep(0.0, 0.9, p.y - 0.3 * bn2(p * 1.3))) * 0.6); col *= 1.0 - 0.10 * smoothstep(0.5, 0.8, bn2(vec2(p.x * 2.4, p.y * 0.2)));
    wBump = 0.007 * b + 0.0015 * bn2(p * 34.0) * near; wRough = 0.86; diffuseColor.rgb = col;`,
  // the paving of the way: limestone slabs over a metre square down the middle, smaller red and white breccia at the sides
  slabs: /* glsl */`
    vec2 p = vFogWorld.xz; float fp = max(length(fwidth(p)), 1e-4), side = smoothstep(4.95, 5.05, abs(p.x)), s = mix(1.05, 0.66, side); float row = floor(p.y / s); vec2 q = vec2(p.x / s + 0.5 * mod(row, 2.0), p.y / s); vec2 c = floor(q), f = 0.5 - abs(fract(q) - 0.5); float id = bh2(c + 3.0 * side);
    float jd = min(f.x, f.y) * s, near = 1.0 - smoothstep(0.02, 0.09, fp); vec3 lime = vec3(0.60, 0.535, 0.43) * (0.78 + 0.34 * id), brec = mix(vec3(0.375, 0.215, 0.165), vec3(0.56, 0.44, 0.36), smoothstep(0.45, 0.62, bn2(p * 9.0) * 0.6 + 0.4 * bn2(p * 23.0))) * (0.80 + 0.35 * id);
    vec3 col = mix(lime, brec, side); col *= 0.80 + 0.34 * bf2(p * 0.7); col = mix(col, vec3(0.47, 0.38, 0.27), 0.42 * smoothstep(0.42, 0.75, bf2(p * vec2(0.45, 0.12) + 2.0)));
    float joint = 1.0 - smoothstep(0.004, 0.016 + fp, jd); col = mix(col, vec3(0.20, 0.155, 0.11), joint * near * 0.75);
    wBump = 0.012 * smoothstep(0.0, 0.03, jd) * near + 0.010 * (id - 0.5) + 0.004 * bn2(p * 14.0); wRough = 0.74 + 0.18 * bn2(p * 2.0); diffuseColor.rgb = col;`,
  // an upper room: earth trodden hard and smeared with mud and chaff, lighter where feet pass
  earth: /* glsl */`
    vec2 p = vFogWorld.xz; float fp = max(length(fwidth(p)), 1e-4), near = 1.0 - smoothstep(0.003, 0.014, fp), a = bf2(p * 0.9 + 2.0), b = bf2(p * 5.5);
    vec3 col = vec3(0.46, 0.325, 0.185) * (0.72 + 0.34 * a + 0.20 * b); col = mix(col, vec3(0.55, 0.445, 0.32), 0.45 * smoothstep(0.42, 0.70, bf2(p * vec2(0.5, 1.3) + 9.0)));
    vec2 q = p * vec2(26.0, 9.0) + 3.0 * vec2(bn2(p * 3.0), bn2(p * 3.0 + 5.0)), r = p.yx * vec2(24.0, 8.0) + 3.0 * vec2(bn2(p * 2.6 + 8.0), bn2(p * 2.6)); float chaff = max(step(0.90, bh2(floor(q))) * (1.0 - smoothstep(0.10, 0.20, abs(fract(q.x) - 0.5))), step(0.92, bh2(floor(r) + 40.0)) * (1.0 - smoothstep(0.10, 0.20, abs(fract(r.x) - 0.5)))); col = mix(col, vec3(0.66, 0.54, 0.34), chaff * near * 0.7);
    float split = (1.0 - smoothstep(0.0, 0.012 + fp, abs(bn2(p * 2.3 + 0.35 * b) - 0.5))) * smoothstep(0.50, 0.70, bn2(p * 0.8 + 4.0)); col *= 1.0 - 0.38 * split * near;
    wBump = 0.012 * a + 0.006 * b - 0.004 * split * near + 0.0012 * bn2(p * 60.0) * near; wRough = 0.95; diffuseColor.rgb = col;`,
  // a mat plaited of reed: bands of over and under, two hands wide
  reed: /* glsl */`
    vec2 p = vWall, g = p / 0.032; float fp = max(length(fwidth(p)), 1e-4), near = 1.0 - smoothstep(0.006, 0.022, fp), up = mod(floor(g.x) + floor(g.y * 0.5) * 2.0, 4.0) < 2.0 ? 1.0 : 0.0; float id = bh2(up > 0.5 ? vec2(floor(g.y), floor(g.x * 0.5)) : vec2(floor(g.x) + 70.0, floor(g.y * 0.5)));
    float w = up > 0.5 ? abs(fract(g.y) - 0.5) : abs(fract(g.x) - 0.5); vec3 col = mix(vec3(0.44, 0.335, 0.165), vec3(0.62, 0.50, 0.28), mix(0.5, id, near)) * mix(0.86, mix(0.80, 1.04, up), near) * (0.84 + 0.3 * bf2(p * 2.0)); col *= 1.0 - 0.45 * smoothstep(0.36, 0.5, w) * near;
    col = mix(col, vec3(0.20, 0.115, 0.070), 0.72 * step(0.5, mod(floor(p.y / 0.19 + 0.5), 4.0) == 1.0 ? 1.0 : 0.0));
    wBump = 0.0035 * (1.0 - w * 2.0) * near; wRough = 0.82; diffuseColor.rgb = col;`,
  // courts and rooms: square baked tiles, half a metre
  floor: /* glsl */`
    vec2 p = vFogWorld.xz; float fp = max(length(fwidth(p)), 1e-4); vec2 q = p / 0.5, c = floor(q), f = 0.5 - abs(fract(q) - 0.5); float id = bh2(c), jd = min(f.x, f.y) * 0.5, near = 1.0 - smoothstep(0.015, 0.06, fp);
    vec3 col = vec3(0.50, 0.385, 0.265) * (0.74 + 0.40 * mix(0.5, id, near)) * (0.82 + 0.34 * bf2(p * 0.5)); col = mix(col, vec3(0.22, 0.165, 0.115), (1.0 - smoothstep(0.003, 0.012 + fp, jd)) * near * 0.6);
    wBump = 0.006 * smoothstep(0.0, 0.02, jd) * near + 0.004 * id; wRough = 0.78 + 0.16 * bn2(p * 1.7); diffuseColor.rgb = col;`,
};
export function brick(kind: Kind, o: { name: string; color?: THREE.ColorRepresentation; side?: THREE.Side }): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ name: o.name, color: o.color ?? '#ffffff', roughness: 0.9, metalness: 0, side: o.side ?? THREE.FrontSide }); mat.userData.noWear = true;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWall; float wBump = 0.0, wRough = 0.9;').replace('void main() {', `${GLSL}\nvoid main() {`)
      .replace('#include <map_fragment>', `{ ${BODY[kind]} }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = wRough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 ex = dFdx(-vViewPosition), ey = dFdy(-vViewPosition), r1 = cross(ey, normal), r2 = cross(normal, ex); float det = dot(ex, r1);
          vec3 grad = sign(det) * (dFdx(wBump) * r1 + dFdy(wBump) * r2) / max(abs(det), 1e-8); normal = normalize(normal - clamp(grad, -0.8, 0.8) * (1.0 - smoothstep(25.0, 80.0, length(vViewPosition)))); }`);
  };
  mat.customProgramCacheKey = () => `babylon-${kind}`;
  return mat;
}

/** Slow brown-green water. uv: metres along, −1 to 1 across. */
export function water(): { material: THREE.MeshStandardMaterial; time: { value: number } } {
  const time = { value: 0 }, m = new THREE.MeshStandardMaterial({ name: 'Water of the canal', color: '#ffffff', roughness: 0.08, metalness: 0 }); m.userData.noWear = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uFlow = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRun = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vRun; uniform float uFlow;\n${GLSL}
      float wv(vec2 p){ return bn2(vec2(p.x * 0.50 - uFlow * 0.24, p.y * 0.95)) * 0.5 + bn2(vec2(p.x * 1.4 - uFlow * 0.4, p.y * 2.3 + uFlow * 0.1) + 7.0) * 0.32 + bn2(vec2(p.x * 3.9 - uFlow * 0.7, p.y * 5.6) + 3.0) * 0.18; }`)
      .replace('#include <map_fragment>', `{ float edge = smoothstep(0.70, 1.0, abs(vRun.y)); vec3 deep = vec3(0.040, 0.072, 0.058), mud = vec3(0.150, 0.125, 0.078); diffuseColor.rgb = mix(deep, mud, 0.25 + 0.6 * edge) * (0.85 + 0.3 * bn2(vFogWorld.xz * 0.08)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float away = length(vViewPosition), e = 0.05 + away * 0.0016; vec2 p = vFogWorld.xz; float a = wv(p), b = wv(p + vec2(e, 0.0)), c = wv(p + vec2(0.0, e));
          normal = normalize(normal + (viewMatrix * vec4(vec3(-(b - a), 0.0, -(c - a)) / e * 0.055 / (1.0 + away * 0.010), 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => 'babylon-water'; return { material: m, time };
}

/** A run of ornament: white and yellow rosettes on blue between two lines of black and white. One period is as long as it is high. */
export function rosettes(phone: boolean): THREE.MeshStandardMaterial {
  const map = canvasTexture(phone ? 128 : 256, (c, s) => {
    c.fillStyle = '#1b4470'; c.fillRect(0, 0, s, s); const bar = (y: number, h: number, ink: string) => { c.fillStyle = ink; c.fillRect(0, y * s, s, h * s); };
    for (const [y, dir] of [[0, 1], [1, -1]] as const) { const at = (v: number, h: number) => (dir > 0 ? y + v : y - v - h); bar(at(0, 0.035), 0.035, '#15202c'); bar(at(0.035, 0.05), 0.05, '#e6d9b8'); bar(at(0.085, 0.03), 0.03, '#15202c'); bar(at(0.115, 0.05), 0.05, '#c58f33'); bar(at(0.165, 0.02), 0.02, '#15202c'); }
    c.translate(s / 2, s / 2); for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * Math.PI * 2); c.fillStyle = '#efe8d2'; c.beginPath(); c.ellipse(0, -s * 0.178, s * 0.026, s * 0.098, 0, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#c58f33'; c.beginPath(); c.arc(0, 0, s * 0.075, 0, 7); c.fill(); c.strokeStyle = '#15202c'; c.lineWidth = s * 0.012; c.stroke();
  });
  const m = new THREE.MeshStandardMaterial({ name: 'Glazed rosettes', map, roughness: 0.34 }); m.userData.noWear = true; return m;
}

/** The front of the throne room: yellow stems with double scrolls on dark blue, joined by buds, over a frieze; one panel is one stem wide (Koldewey's finds, redrawn). */
export function stems(phone: boolean): THREE.MeshStandardMaterial {
  const map = canvasTexture(phone ? 512 : 1024, (c, s) => {
    const u = s / 100; c.fillStyle = '#183a66'; c.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${10 + 30 * ((i * 7) % 5)},${50 + 14 * ((i * 11) % 6)},${110 + 12 * ((i * 13) % 6)},0.22)`; c.fillRect(((i * 37) % 101) * u, ((i * 53) % 103) * u, 3.4 * u, 1.2 * u); }
    const X = 50, disc = (x: number, y: number, r: number, ink: string) => { c.fillStyle = ink; c.beginPath(); c.arc(x * u, y * u, r * u, 0, 7); c.fill(); };
    // the stem, stepped in light and dark
    for (const [w, ink] of [[13, '#15202c'], [11.6, '#c58f33'], [6.4, '#e6d9b8'], [4.6, '#c58f33']] as const) { c.fillStyle = ink; c.fillRect((X - w / 2) * u, 16 * u, w * u, 84 * u); }
    for (let y = 20; y < 100; y += 5) { c.strokeStyle = 'rgba(70,40,10,0.35)'; c.lineWidth = 0.35 * u; c.beginPath(); c.moveTo((X - 5.6) * u, y * u); c.lineTo((X + 5.6) * u, y * u); c.stroke(); }
    // three pairs of scrolls
    for (const y of [16, 25.5, 35]) for (const d of [-1, 1]) {
      for (const [r, ink] of [[7.6, '#15202c'], [6.8, '#e6d9b8'], [5.2, '#2f7f95'], [3.6, '#e6d9b8'], [2.2, '#c58f33']] as const) disc(X + d * 9.6, y, r, ink);
      c.strokeStyle = '#e6d9b8'; c.lineWidth = 1.8 * u; c.beginPath(); c.moveTo((X + d * 5) * u, (y + 9) * u); c.quadraticCurveTo((X + d * 16) * u, (y + 9) * u, (X + d * 16.6) * u, y * u); c.stroke();
    }
    // buds hung on a line from stem to stem
    c.strokeStyle = '#e6d9b8'; c.lineWidth = 1.1 * u; for (const y of [9]) { c.beginPath(); c.moveTo(0, y * u); c.lineTo(s, y * u); c.stroke(); }
    for (const x of [6, 18, 30, 50, 70, 82, 94]) { c.fillStyle = '#efe8d2'; c.beginPath(); c.moveTo(x * u, 1.6 * u); c.quadraticCurveTo((x + 3.6) * u, 6 * u, x * u, 9.4 * u); c.quadraticCurveTo((x - 3.6) * u, 6 * u, x * u, 1.6 * u); c.fill(); c.fillStyle = '#c58f33'; c.beginPath(); c.ellipse(x * u, 7 * u, 1.1 * u, 2.2 * u, 0, 0, 7); c.fill(); }
  });
  const m = new THREE.MeshStandardMaterial({ name: 'Glazed stems', map, roughness: 0.36 }); m.userData.noWear = true; return m;
}
