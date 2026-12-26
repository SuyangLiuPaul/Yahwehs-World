import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { titleFrame, pixelSize } from '../../src/games/engine/camera.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R2 item 3 (P2-2): the title shows the horizon at every size, and on phones and tablets the first-quest subject fills at least 45% of the safe width', () => {
    const G: Record<string, { isl: [number, number, number, number]; sub: number[] }> = {
        ark: { isl: [-220, -92, 220, 113], sub: [-90, 28, 30, 50, 6] }, tabernacle: { isl: [-84, -59, 84, 59], sub: [-20, -14, 20, 14, 5] }, temple: { isl: [-88, -78, 108, 78], sub: [-62, 28, 8, 72, 10] } };
    // viewport, dpr, top of the title card (CSS px), narrow?
    const V: [number, number, number, number, boolean][] = [[375, 812, 2, 528, true], [390, 844, 3, 560, true], [360, 740, 3, 470, true], [768, 1024, 1, 780, true], [820, 1180, 2, 930, true], [1440, 900, 1, 678, false], [1440, 900, 2, 678, false]];
    for (const [g, d] of Object.entries(G)) for (const [w, h, dpr, cardTop, narrow] of V) {
        const px = pixelSize(w, h, dpr, Math.min(w, h) < 768), f = dpr / px.k, W = px.w + 4, H = px.h + 4;
        const safe = { top: 64 * f, bottom: H - (h - cardTop + 12) * f, sw: w * f, sh: (cardTop - 12 - 64) * f, ex: 0 };
        const t = titleFrame([d.sub[0]!, d.sub[1]!, d.sub[2]!, d.sub[3]!], d.sub[4]!, Math.PI / 4, d.isl, { W, H }, safe);
        assert.ok(t, `${g} ${w}x${h}: a ladder zoom shows the horizon`);
        assert.ok(t.cover <= .5, `${g} ${w}x${h}@${dpr}: the island covers ${(t.cover * 100).toFixed(0)}% of the horizon row`);
        if (narrow) assert.ok(t.fill >= .45, `${g} ${w}x${h}@${dpr}: subject fills ${(t.fill * 100).toFixed(0)}% of the safe width`);
        assert.ok(t.cy + 6 <= safe.bottom, `${g} ${w}x${h}: the subject's centre is above the card`);
    }
    assert.match(read('src/games/main.ts'), /scene\.frame\(\{ quest: quests\(game\)\[0\]!\.id, instant, title: true \}\)/);
});

test('B4R2 item 3: on a landscape phone the title frames into the column left of its card, not the strip above it', () => {
    assert.match(read('src/games/main.ts'), /H < 481 && W > H && ui\.querySelector\('\.g-start'\) && docked\.left > 240\) return \{ left: 0, right: Math\.max\(0, W - docked\.left \+ 12\), top: 56, bottom: 12 \};/);
});
