// The walk's sky: a physical (Preetham) sky for the walk's sun, used three ways (walks spec §2.1; owner's addendum #2).
//
//  1. the visible dome, drawn every frame by the analytic shader (no texture, no banding source, zero bytes);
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
import { type Look, sunVector } from './looks.ts';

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
  u.showSunDisc!.value = 1; u.uDisc!.value = sunOn ? 4 : 0;
  // (the disc above crosses the bloom threshold without filling the frame)
  u.uDesat!.value = look.sky.desat ?? 0;   // the dome: per look (the review found the temple and Nehemiah skies ultramarine)

  const across = new THREE.Vector3(-sun.z, 0, sun.x);
  const horizonCool = horizon(sky1, across, s);
  const horizonWarm = sunOn ? horizon(sky1, sun, s) : horizonCool.clone();
  // below the horizon the visible dome shows haze, not sand: where the terrain and its far cards stop, a band of sand-coloured
  // ground read as a hard brown stripe on the horizon (REVIEW3 sky stripes)
  u.uGround!.value.lerp(horizonCool, 0.8);
  // haze toward a low sun is brighter, but not a lamp: cap it at 1.5× the cool side's luminance (2.2× washed the ark's
  // aerial stops and the tabernacle's look along the fence into the morning sun, review 11-23)
  const cap = 1.5 * lum(horizonCool) / Math.max(lum(horizonWarm), 1e-6);
  if (cap < 1) horizonWarm.multiplyScalar(cap);
  return {
    dome, env, horizonCool, horizonWarm, scale: s, solve: { A1, B1, E1, I, el },
    equirect: { width: EQ_W, height: EQ_H, data: second.data },
    dispose() { env.dispose(); dome.geometry.dispose(); (dome.material as THREE.Material).dispose(); },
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
