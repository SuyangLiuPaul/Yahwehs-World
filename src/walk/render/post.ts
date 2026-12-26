// Post: HDR scene with 4× MSAA → [GTAO, desktop/tablet] → bloom (only what is brighter than white) → one final pass:
// exposure, contrast about 0.18, AgX, saturation, shadow/highlight tints, vignette, sRGB, 1/255 dither (spec §2.9).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { Look } from './looks.ts';

export class FinalPass extends Pass {
  readonly material: THREE.RawShaderMaterial;
  private quad: FullScreenQuad;
  constructor() {
    super();
    this.material = new THREE.RawShaderMaterial({
      name: 'WalkFinal',
      uniforms: {
        tDiffuse: { value: null },
        toneMappingExposure: { value: 1 },
        exposure: { value: 1 },
        slope: { value: 1.12 },
        saturation: { value: 0.96 },
        saturationHi: { value: 0.96 },
        greenHi: { value: 0 },
        shadowTint: { value: new THREE.Color(1, 1, 1) },
        highlightTint: { value: new THREE.Color(1, 1, 1) },
        tintAmount: { value: 0.04 },
        shadowTintAmount: { value: 0.025 },
        vignette: { value: 0.08 },
        aspect: { value: 1 },
        frame: { value: 0 },
      },
      defines: { AGX_TONE_MAPPING: '', SRGB_TRANSFER: '' },
      vertexShader: /* glsl */`
        precision highp float;
        uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
        attribute vec3 position; attribute vec2 uv; varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform sampler2D tDiffuse;
        uniform float exposure, slope, saturation, saturationHi, greenHi, tintAmount, shadowTintAmount, vignette, aspect, frame;
        uniform vec3 shadowTint, highlightTint;
        #include <tonemapping_pars_fragment>
        #include <colorspace_pars_fragment>
        varying vec2 vUv;
        float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
        void main() {
          vec3 c = max( texture2D( tDiffuse, vUv ).rgb, 0.0 ) * exposure;
          // contrast about scene-linear 0.18 (in log space, so it does not shift mid-grey)
          c = 0.18 * pow( c / 0.18 + 1e-6, vec3( slope ) );
          c = AgXToneMapping( c );
          float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
          // round 6 A2b: AgX takes the colour out of whatever it brightens (a lit gold wall read 47 % where its shade side read 70 %); inside the
          // sanctuaries the bright end is graded back (saturationHi, from display-linear 0.18 to 0.45), the dark end is left as it was
          c = mix( vec3( l ), c, mix( saturation, saturationHi, smoothstep( 0.18, 0.45, l ) ) );
          // round 6 A2c (F14): that push leans a bright gold toward lemon; where a look asks (greenHi > 0) the same ease takes green back out, luminance kept
          if ( greenHi > 0.0 ) { c.g *= 1.0 - greenHi * smoothstep( 0.18, 0.45, l ); c *= l / max( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ); }
          float sh = 1.0 - smoothstep( 0.0, 0.45, l ), hi = smoothstep( 0.35, 1.0, l );
          vec3 sT = shadowTint / max( dot( shadowTint, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
          vec3 hT = highlightTint / max( dot( highlightTint, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
          c = mix( c, c * sT, shadowTintAmount * sh );
          c = mix( c, c * hT, tintAmount * hi );
          vec2 q = ( vUv - 0.5 ) * vec2( aspect, 1.0 ) / sqrt( aspect * aspect + 1.0 ) * 2.0;
          c *= 1.0 - vignette * smoothstep( 0.2, 1.0, dot( q, q ) );
          vec4 o = sRGBTransferOETF( vec4( clamp( c, 0.0, 1.0 ), 1.0 ) );
          o.rgb += ( ign( gl_FragCoord.xy + frame * 5.588238 ) - 0.5 ) / 255.0;
          gl_FragColor = o;
        }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  setLook(look: Look, interior: boolean) {
    const u = this.material.uniforms;
    u.slope!.value = interior ? look.grade.interiorSlope ?? look.grade.slope : look.grade.slope;
    u.saturation!.value = interior && look.grade.interiorSaturation !== undefined ? look.grade.interiorSaturation : look.grade.saturation;
    u.saturationHi!.value = interior && look.grade.interiorSaturationHi !== undefined ? look.grade.interiorSaturationHi : u.saturation!.value;
    u.greenHi!.value = interior ? look.grade.interiorGreenHi ?? 0 : 0;
    (u.shadowTint!.value as THREE.Color).set(look.grade.shadowTint);
    (u.highlightTint!.value as THREE.Color).set(look.grade.highlightTint);
    // split tint (tech roadmap §3.6): highlights up to 0.04, shadows at most 0.025, and the shadow tint itself brought
    // toward neutral by half — the mint and teal shade came from a saturated sky fill, baked, then tinted blue again
    u.tintAmount!.value = Math.min(look.grade.tint, 0.04);
    u.shadowTintAmount!.value = Math.min(look.grade.tint, 0.025);
    (u.shadowTint!.value as THREE.Color).lerp(new THREE.Color(1, 1, 1), 0.5);
    u.vignette!.value = interior ? Math.min(0.04, look.grade.vignette) : look.grade.vignette;
  }
  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    this.material.uniforms.tDiffuse!.value = readBuffer.texture;
    if (this.renderToScreen) renderer.setRenderTarget(null);
    else { renderer.setRenderTarget(writeBuffer); if (this.clear) renderer.clear(); }
    this.quad.render(renderer);
  }
  setSize(w: number, h: number) { this.material.uniforms.aspect!.value = w / Math.max(1, h); }
  dispose() { this.material.dispose(); this.quad.dispose(); }
}

export interface Post {
  composer: EffectComposer;
  gtao: GTAOPass | null;
  bloom: UnrealBloomPass;
  final: FinalPass;
  setSize(w: number, h: number, dpr: number): void;
}

export function buildPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
  opts: { gtao: boolean; bloomScale: number }): Post {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  let gtao: GTAOPass | null = null;
  if (opts.gtao) {
    gtao = new GTAOPass(scene, camera, 1, 1);
    gtao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.2, thickness: 0.12, distanceFallOff: 1, samples: 8 });
    gtao.updatePdMaterial({ radius: 3, rings: 2, samples: 6 });
    gtao.blendIntensity = 0.6;
    composer.addPass(gtao);
  }
  // threshold 2.5 scene-linear (flames are 5–9): at 1.3 the bright sky round a low sun crossed it over a third of the frame
  // and the bloom washed the ark's aerial stops and the tabernacle's look into the sun (review 11-23)
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.06, 0.2, 4.0);
  composer.addPass(bloom);
  const final = new FinalPass();
  composer.addPass(final);
  return {
    composer, gtao, bloom, final,
    setSize(w, h, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      if (gtao) gtao.setSize(Math.ceil(w * dpr * 0.5), Math.ceil(h * dpr * 0.5));
      bloom.setSize(Math.ceil(w * dpr * opts.bloomScale * 2), Math.ceil(h * dpr * opts.bloomScale * 2));
      final.setSize(w, h);
    },
  };
}
