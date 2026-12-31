// The hours of the crossing in the order the text tells them: evening, the camp by a whole sea (Ex 14:9); the night, the sea divided and the
// pillar between the two camps (14:19-22); the morning watch, still divided (14:24); daybreak, the sea back in its place (14:27).
export type WalkState = 'camp' | 'night' | 'watch' | 'morning';
export const LIGHT: Record<WalkState, string | null> = { camp: null, night: 'night', watch: 'watch', morning: 'morning' };
export const divided = (s: WalkState) => s === 'night' || s === 'watch';
const ORDER: readonly WalkState[] = ['camp', 'night', 'night', 'night', 'night', 'watch', 'morning'];
export const STATE_OF_STOP = (i: number): WalkState => ORDER[Math.max(0, Math.min(ORDER.length - 1, i))]!;
/** Where the hour goes on for someone who walks by himself: past the last tents the sea opens, on the far shore it closes. It never goes back. */
export function stateAt(x: number, z: number, now: WalkState): WalkState {
  if (now === 'camp') return x > -148 && Math.abs(z) < 46 ? 'night' : now;
  if (now === 'night') return x > 66 ? 'watch' : now;
  return now === 'watch' && x > 137 ? 'morning' : now;
}
type RGB = readonly [number, number, number];
/** The water, the cloud and the fire in the light of each hour, scene-linear. `through`: the light that comes at the eye through the water, and from where. */
export interface Hour { deep: RGB; body: RGB; top: RGB; sky: RGB; high: RGB; sun: RGB; from: readonly [number, number]; sand: RGB; fire: number; foam: RGB; cloudLit: RGB; cloudDark: RGB; cloudFrom: readonly [number, number] }
export const HOURS: Record<WalkState, Hour> = {
  camp: { deep: [0.004, 0.028, 0.040], body: [0.012, 0.085, 0.105], top: [0.075, 0.30, 0.29], sky: [0.52, 0.45, 0.40], high: [0.14, 0.27, 0.40], sun: [1.5, 0.92, 0.52], from: [258, 9], sand: [0.30, 0.22, 0.15], fire: 0, foam: [0.70, 0.66, 0.62], cloudLit: [1.05, 0.84, 0.66], cloudDark: [0.27, 0.29, 0.36], cloudFrom: [258, 20] },
  night: { deep: [0.0010, 0.0050, 0.0095], body: [0.0028, 0.0190, 0.0275], top: [0.020, 0.112, 0.124], sky: [0.030, 0.044, 0.066], high: [0.008, 0.014, 0.030], sun: [0.40, 0.45, 0.50], from: [98, 31], sand: [0.050, 0.038, 0.030], fire: 1, foam: [0.115, 0.135, 0.165], cloudLit: [0.085, 0.092, 0.118], cloudDark: [0.016, 0.018, 0.026], cloudFrom: [98, 50] },
  watch: { deep: [0.0022, 0.0125, 0.020], body: [0.0065, 0.044, 0.058], top: [0.050, 0.215, 0.215], sky: [0.20, 0.19, 0.22], high: [0.040, 0.066, 0.120], sun: [0.85, 0.46, 0.24], from: [84, 7], sand: [0.10, 0.075, 0.058], fire: 0.8, foam: [0.27, 0.27, 0.31], cloudLit: [0.40, 0.29, 0.25], cloudDark: [0.065, 0.075, 0.105], cloudFrom: [84, 14] },
  morning: { deep: [0.004, 0.028, 0.040], body: [0.010, 0.080, 0.100], top: [0.075, 0.34, 0.32], sky: [0.50, 0.46, 0.42], high: [0.13, 0.27, 0.42], sun: [1.5, 1.0, 0.62], from: [82, 8], sand: [0.30, 0.22, 0.15], fire: 0, foam: [0.72, 0.68, 0.64], cloudLit: [1.08, 0.92, 0.76], cloudDark: [0.30, 0.33, 0.41], cloudFrom: [82, 22] },
};
