// The thick cloud on the mountain, the fire inside it and the smoke that went up like the smoke of a furnace (Ex 19:16–18; 24:15–17).
// Cloud, fire and smoke are all that is shown. There is no figure, face, hand or shape in it and no beam of light, and none may be added.
//
// The rock fades into the cloud by height (sinai-rock.ts); these are the soft bodies round and above it. One texture, worked out here.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { CLOUD, FLARE } from './sinai-rock.ts';
import { rnd } from './sinai-plan.ts';

/** The flare as it is seen: taken where the line of sight crosses the fire's own distance, so that every body of cloud before and behind it, and
 *  the sky, carry the same one glow. Worked out body by body it stopped at their edges and left dark almond gaps in it. */
const SEEN = `${FLARE}
  float seenFlare(vec3 eye, vec3 dir, vec3 heart){ float t = (heart.z - eye.z) / min(dir.z, -1e-3); return dir.z < 0.0 && t > 0.0 ? flare(eye + dir * t, heart) * smoothstep(0.02, 0.18, -dir.z) : 0.0; }`;

/** density in red, how the light falls on it in green */
export function puffTexture(size: number): THREE.DataTexture {
  const d = new Uint8Array(size * size * 4), H = new Float32Array(size * size), hash = (x: number, y: number, s: number) => rnd((x & 255) + (y & 255) * 256, s);
  const noise = (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
  const fbm = (x: number, y: number) => { let a = 0.5, f = 1, t = 0; for (let i = 0; i < 5; i++) { const n = Math.abs(noise(x * f, y * f, i + 3) * 2 - 1); t += a * (1 - n); a *= 0.52; f *= 2.07; } return t; };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const x = (i + 0.5) / size * 2 - 1, y = (j + 0.5) / size * 2 - 1, r = Math.hypot(x, y * 1.12), n = fbm(x * 2.1 + 9, y * 2.1 + 4); H[j * size + i] = Math.max(0, 1 - r * r * 1.15) * (0.35 + 0.95 * n) - 0.34 * Math.max(0, r - 0.45); }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = j * size + i, h = H[k]!, up = H[Math.min(size - 1, j + 3) * size + i]!, side = H[j * size + Math.max(0, i - 3)]!, edge = Math.min(i, j, size - 1 - i, size - 1 - j) / size;
    d[k * 4] = 255 * THREE.MathUtils.smoothstep(h, 0.10, 0.58) * THREE.MathUtils.smoothstep(edge, 0.0, 0.06); d[k * 4 + 1] = 255 * THREE.MathUtils.clamp(0.5 + (h - up) * 3.1 + (h - side) * 1.6, 0, 1); d[k * 4 + 2] = 255 * THREE.MathUtils.clamp(h, 0, 1); d[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/** Where the fire is: behind the shoulder on the right, near the top of what the cloud leaves bare. One place only (see FLARE). */
const HEART = new THREE.Vector3(84, 120, -190);
interface Puff { x: number; y: number; z: number; size: number; alpha: number; rise: number; seed: number }
export function addCloud(stage: Stage, still: boolean) {
  const phone = stage.tier === 'phone', puffs: Puff[] = [];
  const add = (n: number, seed: number, f: (r: (k: number) => number, i: number) => Omit<Puff, 'seed'>) => { for (let i = 0; i < n; i++) puffs.push({ ...f((k) => rnd(seed + i, k), i), seed: rnd(seed + i, 99) }); };
  // y is metres above the foot of the cloud; the cloud is thin in front of the place the smoke goes up from, so that it is seen
  const parted = (x: number, y: number, z: number) => Math.abs(x - HEART.x * 0.8 - 0.3 * Math.max(0, y - 30)) < 46 + 0.25 * y && y > 8 && z > HEART.z;
  add(phone ? 30 : 52, 1000, (r) => { const x = (r(1) - 0.5) * 860; return { x, y: 40 + 150 * r(2) + 60 * (1 - Math.abs(x) / 430), z: -88 - 70 * r(3) - Math.abs(x) * 0.10, size: 120 + 100 * r(4), alpha: 0.80, rise: 0 }; });
  add(phone ? 12 : 26, 2000, (r) => { const x = (r(1) - 0.5) * 620; return { x, y: -34 + 44 * r(2), z: -84 - 40 * r(3) - Math.abs(x) * 0.2, size: 62 + 70 * r(4), alpha: 0.42, rise: 0 }; });
  add(phone ? 16 : 28, 3000, (r) => { const x = (r(1) - 0.5) * 760; return { x, y: 230 + 190 * r(2), z: -330 - 220 * r(3), size: 210 + 150 * r(4), alpha: 0.92, rise: 0 }; });
  // the smoke that went up like the smoke of a furnace (19:18): one column, narrow where it leaves the rock
  const col = phone ? 26 : 44;
  add(col, 4000, (r, i) => ({ x: HEART.x + (r(1) - 0.5) * 34, y: HEART.y - 96 - 14, z: HEART.z + 6 + 22 * (r(3) - 0.5), size: 74 + 34 * r(4), alpha: 0.86, rise: (i + 0.6 * r(5)) / col }));
  for (let i = puffs.length; i--;) if (!puffs[i]!.rise && parted(puffs[i]!.x, puffs[i]!.y, puffs[i]!.z)) puffs.splice(i, 1);
  const n = puffs.length, geo = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1);
  geo.index = plane.index; geo.attributes.position = plane.attributes.position!; geo.attributes.uv = plane.attributes.uv!; geo.instanceCount = n;
  const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); geo.setAttribute('iA', A); geo.setAttribute('iB', B);
  const mat = new THREE.ShaderMaterial({
    uniforms: { tPuff: { value: puffTexture(phone ? 192 : 256) }, time: CLOUD.time, amount: CLOUD.amount, base: CLOUD.base, col: CLOUD.colour, fire: CLOUD.fire, heart: CLOUD.heart, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, lit: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec4 iA; attribute vec3 iB; uniform float time, base;
      varying vec2 vUv; varying float vA, vHigh, vSmoke; varying vec3 vW; varying vec2 vTurn;
      void main(){
        vec3 p = iA.xyz; float size = iA.w, a = iB.x; p.y += base;
        vSmoke = 0.0;
        if (iB.y > 0.0) { float age = fract(iB.y + time * 0.016); p.y += age * 330.0; p.x += 118.0 * age * (0.55 + 0.75 * age) + 9.0 * sin(iB.z * 40.0 + age * 5.0) * (0.4 + age * 2.0); size *= 0.60 + 2.0 * age; a *= smoothstep(0.0, 0.05, age) * (1.0 - smoothstep(0.60, 1.0, age)); vSmoke = 1.0 - 0.7 * smoothstep(0.45, 1.0, age); }
        p.x += 9.0 * sin(time * 0.031 + iB.z * 31.0); p.y += 5.0 * sin(time * 0.043 + iB.z * 57.0);
        float t = iB.z * 6.283 + time * 0.010 * (iB.z - 0.5); vTurn = vec2(cos(t), sin(t));
        vec2 q = mat2(vTurn.x, -vTurn.y, vTurn.y, vTurn.x) * position.xy;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); mv.xy += q * size * vec2(1.25, 0.92);
        vW = (inverse(viewMatrix) * mv).xyz; vUv = uv; vA = a; vHigh = clamp((vW.y - base) / 260.0, 0.0, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tPuff; uniform float amount, fogDensity, lit, time; uniform vec3 col, fire, heart, fogColor; varying vec2 vUv; varying float vA, vHigh, vSmoke; varying vec3 vW; varying vec2 vTurn;
      ${SEEN}
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec3 t = texture2D(tPuff, vUv).rgb; float a = t.r * vA * amount; if (a < 0.006) discard;
        float shade = mix(0.40, 1.60, t.g) * mix(0.70, 1.22, vHigh);
        vec3 c = col * shade * lit;
        // one flare on one side, whole and without holes (FLARE in sinai-rock.ts): only its brightness stirs a little, never its outline
        vec3 ray = normalize(vW - cameraPosition); float w = seenFlare(cameraPosition, ray, heart) * mix(1.0, 0.22, smoothstep(12.0, 70.0, vW.z - heart.z)), stir = n2(vec2(ray.x * 9.0, ray.y * 6.0 - time * 0.03)) * 0.6 + n2(vec2(ray.x * 21.0 + 4.0, ray.y * 13.0 - time * 0.06)) * 0.4;
        c *= mix(1.0, 0.44, vSmoke);                       // the smoke is darker than the cloud it goes up through
        float lick = w * (0.80 + 0.40 * stir) * (0.86 + 0.28 * t.g); vec3 burn = fire * (vec3(0.36, 0.40, 0.26) * lick + vec3(1.0, 2.0, 1.5) * lick * lick * lick * 0.8); c *= 1.0 - 0.45 * min(1.0, w * 1.5);
        float dist = length(vW - cameraPosition), f = 1.0 - exp(-pow(dist * fogDensity, 2.0));
        gl_FragColor = vec4(mix(c, mix(fogColor, col * 1.05, min(1.0, fire.r * 0.6)), f) + burn, a);   // under the fire the air is as dark as the cloud
      }`,
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'The cloud and the smoke on the mountain (19:16–18)'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.castShadow = false; mesh.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true };
  stage.scene.add(mesh);
  // the third morning's whole sky: heavy cloud from the mountain outward, drawn on the sky before everything else
  const roof = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, uniforms: { ...mat.uniforms, on: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p; }',
    fragmentShader: /* glsl */`
      uniform float on, time; uniform vec3 col, fire, heart; varying vec3 vD;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
      ${SEEN}
      void main(){
        vec3 d = normalize(vD); vec2 q = d.xz / (0.22 + max(d.y, 0.0)) * 1.3 + vec2(time * 0.004, time * 0.002);
        float a = fb(q), b = fb(q + 0.05 + 0.6 * a), to = max(0.0, dot(d, normalize(heart - cameraPosition)));
        vec3 c = col * mix(0.55, 1.5, smoothstep(0.25, 0.75, b)) ; c += fire * 0.05 * pow(to, 6.0); float w = seenFlare(cameraPosition, d, heart); c = c * (1.0 - 0.45 * min(1.0, w * 1.5)) + fire * (vec3(0.36, 0.40, 0.26) * w + vec3(1.0, 2.0, 1.5) * w * w * w * 0.8);
        gl_FragColor = vec4(c, on * smoothstep(-0.02, 0.12, d.y) * mix(0.88, 1.0, smoothstep(-0.2, 0.4, -d.z)));
      }`,
  }));
  roof.name = 'The clouded sky of the third morning'; roof.frustumCulled = false; roof.renderOrder = -900; roof.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; stage.scene.add(roof);
  // drawn from the far ones to the near ones
  const eye = new THREE.Vector3(), last = new THREE.Vector3(1e9, 0, 0);
  const sort = () => {
    stage.camera.getWorldPosition(eye); if (eye.distanceTo(last) < 6) return; last.copy(eye);
    const order = puffs.map((p) => ({ p, d: Math.hypot(p.x - eye.x, p.y + CLOUD.base.value - eye.y, p.z - eye.z) })).sort((a, b) => b.d - a.d);
    order.forEach(({ p }, i) => { A.setXYZW(i, p.x, p.y, p.z, p.size); B.setXYZ(i, p.alpha, p.rise ? Math.max(0.001, p.rise) : 0, p.seed); }); A.needsUpdate = B.needsUpdate = true;
  };
  const glow = new THREE.Color('#ff7416'), light = new THREE.Color(); let fire = 0, base = CLOUD.base.value;
  stage.onFrame((_dt, t) => {
    mesh.visible = CLOUD.amount.value > 0.01; roof.visible = mesh.visible && fire > 0; (roof.material as THREE.ShaderMaterial).uniforms.on!.value = fire ? 1 : 0; if (!mesh.visible) return;
    if (base !== CLOUD.base.value) { base = CLOUD.base.value; last.x = 1e9; }
    CLOUD.time.value = t; sort();
    const sun = stage.cascades.sun, u = mat.uniforms;
    // the cloud is lit by the walk's own sun and sky
    light.copy(stage.sky.horizonCool).multiplyScalar(fire ? 0.062 : 0.62); CLOUD.colour.value.copy(sun.color).multiplyScalar(stage.look.sun.on === false ? 0 : sun.intensity * (fire ? 0.022 : 0.17)).add(light);
    // lightnings (19:16): the cloud brightens from inside for a moment, softly, and never where the reader has asked for less motion
    const n = Math.floor(t / 7.3), at = 1.2 + 4 * rnd(n, 7), p = (t % 7.3) - at, flash = fire > 0 && !still && p > 0 ? Math.exp(-p * 3.4) * Math.min(1, p / 0.09) * (0.5 + 0.5 * rnd(n, 8)) : 0;
    CLOUD.colour.value.multiplyScalar(1 + 0.85 * flash);
    const breath = still ? 1 : 0.88 + 0.10 * Math.sin(t * 0.9) + 0.07 * Math.sin(t * 2.3 + 1);
    CLOUD.fire.value.copy(glow).multiplyScalar(2.3 * fire * breath);
    (u.fogColor!.value as THREE.Color).copy(stage.fog.color); u.fogDensity!.value = stage.fog.density * 0.8;
  });
  CLOUD.heart.value.copy(HEART);
  return { mesh, set(amount: number, foot: number, burn: number) { CLOUD.amount.value = amount; CLOUD.base.value = foot; fire = burn; last.x = 1e9; if (!burn) CLOUD.fire.value.setRGB(0, 0, 0); } };
}
