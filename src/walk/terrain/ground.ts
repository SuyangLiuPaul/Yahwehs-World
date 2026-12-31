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

export function buildGround(o: GroundOptions): { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial; ready: Promise<void>; drawnHeight: GroundOptions['height'] } {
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
  // Seat small objects on the actual triangles. A continuous height function
  // alone can leave a chip floating above the 1.25 m yard grid.
  const coreStart = Math.ceil((o.extent-o.core)/(o.outerStep ?? 4));
  const drawnHeight = (x: number, z: number) => {
    const step = o.coreStep ?? 1.25;
    if (Math.abs(x-cx) >= o.core || Math.abs(z-cz) >= o.core) return o.height(x,z);
    const fx = (x-cx+o.core)/step, fz = (z-cz+o.core)/step;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx-ix, tz = fz-iz;
    const k = ((coreStart + iz) * nx + coreStart + ix) * 3 + 1;
    const b = pos[k+3]!, c = pos[k+nx*3]!;
    return tx + tz <= 1 ? pos[k]!*(1-tx-tz) + b*tx + c*tz
      : pos[k+(nx+1)*3]!*(tx+tz-1) + b*(1-tz) + c*(1-tx);
  };
  return { mesh, material: mat, ready, drawnHeight };
}

// Reader-view tuning for all four sites. Distances on the surface are metres,
// even when the drawing is in cubits. No vertex displacement on a baked plane.
export const FOOTING = {
  depth: .031, rutDepth: .018, wetDarkening: .51, edgeDarkening: .35,
  wear: .32, fines: .69, reliefEnd: 25, printDepth: .009,
  // Linear resolution in each direction. One mipmapped RGBA map per walk.
  scale: { desktop: 1, tablet: .75, phone: .5 },
  chips: { desktop: 900, tablet: 600, phone: 300 },
  gravel: { desktop: 840, tablet: 560, phone: 280 },
  rubble: { desktop: 420, phone: 140 },
  sway: .044,
} as const;

type Soil = 'camp' | 'yard' | 'city' | 'ascent';
type Point = [number, number];
type Mark = 'wear' | 'edge' | 'wet' | 'fines';
const channel = { wear: 0, edge: 1, wet: 2, fines: 3 };

/** A sparse drawing in ground coordinates. Stamp only the occupied texels.
 * Overlapping strokes take the stronger value so intersections don't glow. */
export class Tracks {
  private data: Uint8Array;
  private width: number;
  private height: number;
  private box: THREE.Vector4;
  private ppm: number;

  constructor(bounds: [number, number, number, number], pixelsPerUnit: number) {
    const [x, z, w, h] = bounds;
    this.ppm = pixelsPerUnit;
    this.width = Math.round(w * pixelsPerUnit);
    this.height = Math.round(h * pixelsPerUnit);
    this.box = new THREE.Vector4(x, z, 1 / w, 1 / h);
    this.data = new Uint8Array(4 * this.width * this.height);
  }

  at(x: number, z: number, mark: Mark = 'wear') {
    const i = Math.floor((x - this.box.x) * this.ppm), j = Math.floor((z - this.box.y) * this.ppm);
    if (i < 0 || j < 0 || i >= this.width || j >= this.height) return 0;
    return this.data[4 * (j * this.width + i) + channel[mark]]! / 255;
  }

  dab(mark: Mark, x: number, z: number, radius: number, strength = 1, rz = radius) {
    const cx = (x - this.box.x) * this.ppm - .5, cz = (z - this.box.y) * this.ppm - .5;
    const a = Math.max(1, radius * this.ppm), b = Math.max(1, rz * this.ppm);
    const right = Math.min(this.width - 2, Math.floor(cx + a)), end = Math.min(this.height - 2, Math.floor(cz + b));
    for (let j = Math.max(1, Math.ceil(cz - b)); j <= end; j++) {
      const v = ((j - cz) / b) ** 2;
      for (let i = Math.max(1, Math.ceil(cx - a)); i <= right; i++) {
        const t = 1 - v - ((i - cx) / a) ** 2;
        if (t <= 0) continue;
        const k = 4 * (j * this.width + i) + channel[mark];
        this.data[k] = Math.max(this.data[k]!, 255 * strength * t * t * (3 - 2 * t));
      }
    }
  }

  stroke(mark: Mark, radius: number, strength: number, points: Point[]) {
    const curve = new THREE.SplineCurve(points.map(([x, z]) => new THREE.Vector2(x, z)));
    const p = new THREE.Vector2();
    for (let i = 1; i < points.length; i++) {
      const length = curve.points[i]!.distanceTo(curve.points[i - 1]!);
      const count = Math.max(2, Math.ceil(length / Math.max(.55 * radius, .7 / this.ppm)));
      for (let k = 0; k <= count; k++) {
        curve.getPoint((i - 1 + k / count) / (points.length - 1), p);
        this.dab(mark, p.x, p.y, radius, strength);
      }
    }
  }

  bind(mat: THREE.Material, site: Soil) {
    // The entry points run applyStatic after building the walk, and again on
    // language changes. Use that same translation path in the Evidence dialog.
    const dialog = typeof document !== 'undefined' && document.getElementById?.('assumptions');
    if (dialog && !dialog.querySelector('[data-ground-note]')) {
      const note = document.createElement('p');
      note.dataset.groundNote = '';
      note.dataset.en = 'The paths, plants and signs of use on the ground are illustrative. Scripture does not give their precise arrangement or appearance.';
      note.dataset.zh = '地面的小径、草木和使用痕迹均为示意。经文没有详述它们的分布和样貌。';
      note.dataset.ru = 'Тропы, растения и следы на земле показаны условно. Писание не описывает их точное расположение и вид.';
      dialog.append(note);
    }
    const tex = new THREE.DataTexture(this.data, this.width, this.height);
    tex.name = 'Footing · ' + site;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    mat.addEventListener('dispose', () => tex.dispose());
    const before = mat.onBeforeCompile, key = mat.customProgramCacheKey(), box = this.box;
    const hills = site === 'city' || site === 'ascent';
    const world = hills ? 'vJWorld' : 'vFogWorld';
    const dust = site === 'camp' ? 'vec3(.19,.165,.145)' : site === 'yard' ? 'vec3(.34,.208,.104)' : 'vec3(.65,.58,.455)';
    const f = FOOTING;
    mat.customProgramCacheKey = () => key + '|footing-' + site;
    mat.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer);
      shader.uniforms.uTracks = { value: tex };
      shader.uniforms.uTrackBox = { value: box };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D uTracks;
          uniform vec4 uTrackBox;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 dirtView = ${world} - cameraPosition;
          float dirtNear = 1.0 - smoothstep(12.0, ${f.reliefEnd.toFixed(1)}, length(dirtView));
          float dirtUnit = ${hills ? 'uJCubit' : '1.0'};
          vec2 dirtP = ${world}.xz / dirtUnit;
          vec2 dirtUV = (dirtP - uTrackBox.xy) * uTrackBox.zw;
          vec2 dirtDx = dFdx(dirtUV), dirtDy = dFdy(dirtUV);
          vec4 soil = texture2D(uTracks, dirtUV);
          // Offset the visible bottom of the rut away from the eye. Limit the
          // grazing offset so the banks don't swim when the eye is almost level.
          if (dirtNear > .0 && soil.r + soil.g > .0) {
            vec2 ray = dirtView.xz / max(abs(dirtView.y), .28 * length(dirtView) + .001);
            float depth = ${f.depth} * soil.r + ${f.rutDepth} * soil.g;
            soil = textureGrad(uTracks, dirtUV + ray * depth * dirtNear * uTrackBox.zw / dirtUnit, dirtDx, dirtDy);
          }
          ${site === 'camp' ? 'if (gp.x > -15.575 && gp.x < -2.225 && abs(gp.y) < 2.225) soil = vec4(0.0);' : ''}
          // A high mip at a grazing angle can otherwise smear the last
          // occupied texel along the whole plain outside the drawing.
          if (any(lessThan(dirtUV, vec2(0.0))) || any(greaterThan(dirtUV, vec2(1.0)))) soil = vec4(0.0);
          float grain = ${hills ? 'jn(dirtP * 1.71)' : 'walkNoise3(vec3(dirtP * 3.8, 7.5))'};
          soil = clamp(soil + (grain - .5) * 1.85 * soil * (1.0 - soil), 0.0, 1.0);
          float imprint = 0.0;
          ${hills ? '' : soleMarks(site)}
          float cut = ${f.depth} * soil.r + ${f.rutDepth} * soil.g + ${f.printDepth} * imprint;
          diffuseColor.rgb *= 1.0 + vec3(1.0,.92,.79) * ${f.wear} * soil.r;
          diffuseColor.rgb *= (1.0 - ${f.edgeDarkening} * soil.g) * (1.0 - ${f.wetDarkening} * soil.b) * (1.0 - .29 * imprint);
          diffuseColor.rgb = mix(diffuseColor.rgb, ${dust} * (.68 + .55 * grain), soil.a * ${f.fines});
          roughnessFactor = max(.37, roughnessFactor - .13 * soil.r - .34 * soil.b);
          // Gradient of the visible depth in view space. Keep the original grain
          // outside the track, with less loose grit on the compacted centre.
          vec3 dxSoil = dFdx(-vViewPosition), dySoil = dFdy(-vViewPosition);
          vec3 sxSoil = cross(dySoil, nonPerturbedNormal), sySoil = cross(nonPerturbedNormal, dxSoil);
          float detSoil = dot(dxSoil, sxSoil);
          vec3 slopeSoil = (dFdx(cut) * sxSoil + dFdy(cut) * sySoil) * sign(detSoil) / max(abs(detSoil), 1.e-8);
          if (cut > 0.0) normal = normalize(mix(normal, nonPerturbedNormal, .56 * soil.r) + dirtNear * clamp(slopeSoil, -.42, .42));`);
    };
  }
}

// Individual marks are smaller than one atlas texel. Lay alternating heels
// and forefeet along the worn approach, with split hoof marks further out.
// A stable stride seed varies pressure and lateral placement, including gaps.
function soleMarks(site: 'camp' | 'yard') {
  return `
    vec2 strideP = ${site === 'camp' ? 'dirtP' : 'abs(dirtP.x) < 3.0 ? vec2(-dirtP.y, dirtP.x) : vec2(dirtP.x, dirtP.y + 16.85)'};
    float resolvedPrint = 1.0 - smoothstep(.014,.063,length(fwidth(strideP)));
    if (resolvedPrint > .0 && soil.r > .05) {
      float stride = floor(strideP.x / .66);
      float pressure = fract(sin(stride * 42.7) * 735.1);
      float side = mod(stride, 2.0) * 2.0 - 1.0;
      float u = mod(strideP.x,.66) - .28 + .08 * (pressure - .5);
      float v = strideP.y - .42 - .105 * side - .16 * sin(stride * .44) - .10 * pressure;
      vec2 fore = vec2(u * 12.0, (v + .13 * u * side) * 18.0);
      vec2 heel = vec2((u-.126) * 19.0, v * 26.0);
      float sole = 1.0 - smoothstep(.38,1.20,min(dot(fore,fore),dot(heel,heel)));
      vec2 hoof = vec2(u * 19.0, (abs(strideP.y + .65 + side*.12 + .15*pressure)-.026)*39.0);
      float animal = ${site === 'yard' ? '(abs(dirtP.x) < 3.0 ? 1.0 : 0.0) *' : ''} smoothstep(${site === 'camp' ? '23.0,25.0' : '18.0,20.0'},strideP.x) * (1.0 - smoothstep(.28,1.22,dot(hoof,hoof)));
      imprint = max(sole, animal) * resolvedPrint * soil.r * smoothstep(.12,.86,pressure);
    }`;
}
