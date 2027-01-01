import { t } from '../locale.ts';
import { bookTitle, isOldTestament, type GalleryIndex } from './data.ts';
const $ = (id: string) => document.getElementById(id)!;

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
