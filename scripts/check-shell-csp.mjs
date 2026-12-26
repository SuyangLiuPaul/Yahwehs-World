#!/usr/bin/env node
// Load every walk page of dist-shell under the native app's own content-security policy (src-tauri/tauri.conf.json)
// and fail if one does not finish loading or the policy blocks anything. A plain browser has no CSP, so the walks
// passed every web check while build 6 failed on the iPhone: GLTFLoader fetches its textures from blob: URLs
// (connect-src) and the mesh decoder compiles WebAssembly (script-src 'wasm-unsafe-eval').
// Run after `npm run app:dist`: node scripts/check-shell-csp.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { pageCsp, inlineEventAttributes } from './lib/shell-csp.mjs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist-shell');
const conf = JSON.parse(await readFile(join(ROOT, 'src-tauri/tauri.conf.json'), 'utf8'));
// Hash the exact inline script text of each served page, matching Tauri's per-page policy.
const pages = (process.argv.find((arg, i) => i > 1 && !arg.startsWith('--'))
  ?? readdirSync(DIST).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).join(',')).split(',');
let bad = 0;
for (const name of pages) {
  const html = await readFile(join(DIST, `${name}.html`), 'utf8');
  const handlers = inlineEventAttributes(html);
  if (handlers.length) { console.error(`FAIL ${name}: inline event attributes ${handlers.join(', ')}`); bad++; }
}
if (process.argv.includes('--static')) { console.log(`Static CSP scan: ${pages.length} pages, ${bad} failures (browser not run)`); process.exit(bad ? 1 : 0); }
if (bad) process.exit(1);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm',
  '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '');
  const file = join(DIST, path || 'index.html');
  if (!file.startsWith(DIST) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  const content = await readFile(file);
  const csp = pageCsp(conf.app.security.csp, extname(file) === '.html' ? content.toString() : '');
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Content-Security-Policy': csp });
  res.end(content);
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const name of pages) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const blocked = [];
    await page.addInitScript(() => {
      (window).__shellCspViolations = [];
      document.addEventListener('securitypolicyviolation', (event) => {
        if (event.effectiveDirective === 'img-src' && /^https:\/\/world\.yahwehword\.com(?:\/|$)/.test(event.blockedURI)) return;
        window.__shellCspViolations.push(`${event.effectiveDirective}: ${event.blockedURI}`);
      });
    });
    page.on('pageerror', (e) => blocked.push(`pageerror ${String(e).slice(0, 160)}`));
    await page.goto(`${base}/${name}.html`);
    let state = '';
    for (let i = 0; i < 120; i++) {
      await page.waitForTimeout(1000);
      state = await page.evaluate(() => document.getElementById('loading')?.className ?? 'none');
      if (/done|failed/.test(state) || (state === 'none' && i > 3)) break;
    }
    blocked.push(...await page.evaluate(() => window.__shellCspViolations));
    const ok = (/done/.test(state) || state === 'none') && !/failed/.test(state) && blocked.length === 0;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}  loading="${state}"${blocked.length ? `\n     ${blocked.slice(0, 4).join('\n     ')}` : ''}`);
    await page.close();
  }
} finally { await browser.close(); server.close(); }
process.exit(bad ? 1 : 0);
