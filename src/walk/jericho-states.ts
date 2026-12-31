// Jericho's states. The wall stands at stops 1–6 (the sixth at dawn of the seventh day, Josh 6:15) and is fallen at the last (6:20).
import type { WallState } from './jericho-plan.ts';
export type WalkState = 'standing' | 'dawn' | 'fallen';
export const STATE_OF_STOP = (i: number): WalkState => (i >= 6 ? 'fallen' : i === 5 ? 'dawn' : 'standing');
export const WALL_OF = (s: WalkState): WallState => (s === 'fallen' ? 'fallen' : 'standing');
/** The light each state is seen in (render/looks.ts LOOKS.jericho.variants). */
export const LIGHT_OF = (s: WalkState): string | null => (s === 'standing' ? null : s);
