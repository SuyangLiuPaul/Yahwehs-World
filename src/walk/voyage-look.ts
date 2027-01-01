// The lights of the voyage: a clear autumn day in the harbour, the storm in which neither sun nor stars appeared (27:20), the fourteenth night, the
// grey before daybreak with a lamp on deck, and the wet morning in the bay (28:2, rain and cold). They come with this walk's own page.
import { LOOKS, type Look } from './render/looks.ts';
import { nightSky } from './render/night-sky.ts';

const grade = { slope: 1.14, shadowTint: '#8f9bad', highlightTint: '#ffe2c0', tint: 0.04, saturation: 0.98, vignette: 0.10 };
export const VOYAGE_LOOK: Look = {
  palette: { hull: '#a5773f', sail: '#cdbf9f', rock: '#a89a82', water: '#1d5a6b', scrub: '#515a37', skyShadow: '#8fa3b8' }, accent: '#8c3a24',
  sun: { elevation: 27, azimuth: 246, color: '#ffdcae', intensity: 4.0 },
  sky: { turbidity: 3.4, rayleigh: 1.5, mie: 0.003, mieG: 0.8, clouds: 0.2, ground: '#8a8f86', desat: 0.12 },
  ratio: 4.4, weather: { cirrus: 0.36, heaps: 0.34, seed: 27 }, fog: { density: 0.00030, halfHeight: 160 }, grade, ev: -0.2,
  hour: { en: 'Fair Havens, in Crete', zh: '佳澳 · 克里特', ru: 'Хорошие Пристани на Крите' }, far: 9000,
  variants: {
    storm: {
      sun: { elevation: 46, azimuth: 62, color: '#e6eaea', intensity: 0.95, far: 0.3 },
      dome: nightSky({ zenith: [0.110, 0.124, 0.140], horizon: [0.235, 0.252, 0.262], clouds: 0.86, cloudLit: [0.225, 0.240, 0.250], cloudDark: [0.062, 0.071, 0.084], light: 1.25 }),
      fog: { density: 0.0036, halfHeight: 400 }, ev: 0.60, grade: { ...grade, saturation: 0.94, slope: 1.34, vignette: 0.15 }, hour: { en: 'The storm — many days', zh: '狂风大浪 · 多日', ru: 'Буря — многие дни' },
    },
    night: {
      sun: { elevation: 40, azimuth: 320, color: '#9fb2cc', intensity: 0.13, far: 0.2 },
      dome: nightSky({ zenith: [0.0040, 0.0058, 0.0096], horizon: [0.0175, 0.0235, 0.0330], clouds: 0.80, cloudLit: [0.0165, 0.0215, 0.0300], cloudDark: [0.0045, 0.0062, 0.0098], light: 1.5 }),
      fog: { density: 0.0036, halfHeight: 300 }, ev: 1.75, grade: { ...grade, shadowTint: '#8593ab', saturation: 0.92, vignette: 0.16 }, hour: { en: 'The fourteenth night', zh: '第十四天夜间', ru: 'Четырнадцатая ночь' },
    },
    dawn: {
      sun: { elevation: 9, azimuth: 96, color: '#ffc49a', intensity: 0.42, far: 0.3 },
      dome: nightSky({ zenith: [0.030, 0.046, 0.088], horizon: [0.120, 0.132, 0.168], glow: { azimuth: 97, color: [1.30, 0.60, 0.27], height: 0.17, width: 4 }, clouds: 0.62, cloudLit: [0.235, 0.165, 0.150], cloudDark: [0.052, 0.062, 0.092], light: 1.5 }),
      fog: { density: 0.0018, halfHeight: 160 }, ev: 1.05, grade: { ...grade, shadowTint: '#8794ab' }, hour: { en: 'Before daybreak', zh: '天渐亮的时候', ru: 'Перед наступлением дня' },
    },
    beach: {
      sun: { elevation: 24, azimuth: 118, color: '#fff0dc', intensity: 1.9, far: 0.6 },
      dome: nightSky({ zenith: [0.215, 0.250, 0.300], horizon: [0.500, 0.520, 0.530], glow: { azimuth: 118, color: [0.34, 0.27, 0.19], height: 0.35, width: 3 }, clouds: 0.80, cloudLit: [0.520, 0.525, 0.525], cloudDark: [0.175, 0.195, 0.220], light: 1.2 }),
      fog: { density: 0.0006, halfHeight: 180 }, ev: -0.05, grade: { ...grade, saturation: 0.94 }, hour: { en: 'Daylight, in the bay', zh: '天亮了 · 海湾里', ru: 'Настал день — в заливе' },
    },
  },
};
LOOKS.voyage = VOYAGE_LOOK;
