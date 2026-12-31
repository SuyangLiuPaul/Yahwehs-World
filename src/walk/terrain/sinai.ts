// The Sinai plain kit (walks spec §2.5; tabernacle MUST 1): a flat gravel wadi plain — relief ≤ 0.4 m within 150 m of
// the court, braided dry runnels 5–15 cm deep — then blocky red-granite massifs from 500 m out, rising 300–600 m in big
// rounded shoulders split by vertical joints and dark dyke bands (octave gain 0.35, clamped peaks, joint-aligned
// terracing). An ORIGINAL generic arid setting, not a survey of any proposed site of Mount Sinai.
//
// The near field (to 430 m) is geometry; beyond it the massifs are far cards baked at load (render/farcards.ts).
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { buildGround, FOOTING, Tracks, type GroundMasks } from './ground.ts';
import { DISTANCE } from '../render/looks.ts';
import { addFarLayers, farLayout } from '../render/farcards.ts';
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
export function sinaiHeight(x: number, z: number, level?: SinaiOptions['level'], sand?: { value: number }): number {
  const flat = level?.(x, z);
  if (flat && !sand) return 0;
  // braided runnels: thin bands where a warped noise crosses zero
  const wx = x + N(x * 0.01, z * 0.01, 3) * 40, wz = z + N(x * 0.01, z * 0.01, 7) * 40;
  const r1 = Math.abs(N(wx * 0.006, wz * 0.011, 11)), r2 = Math.abs(N(wx * 0.009 + 4, wz * 0.007, 13));
  if (sand) sand.value = sandFraction(r1, r2);
  if (flat) return 0;
  const d = Math.hypot(x, z);
  const runnel = 0.12 * (1 - ss(r1, 0, 0.045)) + 0.07 * (1 - ss(r2, 0, 0.035));
  const undulate = 0.14 * N(x * 0.022, z * 0.022, 17) + 0.06 * N(x * 0.08, z * 0.08, 19);
  const fan = ss(d, 150, 430) * (3 + 7 * (0.5 + 0.5 * N(x * 0.004, z * 0.004, 23)));
  return undulate - runnel + fan;
}

/** Runnel mask (sand collects in them). */
export function sinaiRunnel(x: number, z: number): number {
  const wx = x + N(x * 0.01, z * 0.01, 3) * 40, wz = z + N(x * 0.01, z * 0.01, 7) * 40;
  const r1 = Math.abs(N(wx * 0.006, wz * 0.011, 11)), r2 = Math.abs(N(wx * 0.009 + 4, wz * 0.007, 13));
  return sandFraction(r1, r2);
}

function sandFraction(r1: number, r2: number) {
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
  if (d <= 500) return sinaiHeight(x, z);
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
  const dirW = 0.32 + 0.68 * (0.5 - 0.5 * x / d) ** 0.8;
  // Recesses between spurs expose the second range. Interleaved fans break the
  // straight foot even where the traveller sees the plain almost edge-on.
  const toe = 710 + 310 * N(x * .0021, z * .0018, 63);
  const env = ss(d, Math.max(500, toe), 1860 + 320 * N(wx * .0014, wz * .0014, 67));
  const cuts = ss(Math.abs(N(wx * .0019, wz * .0017, 83)), .01, .32);
  const beyond = ss(d, 1980, 3370) * (225 + 265 * fbm(x * .0008, z * .0008, 4, .4, 61));
  const relief = h * dirW * (.54 + .58 * cuts) + beyond;
  return (env < 1 ? sinaiHeight(x, z) * (1 - env) : 0) + DISTANCE.hills.granite * env * relief;
}

const GRAVEL = new THREE.Color('#b89a7c'), GRANITE = new THREE.Color('#7e5c4a'), VARNISH = new THREE.Color('#5c4133'), DYKE = new THREE.Color('#3f3029');

export function buildSinai(stage: Stage, o: SinaiOptions) {
  const phone = stage.tier === 'phone';
  const tracks = new Tracks([-72, -54, 144, 108], 8 * FOOTING.scale[stage.tier]);
  const heightAt = (x: number, z: number) => sinaiHeight(x, z, o.level);
  // buildGround reads height then masks at each vertex. Reuse its four
  // runnel noise samples for the colour instead of evaluating them twice.
  const sand = { value: 0 };
  const ground = buildGround({
    height: (x, z) => sinaiHeight(x, z, o.level, sand),
    core: 110, extent: 430, coreStep: 1.25, outerStep: 4,
    variation: 1.8,
    layer1: { id: 'desert-ground', albedo: '#b89a7c', tile: 2.2 },
    layer2: { id: 'sand-dune', albedo: '#bea385', tile: 2.6 },
    masks: {
      layer2: () => sand.value * 0.55,
      ...o.masks,
      // The legacy court masks in main.ts end 40 m east of the gate.
      // Avoid four segment projections per vertex out on the plain.
      path: (x, z) => x > -16 && x < 66 && Math.abs(z) < 4 ? o.masks?.path?.(x, z) ?? 0 : 0,
      dirt: (x, z) => Math.abs(x) < 24 && Math.abs(z) < 13 ? o.masks?.dirt?.(x, z) ?? 0 : 0,
    },
  });
  tracks.bind(ground.material, 'camp');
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
  const far = addFarLayers(stage, { height: sinaiMassif, ...farLayout(stage, 345), sharp: true, crags: true, color: farColour });
  // Camp draws the lanes from the actual tent transforms before scattering.
  const dress = () => stage.scene.add(buildHillDress({
    heightAt: ground.drawnHeight, clear: (x, z) => !o.level(x, z) && tracks.at(x, z) < .16 && tracks.at(x, z, 'edge') < .3,
    cx: 0, cz: 0, hx: 210, hz: 210, u: 1, phone, seed: 5, walls: 0,
    scrub: .30, boulders: .60, tracks, gravel: FOOTING.gravel[stage.tier],
  }));
  return { ground: ground.mesh, far, ready: ground.ready, heightAt: Object.assign(heightAt, { tracks, dress }) };
}
