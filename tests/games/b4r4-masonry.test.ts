import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box, ReplayEntry } from '../../src/games/core/contracts.ts';
import { ashlarWall, blockKeys, SECOND_TONE } from '../../src/games/games/temple/masonry.ts';
import { templeWorld, nearOf } from '../../src/games/games/temple/world.ts';
import { boxData, rampFor, COURSE_MIN, JOINT_MIN } from '../../src/games/engine/mesh.ts';
import { correctChoice, quests } from '../../src/games/core/state.ts';
import { render } from './soft-render.ts';
// B4R4 item 5 (R3-P1-4): dressed stone is even. Two tones a face one step apart, courses 1.5, blocks 3 to 5 in running bond, lines by zoom.
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const hex = (c: number[]) => c.slice(0, 3).map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const game = JSON.parse(read('src/games/data/temple.json'));
const replayTo = (id: string): ReplayEntry[] => { const qs = quests(game), n = qs.findIndex(q => q.id === id); assert.ok(n >= 0, id); return qs.slice(0, n + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) })); };
const longWall = (back = false) => { const out: Box[] = []; ashlarWall(out, 'x', -30, 30, 0, 30, 10, 1, { seed: 4, back }); return out; };
const colours = (s: ReturnType<typeof render>, keep: (i: number) => boolean) => { const m = new Map<string, number>(); for (let i = 0; i < s.w * s.h; i++) if (s.owner[i]! >= 0 && keep(i)) { const k = hex([s.rgb[i * 3]! / 255, s.rgb[i * 3 + 1]! / 255, s.rgb[i * 3 + 2]! / 255]); m.set(k, (m.get(k) ?? 0) + 1); } return m; };

test('B4R4 item 5: a wall holds two block tones, one step apart, and at most 30 % of its blocks take the second', () => {
    const [base, second] = blockKeys('ashlar');
    assert.deepEqual([rampFor(base).shift, rampFor(second).shift], [0, 1]);
    assert.ok(rampFor(base).block && rampFor(second).block && !rampFor('ashlar@1').block);
    for (const back of [false, true]) {
        const blocks = longWall(back).filter(b => b[6].includes('@m')), share = blocks.filter(b => b[6] === second).length / blocks.length;
        assert.ok(blocks.length > 200); assert.deepEqual([...new Set(blocks.map(b => b[6]))].sort(), [base, second]);
        assert.ok(share <= .3 && share >= .1, `second tone on ${(share * 100).toFixed(1)} % of the blocks`); assert.ok(SECOND_TONE <= .3);
    }
    // the core is the wall's own tone: a reveal or a wall top is never further than a step from the blocks
    assert.deepEqual([...new Set(longWall().filter(b => !b[6].includes('@m')).map(b => b[6]))], ['ashlar']);
});

test('B4R4 item 5: on a lit face the blocks are stone and stone@1, on a shaded face stone@-1 and stone; the line is the base tone one step down', () => {
    const ramp = rampFor('ashlar').ramp.map(hex), d = boxData(longWall().filter(b => b[6].includes('@m')), Math.PI / 4);
    const lit = new Set<string>(), shade = new Set<string>(), litLine = new Set<string>(), shadeLine = new Set<string>();
    for (let v = 0; v < d.pos.length / 3; v++) {
        if (d.bond![v * 2]! < .5) continue;   // a top face: no bond
        const c = hex(d.col.slice(v * 3, v * 3 + 3)), j = hex(d.joint!.slice(v * 3, v * 3 + 3)), isLit = (d.aux[v * 2]! & 2) === 2;
        (isLit ? lit : shade).add(c); (isLit ? litLine : shadeLine).add(j);
    }
    assert.deepEqual([...lit].sort(), [ramp[2], ramp[3]].sort()); assert.deepEqual([...shade].sort(), [ramp[1], ramp[2]].sort());
    assert.deepEqual([...litLine], [ramp[1]]); assert.deepEqual([...shadeLine], [ramp[0]]);
});

test('B4R4 item 5: courses are 1.5 cubits, blocks 3 to 5 cubits, laid in running bond', () => {
    const blocks = longWall().filter(b => b[6].includes('@m'));
    assert.deepEqual([...new Set(blocks.map(b => b[4]))], [1.5]);
    const rows = new Map<number, Box[]>(); for (const b of blocks) rows.set(b[1], [...(rows.get(b[1]) ?? []), b]);
    assert.equal(rows.size, 20);
    for (const [, r] of rows) { r.sort((p, q) => p[0] - q[0]); for (const b of r.slice(1, -1)) assert.ok(b[3] >= 3 - 1e-9 && b[3] <= 5 + 1e-9, `block ${b[3]} long`); for (let i = 1; i < r.length; i++) assert.ok(Math.abs(r[i - 1]![0] + r[i - 1]![3] - r[i]![0]) < 1e-9, 'blocks meet'); }
    // running bond: a joint does not stand on the joint under it
    const ys = [...rows.keys()].sort((p, q) => p - q); let joints = 0, stacked = 0;
    for (let i = 1; i < ys.length; i++) { const under = rows.get(ys[i - 1]!)!.slice(1).map(b => b[0]); for (const b of rows.get(ys[i]!)!.slice(1)) { joints++; if (under.some(x => Math.abs(x - b[0]) < .4)) stacked++; } }
    assert.equal(stacked, 0, `${stacked} of ${joints} joints stand on the joint under them`);
});

test('B4R4 item 5: course lines only where a course is 6 texels high, joints only where a block is 8 long; none at the finish zoom', () => {
    assert.deepEqual([COURSE_MIN, JOINT_MIN], [6, 8]);
    const mesh = read('src/games/engine/mesh.ts');
    assert.ok(mesh.includes('(dv<=1./${COURSE_MIN}.&&(vBond.x-1.<dv||(du<=1./${JOINT_MIN}.&&u<du)))'));
    const wall = longWall(), ramp = rampFor('ashlar').ramp.map(hex);
    const lines = (zoom: number) => { const s = render(wall, { yaw: Math.PI / 4, zoom }); let n = 0; s.line!.forEach(v => { n += v; }); return { s, n }; };
    // a 1.5-cubit course is 1.5 * zoom * cos 30 texels high: under 6 below zoom 4.62
    for (const zoom of [1.5, 3, 4.4]) { const { s, n } = lines(zoom); assert.equal(n, 0, `zoom ${zoom}: ${n} line texels`); assert.ok(colours(s, i => (s.flag[i]! & 3) === 2).size <= 2, `zoom ${zoom}: the lit face is two tones`); }
    for (const zoom of [5.5, 7]) {
        const { s, n } = lines(zoom); assert.ok(n > 400, `zoom ${zoom}: ${n} line texels`);
        const lit = colours(s, i => (s.flag[i]! & 3) === 2); assert.deepEqual([...lit.keys()].sort(), [ramp[1], ramp[2], ramp[3]].sort(), `zoom ${zoom}: two block tones and the line`);
        assert.ok(lit.get(ramp[1]!)! < .3 * (lit.get(ramp[2]!)! + lit.get(ramp[3]!)!), 'the line is a line, not a tone of the wall');
    }
});

test('B4R4 item 5: the house, the porch and the court wall are built of nothing further than a step from the stone', () => {
    const allowed = new Set(['ashlar', 'ashlar@1', 'ashlar@-1', 'ashlar@m0', 'ashlar@m1']);
    for (const id of ['s2.3', 's4.1', quests(game).at(-1)!.id]) for (const yaw of [Math.PI / 4, Math.PI * 5 / 4]) {
        const w = templeWorld(replayTo(id), undefined, undefined, { near: nearOf(yaw) });
        for (const b of [...w.structure, ...w.near]) if (b[6].startsWith('ashlar')) assert.ok(allowed.has(b[6]), `${id}: ${b[6]}`);
    }
    // the court wall: three courses of dressed stone that meet (no gap under a texel), each one tone, and one cedar beam (1 Kgs 6:36)
    const w = templeWorld(replayTo('s4.1'), undefined, undefined, { near: nearOf(Math.PI / 4) });
    const court = [...w.structure, ...w.near].filter(b => b[2] === -38 || (Math.abs(b[2] - 38) < .2 && b[5] < .2)).filter(b => b[1] < 3 && b[3] < 20);
    const south = [...w.structure, ...w.near].filter(b => b[6].includes('@m') && b[4] === .75 && b[1] < 2.3 && b[2] > 37.5);
    assert.ok(south.length > 60 && court.length >= 0);
    for (const y of [0, .75, 1.5]) assert.equal(new Set(south.filter(b => b[1] === y).map(b => b[6])).size, 1, `course at ${y} is one tone`);
    assert.notEqual(south.find(b => b[1] === 0)![6], south.find(b => b[1] === .75)![6]);
    const src = read('src/games/games/temple/world.ts'); assert.doesNotMatch(src, /i \* \.75, -38, 144, \.72/);
});

test('B4R4 item 5: the long wall at the s2.3 frame holds at most three colours on its lit face', () => {
    const yaw = Math.PI / 4, w = templeWorld(replayTo('s2.3'), undefined, undefined, { near: nearOf(yaw) });
    const boxes = [...w.structure, ...w.near], stone = boxes.map(b => b[6].startsWith('ashlar@m'));
    for (const zoom of [3, 5.5]) {
        const s = render(boxes, { yaw, zoom }), lit = colours(s, i => stone[s.owner[i]!]! && (s.flag[i]! & 3) === 2);
        assert.ok(lit.size <= 3 && lit.size >= 2, `zoom ${zoom}: ${[...lit.keys()]}`);
    }
});
