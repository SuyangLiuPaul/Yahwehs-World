import test from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE, PALETTE_CAP } from '../../src/games/engine/palette.ts';
import { rampOf, COOL, WARM, SHADOW, BAYER, edgeColour } from '../../src/games/engine/look.ts';
import { boxData } from '../../src/games/engine/mesh.ts';
import { personBoxes, animalBoxes, ANIMAL_KINDS, turn } from '../../src/games/engine/figures.ts';
import { ambient } from '../../src/games/engine/ambient.ts';
import { arkWorld, QUEST_ORDER } from '../../src/games/games/ark/world.ts';
import ark from '../../src/games/data/ark.json' with { type: 'json' };
import { quests, correctChoice } from '../../src/games/core/state.ts';
import type { GameDef } from '../../src/games/core/contracts.ts';
test('palette stays within 64 keys, five hue-shifted steps, asymmetric edges', () => {
    assert.ok(Object.keys(PALETTE).length <= PALETTE_CAP);
    assert.equal(rampOf(PALETTE.gopher!).length, 5);
    assert.deepEqual(COOL, [46 / 255, 38 / 255, 84 / 255]); assert.deepEqual(WARM, [1, 232 / 255, 180 / 255]); assert.deepEqual(SHADOW, [.54, .52, .72]);
    assert.equal(new Set(BAYER).size, 16);
    assert.notDeepEqual(edgeColour([.5, .5, .5], 'upper-left'), edgeColour([.5, .5, .5], 'lower-right'));
});
test('only camera-facing faces are emitted, the sun-facing side takes ramp step 2 and the other step 1', () => {
    const a = boxData([[0, 0, 0, 1, 1, 1, 'gopher']], Math.PI / 4);
    assert.equal(a.pos.length / 3, 18);
    const flags = [0, 6, 12].map(i => a.aux[i * 2]);
    assert.deepEqual(flags.sort(), [0, 1, 2]);
});
test('person is 4 cubits at near LOD, two boxes far; all animal kinds are boxes with palette keys', () => {
    assert.equal(Math.max(...personBoxes('robeBlue', {}, 3).map(b => b[1] + b[4])), 4);
    assert.equal(personBoxes('robeBlue', {}, 1).length, 2);
    for (const k of ANIMAL_KINDS) { const b = animalBoxes(k, 3); assert.ok(b.length >= 2 && b.every(x => x[6] in PALETTE), k); assert.equal(animalBoxes(k, 0, true).length <= 2, true); }
    assert.equal(turn([[0, 0, 0, 1, 1, 2, 'wool']], 1)[0]![3], 2);
});
test('ambient clock requests exactly 8 Hz and stops on reduced motion, visibility and dispose', () => {
    const original = { document: globalThis.document, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
    let hidden = false, reduced = false, callback = () => { }, delay = 0, active = false;
    const listeners = new Map<string, () => void>();
    Object.assign(globalThis, { document: { get hidden() { return hidden; }, addEventListener: (k: string, f: () => void) => listeners.set(k, f), removeEventListener: (k: string) => listeners.delete(k) }, setInterval: (f: () => void, ms: number) => { callback = f; delay = ms; active = true; return 1; }, clearInterval: () => { active = false; } });
    try {
        let ticks = 0;
        const clock = ambient(() => ticks++, () => reduced);
        assert.equal(delay, 125); callback(); assert.equal(ticks, 1);
        reduced = true; clock.sync(); assert.equal(active, false);
        reduced = false; clock.sync(); assert.equal(active, true);
        hidden = true; listeners.get('visibilitychange')!(); assert.equal(active, false);
        clock.dispose(); assert.equal(listeners.size, 0);
    } finally { Object.assign(globalThis, original); }
});
test('ark world: every stage builds, the household is eight, stage 4 holds the 32 animals of LOOK-SPEC §3.3, nothing sticks out of the measured hull', () => {
    const game = ark as unknown as GameDef, all = quests(game), replay: { quest: string; choice: ReturnType<typeof correctChoice> }[] = [];
    for (const [i, q] of all.entries()) {
        const w = arkWorld(replay.slice(), { quest: q.id, choice: correctChoice(q, game) });
        assert.ok(w.props.length > 100, q.id);
        const people = w.figs.filter(f => f.kind === 'person').length;
        if (q.id === 'a1.1' || q.id === 'a4.2') assert.equal(people, 8, q.id);
        if (q.id === 'a4.2') assert.equal(w.figs.filter(f => f.kind !== 'person').length, 32);
        if (i >= 2 && w.length) for (const b of [...w.structure, ...w.near]) { assert.ok(b[0] >= -w.length / 2 - 2 - .01 && b[0] + b[3] <= w.length / 2 + 2.01 || b[6] === 'beam' || b[6] === 'linen' || b[6] === 'deck' || b[6] === 'gopherDark' || b[6] === 'scarlet', `${q.id} x ${b}`); }
        replay.push({ quest: q.id, choice: correctChoice(q, game) });
    }
    assert.equal(QUEST_ORDER.length, all.length);
    const done = arkWorld(replay);
    assert.equal(done.stage, 7); assert.ok(done.altar);
});
