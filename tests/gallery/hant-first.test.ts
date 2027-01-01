// The pages that do not wait for the conversion table carry a small one of their own words (scripts/lib/hant-first.mjs).
// It stays small, holds every word the page's markup names, and no other page gets it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FIRST_PAGES, firstTableScript, firstWords } from '../../scripts/lib/hant-first.mjs';
import { galleryShell, transformGalleryHtml } from '../../scripts/lib/vite-gallery-surface.mjs';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

for (const file of FIRST_PAGES) {
  const html = transformGalleryHtml(read(file), file);

  test(`${file}: its small table is under 2 KB and holds the words of its markup`, () => {
    assert.ok(Buffer.byteLength(firstTableScript(html)) < 2048, `${Buffer.byteLength(firstTableScript(html))} bytes`);
    const words = firstWords(html) as Record<string, string>;
    for (const m of (galleryShell(file) + read(file)).matchAll(/data-(?:aria-)?zh(?:-narrow|-text)?="([^"]*)"/g)) {
      assert.ok(words[m[1]!] !== undefined, `${file}: ${m[1]} is not in the small table`);
    }
    assert.equal(words['首页'], '首頁');
  });

  test(`${file}: the whole table is not waited for`, () => {
    assert.ok(html.includes('window.__zhHant={partial:1'));
    assert.ok(!html.includes('fetchpriority="high" src="/data/zh-hant.js"'));
  });
}

test('every other page still has the whole table before its first module', () => {
  const html = transformGalleryHtml(read('home.html'), 'home.html');
  assert.ok(html.includes('fetchpriority="high" src="/data/zh-hant.js"'));
  assert.ok(!html.includes('partial:1'));
});
