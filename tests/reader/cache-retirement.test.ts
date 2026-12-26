import test from 'node:test';
import assert from 'node:assert/strict';
import { DataStore } from '../../src/reader/store.ts';
import { cacheNames } from '../../src/pwa/core.ts';

test('reader never opens its retired cache, including native startup and no-store books', async () => {
  let opened = 0;
  const names = new Set(['yr-data-v1']);
  Object.assign(globalThis, { caches: {
    open() { opened++; throw Error('unexpected'); },
    async delete(k: string) { return names.delete(k); },
  } });
  for (const policy of ['private', 'no-store', 'public']) {
    const store = new DataStore({ fetch: async () => Response.json([policy], { headers: { 'Cache-Control': policy } }) });
    assert.deepEqual(await store.text('web-yhwh', 1), [policy]);
  }
  assert.equal(opened, 0);
  assert.equal(names.size, 0);
});

test('worker upgrade and Clear both retire old books, Clear removes runtime books and their index', async () => {
  const names = new Set(['yr-data-v1', 'other', cacheNames('fixture').data]);
  const events = new Map();
  const index = new Map();
  Object.assign(globalThis, {
    __PWA_BUILD__: 'fixture', __PWA_PRECACHE__: [],
    self: { location: new URL('https://example.test'), clients: { async claim() {} },
      addEventListener: (k: string, fn: Function) => events.set(k, fn) },
    caches: { keys: async () => [...names], delete: async (k: string) => names.delete(k),
      open: async () => ({ put: async (k: string, res: Response) => index.set(k, await res.json()) }) },
  });
  await import('../../src/pwa/sw.ts');
  await new Promise(resolve => events.get('activate')({ waitUntil: resolve }));
  assert.ok(!names.has('yr-data-v1'));
  names.add('yr-data-v1');
  await new Promise(resolve => events.get('message')({ data: { type: 'clear' }, ports: [], waitUntil: resolve }));
  assert.deepEqual([...names], ['other']);
  assert.deepEqual([...index.values()], [{}, {}, {}, {}]);
});
