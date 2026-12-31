// What the mountain is like at each stop, in the order Scripture tells it: clear when Israel camps before it (Ex 19:2); on the third
// morning under thick cloud, fire and smoke (19:16–18); clear for the altar and the pillars (24:4); covered by the cloud when Moses went
// on (24:15–18); the day the tablets were broken (32:19); the morning of the second tablets (34:4). Fire and cloud only: God is never drawn.
export type WalkState = 'camp' | 'third' | 'covenant' | 'covered' | 'broken' | 'second';
export interface Sky { /** the light (render/looks.ts LOOKS.sinai.variants) */ light: string | null; cloud: number; base: number; fire: number }
export const SKY: Record<WalkState, Sky> = {
  camp: { light: null, cloud: 0, base: 400, fire: 0 },
  third: { light: 'cloud', cloud: 1, base: 96, fire: 1 },
  covenant: { light: null, cloud: 0, base: 400, fire: 0 },
  covered: { light: null, cloud: 1, base: 92, fire: 0 },
  broken: { light: 'late', cloud: 0, base: 400, fire: 0 },
  second: { light: null, cloud: 0, base: 400, fire: 0 },
};
const ORDER: readonly WalkState[] = ['camp', 'camp', 'third', 'covenant', 'covered', 'broken', 'second', 'second'];
export const STATE_OF_STOP = (i: number): WalkState => ORDER[Math.max(0, Math.min(ORDER.length - 1, i))]!;
/** How strongly the picture trembles at a time in seconds, as a part of its height: swells of three seconds in every eight, at most about a pixel and a half on a phone. */
export const quake = (t: number): number => { const p = (t % 8.2) / 3.4; return p < 1 ? 0.0015 * Math.sin(Math.PI * p) ** 2 : 0; };
