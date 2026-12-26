// Far layers as cards (walks spec §2.5 "far layers"; reference lesson 3): everything beyond ~400 m is a few
// haze-separated silhouette cards, BAKED AT LOAD from the walk's own height function and lit by the walk's own sun and
// sky — no painted or generated image, zero shipped bytes.
//
// Each band [r0, r1] is built as a polar terrain mesh (with a cheap sun self-shadow ray-marched over the same height
// function), rendered once from the site centre into a cube, unrolled into a 360° strip (2048 × 256; phone 1024), and
// shown on an open cylinder at the band's distance. The height fog then hazes each card at its real distance, so the
// ridges separate into paler, cooler bands, and the cards' real distances give real parallax.
import * as THREE from 'three';
import type { Stage } from './stage.ts';
import { sunVector } from './looks.ts';

export interface FarLayerOptions {
  height: (x: number, z: number) => number;
  /** albedo (linear) at a point; `slope` is the height gradient's length */
  color: (x: number, z: number, h: number, slope: number, out: THREE.Color) => THREE.Color;
  bands: [number, number][];
  /** eye height the cards are baked from */
  eye?: number;
  angular?: number;
  radial?: number;
  /** desktop only: strips at 4096 × 512 (one texel per screen pixel) for a walk whose mountains are the picture; 64 MB in all, so never on phones */
  sharp?: boolean;
  /** bare rock: the bake cuts clefts, crags and scree into the faces per pixel (GPU, at load), which the mesh is far too coarse to carry */
  crags?: boolean;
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

function bandMesh(o: FarLayerOptions, r0: number, r1: number, sun: THREE.Vector3): THREE.Mesh {
  const A = o.angular ?? 720, R = o.radial ?? 48;
  const pos = new Float32Array((A + 1) * (R + 1) * 3);
  const col = new Float32Array((A + 1) * (R + 1) * 3);
  const c = new THREE.Color();
  const sunFlat = Math.hypot(sun.x, sun.z), tanSun = sun.y / Math.max(sunFlat, 1e-4);
  for (let j = 0; j <= R; j++) {
    const r = r0 * (r1 / r0) ** (j / R);
    for (let i = 0; i <= A; i++) {
      const a = (i / A) * Math.PI * 2;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      const h = o.height(x, z);
      const e = r * 0.004;
      const slope = Math.hypot(o.height(x + e, z) - o.height(x - e, z), o.height(x, z + e) - o.height(x, z - e)) / (2 * e);
      o.color(x, z, h, slope, c);
      // self-shadow: march toward the sun over the height field
      let lit = 1;
      for (let k = 1; k <= 20; k++) {
        const d = k * (8 + r * 0.02);
        const hx = x + (sun.x / sunFlat) * d, hz = z + (sun.z / sunFlat) * d;
        if (o.height(hx, hz) > h + d * tanSun) { lit = 0.38; break; }
      }
      const k = (j * (A + 1) + i) * 3;
      pos[k] = x; pos[k + 1] = h; pos[k + 2] = z;
      col[k] = c.r * lit; col[k + 1] = c.g * lit; col[k + 2] = c.b * lit;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) {
    const a = j * (A + 1) + i, b = a + 1, d = a + A + 1, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, fog: false });
  return new THREE.Mesh(g, o.crags ? cragMaterial(m) : m);
}

export function addFarLayers(stage: Stage, o: FarLayerOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Far layers (cards baked at load)';
  const eye = o.eye ?? 2;
  const k = o.sharp && stage.tier !== 'phone' ? 2 : 1, W = (stage.tier === 'phone' ? 1024 : 2048) * k, H = (stage.tier === 'phone' ? 128 : 256) * k;
  const renderer = stage.renderer;

  // Cards per variant, kept: re-baking on every switch re-ran the height field and its sun march — 3.1 s of
  // naturalCubits in one frame at Nehemiah's switch to the Dedication on a 4× throttled phone (walk-perf 11-23)
  const cache = new Map<string, THREE.Object3D[]>();
  const show = (variant: string | null) => {
    const key = variant ?? '';
    if (!cache.has(key)) cache.set(key, bake(stage.look, stage.sky.env));
    group.clear();
    for (const c of cache.get(key)!) group.add(c);
  };
  const bake = (look: typeof stage.look, env: THREE.Texture | null): THREE.Object3D[] => {
    const out: THREE.Object3D[] = [];
    const sun = sunVector(look);
    const lightScene = new THREE.Scene();
    lightScene.environment = env;
    lightScene.environmentIntensity = 0.45;   // a touch less sky fill on far rock keeps its modelling through the haze
    const dl = new THREE.DirectionalLight(look.sun.color, look.sun.on === false ? 0 : look.sun.intensity);
    dl.position.copy(sun).multiplyScalar(100);
    lightScene.add(dl);
    const bands = [...o.bands].sort((a, b) => b[0] - a[0]);
    bands.forEach(([r0, r1], bi) => {
      // each band's mesh runs on past its far edge, so its silhouette is a ridge and not the band's cut
      const mesh = bandMesh(o, r0, r1 * 1.6, sun);
      lightScene.add(mesh);
      // elevation range seen from the centre
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
      let tMin = Infinity, tMax = -Infinity;
      for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i), p.getZ(i));
        const t = (p.getY(i) - eye) / d;
        tMin = Math.min(tMin, t); tMax = Math.max(tMax, t);
      }
      tMin = Math.max(tMin, -0.08) - 0.004; tMax = tMax + 0.01;
      const cube = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
      const cam = new THREE.CubeCamera(r0 * 0.4, r1 * 2, cube);
      cam.position.set(0, eye, 0);
      lightScene.add(cam);
      const prevClear = renderer.getClearAlpha();
      const prevColor = renderer.getClearColor(new THREE.Color());
      renderer.setClearColor(0x000000, 0);
      cam.update(renderer, lightScene);
      lightScene.remove(cam, mesh);
      const strip = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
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
      const geo = new THREE.CylinderGeometry(R, R, y1 - y0, 256, 1, true);
      const tex = strip.texture;
      tex.colorSpace = THREE.LinearSRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      // Bands are already sorted back to front; blend the ridge's coverage without writing a hard depth edge.
      const card = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.BackSide, fog: true }));
      // Keep stored texels premultiplied through filtering/mip generation. MeshBasic's fog/tone mapping needs
      // straight colour, then its premultiplied_alpha_fragment restores premultiplication exactly once for blending.
      card.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.rgb /= max(diffuseColor.a, 0.00001);\n // the card\'s lower edge is where its terrain band is cut, not a horizon: fade it out so it never shows as a hard stripe\n diffuseColor.a *= smoothstep( 0.0, 0.22, vMapUv.y );');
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
  show(stage.variant);
  stage.scene.add(group);
  stage.onVariant((v) => show(v));
  stage.onPrewarm((v, look, sky) => { const key = v ?? ''; if (!cache.has(key)) cache.set(key, bake(look, sky.env)); });
  return group;
}
