// The plan of the New Jerusalem walk (Revelation 21-22). World axes: +x east, +z SOUTH, the street at 0; cubits.
//
// What is written: a wall of 144 cubits (21:17) with twelve gates, three on a side (21:12-13), twelve foundations (21:14), a city foursquare whose length,
// width and height are each 12,000 stadia (21:16), a street of gold (21:21) and the river down the middle of it (22:1-2). Only the 144 cubits can be walked
// at full size. Twelve thousand stadia, some 2,200 km, cannot: here the side of the city is 1,200 cubits, one stadium drawn as a tenth of a cubit, and what is
// high or far is left to pass out of sight. Where the gates and the river stand to one another is ours.
import { fbm, smoothstep, vnoise } from './jerusalem-terrain.ts';

/** The ordinary cubit, "the measure of a man" (21:17), in metres. */
export const CUBIT = 0.445;
export const SIDE = 1200, HALF = SIDE / 2;
export const WALL = { height: 144, thick: 36 };
/** East gates by their place along the wall (z); the south and north gates stand at the same steps westward. */
export const GATES = [-SIDE / 4, 0, SIDE / 4] as const;
export const GATE = { half: 14, spring: 36, top: 50, rim: 27, stands: 21 };
/** Twelve foundations, one on another; the lowest stands out furthest. */
export const COURSE = { high: 2.6, step: 1.1, count: 12, ledge: 3.4 };
export const FOOT = COURSE.high * COURSE.count;
/** Open way inside the wall, and the street: half its width to the house fronts. */
export const LANE = 126, STREET = 44;
export const LANE_MID = (WALL.thick + LANE) / 2, BLOCK_END = HALF - LANE;
/** Where the houses end in the west; the city's own west wall stands 126 cubits beyond. */
export const WEST = LANE - SIDE;
/** The river: half its width, half the width of the planted banks, the water's level. */
export const RIVER = { half: 8, bank: 19, water: -0.55, bed: -1.1 };

/** The river's course: down the middle of the street towards the visitor, then along inside the wall, out of sight round the corner. */
export const COURSE_LINE: readonly (readonly [number, number])[] = (() => {
  const p: [number, number][] = [], X = -LANE_MID, Z = HALF - (WALL.thick + LANE) / 2, r = 40;
  for (let x = WEST; x < X - r; x += 12) p.push([x, 0]);
  for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; p.push([X - r + Math.sin(a) * r, r - Math.cos(a) * r]); }
  for (let z = r + 12; z < Z - r; z += 12) p.push([X, z]);
  for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; p.push([X - r + Math.cos(a) * r, Z - r + Math.sin(a) * r]); }
  for (let x = X - r - 12; x > WEST; x -= 12) p.push([x, Z]);
  return p;
})();
/** The course moved sideways: + to the right hand of one who goes down with the stream. */
export function beside(off: number): [number, number][] {
  return COURSE_LINE.map(([x, z], i) => {
    const a = COURSE_LINE[Math.max(0, i - 1)]!, b = COURSE_LINE[Math.min(COURSE_LINE.length - 1, i + 1)]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [x - (b[1] - a[1]) / L * off, z + (b[0] - a[0]) / L * off];
  });
}
export function toRiver(x: number, z: number): number {
  let d = 1e9;
  for (let i = 1; i < COURSE_LINE.length; i++) { const [ax, az] = COURSE_LINE[i - 1]!, [bx, bz] = COURSE_LINE[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return d;
}
/** Two low bridges over it. The text names none. [x, z, along x?] */
export const BRIDGES: readonly (readonly [number, number, boolean])[] = [[-158, 0, false], [-LANE_MID, 176, true]];

export const inCity = (x: number, z: number) => x < 0 && x > -SIDE && Math.abs(z) < HALF;
/** The mountain "great and high" (21:10), its spurs, and the plain between it and the city. */
export function landCubits(x: number, z: number): number {
  const noise = Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.013) * 9 + Math.sin(x * 0.027 - z * 0.019) * 4, away = smoothstep(150, 420, x) + smoothstep(HALF + 60, HALF + 330, Math.abs(z)) + smoothstep(SIDE + 60, SIDE + 330, -x);
  return Math.min(1, away) * noise + mountain(x, z) - 0.35;
}
/** Its crest comes down from the south-east towards the city: x, z, height. */
const CREST = [[1620, 640, 1010], [1260, 600, 850], [1080, 560, 760], [930, 535, 610], [790, 520, 480], [640, 505, 350], [500, 480, 235], [380, 460, 120], [280, 440, 30]] as const;
/** One who looks at the city from the mountain stands here. */
export const LOOKOUT = [1235, 330, 742] as const;
const near1 = (x: number, z: number) => { let d = 1e9, h = 0; for (let i = 1; i < CREST.length; i++) { const [ax, az, ah] = CREST[i - 1]!, [bx, bz, bh] = CREST[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q < d) { d = q; h = ah + (bh - ah) * t; } } return [d, h] as const; };
export function mountain(x: number, z: number): number {
  const far = (cx: number, cz: number, r: number, h: number) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r)), others = far(1080, -760, 330, 210) + far(420, -1120, 300, 150) + far(330, 1290, 320, 190);
  if (x < 150 || z < -420) return others;
  // spurs and gullies run down from the crest; beds of harder rock stand out as steps
  const wob = fbm(x * 0.0085 + 3.1, z * 0.0085, 3) - 0.5, [d, top] = near1(x + wob * 60, z + (fbm(x * 0.0085, z * 0.0085 + 9.7, 3) - 0.5) * 60);
  let h = top - 0.30 * Math.min(d, 250) - 1.25 * Math.max(0, d - 250); if (h < -60) return others;
  const gully = Math.abs(vnoise(x * 0.021 + wob * 3, z * 0.012 + 4.0) - 0.5) * 2, rough = smoothstep(20, 160, h);
  h += rough * ((gully - 0.45) * 34 + wob * 46);
  const t = h / 30 + fbm(x * 0.006, z * 0.006 + 2.0, 2) * 1.4, k = Math.floor(t), step = (k + smoothstep(0.42, 0.95, t - k) - (t - k)) * 30; h += rough * step * 0.62;
  h = h > 24 ? h : 24 * Math.exp((h - 24) / 24);   // runs out softly on the plain
  // the place one looks from is a little levelled, and before it the slope falls away, so that the city stands clear over it
  { const [lx, lz, top0] = LOOKOUT, q = Math.hypot(x - lx, z - lz), cap = top0 - 2 - 1.02 * Math.max(0, lx - x) + Math.max(0, z - lz - 30 - 0.34 * Math.max(0, lx - x)) * 1.2 - rough * (0.8 - gully * 0.5) * Math.min(26, 0.2 * Math.max(0, lx - x)), over = h - cap; if (x < lx + 40 && over > -9) h = cap - 9 * Math.exp(-(over + 9) / 9); if (q < 34) h += (top0 - h) * (1 - smoothstep(4, 34, q)); }
  return h + others;
}
/** Where the foot falls: the street inside; outside, the land, which comes up level to the thresholds over the last few cubits, so no step stands in a gate. */
export function footing(x: number, z: number): number {
  if (inCity(x, z)) return 0;
  const off = Math.hypot(Math.max(0, x, -SIDE - x), Math.max(0, Math.abs(z) - HALF));
  return landCubits(x, z) * smoothstep(0, 14, off);
}

/** The twelve stones in the order of 21:19-20. */
export const STONES = ['jasper', 'sapphire', 'chalcedony', 'emerald', 'sardonyx', 'carnelian', 'chrysolite', 'beryl', 'topaz', 'chrysoprase', 'jacinth', 'amethyst'] as const;
/** The twelve apostles, whose names are on the foundations (21:14). The names are those of Acts 1:13 and 1:26; which stone bears which is not told. */
export const APOSTLES = ['ΠΕΤΡΟΣ', 'ΙΩΑΝΝΗΣ', 'ΙΑΚΩΒΟΣ', 'ΑΝΔΡΕΑΣ', 'ΦΙΛΙΠΠΟΣ', 'ΘΩΜΑΣ', 'ΒΑΡΘΟΛΟΜΑΙΟΣ', 'ΜΑΘΘΑΙΟΣ', 'ΙΑΚΩΒΟΣ ΑΛΦΑΙΟΥ', 'ΣΙΜΩΝ', 'ΙΟΥΔΑΣ ΙΑΚΩΒΟΥ', 'ΜΑΘΘΙΑΣ'] as const;
/** The tribes on the gates (21:12). Which stands where is not told; the sides follow Ezekiel 48:31-34. East (north to south), then south (east to west). */
export const TRIBES = { east: ['ΙΩΣΗΦ', 'ΒΕΝΙΑΜΙΝ', 'ΔΑΝ'], south: ['ΣΥΜΕΩΝ', 'ΙΣΣΑΧΑΡ', 'ΖΑΒΟΥΛΩΝ'] } as const;
