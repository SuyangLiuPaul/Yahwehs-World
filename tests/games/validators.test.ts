import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, coverage } from '../../src/games/core/validate.ts';
import { correctChoice, quests } from '../../src/games/core/state.ts';
import { fixture } from './helpers.ts';
const g = fixture();
for (const q of quests(g))
    test(`${q.mech}: accepts the stated answer and rejects another`, () => { const c = correctChoice(q, g); assert.equal(answer(q, c, g), true); if (q.mech === 'watch')
        return; for (const bad of q.mech === 'measure' ? [{ dims: { l: 9, w: 5, h: 3 } }, { dims: { l: 11, w: 5, h: 3 } }] : q.mech === 'place' ? [{ x: 0, z: 0 }, { x: 21, z: 10 }, { x: 10.25, z: 10 }] : q.mech === 'count' ? [{ count: 2 }, { count: 4 }] : q.mech === 'order' ? [{ order: ['b', 'a', 'c'] }] : q.mech === 'gather' ? [{ set: ['a'] }, { set: ['a', 'b', 'c'] }] : q.mech === 'orient' ? [{ facing: 180 }] : [{ pick: 'paint' }])
        assert.equal(answer(q, bad, g), false, JSON.stringify(bad)); });
test('interpretive placement accepts every complete in-zone footprint', () => { const q = quests(g).find(q => q.mech === 'place')!; q.interp = ['TODO-CONTENT']; for (const [x, z] of [[3, 2], [17, 18], [10, 10]])
    assert.equal(answer(q, { x, z }, g), true); });
test('coverage counts unique allowed 1-cubit face cells only', () => { const allowed = new Set(['north:0:0', 'north:0:1']); assert.equal(coverage(['north:0:0', 'north:0:0', 'outside'], allowed), 50); assert.equal(coverage([...allowed], allowed), 100); assert.equal(coverage([], allowed), 0); });
test('cover validator requires each whole-cubit face cell and ignores duplicates/outside cells', () => { const game = fixture(); game.parts[0]!.boxes = [[0, 0, 0, 1, 1, 1, 'gopher']]; const q = quests(game)[4]!; q.expect = { cover: { faces: 'outer', pct: 100 } }; const cells = ['north', 'south', 'east', 'west'].map(f => `${f}:0,0,0:0:0`); assert.equal(answer(q, { cells }, game), true); assert.equal(answer(q, { cells: [cells[0]!, cells[0]!, ...cells.slice(2), 'outside'] }, game), false); });
