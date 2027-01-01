// The light and the stuff of the New Jerusalem walk, all in code. The light: 21:23 and 22:5 give the city no sun and no lamp, so there is none, no shadow points
// to one, and the sky is the same even brightness on every side; what is far or high passes into that same air. The stuff: jasper "clear as crystal", twelve
// stones, pearl, and gold "clear as glass". What each stone was is not certain; these are quiet, natural colours of the stones the names are usually given to.
import * as THREE from 'three';
import { CUBIT as C, SIDE } from './new-jerusalem-plan.ts';
import type { Stage } from './render/stage.ts';

export const AIR = { low: { value: new THREE.Color(1, 1, 1) }, high: { value: new THREE.Color(1, 1, 1) } };
/** 1 for one who stands in or before the city: what lies far up the street is lost in the air. 0 from the mountain, where the whole square is seen. */
export const UP_STREET = { value: 0 };
/** How high the city stands at each place (new-jerusalem-houses.ts draws it): where the picture lies, its size, and the height that is white. */
export const MAPPED = { x: -SIDE - 40, z: -SIDE / 2 - 40, span: SIDE + 80, size: 512, high: 420 };
export const heights: { value: THREE.Texture | null } = { value: null };
/** The share of the sky a place sees between the houses: the only shade there is where light comes from every side. */
const SHADE_GLSL = /* glsl */`
uniform sampler2D uHeights;
float skyAt(vec3 w, vec3 n){ vec3 q = w * ${(1 / C).toFixed(4)}; if (q.y < -0.6) q.y = -q.y; vec2 o = vec2(${(-SIDE - 40).toFixed(1)}, ${(-SIDE / 2 - 40).toFixed(1)}), f = n.xz; float S = ${(SIDE + 80).toFixed(1)}, H = 420.0;
  float a = textureLod(uHeights, (q.xz + f * 7.0 - o) / S, 1.6).r * H - q.y, b = textureLod(uHeights, (q.xz + f * 18.0 - o) / S, 3.0).r * H - q.y, c = textureLod(uHeights, (q.xz + f * 42.0 - o) / S, 4.4).r * H - q.y;
  a = max(a, 0.0); b = max(b, 0.0); c = max(c, 0.0); return 1.0 - 0.40 * a / (a + 9.0) - 0.30 * b / (b + 24.0) - 0.22 * c / (c + 60.0); }`;
const NOISE = /* glsl */`
float njh(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float njn(vec3 p){ vec3 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f);
  return mix(mix(mix(njh(i), njh(i+vec3(1,0,0)), u.x), mix(njh(i+vec3(0,1,0)), njh(i+vec3(1,1,0)), u.x), u.y),
    mix(mix(njh(i+vec3(0,0,1)), njh(i+vec3(1,0,1)), u.x), mix(njh(i+vec3(0,1,1)), njh(i+vec3(1,1,1)), u.x), u.y), u.z); }
float njf(vec3 p){ return njn(p) * 0.55 + njn(p * 2.13 + 5.1) * 0.29 + njn(p * 4.41 + 9.7) * 0.16; }`;
const AIR_GLSL = /* glsl */`
uniform vec3 uAirLow, uAirHigh;
vec3 airAt(vec3 d){ float h = clamp(d.y, 0.0, 1.0); return mix(uAirLow, uAirHigh, pow(h, 0.62)); }`;
/** how much of a thing the air has taken, with distance up the street */
const VEIL_GLSL = /* glsl */`
uniform float uVeil;
float veilAt(vec3 w){ return uVeil * smoothstep(${(300 * C).toFixed(1)}, ${(780 * C).toFixed(1)}, -w.x); }`;

/** What one looks into (street, water) closes with distance, before the things drawn under it come to an end. */
export const CLOSING = 'gl_FragColor.a = max(gl_FragColor.a, smoothstep(0.0, 0.4, veilAt(vNj)));';

/** Earth and rough stone have no polish: without this the bright sky lay on them as a milk-white film. */
export const MATT = '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.18; material.specularColorBlended *= 0.18; material.specularF90 = 0.10;';

/** The same material, passing into the air with distance and height. `inside`: GLSL that may change diffuseColor, given nW (world normal), vNj (world metres) and eyeW. */
export function inAir<T extends THREE.MeshStandardMaterial>(m: T, key: string, o: { colour?: string; shade?: number; vary?: string; vertex?: string; head?: string; normal?: string; end?: string; veil?: boolean; matt?: boolean } = {}): T {
  const before = m.onBeforeCompile.bind(m), had = m.customProgramCacheKey.bind(m)();
  m.onBeforeCompile = (s, r) => {
    before(s, r);
    s.uniforms.uAirLow = AIR.low; s.uniforms.uAirHigh = AIR.high; s.uniforms.uVeil = UP_STREET; s.uniforms.uHeights = heights;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vNj; varying vec3 vNjN;\n${o.vary ?? ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 w = vec4(transformed, 1.0); vec3 nn = objectNormal;
#ifdef USE_INSTANCING
  w = instanceMatrix * w; { mat3 im = mat3(instanceMatrix); nn = im * (nn / max(vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])), vec3(1e-6))); }
#endif
  vNj = (modelMatrix * w).xyz; vNjN = mat3(modelMatrix) * nn; ${o.vertex ?? ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vNj; varying vec3 vNjN;\n${o.vary?.replace(/attribute[^;]*;/g, '') ?? ''}\n${NOISE}\n${AIR_GLSL}\n${VEIL_GLSL}\n${SHADE_GLSL}\n${o.head ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 nW = normalize(vNjN), eyeW = normalize(vNj - cameraPosition); ${o.colour ?? ''} ${o.shade ? `diffuseColor.rgb *= mix(1.0, skyAt(vNj, nW), ${o.shade.toFixed(2)});` : ''} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal ?? ''}`)
      .replace('#include <lights_physical_fragment>', o.matt ? MATT : '#include <lights_physical_fragment>')
      .replace('#include <fog_fragment>', `#include <fog_fragment>\n${o.end ?? ''}\n${o.veil === false ? '' : 'gl_FragColor.rgb = mix(gl_FragColor.rgb, airAt(normalize(vNj - cameraPosition)), veilAt(vNj));'}`);
  };
  m.customProgramCacheKey = () => `${had}|nj-${key}`;
  return m;
}

/** The sky of the walk and the light it gives: one even brightness, a little warmer low down and a little cooler overhead. No disc, no bright place. */
export function evenLight(stage: Stage): THREE.Mesh {
  // the sky seen is as bright low down as overhead: brighter air low down made a glow at the end of the river between the dark trees, and nothing may shine there (22:1)
  AIR.low.value.setRGB(0.51, 0.62, 0.74); AIR.high.value.setRGB(0.36, 0.61, 0.95);
  const low = new THREE.Color(1.06, 1.03, 0.96), high = new THREE.Color(0.54, 0.76, 1.06);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    uniforms: { uAirLow: AIR.low, uAirHigh: AIR.high }, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vDir; ${AIR_GLSL} void main(){ gl_FragColor = vec4(airAt(normalize(vDir)), 1.0); }`,
  }));
  dome.name = 'Even light'; dome.onBeforeRender = (_r, _s, cam) => { UP_STREET.value = cam.matrixWorld.elements[13]! > 90 * C ? 0 : 1; };   // drawn first, with whatever camera looks (the first screen has its own)
  dome.frustumCulled = false; dome.renderOrder = -990; dome.userData.dynamic = dome.userData.bakeIgnore = true;
  // what the stones reflect: the same air above, pale ground below. A very slight fall from one side to the other lets a corner be read as a corner.
  const env = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide,
    uniforms: { uLow: { value: low.clone() }, uHigh: { value: high.clone() } }, vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`varying vec3 vDir; uniform vec3 uLow, uHigh; ${NOISE} void main(){ vec3 d = normalize(vDir); float h = d.y;
      vec3 up = mix(uLow, uHigh, 0.75 * pow(max(h, 0.0), 0.62)) * mix(0.50, 1.62, smoothstep(0.02, 0.62, h)); up *= 0.86 + 0.34 * smoothstep(0.36, 0.64, njf(d * vec3(2.2, 5.0, 2.2) + 3.0));   // thin cloud on every side, no one bright place
      vec3 down = mix(vec3(0.30, 0.275, 0.22), vec3(0.11, 0.10, 0.08), smoothstep(0.0, 0.7, -h)); float hill = 0.05 + 0.07 * njf(vec3(d.xz * 2.4, 1.0));
      gl_FragColor = vec4(mix(down, up, smoothstep(hill - 0.02, hill + 0.02, h)) * (1.0 + 0.30 * dot(d, normalize(vec3(0.62, 0.0, 0.52)))), 1.0); }` }));
  env.add(ball);
  const pm = new THREE.PMREMGenerator(stage.renderer), tex = pm.fromScene(env, 0.02).texture; pm.dispose(); ball.geometry.dispose(); ball.material.dispose();
  (stage.sky as { env: THREE.Texture }).env = tex; stage.scene.environment = tex;
  for (const c of [stage.fog.color, stage.sky.horizonCool, stage.sky.horizonWarm]) c.copy(AIR.low.value); stage.sky.dome.visible = false;
  return dome;
}

const K = (1 / C).toFixed(4);
/** Jasper, "clear as crystal" (21:11, 18): pale green stone the light goes into. The clouds in it lie at two depths, so they shift against each other as one walks. */
export function jasper(name: string, o: { block?: [number, number]; pale?: number } = {}): THREE.MeshStandardMaterial {
  const [w, h] = o.block ?? [30, 9];
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.07, metalness: 0, name }), `jasper-${w}-${h}-${o.pale ?? 0}`, {
    colour: /* glsl */`
vec3 q = vNj * ${K}, r = refract(eyeW, nW, 0.62);
float near = length(vNj - cameraPosition), fine = 1.0 - smoothstep(30.0, 220.0, near);
float a = njf(q * vec3(0.045, 0.075, 0.045)), b = njf((q + r * 5.0) * 0.085 + 7.0), c = njn((q + r * 11.0) * 0.05 + 3.0);
vec3 deep = vec3(0.005, 0.052, 0.028), mid = vec3(0.022, 0.150, 0.080), milk = vec3(0.125, 0.330, 0.190);
float warp = njf(q * vec3(0.018, 0.03, 0.018) + 11.0), layer = njn(vec3(q.x * 0.03, q.y * 0.34 + warp * 5.0, q.z * 0.03));
vec3 col = mix(mid, milk, smoothstep(0.34, 0.80, a * 0.36 + b * 0.44 + layer * 0.20)); col = mix(col, deep, 0.85 * smoothstep(0.40, 0.72, c));
// clear places, where one looks far into it, and light that has gone in comes back out
float clear = smoothstep(0.50, 0.74, njf((q + r * 16.0) * 0.06 + 21.0)); col = mix(col, vec3(0.050, 0.300, 0.165), 0.6 * clear); col += vec3(0.05, 0.13, 0.075) * clear * pow(njn((q + r * 7.0) * 0.4), 2.0) * fine;
col += 0.07 * fine * (njf(q * 1.3) - 0.5); { float vein = abs(njf(q * vec3(0.11, 0.07, 0.11) + warp * 1.4) - 0.5); col = mix(col, vec3(0.62, 0.76, 0.60), (1.0 - smoothstep(0.0, 0.007, vein)) * 0.16 * fine * smoothstep(0.45, 0.65, a)); }
col = mix(col, vec3(0.36, 0.55, 0.39), ${(o.pale ?? 0).toFixed(2)});
// great blocks, close joints
float along = abs(nW.x) > abs(nW.z) ? q.z : q.x, row = floor(q.y / ${h.toFixed(1)}), u = along / ${w.toFixed(1)} + njh(vec3(row, 3.0, 1.0)), lw = fwidth(along), lh = fwidth(q.y);
vec2 e = abs(fract(vec2(u, q.y / ${h.toFixed(1)}) + 0.5) - 0.5) * vec2(${w.toFixed(1)}, ${h.toFixed(1)});
float joint = max(1.0 - smoothstep(0.03, 0.09 + lw, e.x), 1.0 - smoothstep(0.03, 0.09 + lh, e.y)) * (1.0 - smoothstep(0.12, 0.5, max(lw, lh)));
col *= 0.95 + 0.09 * njh(vec3(floor(u + 0.5), row, 7.0)); col *= 1.0 - 0.26 * joint * step(abs(nW.y), 0.5);
// light comes back up from below less than down from above
col *= 0.72 + 0.28 * smoothstep(28.0, 120.0, q.y);
diffuseColor.rgb *= col;`,
  });
}

/** Twelve courses, each its own stone, told apart by their height. */
export function stones(): THREE.MeshStandardMaterial {
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.13, metalness: 0, name: 'Twelve stones' }), 'stones-2', {
    head: /* glsl */`
vec3 stoneAt(int i, vec3 q, vec3 r, float fine){
  float a = njf(q * 0.42), b = njf((q + r * 1.6) * 0.62 + 4.0), g = njn(q * 3.1), v = 1.0 - smoothstep(0.0, 0.03, abs(njf(q * 0.33 + b * 0.8) - 0.5));
  float w = q.y * 2.6 + (njf(vec3(q.x, q.y * 0.4, q.z) * 0.10) - 0.5) * 3.4, band = njn(vec3(w * 1.7, 0.5, 0.5)) * 0.6 + njn(vec3(w * 5.3, 0.5, 0.5)) * 0.4;
  float fleck = smoothstep(0.80, 0.90, g) * fine, deepIn = njf((q + r * 3.0) * 0.5 + 9.0);
  if (i == 0) return mix(mix(vec3(0.030,0.125,0.070), vec3(0.17,0.36,0.22), a), vec3(0.55,0.70,0.52), v * 0.55);                                            // jasper
  if (i == 1) return mix(mix(vec3(0.010,0.026,0.150), vec3(0.035,0.085,0.36), a), vec3(0.80,0.60,0.22), fleck * 0.75) + vec3(0.26,0.28,0.34) * v * 0.22;     // sapphire: the ancients' name was for lapis lazuli, blue with specks of gold
  if (i == 2) return mix(vec3(0.33,0.42,0.52), vec3(0.72,0.78,0.83), smoothstep(0.30,0.72,band * 0.6 + b * 0.4));                                            // chalcedony, milky blue
  if (i == 3) return mix(vec3(0.004,0.085,0.036), vec3(0.030,0.34,0.150), smoothstep(0.25,0.75,b * 0.5 + deepIn * 0.5)) + vec3(0.06,0.18,0.10) * v * 0.3;     // emerald
  if (i == 4) return mix(mix(vec3(0.17,0.030,0.012), vec3(0.42,0.115,0.040), a), vec3(0.80,0.70,0.58), 0.92 * smoothstep(0.50,0.60,band));                    // sardonyx, banded red and white
  if (i == 5) return mix(vec3(0.23,0.012,0.006), vec3(0.62,0.085,0.022), smoothstep(0.2,0.8,b * 0.5 + deepIn * 0.5));                                        // carnelian
  if (i == 6) return mix(vec3(0.37,0.34,0.030), vec3(0.76,0.69,0.17), smoothstep(0.2,0.8,b * 0.6 + deepIn * 0.4));                                           // chrysolite, yellow going to green
  if (i == 7) return mix(vec3(0.10,0.34,0.36), vec3(0.42,0.68,0.66), smoothstep(0.2,0.8,a * 0.5 + deepIn * 0.5)) + v * 0.10;                                // beryl, sea green
  if (i == 8) return mix(vec3(0.46,0.200,0.018), vec3(0.88,0.53,0.125), smoothstep(0.2,0.8,b * 0.5 + deepIn * 0.5));                                         // topaz
  if (i == 9) return mix(vec3(0.115,0.33,0.060), vec3(0.40,0.62,0.20), a) + v * 0.07;                                                                        // chrysoprase, apple green
  if (i == 10) return mix(vec3(0.30,0.055,0.010), vec3(0.70,0.225,0.050), smoothstep(0.2,0.8,a * 0.5 + deepIn * 0.5));                                       // jacinth, orange
  return mix(vec3(0.070,0.018,0.165), mix(vec3(0.27,0.115,0.43), vec3(0.62,0.52,0.74), smoothstep(0.60,0.85,band)), smoothstep(0.2,0.8,b * 0.6 + deepIn * 0.4));   // amethyst
}`,
    colour: /* glsl */`
vec3 q = vNj * ${K}, r = refract(eyeW, nW, 0.62); float near = length(vNj - cameraPosition), fine = 1.0 - smoothstep(20.0, 90.0, near); float vStone = clamp(floor((q.y - 0.2) / 2.6), 0.0, 11.0); int i = int(vStone + 0.5);
vec3 col = stoneAt(i, q, r, fine); { float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l) * vec3(1.03, 1.0, 0.95), col, 0.68) * 0.56; }
float along = abs(nW.x) > abs(nW.z) ? q.z : q.x, u = along / 14.0 + fract(vStone * 0.37), lw = fwidth(u) * 14.0; if (abs(nW.y) > 0.6) { u = 0.0; lw = 9.0; }
float joint = (1.0 - smoothstep(0.02, 0.06 + lw, abs(fract(u + 0.5) - 0.5) * 14.0)) * (1.0 - smoothstep(0.2, 1.2, lw));
col *= 0.88 + 0.2 * njh(vec3(floor(u + 0.5), vStone, 2.0)); col *= 1.0 - 0.45 * joint;
// the shade each course lies in under the one above: none here, for each stands out further than the next; only the inner edge of the ledge is darker
float ledge = fract(q.y / 2.6); if (abs(nW.y) < 0.5) col *= 0.80 + 0.20 * smoothstep(0.0, 0.28, ledge);
diffuseColor.rgb *= col;`,
  });
}

/** One pearl: nearly white, a breath of rose and green that turns with the eye, the faintest growth lines. */
export function pearl(name = 'Pearl'): THREE.MeshStandardMaterial {
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.26, metalness: 0.12, vertexColors: true, side: THREE.DoubleSide, name }), 'pearl-3', {
    colour: /* glsl */`
vec3 q = vNj * ${K}, n1 = gl_FrontFacing ? nW : -nW; float f = clamp(1.0 + dot(eyeW, n1), 0.0, 1.0), t = njf(q * 0.05) * 0.9 + f * 1.25 + n1.y * 0.35, up = reflect(eyeW, n1).y;
vec3 col = mix(vec3(0.80, 0.715, 0.62), vec3(0.95, 0.905, 0.835), smoothstep(-0.5, 0.6, up));
col += (0.05 + 0.10 * f) * vec3(sin(t * 6.3), 0.8 * sin(t * 6.3 + 2.4), sin(t * 6.3 + 4.2));
col *= 0.955 + 0.045 * njn(vec3(q.x * 0.05, q.y * 1.1 + njn(q * 0.12) * 4.0, q.z * 0.05));
// the lustre: light turned back from many thin layers under the face, broad and soft, wherever it leans to the open sky
col *= 0.84 + 0.22 * smoothstep(-0.6, 0.7, up) + 0.06 * f; diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.25, 1.35, 1.5)) * col;
diffuseColor.rgb *= 0.66 + 0.34 * smoothstep(0.0, 9.0, q.y);`,
  });
}

/** Gold "like pure glass" (21:18): polished, a depth of paler and darker gold under the face. */
const GOLD = /* glsl */`
vec3 goldAt(vec3 q, vec3 r, float f, float pale){ float b = njf((q + r * 6.0) * vec3(0.05, 0.03, 0.05)), a = njf(q * vec3(0.10, 0.045, 0.10) + 3.0), c = njn(q * vec3(0.9, 1.6, 0.9));
  vec3 g = mix(vec3(0.70, 0.385, 0.075), vec3(1.0, 0.76, 0.30), smoothstep(0.30, 0.70, a * 0.4 + b * 0.6)); g = mix(g, vec3(1.0, 0.90, 0.62), pale + 0.45 * f * f); return g * (0.93 + 0.12 * c); }`;
export function goldGlass(name: string, o: { rough?: number; pale?: number } = {}): THREE.MeshStandardMaterial {
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: o.rough ?? 0.14, metalness: 0.94, name }), `gold-p-${o.pale ?? 0}`, { shade: 0.7, head: GOLD,
    colour: /* glsl */`
vec3 q = vNj * ${K}, r = refract(eyeW, nW, 0.66); float f = clamp(1.0 + dot(eyeW, nW), 0.0, 1.0), fine = 1.0 - smoothstep(20.0, 80.0, length(vNj - cameraPosition));
vec3 col = goldAt(q, r, f, ${(o.pale ?? 0.04).toFixed(2)});
// laid in long courses, each a little different in the fire
{ float along = abs(nW.x) > abs(nW.z) ? q.z : q.x, row = floor(q.y / 2.4), u = along / 6.4 + njh(vec3(row, 2.0, 5.0)); float side = step(abs(nW.y), 0.5), w = fwidth(q.y) + 0.02;
  col *= mix(1.0, 0.95 + 0.10 * njh(vec3(floor(u), row, 1.0)), side * fine); float e = min(abs(fract(q.y / 2.4 + 0.5) - 0.5) * 2.4, abs(fract(u + 0.5) - 0.5) * 6.4); col *= 1.0 - 0.13 * side * fine * (1.0 - smoothstep(0.015, 0.05 + w, e)); }
diffuseColor.rgb *= col;`,
  });
}

/** The houses: every wall, terrace and roof from one material. The openings are drawn on the walls, storey by storey, each house in its own measure. */
export function houseGold(): THREE.MeshStandardMaterial {
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.34, metalness: 0.72, name: 'Gold houses above' }), 'houses-1', { shade: 1, head: GOLD,
    vary: 'attribute vec3 aHouse; varying vec3 vLoc, vDim, vHouse, vFace;',
    vertex: 'vDim = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vLoc = position * vDim; vHouse = aHouse; vFace = normal;',
    colour: /* glsl */`
vec3 q = vNj * ${K}, r = refract(eyeW, nW, 0.66), an = abs(vFace); float f = clamp(1.0 + dot(eyeW, nW), 0.0, 1.0), tone = vHouse.x, kind = vHouse.y;
vec3 col = goldAt(q, r, f, 0.10); col = mix(col, tone < 0.33 ? vec3(1.0, 0.86, 0.50) : tone < 0.66 ? vec3(0.96, 0.68, 0.20) : vec3(0.86, 0.54, 0.13), 0.5);
if (kind > 2.5) { col = mix(col, vec3(0.86, 0.68, 0.38), 0.5) * 0.9; }                                                                        // the streets within
else if (kind > 0.5) {                                                                                                                        // a roof: ribs down the slope
  float along = an.x > an.z ? vLoc.z : vLoc.x, w = fwidth(along) + 0.02, rib = 0.5 + 0.5 * cos(along * 4.2); col = mix(col, vec3(0.74, 0.36, 0.06), 0.72) * mix(0.92, 0.78 + 0.28 * rib, 1.0 - smoothstep(0.25, 0.9, w));
  col *= 0.86 + 0.20 * smoothstep(-0.5 * vDim.y, 0.5 * vDim.y, vLoc.y); }
else if (an.y > 0.5) {                                                                                                                        // a terrace behind its parapet
  float e = min(0.5 * vDim.x - abs(vLoc.x), 0.5 * vDim.z - abs(vLoc.z)), w = fwidth(e) + 0.05, rim = 1.0 - smoothstep(1.3 - w, 1.3 + w, e); col = mix(mix(col, vec3(0.80, 0.62, 0.36), 0.5) * (0.66 + 0.22 * smoothstep(1.3, 7.0, e)), col * 1.12, rim);
  float bed = step(0.52, fract(vHouse.z * 7.31)) * (1.0 - rim) * smoothstep(0.50, 0.56, njn(vec3(q.x * 0.16, vHouse.z * 9.0, q.z * 0.16))); col = mix(col, vec3(0.13, 0.20, 0.06) * (0.7 + 0.6 * njn(q * 1.7)), bed * step(3.0, e)); }
else {
  float wide = an.x > 0.5 ? vDim.z : vDim.x, across = (an.x > 0.5 ? vLoc.z : vLoc.x) + wide * 0.5, up = vLoc.y + vDim.y * 0.5, h = fract(vHouse.z * 3.7);
  float n = max(1.0, floor(vDim.y / (11.0 + 4.0 * h) + 0.5)), sh = vDim.y / n, m = max(1.0, floor(wide / (6.6 + 2.6 * h) + 0.5)), bw = wide / m, st = floor(up / sh); vec2 p = vec2((fract(across / bw) - 0.5) * bw, up - st * sh);
  float last = step(n - 1.5, st), hw = bw * mix(0.20, 0.34, last), spring = sh * 0.50, arch = p.y < spring ? abs(p.x) - hw : length(vec2(p.x, p.y - spring)) - hw, w = fwidth(across) + fwidth(up) + 0.04, lod = 1.0 - smoothstep(1.6, 5.0, w);
  float open = (1.0 - smoothstep(-w * 0.6, w * 0.6, arch)) * smoothstep(sh * mix(0.16, 0.05, last) - w, sh * mix(0.16, 0.05, last) + w, p.y), rim = (1.0 - smoothstep(0.0, 0.5 + w, abs(arch - 0.45))) * (1.0 - open);
  col *= mix(1.0 - 0.18 * mix(0.45, 0.6, last), 1.0, lod); col *= 1.0 - lod * open * (0.74 - 0.22 * p.y / sh); col *= 1.0 + 0.16 * rim * lod;
  float cornice = 1.0 - smoothstep(0.5, 0.9 + w, sh - p.y), under = (1.0 - smoothstep(0.0, 1.7 + w, abs(sh - p.y - 1.9))) * (1.0 - cornice); col *= 1.0 + 0.20 * cornice - 0.24 * under;
  float pier = 1.0 - smoothstep(1.0, 1.4 + w, min(across, wide - across)); col *= 1.0 + 0.10 * pier;
}
// each house keeps a lit and a shaded side, and its foot stands darker in the street
col *= (0.74 + 0.26 * dot(nW, normalize(vec3(0.75, 0.62, 0.55)))) * mix(0.72, 1.0, smoothstep(0.0, 26.0, vLoc.y + 0.5 * vDim.y)); col = mix(vec3(dot(col, vec3(0.30, 0.55, 0.15))), col, 1.14);
diffuseColor.rgb *= max(col, vec3(0.0));`,
  });
}

/** The street: "pure gold, as clear as glass" (21:21). Seen from above it is gold; seen along, one looks into it. What stands on the street is drawn again under it. */
export function streetGold(): THREE.MeshStandardMaterial {
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.11, metalness: 0.5, transparent: true, name: 'Street of gold' }), 'street-3', { end: `gl_FragColor.rgb *= mix(vec3(1.0, 0.86, 0.58), vec3(1.0), veilAt(vNj));\n${CLOSING}`, shade: 0.8,
    colour: /* glsl */`
vec3 q = vNj * ${K}; float near = length(vNj - cameraPosition); vec3 r = refract(eyeW, vec3(0.0, 1.0, 0.0), 0.62); float down = clamp(-eyeW.y, 0.0, 1.0);
float a = njf(q * 0.09), b = njf((q + r * 4.0) * 0.17 + 5.0), c = njn((q + r * 9.0) * 0.07);
vec3 col = mix(vec3(0.46, 0.215, 0.018), vec3(0.93, 0.53, 0.090), smoothstep(0.25, 0.75, a * 0.35 + b * 0.65)); col = mix(col, vec3(1.0, 0.68, 0.22), 0.35 * smoothstep(0.5, 0.85, c));
vec2 cell = vec2(q.x / 16.0, q.z / 12.0); vec2 e = abs(fract(cell + 0.5) - 0.5) * vec2(16.0, 12.0), w = fwidth(cell) * vec2(16.0, 12.0);
float joint = max(1.0 - smoothstep(0.02, 0.06 + w.x, e.x), 1.0 - smoothstep(0.02, 0.06 + w.y, e.y)) * (1.0 - smoothstep(0.25, 1.4, max(w.x, w.y)));
col *= 0.93 + 0.13 * njh(vec3(floor(cell + 0.5), 1.0)); col *= 1.0 - 0.28 * joint;
col *= mix(1.0, 0.72, smoothstep(150.0, 400.0, near));
diffuseColor.rgb *= col; diffuseColor.a = mix(0.70, 0.96, smoothstep(0.02, 0.45, down));`,
  });
}
/** Letters cut into stone: drawn dark in the cut, with a light lower edge. One picture holds twelve lines. */
export function letters(lines: readonly string[]): THREE.CanvasTexture {
  const W = 1024, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H * lines.length; const g = cv.getContext('2d')!;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  lines.forEach((line, i) => {
    let size = 92; do { g.font = `500 ${size}px "Gentium Plus", "Palatino Linotype", Palatino, "Times New Roman", "Noto Serif", serif`; size -= 4; } while (g.measureText(line).width > W * 0.9 && size > 40);
    const y = (i + 0.52) * H; g.fillStyle = 'rgba(255,250,235,.55)'; g.fillText(line, W / 2 + 1.5, y + 3); g.fillStyle = 'rgba(24,18,12,.86)'; g.fillText(line, W / 2, y);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** A tree as the street and the water give it back: a few soft tufts without an edge, drawn out downwards. Unit quads that always face the eye. */
export function softTufts(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, name: 'Trees in the street',
    uniforms: { uAirLow: AIR.low, uAirHigh: AIR.high, uVeil: UP_STREET }, vertexShader: /* glsl */`varying vec2 vAt; varying vec3 vTint, vNj;
void main(){ vAt = position.xy; vTint = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)) * length(modelMatrix[0].xyz);
  vec3 side = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); w.xyz += side * position.x * s.x + vec3(0.0, position.y * s.y, 0.0); vNj = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`varying vec2 vAt; varying vec3 vTint, vNj; ${AIR_GLSL} ${VEIL_GLSL}
void main(){ float d = dot(vAt, vAt), a = 0.62 * pow(max(0.0, 1.0 - d), 1.6); gl_FragColor = vec4(mix(vTint, airAt(normalize(vNj - cameraPosition)), veilAt(vNj)), a); }` });
}
