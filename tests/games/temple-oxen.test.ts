import test from 'node:test';
import assert from 'node:assert/strict';
import type { Box, ReplayEntry } from '../../src/games/core/contracts.ts';
import { OX, OX_SCALE, templePart, transformPart } from '../../src/games/games/temple/parts.ts';
import { SEA, templeWorld } from '../../src/games/games/temple/world.ts';

const sea: ReplayEntry[] = [{ quest: 's5.1', choice: { dims: { width: 10, height: 5, girth: 30 } } }];
const replay: ReplayEntry[] = [...sea, { quest: 's5.2', choice: { count: 12, set: ['n', 'w', 's', 'e'] } }];
const contains = (b: Box, x: number, y: number, z: number) =>
    x > b[0] && x < b[0] + b[3] && y > b[1] && y < b[1] + b[4] && z > b[2] && z < b[2] + b[5];
/** Connected components of an actual horizontal mesh slice, sampled at 1/40 local units.
 * This finds separate feet/horn tips, including when a coarse voxel welds them together. */
function components(boxes: Box[], y: number) {
    const cells = new Set<string>(), centres: [number, number][] = [];
    for (let x = -60; x < 60; x++) for (let z = -40; z < 40; z++)
        if (boxes.some(b => contains(b, (x + .5) / 40, y, (z + .5) / 40))) cells.add(`${x},${z}`);
    while (cells.size) {
        const pending = [cells.values().next().value!]; cells.delete(pending[0]!);
        let sx = 0, sz = 0, count = 0;
        while (pending.length) {
            const [x, z] = pending.pop()!.split(',').map(Number) as [number, number];
            sx += (x + .5) / 40; sz += (z + .5) / 40; count++;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const key = `${x + dx!},${z + dz!}`;
                if (cells.delete(key)) pending.push(key);
            }
        }
        centres.push([sx / count, sz / count]);
    }
    return centres;
}
function bounds(boxes: Box[]) {
    return [0, 1, 2].map(i => [Math.min(...boxes.map(b => b[i]!)), Math.max(...boxes.map(b => b[i]! + Number(b[i + 3])))]);
}

test('Sea oxen: four separate feet, two raised horn tips and an open belly survive the box geometry', () => {
    const boxes = templePart('ox');
    const feet = components(boxes, .1), horns = components(boxes, (OX.headTop + OX.hornThick + .1) / OX_SCALE);   // the horn tips, above their arms
    const bellyClear = Array.from({ length: 20 }, (_, i) => -.2 + (i + .5) * .02)
        .every(x => !boxes.some(b => contains(b, x, .45, .02)));
    console.log('oxen silhouette scan:', JSON.stringify({ boxes: boxes.length, feet: feet.length, hornTips: horns.length, bellyClear }));
    assert.equal(feet.length, 4);
    assert.equal(horns.length, 2);
    assert.ok(bellyClear);
    assert.ok(boxes.every(b => b[6].split('@')[0] === 'bronze'), 'all anatomy is cast bronze, including horns and hooves');
});

test('Sea oxen: twelve actual meshes form four outward compass groups with their hindquarters inward', () => {
    const before = templeWorld(sea), world = templeWorld(replay), animal = templePart('ox');
    assert.equal(world.counts.oxen, 12);
    const directions = [[0, -1], [-1, 0], [0, 1], [1, 0]] as const;
    const facingCounts = [0, 0, 0, 0];
    for (let i = 0; i < 12; i++) {
        const group = Math.floor(i / 3), [dx, dz] = directions[group]!;
        const boxes = world.structure.slice(before.structure.length + i * animal.length, before.structure.length + (i + 1) * animal.length);
        assert.equal(boxes.length, animal.length);
        const ext = bounds(boxes), cx = (ext[0]![0]! + ext[0]![1]!) / 2, cz = (ext[2]![0]! + ext[2]![1]!) / 2;
        // Recover the translation from any corresponding box, rather than trusting oxFacings labels.
        const rotated = transformPart(animal, 0, 0, 0, [2.6, 2.6, 2.6], [3, 2, 1, 0][group]!);
        const x = boxes[0]![0] - rotated[0]![0], z = boxes[0]![2] - rotated[0]![2];
        // B4R3 item 5: the scene tones the two far legs two steps down; the geometry is the part's own, box for box
        assert.deepEqual(boxes.map(b => [...b.slice(0, 6), b[6].split('@')[0]]), transformPart(animal, x, 0, z, [2.6, 2.6, 2.6], [3, 2, 1, 0][group]!).map(b => [...b.slice(0, 6), b[6].split('@')[0]]));
        const outward = (x - 48) * dx + (z - 24) * dz;
        assert.ok(outward > 0);
        // Head and tail are actual extremities of the asymmetric mesh: +x muzzle and -x tail.
        // B4R3 item 5: the ox is body, neck, head, horns and legs; it has no tail piece. The head is the cube forward of the neck; the rear is the body's own end.
        const head = transformPart(animal.filter(b => b[0] >= .7), x, 0, z, [2.6, 2.6, 2.6], [3, 2, 1, 0][group]!);
        const tail = transformPart(animal.filter(b => b[0] < -.4 && b[1] > .4), x, 0, z, [2.6, 2.6, 2.6], [3, 2, 1, 0][group]!).map(b => { const c = [...b] as Box; if (dx) { c[0] = dx > 0 ? b[0] : b[0] + b[3] - .1; c[3] = .1; } else { c[2] = dz > 0 ? b[2] : b[2] + b[5] - .1; c[5] = .1; } return c; });
        assert.ok(head.length >= 7 && tail.length, 'the head (with its muzzle, ears and horns) and the rear of the body are found');
        const centre = (parts: Box[]) => {
            const bb = bounds(parts); return [(bb[0]![0]! + bb[0]![1]!) / 2, (bb[2]![0]! + bb[2]![1]!) / 2];
        };
        const [hx, hz] = centre(head), [tx, tz] = centre(tail);
        assert.ok((hx! - cx) * dx + (hz! - cz) * dz > 0, 'head faces its compass direction');
        assert.ok((tx! - x) * (48 - x) + (tz! - z) * (24 - z) > 0, 'hindquarters point toward the centre');
        const horns = transformPart(animal.filter(b => b[1] * OX_SCALE >= OX.headTop - 1e-6), x, 0, z, [2.6, 2.6, 2.6], [3, 2, 1, 0][group]!);
        for (const b of [...head, ...horns]) {
            const forward = (b[0] + b[3] / 2 - 48) * dx + (b[2] + b[5] / 2 - 24) * dz;
            assert.ok(forward > 5.5, 'muzzle and horns emerge beyond the unchanged bowl rim');
        }
        const back = boxes.filter(b => b[1] < OX.body[3] - .01 && Math.abs(b[1] + b[4] - OX.body[3]) < .001);
        const gaps = back.flatMap(a => before.structure.filter(b =>
            a[0] < b[0] + b[3] && a[0] + a[3] > b[0] && a[2] < b[2] + b[5] && a[2] + a[5] > b[2])
            .map(b => b[1] - a[1] - a[4]));
        assert.ok(Math.abs(Math.min(...gaps)) < .025, 'the Sea rests on each ox back within a fortieth cubit');
        assert.equal(ext[1]![0], 0, 'feet stand on the ground below the bowl');
        for (const b of boxes) assert.ok(b[0] >= SEA[0] && b[2] >= SEA[1] && b[0] + b[3] <= SEA[2] && b[2] + b[5] <= SEA[3], 'ox stays inside the real quest/moment subject');
        facingCounts[group]!++;
    }
    assert.deepEqual(facingCounts, [3, 3, 3, 3]);
});

test('Sea oxen: the measured bowl, placement and water remain unchanged', () => {
    const sb = bounds(templePart('sea'));
    assert.ok(Math.abs(sb[0]![1]! - 5.04) < .02 && Math.abs(sb[0]![0]! + 5.04) < .02 && sb[1]![0] === 1.75 && Math.abs(sb[1]![1]! - 6.75) < 1e-9, 'brim to brim ten cubits (gourds add .04), five high, underside at 1.75');
    const before = templeWorld(sea), after = templeWorld(replay);
    assert.deepEqual(after.structure.slice(0, before.structure.length), before.structure);
    assert.deepEqual(after.water, before.water);
    const wb = bounds(before.structure);
    assert.ok(Math.abs(wb[0]![0]! - 42.96) < .02 && Math.abs(wb[0]![1]! - 53.04) < .02 && Math.abs(wb[1]![0]! - OX.body[3]) < 1e-9, 'the cup is lifted onto the oxen: its underside at their backs');
});

/** B4R1 4.1: the bowl is a cup; the oxen stand at radius 4.5 and read. */
const radiusAt = (boxes: Box[], y: number) => Math.max(...boxes.filter(b => b[1] <= y && b[1] + b[4] > y && !b[6].endsWith('f3')).map(b => Math.max(Math.abs(b[0]), Math.abs(b[0] + b[3]), Math.abs(b[2]), Math.abs(b[2] + b[5]))));
test('B4R1 4.1: the Sea is a cup: 3.75 at the underside, 5 at the lip, a handbreadth thick', () => {
    const sea = templePart('sea');
    assert.ok(Math.abs(radiusAt(sea, 1.76) - 3.75) < .35, `underside radius ${radiusAt(sea, 1.76)}`);
    assert.ok(Math.abs(radiusAt(sea, 6.6) - 5) < .05, 'lip radius 5');
    assert.ok(radiusAt(sea, 3.0 + 1.75) > radiusAt(sea, 1.76) + .9, 'it is not a straight tub');
    const gourds = sea.filter(b => b[6].includes('@f3'));
    assert.equal(gourds.length, 600, 'two rows of 300');
    assert.ok(new Set(gourds.map(b => b[1].toFixed(2))).size === 2, 'two rows only');
});
test('B4R1 4.1 / B4R4 item 4: hindquarters at 2.9 under the cup, chest at 5.5, muzzle at 7.1, no ox meets another', () => {
    const before = templeWorld(sea), world = templeWorld(replay), ox = templePart('ox'), per = ox.length;
    const groups: Box[][] = [];
    for (let i = 0; i < 12; i++) groups.push(world.structure.slice(before.structure.length + i * per, before.structure.length + (i + 1) * per));
    for (let i = 0; i < 12; i++) {
        const r = (b: Box) => Math.hypot(b[0] + b[3] / 2 - 48, b[2] + b[5] / 2 - 24);
        const near = (b: Box) => Math.hypot(Math.max(b[0] - 48, 0, 48 - b[0] - b[3]), Math.max(b[2] - 24, 0, 24 - b[2] - b[5]));
        const haunch = Math.min(...groups[i]!.filter(b => b[4] > .7 && Math.max(b[3], b[5]) > 2).map(near));
        assert.ok(haunch >= 2.9 - 1e-6 && (i % 3 !== 1 || haunch <= 3.75 - .4 + .05), `haunch radius ${haunch}`);
        void r;
        // the muzzle is the far face of the head cube (B4R3 item 5: there is no separate muzzle box whose centre could be measured)
        const [dx, dz] = [[0, -1], [-1, 0], [0, 1], [1, 0]][Math.floor(i / 3)]!, muzzle = Math.max(...groups[i]!.map(b => Math.max((b[0] - 48) * dx!, (b[0] + b[3] - 48) * dx!, (b[2] - 24) * dz!, (b[2] + b[5] - 24) * dz!)));
        assert.ok(Math.abs(muzzle - 7.1) < 1e-6, `muzzle radius ${muzzle}`);
        // head, neck and shoulder stand outside the rim seen from above: the chest (the body's outer end) is at 5.5
        const chest = Math.max(...groups[i]!.filter(b => b[4] > .7 && Math.max(b[3], b[5]) > 2).map(b => Math.max((b[0] - 48) * dx!, (b[0] + b[3] - 48) * dx!, (b[2] - 24) * dz!, (b[2] + b[5] - 24) * dz!)));
        assert.ok(Math.abs(chest - 5.5) < 1e-6, `chest ${chest}`);
    }
    const hit = (a: Box, b: Box) => a[0] < b[0] + b[3] && a[0] + a[3] > b[0] && a[1] < b[1] + b[4] && a[1] + a[4] > b[1] && a[2] < b[2] + b[5] && a[2] + a[5] > b[2];
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (const a of groups[i]!) for (const b of groups[j]!) assert.ok(!hit(a, b), `ox ${i} meets ox ${j}`);
    assert.deepEqual(SEA, [40.5, 16.5, 55.5, 31.5, 8]);
});
