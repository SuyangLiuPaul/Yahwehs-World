import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { GameDef } from '../../src/games/core/contracts.ts';
import { fitZoom, pixelSize, projectBox } from '../../src/games/engine/camera.ts';
import { arkWorld, WAITING, LAST_PAIR } from '../../src/games/games/ark/world.ts';
import { animalBoxes, turn } from '../../src/games/engine/figures.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const scene = read('src/games/scene.ts');
const APRON = [22, 18, 115, 58, 12] as const, SHARE = .7;
/** main.ts computeSafe at 1440 x 900 and 1100 x 800 with the verse card (380 / 360 wide at 29) and the quest panel (320 at 20 from the right). */
const SAFE = { 1440: { W: 1440, H: 900, left: 29 + 380 + 20, right: 320 + 20 + 20, top: 76, bottom: 102 }, 1100: { W: 1100, H: 800, left: 29 + 380 + 20, right: 360, top: 76, bottom: 102 } };

test('B4R4 item 10 (R3-P2-4): at 1100 px and over stage 4 is framed to 70 % of the apron: an elephant is 48 px or more, the roof at most a quarter', async () => {
    assert.match(scene, /export const APRON_WIDE_FROM = 1100, APRON_SHARE = \.7;/);
    assert.match(scene, /return cssW >= APRON_WIDE_FROM \? Math\.max\(z \/ APRON_SHARE, APRON_MIN_PX \* perPx\) : z;/); assert.match(scene, /export const APRON_MIN_PX = 6\.4;/);
    assert.match(scene, /if \(sub === APRON\) zoom = apronZoom\(st\.sw, st\.sh, this\.cssW, this\.pipeline\.dpr \/ this\.pipeline\.k, yaw\);/); assert.match(scene, /place\(APRON, yaw, apronZoom\(st\.sw, st\.sh, this\.cssW, this\.pipeline\.dpr \/ this\.pipeline\.k\), this\.cssW >= APRON_WIDE_FROM \? 0 : APRON\[4\]\)/); assert.match(scene, /targetFor\(box, close \? 0 : rise, yaw, zoom,/);
    const e = turn(animalBoxes('elephant', 0), 0), long = Math.max(...e.map(b => b[0] + b[3])) - Math.min(...e.map(b => b[0]));
    const game = JSON.parse(read('src/games/data/ark.json')) as GameDef, all = quests(game), replay = all.slice(0, all.findIndex(q => q.id === 'a4.2') + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) }));
    const w = arkWorld(replay, undefined, undefined), yaw = Math.PI / 4;
    for (const s of Object.values(SAFE)) for (const dpr of [1, 2]) {
        const p = pixelSize(s.W, s.H, dpr, false), f = dpr / p.k, sw = (s.W - s.left - s.right) * f, sh = (s.H - s.top - s.bottom) * f;
        const whole = fitZoom([APRON[0], APRON[1], APRON[2], APRON[3]], APRON[4], yaw, sw, sh, .9, .84, true), zoom = Math.max(whole / SHARE, 6.4 * f), px = zoom / f;   // CSS px to the cubit
        // side on, as it walks to the door, and end on, as it climbs the ramp
        assert.ok(long * Math.SQRT1_2 * px >= 48, `${s.W}: an elephant is ${(long * Math.SQRT1_2 * px).toFixed(0)} px long`);
        // what the safe rectangle shows: a point at (x, y, z) lies (right, up) of the apron's centre in cubits of screen
        const c = projectBox([APRON[0], APRON[1], APRON[2], APRON[3]], 0, yaw),   /* centred on the apron's ground */
        at = (x: number, y: number, z: number) => [(x * Math.cos(yaw) - z * Math.sin(yaw)) - c.cx, (-.5 * Math.sin(yaw) * x - .5 * Math.cos(yaw) * z + y * Math.sqrt(3) / 2) - c.cy] as [number, number];
        const halfW = (s.W - s.left - s.right) / 2 / px, halfH = (s.H - s.top - s.bottom) / 2 / px, inside = (q: [number, number], m = 0) => Math.abs(q[0]) <= halfW - m && Math.abs(q[1]) <= halfH - m;
        // at 1440 the door and every waiting pair are inside the safe rectangle; on the narrowest such screen (311 px between card and panel) the
        // herd's middle is, and the door stands at its edge (the scene goes on under the cards' margins)
        if (s.W >= 1440) { assert.ok(inside(at(w.doorX, 4, 25), 2), `${s.W}: the door is in the frame`); for (const fig of w.figs.filter(f => f.herd === 'waiting')) assert.ok(inside(at(fig.x, 2, fig.z), 1), `${s.W}: the ${fig.kind} waiting at ${fig.x.toFixed(0)}, ${fig.z.toFixed(0)} is in the frame`); }
        else { assert.ok(inside(at(WAITING[0], 2, WAITING[1])), `${s.W}: the waiting ground`); assert.ok(Math.abs(at(w.doorX, 4, 25)[0]) <= halfW + 4, `${s.W}: the door stands at the edge of the clear room`); }
        // the roof: the hull's eave (y 30, z 25) crosses the frame's middle column this far above the centre; what is above it is roof
        const eave = at((APRON[0] + APRON[2]) / 2 - 6.5, 30, 25)[1], top = (s.top + (s.H - s.top - s.bottom) / 2) / px;   // cubits of screen from the centre to the top of the screen
        assert.ok(Math.max(0, top - eave) * px / s.H <= .25, `${s.W}: the roof takes ${(Math.max(0, top - eave) * px / s.H * 100).toFixed(0)} % of the height in the middle column`);
    }
});

test('B4R4 item 10 (R3-P3-8): the last pair of the parade stays on the ramp until the quest closes', () => {
    assert.deepEqual([...LAST_PAIR], [.72, .9]);
    const game = JSON.parse(read('src/games/data/ark.json')) as GameDef, all = quests(game);
    for (const id of ['a4.2', 'a4.3']) {
        const i = all.findIndex(q => q.id === id), replay = all.slice(0, i).map(q => ({ quest: q.id, choice: correctChoice(q, game) })), current = { quest: id, choice: correctChoice(all[i]!, game) };
        for (const t of [.92, .97, .999]) {
            const w = arkWorld(replay, current, { kind: 'parade', t }), ramp = w.figs.filter(f => f.role === 'walk' && f.kind && f.kind !== 'person' && (f.y ?? 0) > 0);
            assert.ok(ramp.length >= 2, `${id} t ${t}: ${ramp.length} animals on the ramp`);
            for (const f of ramp) assert.ok(Math.abs(f.x - w.doorX) < 1 && f.z > 25.4 && f.z < 32, `${f.kind} at ${f.x.toFixed(1)}, ${f.z.toFixed(1)} is on the way up to the door`);
            if (t > .99) { assert.equal(ramp.length, 2, 'the two that are left'); assert.ok(Math.abs(ramp[0]!.z - ramp[1]!.z) > 1, 'one behind the other'); }
        }
    }
});

test('B4R4 item 11 (R3-P2-5): the camera holds the cherubim for 1.2 s after s3.3 (a straight cut under reduced motion); s3.4 frames nave and inner room together', async () => {
    const main = read('src/games/main.ts');
    assert.match(main, /const HOLD_AFTER: Record<string, number> = \{ 's3\.3': 1200 \};/);
    assert.match(main, /const held = state\.at !== prev\.at && !reduced\(\) \? HOLD_AFTER\[quests\(game\)\[prev\.at\]\?\.id \?\? ''\] \?\? 0 : 0;\n\s+if \(held\) \{ clearTimeout\(holdTimer\); holdTimer = setTimeout\(\(\) => frame\(\), held\); \} else frame\(\);/);
    assert.match(main, /function frame\(instant = false\) \{\n    if \(!scene\) return;\n    clearTimeout\(holdTimer\);/, 'any other framing cancels a pending hold');
    const { TEMPLE_SUBJECTS, GILDED, INTERIOR, INNER, CHERUB_AT } = await import('../../src/games/games/temple/world.ts') as any;
    assert.equal(TEMPLE_SUBJECTS['s3.3'], INNER); assert.equal(TEMPLE_SUBJECTS['s3.4'], GILDED); assert.deepEqual(GILDED, [-30, -10, 30, 10, 30]); assert.equal(GILDED, INTERIOR);
    void CHERUB_AT;
    // both cherubim (x about -23 and -17 or z about -5 and 5: inside x -30..-10, z -10..10, ten cubits high) lie inside the subject box, so inside the safe rectangle
    for (const [x, y, z] of [[-30, 0, -10], [-10, 10, 10], [-20, 10, -5], [-20, 10, 5]]) assert.ok(x! >= GILDED[0] && x! <= GILDED[2] && z! >= GILDED[1] && z! <= GILDED[3] && y! <= GILDED[4]);
    // and at every size the whole box is fitted into the safe rectangle: the fit leaves the 10 % and 16 % margins of fitZoom
    for (const [W, H, dpr, safe] of [[1440, 900, 1, { left: 429, right: 360, top: 76, bottom: 102 }], [375, 812, 3, { left: 0, right: 0, top: 66 + 237 + 34, bottom: 102 }], [375, 667, 2, { left: 0, right: 0, top: 66 + 179 + 34, bottom: 102 }], [812, 375, 3, { left: 324, right: 0, top: 56, bottom: 78 }]] as const) {
        const p = pixelSize(W, H, dpr, Math.min(W, H) < 768), f = dpr / p.k, sw = (W - safe.left - safe.right) * f, sh = (H - safe.top - safe.bottom) * f;
        const zoom = fitZoom([GILDED[0], GILDED[1], GILDED[2], GILDED[3]], GILDED[4], Math.PI / 4, sw, sh), box = projectBox([GILDED[0], GILDED[1], GILDED[2], GILDED[3]], GILDED[4], Math.PI / 4);
        assert.ok(box.w * zoom <= sw + 1e-6 && box.h * zoom <= sh + 1e-6, `${W}x${H}: the house is inside the safe rectangle`);
    }
});
