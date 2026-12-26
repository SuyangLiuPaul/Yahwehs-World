import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArkChest } from '../../src/structures/ark-chest.ts';
import { buildMenorah } from '../../src/structures/menorah.ts';
import { voxelise } from '../../src/games/games/tabernacle/parts.ts';
import { arkWorld } from '../../src/games/games/ark/world.ts';
import { ReplayPlayback } from '../../src/games/engine/playback.ts';
import { ark } from './helpers.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';

test('P2b unchanged ark and seven-branched lampstand builders become opaque palette voxels under the phone triangle budget', () => {
    for (const group of [buildArkChest(1), buildMenorah(1.5 / .445).group]) {
        const boxes = voxelise(group, 'gold');
        assert.ok(boxes.length > 100 && boxes.length * 6 < 20000);
        assert.ok(boxes.every(b => b[6] === 'gold' && b.slice(0, 6).every(Number.isFinite)));
    }
});

test('P2a regression: the newly taken household group walks in; earlier groups stay inside; ending is exact', () => {
    const all = quests(ark), n = all.findIndex(q => q.id === 'a5.1');
    const before = all.slice(0, n).map(q => ({ quest: q.id, choice: correctChoice(q, ark) }));
    const current = { quest: 'a5.1', choice: { set: ['noah', 'sons'] } };
    const mid = arkWorld(before, current, { kind: 'enter', t: .5, from: ['noah'] });
    assert.equal(mid.figs.filter(f => f.kind === 'person').length, 7);
    assert.equal(mid.figs.filter(f => f.role === 'walk' && f.kind === 'person').length, 3);
    const end = arkWorld(before, current, { kind: 'enter', t: 1, from: ['noah'] });
    assert.equal(end.figs.filter(f => f.kind === 'person').length, 4);
});

test('P2a regression: pitch wave reaches both ends and the flood hides every outside person', () => {
    const all = quests(ark), prefix = (id: string) => all.slice(0, all.findIndex(q => q.id === id) + 1).map(q => ({ quest: q.id, choice: correctChoice(q, ark) }));
    const a = arkWorld(prefix('a2.3'), undefined, { kind: 'pitch', t: 0 }), b = arkWorld(prefix('a2.3'), undefined, { kind: 'pitch', t: 1 });
    assert.ok(a.structure.some(box => box[6] === 'deck'));
    assert.ok(!b.structure.some(box => ['deck', 'deckB', 'gopher', 'gopherDark'].includes(box[6])));
    const flood = arkWorld(prefix('a6.1'), undefined, { kind: 'flood', t: .5 });
    assert.ok(flood.flood > 14);
    assert.equal(flood.figs.length, 0);
});

test('time-lapse Skip restores the entire save and calls its completion exactly once', () => {
    const playback = new ReplayPlayback();
    const full = [{ quest: 't1.1', choice: { set: ['bezalel', 'oholiab'] } }, { quest: 't1.2', choice: { set: ['willing'] } }];
    let completed = 0;
    let restored = full.slice(0, 1);
    playback.start(full, () => { assert.deepEqual(restored, full); completed++; });
    playback.finish(replay => { restored = replay; }); playback.finish(() => assert.fail('restored twice'));
    assert.equal(completed, 1);
    assert.deepEqual(restored, full);
});
