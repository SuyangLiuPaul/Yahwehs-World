/** What can happen in Ruth's day, apart from the picture. The numbers are the game's own; Scripture gives only the last one, about an ephah (Ruth 2:17). */
export const ROUNDS = 4, EARS = 4;
/** Stage 1: the ears of each round that still lie on the ground. */
export interface Glean { round: number; left: number[] }
export const glean = (): Glean => ({ round: 0, left: [0, 1, 2, 3] });
export function pick(s: Glean, i: number): 'no' | 'ok' | 'round' | 'done' {
    if (!s.left.includes(i)) return 'no';
    s.left = s.left.filter(v => v !== i); if (s.left.length) return 'ok';
    if (s.round === ROUNDS - 1) return 'done';
    s.round++; s.left = [0, 1, 2, 3]; return 'round';
}
export const picked = (s: Glean) => s.round * EARS + EARS - s.left.length;
/** Stage 2: the meal, one thing after another (2:14): she sits; three times bread is dipped and eaten; more is handed to her; what is left she keeps. */
export const MEAL = ['sit', 'dip', 'eat', 'dip', 'eat', 'dip', 'eat', 'hand', 'keep'] as const;
/** Stage 3: some stalks, never the whole bundle (2:16). */
export const BUNDLES = 4, SOME = 2;
export function pull(taken: number[], b: number): boolean { if (!(taken[b]! < SOME)) return false; taken[b]!++; return true; }
/** Stage 4: beaten out, then measured (2:17). */
export const BEATS = 8, SCOOPS = 5;
/** Stage 5: the road home, then what she brought (2:18). */
export const LEGS = 4, HOME = LEGS + 2;
export const readGlean = (x: unknown): Glean => {
    const s = x as Glean; if (!s || !Number.isInteger(s.round) || s.round < 0 || s.round >= ROUNDS || !Array.isArray(s.left) || !s.left.length || new Set(s.left).size !== s.left.length || !s.left.every(v => Number.isInteger(v) && v >= 0 && v < EARS)) return glean();
    return { round: s.round, left: [...s.left] };
};
/** A list of counts, each with its own top; read back only when it is whole and not yet finished. */
export const readCounts = (x: unknown, tops: readonly number[]): number[] => { const n = (x as { n?: unknown })?.n; return Array.isArray(n) && n.length === tops.length && n.every((v, i) => Number.isInteger(v) && v >= 0 && v <= tops[i]!) && n.some((v, i) => v < tops[i]!) ? [...n as number[]] : tops.map(() => 0); };
