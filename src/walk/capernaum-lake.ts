// The lake. Small waves, the sky in them, the light of a low sun broken on them, shallow water over stones along the shore, and the boats mirrored.
// Inside a hull there is no water: the same lines that build the boats (capernaum-boats.ts) say where that is.
import * as THREE from 'three';
import { BOATS, SEA } from './capernaum-plan.ts';
import { rnd } from './voyage-plan.ts';

/** slope in red and green, height in blue */
function ripples(size: number): THREE.DataTexture {
  const H = new Float32Array(size * size), X = new Float32Array(H.length), Y = new Float32Array(H.length), W = 2 * Math.PI / size;
  for (let i = 0; i < 64; i++) { const long = 1 + 24 * rnd(i, 1) ** 1.7, turn = rnd(i, 2) * 6.283, kx = Math.round(Math.cos(turn) * long), ky = Math.round(Math.sin(turn) * long); if (!kx && !ky) continue; const a = Math.hypot(kx, ky) ** -1.35, p = rnd(i, 3) * 6.283; for (let y = 0, n = 0; y < size; y++) for (let x = 0; x < size; x++, n++) { const f = p + W * (kx * x + ky * y), c = Math.cos(f); H[n]! += a * Math.sin(f); X[n]! += a * kx * c; Y[n]! += a * ky * c; } }
  const rms = (A: Float32Array) => { let s = 0; for (const q of A) s += q * q; return Math.sqrt(s / A.length); }, h = rms(H), g = Math.max(rms(X), rms(Y)), d = new Uint8Array(size * size * 4), to = (q: number) => Math.max(0, Math.min(255, 127.5 + 127.5 * q));
  for (let n = 0; n < H.length; n++) d.set([to(X[n]! / g / 3), to(Y[n]! / g / 3), to(H[n]! / h / 3), 255], n * 4);
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const FRAGMENT = /* glsl */`
  uniform sampler2D tR; uniform float uTime, uFogD; uniform vec3 uFog, uFogWarm, uSunDir, uSun, uSky, uHigh, uDeep, uShoal, uFoam; uniform mat4 uBoat[${BOATS.length}]; varying vec3 vW;
  vec3 rip(vec2 p, float size, mat2 T, vec2 go){ vec4 s = texture2D(tR, T * p / size + go * uTime); return vec3((s.xy * 2.0 - 1.0) * T, s.z); }
  const mat2 TA = mat2(0.819, 0.574, -0.574, 0.819), TB = mat2(0.292, -0.956, 0.956, 0.292), TC = mat2(-0.643, 0.766, -0.766, -0.643);
  // half the breadth of a boat at a place along her and a height; below nought there is no boat
  float half_(vec3 q){ float t = (q.y + 0.41) / 0.99, s = 0.0; for (int i = 0; i < 2; i++) { s = clamp(q.x / (4.1 - 0.78 * (1.0 - clamp(t, 0.0, 1.0))), -1.0, 1.0); float e = abs(s); t = (q.y + 0.41 - (0.34 + 0.13 * s) * e * e * e) / 0.99; }
    if (abs(s) > 0.985 || t < -0.02) return -1.0; return 1.15 * (1.0 - pow(abs(s), s > 0.0 ? 2.05 : 2.65)) * (0.34 + 0.66 * pow(max(sin(clamp(t, 0.0, 1.0) * 1.54), 0.0), 0.59)); }
  float beach(float x){ float a = smoothstep(10.0, 65.0, abs(x)); return 11.0 + a * (4.0 + 11.0 * sin(x * 0.067)); }
  void main(){
    float side = 99.0; int which = -1; for (int i = 0; i < ${BOATS.length}; i++) { vec3 q = (uBoat[i] * vec4(vW, 1.0)).xyz; if (abs(q.x) < 9.0 && abs(q.z) < 6.0) { float h = half_(q), s = abs(q.z) - h; if (h > 0.0 && s < 0.004) discard; side = min(side, h > 0.0 ? max(s, 0.0) : length(vec2(max(abs(q.x) - 3.7, 0.0), q.z))); which = i; } }
    vec3 to = vW - cameraPosition; float d = length(to); vec3 rd = to / d; float px = d * 0.0016 / max(abs(rd.y), 0.05); vec2 p = vW.xz;
    float depth = abs(p.x) < 155.0 ? min(5.0, (p.y - beach(p.x)) * 0.24) - ${(-SEA).toFixed(2)} : 4.3, calm = smoothstep(-0.1, 1.6, depth);
    vec3 a = rip(p, 37.0, TA, vec2(-0.008, 0.011)), b = rip(p, 9.0, TB, vec2(-0.026, 0.034)), c = rip(p, 2.3, TC, vec2(0.085, -0.060));
    // breaths of wind: ruffled places and smooth ones
    float wind = 0.35 + 0.9 * smoothstep(0.30, 0.75, texture2D(tR, p / 420.0 + uTime * 0.0006).z), q1 = smoothstep(9.0, 2.0, px), q2 = smoothstep(2.6, 0.6, px), q3 = smoothstep(0.7, 0.12, px);
    vec2 g = (a.xy * 0.045 * q1 + b.xy * 0.085 * q2 + c.xy * 0.095 * q3) * wind * mix(0.45, 1.0, calm);
    #ifndef LEAN
      g += rip(p, 0.72, TA, vec2(0.19, 0.12)).xy * 0.055 * wind * smoothstep(0.2, 0.04, px);
    #endif
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); float facing = max(dot(n, -rd), 0.03), low = smoothstep(0.02, 0.30, -rd.y), fres = (0.02 + 0.98 * pow(1.0 - facing, 5.0)) * mix(0.80, 1.0, low);
    vec3 r = reflect(rd, n); r.y = abs(r.y) + mix(0.10, 0.01, low); r = normalize(r); vec3 sky = mix(uSky, uHigh, pow(clamp(r.y, 0.0, 1.0), 0.55)); sky = mix(sky, uFogWarm, 0.55 * pow(max(dot(normalize(r.xz), normalize(uSunDir.xz)), 0.0), 6.0) * (1.0 - r.y));
    // the far shore stands in the water as a darker band
    sky *= mix(vec3(0.74, 0.77, 0.80), vec3(1.0), smoothstep(0.02, 0.085, r.y + 0.5 * (b.z - 0.5) * 0.04));
    if (which >= 0) { float hit = 0.0; for (int k = 1; k <= REACH; k++) { vec3 q = (uBoat[which] * vec4(vW + r * (float(k) * ${'STEP'} - 0.2), 1.0)).xyz; float h = half_(vec3(q.x, min(q.y, 0.56), q.z)); hit = max(hit, smoothstep(0.10, -0.10, abs(q.z) - h) * step(0.0, h) * smoothstep(1.0, 0.5, q.y)); } sky = mix(sky, vec3(0.060, 0.036, 0.021) * (0.5 + 1.2 * dot(uSky, vec3(0.33))), 0.9 * hit); }
    // body: over stones by the shore, then green, then deep
    float see = exp(-max(depth, 0.0) * 1.05); vec3 bed = uShoal * (0.62 + 0.55 * smoothstep(0.35, 0.65, texture2D(tR, p * 0.9 + g * 0.5).z)) * (1.0 - 0.45 * smoothstep(0.50, 0.66, texture2D(tR, p * 1.7 + g).z));
    // light gathered by the waves, moving over the stones
    float net = pow(1.0 - abs(2.0 * rip(p + g * 2.0, 1.7, TB, vec2(0.05, 0.03)).z - 1.0), 9.0); bed += uShoal * net * 0.55 * q3;
    vec3 body = mix(uDeep * (0.85 + 0.5 * (b.z - 0.3)), bed, see);
    float glint = max(dot(r, uSunDir), 0.0); vec3 col = mix(body, sky, clamp(fres, 0.0, 1.0)) + uSun * (pow(glint, 900.0) * 7.0 + pow(glint, 120.0) * 0.55 + pow(glint, 14.0) * 0.045);
    // the edge: thin water that runs up and draws back, with a little lace
    float run = 0.06 * sin(uTime * 0.7 + 5.0 * a.z + p.x * 0.35), lace = smoothstep(0.50, 0.72, b.z * 0.55 + c.z * 0.55), foam = smoothstep(0.13, 0.0, depth + run) * (0.35 + 0.65 * lace) * step(-0.25, depth) + 0.5 * lace * smoothstep(0.045, 0.0, abs(depth - 0.24 + run)); foam = max(foam, smoothstep(0.14, 0.0, side) * (0.22 + 0.35 * lace)); col = mix(col, uFoam * (0.7 + 0.4 * c.z), clamp(foam, 0.0, 1.0) * 0.72);
    float mist = 1.0 - exp(-d * uFogD); gl_FragColor = vec4(mix(col, mix(uFog, uFogWarm, pow(max(dot(rd, uSunDir), 0.0), 4.0)), mist), 1.0);
  }`;
type RGB = readonly [number, number, number];
const HOURS: Record<'morning' | 'evening', Record<'uSky' | 'uHigh' | 'uDeep' | 'uShoal' | 'uFoam' | 'uSun', RGB>> = {
  morning: { uSky: [0.62, 0.60, 0.56], uHigh: [0.155, 0.275, 0.43], uDeep: [0.016, 0.082, 0.094], uShoal: [0.20, 0.185, 0.125], uFoam: [0.80, 0.79, 0.74], uSun: [5.2, 3.9, 2.3] },
  evening: { uSky: [0.40, 0.265, 0.215], uHigh: [0.060, 0.098, 0.190], uDeep: [0.010, 0.030, 0.046], uShoal: [0.09, 0.07, 0.05], uFoam: [0.36, 0.28, 0.25], uSun: [3.6, 1.55, 0.50] },
};
export function buildLake(phone: boolean) {
  const colour = () => ({ value: new THREE.Color() }), u = { tR: { value: ripples(phone ? 128 : 256) }, uTime: { value: 0 }, uFogD: { value: 0 }, uFog: colour(), uFogWarm: colour(), uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSun: colour(), uSky: colour(), uHigh: colour(), uDeep: colour(), uShoal: colour(), uFoam: colour(), uBoat: { value: BOATS.map(() => new THREE.Matrix4()) } };
  const rings = [0, 12, 26, 48, 90, 180, 400, 900, 2200, 5200, 10500], turn = 64, pos: number[] = [], idx: number[] = [];
  rings.forEach((r, i) => { for (let j = 0; j <= turn; j++) { const a = j / turn * 2 * Math.PI; pos.push(r * Math.cos(a), 0, 24 + r * Math.sin(a)); if (i && j) { const k = i * (turn + 1) + j, p = k - turn - 2, q = k - turn - 1, s = k - 1; idx.push(p, q, s, q, k, s); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const water = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Lake of Galilee', uniforms: u, defines: { REACH: phone ? 3 : 6, STEP: phone ? '0.55' : '0.30', ...(phone ? { LEAN: 1 } : {}) }, fog: false, toneMapped: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }', fragmentShader: FRAGMENT }));
  water.name = 'The lake'; water.position.y = SEA; water.frustumCulled = false; water.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true };
  return { water, uniforms: u, set(evening: boolean) { for (const [k, c] of Object.entries(HOURS[evening ? 'evening' : 'morning'])) (u[k as 'uSky'].value as THREE.Color).setRGB(...c); } };
}
