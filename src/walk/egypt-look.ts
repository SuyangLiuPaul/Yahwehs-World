import { LOOKS, type Look } from './render/looks.ts';

const grade = { slope: 1.12, shadowTint: '#8f9db5', highlightTint: '#ffdfae', tint: .05, saturation: 1.03, vignette: .1 };
export const EGYPT_LOOK: Look = {
  palette: { mud: '#9c7c58', plaster: '#b3946c', grain: '#d2ac58', green: '#6f7f3c', water: '#4f6f63', linen: '#e6dcc6' },
  accent: '#9a4a30',
  sun: { elevation: 36, azimuth: 34, color: '#ffe5bb', intensity: 4.3 },
  sky: { turbidity: 3.6, rayleigh: 1.5, mie: .004, mieG: .82, clouds: .08, ground: '#a99468', desat: .1 },
  ratio: 4.2, weather: { cirrus: .34, heaps: .12, seed: 11 }, fog: { density: .00034, halfHeight: 260 }, grade,
  ev: -.16, far: 11000, hour: { en: 'In the years of plenty, a morning in harvest', zh: '丰年 · 收割时的早晨', ru: 'Годы изобилия, утро жатвы' },
  variants: {
    famine: {
      sun: { elevation: 44, azimuth: 22, color: '#fff0d6', intensity: 4.2 }, sky: { turbidity: 6, rayleigh: 1.9, mie: .006, mieG: .8, clouds: .05, ground: '#b79c70', desat: .3 },
      weather: { cirrus: .16, heaps: 0, seed: 5 }, fog: { density: .0007, halfHeight: 300 }, grade: { ...grade, saturation: .92, slope: 1.08 }, ev: -.22,
      hour: { en: 'In the years of famine', zh: '荒年', ru: 'Годы голода' },
    },
    after: {
      sun: { elevation: 15, azimuth: 284, color: '#ffc183', intensity: 3.5 }, sky: { turbidity: 4.4, rayleigh: 1.9, mie: .004, mieG: .8, clouds: .12, ground: '#a08a62', desat: .1 },
      weather: { cirrus: .46, heaps: .12, seed: 19 }, fog: { density: .0004, halfHeight: 240 }, ev: .02,
      hour: { en: 'Evening in Goshen, after the famine', zh: '荒年过后 · 歌珊的傍晚', ru: 'Вечер в Гесеме после голода' },
    },
  },
};
LOOKS.egypt = EGYPT_LOOK;
