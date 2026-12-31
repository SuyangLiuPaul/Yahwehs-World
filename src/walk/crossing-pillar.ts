// The pillar of cloud and of fire (Ex 13:21-22; 14:19-20, 24). Cloud and fire, and nothing else: no figure, no face, no beam of light, and the
// messenger of 14:19 is told by the verse and not drawn. A tall column of heaped cloud that turns over slowly as it climbs, widens upward and
// thins out where it ends, drawn away west by the wind that blows all night. By night the fire is in it: ONE glow, whole and without holes wherever one stands, for patches of it could
// be read as eyes. It is bright toward Israel and dark toward Egypt (14:20). Its size is not written.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { rnd } from './crossing-plan.ts';
import { puffTexture } from './sinai-cloud.ts';
import { bearing } from './crossing-water.ts';
import type { Hour } from './crossing-states.ts';

export const TALL = 165;
export function buildPillar(stage: Stage, still: boolean) {
  const phone = stage.tier === 'phone', column = phone ? 84 : 132, crown = 0, foot = phone ? 8 : 14, n = column + crown + foot;
  const geo = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1), A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  geo.index = plane.index; geo.setAttribute('position', plane.attributes.position!); geo.setAttribute('uv', plane.attributes.uv!); geo.setAttribute('iA', A); geo.setAttribute('iB', B); geo.instanceCount = n;
  // every third one keeps to the axis and is large, so that the body is whole: no hole in it, by day or in the fire.
  // angle round the axis, start of its climb, distance from the axis, size; kind (0 column, 1 crown, 2 foot), seed
  const puffs = Array.from({ length: n }, (_, i) => { const kind = i < column ? 0 : i < column + crown ? 1 : 2, core = !kind && i % 3 === 0; return { a: i * 2.399 + rnd(i, 1) * 0.8, up: kind ? rnd(i, 2) : (i + 0.7 * rnd(i, 2)) / column, r: core ? 0.22 * rnd(i, 3) : 0.30 + 0.70 * Math.sqrt(rnd(i, 3)), size: core ? 1.20 + 0.25 * rnd(i, 4) : (phone ? 0.72 : 0.62) + 0.86 * rnd(i, 4) ** 1.4, kind, seed: rnd(i, 5) }; });
  const uniforms = { tPuff: { value: puffTexture(phone ? 160 : 256) }, uTime: { value: 0 }, uFire: { value: 0 }, uLit: { value: new THREE.Color() }, uDark: { value: new THREE.Color() }, uFrom: { value: new THREE.Vector3(0, 1, 0) }, uFoot: { value: new THREE.Vector3() }, uFog: { value: new THREE.Color() }, uFogD: { value: 0 } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ name: 'Pillar of cloud and fire', uniforms, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: /* glsl */`
      attribute vec4 iA; attribute vec2 iB; uniform float uTime; uniform vec3 uFoot; varying vec2 vUv; varying float vA, vH, vSeed; varying vec3 vW; varying vec2 vTurn;
      void main(){
        float a = iA.x + uTime * 0.030 * (0.8 + 0.4 * iB.y), age = fract(iA.y + uTime * 0.0085), h = age * ${TALL.toFixed(1)}, wide, size, seen, drift = 0.0;
        if (iB.x < 0.5) { float end = smoothstep(0.40, 1.0, age); wide = (5.4 + 5.5 * age) * (1.0 + 0.24 * sin(h * 0.085 - uTime * 0.05 + 1.0) + 0.16 * sin(h * 0.21 - uTime * 0.08)); size = (13.0 + 12.0 * age) * iA.w * (1.0 - 0.25 * end); seen = smoothstep(0.0, 0.05, age) * pow(1.0 - smoothstep(0.42, 1.0, age), 1.4); drift = 60.0 * end * end; }
        else { h = 3.0 + 2.5 * iA.y; wide = 5.0 + 9.0 * iA.z; size = 14.0 * iA.w; seen = 0.85; }
        vec3 p = uFoot + vec3(cos(a) * wide * iA.z, h, sin(a) * wide * iA.z);
        p.x += 1.7 * sin(h * 0.047 + uTime * 0.05) - drift; p.z += 1.5 * sin(h * 0.039 + 2.0 - uTime * 0.04);
        float t = iB.y * 6.283 + uTime * 0.03 * (iB.y - 0.5); vTurn = vec2(cos(t), sin(t)); vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += mat2(vTurn.x, -vTurn.y, vTurn.y, vTurn.x) * position.xy * size;
        vW = (inverse(viewMatrix) * mv).xyz; vUv = uv; vA = seen; vH = (vW.y - uFoot.y) / ${TALL.toFixed(1)}; vSeed = iB.y; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tPuff; uniform float uTime, uFire, uFogD; uniform vec3 uLit, uDark, uFrom, uFoot, uFog; varying vec2 vUv; varying float vA, vH, vSeed; varying vec3 vW; varying vec2 vTurn;
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec3 tex = texture2D(tPuff, vUv, 0.6).rgb; float body = texture2D(tPuff, vUv, 2.2).g, a = 0.0; tex.g = mix(tex.g, body, 0.6); 
        // the heads of cloud: each puff is a rounded heap, lit from the hour's own side
        vec2 q = vUv * 2.0 - 1.0; q = mat2(vTurn.x, -vTurn.y, vTurn.y, vTurn.x) * q; vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), Z = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
        vec3 toEye = cameraPosition - vW; vec2 side = normalize(vec2(toEye.z, -toEye.x)); float away = smoothstep(0.40, 1.0, vH), across = dot(vW.xz + vec2(60.0 * away * away, 0.0) - uFoot.xz, side) - 1.6 * sin(vW.y * 0.045 + uTime * 0.05), wide = 9.0 + 6.0 * clamp(vH, 0.0, 1.2);
        vec3 n = normalize(X * (q.x * 0.24 + 0.80 * clamp(across / wide, -1.2, 1.2)) + Y * (q.y * 0.24 + (tex.g - 0.5) * 1.0) + Z * 0.62);
        // larger rolls run through all the puffs together, so that they are one body of cloud and not a heap of balls; its edge is torn by the same rolls
        float big = n2(vec2(across * 0.075 + 5.0, vW.y * 0.050 - uTime * 0.045)), mid = n2(vec2(across * 0.19 + 1.7, vW.y * 0.135 - uTime * 0.070)), small = n2(vec2(across * 0.52, vW.y * 0.40 - uTime * 0.10)), roll = 0.50 * big + 0.32 * mid + 0.18 * small;
        float gone = 1.0 - vA, bite = 0.03 + 0.62 * gone; a = smoothstep(bite, bite + mix(0.95, 0.80, gone), tex.r * (0.34 + 1.30 * (0.35 * big + 0.30 * mid + 0.35 * small))) * min(1.0, vA * 1.6); if (a < 0.006) discard;
        float heap = smoothstep(0.30, 0.70, roll); n = normalize(n + Y * (heap - 0.5) * 1.2 + X * (mid - 0.5) * 1.3);
        float l = clamp(dot(n, uFrom) * 0.5 + 0.5, 0.0, 1.0); vec3 c = mix(uDark, uLit, smoothstep(0.18, 0.90, l)) * (0.62 + 0.30 * tex.g + 0.36 * heap);
        if (uFire > 0.0) {
          // the fire: taken across the column's own axis, so that every body of cloud before and behind carries the same one glow
          // its edge is torn by the cloud that rolls up round it, never by a gap in the middle
          float rag = n2(vec2(across * 0.10 + 3.0, vW.y * 0.055 - uTime * 0.16)) * 0.6 + n2(vec2(across * 0.27, vW.y * 0.13 - uTime * 0.34)) * 0.4, r = abs(across) / (wide * (0.40 + 0.62 * rag)), w = exp(-r * r * 1.5);
          float high = smoothstep(-0.06, 0.05, vH) * (1.0 - 0.86 * smoothstep(0.14, 0.72, vH));
          float lick = 0.60 * n2(vec2(across * 0.17, vW.y * 0.050 - uTime * 0.42)) + 0.40 * n2(vec2(across * 0.42 + 7.0, vW.y * 0.115 - uTime * 0.95)), hot = w * high * (0.42 + 0.92 * lick) * (0.62 + 0.70 * tex.g);
          vec3 burn = vec3(0.95, 0.150, 0.014) * smoothstep(0.04, 0.60, hot) + vec3(0.80, 0.33, 0.035) * smoothstep(0.42, 0.98, hot) + vec3(0.55, 0.42, 0.13) * smoothstep(0.88, 1.30, hot);
          c = c * (1.0 - 0.80 * min(1.0, hot * 1.5)) + burn * uFire * 1.05 + vec3(0.30, 0.070, 0.014) * uFire * exp(-abs(across) / (wide * 0.80)) * (0.06 + 0.80 * tex.g * tex.g) * (1.0 - 0.75 * smoothstep(0.25, 0.85, vH));
        }
        float d = length(toEye); gl_FragColor = vec4(mix(c, uFog, 1.0 - exp(-d * uFogD)), a);
      }` }));
  mesh.name = 'The pillar of cloud and fire (14:19–20)'; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.castShadow = false; mesh.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; stage.scene.add(mesh);
  const eye = new THREE.Vector3(), at = new THREE.Vector3(); let fire = 0, clock = 0;
  // drawn from the far side to the near one; the climb changes little in half a second
  const sort = (t: number) => {
    const f = uniforms.uFoot.value, order = puffs.map((p) => { const a = p.a + t * 0.030 * (0.8 + 0.4 * p.seed), w = 8 * p.r; return { p, d: (f.x + Math.cos(a) * w - eye.x) ** 2 + (f.z + Math.sin(a) * w - eye.z) ** 2 }; }).sort((a, b) => b.d - a.d);
    order.forEach(({ p }, i) => { A.setXYZW(i, p.a, p.up, p.r, p.size); B.setXY(i, p.kind, p.seed); }); A.needsUpdate = B.needsUpdate = true;
  };
  stage.onFrame((_dt, now) => {
    const t = still ? 30 : now; uniforms.uTime.value = t; stage.camera.getWorldPosition(eye);
    if (eye.distanceTo(at) > 4 || Math.abs(t - clock) > 0.6) { at.copy(eye); clock = t; sort(t); }
    // light toward the camp of Israel (east of it), dark toward Egypt (14:20)
    const dx = eye.x - uniforms.uFoot.value.x, dz = eye.z - uniforms.uFoot.value.z, l = Math.hypot(dx, dz) || 1, breath = still ? 1 : 0.95 + 0.05 * Math.sin(t * 0.8) + 0.03 * Math.sin(t * 2.1 + 1);
    uniforms.uFire.value = fire * breath * THREE.MathUtils.smoothstep(dx / l, -0.35, 0.25); uniforms.uFog.value.copy(stage.sky.horizonCool); uniforms.uFogD.value = stage.fog.density * 0.35;
  });
  return { mesh, set(foot: THREE.Vector3, h: Hour) { uniforms.uFoot.value.copy(foot); uniforms.uLit.value.setRGB(...h.cloudLit); uniforms.uDark.value.setRGB(...h.cloudDark); uniforms.uFrom.value.copy(bearing(...h.cloudFrom)); fire = h.fire; at.set(1e9, 0, 0); } };
}
