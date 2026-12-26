import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inlineScriptHashes, inlineEventAttributes } from '../../scripts/lib/shell-csp.mjs';

for (const dir of (process.env.CSP_BUILDS || 'dist').split(',')) {
  test('built web CSP covers every inline script and no event attributes in ' + dir, {
    skip: !process.env.CSP_BUILDS && !existsSync(dir) && 'Build the web pages first',
  }, () => {
    const read = (file: string) => readFileSync(join(dir, file), 'utf8');
    const csp = read('_headers').split('Content-Security-Policy: ')[1]!.split('\n')[0]!;
    const scripts = csp.split('; ').find(s => s.startsWith('script-src ')) ?? '';
    assert.match(scripts, /^script-src 'self' 'wasm-unsafe-eval'( 'sha256-[A-Za-z0-9+/=]+')+$/);
    for (const rule of ["default-src 'none'", "worker-src 'self' blob:", "connect-src 'self' blob:", "form-action 'none'", "object-src 'none'", "frame-ancestors 'none'", "font-src 'self'"]) assert.ok(csp.split('; ').includes(rule), rule);
    const pages = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.html'));
    assert.ok(pages.includes('index.html'));
    assert.equal(csp.includes('https://yahwehs-scenes.netlify.app'), !pages.includes('offline.html'));
    for (const file of pages) {
      const html = read(file);
      assert.deepEqual(inlineEventAttributes(html), [], file);
      for (const hash of inlineScriptHashes(html)) assert.ok(scripts.includes(hash), file);
    }
  });
}
