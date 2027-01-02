/** Each hands-on game keeps its own small save beside the shared one: `yw.games.<id>.v1`. The shared save (core/save.ts) refuses a store that names
 *  a game it does not know, and an older copy of the app would then begin everything afresh, so these never write into it. */
export interface FieldSave { v: 1; at: number; run?: unknown; finished: boolean; settings: { sound: boolean; motion: 'auto' | 'reduced' | 'full' } }
export const FIELD_SAVE_MAX = 8 * 1024;
/** How many stages each has: Home reads the saves without loading the games (tests/games/field.test.ts compares them with the games). */
export const FIELD_STAGES: Readonly<Record<string, number>> = { joseph: 5, ruth: 5, david: 5, jonah: 5, nehemiah: 5, daniel: 5, elijah: 5, manna: 5, esther: 5, voyage: 5, sower: 5, samaritan: 5, gideon: 5, lost: 5, rebekah: 5, loaves: 5, passover: 5, builder: 5 };
/** Where a visitor stands in one of these games: nothing to say, in the middle (counted from 1), or done. */
export function standing(raw: string | null, id: string): { state: 'new' | 'done' } | { state: 'on'; stage: number; of: number } {
    const of = FIELD_STAGES[id], s = raw === null || !of ? undefined : decode(raw, of);
    if (!of || !s || !s.finished && !s.at && (s.run === undefined || s.run === null)) return { state: 'new' };
    return s.finished ? { state: 'done' } : { state: 'on', stage: s.at + 1, of };
}
export const fieldKey = (id: string) => `yw.games.${id}.v1`;
export const fresh = (): FieldSave => ({ v: 1, at: 0, finished: false, settings: { sound: true, motion: 'auto' } });
export function decode(raw: string, stages: number): FieldSave | undefined {
    if (raw.length > FIELD_SAVE_MAX) return undefined;
    try {
        const s = JSON.parse(raw) as FieldSave;
        if (!s || typeof s !== 'object' || s.v !== 1 || !Number.isInteger(s.at) || s.at < 0 || s.at >= stages || typeof s.finished !== 'boolean' || !s.settings || typeof s.settings.sound !== 'boolean' || !['auto', 'reduced', 'full'].includes(s.settings.motion)) return undefined;
        return { v: 1, at: s.at, run: s.run, finished: s.finished, settings: { sound: s.settings.sound, motion: s.settings.motion } };
    } catch { return undefined; }
}
export const encode = (s: FieldSave) => JSON.stringify(s);
