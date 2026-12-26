// Every scene has a real one-line summary in English and Russian (World 1.0.0): none is a fragment of the title, and none is
// hidden by the scene page's `syncSummary()` rule (src/gallery/scenes-page.ts), whose word-containment test is copied below.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const index = read('public/data/gallery/index.json') as { ev: [string, number, number, number, string, string, string, number, string][] };
const sums = read('public/data/gallery/summaries.json') as { en: string[]; ru: string[] };

// faithful copy of norm / wordsIn / the title half of syncSummary (the passage heading is only known in the browser)
const norm = (x: string) => x.toLowerCase().replace(/[‘’“”'"]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
const wordsIn = (s: string, hay: string) => { const st = (x: string) => (x.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map((w) => w.slice(0, 4)); const a = st(s), b = new Set(st(hay)); return a.length > 0 && a.every((w) => b.has(w)); };
const hidden = (sum: string, title: string) => { const n = norm(sum); return !!n && (norm(title).includes(n) || wordsIn(sum, title)); };
const words = (s: string) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).length;

test('summaries line up with the scenes', () => {
  assert.equal(sums.en.length, index.ev.length);
  assert.equal(sums.ru.length, index.ev.length);
});

for (const [lang, list, titleAt] of [['en', () => sums.en, 5], ['ru', () => sums.ru, 8]] as const) {
  test(`every scene has a ${lang} summary of at least 8 words that the page does not hide`, () => {
    const bad: string[] = [];
    index.ev.forEach((row, i) => {
      const s = list()[i] ?? '';
      const title = String(row[titleAt] ?? '');
      if (words(s) < 8) bad.push(`${row[0]}: too short: ${s}`);
      else if (hidden(s, title)) bad.push(`${row[0]}: hidden by the title rule: ${s}`);
    });
    assert.deepEqual(bad, []);
  });
}
