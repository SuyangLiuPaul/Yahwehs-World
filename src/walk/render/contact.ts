import * as THREE from 'three';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { CONTACT } from '../quality.ts';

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
