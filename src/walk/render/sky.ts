// The walk's sky: a physical (Preetham) sky for the walk's sun, used three ways (walks spec §2.1; owner's addendum #2).
//
//  1. the visible dome, drawn every frame by the analytic shader and a small procedural weather map;
//  2. the image-based light: the same sky rendered once into a small cube with the sun disc left out (so the sun is not
//     counted twice) and the lower hemisphere filled with the radiance of the walk's own sunlit ground, prefiltered;
//  3. the Blender bake's world: the same lighting copy written out as an equirectangular .hdr (exportSkyHdr), so the
//     baked bounce and the live light come from one sky.
//
// The sky's brightness is not a hand-set number: it is solved so that a vertical mid-grey wall in full sun is
// `look.ratio` times brighter than the same wall in shadow (spec §2.1: 4:1–6:1), counting sky light and ground bounce.
// Fog colours are read off the same sky, at the horizon, toward and across the sun (§2.4).
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { DISTANCE, type Look, sunVector } from './looks.ts';

export interface SkyResult {
  dome: Sky;
  /** the ratio solve's terms, for review */
  solve?: { A1: number; B1: number; E1: number; I: number; el: number };
  env: THREE.Texture;
  /** linear radiance at the horizon across the sun (cool) and toward it (warm) */
  horizonCool: THREE.Color;
  horizonWarm: THREE.Color;
  /** the lighting copy as float RGB equirect (Blender convention), for the bake */
  equirect: { width: number; height: number; data: Float32Array };
  scale: number;
  updateWeather(t: number): void;
  dispose(): void;
}

const EQ_W = 256, EQ_H = 128;

function makeDome(look: Look, sun: THREE.Vector3): Sky {
  const sky = new Sky();
  sky.name = 'Sky (physical)';
  sky.scale.setScalar(10);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  const m = sky.material as THREE.ShaderMaterial;
  const u = m.uniforms as Record<string, THREE.IUniform>;
  u.turbidity!.value = look.sky.turbidity;
  u.rayleigh!.value = look.sky.rayleigh;
  u.mieCoefficient!.value = look.sky.mie;
  u.mieDirectionalG!.value = look.sky.mieG;
  u.sunPosition!.value.copy(sun);
  u.cloudCoverage!.value = look.sky.clouds;
  u.cloudDensity!.value = look.sky.clouds > 0.8 ? 0.95 : 0.5;
  u.cloudElevation!.value = 0.6;
  u.time!.value = 0;
  u.uScale = { value: 1 };
  u.uGround = { value: new THREE.Color(0, 0, 0) };
  u.uDesat = { value: 0 };
  u.uDisc = { value: 0 };
  u.uSunOn = { value: look.sun.on === false ? 0 : 1 };
  m.fragmentShader = m.fragmentShader
    .replace('uniform float time;', 'uniform float time;\nuniform float uScale;\nuniform float uDesat;\nuniform vec3 uGround;\nuniform float uDisc;\nuniform float uSunOn;')
    // a soft sun: the disc's edge feathers outward over about twice its radius (three's disc is a hard-edged white coin)
    .replace('float sundisc = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta ) * showSunDisc;', 'float sundisc = ( smoothstep( sunAngularDiameterCos - 0.00007, sunAngularDiameterCos + 0.00001, cosTheta ) * 0.8 + 0.2 * smoothstep( sunAngularDiameterCos - 0.0006, sunAngularDiameterCos, cosTheta ) ) * showSunDisc;')
    .replace('L0 += ( vSunE * 19000.0 * Fex ) * sundisc;', '')
    .replace('gl_FragColor = vec4( texColor, 1.0 );', `
      vec3 skyC = texColor * uScale;
      skyC = mix( skyC, vec3( dot( skyC, vec3( 0.2126, 0.7152, 0.0722 ) ) ), uDesat );
      skyC += sundisc * uDisc * uSunOn * Fex / max( max( Fex.r, Fex.g ), max( Fex.b, 1e-4 ) );
      skyC = mix( skyC, uGround, ( 1.0 - smoothstep( -0.06, 0.0, direction.y ) ) );
      gl_FragColor = vec4( skyC, 1.0 );`);
  m.fog = false;
  m.toneMapped = false;
  return sky;
}

/** Sky only (no ground), per unit scale: equirect read back to the CPU. */
function renderEquirect(renderer: THREE.WebGLRenderer, dome: Sky, size: number): { cube: THREE.WebGLCubeRenderTarget; data: Float32Array } {
  const scene = new THREE.Scene();
  scene.add(dome);
  const cube = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
  const cam = new THREE.CubeCamera(0.1, 100, cube);
  scene.add(cam);
  cam.update(renderer, scene);
  scene.remove(dome);

  // cube → equirect in Blender's convention (see exportSkyHdr), read back as float
  const rt = new THREE.WebGLRenderTarget(EQ_W, EQ_H, { type: THREE.FloatType });
  const mat = new THREE.ShaderMaterial({
    uniforms: { tCube: { value: cube.texture } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform samplerCube tCube; varying vec2 vUv;
      void main(){
        float phi = (vUv.x - 0.5) * 6.28318530718; float th = (vUv.y - 0.5) * 3.14159265359;
        vec3 b = vec3(-cos(th) * cos(phi), cos(th) * sin(phi), sin(th));
        vec3 d = vec3(b.x, b.z, -b.y);
        gl_FragColor = vec4(textureCube(tCube, d).rgb, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const qs = new THREE.Scene(); qs.add(quad);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(qs, new THREE.Camera());
  const data = new Float32Array(EQ_W * EQ_H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, EQ_W, EQ_H, data);
  renderer.setRenderTarget(prev);
  rt.dispose(); mat.dispose(); quad.geometry.dispose();
  return { cube, data };
}

/** three's (x east, y up, z north) direction of equirect texel (i, j), j = 0 is the bottom row. */
function dirOf(i: number, j: number, out: THREE.Vector3) {
  const phi = ((i + 0.5) / EQ_W - 0.5) * Math.PI * 2;
  const th = ((j + 0.5) / EQ_H - 0.5) * Math.PI;
  const bx = -Math.cos(th) * Math.cos(phi), by = Math.cos(th) * Math.sin(phi), bz = Math.sin(th);
  return out.set(bx, bz, -by);
}

/** Cosine-weighted irradiance of the sky-only equirect on a surface with normal n (upper hemisphere of the sky). */
function irradiance(data: Float32Array, n: THREE.Vector3): THREE.Color {
  const d = new THREE.Vector3();
  let r = 0, g = 0, b = 0;
  for (let j = EQ_H / 2; j < EQ_H; j++) {
    const th = ((j + 0.5) / EQ_H - 0.5) * Math.PI;
    const dOmega = Math.cos(th) * (Math.PI / EQ_H) * (2 * Math.PI / EQ_W);
    for (let i = 0; i < EQ_W; i++) {
      const c = Math.max(0, dirOf(i, j, d).dot(n));
      if (c <= 0) continue;
      const k = (j * EQ_W + i) * 4, w = c * dOmega;
      r += data[k]! * w; g += data[k + 1]! * w; b += data[k + 2]! * w;
    }
  }
  return new THREE.Color(r, g, b);
}
const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

function horizon(data: Float32Array, toward: THREE.Vector3, scale: number): THREE.Color {
  // average a band 1–4° above the horizon within ±12° of the bearing
  const d = new THREE.Vector3(), out = new THREE.Color(); let n = 0;
  const flat = new THREE.Vector3(toward.x, 0, toward.z).normalize();
  for (let j = EQ_H / 2; j < EQ_H / 2 + 3; j++) for (let i = 0; i < EQ_W; i++) {
    dirOf(i, j, d);
    const f = new THREE.Vector3(d.x, 0, d.z).normalize();
    if (f.dot(flat) < Math.cos(THREE.MathUtils.degToRad(12))) continue;
    const k = (j * EQ_W + i) * 4;
    out.r += data[k]!; out.g += data[k + 1]!; out.b += data[k + 2]!; n++;
  }
  return n ? out.multiplyScalar(scale / n) : out;
}

/** Visible weather on a shallow dome. One small linear RGBA8 map stores low cloud
 * opacity, sun-facing relief and high wisps. The sky shader advects it between
 * updates, so panning and wind stay smooth even at one weather update per second.
 * Only called AFTER the lighting copy and equirectangular export are complete. */
function weatherMap(renderer: THREE.WebGLRenderer, dome: Sky, look: Look, sun: THREE.Vector3,
  cool: THREE.Color, warm: THREE.Color, phone: boolean) {
  const size = phone ? DISTANCE.phoneCloudWidth : DISTANCE.cloudWidth;
  const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false });
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  const { seed, heaps, cirrus } = look.weather;
  const span = 8.4, high = phone ? 0 : DISTANCE.cirrusSpeed;
  const wind = new THREE.Vector4(1, .38, high, .38 * high).multiplyScalar(DISTANCE.wind / span);
  const drift = new THREE.Vector4(), travel = new THREE.Vector4(), next = new THREE.Vector4();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      offset: { value: travel }, facing: { value: new THREE.Vector2(sun.x, sun.z).normalize() },
      coverage: { value: heaps }, seed: { value: seed },
    },
    defines: phone ? { LOW_ONLY: 1 } : {},
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform vec4 offset;
      uniform vec2 facing;
      uniform float seed, coverage;
      float grain(vec2 p) {
        vec3 h = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
        h += dot(h,h.yzx + 33.33);
        return fract((h.x + h.y) * h.z);
      }
      float field(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
                   mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
      }
      float mass(vec2 p) {
        return .60 * field(p) + .27 * field(2.24*p + 13.) + .13 * field(5.13*p - 17.);
      }
      void main() {
        vec2 origin = vec2(9.4,3.7) * seed;
        vec2 p = ((vUv - .5 - offset.xy) * ${span} + origin) * 3.75;
        float body = mass(p), sunward = mass(p + .29 * facing);
        float edge = .77 - .61 * coverage;
        float opacity = smoothstep(edge - .06, edge + .115, body);
        float light = clamp(.49 + 2.7*(body - sunward) - .65*(body - edge), 0., 1.);
        float veil = 0.;
        #ifndef LOW_ONLY
          vec2 q = (vUv - .5 - offset.zw) * ${span} + origin;
          q.y += .31*q.x + .15*field(q*1.9);
          veil = smoothstep(.39, .83, mass(q * vec2(1.8,11.)));
        #endif
        gl_FragColor = vec4(opacity, light, veil, 1.);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const plane = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(plane, mat);
  quad.frustumCulled = false;
  scene.add(quad);
  const m = dome.material as THREE.ShaderMaterial;
  Object.assign(m.uniforms, {
    uWeather: { value: target.texture }, uDrift: { value: drift }, uHigh: { value: cirrus },
    uCool: { value: cool }, uWarm: { value: warm }, uSunTint: { value: new THREE.Color(look.sun.color) },
  });
  // The physical shader's stock clouds are static. Keep them in the two lighting passes only.
  m.uniforms.cloudCoverage!.value = 0;
  m.fragmentShader = m.fragmentShader
    .replace('uniform float uScale;', `uniform float uScale, uHigh;
      uniform sampler2D uWeather; uniform vec4 uDrift; uniform vec3 uCool, uWarm, uSunTint;`)
    .replace('skyC += sundisc * uDisc', `
      // Compress radiance before bloom, keeping RGB ratios and the physical disc separate.
      float Y = dot(skyC, vec3(.2126,.7152,.0722));
      float extra = max(Y - ${DISTANCE.skyKnee}, 0.);
      skyC *= 1. - extra * (extra / (${DISTANCE.skyCeiling - DISTANCE.skyKnee} + extra)) / max(Y, .00001);
      vec3 air = mix(uCool, uWarm, pow(max(cosTheta, 0.), 4.));
      skyC = mix(air, skyC, smoothstep(.0, .21, direction.y));
      vec2 uvAir = .5 + direction.xz / ((.25 + max(direction.y,0.)) * ${span});
      vec2 cloud = texture2D(uWeather, uvAir - uDrift.xy).rg;
      float above = smoothstep(.035,.24,direction.y);
      vec3 lit = mix(air, uSunTint * 1.55, .80 * uSunOn);
      vec3 shade = mix(uCool, skyC, .30) * .73;
      ${phone ? '' : 'skyC = mix(skyC, lit, texture2D(uWeather, uvAir - uDrift.zw).b * uHigh * above);'}
      float cover = cloud.r * above;
      skyC = mix(skyC, mix(shade, lit, cloud.g), cover * .88);
      skyC += uSunTint * (${DISTANCE.glare} * uSunOn * exp(-1250. * max(0., 1.-cosTheta))) * (1. - cover);
      skyC += sundisc * (1. - .95 * cover) * uDisc`)
    .replace('skyC = mix( skyC, uGround, ( 1.0 - smoothstep( -0.06, 0.0, direction.y ) ) );', '');
  m.needsUpdate = true;
  let last = -Infinity;
  function update(t: number) {
    const interval = DISTANCE.cloudSeconds;
    const tick = Math.floor(t / interval) * interval;
    // Shift the map by whole texels only. Between updates each layer keeps
    // its own fractional wind displacement, including across a shotAt seek.
    drift.copy(wind).multiplyScalar(t);
    if (last === tick) { drift.sub(travel); return; }
    next.copy(wind).multiplyScalar(tick * size).round().divideScalar(size);
    drift.sub(next);
    if (Number.isFinite(last) && next.equals(travel)) { last = tick; return; }
    travel.copy(next);
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      last = tick;
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  update(0);
  return { update, dispose() { target.dispose(); mat.dispose(); plane.dispose(); } };
}

export function buildSky(renderer: THREE.WebGLRenderer, look: Look, envSize: number): SkyResult {
  const sun = sunVector(look);
  const sunOn = look.sun.on !== false;
  const dome = makeDome(look, sun);
  const u = (dome.material as THREE.ShaderMaterial).uniforms as Record<string, THREE.IUniform>;

  // pass 1: sky only at unit scale, no disc, no ground
  u.showSunDisc!.value = 0; u.uScale!.value = 1; u.uGround!.value.setRGB(0, 0, 0); u.uDisc!.value = 0;
  const first = renderEquirect(renderer, dome, 64);
  first.cube.dispose();
  const sky1 = first.data;

  const I = sunOn ? look.sun.intensity : 0;
  const el = THREE.MathUtils.degToRad(look.sun.elevation);
  const ground = new THREE.Color(look.sky.ground); // linear albedo
  const a = lum(ground);
  const up = new THREE.Vector3(0, 1, 0);
  const flat = new THREE.Vector3(sun.x, 0, sun.z).normalize();
  const A1 = lum(irradiance(sky1, flat));                       // sunlit wall's sky share
  const B1 = lum(irradiance(sky1, flat.clone().negate()));      // shadowed wall's sky share
  const E1 = lum(irradiance(sky1, up));
  let s: number;
  if (I > 0) {
    // E_lit = I cos el + s A1 + G, E_shadow = s B1 + G, G = a (I sin el + s E1) / 2 (ground seen by a wall)
    const R = look.ratio;
    s = (I * Math.cos(el) + (1 - R) * a * I * Math.sin(el) / 2) / (R * B1 + (R - 1) * a * E1 / 2 - A1);
    if (!(s > 0)) s = 0.25 * I / Math.max(E1, 1e-6);
    // Under a hazy sky the sunlit wall sees a bright aureole (A1 large) and the denominator can approach zero: Nehemiah's
    // Building morning solved to a sky giving 3× the sun's light on the ground, and every surface went white with no
    // shadows. A clear sky's light on the ground stays near a quarter of the sun's: hold it there at most. (Tabernacle
    // and ark solve to just under this bound, so they are unchanged.)
    s = Math.min(s, 0.26 * I / Math.max(E1, 1e-6));
  } else {
    // overcast: no sun; an overcast sky gives about a third of a clear morning's light on the ground
    s = 0.55 / Math.max(E1, 1e-6);
  }
  const groundRadiance = ground.clone().multiplyScalar((I * Math.max(0, Math.sin(el)) + s * E1) / Math.PI);

  // pass 2: the lighting copy, sun disc out, ground in
  // the lighting copy 35 % less saturated than the sky you see (tech roadmap §3.6): its blue was the only fill, baked
  // into every shaded texel and then tinted blue again by the grade — the mint and teal shade
  u.uScale!.value = s; u.uGround!.value.copy(groundRadiance); u.uDesat!.value = 0.7;
  const second = renderEquirect(renderer, dome, envSize);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromCubemap(second.cube.texture).texture;
  pmrem.dispose();
  second.cube.dispose();

  // the visible dome: disc in, bright enough to cross the bloom threshold but not a flashlight
  u.showSunDisc!.value = 1; u.uDisc!.value = sunOn ? DISTANCE.disc : 0;
  // (the disc above crosses the bloom threshold without filling the frame)
  u.uDesat!.value = look.sky.desat ?? 0;   // the dome: per look (the review found the temple and Nehemiah skies ultramarine)

  const across = new THREE.Vector3(-sun.z, 0, sun.x);
  const horizonCool = horizon(sky1, across, s);
  const horizonWarm = sunOn ? horizon(sky1, sun, s) : horizonCool.clone();
  // One directional horizon for the visible dome and all fogged surfaces.
  // A low-sun Preetham sample can be many times brighter than the land.
  horizonCool.multiplyScalar(Math.min(1, DISTANCE.horizon / Math.max(lum(horizonCool), 1e-6)));
  if (sunOn) {
    horizonCool.multiply(new THREE.Color(.92, .98, 1.05));
    horizonWarm.multiply(new THREE.Color(1.08, .97, .83));
    horizonWarm.multiplyScalar(Math.min(1, DISTANCE.warmRatio * lum(horizonCool) / Math.max(lum(horizonWarm), 1e-6)));
  } else horizonWarm.copy(horizonCool);
  const weather = weatherMap(renderer, dome, look, sun, horizonCool, horizonWarm, envSize <= 64);
  return {
    updateWeather: weather.update,
    dome, env, horizonCool, horizonWarm, scale: s, solve: { A1, B1, E1, I, el },
    equirect: { width: EQ_W, height: EQ_H, data: second.data },
    dispose() { weather.dispose(); env.dispose(); dome.geometry.dispose(); (dome.material as THREE.Material).dispose(); },
  };
}

/** Radiance HDR (RGBE) of the lighting copy, top row first, in Blender's equirect convention. */
export function exportSkyHdr(eq: SkyResult['equirect']): Uint8Array {
  const head = new TextEncoder().encode(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${eq.height} +X ${eq.width}\n`);
  const out = new Uint8Array(head.length + eq.width * eq.height * 4);
  out.set(head);
  let o = head.length;
  for (let row = eq.height - 1; row >= 0; row--) {
    for (let i = 0; i < eq.width; i++) {
      const k = (row * eq.width + i) * 4;
      const r = eq.data[k]!, g = eq.data[k + 1]!, b = eq.data[k + 2]!;
      const m = Math.max(r, g, b);
      if (m < 1e-32) { o += 4; continue; }
      const e = Math.ceil(Math.log2(m) + 1e-9);
      const f = 256 / 2 ** e;
      out[o++] = Math.min(255, Math.floor(r * f)); out[o++] = Math.min(255, Math.floor(g * f));
      out[o++] = Math.min(255, Math.floor(b * f)); out[o++] = e + 128;
    }
  }
  return out;
}
