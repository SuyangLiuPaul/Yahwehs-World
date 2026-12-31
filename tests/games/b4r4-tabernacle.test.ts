import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box, GameDef } from '../../src/games/core/contracts.ts';
import { tabernacleWorld, BOARD } from '../../src/games/games/tabernacle/world.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import { boxData, rampFor, BOARD_MIN } from '../../src/games/engine/mesh.ts';
import { render } from './soft-render.ts';
// B4R4 item 9 (R3-P2-2, R3-P3-7): inside the tabernacle no bar lies on the linen, the foot band is gold boards with a joint, the two walls differ.
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const game = JSON.parse(read('src/games/data/tabernacle.json')) as GameDef, all = quests(game);
const upTo = (id: string) => all.slice(0, all.findIndex(q => q.id === id) + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) }));
const hex = (c: number[]) => '#' + c.slice(0, 3).map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');
const NEARS = [{ x: 1, z: 1 }, { x: 1, z: -1 }, { x: -1, z: 1 }, { x: -1, z: -1 }] as const;

test('B4R4 item 9: once a covering is laid no bar is drawn on any face; before that the fifteen show outside the boards', () => {
    const bar = (b: Box) => b[6] === 'gold' && b[4] === .18;
    for (const near of NEARS) for (const id of ['t3.1', 't3.3', 't4.2', 't4.5', 't5.5']) {
        const w = tabernacleWorld(upTo(id), undefined, undefined, { near });
        assert.equal([...w.structure, ...w.near].filter(bar).length, 0, `${id}: no bar`); assert.equal(w.counts.bars, 15, 'the fifteen are counted all the same (Exod 26:26-27)');
    }
    const frame = tabernacleWorld(upTo('t2.2')), bars = [...frame.structure, ...frame.near].filter(bar);
    assert.equal(bars.length, 15); assert.ok(bars.every(b => Math.abs(b[2]) > 5.2 || b[0] < -30.4), 'outside the boards');
});

test('B4R4 item 9: the boards are one gold and meet; the joint between two boards is one texel a step down, drawn by the first pass', () => {
    assert.equal(BOARD, 'gold@j0'); assert.deepEqual([rampFor(BOARD).block, rampFor(BOARD).board, rampFor(BOARD).shift], [true, true, 0]);
    for (const id of ['t2.2', 't4.2']) {
        const w = tabernacleWorld(upTo(id)), boards = [...w.structure, ...w.near].filter(b => b[4] > 9 && b[1] === .22);
        assert.equal(boards.length, 48); assert.deepEqual([...new Set(boards.map(b => b[6]))], [BOARD], 'no board is a step darker than the next');
        const south = boards.filter(b => b[2] === 5).sort((p, q) => p[0] - q[0]); assert.equal(south.length, 20);
        for (let i = 1; i < south.length; i++) assert.ok(Math.abs(south[i - 1]![0] + south[i - 1]![3] - south[i]![0]) < 1e-9, 'boards meet: no gap under a texel');
    }
    // the joint: gold one step under the face's own tone; one column of texels a board, at the zoom of a phone and of a desk
    const ramp = rampFor('gold').ramp.map(hex), row: Box[] = Array.from({ length: 8 }, (_, i) => [i * 1.5, 0, 0, 1.5, 10, .3, BOARD] as Box);
    const d = boxData(row, Math.PI / 4), lines = new Set<string>(); for (let v = 0; v < d.pos.length / 3; v++) if (d.bond![v * 2]! > .5 && (d.aux[v * 2]! & 2)) lines.add(hex(d.joint!.slice(v * 3, v * 3 + 3)));
    assert.deepEqual([...lines], [ramp[1]], 'gold@-1 on the lit face');
    assert.equal(BOARD_MIN, 3);
    for (const zoom of [3.5, 6, 12]) {
        const s = render(row, { yaw: Math.PI / 4, zoom }), y = Math.floor(s.h / 2); let runs = 0, on = false;
        // across the middle of the lit face: eight joints, each one texel wide
        for (let x = 0; x < s.w; x++) { const i = y * s.w + x, l = !!s.line![i] && (s.flag[i]! & 3) === 2; if (l && !on) runs++; if (l && on) assert.fail(`zoom ${zoom}: a joint two texels wide`); on = l; }
        assert.ok(runs >= 7 && runs <= 8, `zoom ${zoom}: ${runs} joints across eight boards`);
    }
    // no line at a board's foot (that is the masonry's course line)
    const s = render(row, { yaw: Math.PI / 4, zoom: 12 }); let foot = 0; for (let x = 0; x < s.w; x++) { let last = -1; for (let y = 0; y < s.h; y++) if (s.owner[y * s.w + x]! >= 0 && (s.flag[y * s.w + x]! & 3) === 2) last = y; if (last >= 0 && s.line![last * s.w + x]) foot++; }
    assert.ok(foot <= 10, `${foot} line texels along the foot (only where a joint ends)`);
});

test('B4R4 item 9 (R3-P3-7): a cord is one straight unbroken line from eave to peg: cords are drawn after the hem and the eave line', () => {
    const scene = read('src/games/scene.ts');
    assert.match(scene, /\.filter\(l => !\(cut && l\.near\)\)\.sort\(\(p, q\) => Number\(p\.kind === 'cord'\) - Number\(q\.kind === 'cord'\)\)/);
    const w = tabernacleWorld(upTo('t5.5')), sorted = [...w.lines].sort((p, q) => Number(p.kind === 'cord') - Number(q.kind === 'cord'));
    assert.deepEqual(sorted.slice(-6).map(l => l.kind), Array(6).fill('cord')); assert.ok(sorted.slice(0, -6).every(l => l.kind !== 'cord'));
    // each cord is one segment (two points), so it cannot bend
    for (const l of w.lines.filter(l => l.kind === 'cord')) { assert.equal(l.a[0], l.b[0]); assert.ok(l.a[1] > 9 && l.b[1] === 0); }
});

test('B4R4 item 12: t4.1 opens on the ark as a drafted outline of 2.5 x 1.5 x 1.5 in the Most Holy Place; a tapped measure turns its edges solid', async () => {
    const { tabernacleWorld, arkDraft, ARK_DRAFT, TABERNACLE_SUBJECTS, MOST_HOLY, EXACT_FIT, DRAFT_KEY, DRAFT_DONE_KEY } = await import('../../src/games/games/tabernacle/world.ts');
    const { readFileSync } = await import('node:fs');
    const { correctChoice, quests } = await import('../../src/games/core/state.ts');
    const game = JSON.parse(readFileSync(new URL('../../src/games/data/tabernacle.json', import.meta.url), 'utf8'));
    const qs = quests(game), n = qs.findIndex(q => q.id === 't4.1'), replay = qs.slice(0, n).map(q => ({ quest: q.id, choice: correctChoice(q, game) }));
    const open = tabernacleWorld(replay, { quest: 't4.1', choice: {} });
    assert.deepEqual(open.draft, { measured: [] }); assert.equal(open.pieces.filter(p => p.kind === 'ark').length, 0);
    const part = tabernacleWorld(replay, { quest: 't4.1', choice: { dims: { length: 2.5 } } });
    assert.deepEqual(part.draft, { measured: ['length'] }); assert.equal(part.pieces.filter(p => p.kind === 'ark').length, 0, 'no flat ark while a measure is missing');
    const full = tabernacleWorld(replay, { quest: 't4.1', choice: correctChoice(qs[n]!, game) });
    assert.equal(full.draft, undefined); assert.equal(full.pieces.filter(p => p.kind === 'ark').length, 1);
    assert.equal(tabernacleWorld(replay.slice(0, 3)).draft, undefined, 'no draft before stage 4');
    assert.equal(TABERNACLE_SUBJECTS['t4.1'], MOST_HOLY); assert.ok(EXACT_FIT.has('t4.1'));
    assert.deepEqual([ARK_DRAFT.length, ARK_DRAFT.width, ARK_DRAFT.height], [2.5, 1.5, 1.5]);
    for (const texel of [.05, .1, .2]) {
        const bars = arkDraft(texel), x = bars.map(b => [b[0], b[0] + b[3]]).flat(), y = bars.map(b => [b[1], b[1] + b[4]]).flat(), z = bars.map(b => [b[2], b[2] + b[5]]).flat();
        const span = (v: number[]) => +(Math.max(...v) - Math.min(...v)).toFixed(6);
        assert.deepEqual([span(x), span(y), span(z)], [2.5, 1.5, 1.5]);
        assert.ok(bars.every(b => b[6] === DRAFT_KEY));
        // nine edges: none of the three that meet at the far foot
        const t = Math.min(b3(bars), 1), far = bars.filter(b => b[0] < -26.25 + t && b[2] < -.75 + t && b[1] < t && b[4] > 1);
        assert.equal(far.length, 0, 'the far upright is left out');
        // every corner closed: a bar starts at each end of each drawn edge
        assert.ok(bars.some(b => Math.abs(b[0] + b[3] - (-23.75)) < 1e-6 && Math.abs(b[2] + b[5] - .75) < 1e-6 && b[1] === 0));
    }
    const some = arkDraft(.1, ['length']);
    assert.equal(some.filter(b => b[6] === DRAFT_DONE_KEY).length, 3, 'three length edges are seen, each one solid bar');
    assert.ok(some.filter(b => b[6] === DRAFT_DONE_KEY).every(b => b[3] === 2.5));
    function b3(bs: readonly (readonly [number, number, number, number, number, number, string])[]) { return Math.min(...bs.map(b => Math.min(b[3], b[4], b[5]))) * 1.01; }
    const anchors = readFileSync(new URL('../../src/games/engine/handle-anchors.ts', import.meta.url), 'utf8');   // 2026-12-26: the anchors moved here from scene.ts
    assert.match(anchors, /quest === 't4\.1'\) out\[k\] = k === 'length' \? \[draft\.x/);
});

test('B4R4 item 12 (after looking): the three pills of the drafted ark stand off its edges, one to each side, so the outline is not covered', () => {
    const scene = read('src/games/scene.ts');
    const m = /DRAFT_PILL_OFFSET: Record<string, \[number, number\]> = \{ length: \[(-?\d+), (-?\d+)\], width: \[(-?\d+), (-?\d+)\], height: \[(-?\d+), (-?\d+)\] \}/.exec(scene);
    assert.ok(m, 'the offsets are one named table');
    const [lx, ly, wx, wy, hx, hy] = m!.slice(1).map(Number) as [number, number, number, number, number, number];
    assert.ok(lx <= -48 && wx >= 48 && wx - lx >= 110, 'length to the left, width to the right, a pill apart');
    assert.ok(ly >= 30 && wy >= 30 && hy <= -24 && hx >= 48, 'the two ground pills below the outline, the height pill above and beside it');
    assert.match(scene, /if \(questId === 't4\.1'\) for \(const \[k, o\] of Object\.entries\(DRAFT_PILL_OFFSET\)\)/);
});
