// Far layers as cards (walks spec §2.5 "far layers"; reference lesson 3): beyond the moving ground at ~1 km are
// haze-separated silhouette cards, BAKED AT LOAD from the walk's own height function and lit by the walk's own sun and
// sky — no painted or generated image; only the height numbers are worked out beforehand (far-data.ts).
//
// Each band [r0, r1] is built as a polar terrain mesh (with a cheap sun self-shadow ray-marched over the same height
// function), rendered once from the site centre into a cube, unrolled into a 360° strip (2048 × 256), and
// shown on an open cylinder at the band's distance. The height fog then hazes each card at its real distance, so the
// ridges separate into paler, cooler bands, and the cards' real distances give real parallax.
import * as THREE from 'three';
import type { Stage } from './stage.ts';
import { DISTANCE, sunVector } from './looks.ts';
import { yieldToUI } from '../yield.ts';
import { exposeFar, loadFarData, type FarBand, type FarData } from './far-data.ts';

export interface FarLayerOptions {
  /** the last word on the material of the ground before the first ridge */
  tuneApron?: (m: THREE.MeshStandardMaterial) => void;
  height: (x: number, z: number) => number;
  /** albedo (linear) at a point; `slope` is the height gradient's length */
  color: (x: number, z: number, h: number, slope: number, out: THREE.Color) => THREE.Color;
  bands: [number, number][];
  /** eye height the cards are baked from */
  eye?: number;
  angular?: number;
  radial?: number;
  shadowSteps?: number;
  apron?: { start: number; angular: number; rows: number; overlap: number };
  /** desktop only: strips at 4096 × 512 (one texel per screen pixel) for a walk whose mountains are the picture; 64 MB in all, so never on phones */
  sharp?: boolean;
  /** bare rock: the bake cuts clefts, crags and scree into the faces per pixel (GPU, at load), which the mesh is far too coarse to carry */
  crags?: boolean;
}

export function farLayout(stage: Stage, start: number) {
  const q = stage.tier === 'phone' ? DISTANCE.phone : DISTANCE.desktop;
  return {
    bands: DISTANCE.bands, angular: q.angular, radial: q.radial, shadowSteps: q.shadowSteps,
    apron: { start, angular: q.apron, rows: q.rows, overlap: DISTANCE.overlap },
  };
}

/** Clefts, crags and scree on a bare mountainside, in world metres. Only the strip bake runs it, once. */
export function cragMaterial(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCr = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCr;
float crH( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float crN( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( crH( i ), crH( i + vec3( 1, 0, 0 ) ), f.x ), mix( crH( i + vec3( 0, 1, 0 ) ), crH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( crH( i + vec3( 0, 0, 1 ) ), crH( i + vec3( 1, 0, 1 ) ), f.x ), mix( crH( i + vec3( 0, 1, 1 ) ), crH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float crF( vec3 p ) { return 0.5 * crN( p ) + 0.25 * crN( p * 2.1 + 3.0 ) + 0.15 * crN( p * 4.3 + 7.0 ) + 0.1 * crN( p * 8.9 + 11.0 ); }
// height of the rock's own relief: narrow upright gullies that wander, and broken ledges across them
float crRelief( vec3 p ) {
	float wander = 60.0 * crN( p * vec3( 0.006, 0.004, 0.006 ) );
	float gully = abs( crN( vec3( ( p.x + wander ) * 0.021, p.y * 0.0035, ( p.z - wander ) * 0.021 ) ) - 0.5 ) * 2.0;
	float fine = abs( crN( vec3( ( p.x - wander ) * 0.055, p.y * 0.010, ( p.z + wander ) * 0.055 ) ) - 0.5 ) * 2.0;
	return pow( gully, 0.55 ) * 26.0 + pow( fine, 0.6 ) * 9.0 + crF( p * vec3( 0.03, 0.075, 0.03 ) ) * 16.0;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	float crHigh = smoothstep( 14.0, 60.0, vCr.y ), crR = crRelief( vCr );
	float crCleft = 1.0 - smoothstep( 14.0, 30.0, crR );
	diffuseColor.rgb *= mix( 1.0, mix( 0.80, 1.22, smoothstep( 20.0, 44.0, crR ) ) * ( 1.0 - 0.42 * crCleft ), crHigh );
	// scree fans at the foot, paler than the wall above them
	diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.16 + vec3( 0.020, 0.014, 0.008 ), ( 1.0 - crHigh ) * smoothstep( 3.0, 12.0, vCr.y ) * crN( vCr * vec3( 0.03, 0.012, 0.03 ) ) );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		// the relief's gradient in the world, turned into the view: the sun picks out one side of every gully
		float e = 3.0; vec3 gr = vec3( crRelief( vCr + vec3( e, 0, 0 ) ) - crR, crRelief( vCr + vec3( 0, e, 0 ) ) - crR, crRelief( vCr + vec3( 0, 0, e ) ) - crR ) / e;
		vec3 nW = inverseTransformDirection( normal, viewMatrix ); gr -= nW * dot( gr, nW );
		nW = normalize( nW - gr * 0.62 * smoothstep( 10.0, 50.0, vCr.y ) );
		normal = normalize( ( viewMatrix * vec4( nW, 0.0 ) ).xyz );
	}`);
  };
  m.customProgramCacheKey = () => 'far-crags-1';
  return m;
}

// The packer and the live bake must sample exactly the same radial grid.
export const BAND_EXTENT = 1.08;

/** One band's numbers, the long way: height, mesh slope, and whether the sun reaches the point. */
export function workOutBand(o: Pick<FarLayerOptions, 'height' | 'shadowSteps'>, r0: number, r1: number, sun: THREE.Vector3, A: number, R: number,
  grid = bandGrid(o, r0, r1, A, R, false)): FarBand & { bits: Uint8Array } {
  const N = (A + 1) * (R + 1), height = new Float32Array(N), slope = new Float32Array(N), bits = new Uint8Array(Math.ceil(N / 8));
  const flat = Math.max(1e-4, Math.hypot(sun.x, sun.z));
  for (let i = 0; i < N; i++) {
    const k = i * 3, x = grid.pos[k]!, h = grid.pos[k + 1]!, z = grid.pos[k + 2]!;
    height[i] = h;
    slope[i] = grid.slope(i);
    // Geometric spacing keeps short gully shadows and reaches the next spur.
    let lit = true, d = (6 + Math.hypot(x, z) * .012) / flat;
    for (let j = 0; sun.y > 0 && j < (o.shadowSteps ?? 7); j++, d *= 1.72) {
      if (o.height(x + sun.x * d, z + sun.z * d) > h + sun.y * d) { lit = false; break; }
    }
    if (lit) bits[i >> 3]! |= 1 << (i & 7);
  }
  return { height, slope, bits, lit: (n) => (bits[n >> 3]! >> (n & 7) & 1) === 1 };
}

/** The stored numbers belong to this very height function: a few points of the band are worked out again and compared. */
function agrees(o: FarLayerOptions, data: FarData, i: number, r0: number, r1: number, A: number, R: number, band: FarBand): boolean {
  const [b0, b1] = data.header.bands[i] ?? [];
  if (data.header.A !== A || data.header.R !== R || b0 !== r0 || Math.abs(b1! - r1) > 1e-6) return false;
  for (let n = 0; n < 12; n++) {
    const ja = (n * 577) % A, jr = (n * 13) % (R + 1), r = r0 * (r1 / r0) ** (jr / R), a = (ja / A) * Math.PI * 2;
    if (Math.abs(o.height(Math.sin(a) * r, Math.cos(a) * r) - band.height[jr * (A + 1) + ja]!) > 0.05) return false;
  }
  return true;
}

/** The same washes, narrow pale paths and pockets of scrub on both sides of the join.
 * Use metres and a fixed seed. Fade unresolved dots to their mean before mip generation. */
function landMaterial(crags: boolean, fade?: [number, number]) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: !!fade });
  if (crags) cragMaterial(mat);
  if (fade) { mat.transparent = true; mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.SrcAlphaFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = THREE.ZeroFactor; mat.blendDstAlpha = THREE.OneFactor; }
  const prior = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prior.call(mat, shader, renderer);
    // In the main HDR pass the contact shader stores indirect light in alpha.
    // Here alpha means coverage. A solid sunlit face must still completely
    // hide the next ridge, including when the cube is filtered at a crest.
    if (!fade) shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight, 1.0);');
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vLand;
        float footprint = length(fwidth(p));
        float fold = walkNoise3(vec3(p * .004, 1.7));
        float wash = abs(walkNoise3(vec3(p * vec2(.006,.011) + fold * .82, 4.1)) - .5);
        float flood = 1. - smoothstep(.01,.09,wash);
        float track = (1. - smoothstep(.002,.016,wash)) * smoothstep(.38,.62,fold);
        float scrub = smoothstep(.63,.81,walkNoise3(vec3(p * .28, 9.5)) + .15 * flood);
        scrub = mix(scrub,.14, smoothstep(1.4,5.,footprint));
        diffuseColor.rgb *= 1. + .24 * (fold - .5) - .12 * flood - .34 * scrub + .28 * track;
      }`);
    // Laid over the painted hills and thinning out: it used to be cut into half-metre crumbs, a belt of speckles at the mountain's foot.
    // The picture's own alpha (indirect light, for the contact shade) is left as it was.
    if (fade) shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      gl_FragColor.a = 1. - smoothstep(${fade[0].toFixed(1)}, ${fade[1].toFixed(1)}, length(vLand));`);
  };
  mat.customProgramCacheKey = () => `land-${crags}-${fade?.join('-') ?? 'strip'}`;
  return mat;
}

function bandGrid(o: Pick<FarLayerOptions, 'height'>, r0: number, r1: number, A: number, R: number, live: boolean, stored?: FarBand | null) {
  const stride = A + 1, count = stride * (R + (live ? 1 : 2));
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const idx = new Uint32Array(6 * A * (R + (live ? 0 : 1)));
  for (let j = 0; j <= R; j++) {
    const r = r0 * (r1 / r0) ** (j / R);
    for (let i = 0; i <= A; i++) {
      const a = (i % A) / A * Math.PI * 2;
      const x = Math.sin(a) * r, z = Math.cos(a) * r, k = (j * stride + i) * 3;
      pos[k] = x; pos[k + 1] = stored?.height[j * stride + i] ?? o.height(x, z); pos[k + 2] = z;
    }
  }
  let n = 0;
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) {
    const a = j * stride + i, d = a + stride;
    idx[n++] = a; idx[n++] = d; idx[n++] = a + 1;
    idx[n++] = a + 1; idx[n++] = d; idx[n++] = d + 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  // Use the mesh gradient. Four extra height-field samples per vertex cost more than the whole apron.
  g.computeVertexNormals();
  const normals = g.getAttribute('normal');
  // Longitude zero has two vertices. Match both gradients before deriving
  // the rock colour or the join can read as a vertical seam due north.
  const seam = new THREE.Vector3(), end = new THREE.Vector3();
  for (let j = 0; j <= R; j++) {
    const i = j * stride;
    seam.fromBufferAttribute(normals, i).add(end.fromBufferAttribute(normals, i + A)).normalize();
    normals.setXYZ(i, seam.x, seam.y, seam.z);
    normals.setXYZ(i + A, seam.x, seam.y, seam.z);
  }
  const slope = (i: number) => Math.hypot(normals.getX(i), normals.getZ(i)) / Math.max(normals.getY(i), 1e-4);
  return { g, pos, col, normals, idx, stride, slope };
}

function bandMesh(o: FarLayerOptions, r0: number, r1: number, sun: THREE.Vector3 | null, bi = 0, data: FarData | null = null): THREE.Mesh {
  const live = !sun;
  const A = live ? o.apron!.angular : o.angular ?? 720, R = live ? o.apron!.rows : o.radial ?? 48;
  let band = sun && data?.header.bands[bi] ? data.band(bi, sun) : null;
  if (band && !agrees(o, data!, bi, r0, r1, A, R, band)) band = null;
  const grid = bandGrid(o, r0, r1, A, R, live, band);
  const { g, pos, col, normals, idx, stride } = grid;
  if (sun && !band) {
    if (data) console.warn('walk-far: the stored hills do not match this walk; working them out (scripts/far-data.mjs)');
    band = workOutBand(o, r0, r1, sun, A, R, grid);
  }
  const c = new THREE.Color();
  for (let i = 0; i < stride * (R + 1); i++) {
    const k = i * 3, x = pos[k]!, h = pos[k + 1]!, z = pos[k + 2]!;
    o.color(x, z, h, band ? band.slope[i]! : grid.slope(i), c);
    if (band && !band.lit(i)) c.multiplyScalar(.48);
    c.toArray(col, k);
  }
  if (live) {
    // Begin underneath the square near grid and emerge gradually, before its edge.
    for (let i = 0; i < stride; i++) pos[3 * i + 1]! -= 2;
  } else {
    // Close the near cut downwards *after* computing normals. From the bake eye a rising
    // slope can otherwise project to a ribbon with transparent sky under its entire length.
    const row = stride * (R + 1);
    let n = 6 * A * R;
    for (let i = 0; i <= A; i++) {
      const d = row + i;
      pos[d * 3] = pos[i * 3]!; pos[d * 3 + 1] = (o.eye ?? 2) - .21 * r0; pos[d * 3 + 2] = pos[i * 3 + 2]!;
      col.copyWithin(d * 3, i * 3, i * 3 + 3);
      normals.setXYZ(d, normals.getX(i), normals.getY(i), normals.getZ(i));
      if (i === A) break;
      idx[n++] = i; idx[n++] = i + 1; idx[n++] = d;
      idx[n++] = i + 1; idx[n++] = d + 1; idx[n++] = d;
    }
  }
  const m = landMaterial(!live && !!o.crags, live ? [r1 - o.apron!.overlap, r1] : undefined);
  if (!live) m.side = THREE.DoubleSide;
  return new THREE.Mesh(g, m);
}

export function addFarLayers(stage: Stage, o: FarLayerOptions): THREE.Group {
  exposeFar(o, workOutBand);
  const group = new THREE.Group();
  group.name = 'Far layers (cards baked at load)';
  const eye = o.eye ?? 2;
  const k = o.sharp && stage.tier !== 'phone' ? 2 : 1, W = 2048 * k, H = 256 * k;   // a phone's 512 px cube holds 2048 px round the horizon: a strip of 1024 threw half away, and the hills were a smear
  const renderer = stage.renderer;

  // The near end moves with the reader's eye. Only the distant silhouettes use baked perspective.
  const apron = o.apron && bandMesh(o, o.apron.start, o.bands[0]![0] + o.apron.overlap, null);
  if (apron) {
    o.tuneApron?.(apron.material as THREE.MeshStandardMaterial);
    apron.renderOrder = -490;   // over the cards, under everything else that is see-through
    apron.name = 'Ground to the first ridge (illustrative)';
    apron.userData = { dynamic: true, noCast: true, noLightmap: true, noWear: true };
  }

  // Cards per variant, kept: re-baking on every switch re-ran the height field and its sun march — 3.1 s of
  // naturalCubits in one frame at Nehemiah's switch to the Dedication on a 4× throttled phone (walk-perf 11-23)
  const cache = new Map<string, THREE.Object3D[]>();
  // The hills' numbers come from a small file; until it is here nothing is drawn, and the warm-up waits for it (stage.beforeWarm).
  let data: FarData | null = null, arrived = false;
  const early: (() => void)[] = [];
  const show = (variant: string | null) => {
    if (!arrived) return;
    const key = variant ?? '';
    if (!cache.has(key)) cache.set(key, bake(stage.look, stage.sky.env));
    group.clear();
    if (apron) group.add(apron);
    for (const c of cache.get(key)!) group.add(c);
  };
  const bake = (look: typeof stage.look, env: THREE.Texture | null): THREE.Object3D[] => {
    const out: THREE.Object3D[] = [];
    const sun = sunVector(look);
    const lightScene = new THREE.Scene();
    lightScene.environment = env;
    lightScene.environmentIntensity = 1;   // same outdoor fill as the live overlap
    const dl = new THREE.DirectionalLight(look.sun.color, look.sun.on === false ? 0 : look.sun.intensity * (look.sun.far ?? 1));
    dl.position.copy(sun).multiplyScalar(100);
    lightScene.add(dl);
    const bands = [...o.bands].sort((a, b) => b[0] - a[0]);
    bands.forEach(([r0, r1], bi) => {
      // each band's mesh runs on past its far edge, so its silhouette is a ridge and not the band's cut
      const mesh = bandMesh(o, r0, r1 * BAND_EXTENT, look.sun.on === false ? new THREE.Vector3() : sun, bi, data);
      lightScene.add(mesh);
      // elevation range seen from the centre
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
      let tMin = Infinity, tMax = -Infinity;
      for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i), p.getZ(i));
        const t = (p.getY(i) - eye) / d;
        tMin = Math.min(tMin, t); tMax = Math.max(tMax, t);
      }
      tMin = Math.max(tMin, bi === bands.length - 1 ? -0.16 : -0.08) - 0.004; tMax = tMax + 0.01;
      const cube = new THREE.WebGLCubeRenderTarget(stage.tier === 'phone' ? 512 : 1024, { type: THREE.HalfFloatType });
      const cam = new THREE.CubeCamera(r0 * 0.4, r1 * 2, cube);
      cam.position.set(0, eye, 0);
      lightScene.add(cam);
      const prevClear = renderer.getClearAlpha();
      const prevColor = renderer.getClearColor(new THREE.Color());
      renderer.setClearColor(0x000000, 0);
      cam.update(renderer, lightScene);
      lightScene.remove(cam, mesh);
      const strip = new THREE.WebGLRenderTarget(W, H, { wrapS: THREE.RepeatWrapping, depthBuffer: false, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      const mat = new THREE.ShaderMaterial({
        uniforms: { tCube: { value: cube.texture }, tMin: { value: tMin }, tMax: { value: tMax }, texel: { value: new THREE.Vector2(1 / W, 1 / H) } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform samplerCube tCube; uniform float tMin, tMax; uniform vec2 texel; varying vec2 vUv;
          vec4 coverage(vec2 uv){
            float az = uv.x * 6.28318530718; float el = atan(mix(tMin, tMax, uv.y));
            vec3 d = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el));
            vec4 c = textureCube(tCube, d);
            // Opaque terrain over transparent black is already premultiplied after cube filtering.
            return c;
          }
          void main(){
            // Four subpixel samples retain fractional ridge coverage. The previous step(.5, alpha) threw away
            // the cube sampler's soft edge, and the card's alphaTest cut the line into hard phone-sized blocks.
            vec2 d = texel * 0.25;
            vec4 c = (coverage(vUv + d) + coverage(vUv - d)
              + coverage(vUv + vec2(d.x, -d.y)) + coverage(vUv + vec2(-d.x, d.y))) * 0.25;
            gl_FragColor = c;
          }`,
        depthTest: false, depthWrite: false,
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
      const qs = new THREE.Scene(); qs.add(quad);
      renderer.setRenderTarget(strip);
      renderer.clear();
      renderer.render(qs, new THREE.Camera());
      renderer.setRenderTarget(null);
      renderer.setClearColor(prevColor, prevClear);
      cube.dispose(); mat.dispose(); quad.geometry.dispose();
      mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();

      const R = Math.sqrt(r0 * r1) * 0.92;
      const y0 = eye + R * tMin, y1 = eye + R * tMax;
      const geo = new THREE.CylinderGeometry(R, R, y1 - y0, stage.tier === 'phone' ? 128 : 256, 1, true);
      const tex = strip.texture;
      tex.colorSpace = THREE.LinearSRGBColorSpace;
      // Bands are already sorted back to front; blend the ridge's coverage without writing a hard depth edge.
      const card = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.BackSide, fog: true }));
      // Keep stored texels premultiplied through filtering/mip generation. MeshBasic's fog/tone mapping needs
      // straight colour, then its premultiplied_alpha_fragment restores premultiplication exactly once for blending.
      card.material.defines = { ...card.material.defines, WALK_RIDGE: '' };
      card.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.rgb /= max(diffuseColor.a, 0.00001);\n // the card\'s lower edge is where its terrain band is cut, not a horizon: fade it out so it never shows as a hard stripe\n diffuseColor.a *= smoothstep( 0.0, 0.08, vMapUv.y );');
      };
      card.material.customProgramCacheKey = () => 'far-card-premultiplied';
      card.position.y = (y0 + y1) / 2;
      card.name = `Far card ${bi} (${r0}–${r1} m)`;
      card.frustumCulled = false;
      card.renderOrder = -500 + bi;
      card.userData.noCast = true;
      card.castShadow = false; card.receiveShadow = false;
      out.push(card);
    });
    return out;
  };
  stage.scene.add(group);
  const stored = loadFarData(stage.walk, stage.tier !== 'phone');
  stage.beforeWarm(stored.then(async (d) => {
    data = d; arrived = true;
    show(stage.variant);
    for (const job of early) { await yieldToUI(); job(); }
  }));
  // The stage ticks before the scene pass, including frozen captures and variant changes.
  stage.onFrame?.((_dt, time) => stage.sky.updateWeather(time));
  stage.onVariant((v) => show(v));
  stage.onPrewarm((v, look, sky) => {
    const job = () => { const key = v ?? ''; if (!cache.has(key)) cache.set(key, bake(look, sky.env)); };
    if (arrived) job(); else early.push(job);
  });
  return group;
}
