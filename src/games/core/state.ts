import type { Choice, Effect, GameDef, Intent, Progress, Quest, State, Take } from './contracts.ts';
import { answer } from './validate.ts';
export const quests = (g: GameDef) => g.stages.flatMap(s => s.quests);
export const emptyProgress = (): Progress => ({ replay: [], hints: 0, cardsRead: [], playMs: 0 });
export function initial(g: GameDef, progress = emptyProgress()): State { return { phase: progress.replay.length >= quests(g).length ? 'finished' : 'title', at: progress.replay.length, choice: {}, undo: [], misses: 0, hinted: false, progress }; }
const isDim = (slot: string) => /^(length|width|height|girth)\d?$/.test(slot);
/** Slots the player can aim a numeric take at: the quest's measured dimensions. */
export const handleSlots = (q: Quest): string[] => Object.keys(q.expect.dims ?? {});
const canonical = (q: Quest) => q.takes['bsb-yhwh'] ?? [];
const hasZoneTake = (q: Quest) => canonical(q).some(t => t.slot === 'zone' && q.expect.zone && typeof t.value === 'string');
const takeKey = (t: Take) => `${t.id ?? `${t.ref ?? 0}/${t.text}`}:${t.value}`;
/** The only part of correctChoice that places: a point in the middle of the zone (snap-safe by data validation). */
export function zonePlacement(q: Quest, g: GameDef): Choice {
    const z = q.expect.zone ? g.zones[q.expect.zone] : undefined;
    return z ? { x: (z.rect[0] + z.rect[2]) / 2, z: (z.rect[1] + z.rect[3]) / 2, rot: 0 } : {};
}
/** A take fills the build from the card. Numbers go to dimensions (onto the chosen handle) or add to a count; words fill sets, picks and orders. */
export function applyTake(g: GameDef, q: Quest, prev: Choice, t: Take, handle: string): Choice {
    const c: Choice = { ...prev, slots: { ...prev.slots, [t.slot]: t.value } }, dims = handleSlots(q);
    if (typeof t.value === 'number') {
        if (isDim(t.slot) && dims.length)
            c.dims = { ...c.dims, [dims.includes(handle) ? handle : t.slot]: t.value };
        else if (t.slot === 'count') {
            c.taken = [...new Set([...(c.taken ?? []), takeKey(t)])];
            c.count = (q.expect.auto ?? 0) + c.taken.reduce((n, k) => n + Number(k.slice(k.lastIndexOf(':') + 1)), 0);
        }
        else if (t.slot === 'facing')
            c.facing = t.value;
        return c;
    }
    if (t.slot === 'zone' && q.expect.zone) {
        // The expected zone places the part; another zone the card names (the table's side, Boaz's side) is only recorded.
        return t.value === q.expect.zone ? { ...c, ...zonePlacement(q, g) } : c;
    }
    if (q.mech === 'place' && q.expect.zone && !hasZoneTake(q) && c.x === undefined)
        return { ...c, ...zonePlacement(q, g) };
    const value = String(t.value);
    if (q.mech === 'choose')
        c.pick = value;
    else if (q.mech === 'order' && t.slot === 'material') {
        const seed = (q.expect.order ?? []).filter(v => !canonical(q).some(k => k.value === v));
        const base = c.order ?? seed;
        c.order = base.includes(value) ? base : [...base, value];
    }
    else if (q.mech === 'gather' || q.mech === 'orient')
        c.set = [...new Set([...(c.set ?? []), value])];
    return c;
}
export function correctChoice(q: Quest, g: GameDef): Choice {
    const e = q.expect, z = e.zone ? g.zones[e.zone] : undefined;
    return { ...(e.dims ? { dims: { ...e.dims } } : {}), ...(e.count !== undefined ? { count: e.count } : {}), ...(e.pick ? { pick: e.pick } : {}), ...(e.set ? { set: [...e.set] } : {}), ...(e.order ? { order: [...e.order] } : {}), ...(e.facing !== undefined ? { facing: e.facing } : {}), ...(z ? zonePlacement(q, g) : {}) };
}
/** No time, randomness, DOM, storage or meshes. Reveals block the next quest until NEXT. */
export function reduce(g: GameDef, s: State, event: Intent): {
    state: State;
    effects: Effect[];
} {
    let state = s;
    const effects: Effect[] = [], q = quests(g)[s.at];
    if (event.type === 'start' && s.phase === 'title')
        state = { ...s, phase: 'playing' };
    if (event.type === 'next' && s.phase === 'reveal')
        state = { ...s, phase: s.at >= quests(g).length ? 'finished' : 'playing' };
    if (!q || s.phase !== 'playing')
        return { state, effects };
    if (event.type === 'choose' || event.type === 'take') {
        let c: Choice;
        if (event.type === 'choose')
            c = event.choice;
        else
            c = applyTake(g, q, s.choice, event.take, event.slot);
        state = { ...s, choice: c, undo: [...s.undo.slice(-19), s.choice] };
        effects.push({ type: 'preview', id: q.part }, { type: 'sound', id: 'take' });
    }
    if (event.type === 'undo' && s.undo.length) {
        state = { ...s, choice: s.undo.at(-1)!, undo: s.undo.slice(0, -1) };
        effects.push({ type: 'preview', id: q.part });
    }
    if (event.type === 'read')
        state = { ...s, progress: { ...s.progress, cardsRead: [...new Set([...s.progress.cardsRead, q.id])] } };
    if (event.type === 'hint' && !s.hinted) {
        state = { ...s, hinted: true, progress: { ...s.progress, hints: s.progress.hints + 1 } };
        effects.push({ type: 'save' });
    }
    if (event.type === 'check') {
        if (!answer(q, s.choice, g))
            state = { ...s, misses: s.misses + 1 };
        else {
            const at = s.at + 1, stageEnd = g.stages.some(st => st.quests.at(-1)?.id === q.id);
            state = { ...s, at, phase: q.moment || stageEnd ? 'reveal' : 'playing', choice: {}, undo: [], misses: 0, hinted: false, progress: { ...s.progress, replay: [...s.progress.replay, { quest: q.id, choice: structuredClone(s.choice) }] } };
            effects.push({ type: 'settle', id: q.part }, { type: 'sound', id: 'knock' }, { type: 'save' }, { type: 'camera' });
            if (state.phase === 'reveal')
                effects.push({ type: 'reveal', id: q.moment ?? 'stage' });
        }
    }
    return { state, effects };
}
/** Replay is a validated prefix: future/out-of-order or invalid entries are discarded together. A shortened copy is a new run, so the longer
 *  stored one (save.ts merge) cannot come back over it. */
export function replay(g: GameDef, p: Progress): State {
    let s = { ...initial(g), phase: 'playing' as State['phase'] };
    for (const entry of p.replay) {
        const q = quests(g)[s.at];
        if (!q || q.id !== entry.quest || !answer(q, entry.choice, g))
            break;
        s = reduce(g, { ...s, phase: 'playing', choice: entry.choice }, { type: 'check' }).state;
    }
    return { ...s, phase: s.at === quests(g).length ? 'finished' : 'title', progress: { ...p, replay: s.progress.replay, ...(s.at < p.replay.length ? { run: (p.run ?? 0) + 1 } : {}) }, choice: {}, undo: [] };
}
