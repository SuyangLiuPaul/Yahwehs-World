import './home.css';
import { applyStatic, brand, bindSwitch, onLocale, t } from '../locale.ts';
import { loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { bookTitle, isOldTestament, loadIndex, refText, sceneTitle, type GalleryIndex, type Scene } from './data.ts';
import { plate } from './media.ts';
import { BRIEFS, briefOf, choice, defaultFor } from './editions.ts';
import { readTheme, setReadTheme, type ReadTheme } from './chrome.ts';
import { WALKS, IMPROVING, IMPROVING_WALKS, isOpenWalk } from './walks.ts';
import { GAMES, IMPROVING_GAMES, OPEN_GAMES, isOpenGame } from './games.ts';
import type { GameDef, Save } from '../games/core/contracts.ts';
import { collectionShelf } from '../games/ui/collection.ts';

loadingSteps(1);
bindSwitch(null); // the globe menu is wired by src/gallery/chrome.ts; this is here for <html lang>
applyStatic();
// The page is standing as soon as its skeleton is: the plate and the lists arrive into shapes that are already there.
loadingStep();
pageReady();

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let ix: GalleryIndex | null = null;
let back = 0; // days before today
let testament: 'ot' | 'nt' = 'ot';

// ── an old globe link that has no home any more ─────────────────────────
const hash = new URLSearchParams(location.hash.slice(1));
const journey = hash.get('journey');
const oldGlobe = journey !== null || hash.has('place');

// ── the day's scene ─────────────────────────────────────────────────────
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** One scene per day from the set that passed, the same for every reader on the same date; a stride that is coprime
 *  with the count walks the whole set before repeating and does not show two neighbours on neighbouring days. */
function pickOfDay(list: Scene[], day: number): Scene {
  const n = list.length;
  let stride = 7919 % n || 1;
  while (gcd(stride, n) !== 1) stride++;
  return list[(((day * stride) % n) + n) % n]!;
}
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
const htmlLang = () => document.documentElement.lang || 'en';
const dateOf = (offset: number) => {
  const d = new Date(); d.setDate(d.getDate() - offset);
  return new Intl.DateTimeFormat(htmlLang(), { day: 'numeric', month: 'short' }).format(d);
};

/** The reader module (its data tables and sheets) is loaded when a sheet is opened, not with the home page. */
const reader = () => import('./reader-bridge.ts');

/** The edition chip: the reader's remembered choice, read without loading the reader. */
function editionLabel(): { text: string; aria: string } {
  const c = choice();
  const name = c.parallel ? t(`${c.parallel} editions`, `${c.parallel} 个译本`, `${c.parallel} издания`) : briefOf(c.id)?.label ?? c.id;
  return { text: `${name} ▾`, aria: `${t('Edition', '译本', 'Издание')}: ${name}` };
}
function paintEdition() {
  const l = editionLabel();
  $('hm-edition').textContent = l.text;
  $('hm-edition').setAttribute('aria-label', l.aria);
}

async function paintHero() {
  if (!ix) return;
  const passed = ix.scenes.filter((s) => s.ok);
  if (!passed.length) return;
  const sc = pickOfDay(passed, today() - back);
  $('hm-kicker').textContent = back === 0
    ? `${t("Today's scene", '今日一幕', 'Сцена дня')} · ${dateOf(0)}`
    : `${t('An earlier scene', '往日一幕', 'Сцена прошлых дней')} · ${dateOf(back)}`;
  $('hm-title').textContent = sceneTitle(sc);
  // One reference, in the reader's language (P1-8). The English one used to be printed beside it on every
  // non-English page — twice per picture page — including for a Russian reader reading a Russian edition.
  $('hm-ref').textContent = refText(sc);
  const link = $<HTMLAnchorElement>('hm-plate');
  link.href = `/scenes.html#p=${sc.id}`;
  link.setAttribute('aria-label', `${sceneTitle(sc)} · ${refText(sc)}`);
  $('hm-plate-note').replaceChildren();
  link.replaceChildren(plate(sc, { kind: 'full', eager: true, noteHost: $('hm-plate-note') }));
  $<HTMLAnchorElement>('hm-read').href = `/scenes.html#p=${sc.id}`;
  paintEdition();
  $('hm-day').textContent = back === 0 ? t('Today', '今天', 'Сегодня') : back === 1 ? t('Yesterday', '昨天', 'Вчера') : dateOf(back);
  $('hm-prev').setAttribute('aria-label', t('The day before', '前一天', 'Предыдущий день'));
  $('hm-next').setAttribute('aria-label', t('The day after', '后一天', 'Следующий день'));
  $<HTMLButtonElement>('hm-next').disabled = back === 0;
  $<HTMLButtonElement>('hm-prev').disabled = back >= passed.length - 1;
  document.title = `${brand()} · ${sceneTitle(sc)}`;
}

// ── browse by book ──────────────────────────────────────────────────────
/** The book index's groups: the last book of each (1-based, canonical order). A constant here, no data change.
 *  Names are the coordinator's, with the zh-Hans / zh-Hant forms the usual church names (律法书 历史书 诗歌智慧书 先知书 / 福音书与使徒行传 书信 启示录)
 *  and the Russian ones the headings of the Synodal Bible (Закон, Исторические / Учительные / Пророческие книги, Евангелия и Деяния, Послания, Откровение). */
const GROUPS: { ot: boolean; last: number; name: () => string }[] = [
  { ot: true, last: 5, name: () => t('Law', '律法书', 'Закон') },
  { ot: true, last: 17, name: () => t('History', '历史书', 'Исторические книги') },
  { ot: true, last: 22, name: () => t('Wisdom and Poetry', '诗歌智慧书', 'Учительные книги') },
  { ot: true, last: 39, name: () => t('Prophets', '先知书', 'Пророческие книги') },
  { ot: false, last: 44, name: () => t('Gospels and Acts', '福音书与使徒行传', 'Евангелия и Деяния') },
  { ot: false, last: 65, name: () => t('Letters', '书信', 'Послания') },
  { ot: false, last: 66, name: () => t('Revelation', '启示录', 'Откровение') },
];

function paintBrowse() {
  if (!ix) return;
  const seg = document.querySelectorAll<HTMLButtonElement>('.hm-seg button');
  // No counts here: the totals sit side by side and say nothing a reader needs. The per-book counts stay on the tiles.
  seg[0]!.textContent = t('Hebrew Bible', '希伯来圣经', 'Еврейская Библия');
  seg[1]!.textContent = t('Greek Bible', '希腊圣经', 'Греческая Библия');
  seg.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === testament)));
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let first = 1;
  const html: string[] = [];
  for (const g of GROUPS) {
    const from = first; first = g.last + 1;
    if (g.ot !== (testament === 'ot')) continue;
    const tiles: string[] = [];
    for (let b = from; b <= g.last; b++) {
      const n = ix.books[b - 1];
      if (!n || isOldTestament(b) !== g.ot) continue;
      tiles.push(`<a href="/scenes.html#b=${b}"><span>${esc(bookTitle(b))}</span><b>${n}</b></a>`);
    }
    if (tiles.length) html.push(`<section class="hm-group"><h3 class="hm-group-h">${esc(g.name())}</h3><div class="hm-tiles">${tiles.join('')}</div></section>`);
  }
  $('hm-books').innerHTML = html.join('');
}

// ── walk inside: the five 3D walks ──────────────────────────────────────
type ShelfCard = Pick<(typeof WALKS)[number], 'href' | 'still' | 'title' | 'ref'> & { progress?: string; closed?: boolean; improving?: boolean };
function paintCards(host: string, entries: readonly ShelfCard[]) {
  // DOM, not markup: the app's content-security policy refuses inline handlers, and the still fades in on its own load event
  $(host).replaceChildren(...entries.map((w) => {
    const li = document.createElement('li');
    const a = document.createElement(w.closed ? 'div' : 'a');
    a.className = w.closed ? 'hm-walk is-closed' : 'hm-walk';
    if (a instanceof HTMLAnchorElement) a.href = w.href;
    const plate = document.createElement('span');
    plate.className = 'gx-plate hm-walk-still';
    const img = new Image(960, 540);
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('load', () => plate.classList.add('is-loaded'), { once: true });
    img.src = w.still;
    if (img.complete && img.naturalWidth) plate.classList.add('is-loaded');
    plate.append(img);
    const title = document.createElement('span');
    title.className = 'hm-walk-t';
    title.textContent = t(w.title.en, w.title.zh, w.title.ru);
    const ref = document.createElement('span');
    ref.className = 'hm-walk-r';
    ref.textContent = t(w.ref.en, w.ref.zh, w.ref.ru);
    a.append(plate, title, ref);
    if (w.progress) { const progress = document.createElement('span'); progress.className = 'hm-walk-r'; progress.textContent = w.progress; a.append(progress); }
    if (w.improving) { const note = document.createElement('span'); note.className = 'hm-walk-r hm-walk-note'; note.textContent = t(IMPROVING.en, IMPROVING.zh, IMPROVING.ru); a.append(note); }
    li.append(a);
    return li;
  }));
}

function paintWalks() {
  // the open ones first; the rest keep their tile, say so, and lead nowhere
  const making = t('In the making', '制作中', 'В работе');
  paintCards('hm-walks', [...WALKS.filter((w) => isOpenWalk(w.id)).map((w) => ({ ...w, improving: IMPROVING_WALKS.includes(w.id) })),
    ...WALKS.filter((w) => !isOpenWalk(w.id)).map((w) => ({ ...w, closed: true, progress: making }))]);
}

// B4R4 item 16 (R3-P3-5): a game's tile is a still of the pixel game itself (public/games/<id>.webp, scripts/capture-game-stills.mjs), not of the
// 3D walk; the collection below uses live pixel dioramas.
let gamesSave: Save | null = null;
/** Joseph and Ruth keep a save of their own each. */
let fieldAt: Record<string, ReturnType<typeof import('../games/field/save.ts').standing>> = {};
let collectionGames: GameDef[] = [], collectionShelves: ReturnType<typeof collectionShelf>[] = [];
function paintGames() {
  if (!OPEN_GAMES.length) return;
  for (const shelf of collectionShelves) shelf.dispose(); collectionShelves = [];
  let shelf = document.getElementById('hm-games-shelf');
  if (!shelf) {
    shelf = document.createElement('section'); shelf.id = 'hm-games-shelf'; shelf.className = 'hm-walks';
    document.getElementById('hm-walks')?.closest('section')?.after(shelf);
  }
  const heading = document.createElement('h2'); heading.id = 'hm-games-h'; heading.className = 'gx-h3';
  heading.textContent = t('Games', '游戏', 'Игры'); shelf.setAttribute('aria-labelledby', heading.id);
  const list = document.createElement('ul'); list.id = 'hm-games'; list.className = 'hm-walk-row';
  // the camp of Israel is a flat board of its own (camp.html), beside the three building games
  const camp = document.createElement('a'); camp.id = 'hm-camp'; camp.className = 'hm-camp'; camp.href = '/camp.html';
  camp.textContent = t('The camp of Israel · Numbers 2 ›', '以色列的营 · 民数记 2 章 ›', 'Стан Израиля · Числа 2 ›');
  shelf.replaceChildren(heading, list, camp);
  paintCards('hm-games', GAMES.filter((g) => isOpenGame(g.id)).map((game) => {
    const own = fieldAt[game.id];
    const p = (gamesSave?.games as Record<string, { replay: unknown[] } | undefined> | undefined)?.[game.id], achievements = gamesSave?.achievements;
    const progress = own?.state === 'on' ? t(`Continue · stage ${own.stage} of ${own.of}`, `继续 · 第 ${own.stage} 关，共 ${own.of} 关`, `Продолжить · этап ${own.stage} из ${own.of}`)
      : own?.state === 'done' ? t('Finished · Play again', '已完成 · 再玩一次', 'Завершено · Ещё раз')
      : achievements?.[`${game.id}.finished`] ? t('Finished','已完成','Завершено') + (achievements[`${game.id}.cubit`] ? ` · ${t('To the cubit','精确到肘','До локтя')}` : '')
      : p?.replay.length ? t(`${p.replay.length} steps complete`, `已完成 ${p.replay.length} 步`, `Завершено шагов: ${p.replay.length}`) : t('Start','开始','Начать');
    return {...game, progress, improving: IMPROVING_GAMES.includes(game.id)};
  }));
  for (const game of collectionGames.filter((g) => isOpenGame(g.id))) {
    const collection = collectionShelf(game, gamesSave?.games[game.id], { row: true, reduced: () => gamesSave?.settings.motion === 'reduced' || gamesSave?.settings.motion !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches });
    const name = document.createElement('h2'); name.className = 'gx-h3'; name.textContent = t(game.title.en, game.title.zh, game.title.ru);
    shelf.append(name, collection.root); collectionShelves.push(collection);
  }
}
void refreshGameSave().catch(() => {});
if (OPEN_GAMES.length) void Promise.all([import('../games/data/ark.json'), import('../games/data/tabernacle.json'), import('../games/data/temple.json')]).then(modules => { collectionGames = modules.map(m => m.default as unknown as GameDef); paintGames(); });
// The home page may survive in bfcache while another page writes a game's save.
async function refreshGameSave() {
  const [platform, saves, field] = await Promise.all([import('../platform/index.ts'), import('../games/core/save.ts'), import('../games/field/save.ts')]);
  const storage = (await platform.getPlatform()).storage;
  gamesSave = await saves.load(storage);
  fieldAt = Object.fromEntries(await Promise.all(Object.keys(field.FIELD_STAGES).map(async (id) => [id, field.standing(await storage.get(field.fieldKey(id)), id)] as const)));
  paintGames();
}
window.addEventListener('pageshow', event => { if (event.persisted) void refreshGameSave(); });
window.addEventListener('storage', event => { if (/^yw\.games\.(\w+\.)?v1$/.test(event.key ?? '')) void refreshGameSave(); });

// ── the footer ──────────────────────────────────────────────────────────
function paintLicences() {
  const ids = [defaultFor(), 'bsb-yhwh', 'cuvs-yhwh', 'rst-yhwh'].filter((id, i, a) => a.indexOf(id) === i).slice(0, 3);
  $('hm-licences').innerHTML = ids.map((id) => {
    const e = briefOf(id)!;
    const how = e.lic === '©' ? t('church edition, used with permission', '教会版，经授权使用', 'издание церкви, с разрешения') : e.lic === 'CC0' ? t('public domain (CC0)', '公有领域（CC0）', 'общественное достояние (CC0)') : t('public domain', '公有领域', 'общественное достояние');
    return `<a href="#licences" data-lic>${e.label.replace(/&/g, '&amp;')} · ${how}</a>`;
  }).join('');
  const n = BRIEFS.length;
  $('hm-all-licences').textContent = t(`All ${n} editions and licences ›`, `全部 ${n} 个译本与授权 ›`, `Все издания и лицензии (${n}) ›`);
}

function paintTheme() {
  const cur = readTheme();
  document.querySelectorAll<HTMLButtonElement>('.hm-theme-pills [data-read]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.read === cur)));
}

function paintNotice() {
  if (!oldGlobe) return;
  const box = $('hm-notice');
  const target = journey && ix?.journeyScene[journey];
  box.hidden = false;
  box.innerHTML = `<span></span>${target ? '<a class="gx-btn quiet sm" href=""></a>' : ''}`;
  box.querySelector('span')!.textContent = t('The globe is not open in this version; the scenes are.', '地球版暂未开放；这里是画卷。', 'Глобус в этой версии пока закрыт; здесь — сцены.');
  const a = box.querySelector<HTMLAnchorElement>('a');
  if (a && target) { a.href = `/scenes.html#p=${target}`; a.textContent = t('See the first scene of that journey', '看这条路线的第一幕', 'Первая сцена этого путешествия'); }
}

function paintAll() { void paintHero(); paintWalks(); paintGames(); paintBrowse(); paintLicences(); paintTheme(); paintNotice(); }

// ── wiring ──────────────────────────────────────────────────────────────
$('hm-prev').addEventListener('click', () => { back++; void paintHero(); });
$('hm-next').addEventListener('click', () => { if (back > 0) { back--; void paintHero(); } });
const openLic = (from: HTMLElement) => void Promise.all([reader(), import('./licences.ts')]).then(([, m]) => m.openLicences(from));
$('hm-edition').addEventListener('click', (e) => {
  const from = e.currentTarget as HTMLElement;
  void reader().then(async (m) => (await import('../reader/index.ts')).openEditionPicker(m.readerSession(), from));
});
$('hm-all-licences').addEventListener('click', (e) => openLic(e.currentTarget as HTMLElement));
$('hm-licences').addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest('[data-lic]'); if (a) { e.preventDefault(); openLic(a as HTMLElement); } });
document.querySelectorAll<HTMLButtonElement>('.hm-seg button').forEach((b) => b.addEventListener('click', () => { testament = b.dataset.t as 'ot' | 'nt'; paintBrowse(); }));
document.querySelectorAll<HTMLButtonElement>('.hm-theme-pills [data-read]').forEach((b) => b.addEventListener('click', () => { setReadTheme(b.dataset.read as ReadTheme); paintTheme(); }));
document.addEventListener('gx:read', paintTheme);
// feedback about the site itself (P1-10): the same sheet the picture page opens, with no picture
$('hm-feedback').addEventListener('click', (e) => {
  const from = e.currentTarget as HTMLElement;
  void import('./feedback.ts').then((m) => m.openFeedback(null, from));
});
document.addEventListener('gx:edition', paintEdition);
onLocale(() => { applyStatic(); paintAll(); });
window.addEventListener('hashchange', () => location.reload());

function failed() {
  const books = $('hm-books');
  books.innerHTML = `<div class="gx-fail"><p></p><button type="button" class="gx-btn primary"></button></div>`;
  books.querySelector('p')!.textContent = t('The list of scenes did not load. Check your connection and try again.', '画卷目录没有载入。请检查网络后重试。', 'Список сцен не загрузился. Проверьте соединение и попробуйте снова.');
  const btn = books.querySelector('button')!;
  btn.textContent = t('Try again', '重试', 'Повторить');
  btn.addEventListener('click', () => { books.replaceChildren(); void start(); });
  $('hm-title').textContent = brand();
  $('hm-kicker').textContent = '';
}

async function start() {
  try {
    ix = await loadIndex();
  } catch { failed(); return; }
  paintAll();
  void fetch('/version.json').then((r) => r.json()).then((v: { version?: string }) => {
    if (v.version) $('hm-version').textContent = `v${v.version}`;
  }).catch(() => {});
}
paintTheme();
paintGames();
paintWalks();
paintLicences();
paintEdition();
void start();
// the install entry and the offline-storage line: not part of the first view, so they come after it
void import('./install.ts').then((m) => { m.mountInstall($('hm-install')); void m.mountOffline($('hm-offline')); });
