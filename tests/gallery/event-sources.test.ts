// data/events/all-events.json is generated. A line or title edited only there is lost on
// the next run of scripts/build-all-events.mjs (which needs ../SeekSparks, so it cannot run
// here). This checks that every hand-edited text is also in a file the script reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeProseNormaliser } from '../../scripts/lib/zh-names.mjs';

const json = (f: string) => JSON.parse(readFileSync(`data/events/${f}`, 'utf8'));
const events: Record<string, string>[] = json('all-events.json').events;
const zh = json('summary-overrides.json');
const en = json('summary-overrides-en.json');
const text = json('text-overrides.json');
const prose = makeProseNormaliser();

test('each override file counts what it holds', () => {
  assert.equal(zh._meta.count, Object.keys(zh.summaries).length);
  assert.equal(en._meta.count, Object.keys(en.summaries).length);
  assert.equal(text._meta.count, Object.keys(text.events).length);
});

test('every English line comes from summary-overrides-en.json', () => {
  assert.deepEqual(events.filter((e) => e.summaryEn !== en.summaries[e.id]).map((e) => e.id), []);
  assert.equal(Object.keys(en.summaries).length, events.length);
});

test('the Chinese lines and hand-edited titles survive a rebuild', () => {
  const byId = new Map(events.map((e) => [e.id, e]));
  const lost: string[] = [];
  for (const [id, line] of Object.entries<string>(zh.summaries)) {
    const e = byId.get(id);
    if (!e || e.summaryZh !== (text.events[id]?.summaryZh ?? prose(line))) lost.push(id);
  }
  for (const [id, fields] of Object.entries<Record<string, string>>(text.events)) {
    const e = byId.get(id);
    if (!e || Object.entries(fields).some(([k, v]) => e[k] !== v)) lost.push(id);
  }
  assert.deepEqual(lost, []);
});
