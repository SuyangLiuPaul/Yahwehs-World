// B4R3 item 8 (R2-P2-1): the flood is swell, not static, and the rain of the flood can be seen in a still.
// The pattern lives here twice from one set of numbers: as TypeScript (for the node tests, which measure run lengths and the share of white)
// and as the GLSL the post pass runs (pixel.ts FINAL_FRAG). The two are written line for line alike; `h2` is the shader's own hash.
//
//   swell   long horizontal bands, 2 texels high and 12 to 40 texels long, in the darker water tone on the base tone, one to a 64-texel
//           cell in about half of the rows, staggered from row to row, drifting one texel every 6 ticks;
//   crests  white only as a short run (3 to 6 texels) on the upper edge of some bands: at most 1 % of the water;
//   rain    slanted streaks 1 texel wide and 3 long, falling 5 texels a tick.
export const SWELL = { rowHigh: 2, cell: 64, rowsWithBands: .55, startMax: 20, lenMin: 12, lenSpan: 28.99, drift: 6, crestShare: .72, crestMin: 3, crestSpan: 3.99, crestOffMin: 1, crestOffSpan: 5 } as const;
export const RAIN = { pitch: 7, period: 23, long: 3, fall: 5, present: .75, mix: .8, colour: [.83, .925, .95] } as const;
/** The waterline round the hull: the darker water tone times this (two steps under the base). */
export const WATERLINE = [.70, .74, .80] as const;
/** pixel.ts h2: a 2D integer hash to [0, 1). */
export function h2(x: number, y: number): number {
    const vx = (Math.trunc(x) + 32768) >>> 0, vy = (Math.trunc(y) + 32768) >>> 0;
    let h = (Math.imul(vx, 1597334677) ^ Math.imul(vy, 3812015801)) >>> 0;
    h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; h ^= h >>> 16;
    return ((h >>> 0) & 0xffffff) / 16777216;
}
/** Tone of a flood texel: 1 the base water, 0 the darker band, 3 a white crest. (x right, y down, in texels; time in ambient ticks.) */
export function floodTone(x: number, y: number, time = 0): 0 | 1 | 3 {
    const S = SWELL, drift = Math.floor(time / S.drift), row = Math.floor(y / S.rowHigh);
    const band = (r: number) => {
        if (h2(r, 7) >= S.rowsWithBands) return undefined;
        const xs = x + drift + Math.floor(h2(r, 3) * S.cell), cell = Math.floor(xs / S.cell), lx = xs - cell * S.cell;
        return { cell, lx, start: Math.floor(h2(cell, r) * S.startMax), len: S.lenMin + Math.floor(h2(cell + 91, r) * S.lenSpan) };
    };
    let tone: 0 | 1 | 3 = 1;
    const b = band(row); if (b && b.lx >= b.start && b.lx < b.start + b.len) tone = 0;
    if ((y & 1) === 1) {   // the texel row just above the band of the next row: its crest
        const c = band(row + 1);
        if (c && h2(c.cell + 17, row + 1) > S.crestShare) { const len = S.crestMin + Math.floor(h2(c.cell + 53, row + 1) * S.crestSpan), cs = c.start + S.crestOffMin + Math.floor(h2(c.cell + 29, row + 1) * S.crestOffSpan); if (c.lx >= cs && c.lx < cs + len) tone = 3; }
    }
    return tone;
}
/** Is this texel a rain streak? */
export function rainAt(x: number, y: number, time = 0): boolean {
    const R = RAIN, u = x + y, col = Math.floor(u / R.pitch), fall = y + Math.floor(time) * R.fall + Math.floor(h2(col, 11) * R.period), cy = Math.floor(fall / R.period), ly = fall - cy * R.period;
    return ly < R.long && u - col * R.pitch < 1 && h2(col, cy + 40) < R.present;
}
const f = (n: number) => Number.isInteger(n) ? `${n}.` : `${n}`;
/** GLSL for the post pass. Needs: h2(vec2), uniform float time, uniform vec3 waterTones[3], uniform vec3 sparkle, uniform float rain, uniform float night. */
export const WATER_GLSL = (() => { const S = SWELL, R = RAIN; return `
float swellS(float r,float cell){return floor(h2(vec2(cell,r))*${f(S.startMax)});}
vec3 floodWater(ivec2 px){float fx=float(px.x),row=floor(float(px.y)/${f(S.rowHigh)}),drift=floor(time/${f(S.drift)});vec3 wc=waterTones[1];
 if(h2(vec2(row,7.))<${f(S.rowsWithBands)}){float xs=fx+drift+floor(h2(vec2(row,3.))*${f(S.cell)}),cell=floor(xs/${f(S.cell)}),lx=xs-cell*${f(S.cell)},s=swellS(row,cell),len=${f(S.lenMin)}+floor(h2(vec2(cell+91.,row))*${f(S.lenSpan)});if(lx>=s&&lx<s+len)wc=waterTones[0];}
 if((px.y&1)==1){float r2=row+1.;if(h2(vec2(r2,7.))<${f(S.rowsWithBands)}){float xs=fx+drift+floor(h2(vec2(r2,3.))*${f(S.cell)}),cell=floor(xs/${f(S.cell)}),lx=xs-cell*${f(S.cell)};
  if(h2(vec2(cell+17.,r2))>${f(S.crestShare)}){float len=${f(S.crestMin)}+floor(h2(vec2(cell+53.,r2))*${f(S.crestSpan)}),cs=swellS(r2,cell)+${f(S.crestOffMin)}+floor(h2(vec2(cell+29.,r2))*${f(S.crestOffSpan)});if(lx>=cs&&lx<cs+len)wc=sparkle;}}}
 return wc;}
vec3 rainOn(vec3 c,ivec2 px){if(rain<.5)return c;float u=float(px.x+px.y),col=floor(u/${f(R.pitch)}),fall=float(px.y)+floor(time)*${f(R.fall)}+floor(h2(vec2(col,11.))*${f(R.period)}),cy=floor(fall/${f(R.period)}),ly=fall-cy*${f(R.period)};
 if(ly<${f(R.long)}&&u-col*${f(R.pitch)}<1.&&h2(vec2(col,cy+40.))<${f(R.present)})return mix(c,vec3(${R.colour.join(',')})*(night>.5?vec3(.46,.52,.78):vec3(1.)),${f(R.mix)});return c;}`; })();

/** B4R4 item 13 (R3-P3-3): still water in a vessel (the Sea, the basin) is one tone, the middle water tone, with at most three short crest runs.
 *  The runs lie at fixed places of the vessel: offsets in half-widths from its centre (the vertical one is halved again, the surface being seen
 *  at 30 degrees); a run is `len` of the half-width long, 3 to 5 texels; it steps one texel to and fro every `sway` ticks. A vessel under `min`
 *  texels of half-width carries none. */
export const STILL = { min: 6, len: .16, lenMin: 3, lenMax: 5, sway: 6, runs: ['-.5,-.3', '.12,.05', '-.2,.34'] } as const;
/** The crest runs of a still vessel at (cx, cy) with half-width r texels, as [x0, y, length] (time tick 0): the same rule as the shader's. */
export function stillRuns(cx: number, cy: number, r: number): [number, number, number][] {
    if (r < STILL.min) return [];
    const len = Math.min(STILL.lenMax, Math.max(STILL.lenMin, Math.floor(r * STILL.len)));
    return STILL.runs.map((s, k) => { const [ox, oy] = s.split(',').map(Number) as [number, number]; return [Math.floor(cx + ox * r) + (k === 1 ? 1 : 0), Math.floor(cy + oy * r * .5), len]; });
}
/** The centre and half-width (cubits) of a water surface given as boxes; undefined when there is none. */
export function stillVessel(water: readonly (readonly [number, number, number, number, number, number, string])[]): { x: number; y: number; z: number; r: number } | undefined {
    if (!water.length) return undefined;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y = -Infinity;
    for (const b of water) { x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[0] + b[3]); z0 = Math.min(z0, b[2]); z1 = Math.max(z1, b[2] + b[5]); y = Math.max(y, b[1] + b[4]); }
    return { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, r: Math.min(x1 - x0, z1 - z0) / 2 };
}
