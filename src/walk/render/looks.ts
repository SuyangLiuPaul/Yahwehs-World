// One look per walk — palette, value key, hour of the sun, haze and grade (walks spec §2.0, §2.1, §2.4, §2.9).
//
// World axes are the walks' own: +x east, +z north, +y up. A sun "from" azimuth is the compass bearing the light comes
// from (0 = north, 90 = east), so the vector toward the sun is (sin az, ·, cos az) in (east, ·, north) = (x, ·, z).
import * as THREE from 'three';

export type WalkId = 'tabernacle' | 'temple' | 'ark' | 'palace' | 'nehemiah';

export interface Look {
  /** six albedo swatches (sRGB) and the one accent; the tint pass pulls assets inside them */
  palette: Record<string, string>;
  accent: string;
  sun: { elevation: number; azimuth: number; color: string; intensity: number; on?: boolean };
  /** Preetham sky parameters and the colour of the ground seen in the lower hemisphere of the lighting copy */
  sky: { turbidity: number; rayleigh: number; mie: number; mieG: number; clouds: number; ground: string; desat?: number };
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
    interiorSlope?: number;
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
  variants?: Record<string, Partial<Omit<Look, 'variants'>>>;
}

// shadowTint at roadmap §3.6's '#8f9bad' class (saturation ≤ 20 %), not the old '#7f9ab8'
const neutralGrade = { slope: 1.10, shadowTint: '#8f9bad', highlightTint: '#ffd9a8', tint: 0.04, saturation: 0.96, vignette: 0.08 };

export const LOOKS: Record<WalkId, Look> = {
  tabernacle: {
    palette: { gravel: '#b89a7c', granite: '#8c6a57', linen: '#e9e2d0', goatHair: '#3a2f29', bronze: '#9a6b40', skyShadow: '#8fa3b8' },
    accent: '#3d4f8a',
    sun: { elevation: 20, azimuth: 105, color: '#ffe2bf', intensity: 3.4 },
    sky: { turbidity: 2.6, rayleigh: 1.4, mie: 0.0026, mieG: 0.8, clouds: 0, ground: '#b89a7c' },   // less aureole: T-A looks into the sun
    ratio: 5,
    fog: { density: 0.0009, halfHeight: 60 },
    grade: { ...neutralGrade, slope: 1.22, shadowTint: '#8f9bad', highlightTint: '#ffd6a0', tint: 0.04, interiorSaturation: .96, interiorSaturationHi: 1.33 },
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
    fog: { density: 0.0009, halfHeight: 60 },
    grade: { ...neutralGrade, slope: 1.08, interiorSlope: 1.32, tint: 0.035, saturation: 0.97, interiorSaturation: 1.04, interiorSaturationHi: 1.33, interiorGreenHi: 0.07 },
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
    fog: { density: 0.001, halfHeight: 14, dust: 0.0012, dustTop: 3 },   // was 0.0016 / 0.0025: the hull went milky from the air (review 11-23)
    grade: { ...neutralGrade, slope: 1.10, shadowTint: '#8f9bad', highlightTint: '#ffd2a0', tint: 0.04, saturation: 0.93, vignette: 0.09 },
    ev: 0.4,   // walk-meter 11-23: the yard at s02/s03 crushed (67, 34; review ark 3), aerials 113–119
    hour: { en: 'Dawn', zh: '黎明', ru: 'Рассвет' },
    far: 9000,
    variants: {
      storm: {
        sun: { elevation: 30, azimuth: 95, color: '#9fb0c4', intensity: 0, on: false },
        sky: { turbidity: 10, rayleigh: 3, mie: 0.02, mieG: 0.6, clouds: 1, ground: '#3e443c' },
        fog: { density: 0.004, halfHeight: 40 },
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
    fog: { density: 0.0009, halfHeight: 60 },
    grade: { ...neutralGrade, slope: 1.16, shadowTint: '#9792ad', highlightTint: '#ffcf95', tint: 0.04 },
    ev: 0,   // walk-meter 11-23: court medians 127–161 against 105–125
    hour: { en: 'Late afternoon', zh: '下午', ru: 'Ближе к вечеру' },
    far: 9000,
  },
  nehemiah: {
    palette: { oldStone: '#a79a84', newStone: '#cdbf9f', soot: '#3b3531', mudPlaster: '#b39a78', dryGrass: '#b9a46a', garden: '#5f7046' },
    accent: '#f1ece0',
    sun: { elevation: 34, azimuth: 120, color: '#fff0dc', intensity: 3.4 },
    sky: { turbidity: 4, rayleigh: 1.3, mie: 0.0015, mieG: 0.72, clouds: 0, ground: '#b39a78' },
    ratio: 5,
    fog: { density: 0.0009, halfHeight: 60, dust: 0.0006, dustTop: 8 },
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
        fog: { density: 0.0008, halfHeight: 60 },
        grade: { ...neutralGrade, slope: 1.45, highlightTint: '#ffc88a', tint: 0.04, saturation: 0.98 },
        ev: -0.8,   // +0.2 over the Building look (walk-meter 11-23); golden is the sun and grade, not exposure
        hour: { en: 'Late afternoon — the dedication', zh: '下午 · 献城墙', ru: 'Ближе к вечеру — освящение' },
      },
    },
  },
};

export function resolveLook(walk: WalkId, variant: string | null | undefined, override?: Partial<Look>): Look {
  const base = LOOKS[walk];
  const v = variant ? base.variants?.[variant] ?? {} : {};
  return { ...base, ...v, ...override } as Look;
}

/** Unit vector toward the sun. */
export function sunVector(look: Look, out = new THREE.Vector3()): THREE.Vector3 {
  const el = THREE.MathUtils.degToRad(look.sun.elevation), az = THREE.MathUtils.degToRad(look.sun.azimuth);
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
}
