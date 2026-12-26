import test from 'node:test';
import assert from 'node:assert/strict';

test('offline picture navigation redirects locally without a synthetic inline script', async () => {
  const events = new Map();
  Object.assign(globalThis, {
    __PWA_BUILD__: 'fixture', __PWA_PRECACHE__: [],
    self: { location: new URL('https://example.test'), addEventListener: (kind: string, fn: Function) => events.set(kind, fn) },
    caches: { open: async () => ({ match: async () => undefined }) },
    fetch: async () => { throw Error('offline'); },
  });
  await import('../../src/pwa/sw.ts');
  const res = await new Promise<Response>(resolve => events.get('fetch')({
    request: { mode: 'navigate', method: 'GET', url: 'https://example.test/p/genesis-1-1/', headers: new Headers() },
    respondWith: resolve,
  }));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://example.test/scenes.html#p=genesis-1-1');
  assert.equal(await res.text(), '');
});
