import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';

// Tapping the view pauses the tour. The buttons used to fade 2.5 s later all the same, and nothing on the screen said how to go on.
test('a paused tour marks the page, so its buttons do not fade; going on, starting again and leaving take the mark away', async () => {
  const on = new Set<string>(), d = globalThis.document as any, was = d.documentElement, send = d.dispatchEvent; let left = 0;
  d.documentElement = { classList: { toggle: (c: string, v: boolean) => { v ? on.add(c) : on.delete(c); } } };
  d.dispatchEvent = (e: Event) => { if (e.type === 'walk-leave') left++; return true; };
  try {
    const { Tour } = await import('../../src/walk/tour.ts'), { ARK_TOUR } = await import('../../src/walk/ark-tour.ts');
    const at = { x: 0, z: 0, yaw: 0, pitch: 0 }, t = new Tour(.445, ARK_TOUR);
    t.start(at); assert.equal(on.has('walk-paused'), false);
    t.pause(); assert.equal(on.has('walk-paused'), true);
    t.resume(); assert.equal(on.has('walk-paused'), false);
    t.pause(); t.stop(); assert.equal(on.has('walk-paused'), false);
    t.pause(); t.start(at); assert.equal(on.has('walk-paused'), false);
    // paused on the way to a stop: its words are not left hidden, and a card about the old view closes when the view changes
    t.update(.1); on.add('walk-travel'); t.pause(); assert.equal(on.has('walk-travel'), false);
    left = 0; t.goTo(2); assert.equal(left, 1, 'another stop closes the card');
    t.resume(); assert.equal(left, 2, 'going on closes the card');
  } finally { d.documentElement = was; d.dispatchEvent = send; }
});
