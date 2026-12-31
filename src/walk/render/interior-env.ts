// An authored interior environment for gold (round 5: under the even sanctuary light a metal has nothing to reflect, and
// gold read as beige). A hand-built gradient, not a render of the room: warm walls on a broad plateau around the horizon,
// a darker floor below, a darker ceiling above, and nothing else. No sun, no lamp, no window, no bright spot, no band: a
// smooth function of elevation only, so a gold wall seen from any side meets the same level and can never show a pool,
// while a curved or tilted surface (a cherub's wing, an ark's rail) finds a gentle gradient to model itself on.
import * as THREE from 'three';

// Package 05. Linear reflectance, radiance and finish controls. The chamber
// limits are fractions of the same horizon, independent of camera exposure.
export const METAL = {
  gold: [1, .77, .34],
  room: [.48, .31, .115],
  cornerBlur: [.067, .145],
  curtain: .54,
  innerLevel: 1.60, innerContrast: 1.7, innerWall: [.82, .82, .20], carvingOcclusion: .20,
  figure: .79, cover: .76,
  plateTilt: .022, dent: .058, lap: .085, nailRadius: .006,
  plateRange: [.18, .50], fineRelief: .21, litF90: .88, wallAO: .72,
  lampRadius: .12, lampPeak: 1.25, lampShare: .55,
  highSaturation: 1.14, greenTrim: .04,
  hallGain: .28, hallRough: [.21, .39], hallBeat: .0019, shieldRoll: .005,
  oxide: .32, castingNormal: .11, washNormal: .08,
  silverEdge: .36, silverFloor: .44,
} as const;

// Installed during construction, before the first applyStatic. The same
// translation pass updates this paragraph on subsequent locale changes.
export function metalNote(walk: 'tabernacle' | 'temple' | 'palace') {
  const dialog = typeof document !== 'undefined' && document.getElementById?.('assumptions');
  if (!dialog || dialog.querySelector('[data-metal-note]')) return;
  const note = document.createElement('p');
  note.dataset.metalNote = '';
  if (walk === 'palace') {
    note.dataset.en = 'The shapes of the shield rims and bosses, hammer marks and reflections are illustrative. Scripture does not describe these details.';
    note.dataset.zh = '盾牌边缘和中央凸起的形状、锤痕与反光均为示意。经文没有详述这些细节。';
    note.dataset.ru = 'Форма краёв и выступов в центре щитов, следы чеканки и отражения показаны условно. Писание не описывает эти детали.';
  } else {
    note.dataset.en = 'The size and overlap of the gold sheets, the placement of fasteners, wear and reflections are illustrative. Scripture does not specify these details.';
    note.dataset.zh = '金片的大小与搭接方式、固定件的位置、磨损和反光均为示意。经文没有详述这些细节。';
    note.dataset.ru = 'Размер и нахлёст золотых листов, расположение креплений, следы износа и отражения показаны условно. Писание не уточняет эти детали.';
  }
  dialog.append(note);
}

/** radiance by elevation (radians, -pi/2 floor .. +pi/2 ceiling), scene-linear. Plateau |el| < 22 degrees. */
export function interiorLevel(el: number): number {
  const d = THREE.MathUtils.radToDeg(el);
  // round 6 P1-3: a wider range so a tilted surface finds a gradient (hammering, a lamp arm, a rail): floor 0.05, wall 0.56,
  // ceiling 0.22, the wall plateau narrowed to |el| < 22 degrees. Still a function of elevation only.
  const floor = 0.05, wall = 0.56, ceiling = 0.22;
  // round 6 A2 (R1): the plateau is no longer flat: 0.30 at -22 degrees to 0.82 at +22, so that a 2 degree hammer tilt moves the reflection
  // (on a flat plateau the beaten gold had nothing to show). Elevation only still: a wall seen from any side meets the same level.
  const slope = (x: number) => THREE.MathUtils.lerp(0.30, 0.82, THREE.MathUtils.clamp((x + 22) / 44, 0, 1)) / wall;
  if (d <= 0) return THREE.MathUtils.lerp(floor, wall * slope(Math.max(d, -22)), THREE.MathUtils.smoothstep(d, -66, -22)) * (1 + 0.1 * Math.sin(el) * THREE.MathUtils.smoothstep(d, -66, -22));
  return THREE.MathUtils.lerp(wall * slope(Math.min(d, 22)), ceiling, THREE.MathUtils.smoothstep(d, 22, 85)) * (1 + 0.1 * Math.sin(el) * (1 - THREE.MathUtils.smoothstep(d, 22, 85)));
}

/** the environment's colour per unit level (r, g, b): warm, walls leaning amber. The lamp term's scatter on furniture is given the same colour (chunks.ts WALK_SCATTER_OWN) */
export const ENV_COLOR = [1, 0.98, 0.2] as const;
export interface InteriorEnvOptions { color?: readonly [number, number, number]; flatten?: number }
const cache = new Map<string, THREE.DataTexture>();
/** One equirect HDR per level and alloy. Three prefilters it when a material binds it. */
export function sanctuaryInteriorEnv(level = 1, opts: InteriorEnvOptions = {}): THREE.DataTexture {
  const color = opts.color ?? ENV_COLOR, flatten = opts.flatten ?? 0, key = `${level}|${color.join(',')}|${flatten}`;
  const hit = cache.get(key); if (hit) return hit;
  const W = 128, H = 64, data = new Uint16Array(W * H * 4), horizon = interiorLevel(0);
  for (let j = 0; j < H; j++) {
    const el = Math.PI / 2 - ((j + 0.5) / H) * Math.PI;
    const L = THREE.MathUtils.lerp(interiorLevel(el), horizon, flatten) * level;
    // warm: walls leaning amber, floor and ceiling a deeper brown
    const r = L * color[0], g = L * color[1], b = L * color[2];
    // Every longitude in a row is identical. Convert the four channels only once.
    const hr = THREE.DataUtils.toHalfFloat(r), hg = THREE.DataUtils.toHalfFloat(g);
    const hb = THREE.DataUtils.toHalfFloat(b), ha = THREE.DataUtils.toHalfFloat(1);
    for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 4;
      data[k] = hr; data[k + 1] = hg; data[k + 2] = hb; data[k + 3] = ha;
    }
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.LinearSRGBColorSpace;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.needsUpdate = true;
  cache.set(key, t);
  return t;
}
