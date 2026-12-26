import test from 'node:test';
import assert from 'node:assert/strict';
import { freshSave, load, save, writer, SAVE_KEY, MAX_SAVE_BYTES } from '../../src/games/core/save.ts';
import { perfect } from './helpers.ts';
function storage() { const values = new Map<string, string>(); return { values, get: async (k: string) => values.get(k) ?? null, set: async (k: string, v: string) => { values.set(k, v); } }; }
test('save round-trip is a replay under 20 KiB; future/corrupt versions are backed up', async () => { const db = storage(), s = freshSave(); s.games.ark = perfect().progress; await save(db, s); assert.deepEqual(await load(db), s); assert.ok(Buffer.byteLength(db.values.get(SAVE_KEY)!) < MAX_SAVE_BYTES); for (const raw of ['{"v":2,"future":"kept"}', 'broken', '{"v":1,"settings":{}}']) {
    db.values.set(SAVE_KEY, raw);
    assert.deepEqual(await load(db), freshSave());
    assert.equal(db.values.get('yw.games.bak'), raw);
} });
test('oversized saves reject; queued writes snapshot values and preserve order', async () => { const db = storage(), s = freshSave(); s.achievements['x'.repeat(MAX_SAVE_BYTES)] = 1; await assert.rejects(save(db, s), /20 KiB/); const write = writer(db), a = freshSave(); const first = write(a); a.settings.sound = false; const second = write(a); await Promise.all([first, second]); assert.equal((await load(db)).settings.sound, false); });
test('nested malformed replay choices are preserved in backup and never reach the reducer', async () => { for (const choice of [{ dims: { l: '300' } }, { set: {} }, { x: 'x' }, { cells: [2] }, { slots: [] }]) {
    const db = storage(), s = freshSave();
    s.games.ark = { replay: [{ quest: 'a1.1', choice: choice as any }], hints: 0, cardsRead: [], playMs: 0 };
    db.values.set(SAVE_KEY, JSON.stringify(s));
    assert.deepEqual(await load(db), freshSave());
    assert.ok(db.values.has('yw.games.bak'));
} });

test('every stored game choice stays inside the renderer input bounds', async () => {
    const choices = [{ dims: { length: 1001 } }, { x: 1001 }, { count: 1001 }, { taken: 'wood' }];
    const rejected: unknown[] = [];
    for (const choice of choices) {
        const db = storage();
        const s = { ...freshSave(), games: { ark: { ...perfect().progress, replay: [{ quest: 'a1.1', choice }] } } };
        db.values.set(SAVE_KEY, JSON.stringify(s));
        if (!(await load(db)).games.ark && db.values.has('yw.games.bak')) rejected.push(choice);
    }
    assert.equal(rejected.length, choices.length);
});

test('invalid progress metadata is rejected and backup failures still return a fresh save', async () => {
    const s = { ...freshSave(), games: { ark: { ...perfect().progress, finishedAt: 'yesterday' } } };
    const db = storage();
    const raw = JSON.stringify(s);
    db.values.set(SAVE_KEY, raw);
    assert.deepEqual(await load(db), freshSave());
    assert.equal(db.values.get('yw.games.bak'), raw);
    assert.deepEqual(await load({ get: async () => raw, set: async () => { throw new Error('quota'); } }), freshSave());
});

test('an oversized save at the backup limit survives replacement byte-for-byte', async () => {
    const db = storage();
    const previous = freshSave();
    previous.settings.sound = false;
    const json = JSON.stringify(previous);
    const raw = json.padEnd(256 * 1024, ' ');
    db.values.set(SAVE_KEY, raw);
    const replacement = await load(db);
    assert.deepEqual(replacement, freshSave());
    await save(db, replacement);
    assert.equal(db.values.get(SAVE_KEY), JSON.stringify(replacement));
    assert.ok(db.values.get('yw.games.bak') === raw, 'original stored string survives replacement');
});

test('a save exceeding the backup limit in UTF-8 bytes preserves the prior backup and logs the skip', async t => {
    const db = storage();
    const warn = t.mock.method(console, 'warn', () => {});
    db.values.set(SAVE_KEY, 'é'.repeat(128 * 1024) + 'x');
    db.values.set('yw.games.bak', 'prior backup');
    assert.deepEqual(await load(db), freshSave());
    assert.equal(db.values.get('yw.games.bak'), 'prior backup');
    assert.equal(warn.mock.callCount(), 1);
});
