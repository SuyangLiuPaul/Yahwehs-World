import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

test('a single small book still has a visible Clear button', async () => {
  const source = readFileSync('src/gallery/install.ts', 'utf8');
  const footer = source.slice(source.indexOf('const mb =')).replace('export async', 'async');
  const host = { hidden: true, addEventListener() {}, querySelector() { return {}; } };
  await runInNewContext(stripTypeScriptTypes(footer) + '\nmountOffline(host)', {
    host, navigator: { serviceWorker: { controller: {} } }, onLocale() {}, applyStatic() {}, t: (en: string) => en,
    ask: async () => ({ caches: { data: { files: 1, bytes: 512, budget: 41943040 } } }),
  });
  assert.equal(host.hidden, false);
});

test('Clear wins over slow first-visit imports and outstanding book requests', async () => {
  const events = new Map();
  const saved = new Map<string, string>();
  let respond = async () => new Response('book');
  Object.assign(globalThis, {
    __PWA_BUILD__: 'fixture', __PWA_PRECACHE__: [],
    self: { location: new URL('https://example.test'), addEventListener: (k: string, fn: Function) => events.set(k, fn) },
    fetch: () => respond(),
    caches: {
      delete: async () => saved.clear(),
      open: async () => ({
        keys: async () => [], match: async () => undefined,
        put: async (key: string | Request, res: Response) => { if (typeof key === 'string') saved.set(key, await res.text()); },
      }),
    },
  });
  await import('../../src/pwa/sw.ts');
  const url = 'https://example.test/data/reader/text/web-yhwh/1.json';
  const message = (type: string) => new Promise<void>(resolve =>
    events.get('message')({ data: { type, urls: [url] }, ports: [], waitUntil: resolve }));
  const read = async () => {
    const tasks: Promise<void>[] = [];
    const response = await new Promise<Response>(resolve => events.get('fetch')({
      request: new Request(url), respondWith: resolve, waitUntil: (p: Promise<void>) => tasks.push(p),
    }));
    await response.text();
    await Promise.all(tasks);
  };
  for (const operation of [() => message('adopt'), read]) {
    const started = Promise.withResolvers<void>();
    const late = Promise.withResolvers<Response>();
    respond = () => { started.resolve(); return late.promise; };
    const pending = operation();
    await started.promise;
    await message('clear');
    late.resolve(new Response('old book'));
    await pending;
    assert.equal(saved.size, 0);
  }
  for (const headers of [{ 'cache-control': 'private' }, { 'cache-control': 'no-store' }, { 'content-length': '999999999' }]) {
    respond = async () => new Response('unavailable', { headers });
    await message('adopt');
    assert.equal(saved.size, 0);
  }
  respond = async () => new Response('new book');
  await read();
  assert.equal(saved.get(url), 'new book');
  await message('clear');
  assert.equal(saved.size, 0);
});
