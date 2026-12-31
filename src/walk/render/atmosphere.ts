// Atmosphere that is physically placed (walks spec §2.1 local lights, §2.9 light shafts and motes; owner's addendum #3):
// fires and lamps (the only local lights: warm, flickering at 7 + 11 Hz, ±8 %, capped per tier), smoke columns lit from
// behind by the low sun, motes (dust in beams, embers, incense, chaff, midges), and light shafts extruded from a real
// opening along the real sun vector — never hand-placed cones. Everything runs on the stage clock and seeded randomness.
import * as THREE from 'three';
import type { Stage } from './stage.ts';
import { WALK_ENV } from './chunks.ts';
import { sunVector } from './looks.ts';
import { QUALITY } from '../quality.ts';

const FLAME = new THREE.Color('#ffb46b');

/** A flame tongue, not a blob: widest low down, tapering to a ragged point, alpha broken by a little noise.
 *  The old radial disc rendered a fire as a cluster of white eggs (store screenshot, temple altar). */
function tongueTexture(): THREE.CanvasTexture {
  const w = 64, h = 128, c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = 1 - y / (h - 1);                                   // 0 at the base, 1 at the tip
    const half = 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.25 + 0.05)), 0.8) * (1 - v * 0.55);
    const sway = 0.06 * Math.sin(v * 7.5) * v;
    for (let x = 0; x < w; x++) {
      const u = (x / (w - 1) - 0.5 - sway) / Math.max(half, 1e-3);
      const edge = Math.max(0, 1 - u * u);
      const n = 0.82 + 0.18 * Math.sin(x * 0.7 + v * 19) * Math.cos(v * 23 - x * 0.31);
      const a = Math.pow(edge, 1.6) * Math.min(1, v * 6) * Math.pow(1 - v, 0.55) * n;
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(255 * Math.min(1, a * 1.15));
    }
  }
  ctx.putImageData(img, 0, 0);
  return opaqueMaskTexture(c);
}

/** Carry the mask in opaque RGB. Canvas premultiplication then cannot change it on WebKit.
 *  SpriteMaterial reads it as alphaMap; custom smoke/point shaders read red. */
function opaqueMaskTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const ctx = canvas.getContext('2d')!;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i + 1] = image.data[i + 2] = image.data[i + 3]!;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function softTexture(kind: 'flame' | 'puff' | 'dot'): THREE.CanvasTexture {
  if (kind === 'flame') return tongueTexture();
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  if (kind === 'puff') { g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  if (kind === 'puff') {
    // break the disc up so a puff is not a ball
    const img = ctx.getImageData(0, 0, s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const x = (i / 4) % s, y = Math.floor(i / 4 / s);
      const n = 0.75 + 0.25 * Math.sin(x * 0.45 + Math.sin(y * 0.31) * 2) * Math.cos(y * 0.37 + Math.sin(x * 0.23) * 2);
      img.data[i + 3] = img.data[i + 3]! * n;
    }
    ctx.putImageData(img, 0, 0);
  }
  return opaqueMaskTexture(c);
}

// ── local lights, capped per tier: the nearest N to the camera are on ──
const managed = new WeakMap<Stage, { sources: { light: THREE.PointLight; intensity: (t: number) => number }[]; slots: THREE.PointLight[] }>();
function manageLight(stage: Stage, light: THREE.PointLight, intensity: (t: number) => number) {
  let pool = managed.get(stage);
  if (!pool) {
    pool = { sources: [], slots: [] };
    managed.set(stage, pool);
    const { sources, slots } = pool;
    const p = new THREE.Vector3();
    stage.onFrame((_dt, t) => {
      p.setFromMatrixPosition(stage.camera.matrixWorld);
      const sorted = [...sources].sort((a, b) => a.light.position.distanceToSquared(p) - b.light.position.distanceToSquared(p));
      slots.forEach((slot, i) => {
        const source = sorted[i]!;
        const l = source.light;
        l.intensity = source.intensity(t);
        slot.position.copy(l.position); slot.color.copy(l.color);
        slot.distance = l.distance; slot.decay = l.decay;
        slot.intensity = l.position.distanceTo(p) < l.distance * 2.5 ? l.intensity : 0;
      });
    });
  }
  pool.sources.push({ light, intensity });
  // The number of shader lights stays fixed; unused slots contribute no light. Keeping only the tier's nearest
  // slots also avoids making every ark lamp a shader light when most are too far away to contribute.
  if (pool.slots.length < QUALITY.maxPointLights) {
    const slot = new THREE.PointLight(FLAME, 0);
    slot.name = 'Managed lamp';
    pool.slots.push(slot);
    stage.scene.add(slot);
  }
}

function flicker(stage: Stage, seedName: string) {
  const r = stage.rng(seedName);
  const a = r() * 6.28, b = r() * 6.28;
  return (t: number) => 1 + 0.05 * Math.sin(t * 7 * 6.28 + a) + 0.03 * Math.sin(t * 11 * 6.28 + b);
}

export interface FireOptions { position: THREE.Vector3; size?: number; light?: boolean; intensity?: number; distance?: number; onLogs?: boolean; embers?: boolean; name?: string }

/** A real fire: emissive flame cards above the bloom threshold, one flickering shadowless point light, embers. */
export function addFire(stage: Stage, o: FireOptions): THREE.Group {
  const g = new THREE.Group(); g.name = o.name ?? 'Fire';
  const size = o.size ?? 0.6;
  const r = stage.rng(g.name + o.position.x.toFixed(2));
  const cards: { m: THREE.Mesh; ph: number; s: number }[] = [];
  if (!o.onLogs) {
    const coalMat = new THREE.MeshStandardMaterial({ color: '#423027', roughness: 0.9, emissive: '#c44312', emissiveIntensity: 0.4 });
    for (let i = 0; i < 22; i++) {
      const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(size * (0.07 + r() * 0.05)), coalMat);
      coal.position.set((r() - 0.5) * size, 0.02, (r() - 0.5) * size);
      coal.scale.set(1.3, 0.5, 1); g.add(coal);
    }
  }
  // Flames are camera-facing tongues drawn by a small flame shader (a teardrop that narrows and breaks up toward its tip,
  // scrolling fbm, white-yellow core to orange to a dark red tip): real fire shapes, not cones. Alpha-blended (never additive: stacked additive flares washed out).
  const spread = size * (o.onLogs ? .42 : .7);   // keep the feet of the tongues on the top course of wood
  const flameGeo = new THREE.PlaneGeometry(1, 1); flameGeo.translate(0, 0.5, 0);
  for (let i = 0; i < 9; i++) {
    const centre = i < 2, h = size * (centre ? 0.95 + r() * 0.35 : 0.45 + r() * 0.5);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uSeed: { value: r() * 40 }, uHot: { value: centre ? 1 : 0.6 } },
      transparent: true, depthWrite: false, blending: THREE.NormalBlending, fog: false, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        varying vec2 vUv; uniform float uTime; uniform float uSeed;
        void main() {
          vUv = uv;
          vec3 sc = vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), 1.0 );
          vec4 mv = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
          vec2 q = position.xy * sc.xy;
          q.x += sin( uTime * 3.1 + uSeed ) * 0.12 * sc.y * uv.y * uv.y;      // the tip leans and sways
          mv.xy += q;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        varying vec2 vUv; uniform float uTime; uniform float uSeed; uniform float uHot;
        float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        void main() {
          // A tongue of fire: the sheet is bent sideways by slow noise that climbs with the heat, its edge is eaten by faster noise, and near the top it tears
          // into licks. (A plain teardrop with noise on its width drew as a smooth cone, 2026-12-22.)
          float hgt = vUv.y, t = uTime * 1.9 + uSeed;
          float x = ( vUv.x - 0.5 ) * 2.0;
          x += ( vn( vec2( uSeed, hgt * 1.7 - t * 0.8 ) ) - 0.5 ) * 0.9 * hgt + ( vn( vec2( uSeed + 9.0, hgt * 4.2 - t * 1.5 ) ) - 0.5 ) * 0.42 * hgt;
          float n = vn( vec2( x * 2.6 + uSeed, hgt * 2.4 - t * 1.3 ) ) * 0.55 + vn( vec2( x * 5.6 - uSeed, hgt * 5.2 - t * 2.1 ) ) * 0.30 + vn( vec2( x * 12.0, hgt * 11.0 - t * 3.0 ) ) * 0.15;
          float body = 1.0 - abs( x ) / ( 0.62 * ( 1.0 - 0.72 * hgt ) * ( 0.55 + 0.45 * smoothstep( 0.0, 0.16, hgt ) ) );
          float heat = body - hgt * 0.55 + ( n - 0.5 ) * ( 0.5 + 2.1 * hgt );
          float a = smoothstep( 0.02, 0.30, heat ) * ( 1.0 - smoothstep( 0.80, 1.0, hgt ) ) * smoothstep( 0.0, 0.05, hgt );
          vec3 core = vec3( 1.0, 0.80, 0.38 ), mid = vec3( 1.0, 0.42, 0.07 ), top = vec3( 0.62, 0.11, 0.02 );
          vec3 col = mix( top, mid, smoothstep( 0.05, 0.42, heat ) );
          col = mix( col, core, smoothstep( 0.42, 1.0, heat ) );
          gl_FragColor = vec4( col * ( 1.15 + 0.45 * uHot ), a * 0.92 );
        }`,
    });
    const tongue = new THREE.Mesh(flameGeo, mat);
    tongue.position.set((r() - 0.5) * spread, 0.02, (r() - 0.5) * spread);
    tongue.scale.set(h * 1.1, h, 1);
    tongue.renderOrder = 4; tongue.frustumCulled = false;
    tongue.userData.noCast = true; tongue.userData.dynamic = true;
    g.add(tongue); cards.push({ m: tongue, ph: r() * 6.28, s: h });
  }
  g.traverse((o) => { o.userData.dynamic = true; o.userData.bakeIgnore = true; });
  const f = flicker(stage, g.name);
  const base = o.intensity ?? 6;
  if (o.light !== false) {
    const light = new THREE.PointLight(FLAME, base, o.distance ?? 9, 2);
    light.position.copy(o.position).add(new THREE.Vector3(0, size * 0.8, 0));
    light.castShadow = false;
    manageLight(stage, light, (t) => base * f(t));
  }
  g.position.copy(o.position);
  stage.scene.add(g);
  stage.onFrame((_dt, t) => {
    for (const c of cards) {
      const w = 1 + 0.18 * Math.sin(t * 9 + c.ph) + 0.1 * Math.sin(t * 15.7 + c.ph * 2);
      c.m.scale.set(c.s * 1.1 * (2 - w), c.s * w, 1);
      (c.m.material as THREE.ShaderMaterial).uniforms.uTime!.value = t;
    }
  });
  if (o.embers !== false) addMotes(stage, { kind: 'embers', centre: o.position.clone().add(new THREE.Vector3(0, size * 0.5, 0)), size: new THREE.Vector3(size * 0.8, 0.7, size * 0.8), count: 8 });
  return g;
}

/** An oil lamp: a small flame and one shadowless point light at 2000 K. */
export function addLamp(stage: Stage, o: { position: THREE.Vector3; intensity?: number; distance?: number; flame?: boolean }) {
  const light = new THREE.PointLight(FLAME, o.intensity ?? 1.6, o.distance ?? 8, 2);
  light.position.copy(o.position);
  light.castShadow = false;
  const f = flicker(stage, `lamp${o.position.x.toFixed(2)}${o.position.z.toFixed(2)}`);
  const base = o.intensity ?? 1.6;
  manageLight(stage, light, (t) => base * f(t));
  if (o.flame !== false) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ alphaMap: softTexture('flame'), color: FLAME.clone().multiplyScalar(8), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    m.position.copy(o.position); m.scale.set(0.035, 0.07, 1);
    stage.scene.add(m);
  }
  return light;
}

// ── smoke: low, wind-blown, dispersing wisps; never a bright vertical shaft ──
export interface SmokeOptions {
  /** plume bases; height is capped at 4 m, including older callers' tall columns */
  sources: THREE.Vector3[];
  height?: number; puffs?: number; width?: number; opacity?: number;
  /** wind shear: metres of drift per metre risen, along +x/+z */
  shear?: [number, number];
  color?: THREE.ColorRepresentation;
  speed?: number;
}

export function addSmoke(stage: Stage, o: SmokeOptions): THREE.Mesh {
  const per = o.puffs ?? 20, n = per * o.sources.length;
  const geo = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(1, 1);
  geo.index = plane.index; geo.attributes.position = plane.attributes.position!; geo.attributes.uv = plane.attributes.uv!;
  const base = new Float32Array(n * 3), seed = new Float32Array(n);
  const r = stage.rng('smoke' + o.sources.length + (o.sources[0]?.x ?? 0).toFixed(1));
  o.sources.forEach((s, j) => { for (let i = 0; i < per; i++) { const k = j * per + i; base.set([s.x, s.y, s.z], k * 3); seed[k] = (i + r() * 0.6) / per; } });
  geo.setAttribute('iBase', new THREE.InstancedBufferAttribute(base, 3));
  geo.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 1));
  geo.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      // At age .8 alpha is zero: with the 4 m cap the last visible puff centre is below 3.2 m. The flattened
      // billboard adds at most 1.2 m at any camera angle (width <= 1.8), so the plume disperses within ~4.4 m.
      tPuff: { value: softTexture('puff') }, time: { value: 0 }, height: { value: Math.min(o.height ?? 3.5, 4) }, width: { value: Math.min(o.width ?? 1.2, 1.8) },
      opacity: { value: Math.min(o.opacity ?? 0.14, 0.16) }, shear: { value: new THREE.Vector2(...(o.shear ?? [0.65, 0.2])) },
      speed: { value: o.speed ?? 0.6 }, sunColor: { value: new THREE.Color() },
      skyColor: { value: new THREE.Color() }, tint: { value: new THREE.Color(o.color ?? 0x9b958b) },
      fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 },
    },
    vertexShader: /* glsl */`
      attribute vec3 iBase; attribute float iSeed;
      uniform float time, height, width, speed; uniform vec2 shear;
      varying vec2 vUv; varying float vAlpha; varying vec3 vWorld; varying float vRot;
      void main() {
        float age = fract( time * speed / height + iSeed );
        float y = age * height;
        vec2 wind = shear * y * (0.6 + age);
        vec2 eddy = vec2(sin(iSeed * 40.0 + time * 0.7), cos(iSeed * 31.0 + time * 0.5)) * 0.65 * age;
        vec3 p = iBase + vec3(wind.x + eddy.x, y, wind.y + eddy.y);
        float size = width * (0.45 + 1.35 * age);
        // Widen while losing density, then disappear before reaching the top of the short simulation volume.
        vAlpha = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.18, 0.8, age)) / (1.0 + 2.5 * age);
        vWorld = p;
        vec4 mv = modelViewMatrix * vec4( p, 1.0 );
        float a = iSeed * 12.0 + time * 0.05 * ( fract( iSeed * 7.0 ) - 0.5 );
        vRot = a;
        mv.xy += (mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy) * vec2(size, size * 0.55);
        vUv = uv;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tPuff; uniform float opacity; uniform vec3 sunColor, skyColor, tint, fogColor; uniform float fogDensity;
      varying vec2 vUv; varying float vAlpha; varying vec3 vWorld;
      void main() {
        // a radial mask of its own, so no puff ever shows its quad's edge (a hard dark slab before the tabernacle door)
        float a = texture2D( tPuff, vUv ).r * vAlpha * opacity * 0.5 * ( 1.0 - smoothstep( 0.32, 0.5, length( vUv - 0.5 ) ) );
        if ( a < 0.004 ) discard;
        // Neutral ash lit diffusely; forward-scattering previously turned overlapping puffs into a pale light beam.
        vec3 c = tint * (skyColor * 0.65 + min(sunColor, vec3(1.0)) * 0.22);
        float d = length( vWorld - cameraPosition );
        float f = 1.0 - exp( - pow( d * fogDensity, 2.0 ) );
        gl_FragColor = vec4( mix( c, fogColor, f ), a * ( 1.0 - f * 0.6 ) );
      }`,
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.name = 'Smoke';
  mesh.userData.noCast = true;
  mesh.castShadow = false;
  stage.scene.add(mesh);
  const u = mat.uniforms;
  stage.onFrame((_dt, t) => {
    u.time!.value = t;
    const sun = stage.cascades.sun;
    (u.sunColor!.value as THREE.Color).copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
    (u.skyColor!.value as THREE.Color).copy(stage.sky.horizonCool);
    (u.fogColor!.value as THREE.Color).copy(stage.fog.color);
    u.fogDensity!.value = stage.fog.density;
  });
  return mesh;
}

// ── motes ──
export type MoteKind = 'dust' | 'embers' | 'incense' | 'chaff' | 'midges';
export interface MoteOptions { kind: MoteKind; centre: THREE.Vector3; size: THREE.Vector3; count?: number }

export function addMotes(stage: Stage, o: MoteOptions): THREE.Points {
  const cap = QUALITY.motes;
  const used = (stage as unknown as { _motes?: number })._motes ?? 0;
  const count = Math.max(0, Math.min(o.count ?? 60, cap - used));
  (stage as unknown as { _motes?: number })._motes = used + count;
  const r = stage.rng(`motes-${o.kind}-${o.centre.x.toFixed(1)}-${o.centre.z.toFixed(1)}`);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seed.set([r(), r(), r(), r()], i * 4);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const K = { dust: 0, embers: 1, incense: 2, chaff: 3, midges: 4 }[o.kind];
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }, centre: { value: o.centre }, size: { value: o.size }, kind: { value: K },
      sunColor: { value: new THREE.Color() }, sunDir: { value: WALK_ENV.sunDir }, px: { value: 1 }, tDot: { value: softTexture('dot') },
    },
    vertexShader: /* glsl */`
      attribute vec4 seed; uniform float time, kind, px; uniform vec3 centre, size;
      varying float vA; varying float vK;
      void main() {
        vec3 p = ( seed.xyz - 0.5 ) * size;
        float t = time;
        if ( kind < 0.5 ) {            // dust: slow brownian drift
          p += vec3( sin( t * 0.13 + seed.w * 40.0 ), sin( t * 0.09 + seed.x * 30.0 ), cos( t * 0.11 + seed.y * 20.0 ) ) * 0.25;
          vA = 0.55;
        } else if ( kind < 1.5 ) {     // embers: rise 1–3 m and die
          float age = fract( t * ( 0.25 + seed.w * 0.25 ) + seed.x );
          p = vec3( ( seed.x - 0.5 ) * size.x * 0.6 + sin( t * 2.0 + seed.y * 9.0 ) * 0.08 * age, age * size.y, ( seed.z - 0.5 ) * size.z * 0.6 );
          vA = ( 1.0 - age ) * 3.5;
        } else if ( kind < 2.5 ) {     // incense: slow rising wisps
          float age = fract( t * 0.05 + seed.x );
          p = vec3( sin( age * 6.0 + seed.y * 6.28 ) * 0.12, age * size.y, cos( age * 5.0 + seed.z * 6.28 ) * 0.12 );
          vA = sin( age * 3.14159 ) * 0.35;
        } else if ( kind < 3.5 ) {     // chaff: drifting on the wind
          p.x = mod( p.x + t * ( 0.6 + seed.w * 0.6 ) + size.x * 0.5, size.x ) - size.x * 0.5;
          p.y = ( seed.y ) * size.y * 0.5 + sin( t * 1.3 + seed.z * 10.0 ) * 0.4;
          vA = 0.8;
        } else {                        // midges: jittering in a loose swarm
          p = ( seed.xyz - 0.5 ) * size * 0.4 + vec3( sin( t * 3.1 + seed.w * 50.0 ), sin( t * 4.3 + seed.x * 40.0 ), cos( t * 3.7 + seed.y * 30.0 ) ) * 0.3;
          vA = 0.6;
        }
        vK = kind;
        vec4 mv = modelViewMatrix * vec4( centre + p, 1.0 );
        gl_Position = projectionMatrix * mv;
        float base = kind > 0.5 && kind < 1.5 ? 2.6 : kind > 1.5 && kind < 2.5 ? 34.0 : kind > 2.5 && kind < 3.5 ? 3.0 : 1.6;
        gl_PointSize = clamp( base * px * ( kind > 1.5 && kind < 2.5 ? 6.0 : 6.0 ) / max( -mv.z, 0.5 ), 1.0, kind > 1.5 && kind < 2.5 ? 90.0 : 3.0 * px );
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDot; uniform vec3 sunColor; varying float vA; varying float vK;
      void main() {
        float a = texture2D( tDot, gl_PointCoord ).r * vA;
        vec3 c = vK > 0.5 && vK < 1.5 ? vec3( 6.0, 2.2, 0.6 ) : vK > 1.5 && vK < 2.5 ? vec3( 0.9, 0.86, 0.8 ) * 0.5 : vK > 2.5 && vK < 3.5 ? vec3( 0.32, 0.27, 0.2 ) : sunColor * 0.35;
        gl_FragColor = vec4( c, a * ( vK > 1.5 && vK < 2.5 ? 0.18 : 1.0 ) );
      }`,
    transparent: true, depthWrite: false, blending: K === 3 ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.name = `Motes (${o.kind})`;
  stage.scene.add(pts);
  stage.onFrame((_dt, t) => {
    mat.uniforms.time!.value = t;
    mat.uniforms.px!.value = stage.renderer.getPixelRatio();
    const sun = stage.cascades.sun;
    (mat.uniforms.sunColor!.value as THREE.Color).copy(sun.color).multiplyScalar(sun.intensity * 0.5);
  });
  return pts;
}

// ── light shafts from a real opening ──
/** A volumetric shaft: the opening's quad extruded along the sun's direction (into the room), additive, fading along its
 *  length and toward its silhouette. Peak opacity 6 % indoors, 4 % outdoors (spec §2.9). */
export function addShaft(stage: Stage, o: { opening: THREE.Vector3[]; length: number; indoor?: boolean; motes?: number; peak?: number }): THREE.Mesh {
  const dir = sunVector(stage.look).negate();         // light travels away from the sun
  const [a, b, c, d] = o.opening as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  const far = [a, b, c, d].map((p) => p.clone().addScaledVector(dir, o.length));
  const P = [a, b, c, d, ...far];
  const pos = new Float32Array(P.flatMap((p) => [p.x, p.y, p.z]));
  const along = new Float32Array([0, 0, 0, 0, 1, 1, 1, 1]);
  const idx = [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('along', new THREE.BufferAttribute(along, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color() }, peak: { value: o.peak ?? (o.indoor ? 0.06 : 0.04) } },
    vertexShader: /* glsl */`attribute float along; varying float vAlong; varying vec3 vN; varying vec3 vV;
      void main(){ vAlong = along; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform vec3 color; uniform float peak; varying float vAlong; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.5); float a = peak * edge * (1.0 - vAlong) * smoothstep(0.0, 0.08, vAlong + 0.02);
        gl_FragColor = vec4(color * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'Light shaft';
  mesh.frustumCulled = false;
  mesh.userData.noCast = true;
  mesh.castShadow = false;
  stage.scene.add(mesh);
  stage.onFrame(() => {
    const sun = stage.cascades.sun;
    (mat.uniforms.color!.value as THREE.Color).copy(sun.color).multiplyScalar(sun.intensity);
  });
  if (o.motes) {
    const centre = new THREE.Vector3(); P.forEach((p) => centre.add(p)); centre.multiplyScalar(1 / 8);
    const box = new THREE.Box3().setFromPoints(P);
    addMotes(stage, { kind: 'dust', centre, size: box.getSize(new THREE.Vector3()).multiplyScalar(0.8), count: o.motes });
  }
  return mesh;
}
