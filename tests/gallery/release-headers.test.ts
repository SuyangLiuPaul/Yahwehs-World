import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as dist from '../../scripts/lib/dist-server.mjs';

test('local header simulation applies _headers to share pages', () => {
  const rules = dist.parseHeadersFile(readFileSync('public/_headers','utf8'));
  assert.match(dist.headersFor(rules, '/p/genesis-1-1')['content-security-policy'], /default-src 'none'/);
});
test('release fails if even one shared page omits or weakens the built CSP', async () => {
  const { verifyHeaders } = await import('../../scripts/verify-release-headers.mjs');
  const headers = dist.headersFor(dist.parseHeadersFile(readFileSync('public/_headers','utf8')), '/');
  const mock = (value: string | null) => async (url: URL) => {
    const h = new Headers(headers);
    if (url.pathname.startsWith('/p/')) {
      if (value) h.set('content-security-policy', value);
      else h.delete('content-security-policy');
    }
    return new Response('ok', { headers: h });
  };
  for (const value of [null, "default-src *"]) await assert.rejects(verifyHeaders('test.invalid', 'public', true, mock(value)), /content-security-policy/);
  await verifyHeaders('test.invalid', 'public', true, mock(headers['content-security-policy']));
});

test('a redirect to the home page cannot stand in for a protected shared link', async () => {
  const { verifyHeaders } = await import('../../scripts/verify-release-headers.mjs');
  const headers = dist.headersFor(dist.parseHeadersFile(readFileSync('public/_headers','utf8')), '/');
  const redirected = async (url: URL) => {
    const response = new Response('', { headers });
    return Object.defineProperty(response, 'url', { value: url.pathname.startsWith('/p/') ? url.origin + '/' : url.href.replace(/\.html$/, '/') });
  };
  await assert.rejects(verifyHeaders('test.invalid', 'public', true, redirected), /Unexpected response for \/p\//);
});

test('release checks the current build before upload and invokes the header check on every supported Node', () => {
  const script = readFileSync('tools/release_web.sh', 'utf8');
  const beforeUpload = script.slice(script.indexOf('VITE_DISPLAY_VERSION="$DISPLAY_VERSION" npm run build'), script.lastIndexOf('deploy_sites "'));
  for (const check of ['web-csp', 'capture-build']) assert.ok(beforeUpload.includes('tests/gallery/' + check + '.test.ts'));
  assert.doesNotMatch(readFileSync('scripts/verify-release-headers.mjs', 'utf8'), /import\.meta\.main/);
});
