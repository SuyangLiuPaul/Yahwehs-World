import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bridgesFor, href } from '../../src/bridges.ts';
import { refKey } from '../../src/books.ts';
import { WALKS } from '../../src/gallery/walks.ts';

test('every walk on the shelf can be reached from an event about its passage', () => {
  const ids = new Set<string>();
  for (const b of ['Genesis', 'Exodus', 'Joshua', 'Ruth', '1 Kings', 'Nehemiah', 'Jeremiah', 'Ezekiel', 'Daniel', 'Mark', 'John', 'Acts', 'Revelation']) {
    const s = refKey(`${b} 1:1`), e = refKey(`${b} 150:200`);
    assert.ok(s !== null && e !== null, b);
    for (const bridge of bridgesFor({ s, e } as never, [])) if (bridge.kind === 'walk') { ids.add(bridge.id); assert.equal(href(bridge), `/${bridge.id}.html`); }
  }
  assert.deepEqual([...ids].sort(), WALKS.map((w) => w.id).sort());
});
