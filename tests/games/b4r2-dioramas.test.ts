import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { authoredScene } from '../../src/games/engine/diorama-scenes.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R2 item 2: ark 17 has flat bow bands, tabernacle 05 two joined curtains, tabernacle 14 a round basin, ark 07 and 13 differ', () => {
    const bow = authoredScene('ark', 'a6.4')!;
    assert.equal(bow.bow, true); assert.ok(!bow.boxes.some(b => ['scarlet', 'blue', 'purple', 'hay', 'leafL', 'robeOchre'].includes(b[6])), 'no bow blocks');
    const door = authoredScene('ark', 'a3.1')!, shut = authoredScene('ark', 'a5.2')!;
    assert.ok(door.boxes.some(b => b[6] === 'gap' && b[4] >= 3.5), 'a3.1: an open door mouth'); assert.ok(door.boxes.some(b => b[6] === 'deckB'), 'a3.1: the way up'); assert.ok(!door.boxes.some(b => b[6] === 'roof'), 'a3.1: no roof yet');
    assert.ok(shut.boxes.some(b => b[6] === 'roof'), 'a5.2: roofed'); assert.ok(shut.boxes.some(b => b[6] === 'door'), 'a5.2: the door'); assert.ok(!shut.boxes.some(b => b[6] === 'gap' && b[4] >= 3), 'a5.2: no open mouth');
    assert.ok(!shut.boxes.some(b => b[6] === 'deckB'), 'a5.2: no ramp'); assert.ok(!shut.boxes.some(b => ['skin', 'robeBlue', 'robeRed', 'robeGreen', 'robeOchre', 'robeGrey'].includes(b[6])), 'a5.2: no people');
    const cur = authoredScene('tabernacle', 't3.1')!;
    const panels = cur.boxes.filter(b => b[6] === 'linen'); assert.equal(panels.length, 2, 'two curtains');
    assert.ok(panels[0]![0] + panels[0]![3] < 0 && panels[1]![0] > 0, 'one each side of the joint');
    const clasps = cur.boxes.filter(b => b[6] === 'gold'); assert.ok(clasps.length >= 6 && clasps.every(b => b[0] < 0 && b[0] + b[3] > 0), 'gold clasps bridge the joint');
    assert.ok(cur.boxes.filter(b => b[6] === 'blue' && Math.abs(b[0] + b[3] / 2) < 1).length >= 12, 'loops of blue on both facing edges');
    for (const k of ['blue', 'purple', 'scarlet']) assert.ok(cur.boxes.filter(b => b[6] === k && Math.abs(b[0] + b[3] / 2) > 1.5).length >= 20, `the ${k} of the repeat`);
    const basin = authoredScene('tabernacle', 't5.2')!;
    assert.ok(basin.boxes.every(b => /^bronze@f-?\d(:0\.00,0\.00)?$/.test(b[6])), 'cast bronze throughout');
    const K = 1.55, lip = basin.boxes.filter(b => b[1] > 4.3 * K).map(b => b.map((v, i) => i < 6 ? (v as number) / K : v) as typeof b), far = Math.max(...lip.flatMap(b => [[b[0], b[2]], [b[0] + b[3], b[2]], [b[0], b[2] + b[5]], [b[0] + b[3], b[2] + b[5]]].map(([x, z]) => Math.hypot(x!, z!))));
    assert.ok(far <= 4.2 + .36, `round lip: farthest corner ${far.toFixed(2)} from the axis`);
    assert.ok(Math.max(...lip.map(b => b[0] + b[3])) >= 4.1 && Math.max(...lip.map(b => b[2] + b[5])) >= 4.1, 'the lip reaches its radius on both axes');
    assert.ok(basin.water!.length > 10 && basin.water!.every(b => Math.hypot(b[0], b[2]) <= 3.8 * K), 'a round water surface inside the lip');
});

test('B4R2 item 2: the Sea dioramas (temple 14, 15): the cup stands on the paving or on the oxen, and the water is round inside the brim', () => {
    const sea = authoredScene('temple', 's5.1')!, oxen = authoredScene('temple', 's5.2')!;
    assert.ok(Math.abs(Math.min(...sea.boxes.map(b => b[1]))) < .05, 'temple 14: the cup stands on the tile');
    for (const [sc, r] of [[sea, 5 * 1.5], [oxen, 5 * 1.08]] as const) {
        assert.ok(sc.water!.length > 20);
        assert.ok(sc.water!.every(b => Math.max(Math.hypot(b[0], b[2]), Math.hypot(b[0], b[2] + b[5])) < r), 'no water outside the brim');
    }
    const cup = oxen.boxes.filter(b => !b[6].includes('#') && b[6] !== 'bronze@c-3') /* the wall and the underside disc */, beasts = oxen.boxes.filter(b => /#\d+$/.test(b[6]));   // B4R4 item 4: every ox box carries its outline id; @c-3 is the flat shade under the cup
    /* 2026-12-27: this read 12 x 10 boxes. 94e0fc7 ("World games: horned oxen...") gave every ox its horns, so each is built of more boxes now.
       What the check is for stands: twelve beasts, all built alike, none of them stripped down. The number of parts is read from the oxen themselves. */
    const perOx = new Map<number, number>();
    for (const b of beasts) { const i = Number(b[6].split('#')[1]); perOx.set(i, (perOx.get(i) ?? 0) + 1); }
    assert.deepEqual([...perOx.keys()].sort((p, q) => p - q), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'twelve oxen');
    assert.equal(new Set(perOx.values()).size, 1, 'every ox is built of the same boxes');
    assert.equal([...perOx.values()][0], 17, 'seventeen boxes to an ox since 94e0fc7 gave them their horns (ten before)');
    assert.equal(beasts.length, 12 * 17);
    // the backs under the cup: the boxes whose footprint reaches inside the underside's radius (the horns and heads stand outside it)
    const reach = (b: (typeof beasts)[number]) => Math.hypot(Math.max(b[0], 0, -b[0] - b[3]), Math.max(b[2], 0, -b[2] - b[5]));
    const under = Math.min(...cup.map(b => b[1])), backs = Math.max(...beasts.filter(b => reach(b) < 3.75 * 1.08).map(b => b[1] + b[4]));
    assert.ok(Math.abs(under - backs) < .12, `the cup rests on the backs (underside ${under.toFixed(2)}, backs ${backs.toFixed(2)})`);
    assert.ok(Math.max(...beasts.map(b => Math.hypot(b[0] + b[3] / 2, b[2] + b[5] / 2))) > 5 * 1.08 + 1.5, 'heads stand clear of the bowl');
});
