// The near-field ground shared by the terrain kits (walks spec §2.5): a height-function mesh, dense (≈1.25 m) near
// the walkable area and coarse (4 m) out to the far cards, skirted down at its edge, with a two-layer material
// (gravel/soil + sand/grass) at two scales cross-faded by distance, a macro value/hue variation over hundreds of
// metres, and masks the walk writes: trampled paths (paler, smoother), dirt skirts where built things meet the ground
// (darker), and runnels/drifts (the second layer).
import * as THREE from 'three';
import { type LibraryId, conformTint } from '../library/materials.ts';

export interface GroundMasks {
  /** 0..1 paler trampled path */
  path?: (x: number, z: number) => number;
  /** 0..1 second layer (sand in runnels, grass) */
  layer2?: (x: number, z: number) => number;
  /** 0..1 darker dirt where walls meet the ground */
  dirt?: (x: number, z: number) => number;
}

export interface GroundOptions {
  height: (x: number, z: number) => number;
  /** half-size of the dense core and of the whole mesh, metres */
  core: number;
  extent: number;
  centre?: [number, number];
  coreStep?: number;
  outerStep?: number;
  layer1: { id: LibraryId; albedo: string; tile: number };
  layer2: { id: LibraryId; albedo: string; tile: number };
  masks?: GroundMasks;
  roughness?: number;
  /** how strongly the plain varies over tens of metres: darker stone pavement, paler sand (default 1; a bare desert needs more or it reads as a sheet) */
  variation?: number;
}

function axis(core: number, extent: number, cs: number, os: number, c: number): number[] {
  const out: number[] = [];
  for (let x = -extent; x < -core; x += os) out.push(c + x);
  for (let x = -core; x <= core + 1e-6; x += cs) out.push(c + x);
  for (let x = core + os; x <= extent + 1e-6; x += os) out.push(c + x);
  return out;
}

export function buildGround(o: GroundOptions): { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial; ready: Promise<void> } {
  const [cx, cz] = o.centre ?? [0, 0];
  const xs = axis(o.core, o.extent, o.coreStep ?? 1.25, o.outerStep ?? 4, cx);
  const zs = axis(o.core, o.extent, o.coreStep ?? 1.25, o.outerStep ?? 4, cz);
  const nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  const mask = new Float32Array(nx * nz * 3);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i]!, z = zs[j]!, k = (j * nx + i) * 3;
    const edge = i === 0 || j === 0 || i === nx - 1 || j === nz - 1;
    pos[k] = x; pos[k + 1] = o.height(x, z) - (edge ? 30 : 0); pos[k + 2] = z;
    mask[k] = o.masks?.path?.(x, z) ?? 0;
    mask[k + 1] = o.masks?.layer2?.(x, z) ?? 0;
    mask[k + 2] = o.masks?.dirt?.(x, z) ?? 0;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let n = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[n++] = a; idx[n++] = c; idx[n++] = b; idx[n++] = b; idx[n++] = c; idx[n++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('groundMask', new THREE.BufferAttribute(mask, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ name: 'Ground (terrain kit)', color: 0xffffff, roughness: o.roughness ?? 0.94, metalness: 0 });
  mat.color.set(o.layer1.albedo);
  const uniforms = {
    tA: { value: null as THREE.Texture | null }, tAn: { value: null as THREE.Texture | null },
    tB: { value: null as THREE.Texture | null },
    tintA: { value: new THREE.Color(1, 1, 1) }, tintB: { value: new THREE.Color(o.layer2.albedo) },
    tileA: { value: o.layer1.tile }, tileB: { value: o.layer2.tile }, texReady: { value: 0 },
    vary: { value: o.variation ?? 1 },
    flatA: { value: new THREE.Color(o.layer1.albedo) },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 groundMask;\nvarying vec3 vGroundMask;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGroundMask = groundMask;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vGroundMask;
        uniform sampler2D tA, tAn, tB; uniform vec3 tintA, tintB, flatA; uniform float tileA, tileB, texReady, vary;`)
      .replace('#include <map_fragment>', `
        vec2 gp = vFogWorld.xz;
        float gd = length( vFogWorld - cameraPosition );
        // Break up the distance-scale blend in world space: a radial switch
        // showed as concentric rings from the ark's aerial stops.
        float scaleJitter = (walkNoise3(vec3(gp * 0.035, 8.1)) - 0.5) * 32.0;
        float far = smoothstep( 12.0, 95.0, gd + scaleJitter );
        vec3 colA = flatA, colB = tintB;
        if ( texReady > 0.5 ) {
          colA = mix( texture2D( tA, gp / tileA ).rgb, texture2D( tA, gp / ( tileA * 8.5 ) ).rgb, far ) * tintA;
          colB = mix( texture2D( tB, gp / tileB ).rgb, texture2D( tB, gp / ( tileB * 8.5 ) ).rgb, far ) * tintB;
        }
        // height-based blend: the second layer fills the low points of the first's texture
        float hA = dot( colA, vec3( 0.33 ) );
        float wB = smoothstep( 0.0, 1.0, clamp( vGroundMask.g * 1.6 - hA * 0.6, 0.0, 1.0 ) );
        vec3 gcol = mix( colA, colB, wB );
        gcol = mix( gcol, gcol * 1.1 + 0.015, vGroundMask.r * 0.75 );
        gcol *= 1.0 - 0.3 * vGroundMask.b;
        float mac = walkNoise3( vec3( gp * 0.0035, 1.7 ) ) * 2.0 - 1.0;
        float mac2 = walkNoise3( vec3( gp * 0.017, 4.1 ) ) * 2.0 - 1.0;
        gcol *= 1.0 + vary * ( 0.08 * mac + 0.035 * mac2 );
        if ( vary > 1.0 ) {   // desert pavement: patches of dark varnished pebbles with ragged edges, and wind-laid sand between
          float pav = walkNoise3( vec3( gp * 0.055, 21.0 ) ) * 0.6 + walkNoise3( vec3( gp * 0.19, 23.0 ) ) * 0.4, open = 1.0 - max( vGroundMask.r, vGroundMask.b );
          float dark = smoothstep( 0.54, 0.66, pav + 0.10 * ( walkNoise3( vec3( gp * 1.7, 27.0 ) ) - 0.5 ) );
          gcol = mix( gcol, gcol * vec3( 0.70, 0.67, 0.66 ), dark * open * 0.75 );
          gcol = mix( gcol, gcol * vec3( 1.13, 1.11, 1.06 ), smoothstep( 0.44, 0.30, pav ) * open * 0.7 );
        }
        gcol.r *= 1.0 + 0.03 * mac2; gcol.b *= 1.0 - 0.03 * mac2;
        #ifdef WALK_TENT_EARTH
        if (gp.x > -15.575 && gp.x < -2.225 && abs(gp.y) < 2.225) {
          float grain = walkNoise3(vec3(gp*52.0,6.0));
          float resolved = 1.0-smoothstep(.006,.020,length(fwidth(gp)));
          float scuff = walkNoise3(vec3(gp.x*5.0,gp.y*31.0,2.3))*vGroundMask.r;
          vec3 earth = vec3(.32,.235,.156)*(1.0-.16*vGroundMask.b);
          if (gp.x < -11.125) earth *= 1.42;
          gcol = earth * (1.0 + walkEnv.detailWear * (.13*scuff + resolved*.16*(grain-.5)));
        }
        #endif
        diffuseColor.rgb = gcol;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp( roughnessFactor - 0.08 * vGroundMask.r + 0.04 * vGroundMask.b, 0.5, 1.0 );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if ( texReady > 0.5 ) {
          vec3 nW = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
          vec3 tn = texture2D( tAn, gp / tileA ).xyz * 2.0 - 1.0;
          float s = 0.9 * ( 1.0 - far * 0.7 );
          vec3 nB = normalize( vec3( nW.x + tn.x * s, nW.y, nW.z - tn.y * s ) );
          normal = normalize( ( viewMatrix * vec4( nB, 0.0 ) ).xyz );
        }`);
  };
  mat.customProgramCacheKey = () => 'walk-ground-v2';

  const loader = new THREE.TextureLoader();
  const get = (id: LibraryId, f: string, srgb: boolean) => loader.loadAsync(`/walks/tex/${id}/${f}.webp`).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
  });
  const ready = Promise.all([get(o.layer1.id, 'color', true), get(o.layer1.id, 'nrm', false), get(o.layer2.id, 'color', true)])
    .then(([a, an, b]) => {
      uniforms.tA.value = a; uniforms.tAn.value = an; uniforms.tB.value = b;
      uniforms.tintA.value.copy(conformTint(a, o.layer1.albedo));
      uniforms.tintB.value.copy(conformTint(b, o.layer2.albedo));
      uniforms.texReady.value = 1;
    }).catch(() => undefined);

  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'Ground';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  mesh.userData.dynamic = true;   // not batched, not lightmapped (too large for the atlas; it takes the sun live)
  mesh.userData.noWear = true;
  return { mesh, material: mat, ready };
}
