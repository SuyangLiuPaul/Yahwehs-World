// The walk pages' loading screen (written by scripts/build-shell.mjs) reads in all four languages: the tabernacle's
// line had no Russian, so a Russian reader got a blank line under the wordmark (2026-11-25 store-shot review).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WALKS } from '../../src/gallery/walks.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
// Church rules: the name is Yahweh / 雅伟 / Яхве, and the testaments are the Hebrew / Greek Bible.
const BANNED = /\bLORD\b|耶和华|耶和華|上帝|Господь|旧约|新约|舊約|新約/;

test('every walk page\'s loading screen has en / 简体 / 繁體 / ru on each line, and keeps the church rules', () => {
  for (const w of WALKS) {
    const html = readFileSync(join(root, `${w.id}.html`), 'utf8');
    const loading = html.slice(html.indexOf('<div id="loading"'), html.indexOf('</div>\n  </div>', html.indexOf('<div id="loading"')));
    const lines = [...loading.matchAll(/<(p|button)[^>]*class="tri"[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2]!);
    assert.ok(lines.length >= 4, `${w.id}: title, loading line, error and retry`);
    for (const l of lines) {
      for (const c of ['l-en', 'l-hans', 'l-hant', 'l-ru']) {
        assert.match(l, new RegExp(`<i class="${c}">[^<]+</i>`), `${w.id}: "${l.slice(0, 60)}" has ${c}`);
      }
      assert.doesNotMatch(l, BANNED, `${w.id}: "${l}"`);
    }
  }
});

test('all eight walk entries have visible artwork, real progress, capture suppression and no card placeholders', () => {
  for (const id of ['tabernacle', 'temple', 'palace', 'ark', 'nehemiah', 'jericho', 'sinai', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'ezekiel', 'herod', 'new-jerusalem']) {
    const html = readFileSync(join(root, `${id}.html`), 'utf8');
    const loading = html.slice(html.indexOf('<div id="loading"'), html.indexOf('<noscript>'));
    assert.match(loading, /<progress id="loading-progress" max="1" value="0" aria-labelledby="loading-text">/, id);
    assert.doesNotMatch(loading, /class="ld-cards"|class="ld-lines"|\sonload=/, id);
    assert.match(loading, new RegExp(`src="/(?:walks/${id}\\.webp|loading-globe-sm\\.svg)"`), id);
    assert.match(html, /data-capture-loading/, id);
    assert.match(html, /prefers-reduced-motion:reduce/, id);
  }
});
