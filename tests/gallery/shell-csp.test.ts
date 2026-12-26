import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { inlineScriptHashes, pageCsp, inlineEventAttributes, ignoredViolation } from '../../scripts/lib/shell-csp.mjs';

test('CSP hashes exact inline block bytes, with no permission for inline handlers', () => {
  const code = '\n  window.ready = true;\n';
  const html = `<script>${code}</script><script src="/app.js"></script><img onload="ready()">`;
  const expected = `'sha256-${createHash('sha256').update(code).digest('base64')}'`;
  assert.deepEqual(inlineScriptHashes(html), [expected]);
  const csp = pageCsp({ 'script-src': "'self' 'wasm-unsafe-eval'", 'img-src': "'self'" }, html);
  assert.ok(csp.includes(expected));
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-hashes/);
  assert.deepEqual(inlineEventAttributes(html), ['onload']);
  assert.deepEqual(inlineEventAttributes(`<script>element.onclick = function() {};</script><!-- <img onload=""> --><img>`), []);
});

test('only remote world images are exempted from CSP violations', () => {
  assert.equal(ignoredViolation('img-src', 'https://world.yahwehword.com/a.webp'), true);
  assert.equal(ignoredViolation('script-src-attr', 'inline'), false);
  assert.equal(ignoredViolation('connect-src', 'https://world.yahwehword.com/a.webp'), false);
  assert.equal(ignoredViolation('img-src', 'https://world.yahwehword.com.evil/a.webp'), false);
});

test('all generated root pages and offline markup contain no inline event handlers', () => {
  const root = new URL('../../', import.meta.url);
  for (const file of [...readdirSync(root).filter((f) => f.endsWith('.html')), 'src/pwa/offline.html']) {
    assert.deepEqual(inlineEventAttributes(readFileSync(new URL(file, root), 'utf8')), [], file);
  }
});
