import type { GameId, Save, Progress } from './contracts.ts';
export const SAVE_KEY = 'yw.games.v1', MAX_SAVE_BYTES = 20 * 1024;
const MAX_BACKUP_BYTES = 256 * 1024;
export interface Storage {
    get(key: string): Promise<string | null>;
    set(key: string, value: string): Promise<void>;
}
export const freshSave = (): Save => ({ v: 1, settings: { sound: true, assist: false, motion: 'auto', grid: false }, games: {}, achievements: {} });
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const nonnegative = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
// The largest editor count is 1,000. Keep unrelated fields in a saved choice from
// driving geometry loops with values outside the scale of any authored game.
const bounded = (x: unknown) => typeof x === 'number' && Math.abs(x) <= 1000;
function validChoice(c: unknown): boolean {
    if (!object(c))
        return false;
    for (const key of ['x', 'y', 'z', 'rot', 'count', 'facing'])
        if (c[key] !== undefined && !bounded(c[key]))
            return false;
    if (c.dims !== undefined && (!object(c.dims) || !Object.values(c.dims).every(bounded)))
        return false;
    for (const key of ['order', 'set', 'cells', 'taken'])
        if (c[key] !== undefined && (!Array.isArray(c[key]) || !c[key].every((x: unknown) => typeof x === 'string')))
            return false;
    if (c.pick !== undefined && typeof c.pick !== 'string')
        return false;
    return c.slots === undefined || object(c.slots) && Object.values(c.slots).every(x => typeof x === 'string' || typeof x === 'number' && Number.isFinite(x));
}
function validProgress(p: unknown): p is Progress {
    if (!object(p) || !Array.isArray(p.replay) || p.replay.length > 100 || !Array.isArray(p.cardsRead) || !p.cardsRead.every(x => typeof x === 'string') || !nonnegative(p.hints) || !nonnegative(p.playMs) || (p.finishedAt !== undefined && !nonnegative(p.finishedAt)) || (p.run !== undefined && !nonnegative(p.run)))
        return false;
    return p.replay.every(e => object(e) && typeof e.quest === 'string' && validChoice(e.choice));
}
export function validSave(s: unknown): s is Save {
    if (!object(s) || s.v !== 1 || !object(s.settings) || !object(s.games) || !object(s.achievements))
        return false;
    const t = s.settings;
    return typeof t.sound === 'boolean' && typeof t.assist === 'boolean' && typeof t.grid === 'boolean' && typeof t.motion === 'string' && ['auto', 'reduced', 'full'].includes(t.motion) && Object.entries(s.games).every(([id, p]) => ['ark', 'tabernacle', 'temple'].includes(id) && validProgress(p)) && Object.values(s.achievements).every(n => typeof n === 'number' && Number.isFinite(n));
}
/** A stored string that is a save of this version, else undefined. */
export function parsed(raw: string): Save | undefined {
    try { const s: unknown = JSON.parse(raw); return validSave(s) ? s : undefined; }
    catch { return undefined; }
}
export async function load(storage: Storage): Promise<Save> {
    const raw = await storage.get(SAVE_KEY);
    if (raw === null)
        return freshSave();
    // UTF-8 takes at least one byte per UTF-16 code unit. Bound the encoder allocation.
    const bytes = raw.length > MAX_BACKUP_BYTES ? raw.length : new TextEncoder().encode(raw).length;
    if (bytes > MAX_BACKUP_BYTES) {
        console.warn('Game save backup skipped: stored value exceeds 256 KiB');
        return freshSave();
    }
    const s = bytes <= MAX_SAVE_BYTES ? parsed(raw) : undefined;
    if (s)
        return s;
    // preserve invalid and future blobs
    try { await storage.set('yw.games.bak', raw); }
    catch { console.warn('Game save backup skipped: storage write failed'); }
    return freshSave();
}
export async function save(storage: Storage, state: Save): Promise<void> {
    const raw = JSON.stringify(state);
    if (!validSave(state) || new TextEncoder().encode(raw).length > MAX_SAVE_BYTES)
        throw new Error('Game save exceeds schema or 20 KiB');
    await storage.set(SAVE_KEY, raw);
}
/** Which of two copies of one game is further on: the later run ("Start again" begins a new one), then the longer replay. */
export const ahead = (a: Progress, b: Progress) => (a.run ?? 0) - (b.run ?? 0) || a.replay.length - b.replay.length;
/** What one page has to say to the store: its own game, the achievements it knows, and only the settings the reader changed on it. */
export interface PageSave { id: GameId; progress: Progress; achievements: Save['achievements']; settings: Partial<Save['settings']> }
/** The store may have moved on since this page read it (a second tab, the installed app). Nothing in it is replaced but this page's own game, and
 *  that only by a copy that is not behind it; achievements are added up with their first date; other games and settings stay as stored. */
export function merge(stored: Save, page: PageSave): Save {
    const theirs = stored.games[page.id], mine = page.progress, order = theirs ? ahead(mine, theirs) : 1, best = order < 0 ? theirs! : mine, other = order < 0 ? mine : theirs;
    const progress = !other || (mine.run ?? 0) !== (theirs!.run ?? 0) ? { ...best } : { ...best, hints: Math.max(best.hints, other.hints), cardsRead: [...new Set([...best.cardsRead, ...other.cardsRead])], playMs: Math.max(best.playMs, other.playMs), ...(best.finishedAt ?? other.finishedAt ? { finishedAt: best.finishedAt ?? other.finishedAt } : {}) };
    const achievements = { ...stored.achievements };
    for (const [key, at] of Object.entries(page.achievements)) achievements[key] = Math.min(at, achievements[key] ?? at);
    return { v: 1, settings: { ...stored.settings, ...page.settings }, games: { ...stored.games, [page.id]: progress }, achievements };
}
/** Serialize visibility + quest writes so an older async write cannot overwrite newer progress. A function gets the store as it is at that write.
 *  Resolves to what was written. */
export function writer(storage: Storage) { let pending: Promise<unknown> = Promise.resolve(); return (s: Save | ((stored: Save) => Save)): Promise<Save> => { const copy = typeof s === 'function' ? s : structuredClone(s), run = pending.catch(() => { }).then(async () => { const next = typeof copy === 'function' ? copy(await load(storage)) : copy; await save(storage, next); return next; }); pending = run; return run; }; }
