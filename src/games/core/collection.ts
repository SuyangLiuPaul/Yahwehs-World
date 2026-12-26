import type { GameDef, Progress, Quest, ReplayEntry, Stage } from './contracts.ts';
import { correctChoice, quests, replay } from './state.ts';

export interface CollectionItem {
    id: string; quest: Quest; stage: Stage; index: number; total: number;
    built: boolean; replay: ReplayEntry[];
}
/** A shelf entry per completed quest, including the named stage-end pieces (17/17/18).
 * The existing validated replay is the source of truth; no second progress blob can drift.
 * Unbuilt silhouettes use a correct preview, never add that preview to the save. */
export function collection(game: GameDef, progress?: Progress): CollectionItem[] {
    const all = quests(game), saved = new Map((progress ? replay(game, progress).progress.replay : []).map(e => [e.quest, e]));
    return all.map((quest, index) => ({
        id: `${game.id}:${quest.id}`, quest, stage: game.stages.find(s => s.quests.includes(quest))!, index, total: all.length,
        built: saved.has(quest.id),
        replay: all.slice(0, index + 1).map(q => saved.get(q.id) ?? { quest: q.id, choice: correctChoice(q, game) }),
    }));
}
