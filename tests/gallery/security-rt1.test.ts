import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { freshSave, load, SAVE_KEY, writer } from '../../src/games/core/save.ts';
import { SITE_HOST } from '../../src/config/site.ts';

test('RT1-01: an opener error must leave the bundled page in place', () => {
  const boot = readFileSync(new URL('../../src/shell/boot.ts', import.meta.url), 'utf8');
  const fallback = boot.match(/openExternal\s*\([^)]*\)\s*\.catch\s*\([^;]*\blocation\.(?:assign|replace)\s*\(/);
  assert.equal(
    fallback?.[0],
    undefined,
    'An opener error must never fall back to navigating the main webview.',
  );
});

test('RT1-02: invalid save recovery succeeds when the backup cannot be written', async () => {
  const original = '{}';
  const records = new Map([[SAVE_KEY, original]]);
  let writable = false;
  const storage = {
    async get(key: string) { return records.get(key) ?? null; },
    async set(key: string, value: string) {
      if (!writable) throw new Error('Storage is temporarily read-only');
      records.set(key, value);
    },
  };
  const restored = await load(storage);
  const persist = writer(storage);
  assert.deepEqual(restored, freshSave());
  assert.equal(records.get(SAVE_KEY), original);
  await assert.rejects(persist(restored), /temporarily read-only/);
  writable = true;
  restored.settings.sound = false;
  await persist(restored);
  assert.deepEqual(await load(storage), restored);
});

test('RT1-03: the worker requests precached assets with build-provided integrity', async (t) => {
  const origin = 'https://gallery.example';
  const path = '/assets/fixture.js';
  const body = '/* build fixture */';
  const integrity = 'sha256-' + createHash('sha256').update(body).digest('base64');
  type WorkerEvent = {
    waitUntil?: (result: Promise<void>) => void;
    request?: Request;
    respondWith?: (result: Promise<Response>) => void;
  };
  const listeners = new Map<string, (event: WorkerEvent) => void>();
  const oldCache = new Map([[path, new Response('previous build')]]);
  const shellCache = new Map<string, Response>();
  const cacheWrites: string[] = [];
  const shellCacheName = 'ydh-shell-rt1-fixture';
  const oldCacheName = 'ydh-shell-previous';
  const shellCaches = new Map([[shellCacheName, shellCache], [oldCacheName, oldCache]]);
  const globals = {
    self: {
      location: new URL(origin),
      addEventListener(type: string, listener: (event: WorkerEvent) => void) { listeners.set(type, listener); },
      clients: { async claim() {} },
    },
    __PWA_BUILD__: 'rt1-fixture',
    __PWA_PRECACHE__: [[path, integrity]],
    caches: {
      async open(name: string) {
        const cache = shellCaches.get(name);
        assert.ok(cache, name);
        return {
          async match(key: string) { return cache.get(key)?.clone(); },
          async put(key: string, response: Response) { cacheWrites.push(key); cache.set(key, response); },
        };
      },
      async keys() { return [...shellCaches.keys()]; },
      async delete(name: string) { return shellCaches.delete(name); },
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  const NodeRequest = Request;
  t.mock.method(globalThis, 'Request', function (input: RequestInfo | URL, init?: RequestInit) {
    return new NodeRequest(typeof input === 'string' ? new URL(input, origin) : input, init);
  });
  const requestedIntegrity: string[] = [];
  const nativeFetch = globalThis.fetch;
  let servedBody = 'unexpected response';
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    requestedIntegrity.push(request.integrity);
    return nativeFetch(`data:text/javascript,${encodeURIComponent(servedBody)}`, { integrity: request.integrity });
  });

  await import('../../src/pwa/sw.ts');
  const install = listeners.get('install');
  const activate = listeners.get('activate');
  const fetchEvent = listeners.get('fetch');
  assert.ok(install && activate && fetchEvent);
  const runInstall = () => new Promise<void>((resolve) => install({ waitUntil: resolve }));
  const runRepair = () => new Promise<Response>((resolve) => fetchEvent({ request: new Request(path), respondWith: resolve }));

  await assert.rejects(runInstall(), TypeError);
  assert.equal(await oldCache.get(path)?.clone().text(), 'previous build');
  assert.deepEqual(cacheWrites, []);

  servedBody = body;
  await runInstall();
  await new Promise<void>((resolve) => activate({ waitUntil: resolve }));
  assert.ok(!shellCaches.has(oldCacheName), 'Retire the previous shell after verified installation.');
  assert.equal(await shellCache.get(path)?.clone().text(), body);
  shellCache.delete(path);

  servedBody = 'unexpected response';
  await assert.rejects(runRepair(), TypeError);
  assert.deepEqual(cacheWrites, [path]);
  servedBody = body;
  assert.equal(await (await runRepair()).text(), body);
  assert.deepEqual(cacheWrites, [path, path]);
  assert.deepEqual(requestedIntegrity, [integrity, integrity, integrity, integrity], 'Check both initial install and static cache repair.');
});

test('RT1-04: the main webview receives only the commands the shell uses', () => {
  const capability = JSON.parse(readFileSync(new URL('../../src-tauri/capabilities/default.json', import.meta.url), 'utf8'));
  assert.deepEqual(capability.windows, ['main']);
  assert.equal(capability.remote, undefined);
  assert.deepEqual(capability.permissions, [
    'core:app:allow-version',
    'core:event:allow-listen',
    'core:event:allow-unlisten',
    'core:path:allow-join',
    'core:path:allow-resolve-directory',
    'core:window:allow-set-title',
    // The destinations are pinned by tests/shell/security-config.test.ts.
    capability.permissions.find((p: { identifier?: string }) => p.identifier === 'opener:allow-open-url'),
    'os:allow-locale',
    'deep-link:allow-get-current',
    'store:allow-get-store',
    'store:allow-get',
    'store:allow-set',
    'store:allow-delete',
    'store:allow-save',
  ]);
  const platformFactory = readFileSync(new URL('../../src/platform/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(platformFactory, /@tauri-apps\/plugin-http/);
});

test('RT1-05: the shell CSP limits connections and retains the walk loaders', () => {
  const config = JSON.parse(readFileSync(new URL('../../src-tauri/tauri.conf.json', import.meta.url), 'utf8'));
  const csp = config.app.security.csp;
  assert.deepEqual(csp['connect-src'].split(/\s+/).sort(), [
    "'self'", 'blob:', 'ipc:', 'http://ipc.localhost', `${SITE_HOST}/api/feedback`,
    'https://api.github.com/repos/SuyangLiuPaul/Yahwehs-World/releases/latest',
  ].sort());
  assert.equal(csp['font-src'], "'self'");
  assert.deepEqual(csp['script-src'].split(/\s+/).sort(), ["'self'", "'wasm-unsafe-eval'"]);
  assert.ok(csp['worker-src'].split(/\s+/).includes('blob:'));
});
