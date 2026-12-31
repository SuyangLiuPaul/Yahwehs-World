// Applies data/events/event-splits.json to the committed data/events/all-events.json.
//
// Why this exists beside the hook in build-all-events.mjs: all-events.json in
// the repository is that generator's output PLUS two fields no generator
// writes, summaryEn and imgMode, one pair per event. Regenerating the file from
// scratch would drop all 1,443 of them. So the generator carries the split for
// anyone who ever regenerates, and this script carries the same split into the
// file as it stands, touching only the two events involved.
//
// It is idempotent: run twice and the second run changes nothing.
//
// --verify <generated.json> checks the two events it produced against a real
// run of scripts/build-all-events.mjs (which needs ../SeekSparks). That run was
// done once, on 2026-12-27, and the two events matched field for field.
import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => JSON.parse(readFileSync(ROOT + p, 'utf8'));
const key = (b, c, v) => b * 1_000_000 + c * 1000 + v;

const BOOKS = read('scripts/books.json');
const bundle = read('public/data/places.json');
const doc = read('data/events/all-events.json');
const { splits } = read('data/events/event-splits.json');

// Places are computed, never named: the same verse index the generator reads.
const versePlaces = new Map();
bundle.places.forEach((p, i) => {
  for (const k of p.verses ?? []) {
    if (!versePlaces.has(k)) versePlaces.set(k, []);
    versePlaces.get(k).push(i);
  }
});
const sortedVerseKeys = [...versePlaces.keys()].sort((a, b) => a - b);
const placesIn = (start, end) => {
  const seen = [];
  for (const k of sortedVerseKeys) {
    if (k < start) continue;
    if (k > end) break;
    for (const p of versePlaces.get(k)) if (!seen.includes(p)) seen.push(p);
  }
  return seen;
};
const unkey = (k) => ({ b: Math.floor(k / 1_000_000), c: Math.floor((k % 1_000_000) / 1000), v: k % 1000 });
const refOf = (name, start, end) => {
  const a = unkey(start), b = unkey(end);
  return `${name} ${a.c}:${a.v}–${b.c}:${b.v}`;
};

let changed = 0;
for (const sp of splits) {
  if (doc.events.some((e) => e.id === sp.id)) continue; // already applied
  const at = doc.events.findIndex((e) => e.id === sp.divides);
  if (at < 0) throw new Error(`event-splits: no event ${sp.divides} to divide`);
  const first = doc.events[at];
  const meta = BOOKS[first.book - 1];
  const cut = key(first.book, sp.at.c, sp.at.v);
  if (!(cut > first.start && cut <= first.end)) {
    throw new Error(`event-splits: ${sp.at.c}:${sp.at.v} is not inside ${sp.divides}`);
  }
  const tailEnd = first.end;
  const headEnd = sp.at.v > 1
    ? key(first.book, sp.at.c, sp.at.v - 1)
    : (() => { throw new Error('event-splits: a split on verse 1 needs the chapter\'s last verse'); })();

  // Every field below is either computed here the way the generator computes it,
  // or inherited from the half this one was cut out of. Dates are inherited:
  // both halves lie inside one spine event, which is why they could share a
  // section in the first place. The --verify run is what makes that honest.
  const second = {
    id: sp.id,
    zh: sp.zh, en: sp.en,
    book: first.book,
    start: cut, end: tailEnd,
    ref: refOf(meta.en, cut, tailEnd), refZh: refOf(meta.zh, cut, tailEnd),
    refs: [refOf(meta.en, cut, tailEnd)],
    // Parallels are inherited rather than recomputed: the synopsis files that
    // decide them live in ../SeekSparks, which is not part of this repository.
    // --verify is what catches a split where that inheritance would be wrong.
    parallels: JSON.parse(JSON.stringify(first.parallels ?? [])),
    summaryZh: sp.context,
    yearEarly: first.yearEarly, yearLate: first.yearLate,
    dateBasis: first.dateBasis, dateConfidence: first.dateConfidence, dateSource: first.dateSource,
    placeIds: [], placeNames: [], placeNamesZh: [],
    status: first.status, notes: '',
    summaryEn: sp.summaryEn, imgMode: sp.imgMode ?? 'm',
  };
  for (const i of placesIn(cut, tailEnd)) {
    second.placeIds.push(bundle.places[i].id);
    second.placeNames.push(bundle.places[i].name);
    second.placeNamesZh.push(bundle.places[i].zh ?? null);
  }
  // The head keeps its title, summary and everything else; only its end moves.
  const oldRef = first.ref;
  first.end = headEnd;
  first.ref = refOf(meta.en, first.start, headEnd);
  first.refZh = refOf(meta.zh, first.start, headEnd);
  first.refs = first.refs.map((r) => (r === oldRef ? first.ref : r));
  first.placeIds = []; first.placeNames = []; first.placeNamesZh = [];
  for (const i of placesIn(first.start, headEnd)) {
    first.placeIds.push(bundle.places[i].id);
    first.placeNames.push(bundle.places[i].name);
    first.placeNamesZh.push(bundle.places[i].zh ?? null);
  }
  doc.events.splice(at + 1, 0, second);
  changed++;
}

const vi = process.argv.indexOf('--verify');
if (vi > 0) {
  const gen = JSON.parse(readFileSync(process.argv[vi + 1], 'utf8'));
  const byId = new Map(gen.events.map((e) => [e.id, e]));
  let bad = 0;
  for (const sp of splits) {
    for (const id of [sp.divides, sp.id]) {
      const mine = doc.events.find((e) => e.id === id);
      const theirs = byId.get(id);
      if (!theirs) { console.error(`verify: ${id} missing from the generated file`); bad++; continue; }
      for (const k of Object.keys(theirs)) {
        if (JSON.stringify(mine[k]) !== JSON.stringify(theirs[k])) {
          console.error(`verify: ${id}.${k}\n  mine:   ${JSON.stringify(mine[k])}\n  theirs: ${JSON.stringify(theirs[k])}`);
          bad++;
        }
      }
    }
  }
  if (bad) process.exit(1);
  console.log('verify: the split events match a real run of build-all-events.mjs, field for field');
}

if (!changed) { console.log('event-splits: already applied, nothing to do'); process.exit(0); }
doc.meta.count = doc.events.length;
doc.meta.splits = 'data/events/event-splits.json 为本项目自加的分段边界，见该文件内的说明。';
writeFileSync(ROOT + 'data/events/all-events.json', JSON.stringify(doc, null, 2) + '\n');
console.log(`event-splits: applied ${changed}, now ${doc.events.length} events`);
