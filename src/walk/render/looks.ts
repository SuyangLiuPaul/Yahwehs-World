// One look per walk — palette, value key, hour of the sun, haze and grade (walks spec §2.0, §2.1, §2.4, §2.9).
//
// World axes are the walks' own: +x east, +z north, +y up, in the four walks named in compass.ts (and the ark); where +z is south an azimuth
// here is 180 less the compass bearing. A sun "from" azimuth is the compass bearing the light comes
// from (0 = north, 90 = east), so the vector toward the sun is (sin az, ·, cos az) in (east, ·, north) = (x, ·, z).
import * as THREE from 'three';
import { METAL } from './interior-env.ts';
import type { SkyResult } from './sky.ts';

export type WalkId = 'tabernacle' | 'temple' | 'ark' | 'palace' | 'nehemiah' | 'herod' | 'jericho' | 'sinai' | 'ezekiel' | 'crossing' | 'babylon' | 'capernaum' | 'bethlehem' | 'egypt' | 'voyage' | 'new-jerusalem';

// Visible scenery only. The atmosphere in the lighting cube, sun and Cycles world stay fixed.
// Distances in metres. The unbaked apron overlaps the first strip by the last 150 m.
// A phone spends the old four cylinders' triangle budget on three cylinders and the apron.
export const DISTANCE = {
  bands: [[850, 1650], [1650, 3150], [3150, 6700]] as [number, number][],
  overlap: 150,
  // Scene-linear radiance. The disc is added after the shoulder. Outside it
  // even the bright side of a cloud stays below the bloom threshold (4).
  skyKnee: .58, skyCeiling: 1.85, disc: 4.5, glare: .85,
  horizon: .70, warmRatio: 1.26, ridgeFoot: .19, // fraction of the strip, measured from its buried edge
  cloudWidth: 640, phoneCloudWidth: 320, cloudSeconds: 1, wind: .004, cirrusSpeed: 1.68,
  outdoorShadowLift: .48, // gain at black, falling to zero before the bright midtones
  hills: { judea: 1, granite: 1, meadow: 1 },
  desktop: { angular: 720, radial: 40, apron: 288, rows: 18, shadowSteps: 7 },
  phone: { angular: 480, radial: 28, apron: 128, rows: 5, shadowSteps: 4 },
};

export interface Look {
  /** six albedo swatches (sRGB) and the one accent; the tint pass pulls assets inside them */
  palette: Record<string, string>;
  accent: string;
  sun: { elevation: number; azimuth: number; color: string; intensity: number; on?: boolean; /** how much of it reaches the far hills (default 1): a fire at night is no sun */ far?: number };
  /** Preetham sky parameters and the colour of the ground seen in the lower hemisphere of the lighting copy */
  sky: { turbidity: number; rayleigh: number; mie: number; mieG: number; clouds: number; ground: string; desat?: number };
  /** Visible weather only, never sampled by the IBL or lightmap. */
  weather: { cirrus: number; heaps: number; seed: number };
  /** target sunlit : shadow ratio on a vertical mid-grey wall (spec 4:1–6:1); the IBL strength is solved for it */
  /** linear RGB multiplier on the baked light (default 1, 1, 1) */
  bakeTint?: [number, number, number];
  /** 0-1: how far the interior atlas set's baked light is taken toward its own luminance (rooms only): the ark's decks took a
   *  strong red cast from the warm lamps and dawn sun in the bake (round 6 P1-7); a tint multiplies, and turned the beams green */
  bakeDesatInt?: number;
  ratio: number;
  fog: { density: number; halfHeight: number; dust?: number; dustTop?: number };
  grade: { slope: number; shadowTint: string; highlightTint: string; tint: number; tintHi?: number; saturation: number; vignette: number;
    /** saturation inside the rooms (zone.fog === false) instead of `saturation` (round 6 A2 R1: AgX's inset mixes ~8 % of red and green into blue, which holds a
     *  lit gold wall at 55-62 % HSV saturation against the spec's 66-77 %; the rooms of the two sanctuaries are graded up to the spec) */
    interiorSaturation?: number;
    /** contrast inside the rooms instead of `slope`: a room of gold under one level of light sits in the middle of the scale, and at the court's slope it was one mustard */
    interiorSlope?: number; shadowLift?: number;
    /** the same at the bright end (display-linear luminance 0.45 and above, eased in from 0.18; round 6 A2b): AgX desaturates as it brightens, so a lamp-lit wall and a
     *  burnished lampstand went to cream; undefined = interiorSaturation at both ends */
    interiorSaturationHi?: number;
    /** inside the rooms, how much green is taken out at the bright end (same ease as interiorSaturationHi, display-linear 0.18 to 0.45), luminance kept
     *  (round 6 A2c, F14): the bright-end saturation push leans a lit gold toward lemon as it brightens (temple furniture 42 degrees at luma 160 against
     *  a wall at 39 at luma 117); this takes the lean back out. Dark mid-tones are untouched. undefined = none */
    interiorGreenHi?: number };
  /** base exposure in stops; zones add to it */
  ev: number;
  /** wetness 0..1 (storm): roughness −0.25 and albedo ×0.8 on wear-patched surfaces */
  wet?: number;
  /** time-of-day line under the walk's title card */
  hour: { en: string; zh: string; ru: string };
  /** metres the camera can see */
  far: number;
  /** a sky that is not the sun's: night, or the grey before dawn (night-sky.ts builds the dome and the light copy) */
  dome?: (renderer: THREE.WebGLRenderer, look: Look, envSize: number) => SkyResult;
  variants?: Record<string, Partial<Omit<Look, 'variants'>>>;
}

// shadowTint at roadmap §3.6's '#8f9bad' class (saturation ≤ 20 %), not the old '#7f9ab8'
export const neutralGrade = { slope: 1.10, shadowTint: '#8f9bad', highlightTint: '#ffd9a8', tint: 0.04, saturation: 0.96, vignette: 0.08 };

/** The crossing, Babylon, Capernaum and the voyage bring their looks with them (crossing-look.ts, babylon-look.ts, capernaum-look.ts, voyage-look.ts), so that the other walks need not load them. */
export const LOOKS: Record<Exclude<WalkId, 'crossing' | 'babylon' | 'capernaum' | 'bethlehem' | 'egypt' | 'voyage'>, Look> & { crossing?: Look; babylon?: Look; capernaum?: Look; bethlehem?: Look; egypt?: Look; voyage?: Look } = {
  tabernacle: {
    palette: { gravel: '#b89a7c', granite: '#8c6a57', linen: '#e9e2d0', goatHair: '#3a2f29', bronze: '#9a6b40', skyShadow: '#8fa3b8' },
    accent: '#3d4f8a',
    sun: { elevation: 20, azimuth: 105, color: '#ffe2bf', intensity: 3.4 },
    sky: { turbidity: 2.6, rayleigh: 1.4, mie: 0.0026, mieG: 0.8, clouds: 0, ground: '#b89a7c' },   // less aureole: T-A looks into the sun
    ratio: 5,
    weather: { cirrus: 0.16, heaps: 0.09, seed: 1 },
    fog: { density: 0.0002, halfHeight: 90 },
    grade: { ...neutralGrade, slope: 1.22, shadowTint: '#8f9bad', highlightTint: '#ffd6a0', tint: 0.04, interiorSaturation: .96, interiorSaturationHi: METAL.highSaturation },
    ev: 0,
    hour: { en: 'Early morning — the morning offering', zh: '清晨 · 早晨的献祭', ru: 'Раннее утро — утренняя жертва' },
    far: 9000,
  },
  temple: {
    palette: { limestone: '#e3d8c0', outcrop: '#cdbfa3', terraRossa: '#8a5a3c', olive: '#6f7752', cedar: '#8f5a36', bronze: '#b07a45' },
    accent: '#c9a227',
    sun: { elevation: 38, azimuth: 125, color: '#fff0dc', intensity: 3.4 },
    sky: { turbidity: 2.6, rayleigh: 1.2, mie: 0.005, mieG: 0.8, clouds: 0.18, ground: '#cdbfa3', desat: 0.3 },
    ratio: 5,
    weather: { cirrus: 0.32, heaps: 0.38, seed: 2 },
    fog: { density: 0.00043, halfHeight: 150 },
    grade: { ...neutralGrade, slope: 1.08, interiorSlope: 1.32, tint: 0.035, saturation: 0.97, interiorSaturation: 1.04, interiorSaturationHi: METAL.highSaturation, interiorGreenHi: METAL.greenTrim },
    ev: 0.4,   // walk-meter 11-23: court medians 54–136, most under 105
    hour: { en: 'Mid-morning', zh: '上午', ru: 'Утро' },
    far: 9000,
  },
  ark: {
    palette: { pitch: '#2b2420', timber: '#7b6753', wetEarth: '#5a4a3a', meadow: '#77804f', mist: '#c9cfc8', straw: '#b9a46a' },
    accent: '#ffb46b',
    bakeDesatInt: 0.9,   // baked decks read hue 12 deg at 57 % saturation (#a66047); the target is 25-35 deg at <= 40 %
    sun: { elevation: 12, azimuth: 95, color: '#ffd4a8', intensity: 3.2 },
    sky: { turbidity: 4.2, rayleigh: 1.6, mie: 0.003, mieG: 0.9, clouds: 0.35, ground: '#6a6a48' },
    ratio: 4.5,
    weather: { cirrus: 0.43, heaps: 0.28, seed: 3 },
    fog: { density: 0.00024, halfHeight: 68, dust: 0.0003, dustTop: 3 },
    grade: { ...neutralGrade, slope: 1.10, shadowTint: '#8f9bad', highlightTint: '#ffd2a0', tint: 0.04, saturation: 0.93, vignette: 0.09 },
    ev: 0.4,   // walk-meter 11-23: the yard at s02/s03 crushed (67, 34; review ark 3), aerials 113–119
    hour: { en: 'Dawn', zh: '黎明', ru: 'Рассвет' },
    far: 9000,
    variants: {
      storm: {
        sun: { elevation: 30, azimuth: 95, color: '#9fb0c4', intensity: 0, on: false },
        sky: { turbidity: 10, rayleigh: 3, mie: 0.02, mieG: 0.6, clouds: 1, ground: '#3e443c' },
        weather: { cirrus: 0.55, heaps: 1, seed: 4 },
        fog: { density: 0.0035, halfHeight: 60 },
        grade: { slope: 1.12, shadowTint: '#7d8fa3', highlightTint: '#c9d3dd', tint: 0.03, saturation: 0.88, vignette: 0.12 },
        ev: -0.5,
        wet: 1,
        hour: { en: 'The storm', zh: '风雨', ru: 'Буря' },
      },
    },
  },
  palace: {
    palette: { limestone: '#e3d8c0', paving: '#cfc3a8', cedar: '#8f5a36', weatheredCedar: '#8a7a68', plaster: '#d8cdb6', terraRossa: '#8a5a3c' },
    accent: '#c9a227',
    bakeDesatInt: 0.75,   // the hall's baked light had bounced off red cedar many times over: floor and shafts read salmon (2026-12-22)
    sun: { elevation: 30, azimuth: 235, color: '#ffdcb0', intensity: 3.4 },
    sky: { turbidity: 3.4, rayleigh: 1.4, mie: 0.006, mieG: 0.82, clouds: 0, ground: '#cfc3a8', desat: 0.2 },
    ratio: 5,
    weather: { cirrus: 0.39, heaps: 0.14, seed: 5 },
    fog: { density: 0.00046, halfHeight: 140 },
    grade: { ...neutralGrade, slope: 1.16, shadowTint: '#9792ad', highlightTint: '#ffcf95', tint: 0.04 },
    ev: 0,   // walk-meter 11-23: court medians 127–161 against 105–125
    hour: { en: 'Late afternoon', zh: '下午', ru: 'Ближе к вечеру' },
    far: 9000,
  },
  herod: {
    palette: { limestone: '#e8dcc3', paving: '#cdbd9b', white: '#efe7d6', cedar: '#8a5a38', terraRossa: '#8a5a3c', olive: '#6f7752' },
    accent: '#c9a227',
    // Morning from the south-east: the front of the house, which faces east, and the great southern wall both stand in the sun.
    // In this one walk +z is south (herod-compass.ts), so south-east, 128 degrees, is written 180 - 128.
    sun: { elevation: 34, azimuth: 52, color: '#ffeace', intensity: 3.4 },
    sky: { turbidity: 3.2, rayleigh: 1.4, mie: 0.004, mieG: 0.8, clouds: 0, ground: '#cfc3a8', desat: 0.4 },
    ratio: 5,
    weather: { cirrus: 0.3, heaps: 0.18, seed: 9 },
    fog: { density: 0.00016, halfHeight: 160 },
    grade: { ...neutralGrade, slope: 1.22, tint: 0.035 },
    ev: -0.2,
    hour: { en: 'Morning', zh: '上午', ru: 'Утро' },
    far: 9000,
  },
  ezekiel: {
    palette: { limestone: '#e6d9bd', paving: '#cbbb97', cedar: '#8a5a38', panel: '#b07f50', olive: '#6f7f4c', water: '#3f6a62' },
    accent: '#c9a227',
    // Morning. This walk's +z is south as in Herod's, so the bearing, 122 degrees, is written 180 - 122: the east gate, the porch and the river's upstream
    // view all stand in the sun.
    sun: { elevation: 36, azimuth: 58, color: '#ffebcf', intensity: 3.4 },
    sky: { turbidity: 3.0, rayleigh: 1.45, mie: 0.0035, mieG: 0.8, clouds: 0, ground: '#c9bfa4', desat: 0.3 },
    ratio: 5,
    weather: { cirrus: 0.32, heaps: 0.2, seed: 12 },
    fog: { density: 0.00016, halfHeight: 170 },
    grade: { ...neutralGrade, slope: 1.24, tint: 0.035 },
    ev: -0.25,
    hour: { en: 'Morning', zh: '上午', ru: 'Утро' },
    far: 9000,
  },
  // Revelation 21:23, 25; 22:5: no sun, no moon, no lamp, no night. No light has a direction here, no shadow points to one, and the sky is one even brightness
  // on every side (new-jerusalem-surfaces.ts draws it in place of this one's).
  'new-jerusalem': {
    palette: { jasper: '#b9cbb8', gold: '#d8b777', pearl: '#ece5da', leaf: '#5d7c36', water: '#7fa9a2' },
    accent: '#c9a227',
    sun: { elevation: 88, azimuth: 90, color: '#ffffff', intensity: 0, on: false },
    sky: { turbidity: 3, rayleigh: 1, mie: 0.0001, mieG: 0.1, clouds: 0, ground: '#c9bfa4', desat: 0.6 },
    ratio: 2,
    weather: { cirrus: 0, heaps: 0, seed: 1 },
    fog: { density: 0.00005, halfHeight: 400 },
    grade: { ...neutralGrade, slope: 1.44, shadowLift: 0.05, tint: 0.02, vignette: 0.04, saturation: 1.12 },
    ev: 0.3,
    hour: { en: 'There will be no night there', zh: '在那里没有黑夜', ru: 'Ночи там не будет' },
    far: 9000,
  },
  nehemiah: {
    palette: { oldStone: '#a79a84', newStone: '#cdbf9f', soot: '#3b3531', mudPlaster: '#b39a78', dryGrass: '#b9a46a', garden: '#5f7046' },
    accent: '#f1ece0',
    sun: { elevation: 34, azimuth: 120, color: '#fff0dc', intensity: 3.4 },
    sky: { turbidity: 4, rayleigh: 1.3, mie: 0.0015, mieG: 0.72, clouds: 0, ground: '#b39a78' },
    ratio: 5,
    weather: { cirrus: 0.14, heaps: 0.34, seed: 6 },
    fog: { density: 0.00046, halfHeight: 150, dust: 0.00018, dustTop: 8 },
    // Building: shade toward a neutral warm grey (the review found new stone mint-green in shade)
    grade: { ...neutralGrade, slope: 1.45, saturation: 0.92, tint: 0.03, shadowTint: '#ab9d90' },
    bakeTint: [1.13, 1.0, 0.84],   // walk-hue: shaded limestone at N-A read 110° at 6 % saturation (band 25–60°)
    ev: -0.5,   // walk-meter 11-23: Building medians 140–174 against 105–125
    hour: { en: 'Mid-morning — the work under way', zh: '上午 · 工程进行中', ru: 'Утро — работа идёт' },
    far: 9000,
    variants: {
      dedication: {
        // golden (the review: Dedication read as blue midday): warmer sun and highlights, paler dome, a little brighter
        sun: { elevation: 24, azimuth: 250, color: '#ffd9a0', intensity: 3.4 },
        sky: { turbidity: 3.6, rayleigh: 1.5, mie: 0.0015, mieG: 0.724, clouds: 0, ground: '#b39a78', desat: 0.3 },
        weather: { cirrus: 0.24, heaps: 0.21, seed: 7 },
        fog: { density: 0.00042, halfHeight: 150 },
        grade: { ...neutralGrade, slope: 1.45, highlightTint: '#ffc88a', tint: 0.04, saturation: 0.98 },
        ev: -0.8,   // +0.2 over the Building look (walk-meter 11-23); golden is the sun and grade, not exposure
        hour: { en: 'Late afternoon — the dedication', zh: '下午 · 献城墙', ru: 'Ближе к вечеру — освящение' },
      },
    },
  },
  sinai: {
    palette: { gravel: '#b39579', granite: '#8f6350', varnish: '#3c2c25', goatHair: '#3a2f29', ash: '#8c8780', skyShadow: '#8fa3b8' },
    accent: '#a8603c',
    // +x is on the right of one who faces the mountain; the morning sun comes from his left, along the walls
    sun: { elevation: 25, azimuth: 292, color: '#ffe0b8', intensity: 3.5 },
    sky: { turbidity: 2.6, rayleigh: 1.45, mie: 0.0018, mieG: 0.76, clouds: 0, ground: '#b39579' },
    ratio: 5,
    weather: { cirrus: 0.20, heaps: 0.05, seed: 17 },
    fog: { density: 0.00022, halfHeight: 160 },
    grade: { ...neutralGrade, slope: 1.24, shadowTint: '#8f9bad', highlightTint: '#ffd6a0', tint: 0.04, saturation: 1.0 },
    ev: -0.2,
    hour: { en: 'Early morning — before the mountain', zh: '清晨 · 山下', ru: 'Раннее утро — перед горой' },
    far: 9000,
    variants: {
      // the third day, when it was morning (Ex 19:16): the light comes in low under the cloud
      cloud: {
        sun: { elevation: 13, azimuth: 286, color: '#ffc79a', intensity: 1.5 },
        sky: { turbidity: 7, rayleigh: 2.2, mie: 0.004, mieG: 0.7, clouds: 0.9, ground: '#5c5049', desat: 0.35 },
        weather: { cirrus: 0.5, heaps: 0.92, seed: 23 },
        fog: { density: 0.00034, halfHeight: 140, dust: 0.0002, dustTop: 8 },
        grade: { ...neutralGrade, slope: 1.20, shadowTint: '#8391a3', highlightTint: '#e8cdb0', tint: 0.04, saturation: 0.94, vignette: 0.12 },
        ev: -0.35,
        hour: { en: 'The third day — morning', zh: '第三天 · 早晨', ru: 'Третий день — утро' },
      },
      late: {
        sun: { elevation: 24, azimuth: 68, color: '#ffd49e', intensity: 3.4 },
        weather: { cirrus: 0.30, heaps: 0.10, seed: 29 },
        fog: { density: 0.00030, halfHeight: 140 },
        hour: { en: 'Late in the day', zh: '日头偏西', ru: 'К концу дня' },
      },
    },
  },
  jericho: {
    palette: { marl: '#b59a74', mudbrick: '#9a7a55', plaster: '#cdb898', palm: '#66734a', barley: '#b8a160', hills: '#a8866a' },
    accent: '#a3150f',
    // this walk's +z is south, so a sun in the south-east stands at 180° − its compass bearing
    sun: { elevation: 27, azimuth: 62, color: '#ffeacb', intensity: 3.4 },
    sky: { turbidity: 3.4, rayleigh: 1.35, mie: 0.0018, mieG: 0.74, clouds: 0, ground: '#9d9484' },
    ratio: 4.4,
    weather: { cirrus: 0.18, heaps: 0.08, seed: 9 },
    fog: { density: 0.00034, halfHeight: 170, dust: 0.00012, dustTop: 7 },
    grade: { ...neutralGrade, slope: 1.30, saturation: 0.98, tint: 0.03, shadowTint: '#a59a93' },
    ev: -0.45,
    hour: { en: 'Morning — the city shut up', zh: '上午 · 城门关得严紧', ru: 'Утро — город заперт' },
    far: 9000,
    variants: {
      // the seventh day: they rose early, at the dawning of the day (Josh 6:15)
      dawn: {
        sun: { elevation: 9, azimuth: 86, color: '#ffc58c', intensity: 3.0 },
        sky: { turbidity: 3.2, rayleigh: 1.8, mie: 0.0022, mieG: 0.76, clouds: 0, ground: '#a98d6c' },
        weather: { cirrus: 0.34, heaps: 0.05, seed: 11 },
        fog: { density: 0.00048, halfHeight: 90, dust: 0.0001, dustTop: 5 },
        grade: { ...neutralGrade, slope: 1.24, highlightTint: '#ffc690', tint: 0.05, saturation: 1.0, shadowTint: '#a09aa4' },
        ev: -0.15,
        hour: { en: 'Dawn — the seventh day', zh: '黎明 · 第七日', ru: 'Рассвет — седьмой день' },
      },
      fallen: {
        sun: { elevation: 33, azimuth: 56, color: '#ffedd2', intensity: 3.4 },
        weather: { cirrus: 0.22, heaps: 0.10, seed: 13 },
        fog: { density: 0.00040, halfHeight: 150, dust: 0.00045, dustTop: 10 },
        hour: { en: 'The seventh day — after the shout', zh: '第七日 · 呼喊之后', ru: 'Седьмой день — после возгласа' },
      },
    },
  },
};

export function resolveLook(walk: WalkId, variant: string | null | undefined, override?: Partial<Look>): Look {
  const base = LOOKS[walk]; if (!base) throw Error(`${walk}: its look is not here yet`);
  const v = variant ? base.variants?.[variant] ?? {} : {};
  return { ...base, ...v, ...override } as Look;
}

/** Unit vector toward the sun. */
export function sunVector(look: Look, out = new THREE.Vector3()): THREE.Vector3 {
  const el = THREE.MathUtils.degToRad(look.sun.elevation), az = THREE.MathUtils.degToRad(look.sun.azimuth);
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
}
