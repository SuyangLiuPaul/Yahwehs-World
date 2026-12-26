// An authored interior environment for gold (round 5: under the even sanctuary light a metal has nothing to reflect, and
// gold read as beige). A hand-built gradient, not a render of the room: warm walls on a broad plateau around the horizon,
// a darker floor below, a darker ceiling above, and nothing else. No sun, no lamp, no window, no bright spot, no band: a
// smooth function of elevation only, so a gold wall seen from any side meets the same level and can never show a pool,
// while a curved or tilted surface (a cherub's wing, an ark's rail) finds a gentle gradient to model itself on.
import * as THREE from 'three';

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
/** One equirect HDR per level (three turns it into a prefiltered cube when a material binds it). `level` scales the whole
 *  map: the sanctuaries use 1; the palace hall is seen 2.5 stops brighter (exposure) and uses a smaller level. */
export function sanctuaryInteriorEnv(level = 1, opts: InteriorEnvOptions = {}): THREE.DataTexture {
  const color = opts.color ?? ENV_COLOR, flatten = opts.flatten ?? 0, key = `${level}|${color.join(',')}|${flatten}`;
  const hit = cache.get(key); if (hit) return hit;
  const W = 128, H = 64, data = new Uint16Array(W * H * 4), horizon = interiorLevel(0);
  for (let j = 0; j < H; j++) {
    const el = Math.PI / 2 - ((j + 0.5) / H) * Math.PI;
    const L = THREE.MathUtils.lerp(interiorLevel(el), horizon, flatten) * level;
    // warm: walls leaning amber, floor and ceiling a deeper brown
    const r = L * color[0], g = L * color[1], b = L * color[2];
    for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 4;
      data[k] = THREE.DataUtils.toHalfFloat(r); data[k + 1] = THREE.DataUtils.toHalfFloat(g);
      data[k + 2] = THREE.DataUtils.toHalfFloat(b); data[k + 3] = THREE.DataUtils.toHalfFloat(1);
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
