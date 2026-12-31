// The parts of the home page that are drawn from the index after it has arrived: the day's scene, the books to browse,
// and the line that answers an old globe link. Apart from home.ts so the first view does not carry them.
import { brand, t } from '../locale.ts';
import { bookTitle, isOldTestament, refText, sceneTitle, type GalleryIndex, type Scene } from './data.ts';
import { plate } from './media.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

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

export function paintHero(ix: GalleryIndex, back: number, paintEdition: () => void) {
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

export function paintBrowse(ix: GalleryIndex, testament: 'ot' | 'nt') {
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

export function paintNotice(ix: GalleryIndex, journey: string | null) {
  const box = $('hm-notice');
  const target = journey && ix.journeyScene[journey];
  box.hidden = false;
  box.innerHTML = `<span></span>${target ? '<a class="gx-btn quiet sm" href=""></a>' : ''}`;
  box.querySelector('span')!.textContent = t('The globe is not open in this version; the scenes are.', '地球版暂未开放；这里是画卷。', 'Глобус в этой версии пока закрыт; здесь — сцены.');
  const a = box.querySelector<HTMLAnchorElement>('a');
  if (a && target) { a.href = `/scenes.html#p=${target}`; a.textContent = t('See the first scene of that journey', '看这条路线的第一幕', 'Первая сцена этого путешествия'); }
}
