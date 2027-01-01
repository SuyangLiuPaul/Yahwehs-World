// The parts of the home page that are drawn from the index after it has arrived: the day's picture
// and the line that answers an old globe link. Apart from home.ts so the first view does not carry them.
import { brand, t } from '../locale.ts';
import { chapterOf, verseOf, refText, sceneTitle, type GalleryIndex, type Scene } from './data.ts';
import { BOOKS } from '../books.ts';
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
export function paintHero(ix: GalleryIndex) {
  const passed = ix.scenes.filter(s => s.ok);
  if (!passed.length) return;
  const sc = pickOfDay(passed, today());
  $('hm-kicker').textContent = t("Today’s picture", '今日画卷', 'Картина дня');
  $('hm-title').textContent = sceneTitle(sc);
  // One reference, in the reader's language (P1-8). The English one used to be printed beside it on every
  // non-English page — twice per picture page — including for a Russian reader reading a Russian edition.
  $('hm-ref').textContent = refText(sc);
  const link = $<HTMLAnchorElement>('hm-plate');
  link.href = `/scenes.html#p=${sc.id}`;
  link.setAttribute('aria-label', `${sceneTitle(sc)} · ${refText(sc)}`);
  $('hm-plate-note').replaceChildren();
  link.replaceChildren(plate(sc, { kind: 'full', eager: true, noteHost: $('hm-plate-note') }));
  const start = BOOKS[sc.b - 1]!.en + ' ' + chapterOf(sc.s) + ':' + verseOf(sc.s);
  $<HTMLAnchorElement>('hm-read').href = '/bible.html#ref=' + encodeURIComponent(start);
  document.title = `${brand()} · ${sceneTitle(sc)}`;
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
