import { publicUrl } from '../config/site.ts';
import './scenes-page.css';
import { tabPosition } from './tabs.ts';
import { applyStatic, brand, bindSwitch, fullLocale, onLocale, t } from '../locale.ts';
import { loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import {
  bookTitle, isOldTestament, loadIndex, loadLessons, loadSummaries, neighbour, refText, sceneSummary, sceneTitle, typo,
  type GalleryIndex, type Lessons, type Scene, type Summaries,
} from './data.ts';
import { plate, fullOverThumb, fullUrl } from './media.ts';
import { mountScenePassage } from './passage.ts';
import { toast } from './sheet.ts';
import { walkForScene } from './walks.ts';

let initial = tabPosition();
loadingSteps(1);
bindSwitch(null); // the globe menu is wired by src/gallery/chrome.ts; this is here for <html lang>
applyStatic();
loadingStep();
pageReady(); // the page is standing as soon as its skeleton is

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const htmlLang = () => document.documentElement.lang || 'en';
const BATCH = 60;
const books = $<HTMLDetailsElement>('sc-books');
let testament: 'ot' | 'nt' = 'ot';
async function paintBooks() {
  if (ix && books.open) (await import('./book-list.ts')).paintBrowse(ix, testament);
}
books.ontoggle = () => void paintBooks();
books.addEventListener('click', e => {
  const button = (e.target as Element).closest<HTMLElement>('[data-t]');
  if (button) { testament = button.dataset.t === 'nt' ? 'nt' : 'ot'; void paintBooks(); }
  if ((e.target as Element).closest('a')) { books.open = false; $('sc-title').focus(); }
});

type Scope = 'all' | 'ot' | 'nt';
interface Route { p: string | null; b: number; scope: Scope }

let ix: GalleryIndex | null = null;
let sums: Summaries | null = null;
let lessons: Lessons | null = null;
let limit = BATCH;

// ── the address: the hash holds the view, so back, forward and sharing all work ────────────────
function parse(): Route {
  const h = new URLSearchParams(location.hash.slice(1));
  const p = h.get('p') ?? h.get('event'); // #event= is the old lightbox's form
  const b = Number(h.get('b') ?? h.get('book')) || 0;
  const tt = h.get('t');
  return { p, b: b >= 1 && b <= 66 ? b : 0, scope: tt === 'ot' || tt === 'nt' ? tt : 'all' };
}
const go = (h: string) => { location.hash = h; };

// ── browse ──────────────────────────────────────────────────────────────
function inScope(r: Route) {
  return ix!.scenes.filter((s) => (r.b ? s.b === r.b : r.scope === 'ot' ? isOldTestament(s.b) : r.scope === 'nt' ? !isOldTestament(s.b) : true));
}

function paintBrowseHead(r: Route, n: number) {
  // One heading line (spec change 8): the book, the testament or "All scenes", with what is SHOWN beside it in --ink-3.
  // The "1,443 scenes · 66 books" kicker that used to sit above it is Home's alone now. The count is a bare number on
  // screen ("Genesis  83"); the word "scenes" is there for a screen reader. Every count is formatted for the reading,
  // so 1,443 and 1 443 are never a style accident.
  $('sc-title').textContent = r.b ? bookTitle(r.b) : r.scope === 'ot' ? t('Hebrew Bible', '希伯来圣经', 'Еврейская Библия') : r.scope === 'nt' ? t('Greek Bible', '希腊圣经', 'Греческая Библия') : t('All scenes', '全部画卷', 'Все сцены');
  const num = n.toLocaleString(htmlLang());
  const count = $('sc-count');
  count.textContent = num;
  const sr = document.createElement('span');
  sr.className = 'gx-sr';
  sr.textContent = t(' scenes', ' 幕', ' сцен');
  count.append(sr);
  const chip = (label: string, hash: string, on: boolean) => `<button type="button" data-h="${hash}" aria-pressed="${on}">${label}</button>`;
  const scope = r.b ? (isOldTestament(r.b) ? 'ot' : 'nt') : r.scope;
  // All / Old / New: a three-way control of its own. With a book open, its testament is the one marked (the chips
  // beside it are that testament's books), and pressing it goes up to the whole testament.
  const seg = $('sc-scope');
  seg.innerHTML = chip(t('All', '全部', 'Все'), '#', scope === 'all') + chip(t('Hebrew', '希伯来', 'Еврейская'), '#t=ot', scope === 'ot') + chip(t('Greek', '希腊', 'Греческая'), '#t=nt', scope === 'nt');
  seg.setAttribute('aria-label', t('Hebrew or Greek Bible', '希伯来圣经与希腊圣经', 'Еврейская или Греческая Библия'));
  const books = ix!.books.map((c, i) => ({ c, b: i + 1 })).filter((x) => x.c && (scope === 'all' || (scope === 'ot') === isOldTestament(x.b)));
  const strip = $('sc-strip');
  strip.innerHTML = books.map((x) => chip(bookTitle(x.b), `#b=${x.b}`, r.b === x.b)).join('');
  strip.setAttribute('aria-label', t('Books', '书卷', 'Книги'));
  document.title = `${$('sc-title').textContent} · ${brand()}`;
}

/** The strip fades only at an edge that has more chips behind it: at rest the first chip sits clean on the gutter. */
function syncStripFade() {
  const s = $('sc-strip');
  const max = s.scrollWidth - s.clientWidth;
  s.classList.toggle('fade-s', s.scrollLeft > 2);
  s.classList.toggle('fade-e', max > 2 && s.scrollLeft < max - 2);
}

let shown = 0;
let listNow: Scene[] = [];
function card(sc: Scene): HTMLElement {
  const a = document.createElement('a');
  a.className = 'sc-card';
  a.href = `#p=${sc.id}`;
  a.dataset.id = sc.id;
  a.append(plate(sc, { kind: 'thumb', eager: sc === listNow[0], alt: '' }));
  const cap = document.createElement('span');
  cap.className = 'cap';
  cap.textContent = sceneTitle(sc);
  const ref = document.createElement('span');
  ref.className = 'gx-mono';
  const text = refText(sc);
  const split = text.lastIndexOf(' ') + 1;
  const range = document.createElement('span');
  range.textContent = text.slice(split);
  ref.append(text.slice(0, split), range);
  // the reference above the title (spec change 10): a one-line title then leaves no hole between the two
  a.append(ref, cap);
  return a;
}
function paintGrid(reset: boolean) {
  const grid = $('sc-grid');
  if (reset) { grid.replaceChildren(); shown = 0; }
  const next = listNow.slice(shown, limit);
  const frag = document.createDocumentFragment();
  for (const sc of next) frag.append(card(sc));
  grid.append(frag);
  shown += next.length;
  const more = $<HTMLButtonElement>('sc-more-btn');
  more.hidden = shown >= listNow.length;
  more.textContent = t(`Show more (${listNow.length - shown} left)`, `再显示一些（还有 ${listNow.length - shown} 幕）`, `Показать ещё (осталось ${listNow.length - shown})`);
}

/** Says that the link asked for a picture this build does not have, above the grid, politely. */
function notFound(id: string) {
  const box = $('sc-missing');
  box.hidden = false;
  box.textContent = t(
    `That link asks for a picture this version does not have ("${id}"). Here are all of them.`,
    `这个链接要的画不在这一版里（“${id}”）。下面是全部画卷。`,
    `Эта ссылка ведёт на картину, которой в этой версии нет («${id}»). Ниже — все сцены.`);
}

function showBrowse(r: Route, restore?: { y: number; n: number } | null) {
  $('sc-picture').hidden = true;
  $('sc-browse').hidden = false;
  $('sc-missing').hidden = true;
  if (!ix) return;
  listNow = inScope(r);
  limit = Math.max(BATCH, restore?.n ?? 0);
  paintBrowseHead(r, listNow.length);
  void paintBooks();
  paintGrid(true);
  if (restore) requestAnimationFrame(() => window.scrollTo(0, restore.y));
  else window.scrollTo(0, 0);
  // the selected book starts the strip (after the gutter: scroll-padding-inline); with no book chosen it rests at 0
  const strip = $('sc-strip');
  const on = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
  const pad = parseFloat(getComputedStyle(strip).scrollPaddingInlineStart) || 0;
  strip.scrollLeft = on ? Math.max(0, on.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft - pad) : 0;
  syncStripFade();
}

// a mouse wheel over the strip scrolls it sideways (it is one row on every screen)
$('sc-strip').addEventListener('wheel', (e) => {
  const el = e.currentTarget as HTMLElement;
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) { el.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
$('sc-strip').addEventListener('scroll', syncStripFade, { passive: true });
window.addEventListener('resize', syncStripFade);
for (const id of ['sc-strip', 'sc-scope']) $(id).addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-h]');
  if (b) go(b.dataset.h!);
});
$('sc-grid').addEventListener('click', e => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a');
  if (!link || e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
  e.preventDefault();
  // remember where the grid was, so Back from a picture lands on the same card
  history.replaceState({ y: window.scrollY, n: limit }, '');
  history.pushState({ fromGrid: true }, '', link.href);
  void route();
});
$('sc-more-btn').addEventListener('click', () => { limit += BATCH; paintGrid(false); });
if ('IntersectionObserver' in window) {
  new IntersectionObserver((es) => {
    if (es.some((x) => x.isIntersecting) && !$('sc-more-btn').hidden && !$('sc-browse').hidden) { limit += BATCH; paintGrid(false); }
  }, { rootMargin: '480px' }).observe($('sc-more'));
}

// ── the picture and its passage ─────────────────────────────────────────
let scene: Scene | null = null;
// The verses under the picture are the reader module's passage view (src/gallery/passage.ts): edition sheet, 对照,
// headings, copy and "whole chapter" are all its own, on the session the Bible page shares.
const passage = mountScenePassage($('pc-passage'));

function paintPicture(sc: Scene) {
  if (!ix) return;
  const inBook = ix.scenes.filter((s) => s.b === sc.b);
  const pos = inBook.findIndex((s) => s.id === sc.id) + 1;
  const prev = neighbour(ix, sc, -1), next = neighbour(ix, sc, 1);

  // two spans, so CSS decides what shows: the count alone on a phone, the book and the count from 768
  $('pc-book').textContent = bookTitle(sc.b);
  $('pc-count').textContent = `${pos} / ${inBook.length}`;
  $('pc-title').textContent = sceneTitle(sc);
  // One reference, in the reader's language (P1-8). The English one used to be printed beside it on every
  // non-English page: "創世記 1:14–25 · Genesis 1:14–25", and for a Russian reader reading a Russian edition too.
  $('pc-ref').textContent = refText(sc);
  $('pc-sum').textContent = sums ? sceneSummary(sums, sc) : '';
  syncSummary();
  const walk = walkForScene(sc.id);
  $('pc-walk').hidden = !walk;
  if (walk) {
    $<HTMLAnchorElement>('pc-walk').href = walk.href;
    $('pc-walk-t').textContent = t(`Walk inside: ${walk.title.en}`, `走进去：${walk.title.zh}`, `Войти внутрь: ${walk.title.ru}`);
  }
  $('pc-credit').textContent = t("Artist's impression · drawn with AI tools, reviewed verse by verse", '画家的想象 · AI 辅助绘制，逐节审核', 'Художественный образ · создан с помощью ИИ-инструментов, проверен стих за стихом');
  // the two words are now the arrows' screen-reader text (the arrows sit in the top row beside the count)
  $('pc-prev-t').textContent = t('Previous', '上一幕', 'Назад');
  $('pc-next-t').textContent = t('Next', '下一幕', 'Вперёд');
  const setNav = (id: string, to: Scene | null, label: string) => {
    const a = $<HTMLAnchorElement>(id);
    a.setAttribute('aria-label', label);
    if (to) { a.href = `#p=${to.id}`; a.removeAttribute('aria-disabled'); } else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
  };
  setNav('pc-prev', prev, t('Previous scene', '上一幕', 'Предыдущая сцена'));
  setNav('pc-next', next, t('Next scene', '下一幕', 'Следующая сцена'));
  $('pc-back').setAttribute('aria-label', t('Back to the scenes', '回到画卷', 'Назад к сценам'));
  $('pc-share').setAttribute('aria-label', t('Share this scene', '分享这一幕', 'Поделиться сценой'));
  const fbLabel = t('Report a problem or send feedback about this picture', '反馈这幅画的问题或意见', 'Сообщить о проблеме или оставить отзыв об этой картине');
  $('pc-feedback').setAttribute('aria-label', fbLabel);
  $('pc-feedback').title = fbLabel;
  $('pc-plate').setAttribute('aria-label', t('View the picture full screen', '全屏看画', 'Открыть картину на весь экран'));
  const pl = plate(sc, { kind: 'full', eager: true, alt: sceneTitle(sc) });
  $('pc-plate').replaceChildren(pl);
  document.title = `${sceneTitle(sc)} · ${brand()}`;
  // the next picture is wanted next
  for (const n of [next, prev]) if (n?.ok) { const i = new Image(); i.decoding = 'async'; i.src = fullUrl(n.id); }
}

// A summary that is only a fragment of the title or of the passage's first heading ("Covenant with Abram" under "God's Covenant with Abram")
// says nothing new: hide it. Rule: the normalised summary is contained in the normalised title or heading. The heading is the reader's, in
// the chosen edition, so this runs again whenever the passage is repainted.
const norm = (x: string) => x.toLowerCase().replace(/[\u2018\u2019\u201C\u201D'"]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
// Word stems (first four letters) so "Завет с Авраамом" is covered by "Завет Бога с Аврамом"; not for Han text, which has no spaces to split on.
const wordsIn = (s: string, hay: string) => { if (/\p{Script=Han}/u.test(s)) return false; const st = (x: string) => (x.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map((w) => w.slice(0, 4)); const a = st(s), b = new Set(st(hay)); return a.length > 0 && a.every((w) => b.has(w)); };
function syncSummary() {
  const el = $('pc-sum'), sum = norm(el.textContent ?? '');
  const head = norm(document.querySelector('#pc-passage .yr-body > .yr-hd:first-child .yr-h')?.textContent ?? '');
  el.hidden = !!sum && (norm($('pc-title').textContent ?? '').includes(sum) || (!!head && head.includes(sum)) || wordsIn(el.textContent ?? '', `${$('pc-title').textContent} ${document.querySelector('#pc-passage .yr-body > .yr-hd:first-child .yr-h')?.textContent ?? ''}`));
}
// ── the one-line lesson ─────────────────────────────────────────────────
// It stands inside the reader's passage, between the verses and the passage's foot, so it wears the reading theme
// (dark, light, paper) and the reading size. The reader builds its host once and afterwards repaints only its own parts.
const lessonEl = document.createElement('aside');
lessonEl.className = 'pc-lesson';
lessonEl.innerHTML = '<h3></h3><p></p>';

function syncLesson() {
  const host = $('pc-passage'), body = host.querySelector(':scope > .yr-body'), foot = host.querySelector(':scope > .yr-foot');
  const loc = fullLocale();
  const line = scene ? lessons?.[scene.id]?.[loc] : undefined;
  // only under verses that are on screen: not over the skeleton, not under "the text did not load"
  if (!line || !foot || !body?.childElementCount || body.querySelector('.yr-state, [class*="skel"]')) { lessonEl.remove(); return; }
  const h = lessonEl.firstElementChild as HTMLElement, p = lessonEl.lastElementChild as HTMLElement;
  const head = t('In one line', '小结', 'Одной строкой'), text = typo(line);
  // written only when it changes: this runs from the observer of the very node it writes into
  if (lessonEl.lang !== loc) lessonEl.lang = loc;
  if (h.textContent !== head) h.textContent = head;
  if (p.textContent !== text) p.textContent = text;
  if (lessonEl.nextElementSibling !== foot) host.insertBefore(lessonEl, foot);
}
new MutationObserver(() => { syncSummary(); syncLesson(); }).observe($('pc-passage'), { childList: true, subtree: true });

function passageSkeleton() {
  return `<div class="pc-skel" aria-hidden="true"><span class="gx-sk line w55"></span><span class="gx-sk line w92"></span><span class="gx-sk line w80"></span><span class="gx-sk line w92"></span><span class="gx-sk line w55"></span></div>`;
}

async function paintPassage(sc: Scene) {
  // the first picture waits for the reader module: its skeleton stands in the passage's place meanwhile
  if (!passage.handle()) $('pc-passage').innerHTML = passageSkeleton();
  await passage.show(sc);
}

async function writeClipboard(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* Safari without permission, or an insecure origin: fall back */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(ta); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

async function doShare() {
  if (!scene) return;
  const url = publicUrl(`/p/${scene.id}`, '');
  if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: sceneTitle(scene), url }); return; } catch { /* cancelled: nothing to say */ }
  }
  toast((await writeClipboard(url)) ? `${t('Link copied', '链接已复制', 'Ссылка скопирована')} · ${url.replace(/^https?:\/\//, '')}` : url);
}
$('pc-share').addEventListener('click', () => void doShare());
// feedback: loaded on the first tap; nothing is sent until the reader presses Send inside the sheet
$('pc-feedback').addEventListener('click', (e) => { const from = e.currentTarget as HTMLElement; if (scene) void import('./feedback.ts').then((m) => m.openFeedback(scene!, from)); });
$('pc-back').addEventListener('click', () => {
  if (history.state?.fromGrid && history.length > 1) history.back(); else go(scene ? `#b=${scene.b}` : '#');
});

// ── full screen ─────────────────────────────────────────────────────────
function openFull() {
  if (!scene || !scene.ok) return;
  const d = document.createElement('dialog');
  d.className = 'gx-fs';
  d.setAttribute('aria-label', t('The picture, full screen', '全屏看画', 'Картина на весь экран'));
  d.innerHTML = `<button type="button" class="gx-iconbtn" aria-label=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button><span class="fs-pic"><img alt=""></span><div class="fs-note"></div><div class="fs-hint"></div>`;
  d.querySelector('button')!.setAttribute('aria-label', t('Close', '关闭', 'Закрыть'));
  const img = d.querySelector('img')!;
  img.alt = sceneTitle(scene);
  // the thumbnail at once, the full picture fading in over it; if it fails, the thumbnail stays with the Try again line
  fullOverThumb(scene, d.querySelector<HTMLElement>('.fs-pic')!, img, { fit: 'contain', noteHost: d.querySelector<HTMLElement>('.fs-note')! });
  d.querySelector('.fs-hint')!.textContent = t('Tap to zoom · pinch on a phone', '点一下放大 · 手机上可双指缩放', 'Нажмите, чтобы увеличить · на телефоне — щипком');
  const back = document.activeElement as HTMLElement | null;
  d.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    if (el.closest('.gx-iconbtn')) d.close(); else if (el.isConnected && !el.closest('.fs-note')) d.classList.toggle('zoomed'); // Try again removes its line before this runs
  });
  d.addEventListener('close', () => { d.remove(); back?.focus?.({ preventScroll: true }); });
  document.body.append(d);
  d.showModal();
  void import('../back-close.ts').then((m) => m.overDialog(d));
}
$('pc-plate').addEventListener('click', openFull);

// ── the router ──────────────────────────────────────────────────────────
async function route(restore = false) {
  const r = parse();
  if (r.p) {
    $('sc-browse').hidden = true;
    $('sc-picture').hidden = false;
    if (!ix) { $('pc-plate').innerHTML = '<span class="gx-sk plate"></span>'; $('pc-passage').innerHTML = passageSkeleton(); return; }
    const sc = ix.byId.get(r.p);
    if (!sc) {
      // A link to a picture that is not in this build used to drop the hash and land on the whole gallery with
      // nothing said (P2-10), so a dead link looked like a working one to the wrong page.
      history.replaceState(null, '', '#');
      showBrowse({ p: null, b: 0, scope: 'all' });
      notFound(r.p);
      return;
    }
    scene = sc;
    window.scrollTo(0, 0);
    paintPicture(sc);
    const saved = initial;
    initial = undefined;
    void paintPassage(sc).then(() => { if (saved && scene === sc) window.scrollTo(0, saved.y); });
    syncLesson(); // the last picture's line goes at once
    // its own file too, asked for on the first picture (the grid never needs it); without it the page is as before
    if (!lessons) void loadLessons().then((l) => { lessons = l; syncLesson(); }).catch(() => {});
    // the summary is its own file: the picture and verses do not wait for it
    if (!sums) void loadSummaries().then((s) => { sums = s; if (scene === sc) paintPicture(sc); }).catch(() => {});
    return;
  }
  scene = null;
  showBrowse(r, initial ? { y: initial.y, n: initial.n ?? BATCH } : restore ? history.state : null);
  initial = undefined;
}

function failed() {
  const g = $('sc-grid');
  g.innerHTML = `<div class="gx-fail" style="grid-column:1/-1"><p></p><button type="button" class="gx-btn primary"></button></div>`;
  g.querySelector('p')!.textContent = t('The list of scenes did not load. Check your connection and try again.', '画卷目录没有载入。请检查网络后重试。', 'Список сцен не загрузился. Проверьте соединение и попробуйте снова.');
  const b = g.querySelector('button')!;
  b.textContent = t('Try again', '重试', 'Повторить');
  b.addEventListener('click', () => { g.innerHTML = '<span class="gx-sk plate"></span><span class="gx-sk plate"></span>'; void start(); });
}

async function start() {
  try { ix = await loadIndex(); } catch { failed(); return; }
  await route();
}

window.addEventListener('hashchange', () => void route(true));
window.addEventListener('keydown', (e) => {
  if (!scene || !ix || e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.target as HTMLElement).closest('input, textarea, select') || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowLeft') { const n = neighbour(ix, scene, -1); if (n) go(`#p=${n.id}`); }
  else if (e.key === 'ArrowRight') { const n = neighbour(ix, scene, 1); if (n) go(`#p=${n.id}`); }
});
onLocale(() => {
  applyStatic();
  if (!ix) return;
  const r = parse();
  // the passage follows the language by itself (it shares the reader's session)
  if (scene) { paintPicture(scene); syncLesson(); } else { listNow = inScope(r); paintBrowseHead(r, listNow.length); void paintBooks(); paintGrid(true); }
});
void start();
