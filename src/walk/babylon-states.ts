// Who is in Babylon at each stop, and in what light. The stops are some seventy years of one story: the captives led in (2 Kgs 24), the four at the court
// (Dan 1), the exiles settled (Ps 137; Jer 29), the plain of Dura (Dan 3), the hall after the feast (Dan 5), Daniel an old man at prayer (Dan 6).
export type WalkState = 'led' | 'court' | 'settled' | 'dura' | 'feast' | 'late';
/** the light of each (babylon-look.ts) */
export const LIGHT_OF: Record<WalkState, string | null> = { led: null, court: null, settled: null, dura: null, feast: 'night', late: 'late' };
const ORDER: readonly WalkState[] = ['led', 'led', 'court', 'settled', 'settled', 'dura', 'feast', 'late'];
export const STATE_OF_STOP = (i: number): WalkState => ORDER[Math.max(0, Math.min(ORDER.length - 1, i))]!;
