import { LOOKS, type Look } from './render/looks.ts';
import { nightSky } from './render/night-sky.ts';

const grade = { slope: 1.13, shadowTint: '#8f9db5', highlightTint: '#ffdfae', tint: .05, saturation: 1.02, vignette: .1 };
export const BETHLEHEM_LOOK: Look = {
  palette: { rock: '#c9b894', earth: '#b5916a', barley: '#d2ac58', olive: '#6f7a4c', clay: '#b9744a', wood: '#7d5a36' },
  accent: '#a0523a',
  sun: { elevation: 33, azimuth: 28, color: '#ffe6bd', intensity: 4.2 },
  sky: { turbidity: 3.2, rayleigh: 1.5, mie: .0035, mieG: .82, clouds: .15, ground: '#b39a74', desat: .1 },
  ratio: 4.2, weather: { cirrus: .4, heaps: .3, seed: 7 }, fog: { density: .00021, halfHeight: 420 }, grade,
  ev: -.16, far: 11000, hour: { en: 'The days of Ruth, in barley harvest', zh: '路得的日子 · 割大麦的时候', ru: 'Дни Руфи, жатва ячменя' },
  variants: {
    evening: {
      sun: { elevation: 13, azimuth: 245, color: '#ffbd7d', intensity: 3.3 }, sky: { turbidity: 5, rayleigh: 1.9, mie: .004, mieG: .8, clouds: .15, ground: '#a98a66', desat: .1 },
      weather: { cirrus: .5, heaps: .16, seed: 19 }, fog: { density: .0003, halfHeight: 320 }, ev: .05,
      hour: { en: 'Evening, when the wind blows', zh: '傍晚 · 起风的时候', ru: 'Вечер, когда дует ветер' },
    },
    // No moon and no bright star are drawn, and no light comes from the sky: an even, faint light lets the eye see, and the watch fire is the key
    night: {
      sun: { elevation: 46, azimuth: 312, color: '#a9bde6', intensity: .30, far: .5 },
      dome: nightSky({ zenith: [.0032, .0056, .0135], horizon: [.017, .024, .040], stars: .30, moonlight: [.30, .37, .52], clouds: .22, cloudLit: [.022, .028, .042], cloudDark: [.011, .016, .028], light: 1.5 }),
      fog: { density: .00085, halfHeight: 90 }, grade: { ...grade, shadowTint: '#8797b8', vignette: .12 }, ev: 1.15,
      hour: { en: 'About a thousand years later, by night', zh: '约一千年以后 · 夜间', ru: 'Около тысячи лет спустя, ночь' },
    },
  },
};
LOOKS.bethlehem = BETHLEHEM_LOOK;
