// The sea of Acts 27, from the harbour's calm to the storm that hid sun and stars for many days (27:20). The ship herself stands still in the
// world, so that decks, people and walls keep their places; the sea, the sky and the rain move about her by the motion she would have. The same
// five long waves are worked out here for the ship and in the shader for the eye. Nothing in the water is a figure: waves, foam and rain only.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { BEAM, crete, KEEL, malta, rnd } from './voyage-plan.ts';
import { SEAS, type Sea, type WalkState, type Wave } from './voyage-states.ts';

const G = 9.81, WAVES = 5;
/** how much lower the sea stands where the ship lies aground */
export const LEVEL: Record<WalkState, number> = { harbour: 0, storm: 0, cables: 0, night: 0, dawn: 0, beach: -0.55 };

/** the height of the long waves over a place, at a time */
export function swell(waves: readonly Wave[], x: number, z: number, t: number, drift: number): number {
  let px = x, pz = z, y = 0;
  for (let k = 0; k < 3; k++) { let dx = 0, dz = 0; y = 0; waves.forEach(([l, a, d, s], i) => { const w = 2 * Math.PI / l, r = d * Math.PI / 180, c = Math.cos(r), n = Math.sin(r), f = w * (c * (px + drift * t) + n * pz) - Math.sqrt(G * w) * t + i * 1.9; y += a * Math.cos(f); dx -= c * s * a * Math.sin(f); dz -= n * s * a * Math.sin(f); }); px = x - dx; pz = z - dz; }
  return y;
}

/** Slope in red and green, height in blue, a torn lace in alpha: one tile, read at several sizes. */
function rippleTile(size: number): THREE.DataTexture {
  const H = new Float32Array(size * size), X = new Float32Array(size * size), Y = new Float32Array(size * size), W = 2 * Math.PI / size;
  for (let i = 0; i < 80; i++) {
    const long = 1 + 27 * rnd(i, 1) ** 1.8, turn = rnd(i, 2) * 6.283, kx = Math.round(Math.cos(turn) * long), ky = Math.round(Math.sin(turn) * long); if (!kx && !ky) continue;
    const a = Math.hypot(kx, ky) ** -1.4, p0 = rnd(i, 3) * 6.283, cx = Math.cos(kx * W), sx = Math.sin(kx * W);
    for (let y = 0, n = 0; y < size; y++) { let c = Math.cos(p0 + ky * W * y), s = Math.sin(p0 + ky * W * y); for (let x = 0; x < size; x++, n++) { H[n]! += a * s; X[n]! += a * kx * c; Y[n]! += a * ky * c; const q = c * cx - s * sx; s = s * cx + c * sx; c = q; } }
  }
  const rms = (A: Float32Array) => { let s = 0; for (const v of A) s += v * v; return Math.sqrt(s / A.length); }, sh = rms(H), sg = Math.max(rms(X), rms(Y));
  // lace: the walls between cells, as foam lies
  const cells = Array.from({ length: 90 }, (_, i) => [rnd(i, 11) * size, rnd(i, 12) * size] as const), d = new Uint8Array(size * size * 4), to = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = y * size + x, wx = x + 5 * H[n]! / sh, wy = y + 5 * H[(n * 7 + 31) % H.length]! / sh * 0; let a = 1e9, b = 1e9;
    for (const [cx, cy] of cells) { let dx = Math.abs(wx - cx) % size, dy = Math.abs(wy - cy) % size; if (dx > size / 2) dx = size - dx; if (dy > size / 2) dy = size - dy; const q = dx * dx + dy * dy; if (q < a) { b = a; a = q; } else if (q < b) b = q; }
    const wall = (Math.sqrt(b) - Math.sqrt(a)) / size * 14; d.set([to(127.5 + 127.5 * X[n]! / sg / 3.2), to(127.5 + 127.5 * Y[n]! / sg / 3.2), to(127.5 + 127.5 * H[n]! / sh / 3), to(255 * Math.exp(-wall * wall * 1.6))], n * 4);
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const COMMON = /* glsl */`
  uniform float uTime, uDrift, uFogD; uniform vec4 uWave[${WAVES}]; uniform vec3 uFog, uFogWarm, uFogDir;
  vec3 air(vec3 c, vec3 rd, float d){ return mix(c, mix(uFog, uFogWarm, pow(max(dot(rd, uFogDir), 0.0), 4.0)), 1.0 - exp(-d * uFogD)); }
`;
const VERTEX = /* glsl */`${COMMON}
  attribute float cell, bedA, bedB; uniform float uBay, uLevel; varying vec3 vW, vShip; varying vec2 vP; varying float vDepth, vHigh;
  void main(){
    vec2 p = position.xz, P = p + vec2(uDrift * uTime, 0.0); vDepth = (uBay < 0.5 ? 40.0 : uBay < 1.5 ? -bedA : -bedB) + uLevel; float shoal = smoothstep(0.0, 5.0, vDepth); vec3 q = vec3(p.x, 0.0, p.y); vP = P;
    for (int i = 0; i < ${WAVES}; i++) { vec4 w = uWave[i]; float k = 6.28318 / w.x, a = w.y * shoal * (1.0 - smoothstep(w.x * 0.16, w.x * 0.42, cell)); vec2 D = vec2(cos(w.z), sin(w.z)); float f = k * dot(D, P) - sqrt(9.81 * k) * uTime + float(i) * 1.9; q.y += a * cos(f); q.xz -= D * w.w * a * sin(f); }
    vHigh = q.y; q.y += uLevel; vShip = (modelMatrix * vec4(q, 1.0)).xyz; vW = vShip; gl_Position = projectionMatrix * viewMatrix * vec4(vShip, 1.0);
  }`;
const FRAGMENT = /* glsl */`${COMMON}
  uniform sampler2D tR; uniform float uRough, uFoamy, uDry, uTall, uBay, uWind; uniform vec3 uDeep, uBody, uTop, uSky, uHigh, uSun, uSunDir, uWhite; uniform mat3 uSea;
  varying vec3 vW, vShip; varying vec2 vP; varying float vDepth, vHigh;
  const mat2 TA = mat2(0.819, 0.574, -0.574, 0.819), TB = mat2(0.292, -0.956, 0.956, 0.292), TC = mat2(-0.643, 0.766, -0.766, -0.643);
  vec4 rip(vec2 p, float size, mat2 T, vec2 go){ vec4 s = texture2D(tR, T * p / size + go * uTime); return vec4((s.xy * 2.0 - 1.0) * T, s.z, s.w); }
  // the ship's own breadth, as in voyage-plan.ts half()
  float beamAt(float x, float y){
    float t = clamp((2.0 - y) / ${(2 - KEEL).toFixed(2)}, 0.0, 1.0), g = ${BEAM.toFixed(2)} * (0.03 + 0.97 * pow(max(1.0 - pow(t, 2.5), 0.0), 0.58)), h = max(y - ${KEEL.toFixed(2)}, 0.0), a = -(12.0 + 10.8 * pow(h / 12.0, 0.52)), b = 12.0 + 10.4 * pow(h / 11.5, 0.55);
    float u = x > 0.4 ? (x - 0.4) / (b - 0.4) : (0.4 - x) / (0.4 - a), low = clamp((1.6 - y) / 4.6, 0.0, 1.0); return u >= 1.0 ? -4.0 * (u - 1.0) * 4.0 : g * pow(1.0 - pow(u, (x > 0.4 ? 2.7 : 2.9) - 0.9 * low), 0.86 + 0.42 * low);
  }
  void main(){
    float side = 99.0; if (abs(vShip.x) < 46.0 && abs(vShip.z) < 34.0) { side = abs(vShip.z) - beamAt(vShip.x, vShip.y); if (uDry > 0.5 && side < -0.03 && vShip.x > -21.0) discard; }
    vec3 to = vW - cameraPosition; float d = length(to); vec3 rd = to / d; float px = d * 0.0016 / max(abs(rd.y), 0.06);
    float shoal = smoothstep(0.0, 5.0, vDepth); vec2 g = vec2(0.0); float J = 1.0;
    for (int i = 0; i < ${WAVES}; i++) { vec4 w = uWave[i]; float k = 6.28318 / w.x, a = w.y * shoal * (1.0 - smoothstep(w.x * 0.18, w.x * 0.6, px)); vec2 D = vec2(cos(w.z), sin(w.z)); float f = k * dot(D, vP) - sqrt(9.81 * k) * uTime + float(i) * 1.9; g -= D * k * a * sin(f); J -= w.w * k * a * cos(f); }
    vec2 p = vP, wd = vec2(0.95, 0.31); vec2 along = vec2(dot(p, wd), dot(p, vec2(-wd.y, wd.x)));
    vec4 a = rip(p, 41.0, TA, vec2(-0.012, 0.016)), b = rip(p, 13.0, TB, vec2(-0.030, 0.040)), c = rip(p, 3.9, TC, vec2(0.075, -0.052));
    g += (a.xy * 0.10 + b.xy * 0.13 * smoothstep(6.0, 1.5, px) + c.xy * 0.12 * smoothstep(1.6, 0.3, px)) * uRough;
    #ifndef LEAN
      g += rip(p, 1.25, TA, vec2(0.16, 0.10)).xy * 0.07 * uRough * smoothstep(0.4, 0.06, px);
    #endif
    vec3 n = normalize(uSea * vec3(-g.x, 1.0, -g.y)); float facing = dot(n, -rd); if (facing < 0.03) n = normalize(n - rd * (facing - 0.03)); facing = max(dot(n, -rd), 0.03);
    float over = smoothstep(0.02, 0.35, -rd.y), fres = 0.02 + 0.98 * pow(1.0 - facing, 5.0); fres *= mix(0.62, 1.0, over);
    vec3 r = reflect(rd, n); r.y = abs(r.y) + mix(0.24, 0.03, over) * uRough; r = normalize(r); vec3 sky = mix(uSky, uHigh, pow(clamp(r.y, 0.0, 1.0), 0.5));
    // the hull stands mirrored in the water beside her
    if (side < 26.0 && uBay > 0.5) { float hit = 0.0; for (int i = 1; i <= 5; i++) { vec3 q = vShip + r * (float(i) * 1.7 - 0.9); hit = max(hit, smoothstep(0.35, -0.35, abs(q.z) - beamAt(q.x, min(q.y, 5.0))) * smoothstep(6.4, 4.4, q.y)); } sky = mix(sky, sky * vec3(0.20, 0.145, 0.10), hit * 0.85); }
    float crest = clamp(vHigh / uTall * 0.5 + 0.5, 0.0, 1.0);
    vec3 under = mix(uDeep, uBody, clamp(0.25 + 0.55 * crest + 0.35 * (facing - 0.4), 0.0, 1.0));
    // where the wave is thin, under its crest, daylight comes through it
    under += uTop * (0.75 * smoothstep(0.62, 1.0, crest) * smoothstep(0.55, 0.15, facing) + 0.30 * smoothstep(0.90, 0.55, J) * crest) * step(0.5, uFoamy + 0.6);
    if (uBay > 0.5) { under = mix(uTop * vec3(1.05, 0.98, 0.86), under, smoothstep(0.2, 6.5, vDepth + 1.4 * (a.z - 0.5))); }
    float glint = max(dot(r, uSunDir), 0.0); vec3 col = mix(under, sky, clamp(fres, 0.0, 1.0)) + uSun * (pow(glint, 420.0) * 1.9 + pow(glint, 40.0) * 0.12);
    // white water: breaking crests, the torn lace they leave, long streaks down the wind, and the wash along the ship's side
    float lace = max(max(b.w, rip(p, 7.0, TA, vec2(0.004)).w * 0.9), c.w * 0.8 * smoothstep(1.2, 0.3, px)), fine = 0.55 * b.z + 0.45 * c.z, tear = 0.30 * (a.z - 0.5) + 0.34 * (b.z - 0.5);
    float white = 0.0;
    if (uFoamy > 0.0) {
      float cap = smoothstep(0.80, 0.52, J + tear) * smoothstep(0.38, 0.72, crest), old = smoothstep(1.02, 0.70, J + 0.9 * tear) * lace;
      float wisp = rip(vec2(along.x * 0.16, along.y), 9.0, mat2(1.0, 0.0, 0.0, 1.0), vec2(0.004, 0.0)).z, thin = rip(vec2(along.x * 0.10, along.y), 3.1, mat2(1.0, 0.0, 0.0, 1.0), vec2(0.006, 0.0)).z;
      float streak = smoothstep(0.62, 0.86, wisp * 0.62 + thin * 0.40) * (0.35 + 0.65 * smoothstep(0.35, 0.65, a.z)) * smoothstep(5.0, 1.0, px * 0.35);
      white = uFoamy * (cap * (0.55 + 0.75 * fine) + 0.62 * old * (0.4 + 0.6 * crest) + 0.40 * streak * uWind);
    }
    if (side < 5.0) { float wash = smoothstep(2.6 * (0.3 + uFoamy), 0.0, side + 1.2 * (fine - 0.5)), rim = smoothstep(0.30, 0.02, side); white = max(white, (wash * mix(lace, 1.0, 0.45 * wash) * (0.28 + uFoamy) + rim * (0.12 + 0.5 * uFoamy))); }
    if (uBay > 1.5) {   // breakers run in over the shoal, one behind the other, and the last of each lies thin on the sand
      float run = vDepth * 1.05 + 2.2 * (a.z - 0.5), ph = fract(run * 0.30 + uTime * 0.115), line = smoothstep(0.30, 0.02, ph) * smoothstep(0.0, 0.03, ph), near = smoothstep(7.5, 1.5, vDepth);
      white = max(white, near * (line * (0.75 + 0.5 * fine) + 0.42 * lace * smoothstep(0.95, 0.25, ph)) * mix(1.0, 0.75, smoothstep(0.5, 0.0, vDepth)));
      white = max(white, smoothstep(0.42, 0.10, vDepth + 0.35 * (b.z - 0.5)) * (0.55 + 0.45 * lace));
    } else if (uBay > 0.5) white = max(white, 0.7 * lace * smoothstep(0.7, 0.05, vDepth + 0.3 * sin(uTime * 0.6 + a.z * 6.0)));
    white = clamp(white, 0.0, 1.0); vec3 froth = uWhite * (0.62 + 0.46 * fine) * (0.80 + 0.30 * n.y); col = mix(col, froth, white * 0.94);
    gl_FragColor = vec4(air(col, rd, d), 1.0);
  }`;

export function buildSea(stage: Stage, still: boolean) {
  const phone = stage.tier === 'phone', col = () => ({ value: new THREE.Color() }), F = 20;   // F: the moment a still picture shows
  const frame = new THREE.Group(); frame.name = 'The sea’s own frame'; frame.matrixAutoUpdate = false; stage.scene.add(frame);
  const u: Record<string, THREE.IUniform> = { tR: { value: rippleTile(phone ? 160 : 256) }, uTime: { value: 0 }, uDrift: { value: 0 }, uFogD: { value: 0 }, uWave: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(20, 0, 0, 0)) }, uFog: col(), uFogWarm: col(), uFogDir: { value: new THREE.Vector3(0, 0, 1) }, uBay: { value: 0 }, uLevel: { value: 0 }, uRough: { value: 1 }, uFoamy: { value: 0 }, uDry: { value: 1 }, uTall: { value: 1 }, uWind: { value: 0 }, uDeep: col(), uBody: col(), uTop: col(), uSky: col(), uHigh: col(), uSun: col(), uWhite: col(), uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSea: { value: new THREE.Matrix3() } };
  // rings of water, close by the ship and far out at the horizon
  const turn = phone ? 132 : 220, rings: number[] = []; { let r = 1.5, s = phone ? 1.35 : 0.85; while (r < 5200) { rings.push(r); s = Math.max(s, r * (phone ? 0.052 : 0.032)) * (r > 380 ? 1.35 : 1); r += s; } rings.push(5200); }
  const n = rings.length, pos = new Float32Array(n * (turn + 1) * 3), cell = new Float32Array(n * (turn + 1)), bedA = new Float32Array(cell.length), bedB = new Float32Array(cell.length), idx: number[] = [];
  rings.forEach((r, i) => { for (let j = 0; j <= turn; j++) { const a = j / turn * 2 * Math.PI, k = i * (turn + 1) + j, x = r * Math.cos(a) * (1 + 0.55 * Math.exp(-r / 26)), z = r * Math.sin(a); pos.set([x, 0, z], k * 3); cell[k] = Math.max((rings[i + 1] ?? r * 1.3) - r, r * 2 * Math.PI / turn); bedA[k] = r < 2500 ? crete(x, z) : -20; bedB[k] = r < 900 ? malta(x, z) : x > shoreGuess(z) ? 5 : -14; if (i && j) { const p = k - turn - 2, q = k - turn - 1, s = k - 1; idx.push(p, q, s, q, k, s); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('cell', new THREE.BufferAttribute(cell, 1)); g.setAttribute('bedA', new THREE.BufferAttribute(bedA, 1)); g.setAttribute('bedB', new THREE.BufferAttribute(bedB, 1)); g.setIndex(idx);
  const flags = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true };
  const water = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'Sea', uniforms: u, vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: false, toneMapped: false, side: THREE.DoubleSide, defines: phone ? { LEAN: 1 } : {} })); water.name = 'The sea'; water.frustumCulled = false; water.userData = { ...flags }; frame.add(water);

  // spray thrown up where the waves strike her, and torn from the crests; it is the ship's, so it stands in her frame
  const SPRAY = phone ? 150 : 340, plane = new THREE.PlaneGeometry(1, 1), instanced = (count: number, size: number, fill: (i: number) => number[]) => { const q = new THREE.InstancedBufferGeometry(), A = new Float32Array(count * size); q.index = plane.index; q.setAttribute('position', plane.attributes.position!); q.setAttribute('uv', plane.attributes.uv!); q.instanceCount = count; for (let i = 0; i < count; i++) A.set(fill(i), i * size); q.setAttribute('iA', new THREE.InstancedBufferAttribute(A, size)); return q; };
  const force = { value: 0 }, burst = { value: new THREE.Vector4() };
  const spray = new THREE.Mesh(instanced(SPRAY, 4, (i) => { const g = i % 14, c = g % 3 === 0 ? 17.5 + 2 * rnd(g, 81) : -19 + 35 * rnd(g, 82), s = g % 2 ? 1 : -1, r = rnd(i, 86) - rnd(i, 87); return [c + 1.9 * r, s, (rnd(g, 83) + 0.055 * rnd(i, 88)) % 1, rnd(i, 84) * (1 - 0.5 * Math.abs(r))]; }), new THREE.ShaderMaterial({ name: 'Spray', transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...u, uForce: force, uBurst: burst, uMove: { value: frame.matrix } }, vertexShader: /* glsl */`${COMMON}
    attribute vec4 iA; uniform float uForce, uLevel; uniform vec4 uBurst; uniform mat4 uMove; varying vec2 vUv; varying float vA, vS; varying vec3 vW;
    void main(){ float per = 3.6, k = floor(uTime / per + iA.z), age = fract(uTime / per + iA.z), life = age * per; vS = fract(iA.x * 3.7 + iA.w * 7.0) * 5.0 + k * 0.37; bool stern = uBurst.w > 0.5; float x = stern ? -8.0 - 9.0 * abs(iA.w) : iA.x; float hb = 6.1 * pow(max(1.0 - pow(min(abs(x) / 18.6, 1.0), 2.8), 0.0), 0.8);
      vec3 p = vec3(x, 0.0, iA.y * (hb + 0.25));
      // it rises from where the water stands at her side at this moment
      { float h = uLevel; vec2 P = p.xz + vec2(uDrift * uTime, 0.0); for (int i = 0; i < 3; i++) { vec4 w = uWave[i]; float q = 6.28318 / w.x; h += w.y * cos(q * dot(vec2(cos(w.z), sin(w.z)), P) - sqrt(9.81 * q) * uTime + float(i) * 1.9); } p.y = (uMove * vec4(p.x, h, p.z, 1.0)).y - 0.2; }
      float up = (3.2 + 4.6 * iA.w) * (0.55 + 0.45 * uForce); p.y += up * life - 3.6 * life * life; p.x += 2.4 * life; p.z += (iA.y * 1.3 * (1.0 - 0.6 * life) + 1.7 * life);
      float size = (0.45 + 1.25 * life) * (0.6 + 0.8 * iA.w), near = distance(p, cameraPosition); vA = smoothstep(0.0, 0.05, life) * smoothstep(1.9, 0.5, life) * uForce * smoothstep(1.4, 6.0, near); vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += position.xy * size * vec2(1.05, 1.9); vUv = uv; vW = p; gl_Position = projectionMatrix * mv; { vec4 fore = projectionMatrix * vec4(mv.xy, mv.z + 0.8 * size, 1.0); gl_Position.z = fore.z / fore.w * gl_Position.w; } if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`, fragmentShader: /* glsl */`${COMMON}
    uniform sampler2D tR; uniform vec3 uWhite; varying vec2 vUv; varying float vA, vS; varying vec3 vW;
    void main(){ vec2 c = vUv * 2.0 - 1.0; float edge = texture2D(tR, vUv * 0.35 + vS).z - 0.5, fine = texture2D(tR, vUv * vec2(2.6, 0.9) + vS * 2.3).z, wisp = texture2D(tR, vUv * vec2(6.5, 2.1) + vS * 3.1).z, in_ = max(1.0 - dot(c, c), 0.0);
      // a veil of drops, thickest in the middle and never pierced: no hole in it may look like anything
      float a = in_ * in_ * smoothstep(-0.62, 0.45, edge * 1.5 + 0.55 * (fine - 0.5) + 0.75 * (in_ - 0.75)) * (0.40 + 0.50 * fine + 0.55 * wisp) * vA * 0.40; if (a < 0.006) discard; float d = length(vW - cameraPosition); gl_FragColor = vec4(air(uWhite * 1.05, (vW - cameraPosition) / d, d), a); }` }));
  spray.name = 'Spray'; spray.frustumCulled = false; spray.renderOrder = 4; spray.userData = { ...flags }; stage.scene.add(spray);

  // rain: thin and slanting with the wind, never a curtain before the eye
  const falls = { value: 0 }, eye = { value: new THREE.Vector3() }, RAIN = phone ? 260 : 620;
  const rain = new THREE.Mesh(instanced(RAIN, 4, (i) => [rnd(i, 91), rnd(i, 92), rnd(i, 93), rnd(i, 94)]), new THREE.ShaderMaterial({ name: 'Rain', transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...u, uRain: falls, uEye: eye }, vertexShader: /* glsl */`
    attribute vec4 iA; uniform float uTime, uRain; uniform vec3 uEye; varying float vA; varying vec2 vUv;
    void main(){ vec3 box = vec3(26.0, 15.0, 26.0), dir = normalize(vec3(0.42, -1.0, 0.13)), p = iA.xyz * box + dir * uTime * (13.0 + 4.0 * iA.w); p = mod(p - uEye + box * 0.5, box) - box * 0.5 + uEye; float near = distance(p, uEye);
      vec3 side = normalize(cross(dir, p - uEye)); vec3 q = p + dir * position.y * (0.42 + 0.3 * iA.w) + side * position.x * max(0.0045, near * 0.0011); vA = uRain * smoothstep(1.5, 5.0, near) * smoothstep(13.0, 8.0, near) * step(iA.w, 0.35 + 0.65 * uRain); vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`, fragmentShader: 'uniform vec3 uSky; varying float vA; varying vec2 vUv; void main(){ float a = vA * 0.30 * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y); if (a < 0.004) discard; gl_FragColor = vec4(uSky * 1.5, a); }' }));
  rain.name = 'Rain'; rain.frustumCulled = false; rain.renderOrder = 5; rain.userData = { ...flags }; stage.scene.add(rain);

  let now: Sea = SEAS.harbour, state: WalkState = 'harbour', time = 0;
  const M = new THREE.Matrix4(), I = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), was = { pitch: 0 };
  const high = (x: number, z: number) => swell(now.waves, x, z, time, now.drift);
  /** how the ship lies in the sea at this moment: up and down, bow and stern, side and side */
  function motion() {
    if (!now.roll) { M.identity(); return { heave: 0, pitch: 0, roll: 0 }; }
    let y = 0, px = 0, rz = 0; for (const x of [-15, -8, 0, 8, 15]) for (const z of [-4.5, 0, 4.5]) { const h = high(x, z); y += h / 15; px += h * x / (3 * 578); rz += h * z / (10 * 20.25); }
    const k = now.roll, pitch = Math.atan(px) * k * 0.95, roll = Math.atan(rz) * k * 0.62; E.set(-roll, 0, pitch, 'YXZ'); M.compose(P.set(0, y * 0.93, 0), Q.setFromEuler(E), ONE); return { heave: y, pitch, roll };
  }
  function step(dt: number, t: number) {
    time = still ? F : t; const m = motion(); I.copy(M).invert(); frame.matrix.copy(I); frame.matrixWorldNeedsUpdate = true; (u.uSea!.value as THREE.Matrix3).setFromMatrix4(I);
    u.uTime!.value = time; u.uFogD!.value = stage.fog.density * 0.55; const sun = stage.cascades.sun; (u.uFog!.value as THREE.Color).copy(stage.sky.horizonCool); (u.uFogWarm!.value as THREE.Color).copy(stage.sky.horizonWarm); (u.uFogDir!.value as THREE.Vector3).copy(sun.position).sub(sun.target.position).normalize();
    stage.sky.dome.quaternion.setFromRotationMatrix(I);
    const down = dt > 0 ? Math.max(0, (was.pitch - m.pitch) / dt) : 0; was.pitch = m.pitch; const want = now.foam < 0.2 ? 0 : state === 'beach' ? 0.85 : Math.min(1, 0.22 * now.foam + down * 9); force.value += (want - force.value) * (still ? 1 : 1 - Math.exp(-dt * (want > force.value ? 5 : 1.2))); spray.visible = force.value > 0.02;
    rain.visible = falls.value > 0.02 && !hold; stage.camera.getWorldPosition(eye.value);
  }
  let hold = false;
  return {
    frame, water, uniforms: u, high: (x: number, z: number) => high(x, z) + LEVEL[state], step,
    /** where the eye goes that stands still in the sea while the ship moves: the world's place of a place in the sea */
    get lean() { return I; },
    /** below deck no rain falls */
    shelter(v: boolean) { hold = v; },
    set(s: WalkState) {
      state = s; now = SEAS[s]; force.value = now.foam < 0.2 ? 0 : 0.3 * now.foam; const W = u.uWave!.value as THREE.Vector4[]; let tall = 0; now.waves.forEach(([l, a, d, q], i) => { W[i]!.set(l, a, d * Math.PI / 180, q); tall += a; });
      u.uTall!.value = Math.max(tall * 0.72, 0.05); u.uDrift!.value = now.drift; u.uRough!.value = now.rough; u.uFoamy!.value = now.foam; u.uWind!.value = s === 'storm' || s === 'cables' ? 1 : 0.4; u.uBay!.value = s === 'harbour' ? 1 : s === 'beach' ? 2 : 0; u.uLevel!.value = LEVEL[s]; u.uDry!.value = s === 'beach' ? 0 : 1; falls.value = now.rain; burst.value.w = s === 'beach' ? 1 : 0;
      for (const [k, c] of [['uDeep', now.deep], ['uBody', now.body], ['uTop', now.top], ['uSky', now.sky], ['uHigh', now.high], ['uSun', now.sun], ['uWhite', now.white]] as const) (u[k]!.value as THREE.Color).setRGB(...c);
      const [az, el] = now.from.map((q) => q * Math.PI / 180) as [number, number]; (u.uSunDir!.value as THREE.Vector3).set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    },
  };
}
const shoreGuess = (z: number) => 76 - Math.max(0, Math.abs(z) - 150) * 1.35;

