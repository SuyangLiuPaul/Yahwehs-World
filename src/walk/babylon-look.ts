// The lights of Babylon: a summer morning, the night of the feast, the evening at the window. They come with this walk's own page, so that no other walk loads them.
import { LOOKS, neutralGrade, type Look } from './render/looks.ts';

export const BABYLON_LOOK: Look = {
  palette: { silt: '#b59b78', bakedBrick: '#a8845a', glaze: '#1d4a86', plaster: '#cdb892', palm: '#66734a', reed: '#8f8a55', water: '#3a4a3c' },
  accent: '#2a63a4',
  // +z is south here too: 180° less the compass bearing. A summer morning, the sun a little north of east, so it rakes along the front of the gate
  sun: { elevation: 24, azimuth: 111, color: '#ffe6c2', intensity: 3.5 },
  sky: { turbidity: 3.8, rayleigh: 1.4, mie: 0.002, mieG: 0.74, clouds: 0, ground: '#a8977c' },
  ratio: 4.2,
  weather: { cirrus: 0.20, heaps: 0.06, seed: 21 },
  fog: { density: 0.00036, halfHeight: 150, dust: 0.00012, dustTop: 7 },
  grade: { ...neutralGrade, slope: 1.28, saturation: 1.0, tint: 0.03, shadowTint: '#9aa0aa' },
  ev: -0.3,
  hour: { en: 'Morning — in Babylon', zh: '上午 · 巴比伦', ru: 'Утро — Вавилон' },
  far: 9000,
  variants: {
    // the night of the feast (Dan 5): what light there is comes from the lamps
    night: {
      sun: { elevation: 32, azimuth: 60, color: '#9db4e0', intensity: 0.16 },
      sky: { turbidity: 2.2, rayleigh: 0.25, mie: 0.0012, mieG: 0.7, clouds: 0, ground: '#1c2230', desat: 0.2 },
      weather: { cirrus: 0.1, heaps: 0.02, seed: 27 },
      fog: { density: 0.00030, halfHeight: 120 },
      grade: { ...neutralGrade, slope: 1.20, highlightTint: '#ffcf92', tint: 0.05, saturation: 1.0, vignette: 0.16 },
      ev: 0.2,
      hour: { en: 'Night — after the feast', zh: '夜里 · 筵席之后', ru: 'Ночь — после пира' },
    },
    late: {
      sun: { elevation: 5, azimuth: 302, color: '#ffb676', intensity: 3.3 },
      weather: { cirrus: 0.32, heaps: 0.08, seed: 33 },
      fog: { density: 0.00040, halfHeight: 130, dust: 0.00012, dustTop: 7 },
      grade: { ...neutralGrade, slope: 1.24, highlightTint: '#ffcb94', tint: 0.05, saturation: 1.0, shadowTint: '#9a9aa8' },
      ev: -0.1,
      hour: { en: 'Toward evening — the window to the west', zh: '傍晚 · 朝西的窗', ru: 'К вечеру — окно на запад' },
    },
  },
};
LOOKS.babylon = BABYLON_LOOK;
