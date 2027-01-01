// The beasts of the gate and of the way, as moulded and glazed brick: the bulls and the scaled dragons in rows on the gate, the lions along
// the way. Dug up at Babylon by R. Koldewey, 1899–1917 (Das Ischtar-Tor in Babylon, 1918; public domain). Every line here is drawn by our
// own code from their description; no picture is copied. One sheet of colour and one of relief serve all of them.
import * as THREE from 'three';

export type Beast = 'dragon' | 'bull' | 'lion';
type P = readonly [number, number, number];           // x, y on a sheet of 100 × 75 (y down, facing left), and half the thickness there
interface Part { at: readonly P[]; ink: string; up?: number; line?: boolean }
const HAIR = '#2f6f86', EYE = '#1d2a3a';

/** what each is put together from, the far limbs first */
const FORM: Record<Beast, { parts: Part[]; body: string }> = {
  // the scaled dragon: a horned snake's head on a long neck held upright, scales, the fore feet of a lion, the hind feet of an eagle, a sting at the tail's end
  dragon: {
    body: '#dcb970', parts: [
      { at: [[76, 38.6, 5.4], [79.6, 47, 3.6], [84.2, 54.4, 1.8]], ink: '#c7a059', up: 0.7 }, { at: [[84.2, 54.0, 1.7], [83.2, 59.4, 1.35], [82.2, 64.4, 1.3]], ink: '#a8691f', up: 0.7 },
      ...[[75.4, 67.8], [78.6, 69.0], [86.8, 67.6]].map(([x, y]): Part => ({ at: [[82.2, 64.2, 1.3], [(82.2 + x!) / 2, y! - 2.0, 1.15], [x!, y!, 0.4]], ink: '#a8691f', up: 0.7 })),
      { at: [[41, 41, 4.8], [43, 50, 3.1], [42.6, 58.6, 2.4], [42, 64, 2.3], [37.6, 66.8, 2.4]], ink: '#c7a059', up: 0.7 },
      { at: [[18.6, 6.6, 2.2], [22.6, 9.4, 2.4], [24.6, 15, 2.5], [25.4, 22, 2.9], [27.4, 29, 3.9], [32.8, 35.0, 5.3], [41, 37.6, 5.8], [52, 36.8, 4.7], [62, 35.8, 4.7], [71, 36.6, 5.9], [78, 35.0, 3.8], [83.4, 28.6, 2.4], [87, 20, 1.9], [89.6, 11.6, 1.6], [92.4, 5.0, 1.3], [95.4, 3.0, 1.0]], ink: '#dcb970' },
      { at: [[95.0, 3.0, 1.1], [97.6, 5.0, 1.5], [97.0, 8.6, 0.3]], ink: '#8c5a2c', up: 0.8 },
      { at: [[20.0, 8.6, 1.9], [14.4, 10.2, 1.5], [9.0, 11.2, 0.8]], ink: '#c7a059', up: 0.95 },
      { at: [[21.6, 5.4, 2.7], [17.0, 4.8, 3.0], [11.8, 6.4, 2.1], [6.4, 8.2, 1.3]], ink: '#e6c67f', up: 1.2 },
      { at: [[16.8, 2.4, 1.25], [16.4, -3.0, 1.05], [18.2, -9.0, 0.4]], ink: '#f2e6c4', up: 1.25 },
      { at: [[21.4, 3.0, 1.0], [25.0, 0.8, 1.0], [26.8, -2.6, 0.9], [24.4, -4.2, 0.6]], ink: '#8c5a2c', up: 1.0 },
      { at: [[34.4, 39.4, 5.2], [30.0, 48.6, 3.5], [27.6, 57, 2.6], [26.8, 63.6, 2.5], [22.2, 66.6, 2.6]], ink: '#dcb970', up: 1.14 },
      { at: [[71.2, 39.2, 6.6], [67.8, 47.8, 4.5], [72.6, 55.2, 2.0]], ink: '#dcb970', up: 1.14 }, { at: [[72.6, 54.6, 1.9], [71.4, 59.6, 1.5], [70.2, 64.2, 1.45]], ink: '#bb7826', up: 1.1 },
      ...[[61.6, 67.8], [65.2, 69.2], [69.6, 69.6], [76.0, 67.6]].map(([x, y]): Part => ({ at: [[70.2, 64.0, 1.5], [(70.2 + x!) / 2, y! - 2.2, 1.3], [x!, y!, 0.4]], ink: '#bb7826', up: 1.1 })),
      { at: [[8.2, 10.2, 0.5], [4.2, 11.2, 0.5], [1.0, 9.6, 0.25]], ink: '#a5391f', up: 0.5, line: true }, { at: [[4.4, 11.2, 0.45], [1.6, 13.4, 0.25]], ink: '#a5391f', up: 0.5, line: true },
    ],
  },
  bull: {
    body: '#c98f45', parts: [
      { at: [[76, 38, 6.0], [79, 49, 3.4], [84, 57.4, 2.0], [82.6, 64.6, 1.9]], ink: '#b87f3a', up: 0.7 }, { at: [[82.6, 65, 2.1], [81.6, 68, 2.5]], ink: HAIR, up: 0.75 },
      { at: [[34.6, 41, 5.0], [35.4, 51, 2.9], [37, 58.6, 2.0], [36.8, 65, 1.9]], ink: '#b87f3a', up: 0.7 }, { at: [[36.8, 65, 2.1], [35.8, 68, 2.5]], ink: HAIR, up: 0.75 },
      { at: [[80.6, 29.6, 1.3], [85.6, 33.6, 1.1], [87.4, 44, 1.0], [86.8, 54, 1.1]], ink: '#b87f3a', up: 0.7 }, { at: [[86.8, 53, 1.3], [87.4, 58, 2.0], [86.2, 62, 0.5]], ink: HAIR, up: 0.75 },
      { at: [[27.6, 32.4, 9.4], [40, 32.6, 10.4], [55, 33.8, 9.7], [69, 32.8, 9.8], [77, 33.6, 7.0]], ink: '#c98f45' },
      { at: [[29, 31, 9.4], [22, 26.6, 7.6], [16.6, 23.4, 5.4]], ink: '#c98f45', up: 1.05 },
      { at: [[18.6, 32.8, 2.2], [23, 39.6, 2.4], [27, 43, 0.8]], ink: HAIR, up: 0.95 },
      { at: [[17.2, 21.4, 4.6], [12.6, 25, 3.7], [9.2, 29.4, 2.7], [8.4, 31.6, 2.3]], ink: '#cd954a', up: 1.2 },
      { at: [[14.4, 18.4, 1.4], [10.4, 15.4, 1.25], [8.4, 11, 0.95], [10.4, 6.4, 0.35]], ink: '#efe2bd', up: 1.25 },
      { at: [[18.8, 18.8, 1.4], [22.6, 17.0, 1.5], [25.4, 17.4, 0.4]], ink: '#cd954a', up: 1.25 },
      { at: [[26.4, 40, 5.2], [24.6, 50, 3.0], [23.4, 58, 2.1], [22.6, 64.6, 2.0]], ink: '#c98f45', up: 1.12 }, { at: [[22.6, 65, 2.2], [21.4, 68, 2.6]], ink: HAIR, up: 1.05 },
      { at: [[71.4, 39, 7.2], [68.8, 49.6, 3.7], [72.8, 57.6, 2.2], [71, 64.6, 2.0]], ink: '#c98f45', up: 1.12 }, { at: [[71, 65, 2.2], [69.8, 68, 2.6]], ink: HAIR, up: 1.05 },
    ],
  },
  lion: {
    body: '#e8dfca', parts: [
      { at: [[75.6, 38, 6.2], [79.6, 48.6, 3.9], [85.4, 56, 2.7], [83.6, 63.4, 2.5], [79.6, 66.8, 2.7]], ink: '#d9cdb2', up: 0.7 },
      { at: [[37, 41, 5.4], [38.8, 51, 3.6], [38.4, 59.6, 2.9], [37.6, 64.6, 2.8], [33.6, 66.8, 2.8]], ink: '#d9cdb2', up: 0.7 },
      { at: [[79.6, 30.6, 1.8], [87, 33.6, 1.5], [91.4, 42, 1.35], [93, 51, 1.4]], ink: '#d9cdb2', up: 0.7 }, { at: [[93, 50, 1.6], [95, 55, 2.4], [94.6, 59, 0.6]], ink: '#c48a33', up: 0.75 },
      { at: [[30, 33.4, 8.2], [45, 34.6, 8.5], [60, 34.4, 7.2], [73, 33.4, 7.6], [79, 34, 4.8]], ink: '#e8dfca' },
      { at: [[41, 40.4, 5.4], [32, 34.6, 11.6], [27, 29.6, 11.4], [23.4, 26.4, 9.4]], ink: '#c48a33', up: 1.0 },
      { at: [[43, 43, 2.8], [52, 43.4, 1.7], [60, 41.8, 0.6]], ink: '#c48a33', up: 0.95 },
      { at: [[17.4, 30.8, 3.8], [12.8, 33.6, 2.5], [9.8, 34.2, 1.5]], ink: '#e8dfca', up: 1.15 },
      { at: [[18.6, 28.6, 2.6], [12.6, 30, 2.4], [9.2, 30, 1.5]], ink: '#8e3322', up: 0.55 },
      { at: [[19.6, 24, 5.4], [14.2, 23.4, 4.5], [9, 24.6, 3.2], [7, 25.4, 2.5]], ink: '#eee6d3', up: 1.2 },
      { at: [[22.6, 18.4, 2.6], [23.8, 16.2, 1.6]], ink: '#e8dfca', up: 1.25 },
      { at: [[27, 41.4, 5.6], [21.4, 50.4, 3.7], [17.6, 58, 3.0], [16, 63.4, 2.8], [11.8, 66.8, 2.8]], ink: '#e8dfca', up: 1.12 },
      { at: [[71.6, 38.6, 7.3], [66.4, 48.8, 4.3], [70, 56.6, 2.8], [67.6, 63.6, 2.6], [63.4, 66.8, 2.8]], ink: '#e8dfca', up: 1.12 },
    ],
  },
};

/** the neck, back and tail of the dragon, along which its scales lie: the longest of its parts */
const SPINE = FORM.dragon.parts.reduce((a, b) => b.at.length > a.at.length ? b : a);

/** the outline swept by a disc that changes size along a smooth line */
function sweep(at: readonly P[], step = 14): [number, number, number][] {
  const out: [number, number, number][] = [];
  const g = (i: number) => at[Math.max(0, Math.min(at.length - 1, i))]!;
  for (let i = 0; i < at.length - 1; i++) for (let k = 0; k < step || (i === at.length - 2 && k === step); k++) {
    const t = k / step, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t * t + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t ** 3)) as [number, number, number]);
  }
  return out;
}
type Ctx = CanvasRenderingContext2D;
function limb(c: Ctx, part: Part, k: number, out = 0) {
  const line = sweep(part.at).map(([x, y, r]) => [x, y, r + out] as const);
  c.beginPath();
  for (const s of [1, -1]) for (let q = 0; q < line.length; q++) {
    const i = s > 0 ? q : line.length - 1 - q, [x, y, r] = line[i]!, a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const px = x - (b[1] - a[1]) / l * r * s, py = y + (b[0] - a[0]) / l * r * s; q === 0 && s > 0 ? c.moveTo(px * k, py * k) : c.lineTo(px * k, py * k);
  }
  c.closePath(); c.fill();
  for (const e of [line[0]!, line[line.length - 1]!]) { c.beginPath(); c.arc(e[0] * k, e[1] * k, Math.max(0.05, e[2]) * k, 0, 7); c.fill(); }
}

/** lines cut in or laid on: hair, scales, ribs, eyes. `ink` draws the colour, or how deep it is on the relief sheet. */
function detail(c: Ctx, beast: Beast, k: number, deep: boolean) {
  const line = (pts: readonly (readonly [number, number])[], w: number, ink: string) => { c.strokeStyle = deep ? '#000' : ink; c.globalAlpha = deep ? 0.55 : 1; c.lineWidth = w * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const s = sweep(pts.map(([x, y]) => [x, y, 1] as const), 8); s.forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.stroke(); c.globalAlpha = 1; };
  const dot = (x: number, y: number, r: number, ink: string) => { c.fillStyle = deep ? '#000' : ink; c.globalAlpha = deep ? 0.5 : 1; c.beginPath(); c.arc(x * k, y * k, r * k, 0, 7); c.fill(); c.globalAlpha = 1; };
  if (beast === 'dragon') {
    // scales from the head to the end of the tail, large enough to be read from the foot of the gate
    const spine = sweep(SPINE.at, 16);
    for (let i = 20, gone = 9, row = 0; i < spine.length - 20; i++) { gone += Math.hypot(spine[i]![0] - spine[i - 1]![0], spine[i]![1] - spine[i - 1]![1]); if (gone < 2.0) continue; gone = 0; row++; const [x, y, r] = spine[i]!, a = spine[i - 1]!, b = spine[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, odd = row % 2;
      const rows = Math.max(1, Math.round(r / 1.5)); for (let j = -rows; j <= rows; j++) { const v = (j + (odd ? 0.5 : 0)) / (rows + 0.6) * r; if (Math.abs(v) > r * 0.86) continue; const px = x + nx * v, py = y + ny * v; line([[px + nx * 0.78 - tx * 0.55, py + ny * 0.78 - ty * 0.55], [px + tx * 0.62, py + ty * 0.62], [px - nx * 0.78 - tx * 0.55, py - ny * 0.78 - ty * 0.55]], 0.30, '#8a5a20'); } }
    line([[7.0, 9.8], [12.0, 8.9], [17.4, 7.9]], 0.55, EYE); line([[13.6, 4.2], [15.2, 3.0], [17.2, 3.8]], 0.55, EYE); dot(15.3, 4.3, 0.85, EYE); dot(7.4, 7.6, 0.35, EYE);
    // curls behind the neck, feathers on the thighs, the toes of the lion and the claws of the eagle
    for (const [x, y] of [[25.6, 10.4], [27.2, 15.4], [28.4, 20.6], [30.6, 25.6]] as const) line([[x - 1.2, y], [x + 1.8, y - 1.2], [x + 2.6, y + 0.8], [x + 1.2, y + 1.2]], 0.85, '#8c5a2c');
    for (const [x, y, n] of [[69.4, 38.4, 4], [68.0, 42.4, 4], [66.8, 46.4, 3], [68.4, 50.2, 2]] as const) for (let q = 0; q < n; q++) line([[x + q * 2.1 - 1.2, y], [x + q * 2.1 - 0.5, y + 1.9], [x + q * 2.1 + 0.5, y + 0.1]], 0.34, '#8a5a20');
    for (const y of [57.4, 59.4, 61.4]) { line([[70.2, y], [73.0, y + 0.3]], 0.3, '#6d4212'); line([[81.4, y], [84.2, y + 0.3]], 0.3, '#6d4212'); }
    for (const [x, y] of [[61.6, 67.8], [65.2, 69.2], [69.6, 69.6], [76.0, 67.6], [75.4, 67.8], [78.6, 69.0], [86.8, 67.6]] as const) dot(x, y, 0.75, EYE);
    for (const x of [20.6, 36.0]) for (const q of [0, 1.7, 3.4]) line([[x + q, 65.4], [x + q - 0.5, 68.2]], 0.34, '#8a5a20');
  } else if (beast === 'bull') {
    for (let x = 26; x < 80; x += 2.1) line([[x, 22.6 + 1.4 * Math.sin(x)*0.2 + (x > 70 ? (x - 70) * 0.18 : 0)], [x + 1.0, 24.8], [x + 2.3, 25.6]], 0.75, HAIR);
    for (let i = 0; i < 9; i++) { const x = 20 + i * 1.35, y = 21 + i * 2.1; line([[x + 2, y], [x + 0.4, y + 1.6], [x + 1.6, y + 3]], 0.7, HAIR); }
    for (let i = 0; i < 6; i++) line([[36 + i * 5.4, 42.6], [37.2 + i * 5.4, 41.0], [38.8 + i * 5.4, 42.2]], 0.6, HAIR);
    line([[42, 26], [46.4, 33], [44.6, 41]], 0.3, '#8e5e26'); line([[64, 26], [61.6, 33], [64.4, 40]], 0.3, '#8e5e26');
    line([[12.2, 21.9], [13.8, 20.9], [15.6, 21.7]], 0.42, EYE); dot(13.8, 21.6, 0.62, EYE); line([[6.6, 31.0], [8.6, 30.6], [10.2, 29.6]], 0.26, EYE); line([[7.4, 28.6], [8.2, 27.9]], 0.5, EYE);
  } else {
    // the mane in rows of locks
    for (let q = 0; q < 6; q++) for (let j = 0; j < 9; j++) { const a = -1.9 + j * 0.42 + q * 0.06, r = 6.4 + q * 3.1, x = 22.5 + Math.cos(a) * r * 1.05, y = 27 + Math.sin(a) * r * 1.02; if (x < 21 || y > 44 || y < 17 || (x - 20) * 0.95 > y - 3 || (y > 36 && x < 29)) continue; line([[x, y], [x + 1.9, y + 0.7], [x + 2.5, y + 2.3]], 0.62, '#8d5b1d'); }
    for (let i = 0; i < 7; i++) line([[44 + i * 2.2, 42.6], [45 + i * 2.2, 44.2 - i * 0.2]], 0.5, '#8d5b1d');
    line([[52, 29], [55.6, 34], [54, 40]], 0.3, '#a5987c'); line([[66, 28.6], [63.8, 34], [66, 40]], 0.3, '#a5987c');
    for (const x of [8.6, 10.2, 11.8, 13.4]) { line([[x, 27.6], [x + 0.2, 28.9]], 0.62, '#fbf7ea'); line([[x + 0.8, 32.4], [x + 0.9, 31.2]], 0.55, '#fbf7ea'); }
    line([[12.6, 22.1], [14.4, 21.0], [16.4, 21.9]], 0.46, EYE); dot(14.4, 21.8, 0.7, EYE); line([[12.4, 20.4], [14.8, 19.4], [17.4, 20.4]], 0.5, '#a5987c'); dot(6.4, 24.0, 0.7, EYE); line([[7.4, 26.8], [11, 25.6], [15, 26.0]], 0.28, '#a5987c'); for (const [x, y] of [[9.4, 24.6], [10.6, 25.4], [11.6, 24.4]] as const) dot(x, y, 0.22, EYE);
    for (const [x, y] of [[10.4, 67.6], [32.4, 67.6], [62, 67.6], [78.4, 67.6]] as const) for (const d of [0, 1.6, 3.2]) line([[x + d, y - 1.6], [x + d - 0.5, y + 0.8]], 0.26, '#a5987c');
  }
}

export const SHEET: Record<Beast, readonly [number, number]> = { dragon: [0, 0], bull: [1, 0], lion: [0, 1] };
/** Colour, relief and roughness for the three, on a sheet of two by two. Drawn once. */
export function beastSheet(size: number): { color: HTMLCanvasElement; relief: HTMLCanvasElement } {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const color = mk(), depth = mk(), fine = mk(), cc = color.getContext('2d')!, dc = depth.getContext('2d', { willReadFrequently: true })!, fc = fine.getContext('2d', { willReadFrequently: true })!, half = size / 2, k = half / 100;
  for (const b of Object.keys(SHEET) as Beast[]) {
    const [u, v] = SHEET[b];
    // the colour runs on past the outline in the beast's own tone, so no dark fringe is left at a distance
    cc.save(); cc.beginPath(); cc.rect(u * half, v * half, half, half); cc.clip(); cc.translate(u * half, v * half + half * 0.125);
    cc.globalAlpha = 0.004; cc.fillStyle = FORM[b].body; cc.fillRect(0, -half, half, half * 2); cc.globalAlpha = 1;
    for (const c of [dc, fc]) { c.save(); c.translate(u * half, v * half + half * 0.125); }
    for (const p of FORM[b].parts) { if (b === 'dragon' && !p.line) { cc.fillStyle = '#7d5320'; limb(cc, p, k, 0.28); } cc.fillStyle = p.ink; limb(cc, p, k); const g = Math.round(150 * (p.up ?? 1)); dc.fillStyle = `rgb(${g},${g},${g})`; limb(dc, p, k); }
    cc.globalCompositeOperation = 'source-atop'; detail(cc, b, k, false); cc.globalCompositeOperation = 'source-over'; fc.fillStyle = '#fff'; for (const p of FORM[b].parts) limb(fc, p, k); detail(fc, b, k, true);
    cc.restore(); dc.restore(); fc.restore();
  }
  // relief: the parts swell to their middles (their outlines blurred inward), the cut lines stay sharp
  const N = size, d = dc.getImageData(0, 0, N, N).data, f = fc.getImageData(0, 0, N, N).data, h = new Float32Array(N * N), t = new Float32Array(N * N), inside = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { h[i] = d[i * 4]! / 255; inside[i] = d[i * 4 + 3]!; }
  const blur = (r: number) => { for (const [stride, across] of [[1, N], [N, 1]] as const) { for (let row = 0; row < N; row++) { let sum = 0; const o = row * across, w = 2 * r + 1; for (let i = -r; i <= r; i++) sum += h[o + Math.max(0, Math.min(N - 1, i)) * stride]!; for (let i = 0; i < N; i++) { t[o + i * stride] = sum / w; sum += h[o + Math.min(N - 1, i + r + 1) * stride]! - h[o + Math.max(0, i - r) * stride]!; } } h.set(t); } };
  const r = Math.max(2, Math.round(size / 150)); blur(r); blur(r); blur(Math.max(1, r >> 1));
  const relief = mk(), rc = relief.getContext('2d')!, img = rc.createImageData(N, N), o = img.data, H = (x: number, y: number) => { const i = Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x)); return h[i]! * 26 * (size / 1024) + (f[i * 4]! / 255) * 1.5 * (size / 1024); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, nx = (H(x - 1, y) - H(x + 1, y)) * 0.5, ny = (H(x, y + 1) - H(x, y - 1)) * 0.5, l = Math.hypot(nx, ny, 1); o[i] = 127.5 + 127.5 * nx / l; o[i + 1] = 127.5 + 127.5 * ny / l; o[i + 2] = 127.5 + 127.5 / l; o[i + 3] = 255; }
  rc.putImageData(img, 0, 0);
  // the glaze lies thinner on the high parts and pools at the foot of them
  const ci = cc.getImageData(0, 0, N, N), q = ci.data;
  for (let i = 0; i < N * N; i++) if (q[i * 4 + 3]! > 200 && inside[i]) { const v = 0.56 + 0.40 * Math.min(1, h[i]! / 0.62); for (let c = 0; c < 3; c++) q[i * 4 + c] = Math.min(255, q[i * 4 + c]! * v); }
  cc.putImageData(ci, 0, 0);
  return { color, relief };
}

export interface BeastSpot { beast: Beast; x: number; y: number; z: number; /** the way the wall faces, radians; 0 is +z */ face: number; /** metres long */ size: number; /** walks to the right as one faces the wall */ right?: boolean; tint?: number }
/** All of them in one draw a part of the wall. The lower edge of the feet is at y. */
export function buildBeasts(spots: readonly BeastSpot[], phone: boolean, name: string): THREE.Group {
  const { color, relief } = beastSheet(phone ? 1024 : 2048), map = new THREE.CanvasTexture(color), normalMap = new THREE.CanvasTexture(relief); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ name: 'Glazed beasts', map, normalMap, normalScale: new THREE.Vector2(1.1, 1.1), alphaTest: 0.5, roughness: 0.34, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.userData.noWear = true;
  // the joints of the bricks run through the beasts too: metres on the wall come with each copy
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBrick;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 bw = modelMatrix * instanceMatrix * vec4(position, 1.0); vec3 bn = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0)); vBrick = vec2(abs(bn.x) > 0.5 ? bw.z : bw.x, bw.y); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBrick;').replace('#include <map_fragment>', `#include <map_fragment>
      { float fp = max(length(fwidth(vBrick)), 1e-4), row = floor(vBrick.y / 0.083), bu = vBrick.x / 0.33 + 0.5 * mod(row, 2.0);
        float jd = min((0.5 - abs(fract(bu) - 0.5)) * 0.33, (0.5 - abs(fract(vBrick.y / 0.083) - 0.5)) * 0.083);
        diffuseColor.rgb *= 1.0 - 0.42 * (1.0 - smoothstep(0.0015, 0.0045 + fp, jd)) * (1.0 - smoothstep(0.006, 0.022, fp));
        diffuseColor.rgb *= 0.90 + 0.2 * fract(sin(dot(vec2(floor(bu), row), vec2(12.9, 78.2))) * 43758.5); }`);
  };
  mat.customProgramCacheKey = () => 'babylon-beasts';
  const g = new THREE.Group(); g.name = name;
  const card = (b: Beast, right: boolean) => { const q = new THREE.PlaneGeometry(1, 1), uv = q.attributes.uv!, [u, v] = SHEET[b]; q.translate(0, 0.5 - 0.17, 0); for (let i = 0; i < 4; i++) uv.setXY(i, (u + (right ? 1 - uv.getX(i) : uv.getX(i))) / 2, 1 - (v + 1 - uv.getY(i)) / 2); if (right) { const t = q.attributes.normal!; void t; } return q; };
  const sets = new Map<string, BeastSpot[]>(); for (const s of spots) { const k = `${s.beast}:${+!!s.right}:${Math.floor(s.z / 60)}`, l = sets.get(k); if (l) l.push(s); else sets.set(k, [s]); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color();
  for (const [k, l] of sets) {
    const [b, r] = k.split(':') as [Beast, string], m = new THREE.InstancedMesh(card(b, r === '1'), mat, l.length); m.name = `Glazed ${b}s`;
    l.forEach((s, i) => { Q.setFromAxisAngle(Y, s.face); m.setMatrixAt(i, M.compose(A.set(s.x + Math.sin(s.face) * 0.025, s.y, s.z + Math.cos(s.face) * 0.025), Q, B.setScalar(s.size))); const t = s.tint ?? 0; m.setColorAt(i, t > 0 ? C.setRGB(1.12, 1.16, 1.3) : t < 0 ? C.setRGB(1.0, 0.86, 0.66) : C.setRGB(1, 1, 1)); });
    m.castShadow = false; m.receiveShadow = true; m.userData.noCast = m.userData.noLightmap = m.userData.noWear = true; m.computeBoundingSphere(); g.add(m);
  }
  return g;
}
