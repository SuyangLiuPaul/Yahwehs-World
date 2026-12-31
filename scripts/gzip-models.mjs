#!/usr/bin/env node
// The models go out already compressed.
//
//   node scripts/gzip-models.mjs dist
//
// Netlify compresses text but not application/octet-stream, so every .glb was travelling raw: 14.1 MB of models
// across the site, about a fifth of it air (meshopt's output compresses well, it is not meant to be the last step).
// Each file under dist/models is replaced by its gzip bytes under the SAME name, and public/_headers tells the
// browser so with `Content-Encoding: gzip` on /models/*; the browser inflates before three.js ever sees it, so no
// loader changes and no second file. scripts/lib/dist-server.mjs reads the same _headers, so the test harness and
// the host behave alike. The service worker never caches /models (src/pwa/core.ts classifies it 'bypass'), which is
// what makes this safe: a cached decoded body served again with that header would be inflated twice.
import { appendFileSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const out = resolve(process.argv[2] ?? 'dist');
const root = resolve(out, 'models');
let files = 0, before = 0, after = 0;
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name);
    if (statSync(f).isDirectory()) { walk(f); continue; }
    if (!name.endsWith('.glb')) throw Error(`${f}: only .glb may live under dist/models — /models/* is served as gzip`);
    const raw = readFileSync(f);
    if (raw[0] === 0x1f && raw[1] === 0x8b) continue;            // already done (a second run)
    const gz = gzipSync(raw, { level: 9 });
    writeFileSync(f, gz);
    files++; before += raw.length; after += gz.length;
  }
};
walk(root);
// The rule goes in here, not in public/_headers: a build that never ran this step must not claim its models are gzip.
if (!readFileSync(join(out, '_headers'), 'utf8').includes('\n/models/*')) {
  appendFileSync(join(out, '_headers'), [
    '',
    '# The models were compressed above (scripts/gzip-models.mjs): the host does not compress application/octet-stream,',
    '# and a fifth of their bytes was air. The browser inflates them before three.js sees them. Everything under /models',
    "# is a .glb, and the service worker never caches it (src/pwa/core.ts classifies it 'bypass'), so nothing is ever",
    '# inflated twice. scripts/lib/dist-server.mjs reads this file, so the test harness serves them as the host does.',
    '/models/*',
    '  Content-Type: model/gltf-binary',
    '  Content-Encoding: gzip',
    '',
  ].join('\n'));
}
console.log(`[models] ${files} gzipped, ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
