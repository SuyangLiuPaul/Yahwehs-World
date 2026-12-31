// The four lights of the crossing: the low sun of evening, the fire of the pillar by night and in the morning watch, the sun at daybreak.
// They come with this walk's own page (render/looks.ts LOOKS), with the night's sky, so that no other walk loads them.
import { LOOKS, type Look } from './render/looks.ts';
import { nightSky } from './render/night-sky.ts';

const grade = { slope: 1.16, shadowTint: '#8f9bad', highlightTint: '#ffd6a8', tint: 0.04, saturation: 0.98, vignette: 0.10 };
export const CROSSING_LOOK: Look = {
  palette: { sand: '#bfa384', rock: '#8f6350', tent: '#3a2f29', water: '#1d5a63', skyShadow: '#8fa3b8' }, accent: '#ffb46b',
  sun: { elevation: 11, azimuth: 252, color: '#ffc491', intensity: 3.3 },
  sky: { turbidity: 5.2, rayleigh: 1.5, mie: 0.0035, mieG: 0.8, clouds: 0.1, ground: '#a98f72', desat: 0.26 },
  ratio: 4.6, weather: { cirrus: 0.10, heaps: 0.20, seed: 41 }, fog: { density: 0.00036, halfHeight: 110 }, grade, ev: -0.15,
  hour: { en: 'Evening — the camp by the sea', zh: '傍晚 · 海边的营', ru: 'Вечер — стан у моря' }, far: 9000,
  variants: {
    // the key light is the fire of the pillar in the west; the moon, just past full (12:6, 51; Num 33:3), stands in the east and fills the shade
    night: {
      sun: { elevation: 17, azimuth: 268, color: '#ffb57c', intensity: 0.74, far: 0.08 },
      dome: nightSky({ zenith: [0.0022, 0.0036, 0.0074], horizon: [0.0120, 0.0165, 0.0240], stars: 0.36, moon: { azimuth: 97, elevation: 27, radius: 0.42 }, moonlight: [0.62, 0.74, 0.98], clouds: 0.30, cloudLit: [0.026, 0.031, 0.040], cloudDark: [0.010, 0.014, 0.024], light: 1.15 }),
      fog: { density: 0.0016, halfHeight: 46, dust: 0.0022, dustTop: 4 }, ev: 0.85,
      grade: { ...grade, shadowTint: '#8593ab', vignette: 0.14 }, hour: { en: 'Night — a strong east wind', zh: '夜间 · 大东风', ru: 'Ночь — сильный восточный ветер' },
    },
    watch: {
      sun: { elevation: 17, azimuth: 268, color: '#ffb57c', intensity: 0.52, far: 0.08 },
      dome: nightSky({ zenith: [0.020, 0.040, 0.092], horizon: [0.090, 0.128, 0.190], glow: { azimuth: 84, color: [2.3, 0.88, 0.28], height: 0.15, width: 5 }, stars: 0.12, moonlight: [0.10, 0.12, 0.16], clouds: 0.40, cloudLit: [0.36, 0.215, 0.17], cloudDark: [0.060, 0.076, 0.125], light: 1.35 }),
      fog: { density: 0.0010, halfHeight: 50, dust: 0.0022, dustTop: 4 }, ev: 0.75,
      grade: { ...grade, shadowTint: '#8794ab' }, hour: { en: 'The morning watch', zh: '晨更', ru: 'Утренняя стража' },
    },
    morning: {
      sun: { elevation: 9, azimuth: 80, color: '#ffc896', intensity: 3.2 },
      sky: { turbidity: 3.2, rayleigh: 1.8, mie: 0.003, mieG: 0.82, clouds: 0.1, ground: '#a98f72', desat: 0.12 }, weather: { cirrus: 0.34, heaps: 0.18, seed: 9 },
      fog: { density: 0.00042, halfHeight: 90, dust: 0.0007, dustTop: 9 }, ev: 0.05, hour: { en: 'Daybreak', zh: '天亮', ru: 'Рассвет' },
    },
  },
};
LOOKS.crossing = CROSSING_LOOK;
