import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { walkProgress } from '../../src/walk/loading-progress.ts';

test('progress advances only on completed work, stays monotonic when more assets appear, and reserves handover', (t) => {
  const previous = globalThis.document;
  t.after(() => { globalThis.document = previous; });
  const bar = { value: 0, dataset: {} };
  let signals = 0;
  globalThis.document = { getElementById: () => bar, dispatchEvent: () => { signals++; } } as unknown as Document;
  walkProgress('assets', 0, 4);
  assert.equal(bar.value, 0);
  walkProgress('assets', 1, 4);
  assert.equal(bar.value, 0.35 / 4);
  walkProgress('assets', 1, 8);
  assert.equal(bar.value, 0.35 / 4);
  walkProgress('assets', 8, 8);
  walkProgress('bake', 4, 8);
  assert.equal(bar.value, 0.55);
  walkProgress('bake', 8, 8);
  walkProgress('shaders', 1, 2);
  assert.equal(bar.value, 0.87);
  walkProgress('shaders', 2, 2);
  assert.equal(bar.value, 0.99);
  assert.equal(signals, 6);
});

test('first-paint guard shows cached art without inline attributes, and only completed work resets the watchdog', () => {
  const html = readFileSync(new URL('../../ezekiel.html', import.meta.url), 'utf8');
  const guard = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find((m) => m[1]!.includes('loading-retry'))![1]!;
  const events: Record<string, () => void> = {};
  const classes = new Set<string>();
  let ready = false, resets = 0, delay = 0;
  const art = { naturalWidth: 180, complete: true, parentNode: { classList: { add: () => { ready = true; } } }, addEventListener() {} };
  const loader = { classList: { contains: (v: string) => classes.has(v), add: (v: string) => classes.add(v) }, setAttribute() {} };
  vm.runInNewContext(guard, {
    document: { getElementById: (id: string) => id === 'loading' ? loader : id === 'loading-globe' ? art : { addEventListener() {} },
      addEventListener: (event: string, fn: () => void) => { events[event] = fn; } },
    setTimeout: (_fn: () => void, ms: number) => { delay = ms; return ++resets; }, clearTimeout() {},
    MutationObserver: class { observe() {} }, addEventListener() {},
  });
  assert.equal(ready, true);
  assert.equal(delay, 180000);
  assert.equal(resets, 1);
  events['walk-load-progress']!();
  assert.equal(resets, 2);
  classes.add('done');
  events['walk-load-progress']!();
  assert.equal(resets, 2);
});
