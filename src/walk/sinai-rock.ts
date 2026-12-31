// The granite of the mountain, drawn in the shader from numbers alone: joints, sheets, dark varnish where water has run, speckle of
// feldspar and mica at arm's length, dust and gravel on every flat place. It is worked out from the place in the world, so a wall holds
// up with the eye against it as well as from the camp, and nothing in it is a picture. Each part fades to an even tone before it is
// finer than the screen. The cloud on the mountain (Ex 19:16; 24:15) takes the rock away here, by height, so no edge of it is ever cut.
import * as THREE from 'three';

/** Shared by the rock and the cloud (sinai-cloud.ts). */
export const CLOUD = {
  /** 0 none, 1 the thick cloud and smoke of the third morning */
  amount: { value: 0 },
  /** metres: below this the rock is clear */
  base: { value: 120 },
  colour: { value: new THREE.Color(0.2, 0.2, 0.2) },
  fire: { value: new THREE.Color(0, 0, 0) },
  /** middle of the fire inside the cloud */
  heart: { value: new THREE.Vector3(84, 120, -190) },
  time: { value: 0 },
  /** which of the three suns shines (morning, under the cloud, late): each has its own worked-out shadow on the mountain */
  sun: { value: new THREE.Vector3(1, 0, 0) },
};

/** How strongly a place is lit by the fire: ONE flare, on one side of the mountain, narrow at the rock and opening upward the way the smoke leans.
 *  It has no holes and no second part, whatever the hour and wherever one stands: broken into patches, the glow could be read as a pair of eyes. */
export const FLARE = /* glsl */`
  float flare(vec3 w, vec3 heart){
    float h = w.y - heart.y, up = max(h, 0.0), wide = 30.0 + 0.36 * up;
    vec2 a = vec2(w.x - heart.x - 0.34 * up + 7.0 * sin(w.y * 0.041 + 1.0) + 4.0 * sin(w.y * 0.097), (w.z - heart.z) * 0.42);
    return exp(-dot(a, a) / (2.0 * wide * wide)) * (h < 0.0 ? exp(-h * h / 1500.0) : exp(-h / 72.0));
  }
`;
const GLSL = FLARE + /* glsl */`
  uniform float uCloud, uCloudBase, uCloudTime; uniform vec3 uCloudCol, uCloudFire, uCloudHeart;
  // whole-number hashing: the walks' own noise repeats along its lattice, which shows as scales on a wall seen from a metre away
  float rhI(ivec3 i){ uvec3 v = uvec3(i) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; return float((v.x ^ (v.x >> 11u)) & 0xffffu) / 65535.0; }
  float rh3(vec3 p){ return rhI(ivec3(floor(p * 7.0 + 0.5))); }
  float rn3(vec3 x){ vec3 f = fract(x); ivec3 i = ivec3(floor(x)); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(rhI(i), rhI(i + ivec3(1, 0, 0)), f.x), mix(rhI(i + ivec3(0, 1, 0)), rhI(i + ivec3(1, 1, 0)), f.x), f.y),
               mix(mix(rhI(i + ivec3(0, 0, 1)), rhI(i + ivec3(1, 0, 1)), f.x), mix(rhI(i + ivec3(0, 1, 1)), rhI(i + ivec3(1, 1, 1)), f.x), f.y), f.z); }
  float rf3(vec3 p){ return rn3(p) * 0.56 + rn3(p * 2.17 + 5.0) * 0.28 + rn3(p * 4.6 + 9.0) * 0.16; }
  // distance to the nearest of a set of joints that stand s apart (each a little off its place), and which slab we are in
  #ifdef ROCK_STONE
  #define STONE_RELIEF 0.10 * rf3(p * 1.3 + 8.0) * (1.0 - smoothstep(0.03, 0.14, fp))
  #else
  #define STONE_RELIEF 0.0
  #endif
  vec3 joint(float t, float s, float k){ float c = t / s, i = floor(c), f = c - i;
    float a = 0.42 * (rh3(vec3(i, k, 1.7)) - 0.5), b = 0.42 * (rh3(vec3(i + 1.0, k, 1.7)) - 0.5);
    float l = f - a, r = 1.0 + b - f; if (l < 0.0) { r = -l; l = 9.0; i -= 1.0; } else if (r < 0.0) { l = -r; r = 9.0; i += 1.0; }
    return vec3(min(l, r) * s, i, l < r ? i : i + 1.0); }
`;

export interface RockOptions { /** instanced stones: read the noise from each stone's own place */ stone?: boolean; name?: string; /** sawn from one clean piece: no varnish, no joints, a finer skin */ clean?: boolean; phone: boolean; color?: string }
export function rockMaterial(o: RockOptions): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ name: o.name ?? 'Granite of the mountain', color: o.color ?? '#ffffff', roughness: 0.93, metalness: 0 });
  mat.userData.noWear = true;
  // blended, though it is drawn with the solid things: only the cloud ever makes it less than whole
  Object.assign(mat, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  if (o.phone) mat.defines = { ...mat.defines, ROCK_LIGHT: '' };
  if (o.clean) mat.defines = { ...mat.defines, ROCK_CLEAN: '' };
  if (o.stone) mat.defines = { ...mat.defines, ROCK_STONE: '' };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uCloud: CLOUD.amount, uCloudBase: CLOUD.base, uCloudTime: CLOUD.time, uCloudCol: CLOUD.colour, uCloudFire: CLOUD.fire, uCloudHeart: CLOUD.heart, uSunPick: CLOUD.sun });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        #ifndef ROCK_STONE
        attribute float scree; attribute vec4 shade;
        #endif
        varying vec4 vShade; varying float vScree; varying vec3 vOwn;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef ROCK_STONE
        vShade = vec4(1.0); vScree = 0.0; vOwn = position * length(instanceMatrix[0].xyz) + instanceMatrix[3].xyz * 0.37;
        #else
        vShade = shade; vScree = scree; vOwn = position;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunPick; varying vec4 vShade; varying float vScree; varying vec3 vOwn; vec3 rTilt = vec3(0.0); float rGone = 0.0; float rBump = 0.0; float rUp = 0.0; float rFar = 1.0;')
      .replace('void main() {', `${GLSL}\nvoid main() {`)
      .replace('#include <map_fragment>', `{
        vec3 p = vOwn; float fp = max(max(length(dFdx(p)), length(dFdy(p))), 1e-4);
        vec3 gN = normalize(cross(dFdx(vFogWorld), dFdy(vFogWorld)));
        #ifdef ROCK_STONE
        rUp = 0.6 * smoothstep(0.80, 0.97, normalize(vNormal * mat3(viewMatrix)).y);
        #else
        rUp = smoothstep(0.62, 0.86, normalize(mix(normalize(vNormal * mat3(viewMatrix)), gN, 0.35)).y);
        #endif
        float wide = rf3(p * vec3(0.013, 0.020, 0.013)), mid = rf3(p * 0.11 + 3.0);
        // the granite itself: rose, with greyer and redder stocks
        vec3 col = mix(vec3(0.430, 0.262, 0.190), vec3(0.545, 0.372, 0.275), smoothstep(0.30, 0.70, wide));
        col = mix(col, vec3(0.375, 0.300, 0.255), 0.55 * smoothstep(0.52, 0.72, rn3(p * 0.0085 + 41.0)));
        col *= vec3(0.80, 0.72, 0.68) * (0.78 + 0.44 * mid);
        // joints: two upright sets and the sheets that lie across them, each set wandering
        float wob = 1.3 * (rn3(p * 0.16 + 7.0) - 0.5) + 4.6 * (rn3(p * 0.052 + 27.0) - 0.5) + 0.35 * (rn3(p * 0.9 + 3.0) - 0.5), fine = 1.0 - smoothstep(0.10, 0.55, fp), big = 1.0 - smoothstep(0.8, 4.5, fp);
        #ifdef ROCK_STONE
        vec3 a = vec3(9.0), b = a, c = a, La = a, Lb = a, Lc = a; float A = 9.0;
        #else
        vec3 a = vec3(9.0), b = a, c = a;
        if (fine > 0.0) { a = joint(p.x * 0.94 + p.z * 0.34 + wob, 5.2, 3.0); b = joint(p.z * 0.93 - p.x * 0.37 + wob, 6.4, 11.0); c = joint(p.y + (0.9 * rh3(vec3(a.y, 71.0, b.y)) - 0.45) * p.x + (0.9 * rh3(vec3(b.y, 73.0, a.y)) - 0.45) * p.z + 5.0 * rh3(vec3(a.y, 79.0, b.y)) + wob * 1.6, 6.8, 23.0); }
        float A = 9.0;
        // the great joints: buttresses and tall sheets, some thirty metres apart
        float wb = 9.0 * (rn3(p * 0.021 + 13.0) - 0.5);
        vec3 La = joint(p.x * 0.94 + p.z * 0.34 + wb, 19.0, 51.0), Lb = joint(p.z * 0.93 - p.x * 0.37 + wb, 25.0, 57.0), Lc = joint(p.y + 0.16 * p.x + 0.10 * p.z + wb * 1.4, 27.0, 63.0);
        #endif
        // a joint opens and closes along its length: most of it is a hair line, here and there it gapes
        float oa = 0.0, ob = 0.0, oc = 0.0;
        if (fine > 0.0) { oa = rn3(vec3(a.z * 3.1, p.y * 0.16, a.z)); ob = rn3(vec3(b.z * 2.7, p.y * 0.13, b.z + 40.0)); oc = rn3(vec3(p.x * 0.10, c.z * 3.7, p.z * 0.10)); }
        float ga = smoothstep(0.44, 0.74, oa), gb = smoothstep(0.46, 0.76, ob), gc = smoothstep(0.66, 0.88, oc);
        float jd = min(min(a.x + 0.6 * (1.0 - ga), b.x + 0.6 * (1.0 - gb)), c.x * 1.25 + 0.6 * (1.0 - gc)), jr = min(min(a.x, b.x), c.x), slab = rh3(vec3(a.y, b.y, 0.0)) * smoothstep(0.0, 0.30 + fp * 2.0, min(a.x, b.x));
        rTilt = (vec3(rh3(vec3(a.y, b.y, 5.0)), rh3(vec3(a.y + 5.0, b.y, 0.0)), rh3(vec3(a.y, b.y + 5.0, 0.0))) - 0.5) * 0.30 * fine
          + (vec3(rh3(vec3(La.y, Lb.y, Lc.y + 5.0)), rh3(vec3(La.y + 5.0, Lb.y, Lc.y)), rh3(vec3(La.y, Lb.y + 5.0, Lc.y))) - 0.5) * 0.42 * (1.0 - smoothstep(4.0, 14.0, fp));
        float tone = rh3(vec3(La.y, Lb.y, Lc.y));
        float crack = (1.0 - smoothstep(0.015, 0.07 + fp, jd)) * fine, cleft = (1.0 - smoothstep(0.3, 1.7 + fp, A)) * big;
        float wall = 1.0 - rUp, bare = wall * (1.0 - vScree), steep = 1.0 - smoothstep(0.62, 0.86, normalize(vNormal * mat3(viewMatrix)).y);   // steep: without the triangles' own edges, which relief would draw as ridges
         vec3 pr = p * mat3(0.7071, -0.5, 0.5, 0.0, 0.7071, 0.7071, -0.7071, -0.5, 0.5);   // turned, so that no slope lies along the lattice of the noise
        col *= 1.0 + (0.22 * slab - 0.11) * fine * bare; col *= 1.0 + (0.12 * tone - 0.06) * bare; rTilt *= wall * (1.0 - vScree);
        // desert varnish: dark, a little blue, running down the faces and over the lips
        float run = rn3(vec3(p.x * 0.42 + wob * 0.3, p.y * 0.028, p.z * 0.16)) * 0.60 + rn3(vec3(p.x * 1.15 + wob * 0.5, p.y * 0.06, p.z * 0.34)) * 0.28 + 0.12 * rf3(vec3(p.x * 0.8 + p.z * 0.6, p.y * 0.25, p.z * 0.8 - p.x * 0.6) * 1.7);
        float varnish = smoothstep(0.42, 0.74, run * 0.66 + 0.24 * rn3(p * 0.045 + 17.0) + 0.20 * rn3(vec3(p.x * 0.10, p.y * 0.012, p.z * 0.10) + 3.0)) * wall;
        col = mix(col, vec3(0.168, 0.118, 0.098) * (0.8 + 0.5 * mid), 0.74 * varnish);
        // dykes of dark rock, a few, straight through everything
        #ifndef ROCK_STONE
        float dy = abs(p.x * 0.80 + p.y * 0.42 + p.z * 0.36 + 9.0 * (wide - 0.5) - 74.0); dy = min(dy, abs(p.x * 0.86 - p.y * 0.30 + p.z * 0.24 + 12.0 * (wide - 0.5) + 152.0));
        col = mix(col, vec3(0.115, 0.092, 0.085), 0.72 * (1.0 - smoothstep(1.4, 2.6, dy)) * (1.0 - vScree));
        #endif
        col *= (1.0 - 0.62 * crack) * (1.0 - 0.42 * cleft);
        // lying dust and gravel, and the fallen rock at the foot: many stones, paler than the wall they came from
        
        vec3 sand = mix(vec3(0.435, 0.310, 0.215), vec3(0.525, 0.390, 0.280), rn3(p * 0.35 + 5.0)) * (0.82 + 0.34 * mid);
        vec3 rubble = mix(sand * 0.80, col * 1.12 + 0.02, smoothstep(0.36, 0.60, rf3(p * 0.62 + 11.0))) * (0.84 + 0.30 * rn3(p * 2.3));
        col = mix(col, rubble, vScree * (1.0 - 0.5 * varnish));
        float lie = rUp * smoothstep(0.20, 0.62, rn3(p * 0.30 + 21.0) * 0.6 + 0.32 + 0.3 * vScree);
        col = mix(col, sand, lie * mix(0.80, 0.55, vScree));
        #ifndef ROCK_STONE
        // coarse gravel: grains of every colour of the rock, light and dark, with their shade between them
        float gk = 1.0 - smoothstep(0.03, 0.16, fp), gv = 0.0, thick = 0.0;
        if (gk * vScree > 0.0) { gv = rn3(pr * 6.1 + 2.0) * 0.6 + rn3(pr * 13.7 + 4.0) * 0.4; thick = smoothstep(0.34, 0.62, rf3(p * 0.45 + 51.0)) * vScree * gk; }
        col = mix(col, mix(vec3(0.255, 0.175, 0.135), vec3(0.56, 0.43, 0.335), smoothstep(0.34, 0.68, gv)), 0.62 * thick);
        #endif
        // speckle: feldspar pale and rose, quartz grey, mica black
        float gA = 0.5, gB = 0.5, gC = 0.5, grain = 1.0 - smoothstep(0.0016, 0.007, fp), coarse = 1.0 - smoothstep(0.005, 0.02, fp);
        if (grain > 0.0) { gA = rn3(pr * 130.0); gB = rn3(pr * 83.0 + 9.0); } if (coarse > 0.0) gC = rn3(pr * 41.0 + 3.0);
        col *= 1.0 + (grain * (0.34 * smoothstep(0.52, 0.86, gA) - 0.36 * smoothstep(0.58, 0.84, gB)) + coarse * 0.16 * (gC - 0.5)) * (0.4 + 0.6 * wall);
        float grit = fp < 0.09 ? rn3(pr * 9.0) : 0.5; col *= 1.0 + 0.10 * (grit - 0.5) * (1.0 - smoothstep(0.02, 0.09, fp));
        #ifdef ROCK_STONE
        #ifndef ROCK_CLEAN
        // weather on a fallen block: a dark skin on the old faces, dust on top, damp and shade at the foot
        float skin = smoothstep(0.40, 0.72, rf3(p * 0.55 + 31.0)); col = mix(col, vec3(0.205, 0.140, 0.112) * (0.8 + 0.5 * mid), 0.55 * skin * wall); col *= 0.80 + 0.34 * rf3(p * 1.7 + 2.0);
        #else
        col = mix(vec3(0.46, 0.41, 0.36), vec3(0.56, 0.50, 0.44), rf3(p * 2.1)) * (0.93 + 0.14 * gC * coarse) * (1.0 + grain * 0.16 * (gA - gB));
        #endif
        #endif
        // within a few metres: scabs of the weathered skin with a sharp lip, hair cracks that follow no direction, pits, and crystals
        float near = 1.0 - smoothstep(0.012, 0.045, fp), arm = 1.0 - smoothstep(0.004, 0.016, fp), skinOn = 1.0 - 0.75 * rUp;
        #ifdef ROCK_CLEAN
        near = 0.0; arm = 0.0;
        #endif
        float rough = 0.0, scab = 0.0, hair = 0.0, pit = 0.0, xt = 0.5;
        if (near > 0.0) {
        rough = rn3(pr * 4.3 + 12.0) - 0.5; float s1 = rn3(pr * 0.95 + 60.0) + 0.30 * rough + 0.10 * (grit - 0.5), s2 = rn3(pr * 2.4 + 33.0) + 0.34 * rough + 0.16 * (grit - 0.5);
        float w1 = 0.012 + fp * 1.2; scab = smoothstep(0.52 - w1, 0.52 + w1, s1) + 0.40 * smoothstep(0.60 - 5.0 * w1, 0.60 + 5.0 * w1, s2);
        float h1 = abs(rn3(pr * 0.62 + 90.0) + 0.16 * rough + 0.05 * (grit - 0.5) - 0.5); hair = (1.0 - smoothstep(0.002, 0.007 + fp * 0.9, h1)) * smoothstep(0.42, 0.62, rn3(pr * 0.8 + 14.0));
        pit = smoothstep(0.72, 0.88, rn3(pr * 17.0 + 70.0)) * smoothstep(0.52, 0.74, rn3(pr * 1.3 + 44.0));
        if (arm > 0.0) xt = rn3(pr * 62.0 + 21.0);
        col *= 1.0 + skinOn * (near * (0.14 * (scab - 0.7) - 0.55 * hair - 0.34 * pit + 0.30 * rough + 0.30 * (grit - 0.5)) + arm * (0.80 * (gC - 0.5) + 0.62 * (xt - 0.5)));
        col = mix(col, col * vec3(1.16, 0.97, 0.88), 0.7 * near * skinOn * smoothstep(0.42, 0.66, s2));
        }
        diffuseColor.rgb *= col;
        #ifdef ROCK_CLEAN
        rTilt = vec3(0.0);
        #endif
        rFar = 1.0 - smoothstep(0.25, 1.4, fp);
        // relief: rounded slabs with sunk joints, broad hollows, pitted skin
        #ifdef ROCK_CLEAN
        rBump = 0.0015 * gC * coarse + 0.004 * rf3(p * 9.0) * coarse;
        #else
        rBump = (0.13 * smoothstep(0.0, 0.34, jd) + 0.16 * slab) * fine * steep * (1.0 - vScree)
          + 0.55 * mid * (1.0 - smoothstep(0.7, 3.0, fp)) + 1.5 * (rn3(vec3(p.x * 0.16, p.y * 0.05, p.z * 0.16)) - 0.5) * steep * (1.0 - smoothstep(0.8, 3.5, fp)) + 0.16 * rf3(p * 0.7 + 2.0) * (1.0 - smoothstep(0.12, 0.5, fp))
          + STONE_RELIEF
        #ifndef ROCK_STONE
          + 0.034 * gv * thick
        #endif
          + 0.006 * grit * (1.0 - smoothstep(0.02, 0.08, fp)) + 0.0008 * gA * grain + 0.0022 * gC * coarse
          + skinOn * near * (0.011 * scab - 0.016 * hair - 0.008 * pit + 0.016 * rough + 0.008 * grit) + skinOn * arm * 0.0035 * xt;
        #endif
      }`)
      .replace(`${GLSL}\nvoid main() {`, `${GLSL}\nvoid main() {`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.86, 0.97, rUp);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 ex = dFdx(-vViewPosition), ey = dFdy(-vViewPosition), r1 = cross(ey, normal), r2 = cross(normal, ex);
          float det = dot(ex, r1); vec3 grad = sign(det) * (dFdx(rBump) * r1 + dFdy(rBump) * r2) / max(abs(det), 1e-8);
          float gl = length(grad); grad *= min(1.0, 1.15 / max(gl, 1e-4)) * smoothstep(0.10, 0.42, abs(dot(normal, normalize(vViewPosition))));   // a face seen edge-on has no true slope from one pixel to the next
          normal = normalize(normal - grad + mat3(viewMatrix) * rTilt);
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          // the mountain's own shadow and the sky each place can see, worked out once from its shape (sinai-mountain.ts)
          float lit = smoothstep(0.12, 0.88, dot(vShade.xyz, uSunPick)), seen = vShade.w, wy = normalize(normal * mat3(viewMatrix)).y;
          reflectedLight.directDiffuse *= lit; reflectedLight.directSpecular *= lit;
          vec3 fill = vec3(mix(0.46, 1.1, seen)) * mix(vec3(1.0), vec3(0.58, 0.62, 0.68), smoothstep(0.02, -0.45, wy));
          reflectedLight.indirectDiffuse *= fill; reflectedLight.indirectSpecular *= fill;
        }`)
      .replace('#include <opaque_fragment>', `
        if (uCloud > 0.001) {
          vec3 w = vFogWorld; float drift = uCloudTime * 1.1;
          float lump = rn3(vec3(w.x * 0.016 + drift * 0.010, w.y * 0.024 - drift * 0.012, w.z * 0.016)) * 0.66 + rn3(vec3(w.x * 0.045 - drift * 0.02, w.y * 0.06, w.z * 0.045 + 4.0)) * 0.34;
          float k = smoothstep(uCloudBase - 34.0, uCloudBase + 46.0, w.y + 74.0 * (lump - 0.5)) * uCloud;
          // thinner arms reach down the gullies
          k = max(k, uCloud * 0.55 * smoothstep(0.60, 0.80, lump) * smoothstep(uCloudBase - 95.0, uCloudBase - 10.0, w.y));
          float warm = flare(w, uCloudHeart);
          outgoingLight = mix(outgoingLight, uCloudCol * (0.72 + 0.5 * lump) * (1.0 - 0.6 * warm) + uCloudFire * (vec3(0.30, 0.38, 0.25) * warm * 0.8 + vec3(0.4, 0.8, 0.6) * warm * warm * warm) * 0.45 * (0.85 + 0.3 * lump), k);
          rGone = smoothstep(0.70, 0.98, k);
          outgoingLight += diffuseColor.rgb * uCloudFire * 0.07 * exp(-pow(distance(w, uCloudHeart) / 210.0, 2.0)) * (1.0 - k);
        }
        #include <opaque_fragment>
        gl_FragColor.a = 1.0 - rGone; if (rGone > 0.985) discard;`);   // high in the cloud the rock is gone, and the cloud behind it is seen instead of its outline
  };
  mat.customProgramCacheKey = () => `sinai-rock-${o.clean ? 'c' : o.stone ? 's' : 'm'}-${o.phone ? 'p' : 'd'}`;
  return mat;
}
