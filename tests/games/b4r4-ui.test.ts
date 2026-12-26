import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) as [number, number, number]; return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a: string, b: string) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]; return (hi + .05) / (lo + .05); };

test('B4R4 item 15 (R3-P2-9): a Learn row\'s icon takes the row\'s text colour; ink on the sheet is 3 : 1 or more in every theme', () => {
    const css = read('src/games/game.css'), tokens = read('src/games/g-tokens.css');
    assert.match(css, /\.g-sheet a\.g-link \.ico\{width:20px;height:20px;color:currentColor\}/);
    assert.match(css, /\.g-sheet a\.g-link\{[^}]*color:var\(--g-ink\)/);
    assert.match(css, /\.g-sheet\{[^}]*background:var\(--g-cream\)/);
    const blocks = tokens.split('}').filter(b => /--g-ink:/.test(b) || /--g-cream:/.test(b));
    assert.ok(blocks.length >= 2, 'light and dark token sets');
    let ink = '', cream = '', n = 0;
    for (const b of blocks) { ink = /--g-ink:(#[0-9a-f]{6})/.exec(b)?.[1] ?? ink; cream = /--g-cream:(#[0-9a-f]{6})/.exec(b)?.[1] ?? cream; assert.ok(contrast(ink, cream) >= 3, `${ink} on ${cream}: ${contrast(ink, cream).toFixed(1)}`); n++; }
    assert.ok(n >= 2);
});

test('B4R4 item 16 (R3-P3-4): the sound credits list what ships, in the screen\'s language', async () => {
    const { soundCredits } = await import('../../src/games/ui/credits.ts');
    const { existsSync } = await import('node:fs');
    const rows = JSON.parse(read('public/games/sound/SOURCES.json')).sounds as { id: string; status: string; author?: string; licence?: string; file: string }[];
    const en = soundCredits(rows, (e) => e), zh = soundCredits(rows, (_e, z) => z), ru = soundCredits(rows, (_e, _z, r) => r);
    for (const r of rows) {
        const file = existsSync(new URL(`../../public/games/sound/${r.file}`, import.meta.url));
        assert.equal(r.status === 'shipped', file, `${r.id}: a row is shipped exactly when its file is in the build`);
        if (['sheep', 'ox', 'camel', 'elephant', 'dove', 'raven'].includes(r.id)) for (const line of [en, zh, ru]) assert.equal(line.includes(r.author || '\u0000'), r.status === 'shipped', `${r.id} is credited exactly when it ships`);
    }
    assert.doesNotMatch(en, /\box\b|camel/); assert.match(en, /^Recordings from Wikimedia Commons: sheep \(Eviatar Bach, CC0\), /); assert.match(en, /The other 8 sounds are original\.$/);
    assert.doesNotMatch(zh, /[A-Za-z]{3,} sound|Raven|Public domain|sheep|dove/, 'no English phrase on a Chinese screen (names of people and of the licence apart)');
    assert.match(zh, /乌鸦（National Park Service，公有领域）。其余/); assert.match(zh, /其余 8 个音效为原创。$/);
    assert.match(ru, /ворон \(National Park Service, общественное достояние\)/); assert.doesNotMatch(ru, /Raven sound|Public domain/);
    const main = read('src/games/main.ts');
    assert.doesNotMatch(main, /the other eleven|Raven sound|r\.credit \|\|/, 'no fixed English line is left in Settings');
});

test('B4R4 item 16 (R3-P3-6): ark 15: the leaf at the dove\'s beak is two tile texels across and clear of her head', async () => {
    const { authoredScene, LEAF_TEXELS, TILE_TEXEL } = await import('../../src/games/engine/diorama-scenes.ts');
    const { fitZoom } = await import('../../src/games/engine/camera.ts');
    const { render } = await import('./soft-render.ts');
    const sc = authoredScene('ark', 'a6.2')!, leaf = sc.boxes.filter(b => b[6] === 'leaf');
    assert.equal(leaf.length, 1); assert.equal(LEAF_TEXELS, 2);
    assert.equal(fitZoom([-9, -9, 9, 9], 8, Math.PI / 4, 96, 72, .9, .9), 1 / TILE_TEXEL, 'the tile is fitted at three texels to the cubit');
    assert.ok(leaf[0]![3] * Math.SQRT2 / TILE_TEXEL >= 2, `the leaf is ${(leaf[0]![3] * Math.SQRT2 / TILE_TEXEL).toFixed(1)} texels across on the tile`);
    const s = render(sc.boxes, { yaw: Math.PI / 4, zoom: 3, bg: [0, 0, 0] });
    let green = 0; for (let i = 0; i < s.w * s.h; i++) { const r = s.rgb[i * 3]!, g = s.rgb[i * 3 + 1]!, b = s.rgb[i * 3 + 2]!; if (g > r + 20 && g > b + 20) green++; }
    assert.ok(green >= 2, `${green} leaf texels are seen`);
});

test('B4R4 item 16 (R3-P3-1): from 768 px the final card and Next are one centred group 32 px apart; in landscape the first line clears the rod by 14 px', () => {
    const css = read('src/games/game.css');
    assert.match(css, /@media\(min-width:768px\) and \(min-height:481px\)\{\n\.g-final-wrap\{padding-bottom:calc\(var\(--sab\) \+ 40px\)\}\n\.g-final-next\{position:static;transform:none;flex:none;margin-top:32px;width:100%\}\n\}/);
    assert.match(css, /\.g-final-wrap\{[^}]*display:flex;flex-direction:column;align-items:center;justify-content:center\}/, 'the wrap centres the group');
    const pads = [...css.matchAll(/\.g-ui \.g-card\.g-final\{[^}]*?padding:(\d+)px/g)].map(m => Number(m[1]));
    assert.ok(pads.length >= 3 && pads.every(p => p >= 14), `padding-top of the final card: ${pads.join(', ')}`);
});
