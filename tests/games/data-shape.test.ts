import test from 'node:test';
import assert from 'node:assert/strict';
import { validateGame, EDITIONS } from '../../src/games/core/validate.ts';
import { quests } from '../../src/games/core/state.ts';
import { verse } from '../../scripts/build-game-cards.mjs';
import { ark, read, fixture } from './helpers.ts';
for (const id of ['ark', 'tabernacle', 'temple'])
    test(`${id}: frozen schema, numeric frame, all refs exist in all editions`, () => { const g = read(`src/games/data/${id}.json`); validateGame(g); for (const q of quests(g))
        for (const ref of q.refs)
            for (const ed of EDITIONS)
                assert.ok(verse(ref, ed)); });
test('all eight mechanics have a validator shape and every malformed boundary fails', () => { validateGame(fixture()); for (const mutate of [(g: any) => delete g.world, (g: any) => delete g.stages[0].quests[0].cam, (g: any) => g.parts[0].snap = .25, (g: any) => g.parts[0].builder = 'bad', (g: any) => g.stages[0].quests[0].mech = 'invented', (g: any) => g.stages[0].quests[0].refs[0].b = 40, (g: any) => g.stages[0].quests[0].takes = {}, (g: any) => g.stages[0].quests[0].expect = {}]) {
    const g = structuredClone(ark);
    mutate(g);
    assert.throws(() => validateGame(g), /schema/);
} });
test('every title, prompt, Learn note, interp note and take comes from CONTENT.md, with no TODO-CONTENT left', async () => {
    const { parseContent } = await import('../../scripts/lib/game-content-parse.mjs');
    const content = parseContent();
    for (const id of ['ark', 'tabernacle', 'temple'] as const) {
        const g = read(`src/games/data/${id}.json`), src = content[id];
        assert.deepEqual(g.stages.map((s: any) => s.id), src.stages.map((s: any) => s.id));
        for (const [i, st] of g.stages.entries()) {
            assert.deepEqual(st.title, src.stages[i].title);
            assert.deepEqual(st.learn, src.stages[i].learn);
            assert.deepEqual(st.quests.map((q: any) => q.id), src.stages[i].quests.map((q: any) => q.id));
            for (const [k, q] of st.quests.entries()) {
                const c = src.stages[i].quests[k];
                assert.deepEqual([q.title, q.prompt, q.interp, q.refs], [c.title, c.prompt, c.interp, c.refs]);
                for (const ed of EDITIONS)
                    assert.deepEqual(q.takes[ed].map((t: any) => t.text), c.takes.map((t: any) => t.by[ed].text), `${q.id}/${ed}`);
            }
        }
        assert.doesNotMatch(JSON.stringify(g), /TODO-CONTENT/);
    }
});
