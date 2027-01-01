import { LOOKS, type Look } from './render/looks.ts';
import { nightSky } from './render/night-sky.ts';

export const CAPERNAUM_LOOK: Look = {
  palette: { rock: '#595353', earth: '#b8956a', water: '#327b86', olive: '#65713c', clay: '#bf7347', wood: '#86512f' },
  accent: '#903d30',
  sun: { elevation: 21, azimuth: 59, color: '#ffdaa2', intensity: 4.3 },
  sky: { turbidity: 3.6, rayleigh: 1.7, mie: .004, mieG: .82, clouds: .17, ground: '#a58c6d', desat: .08 },
  ratio: 4.1, weather: { cirrus: .44, heaps: .25, seed: 16 }, fog: { density: .00034, halfHeight: 260 },
  grade: { slope: 1.13, shadowTint: '#8b9cb3', highlightTint: '#ffdfa4', tint: .05, saturation: 1.04, vignette: .1 },
  ev: -.14, far: 11000, hour: { en: 'Early morning on the Sea of Galilee', zh: '清晨的加利利海', ru: 'Раннее утро на Галилейском море' },
  variants: {
    evening: {
      sun: { elevation: 6, azimuth: 309, color: '#ffb67c', intensity: 1.8 },
      dome: nightSky({ zenith: [.050,.105,.20], horizon: [.30,.27,.29],
        glow: { azimuth: 309, color: [1.7,.72,.25], height: .13, width: 7 },
        clouds: .38, cloudLit: [.66,.38,.24], cloudDark: [.11,.12,.17], light: 1.15 }),
      fog: { density: .00042, halfHeight: 260 }, ev: .30,
      hour: { en: 'Evening on the lake', zh: '湖上的傍晚', ru: 'Вечер на озере' },
    },
  },
};
LOOKS.capernaum = CAPERNAUM_LOOK;
