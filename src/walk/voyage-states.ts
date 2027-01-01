// The days of the voyage in the order the chapter tells them (Acts 27; 28:1): the harbour in Crete (27:8-12), the storm (27:14-15), the ropes round
// the hull and the cargo overboard (27:16-26), the fourteenth night (27:27-29), the hour before daybreak (27:33-37), and the bay (27:39-44).
export type WalkState = 'harbour' | 'storm' | 'cables' | 'night' | 'dawn' | 'beach';
export const STATES: readonly WalkState[] = ['harbour', 'storm', 'cables', 'night', 'dawn', 'beach'];
export const LIGHT: Record<WalkState, string | null> = { harbour: null, storm: 'storm', cables: 'storm', night: 'night', dawn: 'dawn', beach: 'beach' };
export const ORDER: readonly WalkState[] = ['harbour', 'harbour', 'harbour', 'storm', 'cables', 'cables', 'cables', 'night', 'dawn', 'beach', 'beach'];
export const STATE_OF_STOP = (i: number): WalkState => ORDER[Math.max(0, Math.min(ORDER.length - 1, i))]!;
/** the stops seen from beside the ship: there the ship moves in the picture and not the sea */
export const OUTSIDE: readonly number[] = [0, 4, 7, 9, 10];

/** One wave: its length and height (metres, trough to middle), the way it runs (degrees from the bow toward starboard), and how sharp its crest is. */
export type Wave = readonly [number, number, number, number];
type RGB = readonly [number, number, number];
/** The sea of each day, scene-linear. `rough`: small ripples; `foam`: white water; `drift`: how fast the ship goes through it, m/s; `roll`: how much of the sea's lean she takes. */
export interface Sea { waves: readonly Wave[]; rough: number; foam: number; drift: number; roll: number; deep: RGB; body: RGB; top: RGB; sky: RGB; high: RGB; sun: RGB; from: readonly [number, number]; white: RGB; rain: number; wet: number }
const STORM: readonly Wave[] = [[84, 2.55, 17, 0.72], [57, 1.35, -14, 0.7], [36, 0.86, 43, 0.75], [21, 0.46, -31, 0.7], [11.5, 0.22, 28, 0.7]];
const calm = (k: number): readonly Wave[] => STORM.map(([l, a, d, s]) => [l, a * k, d, s] as const);
export const SEAS: Record<WalkState, Sea> = {
  harbour: { waves: [[26, 0.07, 160, 0.3], [14, 0.045, 205, 0.3], [9, 0.03, 120, 0.3], [6, 0.018, 250, 0.3], [4, 0.01, 90, 0.3]], rough: 0.55, foam: 0, drift: 0, roll: 0.5, deep: [0.004, 0.030, 0.045], body: [0.012, 0.092, 0.110], top: [0.070, 0.30, 0.28], sky: [0.62, 0.70, 0.78], high: [0.17, 0.33, 0.56], sun: [1.6, 1.35, 1.05], from: [246, 27], white: [0.80, 0.82, 0.82], rain: 0, wet: 0 },
  storm: { waves: STORM, rough: 1, foam: 1, drift: 2.4, roll: 0.62, deep: [0.0045, 0.0125, 0.0155], body: [0.012, 0.036, 0.040], top: [0.045, 0.125, 0.115], sky: [0.215, 0.235, 0.250], high: [0.105, 0.118, 0.132], sun: [0.10, 0.10, 0.10], from: [205, 46], white: [0.40, 0.43, 0.44], rain: 1, wet: 1 },
  cables: { waves: calm(0.86), rough: 1, foam: 0.9, drift: 1.8, roll: 0.62, deep: [0.0045, 0.0130, 0.0160], body: [0.012, 0.038, 0.042], top: [0.047, 0.130, 0.120], sky: [0.235, 0.255, 0.270], high: [0.115, 0.128, 0.142], sun: [0.12, 0.12, 0.12], from: [205, 46], white: [0.42, 0.45, 0.46], rain: 0.7, wet: 1 },
  night: { waves: calm(0.42), rough: 0.9, foam: 0.55, drift: 0, roll: 0.6, deep: [0.0009, 0.0024, 0.0034], body: [0.0022, 0.0062, 0.0082], top: [0.007, 0.020, 0.023], sky: [0.026, 0.034, 0.046], high: [0.010, 0.014, 0.022], sun: [0.02, 0.026, 0.034], from: [320, 40], white: [0.078, 0.094, 0.112], rain: 0.35, wet: 0.8 },
  dawn: { waves: calm(0.30), rough: 0.8, foam: 0.32, drift: 0, roll: 0.55, deep: [0.0022, 0.0075, 0.0110], body: [0.0055, 0.020, 0.026], top: [0.020, 0.060, 0.066], sky: [0.175, 0.170, 0.190], high: [0.052, 0.068, 0.105], sun: [0.55, 0.32, 0.20], from: [98, 5], white: [0.21, 0.22, 0.25], rain: 0, wet: 0.45 },
  beach: { waves: [[62, 1.05, 6, 0.8], [41, 0.62, -9, 0.8], [27, 0.40, 21, 0.75], [16, 0.22, -22, 0.7], [9, 0.11, 12, 0.7]], rough: 1, foam: 0.75, drift: 0, roll: 0, deep: [0.0065, 0.026, 0.031], body: [0.018, 0.070, 0.074], top: [0.075, 0.205, 0.180], sky: [0.40, 0.43, 0.45], high: [0.185, 0.215, 0.250], sun: [0.32, 0.29, 0.25], from: [118, 24], white: [0.62, 0.64, 0.63], rain: 0.22, wet: 0.7 },
};
