// Jericho (Joshua 2 to 6): what the walk must keep true whatever is changed in it later.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';
const { buildJericho } = await import('../../src/walk/jericho.ts');
const { downAt, RAHAB_S, ringAt, ROUND, walkFloor } = await import('../../src/walk/jericho-plan.ts');
const { JERICHO_TOUR } = await import('../../src/walk/jericho-tour.ts');
const { STATE_OF_STOP } = await import('../../src/walk/jericho-states.ts');
const src = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');

test('the wall stops a walker all the way round while it stands, and at Rahab’s house after it has fallen', () => {
  const j = buildJericho({ phone: true });
  const shut = (s: number) => { for (let off = 6; off > -4; off -= 0.1) { const p = ringAt(s, off), y = j.floorY(p.x, p.z) + 1; if (j.colliders.some((b) => b.min.x <= p.x && b.max.x >= p.x && b.min.z <= p.z && b.max.z >= p.z && b.min.y <= y && b.max.y >= y)) return true; } return false; };
  const open: number[] = [];
  j.setState('standing'); for (let s = 0; s < ROUND; s += 0.5) if (!shut(s)) open.push(+s.toFixed(1));
  assert.deepEqual(open, [], 'no gap in the standing wall');
  j.setState('fallen'); assert.ok(shut(RAHAB_S), 'her house still stands');
  let through = 0; for (let s = 0; s < ROUND; s += 0.5) if (!shut(s)) through++;
  assert.ok(through / (ROUND / 0.5) > 0.6, `the rest can be gone up into (${through})`);
});

test('the wall stands until the seventh day is over, and only the last stop shows it fallen', () => {
  assert.deepEqual(JERICHO_TOUR.map((_, i) => STATE_OF_STOP(i)), ['standing', 'standing', 'standing', 'standing', 'standing', 'dawn', 'fallen']);
});

test('every card says what is written, and the last one that her part of the wall is a conclusion', () => {
  for (const s of JERICHO_TOUR) for (const l of ['en', 'zh', 'ru'] as const) assert.ok(s.note[l].length > 10, `${s.ref} ${l}`);
  const last = JERICHO_TOUR.at(-1)!.note;
  assert.match(last.en, /^Likely, not written/); assert.match(last.zh, /^推断/); assert.match(last.ru, /^Вывод/);
  assert.match(JERICHO_TOUR[2]!.note.en, /No measurement of the city is written.*Tell es-Sultan.*debated/);
});

test('the ark is carried covered, with no light of its own', () => {
  const people = src('src/walk/jericho-people.ts');
  assert.match(people, /Cloth of solid blue \(Num 4:6\)/);
  assert.doesNotMatch(people, /emissive|PointLight|SpotLight|[Cc]herub/);
});

test('the fallen wall can be walked up at every place where it is down (Josh 6:20: "every man straight in front of him")', () => {
  const steep: number[] = [];   // the walker (controls.ts) refuses anything steeper than 1 in 1
  for (let s = 0; s < ROUND; s += 1) {
    if (downAt(s) < 1) continue;
    for (let off = 14; off > -14; off -= 0.08) {
      const a = ringAt(s, off), b = ringAt(s, off - 0.08);
      if ((walkFloor(b.x, b.z, 'fallen') - walkFloor(a.x, a.z, 'fallen')) / Math.hypot(b.x - a.x, b.z - a.z) > 1) { steep.push(s); break; }
    }
  }
  assert.deepEqual(steep, []);
});
