import type { Card, Choice, Quest, ResolvedTake, Take } from './contracts.ts';
/** Which words of the verse are still to be taken, and what the player should do next. Pure: no DOM, no language. */
export interface Word { key: string; card: number; take: ResolvedTake }
/** Stable identity of a take on a card (the same in every render). */
export const takeKey = (cardIndex: number, t: ResolvedTake) => `${cardIndex}:${t.id ?? t.start}`;
export const wordsOf = (cards: Card[]): Word[] => cards.flatMap((c, card) => c.ref.role === 'chip' ? [] : c.takes.map(take => ({ key: takeKey(card, take), card, take })));
export const remaining = (cards: Card[], taken: ReadonlySet<string>): Word[] => wordsOf(cards).filter(w => !taken.has(w.key));
/** The slot a word fills is the word's own, always: «the lowest storey was five cubits wide» goes to the lowest storey whenever it is taken. */
export const slotFor = (t: Take): string => t.slot;
/** The measures that do not agree with the verse (a measure not taken yet counts too). */
export const wrongSlots = (q: Quest, c: Choice): string[] => Object.entries(q.expect.dims ?? {}).filter(([k, v]) => c.dims?.[k] !== v).map(([k]) => k);
/** The place in the scene a word belongs to: its own measure, or the quest's one common place. A word never lands on another word's measure. */
export const DROP = 'drop';
export const placeOf = (q: Quest, t: ResolvedTake): string => typeof t.value === 'number' && q.expect.dims?.[t.slot] !== undefined ? t.slot : DROP;
export type Step = 'watch' | 'measure' | 'words' | 'build';
/** `solved`: the answer already stands (a group turned by hand, say), whatever words are left. */
export function stepOf(q: Quest, left: Word[], solved: boolean): Step {
    if (q.mech === 'watch') return 'watch';
    if (!left.length || solved) return 'build';
    return placeOf(q, left[0]!.take) !== DROP ? 'measure' : 'words';
}
/** Things in the picture that stand for a word: a pile of timber, a herd, a person. World points (x, y, z) with a reach in cubits. */
export interface Thing { value: string | number; slot?: string; at: [number, number, number]; reach: number }
/** The scenery that is drawn at a fixed place (figures are added by the scene, where they stand at that moment). */
export function fixedThings(questId: string, choice: Choice): Thing[] {
    void choice;
    const pile = (value: string, x: number, y: number, z: number, reach: number): Thing => ({ value, at: [x, y, z], reach });
    switch (questId) {
        case 'a1.1': return [[-72, 37], [-54, 43], [-38, 36], [-14, 39], [10, 37], [70, 39]].map(([x, z]) => pile('wood', x!, 2, z!, 9));
        case 'a4.1': return [pile('food', 62, 1, 55, 7), pile('food', 46, 1, 31, 8), pile('food', 39, 1, 41, 4), pile('food', 69, 1, 31, 4)];
        case 's1.1': return [pile('cedar', -12, 3, 40, 8), pile('cedar', -12, 3, 48, 8), pile('cedar', -12, 1, 61, 5), pile('cypress', -1, 2, 60, 8)];
        case 's1.2': return [pile('stone', -33, 2, 40, 11), pile('stone', -48, 2, 60, 9), pile('stone', -33, 2, 61, 9), pile('stone', -46, 1, 65, 7), pile('stone', -26, 1, 65, 7)];
        case 's3.1': return [pile('cedar', -10, 1, 25, 18)];
        default: return [];
    }
}
