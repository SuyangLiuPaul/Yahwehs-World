// The Sinai plain kit (walks spec §2.5; tabernacle MUST 1): a flat gravel wadi plain — relief ≤ 0.4 m within 150 m of
// the court, braided dry runnels 5–15 cm deep — then blocky red-granite massifs from 500 m out, rising 300–600 m in big
// rounded shoulders split by vertical joints and dark dyke bands (octave gain 0.35, clamped peaks, joint-aligned
// terracing). An ORIGINAL generic arid setting, not a survey of any proposed site of Mount Sinai.
//
// The near field (to 430 m) is geometry; beyond it the massifs are far cards baked at load (render/farcards.ts).
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { buildGround, type GroundMasks } from './ground.ts';
import { addFarLayers } from '../render/farcards.ts';
import type { Stage } from '../render/stage.ts';
import { buildHillDress } from '../hill-dress.ts';

const noise = new ImprovedNoise();
const N = (x: number, z: number, s = 0) => noise.noise(x, z, 31.7 + s);
const ss = THREE.MathUtils.smoothstep;

export interface SinaiOptions {
  /** where the plain must be dead level (the court and its approach) */
  level: (x: number, z: number) => boolean;
  masks?: GroundMasks;
}

/** Near-field ground height, metres. */
export function sinaiHeight(x: number, z: number, level?: (x: number, z: number) => boolean): number {
  if (level?.(x, z)) return 0;
  const d = Math.hypot(x, z);
  // braided runnels: thin bands where a warped noise crosses zero
  const wx = x + N(x * 0.01, z * 0.01, 3) * 40, wz = z + N(x * 0.01, z * 0.01, 7) * 40;
  const r1 = Math.abs(N(wx * 0.006, wz * 0.011, 11)), r2 = Math.abs(N(wx * 0.009 + 4, wz * 0.007, 13));
  const runnel = 0.12 * (1 - ss(r1, 0, 0.045)) + 0.07 * (1 - ss(r2, 0, 0.035));
  const undulate = 0.14 * N(x * 0.022, z * 0.022, 17) + 0.06 * N(x * 0.08, z * 0.08, 19);
  const fan = ss(d, 150, 430) * (3 + 7 * (0.5 + 0.5 * N(x * 0.004, z * 0.004, 23)));
  const nearLevel = level ? 1 : 1;
  return (undulate - runnel) * nearLevel + fan;
}

/** Runnel mask (sand collects in them). */
export function sinaiRunnel(x: number, z: number): number {
  const wx = x + N(x * 0.01, z * 0.01, 3) * 40, wz = z + N(x * 0.01, z * 0.01, 7) * 40;
  const r1 = Math.abs(N(wx * 0.006, wz * 0.011, 11)), r2 = Math.abs(N(wx * 0.009 + 4, wz * 0.007, 13));
  return Math.max(1 - ss(r1, 0, 0.07), 1 - ss(r2, 0, 0.055));
}

function fbm(x: number, z: number, oct: number, gain: number, s: number) {
  let a = 1, f = 1, t = 0, n = 0;
  for (let i = 0; i < oct; i++) { t += a * N(x * f, z * f, s + i * 5.3); n += a; a *= gain; f *= 2.03; }
  return t / n;
}

/** The granite massifs: blocky, jointed, terraced. West and the flanks carry the big ranges; east is open plain with
 *  low distant ridges. Metres. */
export function sinaiMassif(x: number, z: number): number {
  const d = Math.hypot(x, z);
  const a = Math.atan2(x, z);                        // 0 = north, −π/2 = west
  const wx = x + 160 * N(x * 0.0011, z * 0.0011, 41), wz = z + 160 * N(x * 0.0011, z * 0.0011, 43);
  const base = 0.5 + 0.5 * fbm(wx * 0.0011, wz * 0.0011, 5, 0.35, 47);
  let h = 210 + 260 * Math.pow(THREE.MathUtils.clamp((base - 0.32) / 0.6, 0, 1), 1.25);
  // rounded shoulders: soft-clamp the tops instead of letting ridged noise cut a knife edge
  h = 480 - Math.log1p(Math.exp((480 - h) / 40)) * 40;
  // vertical joints: narrow clefts along two crossing directions
  const j1 = Math.abs(N(wx * 0.0042 + wz * 0.0011, wz * 0.0003, 53));
  const j2 = Math.abs(N(wz * 0.0037 - wx * 0.0009, wx * 0.0003, 59));
  h *= 1 - 0.16 * (1 - ss(j1, 0, 0.05)) - 0.1 * (1 - ss(j2, 0, 0.04));
  // horizontal benches every ~38 m
  const q = h / 38; h -= 7 * ss(q - Math.floor(q), 0.72, 1.0);
  const dirW = 0.32 + 0.68 * (0.5 + 0.5 * Math.cos(a + Math.PI / 2)) ** 0.8;
  const env = ss(d, 620, 2100);
  const beyond = ss(d, 2200, 3600) * 420 * (0.5 + 0.5 * fbm(x * 0.0006, z * 0.0006, 4, 0.4, 61));
  return Math.max(0, h * env * dirW + beyond) + sinaiHeight(x, z) * (1 - env);
}

const GRAVEL = new THREE.Color('#b89a7c'), GRANITE = new THREE.Color('#7e5c4a'), VARNISH = new THREE.Color('#5c4133'), DYKE = new THREE.Color('#3f3029');

/** The plain from the ground mesh's edge to the massifs' feet, drawn as ground: the far cards alone left a white band of haze there, with the mountains
 *  standing on it like a cut-out (2026-12-22). A coarse ring over the same heights and colours as the cards behind it, so the two agree from the court. */
function apron(colour: (x: number, z: number, h: number, slope: number, out: THREE.Color) => THREE.Color): THREE.Mesh {
  const A = 300, R = 26, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) {
    const r = 424 * (1080 / 424) ** (j / R), a = (i / A) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, h = sinaiMassif(x, z), e = 4;
    // under the square ground mesh's corners it lies a little lower, so the two never share a plane
    pos.push(x, h - (Math.max(Math.abs(x), Math.abs(z)) < 432 ? 1.2 : 0), z);
    colour(x, z, h, Math.hypot(sinaiMassif(x + e, z) - h, sinaiMassif(x, z + e) - h) / e, c); col.push(c.r, c.g, c.b);
    if (j < R && i < A) { const k = j * (A + 1) + i; idx.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'Plain to the massifs', vertexColors: true, roughness: 0.95, metalness: 0 }));
  m.name = 'Plain to the feet of the massifs'; m.receiveShadow = false; m.castShadow = false; m.userData.noCast = true; m.userData.dynamic = true; m.userData.noLightmap = true; m.userData.noWear = true;
  return m;
}

export function buildSinai(stage: Stage, o: SinaiOptions) {
  const ground = buildGround({
    height: (x, z) => sinaiHeight(x, z, o.level),
    core: 110, extent: 430, coreStep: 1.25, outerStep: 4,
    variation: 1.8,
    layer1: { id: 'desert-ground', albedo: '#b89a7c', tile: 2.2 },
    layer2: { id: 'sand-dune', albedo: '#bea385', tile: 2.6 },
    masks: { layer2: (x, z) => sinaiRunnel(x, z) * 0.55, ...o.masks },
  });
  ground.material.defines = {...ground.material.defines, WALK_TENT_EARTH:''};
  ground.mesh.userData.lightmapPlanar = { x0: -80, z0: -80, size: 160 };
  stage.scene.add(ground.mesh);
  stage.addStatic(ground.mesh, { wear: false });   // entered for the planar ground bake
  stage.waitFor(ground.ready);

  const farColour = (x: number, z: number, h: number, slope: number, out: THREE.Color) => {
      const rock = ss(slope, 0.18, 0.55);
      out.copy(GRAVEL).lerp(GRANITE, Math.min(1, ss(h, 4, 40) * 0.85 + rock * 0.4)).lerp(VARNISH, rock * 0.7);
      // scree and joints read darker; sheltered gullies hold shadow
      out.multiplyScalar(0.8 + 0.4 * (0.5 + 0.5 * N(x * 0.02, z * 0.02, 75)) * (1 - rock * 0.5));
      const band = Math.sin(h * 0.085 + N(x * 0.003, z * 0.003, 71) * 6);
      if (band > 0.93 && h > 60) out.lerp(DYKE, 0.7);
      out.multiplyScalar(0.92 + 0.16 * (0.5 + 0.5 * N(x * 0.01, z * 0.01, 73)));
      return out;
  };
  const far = addFarLayers(stage, { height: sinaiMassif, bands: [[430, 1000], [1000, 2000], [2000, 4000], [4000, 9000]], sharp: true, crags: true, color: farColour });
  stage.scene.add(apron(farColour));
  // broom and saltbush, and stones that have rolled off the massifs: never on the level of the court or its approach. No walls: nobody farmed here.
  stage.scene.add(buildHillDress({ heightAt: (x, z) => sinaiHeight(x, z, o.level), clear: (x, z) => !o.level(x, z) && !o.level(x * 0.9, z * 0.9), cx: 0, cz: 0, hx: 210, hz: 210, u: 1, phone: stage.tier === 'phone', seed: 5, walls: 0, scrub: 0.32, boulders: 0.8 }));
  return { ground: ground.mesh, far, ready: ground.ready, heightAt: (x: number, z: number) => sinaiHeight(x, z, o.level) };
}
