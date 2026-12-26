import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bowPlace, pixelSize, BOW_SPAN, BOW_SPAN_MIN, BOW_SQUASH } from '../../src/games/engine/camera.ts';
import { cssRules } from './helpers.ts';
// B4R4 item 7 (R3-P1-6): the bow could not be seen in its own quest. It now stands inside the safe rectangle, over the ark.
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const scene = read('src/games/scene.ts'), main = read('src/games/main.ts'), pixel = read('src/games/engine/pixel.ts'), css = read('src/games/game.css');
/** The safe rectangle of main.ts computeSafe in CSS px, for a6.4 (the verse card, the quest panel, the action bar 90 px high) and for the finish. */
const short = (H: number) => Math.max(120, Math.min(.3 * H, H - 502));
const SAFE: [string, number, number, number, { left: number; top: number; right: number; bottom: number }][] = [
    ['a6.4 375x667', 375, 667, 2, { left: 0, right: 0, top: 66 + short(667) + 34, bottom: 90 + 12 }],
    ['a6.4 375x812', 375, 812, 3, { left: 0, right: 0, top: 66 + short(812) + 34, bottom: 90 + 12 }],
    ['a6.4 390x844', 390, 844, 3, { left: 0, right: 0, top: 66 + short(844) + 34, bottom: 90 + 12 }],
    ['a6.4 812x375', 812, 375, 3, { left: 324, right: 0, top: 56, bottom: 70 + 8 }],
    ['a6.4 1024x768', 1024, 768, 2, { left: 29 + 360 + 20, right: 320 + 20 + 20, top: 76, bottom: 90 + 12 }],
    ['a6.4 1440x900', 1440, 900, 1, { left: 29 + 380 + 20, right: 320 + 20 + 20, top: 76, bottom: 90 + 12 }],
    ['finish 375x667', 375, 667, 2, { left: 0, right: 0, top: 64, bottom: 280 }],
    ['finish 812x375', 812, 375, 3, { left: 0, right: 360 + 12 + 12, top: 56, bottom: 12 }],
    ['finish 1440x900', 1440, 900, 1, { left: 0, right: 0, top: 64, bottom: 300 }],
];

test('B4R4 item 7: the bow stands inside the safe rectangle: crown 24 px under its top, both feet inside, span 60 % of its width or more', () => {
    for (const [name, W, H, dpr, s] of SAFE) {
        const p = pixelSize(W, H, dpr, Math.min(W, H) < 768), f = dpr / p.k;
        for (const five of [false, true]) {
            const bands = five ? 5 : 14, safe = { left: s.left * f, top: s.top * f, width: (W - s.left - s.right) * f, height: (H - s.top - s.bottom) * f };
            const b = bowPlace(safe, bands, 24 * f), px = (v: number) => v / f;
            assert.ok(b.fits, `${name}: the bow fits`);
            assert.ok(Math.abs(px(b.crown) - (s.top + 24)) < 1e-6, `${name}: the crown is 24 px under the top of the safe rectangle`);
            assert.ok(px(b.foot) <= H - s.bottom + 1e-6, `${name}: the feet (row ${px(b.foot).toFixed(0)}) stand above ${H - s.bottom}`);
            assert.ok(px(b.left) >= s.left - 1e-6 && px(b.right) <= W - s.right + 1e-6, `${name}: both feet are inside (${px(b.left).toFixed(0)}..${px(b.right).toFixed(0)})`);
            assert.ok(b.span >= BOW_SPAN_MIN - 1e-9 && b.span <= BOW_SPAN + 1e-9, `${name}: the bow spans ${(b.span * 100).toFixed(0)} % of the safe width`);
            assert.ok(b.r > 0 && Math.abs(b.r + bands - b.outer) < 1e-9, 'the bands grow outward from the inner radius to the outer box');
            assert.ok(Math.abs(b.cy - b.crown - b.outer / BOW_SQUASH) < 1e-9 && Math.abs(b.cx - (safe.left + safe.width / 2)) < 1e-9, 'centred in the rectangle, the feet on the centre row');
        }
    }
    // on a portrait phone in a6.4 the short card leaves 300 px of scene
    for (const H of [667, 740, 812, 844]) { assert.ok(short(H) <= .3 * H + 1e-9); assert.ok(H - 102 - (66 + short(H) + 34) >= 300 - 1e-9, `${H}: ${H - 102 - (66 + short(H) + 34)} px of scene`); }
    assert.deepEqual([BOW_SPAN, BOW_SPAN_MIN, BOW_SQUASH], [.84, .6, 1.05]);
    // a rectangle too low for a 60 % bow says so (the layout check would fail there)
    assert.equal(bowPlace({ left: 0, top: 0, width: 400, height: 60 }, 14, 12).fits, false);
});

test('B4R4 item 7: the scene places the bow from its safe rectangle; the shader draws a half circle over sky and ground, behind what stands', () => {
    assert.match(scene, /return bowPlace\(\{ left: this\.safe\.left \* f, top: this\.safe\.top \* f, width: st\.sw, height: st\.sh \}, bands, BOW_GAP \* f, this\.arkOnScreen\(\)\);/);
    assert.match(scene, /\(u\.bow!\.value as T\.Vector3\)\.set\(b\.cx, b\.cy, b\.r\);/);
    assert.match(scene, /bowRect\(\) \{ const b = this\.bowPlaced\(\); if \(!b\) return undefined;/);
    assert.match(scene, /const row = b\.crown \+ \(b\.foot - b\.crown\) \* \.45;\n\s+this\.pipeline\.horizonOverride = row > hz \? Math\.min\(\.56, row \/ H\) : undefined;/);
    assert.doesNotMatch(scene, /\.set\(W \* \.5, peak \+ r, r\)/, 'no longer hung from the top of the screen');
    assert.match(pixel, /vec3 bowOn\(vec3 c,ivec2 px\)\{float fx=float\(px\.x\),fy=float\(px\.y\);if\(bow\.z<=0\.\|\|fy>bow\.y\)return c;/, 'nothing under the row of the feet');
    assert.match(pixel, /if\(night>\.5\)bc\*=vec3\(\.80,\.86,1\.\);/, 'night tint keeps the blue band visible');
    assert.match(pixel, /float foot=bow\.y-fy;if\(foot>6\.\|\|bayerAt\(px\)<foot\/6\.\)c=mix\(c,bc,night>\.5\?\.82:\.62\);/, 'six-row fade, 82% bow at night and 62% by day');
    assert.match(pixel, /vec3 backdrop\(ivec2 px\)\{return bowOn\(backdrop0\(px\),px\);\}/);
    assert.match(pixel, /if\(c==1\.\|\|c==4\.\)rgb=bowOn\(rgb,px\);\nrgb=rainOn\(rgb,px\);/, 'over ground and water only: the ark, trees, people and beasts stand before it');
    assert.equal(pixel.split('bowOn(').length - 1, 3);
});

test('B4R4 item 7: in the bow quest the card opens short on a portrait phone; the layout check asserts the bow in a6.4 and on the finish', () => {
    assert.match(main, /const BOW_QUEST = 'a6\.4';/); assert.match(main, /\$\{current\.id === BOW_QUEST \? ' g-card--short' : ''\}/);
    const phone = cssRules(css).filter(r => r.media === '@media(max-width:767px) and (orientation:portrait)');
    for (const sel of ['.g-card.g-card--short', '.g-card--taps.g-card--short:not(.rolled)']) assert.equal(phone.filter(r => r.selector === sel).at(-1)?.body, 'max-height:max(120px,min(30dvh,calc(100dvh - 502px)))', sel);
    assert.ok(css.lastIndexOf('.g-card--short') > css.indexOf('.g-card--taps:not(.rolled){max-height:none}'), 'after the rule that lets a tap card grow');
    const check = read('scripts/check-game-layout.mjs'), lib = read('scripts/lib/hitcheck.mjs');
    assert.match(check, /\[\[375, 667\], \[375, 812\], \[390, 844\], \[812, 375\], \[1024, 768\], \[1440, 900\]\]\.flatMap\(\(\[w, h\]\) => \['bow', 'bow-finish'\]\.map\(kind => \(\{ kind, w, h, games: \['ark'\] \}\)\)\)/);
    assert.match(check, /if \(row\.kind === 'bow' \|\| row\.kind === 'bow-finish' \|\| \(row\.kind === 'finish' && game === 'ark'\)\) bad\.push\(\.\.\.await bowReport\(page\)\);/);
    assert.match(check, /\['bows', 64\]/); assert.match(check, /row\.kind === 'bow' \? 'quest=a6\.4&moment=bow&t=\.999'/);
    assert.match(lib, /export async function bowReport\(page\)/); assert.match(lib, /if \(!b\) return \['no bow is shown'\];/);
    assert.match(lib, /\['top bar', '\.g-top > \*'\], \['verse card', '\.g-card'\], \['quest panel', '\.g-quests'\], \['action bar', '\.g-actions'\], \['finish card', '\.g-finish'\]/);
    assert.match(lib, /b\.right - b\.left < safeW \* \.6 - \.5/); assert.match(lib, /b\.top - x\.bottom < 23\.5/);
});

test('B4R4 item 7: the bow stands over the ark itself: centred on it, a tenth wider where the rectangle allows, feet on its middle row or lower', async () => {
    const { bowPlace, BOW_OVER, BOW_SQUASH, BOW_SPAN_MIN } = await import('../../src/games/engine/camera.ts');
    // 1024 x 768 in a6.4: a narrow, tall rectangle between the card and the quest panel; the ark stands in its middle (the bow hung far above it)
    const safe = { left: 108, top: 25, width: 70, height: 160 }, ark = { cx: 143, cy: 105, half: 33 }, b = bowPlace(safe, 14, 8, ark);
    assert.ok(b.fits); assert.equal(b.cx, 143); assert.equal(b.foot, 105, 'the feet stand on the ark\'s middle row');
    assert.ok(b.outer <= safe.width / 2 && b.outer >= ark.half, 'it spans the ark inside the rectangle');
    assert.ok(b.crown >= safe.top + 8 && b.left >= safe.left && b.right <= safe.left + safe.width);
    // a wide rectangle and a small ark: never under 60 % of the rectangle
    const wide = bowPlace({ left: 0, top: 0, width: 400, height: 300 }, 14, 8, { cx: 200, cy: 150, half: 40 });
    assert.equal(wide.outer, 400 * BOW_SPAN_MIN / 2); assert.equal(wide.foot, 150);
    // a low rectangle: the ark's middle row leaves no room for the crown, so the feet go lower, never past the foot of the rectangle
    const low = bowPlace({ left: 0, top: 0, width: 300, height: 130 }, 14, 8, { cx: 150, cy: 60, half: 100 });
    assert.ok(Math.abs(low.outer - 100 * BOW_OVER) < 1e-9); assert.ok(Math.abs(low.foot - (8 + low.outer / BOW_SQUASH)) < 1e-9); assert.ok(low.foot <= 130 && low.fits);
    // an ark off centre near the edge: the bow stays inside
    const edge = bowPlace({ left: 0, top: 0, width: 300, height: 300 }, 14, 8, { cx: 260, cy: 200, half: 100 });
    assert.ok(edge.right <= 300 + 1e-9 && edge.left >= 0);
});
