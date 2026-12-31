import type { Box, Choice, ReplayEntry } from '../../core/contracts.ts';
import { arkWorld } from './world.ts';
export interface ArkBuild { boxes: Box[]; length: number; width: number; height: number; decks: number; door: boolean; roof: boolean; opening: number }
/** Kept for callers that only want the measured hull; the scene itself uses `arkWorld` (props, figures, water). Dimensions are cubits. */
export function arkBuild(replay: ReplayEntry[], current?: { quest: string; choice: Choice }): ArkBuild {
    const w = arkWorld(replay, current);
    return { boxes: [...w.structure, ...w.near], length: w.length, width: w.width, height: w.height, decks: w.decks, door: !!w.doorX || replay.some(e => e.quest === 'a3.1'), roof: w.roofOn, opening: w.opening };
}
/** Quest titles/prompts are in data/ark.json. */
export const ARK_UI = {
    scale: ['Scale reveal', '尺度展示', 'Масштаб'],
    walk: ['Walk inside at full size', '按原大走进去看', 'Войти: в натуральную величину'],
};
