import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('only plain slugs and numeric counts reach paths and tiles', async () => {
  const { checkedId, count, journeyHref } = await import('../../src/imported.ts');
  for (const id of ['../other', '" autofocus', '<b>', 'a&b', 1, '', 'x'.repeat(81)]) assert.throws(() => checkedId(id));
  for (const n of [-1, '1', 1.2, '<b>', NaN]) assert.throws(() => count(n));
  assert.equal(journeyHref('paul-1'), '/#journey=paul-1');
  const data = JSON.parse(readFileSync('public/data/gallery/index.json','utf8'));
  data.books.forEach(count);
  for (const [id] of data.ev) checkedId(id);
  assert.match(readFileSync('scripts/lib/vite-gallery-surface.mjs','utf8'), /checkedId\(id\)/);
});
test('imported markup stays literal in badges, routes, references and plan chips', async () => {
  const { textElement } = await import('../../src/imported.ts');
  const literal = '<b>" & hello</b>';
  const doc = { createElement: () => ({ textContent: '', innerHTML: '' }) };
  const element = textElement('span', literal, '', doc);
  assert.equal(element.textContent, literal);
  assert.equal(element.innerHTML, '');
  assert.doesNotMatch(readFileSync('src/main.ts','utf8'), /\$\('p-meta'\)\.innerHTML/);
  assert.doesNotMatch(readFileSync('src/site-shell.ts','utf8'), /innerHTML = journeys/);
  assert.doesNotMatch(readFileSync('src/scenes-gallery.ts','utf8'), /\$\{refStr\}/);
  assert.match(readFileSync('src/plan.ts','utf8'), /escapeHtml\(note\)/);
});
