import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { headersFor, parseHeadersFile } from './lib/dist-server.mjs';

// Netlify may serve /page.html as /page or /page/. A fallback to / is a failure.
const page = path => path.replace(/\/$/, '').replace(/\.html$/, '');

export async function verifyHeaders(host, dir, gallery, request = fetch) {
  const rules = parseHeadersFile(readFileSync(join(dir, '_headers'), 'utf8'));
  const paths = ['/', '/scenes.html', '/bible.html'];
  if (gallery) paths.push('/privacy.html', '/offline.html', '/p/genesis-1-1/');
  for (const path of paths) {
    const response = await request(new URL(path, 'https://' + host), { redirect: 'follow', signal: AbortSignal.timeout(15000) });
    await response.body?.cancel();
    const final = new URL(response.url || path, 'https://' + host);
    if (!response.ok || final.origin !== 'https://' + host || page(final.pathname) !== page(path)) {
      throw Error('Unexpected response for ' + path);
    }
    const expected = headersFor(rules, path);
    for (const name of ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'strict-transport-security', 'permissions-policy']) {
      if (!expected[name] || response.headers.get(name) !== expected[name]) throw Error(path + ' missing or changed ' + name);
    }
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await verifyHeaders(process.argv[2], 'dist', process.env.VITE_SURFACE !== 'full');
