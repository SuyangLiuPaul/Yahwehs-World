import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { templeWorld, LAMP_OUTLINE, lampPlace } from '../../src/games/games/temple/world.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R2 item 4: the lampstand outlines are one step darker in the dark theme (B4R4 item 6: gold@-2 in light, the gold nearest the third ink; gold@-3 in dark)', () => {
    assert.equal(LAMP_OUTLINE(false), 'gold@-2'); assert.equal(LAMP_OUTLINE(true), 'gold@-3');
    const temple = JSON.parse(read('src/games/data/temple.json'));
    const all = temple.stages.flatMap((s: any) => s.quests), i = all.findIndex((q: any) => q.id === 's6.1');
    const correct = (q: any) => ({ ...(q.expect.dims ? { dims: { ...q.expect.dims } } : {}), ...(q.expect.count !== undefined ? { count: q.expect.count } : {}), ...(q.expect.set ? { set: [...q.expect.set] } : {}), ...(q.expect.order ? { order: [...q.expect.order] } : {}), ...(q.expect.facing !== undefined ? { facing: q.expect.facing } : {}), ...(q.expect.pick ? { pick: q.expect.pick } : {}) });
    const replay = all.slice(0, i).map((q: any) => ({ quest: q.id, choice: correct(q) }));
    // B4R4 item 6: the world lists the empty places; the scene draws each with lampPlace at its own zoom
    const outline = (dark: boolean, count: number) => templeWorld(replay, { quest: 's6.1', choice: { count } }, undefined, { dark }).places.flatMap(p => lampPlace(p.x, p.z, 1 / 5, dark));
    assert.equal(outline(false, 0).length, 40); assert.ok(outline(false, 0).every(b => b[6] === 'gold@-2' && b[1] === .45 && b[4] === .06));
    assert.equal(outline(true, 0).length, 40); assert.ok(outline(true, 0).every(b => b[6] === 'gold@-3'));
    assert.equal(outline(true, 5).length, 20, 'an outline goes as its stand arrives'); assert.equal(outline(true, 10).length, 0);
    assert.match(read('src/games/scene.ts'), /for \(const pl of this\.temple\.places\) structure\.push\(\.\.\.lampPlace\(pl\.x, pl\.z, 1 \/ Math\.max\(\.5, this\.rig\.zoom\), this\.hooks\.dark\(\)\)\);/);
    assert.match(read('src/games/scene.ts'), /templeWorld\(this\.replay, this\.current, this\.mo, \{ dark: this\.hooks\.dark\(\), near \}\)/);
});
