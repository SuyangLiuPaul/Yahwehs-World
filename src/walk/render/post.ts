// Post: HDR scene with 4× MSAA → [GTAO, desktop/tablet] → bloom (only what is brighter than white) → one final pass:
// exposure, contrast about 0.18, AgX, saturation, shadow/highlight tints, vignette, sRGB, 1/255 dither (spec §2.9).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { CONTACT } from '../quality.ts';
import { bindCavity } from '../figures.ts';
import { FootContacts } from './shadows.ts';
import { DISTANCE, type Look } from './looks.ts';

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
        shadowLift: { value: 0 },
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
        uniform float exposure, shadowLift, slope, saturation, saturationHi, greenHi, tintAmount, shadowTintAmount, vignette, aspect, frame;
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
          // Keep black fixed. Open the shade under eaves and the ark's timbers
          // without increasing the exposure of sunlit stone or the sky.
          c *= 1.0 + shadowLift * (1.0 - smoothstep(0.0, 0.20, l));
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
    u.shadowLift!.value = interior ? 0 : DISTANCE.outdoorShadowLift;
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

// r185's internal normal pass replaces even depthless smoke and sky with
// solid meshes. Use the resolved scene depth instead. Set the external
// buffer *after* construction: r185 still sizes its internal normal target.
export function contactPass(scene: THREE.Scene, camera: THREE.PerspectiveCamera, source: THREE.WebGLRenderTarget) {
  const pass = new GTAOPass(scene, camera, 1, 1);
  source.depthTexture ??= new THREE.DepthTexture(1, 1);
  pass.setGBuffer(source.depthTexture);
  pass.updateGtaoMaterial({ radius: CONTACT.radius, thickness: CONTACT.thickness,
    distanceExponent: CONTACT.exponent, distanceFallOff: 1, samples: CONTACT.samples });
  const ao = pass.gtaoMaterial;
  ao.uniforms.walkScene = { value: source.texture };
  // Keep r185's horizon integration. Use the actual depth texel centre (a
  // half-res UV falls between four texels), including for the normal stencil.
  // A rejected tap must never raise a horizon or enter the spatial filter.
  ao.fragmentShader = /* glsl */`
    uniform highp sampler2D walkScene;
    vec2 walkUV(vec2 p) {
      vec2 size = vec2(textureSize(walkScene, 0));
      return (floor(p * size) + 0.5) / size;
    }
  ` + ao.fragmentShader
    .replace('return textureLod(tDepth, uv.xy, 0.0).DEPTH_SWIZZLING;', `
      if (any(lessThan(uv, vec2(0.))) || any(greaterThanEqual(uv, vec2(1.)))) return 1.;
      if (textureLod(walkScene, uv, 0.).a < 0.1) return 1.;
      return textureLod(tDepth, uv, 0.).r;`)
    .replace('return texelFetch(tDepth, uv.xy, 0).DEPTH_SWIZZLING;', `
      ivec2 p = clamp(uv, ivec2(0), textureSize(tDepth, 0) - 1);
      return texelFetch(walkScene, p, 0).a < 0.1 ? 1. : texelFetch(tDepth, p, 0).r;`)
    .replace('return normalize(cross(dpdx, dpdy));', `
      // Neither side of a thin silhouette gave a reliable normal.
      if (max(abs(dpdx.z),abs(dpdy.z)) > thickness) return vec3(0.);
      return normalize(cross(dpdx, dpdy));`)
    .replace('float sampleSceneDepth =', 'sampleUv = walkUV(sampleUv); float sampleSceneDepth =')
    .replace('float depth = getDepth(vUv.xy);', 'vec2 centre = walkUV(vUv); float depth = getDepth(centre);')
    .replace('getViewPosition(vUv, depth)', 'getViewPosition(centre, depth)')
    .replace('vec3 viewNormal = getViewNormal(vUv);', `
      if (-viewPos.z > ${CONTACT.far.toFixed(1)}) discard;
      vec3 viewNormal = getViewNormal(centre);
      if (!(dot(viewNormal,viewNormal) > 0.5)) discard;`)
    .replaceAll('if (abs(viewDelta.z) < thickness)', `if (abs(viewDelta.z) < thickness &&
      dot(viewDelta, viewDelta) > 1e-8 && dot(viewDelta, viewDelta) < radius * radius)`)
    .replaceAll('mix(1., 2. / float(j + 2), distanceFallOff)',
      '(1. - smoothstep(0., radius, length(viewDelta)))')
    .replace('vec2 sinHorizons =', 'cosHorizons = clamp(cosHorizons, -1., 1.); vec2 sinHorizons =')
    .replace('gl_FragColor = FRAGMENT_OUTPUT;', `
      float fade = smoothstep(0.7, 1., -viewPos.z / ${CONTACT.far.toFixed(1)});
      gl_FragColor = vec4(mix(ao, 1., fade), -viewPos.z, viewNormal.xy);`);
  if (!ao.fragmentShader.includes('walkUV(sampleUv)') || !ao.fragmentShader.includes('float fade =')
    || !ao.fragmentShader.includes('abs(dpdx.z)') || ao.fragmentShader.includes('.DEPTH_SWIZZLING')
    || ao.fragmentShader.split('dot(viewDelta, viewDelta) < radius').length !== 3)
    throw Error('GTAOShader changed: check the walk depth mask');

  // Both buffers carry positive eye depth in G. Discarded pixels clear to
  // white in GTAOPass, so use zero occlusion (R=1) for missing neighbours.
  // Do not reconstruct nine normals per Poisson tap, or blur across a door.
  const step = CONTACT.filterStep.toFixed(4);
  pass.gtaoRenderTarget.depthBuffer = pass.pdRenderTarget.depthBuffer = false;
  pass.pdMaterial.fragmentShader = /* glsl */`
    uniform highp sampler2D tDiffuse;
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy);
      vec4 c = texelFetch(tDiffuse, p, 0);
      const ivec2 d[4] = ivec2[4](ivec2(-1,0),ivec2(1,0),ivec2(0,-1),ivec2(0,1));
      float sum = 2. * c.r, weight = 2.;
      for (int i=0; i<4; ++i) {
        vec4 n = texelFetch(tDiffuse, clamp(p+d[i], ivec2(0), textureSize(tDiffuse,0)-1), 0);
        float w = max(0., 1. - abs(n.g-c.g) / ${step}) * max(0., 1. - 2. * length(n.ba-c.ba));
        sum += n.r * w;
        weight += w;
      }
      gl_FragColor = vec4(sum/weight, c.gba);
    }`;
  // Fold the joint bilateral upsample into the copy. No separate multiply
  // draw. Reject each neighbour BEFORE interpolation, even at silhouettes.
  pass.output = GTAOPass.OUTPUT.Denoise;
  const copy = pass.copyMaterial;
  copy.uniforms.walkScene = ao.uniforms.walkScene;
  copy.uniforms.walkDepth = { value: source.depthTexture };
  copy.uniforms.walkInverse = { value: camera.projectionMatrixInverse };
  copy.uniforms.walkStrength = { value: CONTACT.unbaked };
  copy.fragmentShader = /* glsl */`
    varying vec2 vUv;
    uniform highp sampler2D tDiffuse, walkScene, walkDepth;
    uniform mat4 walkInverse;
    uniform float walkStrength;
    void main() {
      vec4 src = texture2D(walkScene, vUv);
      float share = clamp((src.a - .125) / .875, 0., 1.);
      vec4 pos = walkInverse * vec4(vUv*2.-1., texture2D(walkDepth,vUv).r*2.-1., 1.);
      float depth = -pos.z / pos.w;
      float shade = 0.;
      if (share > 0. && depth < ${CONTACT.far.toFixed(1)}) {
        ivec2 size = textureSize(tDiffuse, 0);
        vec2 p = vUv * vec2(size) - .5;
        for (int y=0; y<2; ++y) for (int x=0; x<2; ++x) {
          ivec2 q = ivec2(floor(p)) + ivec2(x,y);
          vec2 s = texelFetch(tDiffuse, clamp(q,ivec2(0),size-1), 0).rg;
          vec2 w = 1. - abs(p - vec2(q));
          shade += w.x*w.y * (1.-smoothstep(${step}*.35,${step},abs(depth-s.g))) * (1.-s.r);
        }
      }
      gl_FragColor = vec4(src.rgb * (1. - walkStrength * share * shade), 1.);
    }`;
  return pass;
}

export interface Post {
  setContact(baked: boolean, evenRoom: boolean): void;
  feet: FootContacts | null;
  collectFigure(m: THREE.Mesh): void;
  prepareFigures(budgetMs?: number): boolean;
  composer: EffectComposer;
  gtao: GTAOPass | null;
  bloom: UnrealBloomPass;
  final: FinalPass;
  setSize(w: number, h: number, dpr: number): void;
}

export function buildPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
  opts: { gtao: boolean; bloomScale: number; bakeExport?: boolean }): Post {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = opts.gtao && CONTACT.screen ? contactPass(scene, camera, composer.readBuffer) : null;
  const source = composer.readBuffer;
  const pending: THREE.Mesh[] = [];
  const feet = CONTACT.feet && !opts.bakeExport
    ? new FootContacts(source.depthTexture ??= new THREE.DepthTexture(1, 1), camera) : null;
  if (gtao) {
    // The composite is a full-screen triangle. Only the scene needs MSAA/depth.
    composer.writeBuffer.samples = 0;
    composer.writeBuffer.depthBuffer = false;
    composer.addPass(gtao);
  }
  // threshold 2.5 scene-linear (flames are 5–9): at 1.3 the bright sky round a low sun crossed it over a third of the frame
  // and the bloom washed the ark's aerial stops and the tabernacle's look into the sun (review 11-23)
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.06, 0.2, 4.0);
  composer.addPass(bloom);
  const final = new FinalPass();
  // Keep RenderPass on the same resolved depth texture on every tier.
  final.needsSwap = !!gtao;
  composer.addPass(final);
  return {
    composer, gtao, bloom, final, feet,
    collectFigure(m) {
      if (!m.isMesh || !(m.userData.contactPerson || m.userData.contactAnimal
        || m.userData.animalKind || (m as THREE.SkinnedMesh).isSkinnedMesh)) return;
      pending.push(m);
      if (CONTACT.self <= 0) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (!(mat instanceof THREE.MeshStandardMaterial) || mat.defines?.WALK_SELF !== undefined) continue;
        // Packed animals already have orientation shading in animalMaterial.
        mat.defines = { ...mat.defines, WALK_SELF: (CONTACT.self * (m.userData.animalKind ? .45 : 1)).toFixed(3) };
        mat.needsUpdate = true;
      }
    },
    prepareFigures(budgetMs = Infinity) {
      const end = performance.now() + budgetMs;
      while (pending.length) {
        const m = pending.pop()!;
        const g = m.geometry;
        if (CONTACT.self > 0 && !g.hasAttribute('walkCavity')) g.setAttribute('walkCavity', bindCavity(g));
        feet?.collect(m);
        if (pending.length && performance.now() >= end) return false;
      }
      return true;
    },
    setContact(baked, evenRoom) {
      if (feet) feet.enabled = !evenRoom;
      if (!gtao) return;
      // Pair both swaps so RenderPass always gets the MSAA depth target.
      final.needsSwap = gtao.enabled = true;   // the inner rooms too, since 12-31: occlusion can only take away
      gtao.copyMaterial.uniforms.walkStrength!.value = baked ? CONTACT.baked : CONTACT.unbaked;
    },
    setSize(w, h, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      if (gtao) gtao.setSize(Math.ceil(w * dpr * 0.5), Math.ceil(h * dpr * 0.5));
      bloom.setSize(Math.ceil(w * dpr * opts.bloomScale * 2), Math.ceil(h * dpr * opts.bloomScale * 2));
      final.setSize(w, h);
    },
  };
}
