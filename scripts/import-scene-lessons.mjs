// The approved one-line lesson under a scene's passage, from the reviewed draft into the file the app serves.
//
//   node scripts/import-scene-lessons.mjs [path/to/scene-lessons-draft.json]
//
// Reads    the draft (keyed by scene id: en, zh-Hans, zh-Hant, ru, or skip:true; ref/source/sourceKind are our record
//          and are not shipped)
//          data/gallery/lessons-split.json   the two halves of the old genesis-1-14 (1:14–19, 1:20–25). The draft wins
//                                            for a half once it has it itself (genesis-1-20 present; genesis-1-14 ref
//                                            ending at 1:19).
// Writes   public/data/gallery/lessons.json  { "<scene id>": { en, "zh-Hans", "zh-Hant", ru } | null (= show nothing) }
//
// The zh-Hant text is the stored one; it is never converted from zh-Hans. Run again whenever the draft changes, then
// `node tools/font-coverage.mjs --check` (a new character means tools/subset-fonts.sh).
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['en', 'zh-Hans', 'zh-Hant', 'ru'];
const from = resolve(process.argv[2] ?? join(homedir(), 'Builds/world-open/scene-lessons-draft.json'));
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const draft = read(from);
const split = read(join(ROOT, 'data/gallery/lessons-split.json'));

const all = { ...draft };
if (!draft['genesis-1-20']) all['genesis-1-20'] = split['genesis-1-20'];
if (!/(:|–)19$/.test(draft['genesis-1-14']?.ref ?? '')) all['genesis-1-14'] = split['genesis-1-14'];

const order = (id) => { const [book, c, v] = id.split('-'); return [book, Number(c), Number(v)]; };
const ids = Object.keys(all).sort((a, b) => { const x = order(a), y = order(b); return x[0].localeCompare(y[0]) || x[1] - y[1] || x[2] - y[2]; });
const bad = [];
const lines = ids.map((id) => {
  const d = all[id];
  if (d.skip) return `${JSON.stringify(id)}:null`;
  const missing = LANGS.filter((l) => typeof d[l] !== 'string' || !d[l].trim());
  if (missing.length) bad.push(`${id}: no ${missing.join(', ')}`);
  return `${JSON.stringify(id)}:${JSON.stringify(Object.fromEntries(LANGS.map((l) => [l, d[l]?.trim()])))}`;
});
if (bad.length) { console.error(`not imported, entries without all four languages:\n${bad.join('\n')}`); process.exit(1); }
writeFileSync(join(ROOT, 'public/data/gallery/lessons.json'), `{\n${lines.join(',\n')}\n}\n`);
console.log(`lessons.json: ${ids.length} scenes (${ids.filter((i) => all[i].skip).length} show nothing) from ${from}`);
