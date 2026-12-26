// Church-rule audit of every text this product ships.
//
// Owner's church (Christian Disciples Church; brief:
// offload-work/harvest-words/docs/church-teaching-brief.md): Yahweh the Father
// is the only true God; Jesus is the Messiah, the Son of God, a real man. Text
// the app WRITES (titles, contexts, summaries, book introductions, captions,
// UI strings) never uses creedal vocabulary (not even to deny it), never names
// the canon 旧约/新约 / Old/New Testament / Ветхий/Новый Завет (it says
// 希伯来圣经/希腊圣经, Hebrew Bible/Greek Bible, Еврейская/Греческая Библия),
// and writes the divine name 雅伟/雅偉/Yahweh/Яхве (never LORD, 耶和华, 上帝).
// God and Jesus take 他, never 祂.
//
// Scripture is never changed. Every hit is classified:
//   scripture  verse text of a published edition (path-based; see SCRIPTURE)
//   allowed    app text where the word is legitimate, each one listed by hand
//              in scripts/lib/church-wording-allow.json with its reason
//              (a quotation of a verse, "the new covenant" meaning the covenant,
//              an edition's own name, history, a foreign god, …)
//   unsure     a word that is often fine and sometimes not ("Lord", "Господь",
//              "deity") — listed for a human, never silently passed
//   prose      app-written text that breaks the rule: fix it at its source
//
//   node scripts/audit-church-wording.mjs                 summary of the default roots
//   node scripts/audit-church-wording.mjs --json out.json full hit list
//   node scripts/audit-church-wording.mjs --roots dist-shell,public/data
//
// The test tests/gallery/church-wording.test.ts runs scan() over the shipped
// sources and fails on any `prose` hit.
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Terms. `cls` is the class a hit takes outside scripture when no allow entry
 * matches: 'prose' (a rule break) or 'unsure' (needs a human). `ascii` terms
 * are not scanned inside code files (JS/TS), where short words are noise. */
export const TERMS = [
  // the canon's names
  { id: '旧约', re: /旧约|舊約/g, cls: 'prose' },
  { id: '新约', re: /新约|新約/g, cls: 'prose' },
  { id: 'Old/New Testament', re: /\b(?:Old|New) Testament/gi, cls: 'prose' },
  { id: 'OT/NT', re: /\b(?:OT|NT)\b/g, cls: 'unsure', prosOnly: true },
  // «Ветхий Завет» is always the canon; «Новый Завет» with a capital З is the canon, «новый завет» the covenant (Jer 31:31)
  { id: 'Ветхий/Новый Завет', re: /(?<![а-яёА-ЯЁ])(?:[Вв]етх[а-яё]*\s+[Зз]авет|[Нн]ов[а-яё]*\s+Завет)/g, cls: 'prose' },
  // the divine name
  { id: '耶和华', re: /耶和华|耶和華/g, cls: 'prose' },
  { id: '上帝', re: /上帝/g, cls: 'prose' },
  { id: 'LORD', re: /\bLORD\b/g, cls: 'prose' },
  { id: 'Jehovah', re: /Jehovah/gi, cls: 'prose' },
  { id: 'Иегова', re: /Иегов/gi, cls: 'prose' },
  // "Lord" / «Господь» is Adonai, kyrios, or Jesus' title: allowed, counted as `title`. Only the collocations that
  // are usually the substitute for the name are put in front of a human.
  { id: 'Lord', re: /\bLord\b(?! (?:God|of hosts|of Hosts)\b)/g, cls: 'title', prosOnly: true },
  { id: 'Lord God / of hosts', re: /\bLord (?:God|of [Hh]osts)\b/g, cls: 'unsure', prosOnly: true },
  { id: 'Господь', re: /Господ(?![а-яё]* (?:Бог|Саваоф))/g, cls: 'title', prosOnly: true },
  { id: 'Господь Бог / Саваоф', re: /Господ[а-яё]* (?:Бог|Саваоф)/g, cls: 'unsure', prosOnly: true },
  { id: '祂', re: /祂/g, cls: 'prose' },
  // creedal vocabulary, never, not even to deny it
  { id: '神性', re: /神性/g, cls: 'prose' },
  { id: '道成肉身', re: /道成肉身/g, cls: 'prose' },
  { id: '位格', re: /位格/g, cls: 'prose' },
  { id: '三位一体', re: /三位一[体體]|三一神|三一真神/g, cls: 'prose' },
  { id: '子神', re: /子神(?![庙廟])/g, cls: 'prose' },
  { id: '圣子/圣父', re: /[圣聖][子父]/g, cls: 'prose' },
  { id: '本体', re: /本[体體]/g, cls: 'prose' },
  { id: '完全是神/人', re: /完全是[神人]/g, cls: 'prose' },
  { id: '先存', re: /先存/g, cls: 'prose' },
  { id: '神成为人', re: /神成[为為]人/g, cls: 'prose' },
  { id: 'deity/divinity', re: /\b(?:deity|divinity)\b/gi, cls: 'unsure' },
  { id: 'divine nature', re: /divine nature|godhead/gi, cls: 'prose' },
  { id: 'trinity', re: /trinit|triune|three persons|second person|god the son/gi, cls: 'prose' },
  { id: 'incarnation', re: /incarnat|pre-?exist|god became|fully god|fully man|jesus is god/gi, cls: 'prose' },
  { id: 'divine glory / eternal Word', re: /(?:Jesus['’]|his|Christ['’]s) divine glory|eternal (?:Logos|Word)|永恒的道/gi, cls: 'prose' },
  { id: 'Word became flesh', re: /Word (?:Became|Made|became|made) Flesh|Слово стало плотью/g, cls: 'unsure' },
  { id: 'ru creedal', re: /троиц|триедин|бог-сын|ипостас|воплощ|предсуществ|богочеловек/gi, cls: 'prose' },
  { id: 'божество', re: /божеств|божествен/gi, cls: 'unsure' },
];

/** Verse text of a published edition: never ours to change. Paths relative to ROOT. */
export const SCRIPTURE = [
  /^(?:public\/data|dist(?:-shell)?\/data)\/bible\/(?:bsb|cuvs|cuvt)-yhwh\.json$/,
  /^(?:public\/data|dist(?:-shell)?\/data)\/bible\/split\/text\//,
  /^(?:public\/data|dist(?:-shell)?\/data)\/reader\/text\//,
  /^data\/text\/bible\//,
];
/** Verse text inside an otherwise app-written file: [file, key] pairs. */
export const SCRIPTURE_KEYS = [
  [/(?:^|\/)data\/bible\/meta\.json$/, /^referents\b/], // the 352 referent-marked verses (Heb 1:3 本体 is the Union Version's word)
];

/** Files in the repo that are neither shipped nor read by any build: research records and pinned snapshots.
 *  Their hits are counted as `unshipped`, listed, and not failed on. */
export const NOT_SHIPPED = [
  /^data\/text\//,                          // the 雅伟之界 text pack (pinned copy of Words; no build reads it)
  /^data\/events\/01-genesis(?:\.raw)?\.json$/, // the Genesis pilot, superseded by all-events.json
  /^data\/places\/cuv-renderings\.json$/,    // evidence for the place-name renderings (input to build-places, not shipped)
  /^data\/events\/gazetteer-corrections\.json$/,
];

/** Not shipped text, or the rule's own word lists. */
const SKIP = [
  /(^|\/)node_modules\//, /\.geojson$/, /\.map$/, /(^|\/)\.git\//,
  /^scripts\/audit-church-wording\.mjs$/, /^scripts\/lib\/church-/, /^tests\//, /^data\/church-wording-fixes\.json$/,
  /^data\/text\/(?:tests|tools)\//, /\.py$/,
];
const COMMENT = /^\s*(?:\/\/|\/\*|\*)/;
const TEXT_EXT = new Set(['.json', '.js', '.mjs', '.ts', '.html', '.txt', '.css', '.webmanifest', '.xml']);
const CODE_EXT = new Set(['.js', '.mjs', '.ts', '.css']);

export const DEFAULT_ROOTS = ['dist-shell', 'dist', 'public', 'data', 'src', '.'];

const ALLOW_FILE = join(ROOT, 'scripts/lib/church-wording-allow.json');
export function loadAllow() {
  if (!existsSync(ALLOW_FILE)) return [];
  return JSON.parse(readFileSync(ALLOW_FILE, 'utf8')).allow;
}

/** An allow entry: { file: regex source (on the ROOT-relative path), term: TERMS id,
 *  match: substring the hit's string must contain, class: 'allowed', why } */
function allowedBy(allow, file, term, text) {
  return allow.find((a) => a.term === term && new RegExp(a.file).test(file) && text.includes(a.match)) ?? null;
}

function* walk(dir) {
  let names;
  try { names = readdirSync(dir); } catch { return; }
  for (const n of names.sort()) {
    const p = join(dir, n);
    const rel = relative(ROOT, p).split('\\').join('/');
    if (SKIP.some((r) => r.test(rel))) continue;
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (TEXT_EXT.has(extname(n))) yield rel;
  }
}

function* strings(v, path = '') {
  if (typeof v === 'string') yield [path, v];
  else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* strings(v[i], `${path}[${i}]`);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* strings(x, path ? `${path}.${k}` : k);
}

/** All hits in one file. */
export function scanFile(rel, allow = loadAllow()) {
  const abs = join(ROOT, rel);
  const src = readFileSync(abs, 'utf8');
  const ext = extname(rel);
  const isScripture = SCRIPTURE.some((r) => r.test(rel));
  const isCode = CODE_EXT.has(ext);
  /** units: [key, text] */
  let units;
  if (ext === '.json') {
    try { units = [...strings(JSON.parse(src))]; } catch { units = [['', src]]; }
  } else {
    // code / html: per line, context window around each hit
    units = src.split('\n').map((l, i) => [`L${i + 1}`, l]);
    // comments in code are not shipped text (the minifier drops them)
    if (isCode) units = units.filter(([, l]) => !COMMENT.test(l));
  }
  const hits = [];
  for (const [key, text] of units) {
    for (const t of TERMS) {
      if (t.prosOnly && (isCode || ext === '.html')) continue;
      t.re.lastIndex = 0;
      let m;
      while ((m = t.re.exec(text))) {
        const a = Math.max(0, m.index - 50), b = Math.min(text.length, m.index + m[0].length + 50);
        const ctx = (a ? '…' : '') + text.slice(a, b) + (b < text.length ? '…' : '');
        let cls, why, allowIdx;
        if (isScripture || SCRIPTURE_KEYS.some(([f, k]) => f.test(rel) && k.test(key))) cls = 'scripture';
        else if (NOT_SHIPPED.some((r) => r.test(rel))) cls = 'unshipped';
        else {
          const al = allowedBy(allow, rel, t.id, text);
          if (al) { cls = al.class ?? 'allowed'; why = al.why; allowIdx = allow.indexOf(al); }
          else cls = t.cls;
        }
        hits.push({ file: rel, key, term: t.id, found: m[0], cls, why, allowIdx, ctx: ctx.length > 400 ? ctx.slice(0, 400) : ctx });
      }
    }
  }
  return hits;
}

/** Scan roots (relative to ROOT). '.' means the top-level *.html pages only. */
export function scan(roots = DEFAULT_ROOTS) {
  const allow = loadAllow();
  const hits = [];
  for (const r of roots) {
    if (r === '.') {
      for (const n of readdirSync(ROOT)) if (n.endsWith('.html')) hits.push(...scanFile(n, allow));
      continue;
    }
    if (!existsSync(join(ROOT, r))) continue;
    for (const rel of walk(join(ROOT, r))) hits.push(...scanFile(rel, allow));
  }
  return hits;
}

export function tally(hits) {
  const byTerm = {};
  for (const h of hits) {
    const root = h.file.startsWith('dist-shell/') ? 'dist-shell' : h.file.startsWith('dist/') ? 'dist'
      : h.file.startsWith('public/') ? 'public' : 'source';
    const row = (byTerm[h.term] ??= {});
    const k = `${root}:${h.cls}`;
    row[k] = (row[k] ?? 0) + 1;
  }
  return byTerm;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const roots = arg('--roots')?.split(',') ?? DEFAULT_ROOTS;
  const hits = scan(roots);
  const out = arg('--json');
  if (out) writeFileSync(out, JSON.stringify({ roots, hits, tally: tally(hits) }, null, 1));
  const t = tally(hits);
  const cols = [...new Set(Object.values(t).flatMap((r) => Object.keys(r)))].sort();
  console.log(['term', ...cols].join('\t'));
  for (const [term, r] of Object.entries(t)) console.log([term, ...cols.map((c) => r[c] ?? '')].join('\t'));
  const prose = hits.filter((h) => h.cls === 'prose');
  console.log(`\n${hits.length} hits; prose ${prose.length}, unsure ${hits.filter((h) => h.cls === 'unsure').length}`);
  if (process.argv.includes('--prose')) for (const h of prose) console.log(`${h.file}  ${h.key}  [${h.term}]  ${h.ctx}`);
  process.exitCode = 0;
}
