// The water of the crossing: the sea out to the horizon, and the two walls it stood in (Ex 14:22, 29; 15:8). Nothing is loaded: one small tile
// of ripples, with the net of light that such ripples throw into water, is worked out here and read at several sizes. Nothing in the water is a
// figure: ripples, light and foam only. What light there is comes from the walk's own hour (crossing-states.ts): fire, moon or sun.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { DEEP, ground, HALF, halfWidth, heaped, LIE, N, offshore, rnd } from './crossing-plan.ts';
import type { Hour } from './crossing-states.ts';

/** Slope in red and green, height in blue, and in alpha the light that has gone through those ripples and fallen on something below. */
function rippleTile(size: number): THREE.DataTexture {
  const H = new Float32Array(size * size), X = new Float32Array(size * size), Y = new Float32Array(size * size), W = 2 * Math.PI / size;
  for (let i = 0; i < 84; i++) {
    const long = 1 + 25 * rnd(i, 1) ** 1.9, turn = rnd(i, 2) * 6.283, kx = Math.round(Math.cos(turn) * long), ky = Math.round(Math.sin(turn) * long); if (!kx && !ky) continue;
    const k = Math.hypot(kx, ky), a = k ** -1.42, p0 = rnd(i, 3) * 6.283, cx = Math.cos(kx * W), sx = Math.sin(kx * W);
    for (let y = 0, n = 0; y < size; y++) { let c = Math.cos(p0 + ky * W * y), s = Math.sin(p0 + ky * W * y); for (let x = 0; x < size; x++, n++) { H[n]! += a * s; X[n]! += a * kx * c; Y[n]! += a * ky * c; const q = c * cx - s * sx; s = s * cx + c * sx; c = q; } }
  }
  const rms = (A: Float32Array) => { let s = 0; for (const v of A) s += v * v; return Math.sqrt(s / A.length); }, sh = rms(H), sg = Math.max(rms(X), rms(Y));
  // light: every spot of the surface sends its light where its own slope bends it
  const L = new Float32Array(size * size), reach = size * 0.030 / sg, wrap = (v: number) => ((v % size) + size) % size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const n = y * size + x, u = wrap(x - X[n]! * reach), v = wrap(y - Y[n]! * reach), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, i1 = (i + 1) % size, j1 = (j + 1) % size; L[j * size + i]! += (1 - f) * (1 - g); L[j * size + i1]! += f * (1 - g); L[j1 * size + i]! += (1 - f) * g; L[j1 * size + i1]! += f * g; }
  const d = new Uint8Array(size * size * 4), to = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = y * size + x; let l = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) l += L[((y + b + size) % size) * size + (x + a + size) % size]! * (a || b ? 0.09 : 0.28);
    d[n * 4] = to(127.5 + 127.5 * X[n]! / sg / 3.2); d[n * 4 + 1] = to(127.5 + 127.5 * Y[n]! / sg / 3.2); d[n * 4 + 2] = to(127.5 + 127.5 * H[n]! / sh / 3); d[n * 4 + 3] = to(255 * Math.min(1, l / 4));
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const GLSL = /* glsl */`
  uniform sampler2D tR; uniform float uTime, uFire, uFogD; uniform vec3 uDeep, uBody, uTop, uSky, uHigh, uSun, uSunDir, uFirePos, uFog, uFogWarm, uFogDir, uSand, uFoam;
  varying vec3 vW;
  const mat2 TA = mat2(0.819, 0.574, -0.574, 0.819), TB = mat2(0.292, -0.956, 0.956, 0.292), TC = mat2(-0.643, 0.766, -0.766, -0.643);
  // one reading of the ripples, turned so that the tile does not show: slope (in the asker's own axes), height, light
  vec4 rip(vec2 p, float size, mat2 T, vec2 go){ vec4 s = texture2D(tR, T * p / size + go * uTime); return vec4((s.xy * 2.0 - 1.0) * T, s.z, s.w * 4.0); }
  vec3 air(vec3 c, vec3 rd, float d){ return mix(c, mix(uFog, uFogWarm, pow(max(dot(rd, uFogDir), 0.0), 4.0)), 1.0 - exp(-d * uFogD)); }
  vec3 skyAt(vec3 r){ return mix(uSky, uHigh, pow(clamp(r.y, 0.0, 1.0), 0.5)); }
  const vec3 FLAME = vec3(1.0, 0.43, 0.13);
  // the fire of the pillar seen in rippled water: a small bright heart in a wide soft one
  vec3 fireIn(vec3 r, vec3 w){ vec3 F = uFirePos - w; float fd = length(F), s = max(dot(r, F / fd), 0.0); return FLAME * uFire * (pow(s, 150.0) * 0.6 + pow(s, 26.0) * 0.11 + pow(s, 6.0) * 0.004) / (1.0 + fd * fd / 90000.0); }
  vec3 sunIn(vec3 r){ float s = max(dot(r, uSunDir), 0.0); return uSun * (pow(s, 420.0) * 1.7 + pow(s, 48.0) * 0.10 + pow(s, 9.0) * 0.03); }
  float streak = 1.0; vec3 tilt = vec3(0.0);   // how the heap leans, where the water is heaped
  // the level sea from above: depth is that of the bottom under it
  vec3 level(vec3 w, vec3 rd, float depth, float froth){
    vec2 p = w.xz; vec4 a = rip(p, 61.0, TA, vec2(0.004, 0.009)), b = rip(p, 17.0, TB, vec2(-0.012, 0.016)), c = rip(p, 4.7, TC, vec2(0.031, -0.022));
    vec2 g = a.xy * 0.075 + b.xy * 0.085 + c.xy * 0.075; vec3 n = normalize(vec3(-g.x, 1.0, -g.y) + tilt);
    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0); vec3 r = reflect(rd, n); r.y = abs(r.y);
    // seen low, a rough sea turns to the eye those slopes that lean toward it: they mirror higher sky and let more of the water through
    float over = smoothstep(0.02, 0.35, -rd.y); r.y += mix(0.30, 0.05, over); r = normalize(r); fres *= mix(0.55, 1.0, over);
    float patch_ = rip(p, 420.0, TB, vec2(0.0008)).z;
    vec3 under = mix(uSand * (0.55 + 0.35 * b.w) * vec3(0.62, 0.92, 0.86), uTop * 0.75, smoothstep(0.0, 1.5, depth)); under = mix(under, uBody, smoothstep(0.9, 5.0, depth)); under = mix(under, uDeep, smoothstep(4.0, 15.0, depth) * 0.85);
    vec3 col = mix(under, skyAt(r) * mix(0.80, 1.12, patch_), clamp(fres, 0.0, 1.0)) + sunIn(r) + fireIn(r, w) * 0.8;
    // the edge on the sand: lace that comes and goes
    float lap = 0.10 + 0.10 * sin(uTime * 0.55 + 7.0 * rip(p, 90.0, TA, vec2(0.0)).z), e = smoothstep(lap + 0.36, lap, depth) * smoothstep(-0.12, 0.02, depth);
    float lace = 1.0 - smoothstep(0.10, 0.34, abs(rip(p, 5.5, TB, vec2(0.012, -0.008)).z - 0.5) + 0.35 * abs(c.z - 0.5));
    // the white water that has lain down: torn thin, finer than the lace on the sand, and going out by degrees
    float torn = smoothstep(0.30, 0.62, 0.30 * rip(p, 9.7, TC, vec2(-0.008, 0.006)).z + 0.26 * rip(p, 3.7, TA, vec2(-0.02, 0.014)).z + 0.18 * rip(p, 1.3, TB, vec2(0.03, 0.02)).z + 0.26 * rip(p, 27.0, TB, vec2(0.002)).z);
    // it is lit as it lies, runs down the lean of the heap in streaks, and the hollows between keep their shade
    vec2 fall = normalize(tilt.xz + 1e-4); float run = rip(vec2(dot(p, fall) * 0.30, dot(p, vec2(-fall.y, fall.x))), 4.3, TA, vec2(0.02, 0.0)).z, lean = min(length(tilt), 1.0);
    float lit = mix(1.0, 0.42 + 0.50 * max(dot(n, normalize(uSunDir + vec3(0.0, 0.5, 0.0))), 0.0) + 0.45 * b.z, step(0.01, froth));
    return mix(col, uFoam * lit, clamp(max(e * mix(lace, 1.0, 0.25 * e), froth * froth * mix(0.35 + 1.5 * torn, 2.4 * smoothstep(0.36, 0.66, 0.6 * run + 0.4 * torn), 0.75 * lean * streak)), 0.0, 1.0));
  }
`;

export function buildWater(stage: Stage, still: boolean) {
  const phone = stage.tier === 'phone', col = () => ({ value: new THREE.Color() });
  const uniforms: Record<string, THREE.IUniform> = { tR: { value: rippleTile(phone ? 192 : 256) }, uTime: { value: 0 }, uFire: { value: 0 }, uFogD: { value: 0 }, uDeep: col(), uBody: col(), uTop: col(), uSky: col(), uHigh: col(), uSun: col(), uSand: col(), uFoam: col(), uFog: col(), uFogWarm: col(), uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uFirePos: { value: new THREE.Vector3() }, uFogDir: { value: new THREE.Vector3(0, 1, 0) } };
  const material = (name: string, vertexShader: string, fragmentShader: string) => new THREE.ShaderMaterial({ name, uniforms, vertexShader, fragmentShader: GLSL + fragmentShader, fog: false, toneMapped: false, side: THREE.DoubleSide, defines: phone ? { LEAN: 1 } : {} });

  const surface = material('Sea', 'attribute float depth; varying vec3 vW; varying float vDepth; void main(){ vW = position; vDepth = depth; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    'varying float vDepth; void main(){ vec3 to = vW - cameraPosition; float d = length(to); vec3 rd = to / d; gl_FragColor = vec4(air(level(vW, rd, vDepth, 0.0), rd, d), 1.0); }');

  // `up`: 0 at the foot, 1 at the lip, to 2 where the heap has lain down to the sea's own level
  const wall = material('Wall of water', /* glsl */`
    attribute float up, deep; attribute vec2 span; varying vec3 vW, vN; varying float vUp, vDeep; varying vec2 vSpan; uniform float uTime;
    void main(){ vUp = up; vDeep = deep; vSpan = span; vN = normal; vec3 p = position; float k = smoothstep(0.0, 0.3, up) * (1.0 - smoothstep(1.3, 1.9, up)) * clamp((span.y - span.x - 0.5) * 0.2, 0.0, 1.0);
      p.z += sign(p.z) * k * (0.17 * sin(p.x * 0.41 + uTime * 0.7 + p.y * 0.62) + 0.09 * sin(p.x * 1.07 - uTime * 1.1 + p.y * 0.9)); p.y += k * step(0.95, up) * (0.16 * sin(p.x * 0.7 + uTime * 0.9) + 0.10 * sin(p.x * 1.9 - uTime * 1.3 + p.z));
      vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, /* glsl */`
    varying vec3 vN; varying float vUp, vDeep; varying vec2 vSpan;
    void main(){
      vec3 to = vW - cameraPosition; float d = length(to); vec3 rd = to / d, Nw = normalize(vN);
      float lie = smoothstep(0.97, 1.05, vUp), foot = vSpan.x, lip = vSpan.y, tall = max(lip - foot, 0.1), low = 1.0 - smoothstep(0.35, 1.9, tall), below = clamp(lip - vW.y, 0.0, 30.0); vec3 c = vec3(0.0);
      lie = max(lie, low);   // where the wall is hardly a wall any more it is the lapping edge of the sea
      if (lie < 1.0) {
        // the face: long folds and small ripples that sink down it, all of them water's own shapes
        vec2 q = vec2(vW.x, vW.y * 0.74); vec4 a = rip(q, 15.0, TA, vec2(0.0035, 0.0150)), b = rip(q, 5.1, TB, vec2(-0.026, 0.030)), e = rip(q, 1.75, TC, vec2(0.050, 0.10));
        vec2 s = a.xy * 0.085 + b.xy * 0.095 + e.xy * 0.070; vec3 n = normalize(Nw - vec3(s.x, s.y, 0.0)); if (dot(n, -rd) < 0.02) n = normalize(n - rd * (dot(n, rd) + 0.02));
        // light comes into it from above and dies on the way down
        float day = exp(-below * 0.155); c = mix(uDeep, uBody, day) + uTop * 0.55 * exp(-below * 0.33);
        // and stands in it at several depths: the net of light, sliding over itself as one walks past
        vec3 ri = refract(rd, normalize(Nw * 1.5 + n), 0.752); float in_ = max(-dot(ri, Nw), 0.34); vec2 slip = vec2(ri.x, ri.y * 0.74) / in_;
        vec2 q1 = q + slip * 0.9, q2 = q + slip * 3.2; float y1 = below - ri.y / in_ * 0.9, y2 = below - ri.y / in_ * 3.2;
        float w1 = min(rip(q1, 7.5, TB, vec2(0.010, -0.007)).w, rip(q1, 9.1, TA, vec2(-0.009, 0.006)).w), w2 = min(rip(q2, 12.0, TC, vec2(0.006, 0.005)).w, rip(q2, 15.0, TB, vec2(-0.005, 0.004)).w);
        c += uTop * (0.95 * max(w1 - 0.55, 0.0) * exp(-max(y1, 0.0) * 0.26) + 0.60 * max(w2 - 0.55, 0.0) * exp(-max(y2, 0.0) * 0.20)) + uBody * 0.55 * (w2 - 0.8) * day;
        #ifndef LEAN
          vec2 q3 = q + slip * 8.0; c += uBody * 0.9 * (rip(q3, 26.0, TA, vec2(0.003, 0.002)).w - 0.9) * day;
        #endif
        // light behind it: near the lip the water itself is bright where the sun or the moon stands beyond
        c += uSun * uTop * 2.4 * pow(max(dot(ri, uSunDir), 0.0), 3.0) * exp(-below * 0.24) * (0.6 + 0.4 * w1);
        c += uFire * vec3(0.016, 0.030, 0.016) * pow(max(dot(ri, normalize(uFirePos - vW)), 0.0), 3.0) * (0.10 + 0.90 * day);
        // what it mirrors: the other wall, the sand below, or over the other lip the sky
        float fres = 0.024 + 0.976 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0); vec3 r = reflect(rd, n); float hit = vW.y + r.y / max(abs(r.z), 0.05) * 25.0;
        vec3 far_ = mix(uDeep, uBody, exp(-max(lip - hit, 0.0) * 0.155)) + uTop * 0.4 * exp(-max(lip - hit, 0.0) * 0.33); vec3 seen = mix(far_, skyAt(r), smoothstep(-1.5, 2.5, hit - lip)); seen = mix(seen, uSand, smoothstep(1.0, -3.0, hit - foot) * 0.42);
        c = mix(c, seen, clamp(fres, 0.0, 1.0) * 0.82); c += (sunIn(r) * smoothstep(-2.0, 3.0, hit - lip) + fireIn(r, vW));
        // white water: broken at the lip, in a lace that thins as it sinks, and boiling where it stands on the sand
        float lace = 1.0 - smoothstep(0.07, 0.34, abs(b.z - 0.5) + 0.5 * abs(e.z - 0.5)), h = vW.y - foot, fine = rip(vec2(vW.x, vW.y + uTime * 0.5), 1.1, TA, vec2(0.05, 0.02)).z;
        float crest = smoothstep(1.5 + 1.6 * (a.z - 0.5), 0.15, below), veil = lace * exp(-below * 0.42) * smoothstep(0.42, 0.66, a.z);
        float boil = smoothstep(1.55, 0.10, h + 2.4 * (b.z - 0.5) + 1.0 * (fine - 0.5)), white = clamp(crest * mix(lace, 1.0, 0.45) + 0.7 * veil + boil * mix(0.55 + 0.7 * (fine - 0.3), 1.0, smoothstep(0.7, 0.0, h)), 0.0, 1.0);
        vec3 F = normalize(uFirePos - vW), froth = uFoam * (0.55 + 0.75 * fine) * (0.80 + 0.35 * max(dot(n, uSunDir), 0.0)) + FLAME * uFire * 0.16 * (0.3 + 0.9 * max(dot(n, F), 0.0));
        c = mix(c, froth, white * 0.92);
      }
      if (lie > 0.0) { streak = smoothstep(1.6, 4.2, lip); tilt = vec3(Nw.x, 0.0, Nw.z) / max(abs(Nw.y), 0.35) * smoothstep(1.7, 1.1, vUp) * mix(0.55, 1.0, streak); }
      if (lie > 0.0) c = mix(c, level(vW, rd, vDeep + max(vW.y, 0.0) * 1.5, 0.82 * smoothstep(1.42, 1.03, vUp)), lie);
      gl_FragColor = vec4(air(c, rd, d), 1.0);
    }`);

  const lines = (a: number, b: number, fine: number, end: [number, number], grow: number) => { const out: number[] = []; for (let v = a; v <= b + 1e-6; v += fine) out.push(v); for (let v = b, s = fine; v < end[1];) { s *= grow; v = Math.min(end[1], v + s); out.push(v); } for (let v = a, s = fine; v > end[0];) { s *= grow; v = Math.max(end[0], v - s); out.unshift(v); } return out; };
  const grid = (nx: number, rows: number, at: (i: number, j: number) => readonly [number, number, number]) => {
    const pos = new Float32Array(nx * rows * 3), idx: number[] = []; for (let i = 0; i < nx; i++) for (let j = 0; j < rows; j++) { pos.set(at(i, j), (i * rows + j) * 3); if (i && j) { const a = (i - 1) * rows + j - 1; idx.push(a, a + 1, a + rows, a + 1, a + rows + 1, a + rows); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => { const o = new THREE.Mesh(g, m); o.name = name; o.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; o.castShadow = o.receiveShadow = false; g.computeBoundingSphere(); return o; };
  const step = phone ? 4.5 : 3, xs = lines(-HALF - 24, HALF + 24, step, [-1100, 2400], 1.32), out = lines(0, 40, step * 1.4, [0, 7200], 1.36);
  /** level water from `from(x)` outward on one side; what lies wholly under dry land is left out */
  const spread = (from: (x: number) => number, side: number) => {
    const g = grid(xs.length, out.length, (i, j) => [xs[i]!, 0, side * (from(xs[i]!) + out[j]!)]), p = g.attributes.position!, depth = new Float32Array(p.count), kept: number[] = [], idx = g.index!;
    for (let i = 0; i < p.count; i++) { const d = offshore(p.getX(i), p.getZ(i)); depth[i] = d > 90 ? DEEP : -ground(p.getX(i), p.getZ(i)); }
    for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2); if (Math.max(depth[a]!, depth[b]!, depth[c]!) > -1.2) kept.push(a, b, c); }
    g.setAttribute('depth', new THREE.BufferAttribute(depth, 1)); g.setIndex(kept); return g;
  };
  const open = new THREE.Group(), whole = new THREE.Group(); open.name = 'The sea divided (14:21–22)'; whole.name = 'The sea whole (14:9, 27)';
  const ends = phone ? 1.1 : 0.6, wx = [...lines(-HALF - 12, -HALF + 34, ends, [-HALF - 12, -HALF + 34], 2), ...lines(-HALF + 34 + (phone ? 2.4 : 1.5), HALF - 34, phone ? 2.4 : 1.5, [-HALF + 36, HALF - 34], 2), ...lines(HALF - 34 + ends, HALF + 12, ends, [HALF - 33, HALF + 12], 2)], face = phone ? 13 : 22, lay = 9;
  for (const side of [-1, 1]) {
    open.add(mesh(spread((x) => halfWidth(x) + LIE, side), surface, 'Sea')); whole.add(mesh(spread(() => 0, side), surface, 'Sea'));
    const up = new Float32Array(wx.length * (face + lay)), span = new Float32Array(up.length * 2), deep = new Float32Array(up.length).fill(9);
    // the face is upright with deep slow folds; it bellies out a little low down and draws back at the lip
    const fold = (x: number, y: number) => 1.25 * N(x / 9.5, y / 9 + side * 7, 71) + 0.55 * N(x / 3.9, y / 4.4 + side * 3, 73);
    const g = grid(wx.length, face + lay, (i, j) => {
      const x = wx[i]!, n = i * (face + lay) + j, hw = halfWidth(x), d = offshore(x, side * hw), bed = ground(x, side * hw) - 0.25, lip = d > 0 ? heaped(x) : 0, H = Math.max(lip - bed, 0.01), big = Math.min(1, H / 7);
      const top = hw + big * (0.9 + fold(x, lip)); span[n * 2] = bed + 0.25; span[n * 2 + 1] = lip;
      if (j < face) { const u = j / (face - 1), y = bed + H * u; up[n] = u; return [x, y, side * (hw + big * (-0.55 * Math.sin(u * Math.PI) + 0.9 * u ** 3 + fold(x, y) * Math.min(1, u * 3.5)))]; }
      const u = (j - face + 1) / lay; up[n] = 1 + u;
      const z = side * (top + (hw + LIE + 1.5 - top) * u ** 1.5); deep[n] = -ground(x, z);
      // toward the beach the heap comes down with the water under it: never steeper than a low bank, and nothing at the water's edge
      const h = lip * (1 - u) ** 1.5 * (1 + 0.10 * N(x / 11, u * 5, 75)), bank = Math.max(0, offshore(x, z)) * 0.21, soft = 0.5, k = Math.max(0, soft - Math.abs(h - bank)) / soft;
      return [x, Math.max(0, Math.min(h, bank) - k * k * soft * 0.25), z];
    });
    g.setAttribute('up', new THREE.BufferAttribute(up, 1)); g.setAttribute('span', new THREE.BufferAttribute(span, 2)); g.setAttribute('deep', new THREE.BufferAttribute(deep, 1)); g.computeVertexNormals();
    const n = g.attributes.normal!; for (let i = 0; i < n.count; i++) if (up[i]! <= 1 ? n.getZ(i) * side > 0 : n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    open.add(mesh(g, wall, side < 0 ? 'Wall of water, on the left (14:22)' : 'Wall of water, on the right (14:22)'));
  }

  // spray: torn from the lips by the east wind and carried west, and standing low where the water meets the sand
  const n = phone ? 150 : 340, geo = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1), A = new Float32Array(n * 4), B = new Float32Array(n * 2); geo.index = plane.index; geo.setAttribute('position', plane.attributes.position!); geo.setAttribute('uv', plane.attributes.uv!); geo.instanceCount = n;
  for (let i = 0; i < n; i++) { const low = i % 5 < 2, side = i % 2 ? 1 : -1, x = (rnd(i, 1) * 2 - 1) * (HALF - 12), hw = halfWidth(x); A.set([x, low ? ground(x, side * hw) + 0.5 : heaped(x) + 0.2, side * (hw + (low ? -0.7 : 0.9)), low ? 2.4 + 2.0 * rnd(i, 2) : 1.6 + 2.0 * rnd(i, 2)], i * 4); B.set([rnd(i, 3), low ? 0 : 1], i * 2); }
  geo.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); geo.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 2));
  const spray = new THREE.Mesh(geo, new THREE.ShaderMaterial({ name: 'Spray', uniforms, transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: /* glsl */`
      attribute vec4 iA; attribute vec2 iB; uniform float uTime; varying vec2 vUv; varying float vA; varying vec3 vW; varying float vS;
      void main(){ float age = fract(uTime * mix(0.16, 0.30, iB.y) + iB.x), s = sign(iA.z); vec3 p = iA.xyz; vS = iB.x * 9.0;
        p.x -= age * mix(1.6, 7.5, iB.y); p.y += mix(0.5 * age, 0.75 * age - 2.2 * age * age - 0.35, iB.y); p.z -= s * age * mix(0.9, 1.5, iB.y);
        float size = iA.w * (0.45 + 0.9 * age), near = distance(p, cameraPosition); vA = smoothstep(0.0, 0.15, age) * (1.0 - age) * mix(0.20, 0.10, iB.y) * smoothstep(2.0, 9.0, near) * mix(1.0, smoothstep(70.0, 26.0, near), iB.y);
        vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += position.xy * size * vec2(mix(1.5, 2.6, iB.y), mix(0.75, 0.55, iB.y)); vW = p; vUv = uv; gl_Position = projectionMatrix * mv; }`, fragmentShader: `${GLSL}
      varying vec2 vUv; varying float vA; varying float vS;
      void main(){ vec2 c = vUv * 2.0 - 1.0; float n = texture2D(tR, vUv * 0.16 + vS).z * 0.6 + texture2D(tR, vUv * 0.47 + vS * 1.7).z * 0.4, s_ = texture2D(tR, vec2(vUv.x * 0.10, vUv.y * 0.30) + vS * 2.3).z, a = smoothstep(1.0, 0.1, length(c) + 0.9 * (n - 0.42)) * smoothstep(0.34, 0.66, s_) * 1.5 * vA; if (a < 0.004) discard;
        float d = length(vW - cameraPosition); vec3 rd = (vW - cameraPosition) / d; gl_FragColor = vec4(air(uFoam * 1.05 + FLAME * uFire * 0.10 + uSun * 0.10 * pow(max(dot(rd, uSunDir), 0.0), 6.0), rd, d), a); }` }));
  spray.name = 'Spray'; spray.frustumCulled = false; spray.renderOrder = 4; spray.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; open.add(spray);

  stage.scene.add(open, whole);
  stage.onFrame((_dt, t) => {
    const u = uniforms, sun = stage.cascades.sun; u.uTime!.value = still ? 20 : t; u.uFogD!.value = stage.fog.density * 0.32;
    (u.uFog!.value as THREE.Color).copy(stage.sky.horizonCool); (u.uFogWarm!.value as THREE.Color).copy(stage.sky.horizonWarm); (u.uFogDir!.value as THREE.Vector3).copy(sun.position).sub(sun.target.position).normalize();
  });
  return {
    open, whole, uniforms,
    set(h: Hour, apart: boolean, fire: THREE.Vector3) {
      open.visible = apart; whole.visible = !apart;
      for (const [k, v] of [['uDeep', h.deep], ['uBody', h.body], ['uTop', h.top], ['uSky', h.sky], ['uHigh', h.high], ['uSun', h.sun], ['uSand', h.sand], ['uFoam', h.foam]] as const) (uniforms[k]!.value as THREE.Color).setRGB(...v);
      (uniforms.uSunDir!.value as THREE.Vector3).copy(bearing(...h.from)); uniforms.uFire!.value = h.fire; (uniforms.uFirePos!.value as THREE.Vector3).copy(fire);
    },
  };
}
/** the way toward a light: bearing and height in degrees, as in render/looks.ts (sunVector) */
export function bearing(azimuth: number, elevation: number) { const a = azimuth * Math.PI / 180, e = elevation * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); }
