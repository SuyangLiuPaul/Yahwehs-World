// The gallery website and native shell use the same transformed HTML and TS.
// Audit translation records at their definitions, before t() can mask a missing value.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import * as OpenCC from 'opencc-js';
import { transformGalleryHtml, galleryInput, GAME_PAGES, WALK_PAGES } from './lib/vite-gallery-surface.mjs';
import { LANGS as pwaLangs } from './lib/pwa-build.mjs';
import { CJK_RUN } from './lib/zh-strings.mjs';

const read = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const langs = ['en', 'zh-Hans', 'zh-Hant', 'ru'];
const findings = [];
const report = (type, lang, site, value) => findings.push({ type, lang, site, value });
// These clauses use a title (or quote the Synodal edition), verified against
// the paired passage. Remove just the reviewed clause, so another occurrence
// in the same caption still triggers review.
const titles = [
  'Яхве Господу моему', 'Молитва Господня', 'Господь субботы', 'Господин субботы',
  'Господь является ночью', 'Вечеря Господня', 'Стойте в Господе', 'Пришествие Господа',
  'День Господень', 'Гнев Господа тяжело переносить', 'Господь приходит в свой храм',
  'как повелел ему Господь Бог', 'день сей свят Господу нашему', '«Господь»',
  'Услышь меня, Господи, услышь меня ныне в огне', 'веяние тихого ветра, и там Господь',   // 1 Kings 18:36, 19:12, the Synodal edition itself
  'повиноваться мужьям, как Господу', // Eph 5:22, 'as to the Lord'; the Synodal has «как Господу»
  'услышав рассказ сна и толкование его, поклонился Господу', // Judges 7:15, verbatim rst-yhwh. Gideon's speech in the same verse uses Яхве.
  'В ту ночь Господь отнял сон от царя',   // Esther 6:1, the Synodal edition itself, after the Greek
];
const categories = ['homeLabel', 'missing', 'identical', 'literal', 'placeholders', 'simplified', 'divineName', 'creedal', 'review', 'lengthRisk'];
const table = json('public/data/zh-hant.json');
const hant = s => s == null ? s : table.phrases[s] ?? s.replace(CJK_RUN, run => table.phrases[run] ?? [...run].map(c => table.chars[c] ?? c).join(''));
const convert = OpenCC.Converter({ from: 'cn', to: 'tw' });
const ambiguous = new Set('后里干发台只系制钟面复历板谷丑松咸范曲尽借划卷折苏注致御志表胡斗出着价别征仆岳占游裏凶');
const simplified = new Map();
function hasSimplified(s) {
  return [...s].some(c => {
    if (!/\p{Script=Han}/u.test(c) || ambiguous.has(c)) return false;
    if (!simplified.has(c)) simplified.set(c, convert(c) !== c);
    return simplified.get(c);
  });
}
const proper = new Set(["Yahweh's World", 'Yahweh’s World', 'English', '简体中文', '繁體中文', 'Русский', 'CC0', "雅偉之言 · Yahweh's Words", "雅偉之劍 · Yahweh's Sword", 'OpenBible.info', '· CC BY 4.0 ·' ]);
const slots = s => (s.match(/\{[\w.]+\}|%(?:\d+\$)?[sd]/g) ?? []).sort().join(' ');
function terms(s, lang, site) {
  if (/\bLORD\b|耶和[华華]/.test(s) || /Сказал Господь Господу моему/i.test(s) || /The Lord Says to My Lord/i.test(s))
    report('divineName', lang, site, s);
  const namedJesus = /Господ(?:ь|а|у|ом|е|и) (?:наш(?:его|ему|им|ем)? )?Иисус[а-яё]*/gu;
  const remainder = s.includes('Господ')
    ? titles.reduce((text, allowed) => text.replaceAll(allowed, ''), s.replace(namedJesus, '')) : '';
  if (/Господ[а-яё]*/u.test(remainder) && !/Сказал Господь Господу моему/.test(s))
    report('review', 'ru', site, s);
  if (/\btrinit\w*|\btriune\b|三位一[体體]|位格|троиц|триедин|ипостас/iu.test(s)) report('creedal', lang, site, s);
}
// The approved Russian tab label wraps at large sizes (tests/gallery/navigation.test.ts).
const homeLabels = ['Home', '首页', '首頁', 'Главная'];
function checkHome(site, labels) {
  for (const [i, label] of labels.entries()) {
    if (label !== homeLabels[i]) report('homeLabel', langs[i], site, label);
  }
}
checkHome('PWA Home shortcut', langs.map(lang => pwaLangs[lang].shortcuts.find(([, url]) => url === '/')?.[0]));

function row(site, en, zh, ru, traditional = hant(zh), button = false) {
  if (en === 'Home') checkHome(site, [en, zh, traditional, ru]);
  for (const [i, s] of [en, zh, traditional, ru].entries()) {
    const lang = langs[i];
    if (!s?.trim()) { report('missing', lang, site, en); continue; }
    if (i && en === s && /[a-z]/i.test(s) && !proper.has(s)) report('identical', lang, site, s);
    if (i && en && slots(s) !== slots(en)) report('placeholders', lang, site, s);
    if (i === 2 && !proper.has(s) && hasSimplified(s)) report('simplified', lang, site, s);
    if (i === 3 && button && en && !(en === 'Home' && s === 'Главная') && [...s].length > 1.6 * [...en].length) report('lengthRisk', lang, site, en + ' / ' + s);
    terms(s, lang, site);
  }
}
function files(dir, suffix) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const p = dir + '/' + d.name;
    return d.isDirectory() ? files(p, suffix) : p.endsWith(suffix) ? [p] : [];
  });
}
const literal = n => n && ts.isStringLiteralLike(n) ? n.text : undefined;
const staticRu = new Map();
const releasedWalk = new Set(WALK_PAGES.map(w => w.id));
const sources = [...files('src/gallery', '.ts'), ...files('src/shell', '.ts'), ...files('src/games', '.ts').filter(p => !p.endsWith('/lab.ts')),
  ...files('src/walk/ui', '.ts'), ...files('src/walk/ru-static', '.ts'), 'src/walk/gallery-walk.ts', 'src/walk/main.ts', 'src/walk/tour.ts',
  ...[...releasedWalk].filter(id => id !== 'tabernacle').flatMap(id => ['main', 'tour'].map(s => 'src/walk/' + id + '-' + s + '.ts')),
  'src/reader/strings.ts'];
const uiButtons = new Set('read take build undo show assist settings quests learn close next skip start continue again confirm cancel retry back replay look resume shelf dark light paper themeAuto reduced full auto walk'.split(' '));
// Include labels used by newly added game buttons. Segmented controls select
// their labels by key at runtime and are covered by the explicit set above.
function findButtonKeys(node) {
  if (ts.isCallExpression(node)) {
    const fn = node.expression.getText();
    const index = fn === 'button' ? 0 : fn === 'gbtn' || fn === 'el' && literal(node.arguments[0]) === 'button' ? 2 : -1;
    const text = node.arguments[index];
    if (text) {
      function collect(n) {
        if (ts.isCallExpression(n) && n.expression.getText() === 'label') {
          const arg = n.arguments[0];
          for (const key of ts.isConditionalExpression(arg) ? [arg.whenTrue, arg.whenFalse] : [arg]) {
            if (literal(key)) uiButtons.add(key.text);
          }
        }
        ts.forEachChild(n, collect);
      }
      collect(text);
    }
  }
  ts.forEachChild(node, findButtonKeys);
}
for (const file of sources.filter(f => f.startsWith('src/games/'))) {
  findButtonKeys(ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true));
}
const dynamic = Symbol('computed');
function value(n) {
  if (!n) return undefined;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map(p => '{' + p.expression.getText().replace(/\.(?:en|zh|ru)$/, '') + '}' + p.literal.text).join('');
  return literal(n) ?? dynamic;
}
function record(site, values, button) {
  // Computed readings come from other records. Still check arity at the call.
  if (values.includes(dynamic)) {
    for (const [i, v] of values.entries()) if (v === undefined) {
      report('missing', ['en','zh-Hans','ru'][i], site, 'computed call');
      if (i === 1) report('missing', 'zh-Hant', site, 'computed call');
    }
  } else row(site, ...values, undefined, button);
}
function inspectText(n, site) {
  if (!n) return;
  if (ts.isConditionalExpression(n)) {
    inspectText(n.whenTrue, site);
    inspectText(n.whenFalse, site);
  } else if (ts.isTemplateExpression(n)) {
    hard(site, n.head.text + n.templateSpans.map(s => s.literal.text).join(' '));
  } else hard(site, literal(n));
}
const fragments = [];
function htmlLiteral(node) {
  if (ts.isTemplateExpression(node)) return node.head.text + node.templateSpans.map(p => '0' + p.literal.text).join('');
  return literal(node);
}
function hard(site, s) {
  if (s && /[a-z]{2}/i.test(s) && !proper.has(s)) report('literal', 'en', site, s);
}
for (const file of sources) {
  const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  function visit(n) {
    const site = file + ':' + (ast.getLineAndCharacterOfPosition(n.getStart()).line + 1);
    if (ts.isCallExpression(n)) {
      const fn = n.expression.getText(), a = n.arguments;
      if (fn === 't' || fn === 'tr' && file.endsWith('/credits.ts')) record(site, [value(a[0]), value(a[1]), value(a[2])]);
      if (fn === 'r' && file === 'src/reader/strings.ts' || fn === 'four' && file === 'src/gallery/media.ts') row(site, literal(a[0]), literal(a[1]), literal(a[3]), literal(a[2]) ?? '');
      if (fn === 'registerStaticRu') {
        const map = new Map(a[0].properties.map(p => [p.name.text, literal(p.initializer)]));
        staticRu.set(file.split('/').pop().replace('.ts',''), map);
      }
      if (fn.endsWith('.setAttribute') && ['aria-label','title','alt','placeholder'].includes(literal(a[0]))) hard(site, literal(a[1]));
      if (fn === 'el' || fn === 'gbtn') inspectText(a[2], site);
      if (fn === 'button' || fn === 'link' || fn.endsWith('.createTextNode')) inspectText(a[0], site);
      if (fn === 'ibtn') inspectText(a[1], site);
    }
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && /\.(textContent|innerText|title|placeholder|alt)$/.test(n.left.getText())) inspectText(n.right, site);
    if (ts.isBinaryExpression(n) && /\.innerHTML$/.test(n.left.getText())) {
      const markup = htmlLiteral(n.right);
      if (markup) fragments.push({ site, markup });
    }
    if (ts.isArrayLiteralExpression(n) && file.startsWith('src/walk/') && ts.isArrayLiteralExpression(n.parent) &&
        ts.findAncestor(n.parent, p => ts.isVariableDeclaration(p) && p.name.getText().toLowerCase() === 'tally')) {
      record(site, [1,2,4].map(i => value(n.elements[i])));
    }
    if (ts.isObjectLiteralExpression(n)) {
      const props = Object.fromEntries(n.properties.filter(ts.isPropertyAssignment).map(p => [p.name.text, p.initializer]));
      // Locale-to-edition maps select identifiers, not prose.
      const editionMap = 'zh-Hans' in props && Object.values(props).every(n =>
        ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'].includes(literal(n)));
      if (!editionMap && [props['zh-Hans'], props['zh-Hant']].some(n => literal(n) !== undefined)) {
        row(site, literal(props.en), literal(props['zh-Hans']), literal(props.ru), literal(props['zh-Hant']) ?? '');
      } else if (!editionMap && ['en','zh','ru'].some(k => literal(props[k]) !== undefined)) record(site, ['en','zh','ru'].map(k => value(props[k])));
      if (file.endsWith('/ui/strings.ts') && n.parent.name?.getText() === 'HANT') {
        for (const [key, v] of Object.entries(props)) {
          const text = literal(v);
          if (text === undefined) continue;
          terms(text, 'zh-Hant', site + ' ' + key);
          if (hasSimplified(text)) report('simplified', 'zh-Hant', site + ' ' + key, text);
        }
      }
      if (file.endsWith('/ui/strings.ts') || n.parent.name?.getText() === 'ANIMAL_NAMES') for (const [k,v] of Object.entries(props))
        if (ts.isArrayLiteralExpression(v)) record(site + ' ' + k, [0,1,2].map(i => value(v.elements[i])), uiButtons.has(k));
    }
    ts.forEachChild(n, visit);
  }
  visit(ast);
}
function walk(v, site, fn) {
  if (typeof v === 'string') fn(v, site);
  else if (v && typeof v === 'object') for (const [k, child] of Object.entries(v)) walk(child, site + '.' + k, fn);
}
function records(v, site) {
  if (!v || typeof v !== 'object') return;
  if (['en','zh','ru'].some(k => typeof v[k] === 'string')) row(site, v.en, v.zh, v.ru);
  else for (const [k, child] of Object.entries(v)) records(child, site + '.' + k);
}
for (const id of ['ark','temple','tabernacle']) {
  records(json('src/games/data/' + id + '.json'), id);
  for (const [quest, readings] of Object.entries(json('public/data/games/' + id + '-cards.json'))) {
    const editions = ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'];
    const count = Math.max(1, ...editions.map(ed => readings[ed]?.length ?? 0));
    for (let i = 0; i < count; i++) {
      const [en, hans, hant, ru] = editions.map(ed => readings[ed]?.[i]?.text);
      row(id + '.' + quest + '.card.' + i, en, hans, ru, hant ?? '');
    }
  }
}
const events = json('public/data/gallery/index.json').ev;
const summaries = json('public/data/gallery/summaries.json');
for (let i = 0; i < Math.max(events.length, ...['zh','en','ru'].map(k => summaries[k]?.length ?? 0)); i++) {
  const [id,,,, zh, en,,, ru] = events[i] ?? [];
  row((id ?? i) + '.title', en, zh, ru);
  row((id ?? i) + '.summary', summaries.en?.[i], summaries.zh?.[i], summaries.ru?.[i]);
}
// Walker dialogue is keyed by locale first. Compare the union, including a
// field introduced by just one translator.
for (const [line, readings] of Object.entries(json('public/data/walker-lines.json'))) {
  const keys = new Set(Object.values(readings).flatMap(r => Object.keys(r)));
  for (const key of keys) row('walker.' + line + '.' + key, readings.en?.[key], readings['zh-Hans']?.[key],
    readings.ru?.[key], readings['zh-Hant']?.[key] ?? '');
}
for (const file of files('public/data', '.json')) {
  // The reader's Scripture editions are verse text, not app prose: Synodal «Господь» and the other editions' own
  // renderings are the translators' words (tests/gallery/church-wording.test.ts owns the rules for what the app writes).
  // They exist only where reader:data has run, so scanning them would make this audit depend on the checkout.
  if (file.startsWith('public/data/reader/')) continue;
  // Aligned readings were already checked above. Visit other fields too,
  // including metadata and future additions in those same files.
  walk(json(file), file, (s, site) => {
    const field = site.slice(file.length + 1);
    if (file === 'public/data/gallery/index.json' && /^ev\.\d+\.(4|5|8)$/.test(field)) return;
    if (file === 'public/data/gallery/summaries.json' && /^(en|ru|zh)\.\d+$/.test(field)) return;
    if (file === 'public/data/walker-lines.json' && /^\w+\.(en|zh-Hans|zh-Hant|ru)\.[^.]+$/.test(field)) return;
    if (file.startsWith('public/data/games/') && /-cards\.json$/.test(file) && /\.\d+\.text$/.test(field) && !field.includes('.takes.')) return;
    const lang = /[а-яё]/i.test(s) ? 'ru' : /\p{Script=Han}/u.test(s) ? (/hant|cuvt|yhwh-tr|zhHant/i.test(site) ? 'zh-Hant' : 'zh-Hans') : 'en';
    terms(s, lang, site);
  });
}

// Parse the actual published page markup (including generated shell and loading screen).
// Python's standard HTML parser decodes entities and handles multiline attributes and nested elements.
const pages = Object.values(galleryInput('.'));
const markup = pages.map(file => transformGalleryHtml(read(file), file));
// The full surface serves the checked-in game shells directly.
for (const { file } of GAME_PAGES) {
  pages.push(file);
  markup.push(read(file));
}
for (const fragment of fragments) {
  pages.push(fragment.site);
  markup.push(fragment.markup);
}
const parsed = JSON.parse(execFileSync('python3', ['scripts/lib/i18n-html.py'], {
  input: JSON.stringify(markup), maxBuffer: 16e6,
}));
// The fallback pages have their own markup and use one span per locale.
const fallbacks = files('src/pwa', '.html');
const fallbackNodes = JSON.parse(execFileSync('python3', ['scripts/lib/i18n-html.py'], {
  input: JSON.stringify(fallbacks.map(read)),
}));
for (const [i, nodes] of fallbackNodes.entries()) {
  for (const [j, node] of nodes.entries()) {
    if (node.tag !== 'a' || node.attrs.href !== '/') continue;
    const children = nodes.filter(n => n.parent === j);
    checkHome(fallbacks[i], ['en', 'hans', 'hant', 'ru'].map(lang =>
      children.find(n => n.attrs.class?.split(/\s+/).includes(lang))?.text));
  }
}

// The walk's first-paint Home link is localized by an inline script.
const walkFile = 'scripts/lib/walk-navigation.mjs';
const walkAst = ts.createSourceFile(walkFile, read(walkFile), ts.ScriptTarget.Latest, true);
function inspectWalkHome(n) {
  if (ts.isVariableDeclaration(n) && n.name.getText() === 'homeLabel') {
    const args = n.initializer && ts.isCallExpression(n.initializer) ? n.initializer.arguments : [];
    checkHome(walkFile, langs.map((_, i) => literal(args[i])));
  }
  ts.forEachChild(n, inspectWalkHome);
}
inspectWalkHome(walkAst);

for (const [i, nodes] of parsed.entries()) {
  const file = pages[i], walkId = file.replace('.html','');
  for (const [j, {tag, attrs: a, text, parent}] of nodes.entries()) {
    const site = file + ' ' + (a.id ?? tag + '#' + j);
    // Feedback's offscreen, aria-hidden bot trap is never presented to a reader.
    if (nodes[parent]?.attrs.class === 'fb-hp' && nodes[parent].attrs['aria-hidden'] === 'true') continue;
    let host = nodes[j];
    while (host && host.tag !== 'button' && host.tag !== 'a') host = nodes[host.parent];
    const button = host?.tag === 'button' || /\b(?:tb|tab|gx-btn)\b/.test(host?.attrs.class ?? '');
    for (const prefix of ['data-', 'data-aria-']) {
      if (!['en','zh','ru'].some(k => prefix + k in a)) continue;
      const en = a[prefix+'en'];
      const ru = a[prefix+'ru'] ?? (prefix === 'data-' && releasedWalk.has(walkId) ? staticRu.get(walkId)?.get(en) ?? staticRu.get('common')?.get(en) : undefined);
      row(site, en, a[prefix+'zh'], ru, undefined, button && prefix === 'data-');
    }
    if (a.class?.split(/\s+/).includes('tri')) {
      const children = nodes.filter(n => n.parent === j);
      const get = cls => children.find(n => n.attrs.class === cls)?.text;
      if (children.some(n => n.attrs.class?.startsWith('l-'))) row(site,get('l-en'),get('l-hans'),get('l-ru'),get('l-hant') ?? '',button);
    }
    if (!('data-en' in a) && !['script','style','kbd'].includes(tag) && !/\bl-(en|hans|hant|ru)\b/.test(a.class ?? '')) hard(site, text.trim());
    for (const k of ['aria-label','title','alt','placeholder']) if (a[k] && !(k==='aria-label' && ('data-aria-en' in a || tag==='canvas' && 'data-en' in a))) hard(site+' @'+k,a[k]);
  }
}
for (const f of findings) console.log(f.type, f.lang, f.site, String(f.value ?? '').slice(0,130));
console.table(Object.fromEntries(categories.map(c => [c, Object.fromEntries(langs.map(l => [l, findings.filter(f => f.type === c && f.lang === l).length]))])));
process.exitCode = findings.some(f => !(f.type === 'review' && f.site === 'isaiah-35-1.summary' && f.value === 'Прекрасная поэма надежды для пустыни и радости; Иоанн Креститель ссылается на неё, готовя путь Господа.')) ? 1 : 0;
