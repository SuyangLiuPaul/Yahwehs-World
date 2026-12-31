// The app carries every picture: it must never fetch one (owner, 2026-12-28).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fullPictureHost } from '../../src/config/site.ts';
import { SHELL_EXCLUDE, shellHtml } from '../../scripts/lib/vite-shell-target.mjs';

test('the shell never fetches a full picture', () => {
  // the address is on the app's own origin, whatever a stray override says
  assert.equal(fullPictureHost({ VITE_TARGET: 'shell', VITE_SCENES_HOST: 'https://cdn.example' }), '');
  // the files behind that address are copied into the bundle
  assert.ok(!SHELL_EXCLUDE.some((x: string) => 'pictures/full/a.webp'.startsWith(x)), 'pictures/full is excluded from the bundle');
  // and the app's content-security policy would refuse a remote picture anyway
  const csp = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8')).app.security.csp;
  assert.doesNotMatch(csp['img-src'], /https?:/);
  // the pack manifest says they are carried, so no download is ever offered
  assert.match(readFileSync('scripts/shell-dist.mjs', 'utf8'), /pack\('full', true,/);
});

test('the shell page cannot be zoomed like a website, except in the picture viewer', () => {
  const html = shellHtml('<html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body></body></html>');
  assert.match(html, /viewport-fit=cover, maximum-scale=1, user-scalable=no"/);
  assert.match(html, /data-shell-style/);
  assert.equal(shellHtml(html).split('user-scalable=no').length, 2, 'applied once');
  assert.match(readFileSync('src/shell/boot.ts', 'utf8'), /dialog\.gx-fs/);
});
