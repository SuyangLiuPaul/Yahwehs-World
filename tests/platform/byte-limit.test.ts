import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { downloadBytes, createWebPlatform } from '../../src/platform/web.ts';

test('download rejects oversized declared and actual bytes, including missing or dishonest lengths', async () => {
  for (const length of ['8', '', '1']) {
    let cancelled = false, pulls = 0;
    const response = new Response(new ReadableStream({
      pull(c) { if (++pulls > 3) c.close(); else c.enqueue(new Uint8Array(2)); },
      cancel() { cancelled = true; },
    }, { highWaterMark: 0 }), { headers: length ? { 'content-length': length } : {} });
    await assert.rejects(downloadBytes(async () => response, 'fixture', undefined, undefined, 3), /limit/);
    assert.equal(cancelled, true);
    assert.equal(pulls, length === '8' ? 0 : 2);
  }
});
test('interrupted and excessive bodies never reach cache storage', async () => {
  let writes = 0;
  for (const body of [new Response(new ReadableStream({ pull(c) { c.error(Error('interrupted')); } })),
    new Response('small', { headers: { 'content-length': '999999999' } })]) {
    const platform = createWebPlatform({ fetch: async () => body, caches: { async open() {
      return { put: async () => { writes++; } } as unknown as Cache;
    } } });
    await assert.rejects(platform.files.download('fixture', 'book'));
  }
  assert.equal(writes, 0);
  assert.match(readFileSync('src/pwa/sw.ts', 'utf8'), /readBounded\(res, BUDGETS\[c\]\)/);
});
