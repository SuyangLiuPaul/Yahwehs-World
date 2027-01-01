import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// B4R4 item 14 (R3-P2-8): Home on a phone was 13,285 px long (three collections laid out in full). Each game's shelf is one row that scrolls sideways.
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R4 item 14: collections live inside their game, with the reusable compact shelf still available', () => {
    const css = read('src/games/ui/collection.css'), ts = read('src/games/ui/collection.ts'), home = read('src/gallery/home.ts');
    const phone = css.slice(css.lastIndexOf('@media(max-width:767px){'));
    assert.match(phone, /\.g-collection\.g-collection--row \.g-collection-grid\{display:flex;[^}]*overflow-x:auto;[^}]*scroll-snap-type:x mandatory/);
    assert.match(phone, /\.g-collection\.g-collection--row \.g-collection-card\{display:flex;flex-direction:column;flex:0 0 220px;width:220px;[^}]*scroll-snap-align:start/);
    assert.match(css, /\.g-collection-grid>\.g-collection-card\{align-self:stretch;height:auto\}/, 'cards of one grid row take the tallest card\'s height');
    assert.match(css, /\.g-collection-all-open\{[^}]*min-height:44px/, 'the heading is a 44 px target');
    assert.doesNotMatch(home, /collectionShelf|games\/data|games\/ui/);
    assert.match(read('src/games/main.ts'), /collectionTitle\(\).*openShelf\(\)/);
    assert.match(read('src/games/main.ts'), /sheetShelf = collectionShelf\(game, state.progress, \{ reduced, cards \}\)/);
    assert.doesNotMatch(read('src/games/main.ts'), /row: true/, 'the game\'s own sheet and stage card keep their layouts');
    assert.match(ts, /if \(options\.row\) \{[\s\S]*root\.classList\.add\('g-collection--row'\)[\s\S]*collectionShelf\(game, progress, \{ reduced: options\.reduced, cards: options\.cards \}\)/, 'the heading opens the same shelf, whole, without the row');
    assert.match(ts, /dispose\(\) \{ disposed = true; closeDialog\?\.\(\); allOff\?\.\(\);/);
    const check = read('scripts/check-home-collection.mjs');
    for (const piece of ['scrollHeight > 2 * innerHeight', 'differ in height', 'g-collection-card', 'g-shelf-sheet', 'chroma over 40']) assert.ok(check.includes(piece), piece);
});

test('B4R4 item 16 (R3-P3-5): an Explore game tile shows the pixel game it opens: its own still, not the walk\'s plate', async () => {
    const { GAMES } = await import('../../src/gallery/games.ts');
    const { existsSync, statSync } = await import('node:fs');
    for (const g of GAMES) {
        assert.equal(g.still, `/games/${g.id}.webp`);
        const file = new URL(`../../public${g.still}`, import.meta.url); assert.ok(existsSync(file), g.still);
        const bytes = readFileSync(file); assert.equal(bytes.subarray(0, 4).toString('latin1'), 'RIFF'); assert.equal(bytes.subarray(8, 16).toString('latin1'), 'WEBPVP8L', 'lossless: pixel art keeps its texels');
        // VP8L header: 14 bits of width - 1, 14 bits of height - 1
        const bits = bytes.readUInt32LE(21), w = (bits & 0x3fff) + 1, h = ((bits >> 14) & 0x3fff) + 1; assert.deepEqual([w, h], [960, 540]);
        assert.ok(statSync(file).size < 48 * 1024, `${g.id}: ${statSync(file).size} bytes`);
        // the shell's loading overlay for the game shows the same still
        assert.ok(readFileSync(new URL('../../home.html', import.meta.url), 'utf8').includes(`"still":"${g.still}"`) || readFileSync(new URL('../../index.html', import.meta.url), 'utf8').includes(`"still":"${g.still}"`), 'the shell was rebuilt (npm run shell)');
    }
});
