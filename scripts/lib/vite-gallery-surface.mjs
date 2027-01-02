import { checkedId } from '../../src/imported.ts';
import { places } from '../../src/gallery/activities.ts';
import { isOpenWalk } from '../../src/gallery/walks.ts';
import { GAMES, isOpenGame } from '../../src/gallery/games.ts';
import { writeWebCsp } from './web-csp.mjs';
// The gallery surface: one build flag, three pages.
//
//   VITE_SURFACE=gallery npm run build      home + gallery + picture page + reader; nothing else is built
//   npm run build                           the full surface, as before (the globe is the home page)
//
// handoff/fable-gallery-release-2026-11-03.md §1.2-1.3. Nothing hidden is deleted: the globe, the walks,
// the figures, the panorama and the labs stay in the repo, stay under `npm run dev` and stay built by the
// full surface. This file is the whole boundary, so the diff shows it in one place:
//
//   INPUT       index.html (the globe) is replaced by home.html, written out as /index.html; scenes.html is
//               replaced by gallery-scenes.html, written out as /scenes.html; gallery-bible.html (the reader module's chapter view, src/reader)
//               is written out as /bible.html. The five 3D walks the owner approved for 1.0.0 (2026-11-22: tabernacle, temple, ark,
//               palace, nehemiah) are built under their own names with the same bar (WALK_PAGES), and since
//               2027-01-01 Herod's temple and Jericho; and the others since, the New Jerusalem and Capernaum last (OPEN_WALKS).
//   NAV         the shell block of every page becomes the three-item gallery shell (首页 · 圣经 · 画卷);
//               the head block, loading-screen guard and font link are the ones scripts/build-shell.mjs owns.
//   PUBLISH     models, figures, materials, film, the geo files and the like are not copied into dist/, except the few files the seven
//               walks load (PUBLISH_INCLUDE: their surface textures, the laver, the six figures on the ark, the tabernacle's film).
//   URLS        dist/_redirects: 302 (not 301: they come back) for every hidden page; /gallery and /pictures
//               301 to /scenes.html. dist/p/<id>/index.html: one small page per picture, so a shared picture
//               link unfurls with its own title and image and then opens /scenes.html#p=<id>.
//   INSTALL     dist/sw.js, dist/offline.html, dist/manifest*.webmanifest and a build id in the three pages (scripts/lib/pwa-build.mjs,
//               docs/gallery-pwa.md); the head block below carries the manifest link, the Apple web-app tags and the standalone flag.
//   CRAWL       dist/sitemap.xml and dist/robots.txt list the three pages and the 1,444 /p/<id> pages.
//
// The hash links the globe used to take (/#ref=, /#event=, /#journey=) cannot be redirected by a server;
// home.html carries the forwarder that does it before first paint (tested by scripts/verify-redirects.mjs).
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { START, END, HEAD, HEAD_END, GUARD, WALK_NAVIGATION, FONTS } from '../build-shell.mjs';
import { buildPwa } from './pwa-build.mjs';
import { NAME_HANS, NAME_HANT, PRODUCT_NAMES, wordmarkLockup } from './product-name.mjs';
import { LANGS } from './languages.mjs';
import { TEST_SITE } from './vite-shell-target.mjs';
import { GAME_PAGES, gameShell } from './game-pages.mjs';
import { FIRST_PAGES, firstTableScript } from './hant-first.mjs';
export { GAME_PAGES };

const WORDMARK = PRODUCT_NAMES.wordmark;

export const SURFACE = process.env.VITE_SURFACE === 'gallery' ? 'gallery' : 'full';
export const ORIGIN = 'https://world.yahwehword.com';

/** Source page -> the file name it is published under. */
export const RENAME = { 'home.html': 'index.html', 'gallery-scenes.html': 'scenes.html', 'gallery-bible.html': 'bible.html' };

/** The pages a reader of the gallery build can reach, by input name. */
export const galleryInput = (root) => ({
  main: join(root, 'home.html'),
  explore: join(root, 'explore.html'),
  scenes: join(root, 'gallery-scenes.html'),
  bible: join(root, 'gallery-bible.html'),
  camp: join(root, 'camp.html'),   // the camp of Israel (src/camp): a flat board, no 3D
  ...Object.fromEntries(GAME_PAGES.map(g=>[`game-${g.id}`,join(root,g.file)])),
  // 'walk-' names their bundles assets/walk-<id>-<hash>.js, which is how the web precache leaves them out (scripts/lib/pwa-build.mjs)
  ...Object.fromEntries(WALK_PAGES.map((w) => [`walk-${w.id}`, join(root, w.file)])),
});

/** The walks in this release (src/gallery/walks.ts is the same list, for the pages). Labels are the bar's: short. */
// `read`: the passage in the gallery's Bible reader, replacing the full surface's "This passage on the globe" (the globe is not in
// this release). `scene`: the picture of the same place. The page markup is shared with the full surface, so the swap happens here.
export const WALK_PAGES = [
  { id: 'tabernacle', file: 'tabernacle.html', pg: ['Tabernacle', '会幕', 'Скиния'], load: ['Raising the tabernacle…', '正在支搭会幕…', '正在支搭會幕…', 'Ставим скинию…'],
    read: ['Exodus%2026:1', 'Read Exodus 26', '读出埃及记 26 章', 'Читать: Исход 26'], scene: 'exodus-25-1' },
  { id: 'temple', file: 'temple.html', pg: ["Solomon's temple", '圣殿', 'Храм'], load: ['Building the temple…', '正在建造圣殿…', '正在建造聖殿…', 'Строим храм…'],
    read: ['1%20Kings%206:2', 'Read 1 Kings 6', '读列王纪上 6 章', 'Читать: 3 Царств 6'], scene: '1-kings-6-1' },
  { id: 'ark', file: 'ark.html', pg: ["Noah's ark", '方舟', 'Ковчег'], load: ['Building the ark…', '正在建造方舟…', '正在建造方舟…', 'Строим ковчег…'],
    read: ['Genesis%206:15', 'Read Genesis 6', '读创世记 6 章', 'Читать: Бытие 6'], scene: 'genesis-6-9' },
  { id: 'palace', file: 'palace.html', pg: ["Solomon's palace", '王宫', 'Дворец'], load: ['Building the palace…', '正在建造王宫…', '正在建造王宮…', 'Строим дворец…'],
    read: ['1%20Kings%207:2', 'Read 1 Kings 7', '读列王纪上 7 章', 'Читать: 3 Царств 7'], scene: '1-kings-7-1' },
  { id: 'nehemiah', file: 'nehemiah.html', pg: ["Nehemiah's Jerusalem", '尼希米的耶路撒冷', 'Иерусалим Неемии'], load: ['Rebuilding the wall…', '正在重修城墙…', '正在重修城牆…', 'Восстанавливаем стену…'],
    read: ['Nehemiah%203:1', 'Read Nehemiah 3', '读尼希米记 3 章', 'Читать: Неемия 3'], scene: 'nehemiah-3-1' },
  { id: 'herod', file: 'herod.html', pg: ["Herod's temple", '希律圣殿', 'Храм Ирода'], load: ["Raising Herod's temple…", '正在建造希律圣殿…', '正在建造希律聖殿…', 'Строим храм Ирода…'],
    read: ['Mark%2013:1', 'Read Mark 13', '读马可福音 13 章', 'Читать: Марк 13'], scene: 'mark-13-1' },
  { id: 'jericho', file: 'jericho.html', pg: ['Jericho', '耶利哥', 'Иерихон'], load: ['Building Jericho…', '正在建造耶利哥…', '正在建造耶利哥…', 'Строим Иерихон…'],
    read: ['Joshua%206:1', 'Read Joshua 6', '读约书亚记 6 章', 'Читать: Иисус Навин 6'], scene: 'joshua-6-1' },
  { id: 'sinai', file: 'sinai.html', pg: ['Mount Sinai', '西乃山', 'Гора Синай'], load: ['Building Mount Sinai…', '正在建造西乃山…', '正在建造西乃山…', 'Строим гору Синай…'],
    read: ['Exodus%2019:1', 'Read Exodus 19', '读出埃及记 19 章', 'Читать: Исход 19'], scene: 'exodus-19-1' },
  { id: 'ezekiel', file: 'ezekiel.html', pg: ["Ezekiel's temple", '以西结圣殿', 'Храм Иезекииля'], load: ["Measuring Ezekiel's temple…", '正在丈量以西结圣殿…', '正在丈量以西結聖殿…', 'Измеряем храм Иезекииля…'],
    read: ['Ezekiel%2040:1', 'Read Ezekiel 40', '读以西结书 40 章', 'Читать: Иезекииль 40'], scene: 'ezekiel-40-1' },
  { id: 'crossing', file: 'crossing.html', pg: ['The crossing of the sea', '过海', 'Переход через море'], load: ['Going down to the sea…', '正在走到海边…', '正在走到海邊…', 'Идём к морю…'],
    read: ['Exodus%2014:21', 'Read Exodus 14', '读出埃及记 14 章', 'Читать: Исход 14'], scene: 'exodus-14-1' },
  { id: 'babylon', file: 'babylon.html', pg: ['Babylon of the exiles', '被掳之地巴比伦', 'Вавилон времён плена'], load: ['Building Babylon…', '正在建造巴比伦…', '正在建造巴比倫…', 'Строим Вавилон…'],
    read: ['Daniel%201:1', 'Read Daniel 1', '读但以理书 1 章', 'Читать: Даниил 1'], scene: 'psalms-137-1' },
  { id: 'capernaum', file: 'capernaum.html', pg: ['Capernaum by the lake', '湖边的迦百农', 'Капернаум у озера'], load: ['Walking down to the lake…', '正在走到湖边…', '正在走到湖邊…', 'Спускаемся к озеру…'],
    read: ['Mark%201:16', 'Read Mark 1', '读马可福音 1 章', 'Читать: От Марка 1'], scene: 'mark-1-16' },
  { id: 'bethlehem', file: 'bethlehem.html', pg: ['Bethlehem', '伯利恒', 'Вифлеем'], load: ['Going up to Bethlehem…', '正在上伯利恒去…', '正在上伯利恆去…', 'Поднимаемся в Вифлеем…'],
    read: ['Ruth%201:22', 'Read Ruth 1', '读路得记 1 章', 'Читать: Руфь 1'], scene: 'ruth-2-1' },
  { id: 'egypt', file: 'egypt.html', pg: ['Joseph’s Egypt', '约瑟时代的埃及', 'Египет при Иосифе'], load: ['Going down to Egypt…', '正在下到埃及去…', '正在下到埃及去…', 'Идём в Египет…'],
    read: ['Genesis%2041:46', 'Read Genesis 41', '读创世记 41 章', 'Читать: Бытие 41'], scene: 'genesis-41-38' },
  { id: 'voyage', file: 'voyage.html', pg: ['Paul’s voyage', '保罗的航程', 'Плавание Павла'], load: ['Making the ship ready…', '正在预备船…', '正在預備船…', 'Готовим корабль…'],
    read: ['Acts%2027:14', 'Read Acts 27', '读使徒行传 27 章', 'Читать: Деяния 27'], scene: 'acts-27-13' },
  { id: 'new-jerusalem', file: 'new-jerusalem.html', pg: ['The New Jerusalem', '新耶路撒冷', 'Новый Иерусалим'], load: ['Opening the New Jerusalem…', '正在展开新耶路撒冷…', '正在展開新耶路撒冷…', 'Открываем Новый Иерусалим…'],
    read: ['Revelation%2021:1', 'Read Revelation 21', '读启示录 21 章', 'Читать: Откровение 21'], scene: 'revelation-21-9' },
];
const walkLinks = (w) => `<a class="gate-back" href="/bible.html#ref=${w.read[0]}" data-en="${w.read[1]}" data-zh="${w.read[2]}" data-ru="${w.read[3]}">${w.read[1]}</a>`
  + `\n        <a class="gate-back" href="/scenes.html#p=${w.scene}" data-en="See the scene" data-zh="看这一幕" data-ru="Смотреть сцену">See the scene</a>`
  + (w.id === 'tabernacle' ? `\n        <a class="gate-back" href="/camp.html" data-en="Play: the camp of Israel" data-zh="玩一玩：以色列的营" data-ru="Игра: стан Израиля">Play: the camp of Israel</a>` : '');
export const WALK_FILES = WALK_PAGES.map((w) => w.file);

/** Inside `public/`, relative paths NOT copied into the gallery dist (a name matches itself and everything below it). */
export const PUBLISH_EXCLUDE = [
  'models',                 // glb: the globe, the walks, the figures (56 MB)
  'figures', 'materials', 'film', 'scenes', 'studies', 'cutouts-webp',
  'loading-globe.svg', 'loading-globe-sm.svg', 'icon.svg', 'icon-192.png',
  'data/ne_110m_land.geojson', 'data/ne_50m_coastline.geojson', 'data/ne_50m_lakes.geojson',
  'data/ne_50m_land.geojson', 'data/ne_50m_rivers_lake_centerlines.geojson', 'data/terrain-color.webp',
  'data/places.json', 'data/journeys.json', 'data/inventory.json', 'data/scenes.json',
  'data/events.json',       // the gallery reads data/gallery/*.json
  'data/bible',             // the globe's own Bible data (11 MB + split): the reader module reads data/reader/ (editions, headings)
  'lite',                   // published at the originals' paths instead (LITE below), never as a folder
];
/** ...except these, which the walks load at run time (every one is fetched by src/walk; the size is in docs/gallery-shells.md). */
export const PUBLISH_INCLUDE = [
  'materials',              // five surface textures (src/walk/materials.ts), all five used by the tabernacle, rock and ground by the others
  'film/tabernacle-court-v1.mp4', 'film/tabernacle-court-v1.jpg',  // "The same walk, re-rendered" on the tabernacle's intro
  'models/laver.glb',       // the tabernacle's bronze laver (src/walk/tabernacle.ts)
  'models/ox.glb', 'models/camel.glb', 'models/dove.glb', 'models/raven.glb', 'models/man.glb', 'models/woman.glb', // aboard the ark (src/walk/ark.ts ABOARD)
  'models/ark-animals.glb',  // the beasts of the ark in pairs: 35 kinds, one 0.75 MB vertex-coloured pack (src/walk/ark-animals.ts)
  'models/priest.glb', 'models/lamb.glb', 'models/goat.glb', // the tabernacle's people and animals (src/walk/main.ts; lite copies)
  'models/walkers',          // dynamic rigged people; never baked
  'models/walks-b',         // the throne's lions and the sea's oxen, authored forms (src/walk/palace-throne.ts, temple-setting.ts), 0.2 MB
  'models/cherubim',        // the oracle's standing pair and the cover's kneeling pair (src/walk/cherub-mesh.ts), 1.3 MB
];
/** Smaller copies that the gallery publishes in place of the originals, at the originals' paths: public/lite/<path> stands in
 *  for public/<path>. The ark's six figures (tools/walk/lite-figures.py: quantized geometry, 1024 px colour) and the tabernacle's
 *  film (960 px). It is what lets the walks' assets fit the dist's 300 MiB cap. public/lite/ itself is never published as a folder. */
export const LITE = 'lite';
const under = (rel, x) => rel === x || rel.startsWith(`${x}/`);
/** A folder that holds an included file is walked into, so `models` is not skipped whole when `models/ox.glb` is wanted. */
export const isExcluded = (rel) => PUBLISH_EXCLUDE.some((x) => under(rel, x))
  && !PUBLISH_INCLUDE.some((x) => under(rel, x) || x.startsWith(`${rel}/`));

/** Hidden pages: what a visitor with an old link lands on. */
const HIDDEN = [
  '/figures.html', '/figures-springs.html', '/plan.html',
  '/video.html', '/scene-assembly.html', '/elephant-preview.html', '/previews/*',
];

const ICON = {
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  explore: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  scenes: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>',
  bible: '<path d="M4 5.5c2.7-1.2 5.3-1.2 8 .5 2.7-1.7 5.3-1.7 8-.5V19c-2.7-1.2-5.3-1.2-8 .5-2.7-1.7-5.3-1.7-8-.5z"/><path d="M12 6v13.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  // Same sliders as .i-settings in src/games/icons.css.
  settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM8 14.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z"/>',
};
const svg = (name, cls = 'tb-i', size = 24) =>
  `<svg class="${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

const TABS = [
  { key: 'home', href: '/', icon: 'home', en: 'Home', zh: '首页', ru: 'Главная' },
  { key: 'explore', href: '/explore.html', icon: 'explore', en: 'Explore', zh: '走进去', ru: 'Места' },
  { key: 'scenes', href: '/scenes.html', icon: 'scenes', en: 'Pictures', zh: '画卷', ru: 'Сцены' },
  { key: 'bible', href: '/bible.html', icon: 'bible', en: 'Bible', zh: '圣经', ru: 'Библия' },
];

/** The page a source file stands for, and what its loading screen says. */
const PAGES = {
  ...Object.fromEntries(GAME_PAGES.map(g=>[g.file,{key:'game',game:g,pg:g.title,load:g.load}])),
  'home.html': { key: 'home', pg: ['Home', '首页', 'Главная'], load: ['Opening the scenes…', '正在展开画卷…', '正在展開畫卷…', 'Открываем сцены…'] },
  'explore.html': { key: 'explore', pg: ['Explore', '走进去', 'Места'], load: ['Opening places…', '正在打开…', '正在打開…', 'Открываем места…'] },
  'gallery-scenes.html': { key: 'scenes', pg: ['Pictures', '画卷', 'Сцены'], load: ['Opening the 1,444 scenes…', '正在展开 1,444 幅画卷…', '正在展開 1,444 幅畫卷…', 'Открываем 1 444 сцены…'] },
  'camp.html': { key: 'camp', pg: ['Camp', '以色列的营', 'Стан'], load: ['Opening the camp…', '正在展开以色列的营…', '正在展開以色列的營…', 'Открываем стан…'] },
  'gallery-bible.html': { key: 'bible', pg: ['Bible', '圣经', 'Библия'], load: ['Opening the Bible…', '正在展开圣经…', '正在展開聖經…', 'Открываем Библию…'] },
  // A walk is a place you go INTO from Home (its shelf) or from a picture, so it is none of the three tabs: no tab is
  // current inside a walk (owner's ruling D14, 2026-11-25; Home lit inside a walk read as "you are on Home").
  ...Object.fromEntries(WALK_PAGES.map((w) => [w.file, { key: 'walk', walk: w, pg: w.pg, load: w.load }])),
};

/** fonts.css is in every page's first view; the shipped copy carries no comments or indentation (2.7 KB on the wire). */
function slimFontCss(outDir) {
  const file = join(outDir, 'fonts/fonts.css');
  if (!existsSync(file)) return;
  writeFileSync(file, readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, ''));
}

export function galleryShell(file) {
  const page = PAGES[file];
  const tab = (t) => `      <li><a class="tab" href="${t.href}"${t.key === page.key ? ' aria-current="page"' : ''}>${svg(t.icon, "tb-i", 20)}<span data-en="${t.en}" data-zh="${t.zh}" data-ru="${t.ru}">${t.en}</span></a></li>`;
  const tb = (t) => `    <a class="tb" href="${t.href}"${t.key === page.key ? ' aria-current="page"' : ''}>${svg(t.icon)}<span data-en="${t.en}" data-zh="${t.zh}" data-ru="${t.ru}">${t.en}</span></a>`;
  // Games reserve the whole screen for play. Their Settings sheet hosts the same two bars.
  if (page.game) return gameShell(page.game, { START, END, GUARD, WALK_NAVIGATION }).replace(END,
    `<template id="game-tabs"><nav class="game-tabs"><ol>${TABS.map(tab).join('')}</ol><div>${TABS.map(tb).join('')}</div></nav></template>${END}`);
  return `${START}
  <!-- Gallery surface (scripts/lib/vite-gallery-surface.mjs): the same loading screen and the same bar as the
       full site, with four destinations. -->
  <div id="loading" aria-busy="true">
${page.walk ? `    <div class="ld-walk" aria-hidden="true"><img src="/walks/${page.walk.id}.webp" alt="" width="960" height="540" fetchpriority="high"></div>
    <progress id="loading-progress" max="1" value="0" aria-labelledby="loading-text"></progress>` : `    <i id="loading-bar" aria-hidden="true"></i>
    <div class="ld-mark" aria-hidden="true"><img src="/brand-logo.webp" alt="" width="112" height="112" decoding="async" fetchpriority="high"></div>`}
    <p id="loading-title" class="tri" aria-hidden="true"><i class="l-en">${WORDMARK}</i><i class="l-hans">${NAME_HANS}</i><i class="l-hant">${NAME_HANT}</i><i class="l-ru">${WORDMARK}</i></p>
    <p id="loading-text" class="tri" role="status" aria-live="polite"><i class="l-en">${page.load[0]}</i><i class="l-hans">${page.load[1]}</i><i class="l-hant">${page.load[2]}</i><i class="l-ru">${page.load[3]}</i></p>
    <div id="loading-error" role="alert">
      <p class="tri" style="margin:0"><i class="l-en">Loading did not finish. Check your connection and try again.</i><i class="l-hans">加载没有完成。请检查网络后重试。</i><i class="l-hant">載入沒有完成。請檢查網路後重試。</i><i class="l-ru">Загрузка не завершилась. Проверьте соединение и попробуйте снова.</i></p>
      <button type="button" id="loading-retry" class="tri"><i class="l-en">Try again</i><i class="l-hans">重试</i><i class="l-hant">重試</i><i class="l-ru">Повторить</i></button>
    </div>
  </div>
  <script>${GUARD}</script>
  <script>${WALK_NAVIGATION}</script>
  <noscript><style>#loading{display:none}</style></noscript>

  <nav class="sitenav" aria-label="${WORDMARK}" data-aria-en="${WORDMARK}" data-aria-zh="${NAME_HANS}" data-aria-ru="${WORDMARK}">
    <a class="brand" href="/">
      <img class="brand-logo" src="/brand-logo.webp" alt="" width="34" height="34">
      <span class="brand-words">
        ${wordmarkLockup()}
        <span class="en">${WORDMARK}</span>
        <span class="pg" data-en="${page.pg[0]}" data-zh="${page.pg[1]}" data-ru="${page.pg[2]}">${page.pg[0]}</span>
      </span>
    </a>
    <ol>
${TABS.map(tab).join('\n')}
    </ol>
    <span class="spacer"></span>
    <button type="button" class="gx-search" aria-label="Search" data-aria-en="Search" data-aria-zh="搜索" data-aria-ru="Поиск" data-gx-search aria-haspopup="dialog">${svg('search', 'gx-i', 18)}<span class="gx-search-t" data-en="Chapter, picture, place or game" data-zh="搜经文、画卷、地点或游戏" data-ru="Глава, картина, место или игра">Chapter, picture, place or game</span><kbd aria-hidden="true">⌘K</kbd></button>
    <div class="lang-menu">
      <button type="button" class="gx-iconbtn lang-btn" aria-haspopup="menu" aria-expanded="false">${svg('settings', 'gx-i', 22)}<span class="gx-sr" data-en="Settings" data-zh="设置" data-ru="Настройки">Settings</span></button>
      <div class="lang-pop" role="menu" aria-label="Settings" data-aria-en="Settings" data-aria-zh="设置" data-aria-ru="Настройки" hidden>
        <div class="lp-heading" role="presentation"><span data-en="Language" data-zh="语言" data-ru="Язык">Language</span><span class="lp-current"></span></div>
${LANGS.map((l) => `        <button type="button" role="menuitemradio" aria-checked="false" data-locale="${l.id}" lang="${l.tag}"><span class="lp-n">${l.name}</span><svg class="lp-c" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>`).join('\n')}
        <button type="button" role="menuitem" data-settings aria-haspopup="dialog" data-en="Reading settings" data-zh="阅读设置" data-ru="Настройки чтения">Reading settings</button>
      </div>
    </div>
    ${page.walk || page.key === 'bible' || page.key === 'camp' ? '<button type="button" class="gx-iconbtn gx-help" data-aria-en="Help" data-aria-zh="帮助" data-aria-ru="Помощь" aria-label="Help">?</button>' : ''}
  </nav>
  <nav class="tabbar" aria-label="Sections" data-aria-en="Sections" data-aria-zh="栏目" data-aria-ru="Разделы">
${TABS.map(tb).join('\n')}
  </nav>
${END}`;
}

/** What makes the page installable, written into every gallery page's head: the manifest (the file for the page's language;
 *  the first-paint script below has already set <html lang>), the Apple web-app tags (status bar content runs under the notch and the
 *  bar pads itself with the safe-area inset), the touch icons (opaque: iOS paints a transparent pixel black), the home-screen label,
 *  the build id the page and the worker compare, and html[data-display="standalone"] before first paint. */
const PWA_HEAD = '<link rel="manifest" id="pwa-manifest" href="/manifest.webmanifest">'
  + '<meta name="ydh-build" content="__YDH_BUILD__">'
  + '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">'
  + '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
  + `<meta name="apple-mobile-web-app-title" content="${PRODUCT_NAMES.short.en}">`
  + '<link rel="apple-touch-icon" sizes="120x120" href="/pwa/apple-touch-120.png"><link rel="apple-touch-icon" sizes="152x152" href="/pwa/apple-touch-152.png">'
  + '<link rel="apple-touch-icon" sizes="167x167" href="/pwa/apple-touch-167.png"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">'
  // The RESOLVED reading surface, before anything is drawn. src/gallery/chrome.ts owns the setting; it is a module, so
  // it runs after first paint, and a reader in Paper used to get one frame of navy on every navigation. Same record
  // ('yr.prefs.v1'), same rule as the reader module's resolveTheme: auto -> paper on a light system, dark otherwise.
  + '<script>(function(){try{var d=document.documentElement,p=JSON.parse(localStorage.getItem("yr.prefs.v1")||"{}").theme;'
  + 'if(["dark","light","paper"].indexOf(p)<0)p=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"paper";'
  + 'd.dataset.surf=p;var m=document.querySelector(\'meta[name="theme-color"]\');'
  + 'if(m)m.content={dark:"#0e2b4b",light:"#f8f9fb",paper:"#f4efe4"}[p];'
  + 'if(p!=="dark")d.style.background={light:"#f8f9fb",paper:"#f4efe4"}[p]}catch(e){}})()</script>'
  + '<script>(function(){try{var d=document.documentElement,l=d.lang;'
  + 'if({"zh-Hans":1,"zh-Hant":1,ru:1}[l])document.getElementById("pwa-manifest").href="/manifest."+l+".webmanifest";'
  + 'document.querySelector(\'meta[name="apple-mobile-web-app-title"]\').content=' + JSON.stringify(PRODUCT_NAMES.short) + `[l]||${JSON.stringify(PRODUCT_NAMES.short.en)};`
  + 'if(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)d.dataset.display="standalone"}catch(e){}})()</script>';

/** The full surface's head block, taught Russian: its first-paint language script accepts and detects "ru", and the
 *  loading screen's three-way line gets a fourth reading. (The full pages keep the original block.) */
const GALLERY_HEAD = HEAD
  .replace('var l=localStorage.getItem("ydh.locale");', 'var l=localStorage.getItem("ydh.locale");var hm=/(?:^|[#&])lang=(en|zh-Hans|zh-Hant|ru)(?:&|$)/.exec(location.hash);if(hm)l=hm[1];')
  .replace('if(l!=="en"&&l!=="zh-Hans"&&l!=="zh-Hant"){', 'if(l!=="en"&&l!=="zh-Hans"&&l!=="zh-Hant"&&l!=="ru"){')
  .replace('if(g==="en"||g.indexOf("en-")===0){l="en";break}', 'if(g==="en"||g.indexOf("en-")===0){l="en";break}if(g==="ru"||g.indexOf("ru-")===0){l="ru";break}')
  .replace(HEAD_END, PWA_HEAD + HEAD_END);

/** A 繁體 reader's table of characters, there before the first module runs, so no word is ever drawn in 简体 first. Only a
 *  zh-Hant page writes the tag, in the head: it is asked for at once, holds back nothing the page paints, and, deferred,
 *  runs ahead of the modules (which follow it in the built page). The others get these few bytes and no request. The tag
 *  is spelt in two halves so no reader of the HTML takes it for a script every page loads. If the file cannot be had,
 *  src/locale.ts fetches the table the old way. */
const HANT_TABLE = `<script>if(document.documentElement.lang==="zh-Hant")document.write('<scr'+'ipt defer fetchpriority="high" src="/data/zh-hant.js" data-optional><\\/scr'+'ipt>')</script>`;

/** The head block, the shell block, the surface mark and the two assets every gallery page shares. */
export function transformGalleryHtml(html, file) {
  const page = PAGES[file];
  if (!page) return html;
  // head: pages written for this surface carry a placeholder; the shipped reader already has the block
  if (html.includes('<!-- gallery-head -->')) html = html.replace('<!-- gallery-head -->', GALLERY_HEAD).replace('<!-- gallery-fonts -->', FONTS);
  html = html.replace('<!-- gallery-fonts -->', FONTS);
  // shell
  const a = html.indexOf(START);
  if (a >= 0) {
    const b = html.indexOf(END, a);
    if (b < 0) throw new Error(`${file}: shell:start without shell:end`);
    html = html.slice(0, a) + galleryShell(file) + html.slice(b + END.length);
  } else if (html.includes('<!-- gallery-shell -->')) {
    html = html.replace('<!-- gallery-shell -->', galleryShell(file));
  } else throw new Error(`${file}: no shell block and no <!-- gallery-shell --> placeholder`);
  // the shipped reader (and any page that already carries the full block) gets the Russian-aware one
  if (html.includes('<!-- shell:head -->')) {
    const h0 = html.indexOf('<!-- shell:head -->'), h1 = html.indexOf(HEAD_END, h0);
    if (h1 > h0) html = html.slice(0, html.lastIndexOf('\n', h0) + 1) + GALLERY_HEAD + html.slice(h1 + HEAD_END.length);
  }
  html = html.replace(/\s*<link rel="apple-touch-icon" href="\/apple-touch-icon.png">/, ''); // the sized set in PWA_HEAD replaces it
  html = html.replace(/<html([^>]*)>/, (m, attrs) => (attrs.includes('data-surface') ? m : `<html${attrs} data-surface="gallery">`));
  html = html.replace('</head>', '  <link rel="stylesheet" href="/src/gallery/chrome.css">\n</head>');
  const hantTable = FIRST_PAGES.includes(file) ? firstTableScript(html) : HANT_TABLE; // the page's words are in by now
  html = html.replace('</head>', () => `  ${hantTable}\n</head>`);
  html = html.replace('</body>', '  <script type="module" src="/src/gallery/chrome.ts"></script>\n</body>');
  if (page.game && isOpenGame(page.game.id)) {
    // the picture a shared link to a game shows: the same still as its tile on Home
    const g = GAMES.find((x) => x.id === page.game.id), url = `${ORIGIN}/${page.game.file}`, title = esc(`${g.title.en} · ${g.title.zh}`), about = esc(`${g.ref.en} · ${g.ref.zh}`);
    html = html.replace('</head>', `  <meta property="og:type" content="website"><meta property="og:site_name" content="${WORDMARK}"><meta property="og:title" content="${title}"><meta property="og:description" content="${about}">
  <meta property="og:url" content="${url}"><meta property="og:image" content="${ORIGIN}${g.still}"><meta property="og:image:width" content="960"><meta property="og:image:height" content="540"><meta name="twitter:card" content="summary_large_image">\n</head>`);
  }
  if (page.walk) {
    // the walk's own markup in the gallery's dress (src/walk/gallery-walk.css) and the few behaviours that dress needs (gallery-walk.ts)
    html = html.replace('</head>', '  <link rel="stylesheet" href="/src/walk/gallery-walk.css">\n</head>');
    html = html.replace('</body>', '  <script type="module" src="/src/walk/gallery-walk.ts"></script>\n</body>');
    html = html.replace(/<html([^>]*)>/, (m, attrs) => (attrs.includes('data-walk') ? m : `<html${attrs} data-walk="${page.walk.id}">`));
    const back = /<a class="gate-back"[^>]*>[\s\S]*?<\/a>/;
    if (!back.test(html)) throw new Error(`${file}: no gate-back link to point at the Bible reader`);
    html = html.replace(back, walkLinks(page.walk));
    const [en, zh, ru] = places[page.walk.id];
    // Keep the evidence, measurements and links in the DOM with their IDs and handlers.
    html = html.replace(/(<p class="lede"[\s\S]*?)<div class="gate-go">[\s\S]*?<\/button>\s*<button id="enter"[\s\S]*?<\/button>([\s\S]*?<\/p>)\s*<\/div>/,
      (_, notes, links) => `<p class="gx-intro" data-en="${esc(en)}" data-zh="${zh}" data-ru="${ru}">${esc(en)}</p>
      <div class="gate-go">
        <button id="tour" type="button" class="primary" data-en="Show me round" data-zh="带我走一遍" data-ru="Показать мне всё">Show me round</button>
        <button id="enter" type="button" data-en="Walk by myself" data-zh="自己走" data-ru="Гулять самому">Walk by myself</button>
      </div>
      <details class="gx-notes"><summary data-en="More" data-zh="更多" data-ru="Ещё">More</summary>
        ${notes.replace('class="lede"', 'class="gx-evidence"')}<div class="gate-go">${links}</div>
      </details>`);
    if (!html.includes('class="gx-notes"')) throw Error(file + ': missing walk controls');

  }
  return html;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** "Genesis 15:1–21", "Genesis 15:1–16:5", "Psalm 23" from canonical keys. */
function refEn(books, b, s, e) {
  const sc = Math.floor((s % 1e6) / 1e3), sv = s % 1e3, ec = Math.floor((e % 1e6) / 1e3), ev = e % 1e3;
  const name = books[b - 1].en;
  if (sc === ec) return sv === ev ? `${name} ${sc}:${sv}` : `${name} ${sc}:${sv}–${ev}`;
  return `${name} ${sc}:${sv}–${ec}:${ev}`;
}

function writeExtras(root, dist) {
  const idx = JSON.parse(readFileSync(join(root, 'public/data/gallery/index.json'), 'utf8'));
  const sums = JSON.parse(readFileSync(join(root, 'public/data/gallery/summaries.json'), 'utf8'));
  const books = JSON.parse(readFileSync(join(root, 'scripts/books.json'), 'utf8'));

  writeFileSync(join(dist, '_redirects'), [
    '# Gallery surface: the pages that are not in this release come back, so 302 and never 301.',
    ...HIDDEN.map((p) => `${p.padEnd(26)} /   302!`),
    // The retired page of measurement cards. netlify.toml says the same, but Netlify reads this file first and its last line (/* 404) would win.
    '/structures.html           /tabernacle.html   301!',
    '/structures                /tabernacle.html   301!',
    // walks and games still in the making (OPEN_WALKS in src/gallery/walks.ts, OPEN_GAMES in games.ts); Netlify also serves /temple for temple.html
    ...[...WALK_PAGES.filter((w) => !isOpenWalk(w.id)), ...GAME_PAGES.filter((g) => !isOpenGame(g.id))].flatMap((w) => [`/${w.file}`, `/${w.file.replace('.html', '')}`]).map((p) => `${p.padEnd(26)} /   302!`),
    '# Short links for sharing.',
    '/explore                   /explore.html  301!',
    '/gallery                   /scenes.html   301!',
    '/pictures                  /scenes.html   301!',
    '/privacy                   /privacy.html  301!',
    '/support                   /support.html  301!',
    '# Anything else is OUR not-found page, with the status it deserves. Without this line Netlify served its own',
    '# stock page: white on white, English only, and an advertisement for its support guide (P0-4). Last, because',
    '# Netlify takes the first rule that matches.',
    '/*                         /404.html      404',
    '',
  ].join('\n'));

  const SITE_PAGES = ['/', '/explore.html', '/scenes.html', '/bible.html', '/camp.html', '/privacy.html', '/support.html', ...[...WALK_PAGES.filter((w) => isOpenWalk(w.id)), ...GAME_PAGES.filter((g) => isOpenGame(g.id))].map((w) => `/${w.file}`)];
  const urls = [...SITE_PAGES];
  idx.ev.forEach((row, i) => {
    const [id, b, s, e, zh, en, , served, , pv] = row;
    checkedId(id);
    urls.push(`/p/${id}`);
    const ref = refEn(books, b, s, e);
    const desc = sums.en[i] || sums.zh[i] || ref;
    // with the picture's version, as the pages spell it (src/picture-version.ts), so a share card that was
    // fetched once is fetched again when the square is drawn again
    const image = served ? `${ORIGIN}/pictures/full/${id}.webp${pv ? `?v=${pv}` : ''}` : `${ORIGIN}/logo.png`;
    const title = `${en} · ${zh} | ${WORDMARK}`;
    const to = `/scenes.html#p=${id}`;
    const dir = join(dist, 'p', id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), `<!doctype html>
<html lang="en" data-picture="${id}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(`${ref}. ${desc}`)}">
<link rel="canonical" href="${ORIGIN}/p/${id}">
<meta property="og:type" content="article"><meta property="og:site_name" content="${WORDMARK}">
<meta property="og:title" content="${esc(`${en} · ${zh}`)}"><meta property="og:description" content="${esc(`${ref}. ${desc}`)}">
<meta property="og:url" content="${ORIGIN}/p/${id}"><meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${to}">
<script>location.replace("/scenes.html#p="+document.documentElement.dataset.picture+(location.hash?"&"+location.hash.slice(1):""))</script>
</head><body><p><a href="${to}">${esc(en)} · ${esc(zh)} — ${esc(ref)}</a></p></body></html>
`);
  });
  writeFileSync(join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${ORIGIN}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(dist, 'robots.txt'), TEST_SITE ? 'User-agent: *\nAllow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  return { urls: urls.length, pictures: urls.length - SITE_PAGES.length };
}

/** vite plugins for the gallery surface. Returns [] on the full surface so nothing else changes. */
export function gallerySurface({ root }) {
  if (SURFACE !== 'gallery') return [];
  let outDir = join(root, 'dist');
  return [{
    name: 'gallery-surface',
    enforce: 'pre',
    configResolved(cfg) { outDir = join(cfg.root, cfg.build.outDir); },
    configureServer(server) {
      // dev: `/` is the home page, `/scenes.html` the gallery, `/p/<id>` forwards to the picture page
      server.middlewares.use((req, _res, next) => {
        const u = (req.url ?? '').split('?');
        if (u[0] === '/' || u[0] === '/index.html') req.url = `/home.html${u[1] ? `?${u[1]}` : ''}`;
        else if (u[0] === '/explore') req.url = req.url.replace('/explore', '/explore.html');
        else if (u[0] === '/scenes.html') req.url = `/gallery-scenes.html${u[1] ? `?${u[1]}` : ''}`;
        else if (u[0] === '/bible.html') req.url = `/gallery-bible.html${u[1] ? `?${u[1]}` : ''}`;
        next();
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) { return transformGalleryHtml(html, basename(ctx.filename ?? ctx.path)); },
    },
  }, {
    name: 'gallery-surface-publish',
    enforce: 'post',
    apply: 'build',
    generateBundle(_o, bundle) {
      for (const [from, to] of Object.entries(RENAME)) {
        const item = bundle[from];
        if (!item) continue;
        item.fileName = to;
        bundle[to] = item;
        delete bundle[from];
      }
    },
    // After stage-public has copied public/ into dist/.
    closeBundle: {
      order: 'post',
      async handler() {
        if (!existsSync(join(outDir, 'index.html'))) return;
        const reader = existsSync(join(root, 'public/data/reader/catalogue.json'));
        if (!reader) {
          const msg = 'gallery build: public/data/reader is missing (run npm run reader:data; it needs the Words checkout)';
          if (process.env.NETLIFY || process.env.GALLERY_REQUIRE_PICTURES) throw new Error(msg);
          console.warn(`\n[gallery-surface] WARNING ${msg}\n`);
        }
        const have = existsSync(join(root, 'public/pictures/full')) ? readdirSync(join(root, 'public/pictures/full')).length : 0;
        if (have < 1443) {
          const msg = `gallery build: public/pictures/full has ${have} of 1443 files (run node scripts/build-pictures.mjs; it needs the T7 drive)`;
          if (process.env.NETLIFY || process.env.GALLERY_REQUIRE_PICTURES) throw new Error(msg);
          console.warn(`\n[gallery-surface] WARNING ${msg}\n`);
        }
        const n = writeExtras(root, outDir);
        console.log(`[gallery-surface] wrote _redirects, robots.txt, sitemap.xml (${n.urls} urls), ${n.pictures} /p/<id> pages`);
        slimFontCss(outDir);
        // the same table as public/data/zh-hant.json, as a script a zh-Hant page can wait for (HANT_TABLE above)
        writeFileSync(join(outDir, 'data/zh-hant.js'), `window.__zhHant=${readFileSync(join(outDir, 'data/zh-hant.json'), 'utf8').trim()};\n`);
        await buildPwa({ root, dist: outDir, log: (m) => console.log(`[gallery-surface] ${m}`) });
        if (process.env.VITE_TARGET !== 'shell') writeWebCsp(outDir, 'gallery');
        if (TEST_SITE) appendFileSync(join(outDir, '_headers'), '\n# the test address is not for search engines\n/*\n  X-Robots-Tag: noindex, nofollow\n');
      },
    },
  }];
}
