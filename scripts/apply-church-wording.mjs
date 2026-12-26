// Applies data/church-wording-fixes.json to the tracked inputs that hold inherited app prose, in place.
// Each file is patched as raw text (formatting kept, the diff is exactly the change) and the result is
// proved equal to a parsed patch of the prose fields only — so verse text (meta.referents) cannot move.
// Idempotent: a second run changes nothing.
//
//   node scripts/apply-church-wording.mjs [--log changes.json] [--check]
//
// The generators that rebuild these files from sibling snapshots apply the same fixes themselves
// (scripts/build-all-events.mjs, scripts/build-bible-book-data.mjs); the Words headings and edition notes
// are fixed inside scripts/reader-editions.mjs.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { patchJsonText, setFileScript } from './lib/church-wording-fixes.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const logArg = process.argv.indexOf('--log');

const FILES = [
  ['public/data/bible/meta.json', 'meta'],
  ['data/events/all-events.json', 'events'],
  ['data/events/summary-overrides.json', 'overrides'],
  ['data/events/seeksparks-timeline.json', 'timeline'],
  ['data/events/gazetteer-corrections.json', 'gazetteer'],
  ['public/data/places.json', 'places'],
  ...readdirSync(join(ROOT, 'data/gallery/ru')).filter((f) => /^part-\d+\.json$/.test(f)).sort().map((f) => [`data/gallery/ru/${f}`, 'ru']),
  // The Words headings as shipped (gitignored, written by scripts/reader-editions.mjs, which applies the same
  // fixes). Patched here too because the Words snapshot pinned by src/reader/sources.lock.json is not always
  // on disk to regenerate from; the result is what reader-editions would write.
  ...(existsSync(join(ROOT, 'public/data/reader/headings'))
    ? readdirSync(join(ROOT, 'public/data/reader/headings')).sort().flatMap((set) =>
      readdirSync(join(ROOT, 'public/data/reader/headings', set)).filter((f) => f.endsWith('.json')).sort()
        .map((f) => [`public/data/reader/headings/${set}/${f}`, 'reader-headings']))
    : []),
];

const log = [];
let pending = 0;
for (const [rel, target] of FILES) {
  const f = join(ROOT, rel);
  const before = readFileSync(f, 'utf8');
  setFileScript(rel.includes('/cuv-tr/'));
  const { text, changes } = patchJsonText(target, before);
  for (const c of changes) log.push({ file: rel, target, key: keyOf(c), before: c.before, after: c.after });
  if (text !== before) {
    pending += changes.length;
    if (!CHECK) writeFileSync(f, text);
  }
  if (changes.length || target !== 'reader-headings') console.log(`${rel}: ${changes.length} string${changes.length === 1 ? '' : 's'} ${CHECK ? 'would change' : 'changed'}`);
}
if (logArg > 0) writeFileSync(process.argv[logArg + 1], JSON.stringify(log, null, 1));
if (CHECK && pending) { console.error(`church wording: ${pending} strings not yet fixed (run node scripts/apply-church-wording.mjs)`); process.exit(1); }

/** A readable key: the event id / section id where the holder has one, else the property. */
function keyOf(c) {
  const h = c.holder;
  if (h && typeof h === 'object' && !Array.isArray(h) && h.id) return `${h.id}.${c.key}`;
  return c.path;
}
