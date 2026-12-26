import test from 'node:test';
import assert from 'node:assert/strict';
import { collection } from '../../src/games/core/collection.ts';
import { dioramaModel } from '../../src/games/engine/diorama-model.ts';
import { freshSave, save, load } from '../../src/games/core/save.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import type { GameDef } from '../../src/games/core/contracts.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';
import { read } from './helpers.ts';

test('collection migrates existing saves without new fields: counts survive every quest boundary and every game', async () => {
    for (const id of ['ark', 'tabernacle', 'temple']) {
        const game: GameDef = read(`src/games/data/${id}.json`), all = quests(game), blob = new Map<string, string>();
        const db = { get: async (k: string) => blob.get(k) ?? null, set: async (k: string, v: string) => { blob.set(k, v); } };
        for (let n = 0; n <= all.length; n++) {
            const record = freshSave(); record.games[game.id] = { replay: all.slice(0, n).map(q => ({ quest: q.id, choice: correctChoice(q, game) })), hints: 0, cardsRead: [], playMs: 0 };
            await save(db, record); const restored = await load(db), items = collection(game, restored.games[game.id]);
            assert.equal(items.filter(i => i.built).length, n);
            assert.equal(items.length, all.length); assert.equal(new Set(items.map(i => i.id)).size, all.length);
            assert.deepEqual(items.map(i => i.quest.title), all.map(q => q.title), 'names remain the authored content');
            assert.ok(items.every(i => i.quest.refs.some(r => r.role === 'card')));
            assert.equal(new Set(items.map(i => i.stage.id)).size, game.stages.length);
            assert.deepEqual(restored, record, 'shelf does not mutate/extend the save');
        }
        const forged = { replay: [{ quest: all.at(-1)!.id, choice: {} }], hints: 0, cardsRead: [], playMs: 0 };
        assert.equal(collection(game, forged).filter(i => i.built).length, 0, 'an invalid/non-prefix replay cannot unlock pieces');
    }
});
test('every shelf entry has finite palette geometry on its own tile; allowed loops have local geometry and the covenant ark has none', t => {
    // The unchanged builders create textures before voxelisation discards them.
    // Stub only those canvas drawing calls; geometry and material colours remain real.
    const before = globalThis.document;
    const context = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) });
    globalThis.document = { createElement: () => ({ getContext: () => context }) } as unknown as Document;
    t.after(() => { globalThis.document = before; });
    let count = 0;
    for (const id of ['ark', 'tabernacle', 'temple']) {
        const game: GameDef = read(`src/games/data/${id}.json`);
        for (const item of collection(game)) {
            const model = dioramaModel(game, item);
            assert.ok(model.boxes.length > 0, item.id);
            for (const b of [...model.boxes, ...model.water, ...model.flames, ...model.smoke]) {
                assert.ok(b.slice(0, 6).every(Number.isFinite), `${item.id}: finite`);
                assert.ok(b[3] > 0 && b[4] > 0 && b[5] > 0, `${item.id}: positive sizes`);
                assert.ok(b[6].split('@')[0]! in PALETTE, `${item.id}: ${b[6]}`);
                assert.ok(b[0] >= -9 && b[0] + b[3] <= 9 && b[2] >= -9 && b[2] + b[5] <= 9, `${item.id}: own base`);
            }
            if (['t4.1', 't4.2', 's6.2'].includes(item.quest.id)) {
                assert.equal(model.loop, 'none'); assert.equal(model.flames.length + model.smoke.length + model.water.length, 0);
            }
            if (['a6.3', 't5.1'].includes(item.quest.id)) { assert.equal(model.loop, 'smoke'); assert.ok(model.smoke.length); }
            if (['t4.3', 's6.1'].includes(item.quest.id)) { assert.equal(model.loop, 'flames'); assert.ok(model.flames.length); }
            if (['t5.2', 's5.1', 's5.2'].includes(item.quest.id)) { assert.equal(model.loop, 'water'); assert.ok(model.water.length); }
            if (id === 'ark' && item.quest.id === 'a6.1') assert.equal(model.loop, 'bob');
            count++;
        }
    }
    t.diagnostic(`${count} previews checked, including all completed stages and local furnishing loops`);
});
