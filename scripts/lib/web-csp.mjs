import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inlineScriptHashes, inlineEventAttributes } from './shell-csp.mjs';

// default denies unlisted resources. Scripts are local modules, exact first-paint/navigation
// blocks and WASM decoders. Worker and connect allow local files and blob workers/textures.
// Inline styles position labels and set themes. Fonts and manifests are bundled. Images
// include data icons and blob textures. Media is local video/audio or a generated blob.
// No document forms (feedback uses fetch), framing or plugins. Only local base URLs.
export function writeWebCsp(dir, surface) {
  const hashes = new Set();
  for (const file of readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.html'))) {
    const html = readFileSync(join(dir, file), 'utf8');
    if (inlineEventAttributes(html).length) throw Error('Inline handler in ' + file);
    for (const hash of inlineScriptHashes(html)) hashes.add(hash);
  }
  const path = join(dir, '_headers');
  let headers = readFileSync(path, 'utf8').replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' " + [...hashes].sort().join(' '));
  if (surface === 'full') headers = headers.replace("img-src 'self'", "img-src 'self' https://yahwehs-scenes.netlify.app");
  if (headers.length > 4096) throw Error('Unexpected number of distinct inline scripts');
  writeFileSync(path, headers);
}
