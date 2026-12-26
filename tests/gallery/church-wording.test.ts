// The owner's church rules for text the app WRITES (brief: offload-work/harvest-words/docs/church-teaching-brief.md):
// the canon is 希伯来圣经 / 希腊圣经, Hebrew Bible / Greek Bible, Еврейская / Греческая Библия (never 旧约 / 新约 /
// Old / New Testament / Ветхий / Новый Завет); the divine name is 雅伟 / 雅偉 / Yahweh / Яхве (never LORD, 耶和华,
// 上帝, Jehovah); God and Jesus take 他, never 祂; no creedal vocabulary (位格, 三位一体, 神性, 道成肉身, deity of
// Christ, pre-incarnate …), not even to deny it. Scripture is never changed.
//
// scripts/audit-church-wording.mjs holds the word list and the classes (scripture by path, `allowed` by an explicit
// entry in scripts/lib/church-wording-allow.json, `unsure` for a human); this test fails on any `prose` hit in what
// the build ships or builds from. The fixes themselves live in data/church-wording-fixes.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
// @ts-ignore: plain .mjs
import { scan, scanFile, loadAllow, ROOT } from '../../scripts/audit-church-wording.mjs';
// @ts-ignore: plain .mjs
import { patchJsonText } from '../../scripts/lib/church-wording-fixes.mjs';

type Hit = { file: string; key: string; term: string; cls: string; ctx: string };
const show = (h: Hit[]) => h.map((x) => `${x.file} ${x.key} [${x.term}] ${x.ctx}`);

test('no app-written text in the sources, the tracked data or the reader data breaks the church rules', () => {
  const hits: Hit[] = scan(['public', 'data', 'src', '.']);
  assert.ok(hits.length > 1000, 'the scan found the scripture it must leave alone');
  assert.deepEqual(show(hits.filter((h) => h.cls === 'prose')), []);
});

test('the built app (dist-shell/), when present, is clean too', { skip: !existsSync(join(ROOT, 'dist-shell/index.html')) }, () => {
  const hits: Hit[] = scan(['dist-shell']);
  assert.deepEqual(show(hits.filter((h) => h.cls === 'prose')), [], 'stale or unclean dist-shell/: run npm run app:dist');
});

test('every allow entry still allows something (an unused one is a hole waiting for the wrong sentence)', () => {
  const hits: (Hit & { allowIdx?: number })[] = scan(['public', 'data', 'src', '.']);
  const used = new Set(hits.map((h) => h.allowIdx));
  // entries scoped to the built bundle (dist/, dist-shell/) are exercised by the dist-shell test instead
  const unused = loadAllow().filter((a: { file: string }, i: number) => !/dist/.test(a.file) && !used.has(i));
  assert.deepEqual(unused, []);
});

test('the tracked inputs already carry every fix (scripts/apply-church-wording.mjs has been run)', () => {
  const files: [string, string][] = [
    ['public/data/bible/meta.json', 'meta'],
    ['data/events/all-events.json', 'events'],
    ['data/events/summary-overrides.json', 'overrides'],
    ['data/events/seeksparks-timeline.json', 'timeline'],
    ['public/data/places.json', 'places'],
    ...readdirSync(join(ROOT, 'data/gallery/ru')).filter((f) => /^part-\d+\.json$/.test(f)).map((f): [string, string] => [`data/gallery/ru/${f}`, 'ru']),
  ];
  for (const [rel, target] of files) {
    const { changes } = patchJsonText(target, readFileSync(join(ROOT, rel), 'utf8'));
    assert.deepEqual(changes.map((c: { path: string; before: string }) => `${c.path}: ${c.before}`), [], rel);
  }
});

test('the word list: catches app prose, leaves verse text and listed quotations alone', () => {
  const tmp = 'tests/gallery/fixtures/church-wording';
  const byFile = (f: string) => scanFile(`${tmp}/${f}`).map((h: Hit) => `${h.term}:${h.cls}`);
  assert.deepEqual(byFile('prose.json'), ['旧约:prose', 'Old/New Testament:prose', '祂:prose', '神性:prose', 'LORD:prose', 'Ветхий/Новый Завет:prose']);
  // «новый завет» lower-case is the covenant; 「用我血所立的新约」 is Luke 22:20 quoted (allow list); "Lord" is a title, counted not failed
  assert.deepEqual(byFile('ok.json'), ['新约:allowed', 'Lord:title']);
});
