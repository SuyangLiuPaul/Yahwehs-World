import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STILL, stillRuns, stillVessel } from '../../src/games/engine/water.ts';
import { templeWorld } from '../../src/games/games/temple/world.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import type { GameDef } from '../../src/games/core/contracts.ts';
// B4R4 item 13 (R3-P2-6, R3-P3-3): the collection dialog of temple 17 carries no scene note; water that is not the flood is no speckle.
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R4 item 13: still water in a vessel is one tone with at most three short crest runs; no speckle is left in the water class', () => {
    const px = read('src/games/engine/pixel.ts');
    assert.doesNotMatch(px, /pick3\(waterTones/, 'the per-cell pick of three tones (the speckle) is gone');
    assert.match(px, /if\(swellOn>\.5\)rgb=floodWater\(px\);else\{rgb=waterTones\[1\];if\(still\.z>=\$\{STILL\.min\}\.\)/);
    assert.equal(STILL.runs.length, 3);
    for (const r of [6, 9, 14, 22, 40, 80]) {
        const runs = stillRuns(100, 60, r);
        assert.ok(runs.length <= 3);
        for (const [x0, y, len] of runs) {
            assert.ok(len >= 3 && len <= 5, `a crest run is 3 to 5 texels (${len} at ${r})`);
            // inside the surface: an ellipse r wide and r/2 high about the centre
            for (const x of [x0, x0 + len - 1]) assert.ok(((x - 100) / r) ** 2 + ((y - 60) / (r / 2)) ** 2 < 1, `run end ${x},${y} lies on the water at half-width ${r}`);
        }
        const rows = new Set(runs.map(v => v[1])); assert.equal(rows.size, runs.length, 'no two runs in one row');
        assert.ok(runs.reduce((n, v) => n + v[2], 0) / (Math.PI * r * r / 2) < .2, 'crests are a small share of the surface (nine texels of 56 at the smallest vessel that carries them)');
    }
    assert.deepEqual(stillRuns(10, 10, 5), [], 'a small bowl carries no crest');
});

test('B4R4 item 13: the Sea is the still vessel of the temple scene; a flood tile of the collection is the swell', () => {
    const game = JSON.parse(read('src/games/data/temple.json')) as GameDef, all = quests(game);
    const w = templeWorld(all.map(q => ({ quest: q.id, choice: correctChoice(q, game) })));
    const v = stillVessel(w.water)!;
    assert.ok(v && v.r > 4 && v.r < 5.5, `the Sea's water is about ten cubits across (${v?.r})`);
    assert.equal(stillVessel([]), undefined);
    const dio = read('src/games/engine/diorama.ts');
    assert.match(dio, /u\('swellOn'\)\.value = m\.base === 'water' \? 1 : 0/);
    assert.match(dio, /stillVessel\(job\.item\.built \? m\.water : \[\]\)/);
    assert.match(read('src/games/scene.ts'), /this\.setStillUniform\(\);/);
});

test('B4R4 item 13: the collection dialog of temple 17 does not carry the scene note; the s6.2 card keeps it', async () => {
    const col = read('src/games/ui/collection.ts');
    assert.match(col, /SCENE_NOTE_ONLY: ReadonlySet<string> = new Set\(\['s6\.2'\]\)/);
    assert.match(col, /if \(!SCENE_NOTE_ONLY\.has\(item\.quest\.id\)\) for \(const note of item\.quest\.interp\)/);
    const game = JSON.parse(read('src/games/data/temple.json')) as GameDef, q = quests(game).find(v => v.id === 's6.2')!;
    assert.match(q.interp[0]!.en, /^The inner room is not shown\./, 'the note stays in the quest');
    assert.match(read('src/games/main.ts'), /for \(const note of current\.interp\) inner\.append/, 'the quest card shows every note');
});
