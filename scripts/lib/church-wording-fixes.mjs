// The church-wording corrections to inherited app prose, in ONE place, applied by every generator that
// rebuilds that prose — so a regeneration from the sibling snapshots (SeekSparks, Words) cannot bring the
// old wording back.
//
// Data: data/church-wording-fixes.json
//   phrases  [{ from, to, exact?, why? }]  substring (or, with `exact`, whole-string) replacements in app prose.
//            A Simplified Chinese pair is mirrored to Traditional by OpenCC (tw, then hk, t, twp: the first
//            variant whose `from` the text actually contains), so 简 and 繁 change together.
//   rules    [{ re, to, flags?, in?: [target] }] regular-expression rewrites (LORD → Yahweh, 祂 → 他, the canon's names).
//
// Targets (what is app prose, never verse text):
//   meta       public/data/bible/meta.json: intros, wordsSections (NOT referents: those are verses)
//   events     data/events/all-events.json: events[].{zh,en,summaryZh,summaryEn,dateBasis}
//   overrides  data/events/summary-overrides.json: summaries
//   timeline   data/events/seeksparks-timeline.json: events[].{zh,en,summaryZh,summaryEn}
//   ru         data/gallery/ru/part-*.json: every caption
//   places     public/data/places.json: places[].zhWithdrawn (built from gazetteer-corrections)
//   gazetteer  data/events/gazetteer-corrections.json: evidence
//   headings   Words assets/section_titles.json: sets (titles and contexts), via scripts/reader-editions.mjs
//
// Writers:
//   scripts/apply-church-wording.mjs   patches the tracked inputs above in place (raw text, so the diff is the change)
//   scripts/build-all-events.mjs       events + overrides, after it regenerates them
//   scripts/build-bible-book-data.mjs  meta, after it regenerates it
//   scripts/reader-editions.mjs        headings (the edition notes are written in that script itself)
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as OpenCC from 'opencc-js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const FIXES = JSON.parse(readFileSync(join(ROOT, 'data/church-wording-fixes.json'), 'utf8'));

const CJK = /[一-鿿]/;
const VARIANTS = ['tw', 'hk', 't', 'twp'].map((to) => OpenCC.Converter({ from: 'cn', to }));

/** [from, to] pairs for one phrase: itself, plus its Traditional forms when Chinese. */
function pairs(p) {
  const out = [[p.from, p.to]];
  if (CJK.test(p.from)) {
    const seen = new Set();
    for (const c of VARIANTS) {
      const pr = [c(p.from), c(p.to)];
      const k = pr.join('\u0000');
      if (!seen.has(k)) { seen.add(k); out.push(pr); }
    }
  }
  return out;
}
// pairs[0] is the phrase as written (Simplified); pairs[1..] its Traditional forms
const PHRASES = FIXES.phrases.map((p) => ({ ...p, pairs: pairs(p) }));
const RULES = FIXES.rules.map((r) => ({ ...r, rx: new RegExp(r.re, r.flags ?? 'g') }));

/** The prose leaves of a target object: [holder, key] for every string that is app-written. */
function* leaves(v, keep = () => true, path = [], root = '') {
  if (root) path = [root];
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) {
      if (typeof v[i] === 'string') { if (keep(path)) yield [v, i, path.concat(i)]; } else yield* leaves(v[i], keep, path.concat(i));
    }
  } else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (typeof x === 'string') { if (keep(path.concat(k))) yield [v, k, path.concat(k)]; } else yield* leaves(x, keep, path.concat(k));
    }
  }
}

const EVENT_FIELDS = new Set(['zh', 'en', 'summaryZh', 'summaryEn', 'dateBasis']);
/** target → function(doc) yielding [holder, key] leaves that are prose. */
const SELECT = {
  meta: (d) => [...leaves(d.intros, undefined, [], 'intros'), ...leaves(d.wordsSections, undefined, [], 'wordsSections')],
  events: (d) => [...leaves(d.events, (p) => p.length === 3 && EVENT_FIELDS.has(p[2]), [], 'events')],
  overrides: (d) => [...leaves(d.summaries, undefined, [], 'summaries')],
  timeline: (d) => [...leaves(d.events, (p) => p.length === 3 && EVENT_FIELDS.has(p[2]), [], 'events')],
  ru: (d) => [...leaves(d)],
  places: (d) => [...leaves(d.places, (p) => ['zhWithdrawn', 'enWithdrawn'].includes(String(p[p.length - 1])))],
  gazetteer: (d) => [...leaves(d, (p) => String(p[p.length - 1]) === 'evidence')],
  headings: (d) => [...leaves(d.sets)],
  // the same headings as scripts/reader-editions.mjs writes them: public/data/reader/headings/<set>/<n>.json
  'reader-headings': (d) => [...leaves(d)],
};

/** Applies the fixes to one string; returns the new string and which phrases/rules hit. */
export function fixString(s, target, used = new Map(), hant = false) {
  if (target === 'reader-headings') target = 'headings';
  let out = s;
  for (const p of PHRASES) {
    if (p.in && !p.in.includes(target)) continue;
    // a Traditional field takes only the converted pairs, a Simplified one only the phrase as written: a phrase
    // spelt the same in both scripts (神性中最深的字之一) must still get the right script's replacement
    const cjk = CJK.test(p.from);
    for (const [a, b] of p.pairs.filter((_, i) => !cjk || (hant ? i > 0 : i === 0))) {
      if (p.exact ? out === a : out.includes(a)) {
        out = p.exact ? b : out.split(a).join(b);
        used.set(p, (used.get(p) ?? 0) + 1);
      }
    }
  }
  for (const r of RULES) {
    if (r.in && !r.in.includes(target)) continue;
    r.rx.lastIndex = 0;
    if (r.rx.test(out)) { r.rx.lastIndex = 0; out = out.replace(r.rx, r.to); used.set(r, (used.get(r) ?? 0) + 1); }
  }
  return out;
}

/** Is this leaf Traditional Chinese? (meta: .hant / *Hant; headings: the cuv-tr set; shipped headings: by file, see below) */
const isHant = (target, path) => target === 'reader-headings' ? HANT_FILE : path.some((p) => /^(?:hant|cuv-tr|zh-Hant)$|Hant$/.test(String(p)));
let HANT_FILE = false;
/** For targets whose script is a property of the FILE, not of the field (public/data/reader/headings/cuv-tr/*). */
export function setFileScript(hant) { HANT_FILE = hant; }

/** Applies the fixes to a parsed document in place. Returns a list of { path, before, after }. */
export function applyFixes(target, doc, used = new Map()) {
  const sel = SELECT[target];
  if (!sel) throw new Error(`church-wording: unknown target ${target}`);
  const changes = [];
  for (const [holder, key, path] of sel(doc)) {
    const before = holder[key];
    const after = fixString(before, target, used, isHant(target, path));
    if (after !== before) { holder[key] = after; changes.push({ holder, key, path: path.join('.'), before, after }); }
  }
  return changes;
}

/** Raw-text patch of a tracked JSON file: every change made by applyFixes is made as a string
 *  replacement inside the file text, so formatting is kept and the diff is exactly the change. The result
 *  must parse to the same value applyFixes produced, which proves nothing outside the prose fields moved. */
export function patchJsonText(target, text) {
  const doc = JSON.parse(text);
  const changes = applyFixes(target, doc);
  let out = text;
  for (const c of changes) {
    const a = JSON.stringify(c.before), b = JSON.stringify(c.after);
    const i = out.indexOf(a);
    if (i < 0) throw new Error(`church-wording: ${target}: cannot locate ${a.slice(0, 60)}`);
    out = out.slice(0, i) + b + out.slice(i + a.length);
  }
  if (JSON.stringify(JSON.parse(out)) !== JSON.stringify(doc)) throw new Error(`church-wording: ${target}: raw patch differs from the parsed patch`);
  return { text: out, changes };
}

export { PHRASES, RULES };
