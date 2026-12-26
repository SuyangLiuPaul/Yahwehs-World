import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (relative: string) => readFileSync(new URL(`../../${relative}`, import.meta.url), 'utf8');

test('native settings IPC can access the preloaded store without creating stores', () => {
  const { permissions } = JSON.parse(read('src-tauri/capabilities/default.json'));
  const store = permissions.filter((p: unknown) => typeof p === 'string' && p.startsWith('store:'));
  assert.deepEqual(store, ['store:allow-get-store', 'store:allow-get', 'store:allow-set', 'store:allow-delete', 'store:allow-save']);
  assert.match(read('src-tauri/src/lib.rs'), /app\.store\("yw-settings\.json"\)/);
  assert.match(read('src/platform/tauri.ts'), /storeModule\.getStore\('yw-settings\.json'\)/);
});

test('the native opener grants only URL opening', () => {
  const { permissions } = JSON.parse(read('src-tauri/capabilities/default.json'));
  const opener = permissions.filter((p: string | { identifier: string }) => (typeof p === 'string' ? p : p.identifier).startsWith('opener:'));
  assert.deepEqual(opener.map((p: string | { identifier: string }) => typeof p === 'string' ? p : p.identifier), ['opener:allow-open-url']);
  const urls = opener[0].allow.map((entry: { url: string }) => entry.url);
  assert.deepEqual(urls.filter((url: string) => !/^https:\/\/[a-z\d.-]+\/[^?]*$/.test(url)), [
    'mailto:support@yahwehword.com',
    'mailto:support@yahwehword.com[?]*',
  ]);
  for (const host of ['world.yahwehword.com', 'yahwehword.com', 'sword.yahwehword.com', 'biblehub.com', 'www.openbible.info',
    'bereanbible.com', 'worldenglish.bible', 'yahwehdehua.net', 'ebible.org', 'opengameart.org', 'poly.pizza', 'quaternius.com', 'creativecommons.org']) {
    assert.ok(urls.includes(`https://${host}/*`), host);
  }
  assert.ok(urls.includes('https://github.com/SuyangLiuPaul/Yahwehs-World/releases'));
  assert.ok(urls.includes('https://github.com/SuyangLiuPaul/Yahwehs-World/releases/*'));
});

test('a rejected native opener never retries as in-app navigation', () => {
  assert.doesNotMatch(read('src/shell/boot.ts'), /openExternal\([^\n]+location\.(?:assign|replace)/);
});

test('the deploy payload carries browser framing and document-base restrictions', () => {
  const headers = read('public/_headers');
  assert.match(headers, /^\/\*\s*\n\s+Content-Security-Policy: .*\bframe-ancestors 'none'/m);
  assert.match(headers, /\bbase-uri 'self'/);
  assert.match(headers, /\bobject-src 'none'/);
});

test('the lockfile uses a Vite release with the 7.3 security fixes', () => {
  const lock = JSON.parse(read('package-lock.json'));
  const [major, minor, patch] = lock.packages['node_modules/vite'].version.split('.').map(Number);
  assert.ok(major > 7 || (major === 7 && (minor > 3 || (minor === 3 && patch >= 8))));
});

test('the full build excludes assets used only by the voxel comparison lab', () => {
  assert.match(read('vite.config.ts'), /['"]models\/vox2['"]/);
});

test('unreleased picture packs have no native file or asset authority', () => {
  const security = JSON.parse(read('src-tauri/tauri.conf.json')).app.security;
  assert.ok(!security.assetProtocol?.enable);
  assert.doesNotMatch(security.csp['img-src'], /asset:|asset\.localhost/);
  assert.doesNotMatch(read('src-tauri/capabilities/default.json'), /fs:|APPLOCALDATA/);
  assert.doesNotMatch(read('src-tauri/src/lib.rs'), /tauri_plugin_fs/);
  assert.doesNotMatch(read('src/shell/boot.ts'), /yr:offline-pictures/);
});
