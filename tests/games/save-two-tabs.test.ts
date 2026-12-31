import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as saves from '../../src/games/core/save.ts';
import { emptyProgress, replay } from '../../src/games/core/state.ts';
import type { GameId, Progress, Save } from '../../src/games/core/contracts.ts';
import { ark, perfect } from './helpers.ts';
const { freshSave, load, merge, writer, SAVE_KEY } = saves;
function storage() { const values = new Map<string, string>(); return { values, get: async (k: string) => values.get(k) ?? null, set: async (k: string, v: string) => { values.set(k, v); } }; }
const done = perfect().progress, at = (n: number, more: Partial<Progress> = {}): Progress => ({ ...emptyProgress(), replay: done.replay.slice(0, n), ...more });
/** One open tab: it read the store once, and writes only its own part of it, as main.ts saveNow does. */
function tab(db: ReturnType<typeof storage>, id: GameId = 'ark') { const write = writer(db); return (progress: Progress, settings: Partial<Save['settings']> = {}, achievements: Record<string, number> = {}) => write(stored => merge(stored, { id, progress, achievements, settings })); }

test('W1: a tab opened earlier cannot set the game, another game or the achievements back', async () => {
    const db = storage(), stale = tab(db), other = tab(db), temple = tab(db, 'temple');
    await other(at(3), {}, { 'ark.finished': 50 }); await temple(at(0, { hints: 2, cardsRead: ['s1.1'] }));
    await stale(at(0), {}, { 'ark.finished': 90, 'ark.cubit': 90 });
    const s = await load(db);
    assert.equal(s.games.ark!.replay.length, 3);
    assert.equal(s.games.temple!.hints, 2);
    assert.deepEqual(s.achievements, { 'ark.finished': 50, 'ark.cubit': 90 });
    await stale(at(5)); assert.equal((await load(db)).games.ark!.replay.length, 5, 'the tab that goes further is written');
});
test('W1: "Start again" resets, and a tab still in the old run neither brings it back nor wipes the new one', async () => {
    const db = storage(), stale = tab(db), here = tab(db);
    await stale({ ...done, finishedAt: 7 }); await here(at(0, { run: 100 }));
    assert.equal((await load(db)).games.ark!.replay.length, 0);
    assert.equal((await load(db)).games.ark!.finishedAt, undefined);
    await here(at(2, { run: 100 })); await stale({ ...done, finishedAt: 7 });
    assert.deepEqual((await load(db)).games.ark, at(2, { run: 100 }));
});
test('W1: a stored replay that no longer fits the game is shortened once and does not come back', async () => {
    const db = storage(), t = tab(db), bad = structuredClone(at(6)); bad.replay[1]!.choice = { dims: { length: 299, width: 50 } };
    await t(bad); const here = replay(ark, (await load(db)).games.ark!).progress; assert.equal(here.replay.length, 1);
    await t(here); assert.equal((await load(db)).games.ark!.replay.length, 1);
    assert.equal(replay(ark, at(6)).progress.run, undefined, 'a whole replay keeps its run');
});
test('W1: a finished game stays finished; counts of one run are joined; only settings changed here are written', async () => {
    const db = storage(), a = tab(db), b = tab(db);
    await a({ ...done, finishedAt: 7, playMs: 900, cardsRead: ['a1.1'] }, { sound: false });
    await b({ ...done, finishedAt: undefined, playMs: 100, hints: 1, cardsRead: ['a1.2'] }, { grid: true });
    const s = await load(db), p = s.games.ark!;
    assert.deepEqual([p.finishedAt, p.playMs, p.hints, p.cardsRead.length], [7, 900, 1, 2]);
    assert.deepEqual(s.settings, { ...freshSave().settings, sound: false, grid: true });
});
test('W1: writes stay in order, one after the other, and each reads the store as the last one left it', async () => {
    const db = storage(), t = tab(db); await Promise.all([t(at(1)), t(at(2), { sound: false }), t(at(3))]);
    const s = await load(db); assert.equal(s.games.ark!.replay.length, 3); assert.equal(s.settings.sound, false); assert.ok(db.values.has(SAVE_KEY));
});
test('W1: the page writes through merge, listens for the other tab, and a page only looked at does not write', () => {
    const main = readFileSync(new URL('../../src/games/main.ts', import.meta.url), 'utf8');
    assert.match(main, /persist\(stored => merge\(stored, page\)\)/); assert.doesNotMatch(main, /persist\(record\)/);
    assert.match(main, /addEventListener\('storage', e => \{ if \(e\.key !== SAVE_KEY/);
    for (const event of ['visibilitychange', 'pagehide']) assert.match(main.split('\n').find(l => l.includes(`addEventListener('${event}'`))!, /state && touched\) saveNow\(\)/);
});
