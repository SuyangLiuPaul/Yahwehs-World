// The Holy Place lamp term (round 6 P1-4). The tabernacle's seven flames and the temple's ten lampstands burn and, until now, lit
// nothing: the walls behind them did not change. This is a SHADER term (chunks.ts, lights_fragment_begin), not a THREE.Light: up to
// ten warm inverse-square sources, diffuse plus GGX, with a 0.4 cubit floor on the distance.
//
// CHURCH RULE, written as geometry rather than as a promise: the term is exactly zero
//   - whenever the camera is in the Most Holy Place or the oracle (evenRoom > 0: those rooms are lit by one constant),
//   - on every fragment inside the zone's keep-out box, which holds the whole Most Holy Place / oracle and the first cubit of the
//     Holy Place before the veil, and on every fragment outside the Holy Place zone box,
//   - on the veil itself (WALK_CLOTH) and, by a one-metre fade from the keep-out's face, on the room's last stretch.
// So no lamp light reaches the veil's far side, the ark, the mercy seat or the cherubim, and no glow, beam, halo or pool is made
// above or around any of them. tests/gallery/walk-lamp-term.test.ts holds the boxes and the GLSL to this, mutation-checked.
import * as THREE from 'three';
import { METAL } from './interior-env.ts';

export const LAMP_MAX = 10;
/** footprints that darken the floor at the foot of the furniture (round 6 A2 R2): the temple has ten lampstands, ten tables and an altar */
export const CONTACT_MAX = 24;
/** the contact darkening at the foot of a piece (15-30 % by the spec), its reach (0.5 cubit = 0.22 m) */
export const CONTACT_DARKEN = 0.27, CONTACT_REACH = 0.22;
/** the rough-scatter term for metals (a gold wall has no diffuse: its pool is the lamp's own light, scattered by the beaten surface): radius at which it has fallen to a half, metres */
export const SCATTER_D0 = 2.6, HEKHAL_POOL_RADIUS = 3.35;
/** Round 6 A2b. The scatter's wrap: cosine * (1 - w) + w, squared; 0.5 lit both sides of a table leg alike (F3: no shade side) */
export const SCATTER_WRAP = 0.25;
/** a share of the scatter is a broad lobe about the half vector (mix, gain at the lobe's centre, cosine power): the wall answers its hammering and each
 *  sheet's tilt instead of reading as paint (F1) */
export const SCATTER_LOBE = { mix: 0.5, gain: 2.0, power: 7 } as const;
/** the most the environment's share is taken down on the side turned away from the nearest lamp (F3; the review's cap: 25 %) */
export const ENV_SHADE = 0.25;
/** many lampstands (the temple's ten): a lamp's share falls with ( its fall-off / the nearest lamp's ) ^ NEAREST, and the sum beyond one lamp's worth is
 *  compressed by 1 / ( 1 + KNEE * ( sum - 1 ) ) (F2: ten stands washed the furniture and the wall behind them to cream). Both are <= 1: never a gain. */
export const LAMP_NEAREST = 1.5, LAMP_KNEE = 0.3;
/** Round 6 A2c (F12): a piece of furniture straight under a flame is in the shade of that lamp's own cups and arms (a lampstand's base, its shaft): the
 *  scatter from THAT lamp falls to UNDER_LAMP.min inside a cone about the vertical (horizontal offset / drop below the flame: from `cone[0]`, whole again
 *  at `cone[1]`). A factor in [min, 1] on the lamp's own scatter, furniture finish only (the floor's pool is untouched): never a gain. At tabernacle 7 the
 *  base read brighter than the shaft above it (136 against 132) where a base must stay the darker part. */
export const UNDER_LAMP = { min: 0.2, cone: [0.12, 0.5] } as const;
/** CPU mirror (tests): the factor on one lamp's scatter for a furniture fragment at p */
export function underLamp(p: THREE.Vector3, lamp: THREE.Vector3): number {
  const dy = lamp.y - p.y; if (dy <= 0) return 1;
  const t = Math.min(Math.max((Math.hypot(lamp.x - p.x, lamp.z - p.z) / dy - UNDER_LAMP.cone[0]) / (UNDER_LAMP.cone[1] - UNDER_LAMP.cone[0]), 0), 1);
  return UNDER_LAMP.min + (1 - UNDER_LAMP.min) * t * t * (3 - 2 * t);
}
export interface LampTerm {
  /** world positions of the flames (the lampstand anchors) */
  lamps: THREE.Vector3[];
  /** radiant intensity of each source (irradiance at 1 m) */
  intensity: number;
  /** the Holy Place / hekhal: only fragments inside get any lamp light */
  zone: THREE.Box3;
  /** the Most Holy Place / oracle, enlarged by a cubit toward the Holy Place: never lit */
  keepOut: THREE.Box3;
  /** footprints (centre x, z; half extents x, z) of the lampstands' feet, tables and the incense altar, metres, and the floor's top (y) */
  contacts: THREE.Vector4[];
  flameOffsets?: THREE.Vector3[];
  incense?: THREE.Vector3;
  wisps?: THREE.Group;
  poolRadius?: number;
  figureReach?: number;
  figureFeet?: THREE.Vector4[];
  floorTop: number;
}
/** irradiance at 1 m per source: tuned in the captures (wall 25-40 % brighter within 3 cubits of a lampstand) */
export const LAMP_INTENSITY = { tabernacle: 3.4, temple: 0.7 } as const;   // temple 0.35 -> 0.7 with the compression above (A2b F2, F3): the stands model the furniture beside them
export type LampWalk = 'tabernacle' | 'temple';

/** The rooms' boxes, from the same cubit-measured limits as the exposure zones (main.ts, temple-main.ts). */
export function lampBoxes(walk: LampWalk, C: number) {
  const box = (x0: number, x1: number, hz: number, h: number) => new THREE.Box3(new THREE.Vector3(C * x0, 0, C * -hz), new THREE.Vector3(C * x1, C * h, C * hz));
  if (walk === 'tabernacle') return {
    zone: box(-25, -5, 5, 10),                 // holy place: Ex 26:33, twenty cubits
    keepOut: box(-40, -24, 8, 14),             // most holy place (x -35 to -25) and a cubit of the holy place
    even: box(-35, -25, 5, 10),                // the most holy place itself
  };
  return {
    zone: box(-10, 30, 10, 30),                // hekhal: 1 Kgs 6:17, forty cubits
    keepOut: box(-40, -9, 14, 34),             // oracle (x -30 to -10) and a cubit of the hekhal
    even: box(-30, -10, 10, 30),               // the oracle itself
  };
}

/** CPU mirror of the shader's weight (tests): 0 whenever the shader adds nothing. */
export function lampWeight(p: THREE.Vector3, term: Pick<LampTerm, 'zone' | 'keepOut'>, evenRoom: number, cloth = false): number {
  if (evenRoom > 0 || cloth) return 0;
  if (!term.zone.containsPoint(p) || term.keepOut.containsPoint(p)) return 0;
  const t = Math.min(Math.max((p.x - term.keepOut.max.x) / 1.0, 0), 1);
  return t * t * (3 - 2 * t);
}

/** CPU mirror of the contact darkening (tests): the factor the floor's light is multiplied by at a point, 1 = untouched. It takes the lamp weight
 *  (zone, keep-out, cloth, even-room camera), so it is exactly 1 wherever the lamp term is exactly 0. */
export function contactFactor(p: THREE.Vector3, contacts: readonly THREE.Vector4[], floorTop: number, weight: number): number {
  if (weight <= 0 || p.y >= floorTop) return 1;
  let s = 0;
  for (const c of contacts) {
    const q = Math.hypot(Math.max(Math.abs(p.x - c.x) - c.z, 0), Math.max(Math.abs(p.z - c.y) - c.w, 0));
    const t = Math.min(Math.max(q / CONTACT_REACH, 0), 1);
    s = Math.max(s, 1 - t * t * (3 - 2 * t));
  }
  return Math.max(0.75, 1 - CONTACT_DARKEN * s * weight);
}
/** CPU mirror of the metal scatter term's scalar (tests): lamp irradiance x weight x distance falloff x wrapped cosine squared x the lobe's share. 0 where the
 *  weight is 0. nDotH is the cosine between the normal and the half vector (1 = the lobe's centre). */
export function scatterFactor(distance: number, nDotL: number, weight: number, nDotH = 1): number {
  const wrap = Math.min(Math.max(nDotL * (1 - SCATTER_WRAP) + SCATTER_WRAP, 0), 1);
  const lobe = 1 - SCATTER_LOBE.mix + SCATTER_LOBE.mix * SCATTER_LOBE.gain * Math.pow(Math.min(Math.max(nDotH, 0), 1), SCATTER_LOBE.power);
  return weight / (1 + (distance * distance) / (SCATTER_D0 * SCATTER_D0)) * wrap * wrap * lobe;
}
/** CPU mirror of walkShade (tests): the share of its environment a fragment keeps, given the cosine to its nearest lamp. Exactly 1 at weight 0. */
export function envShade(nDotLNearest: number, weight: number): number {
  const t = Math.min(Math.max((0.35 - nDotLNearest) / 1.0, 0), 1);
  return 1 - ENV_SHADE * weight * t * t * (3 - 2 * t);
}
/** CPU mirror of the many-lamp compression (tests): what one lamp's scatter is multiplied by, given every lamp's fall-off at the fragment. */
export function lampCompress(falloffs: readonly number[], i: number): number {
  const sum = falloffs.reduce((a, b) => a + b, 0), top = Math.max(...falloffs);
  return Math.pow(falloffs[i]! / top, LAMP_NEAREST) / (1 + Math.max(sum - 1, 0) * LAMP_KNEE);
}

// Specialise only the lamp-room metal programs. Reuse the installed lamp loop,
// including its keep-out, veil, contact and camera guards. A stand represents a
// finite cluster of flames. Broaden GGX by its angular radius and compress the
// reflected peak smoothly, at constant hue. No extra source, pass or per-wick loop.
let lampSource: string | undefined, metalSource: string;
export function metalLampChunk() {
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  if (chunk === lampSource) return metalSource;
  const start = 'float lampRough = material.roughness;';
  const end = 'material.roughness = lampRough;';
  const a = chunk.indexOf(start), b = chunk.indexOf(end, a);
  if (a < 0 || b < 0) throw Error('Walk lamp loop changed');
  metalSource = chunk.slice(0, a) + /* glsl */`
    float lampRough = material.roughness;
    vec3 priorSpec = reflectedLight.directSpecular;
    float cone = ${METAL.lampRadius} * inversesqrt(lampD2);
    material.roughness = min(1.0, sqrt(lampRough * lampRough + cone));
    directLight.color *= ${METAL.lampShare};
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    vec3 glint = max(reflectedLight.directSpecular - priorSpec, vec3(0.0));
    reflectedLight.directSpecular = priorSpec + glint / (1.0 + max3(glint) / ${METAL.lampPeak});
    ` + chunk.slice(b);
  lampSource = chunk;
  return metalSource;
}
