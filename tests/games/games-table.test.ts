import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { GAMES } from '../../src/gallery/games.ts';
import { GAME_PAGES, galleryInput, isExcluded, transformGalleryHtml } from '../../scripts/lib/vite-gallery-surface.mjs';
import { reachableAssets } from '../../scripts/lib/pwa-build.mjs';
import { read } from './helpers.ts';
test('three game pages, table, shell entries, placeholder stills, walks and reader links agree', () => {
    assert.deepEqual(GAMES.map(g => g.id), GAME_PAGES.map((g: {
        id: string;
    }) => g.id));
    const inputs = galleryInput('.');
    for (const game of GAMES) {
        assert.equal(inputs[`game-${game.id}`], `game-${game.id}.html`);
        assert.ok(existsSync(`public${game.still}`));
        assert.ok(existsSync(game.walk.slice(1)));
        assert.match(game.read, /^\/bible.html#ref=/);
        const html = readFileSync(game.href.slice(1), 'utf8');
        assert.match(html, /id="game-home"[^>]+href="\/"/);
        assert.match(html, /id="loading-cancel"[^>]+href="\/"/);
        assert.match(html, /id="loading-progress"/);
        assert.equal(isExcluded(`data/games/${game.id}-cards.json`), false);
        assert.equal(read(`src/games/data/${game.id}.json`).id, game.id);
    }
});
test('game-only pages/assets are lazy on the web when a dist exists', { skip: !existsSync('dist-shell/index.html') }, () => { const assets = reachableAssets('dist-shell', ['/index.html', '/bible.html', '/scenes.html']); for (const file of assets.filter((p: string) => p.endsWith('.js')))
    assert.ok(!readFileSync(`dist-shell${file}`, 'utf8').includes('Game boot failed'), file); });
test('gallery transformation retains the full game document and executable entry', () => { for (const g of GAMES) {
    const html = transformGalleryHtml(readFileSync(g.href.slice(1), 'utf8'), g.href.slice(1));
    assert.match(html, /<!doctype html>/i);
    assert.match(html, /<html[^>]+data-game=/);
    assert.match(html, /<script type="module" src="\/src\/games\/(games\/(joseph|ruth|david|jonah|nehemiah|daniel|elijah|manna|esther|voyage|sower|samaritan|gideon|lost|rebekah|loaves|passover|builder)\/)?main.ts"/);
    assert.match(html, /<\/html>/);
} });
