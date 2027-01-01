import { fullLocale, hant, onLocale, t } from '../locale.ts';
import { bookTitle, loadIndex, loadSummaries, refText, sceneTitle, type GalleryIndex, type Summaries } from './data.ts';
import { searchResults, type Result } from './search-results.ts';
import { referenceLabel } from '../reader/books.ts';
import { plate } from './media.ts';
import { openSheet } from './sheet.ts';
import { buildSearchIndex, searchIndex } from './search-index.ts';

// The palette module itself is lazy-loaded. Cache across openings, invalidate when
// the script table arrives or locale changes (hant is locale dependent).
let cached: ReturnType<typeof buildSearchIndex> | null = null;
let cachedIx: GalleryIndex | null = null;
let cachedSums: Summaries | null = null;
onLocale(() => { cached = null; });
function indexFor(ix: GalleryIndex, sums: Summaries | null) {
  if (!cached || cachedIx !== ix || cachedSums !== sums) {
    cached = buildSearchIndex(ix, sums, bookTitle, hant); cachedIx = ix; cachedSums = sums;
  }
  return cached;
}

let current: HTMLDialogElement | null = null;
let refresh: (() => void) | undefined;
onLocale(() => refresh?.());

export function openSearch(initial = '', from?: HTMLElement | null) {
  if (current?.open) { current.querySelector<HTMLInputElement>('input')?.focus(); return; }
  current = openSheet({
    title: t('Search', '搜索', 'Поиск'),
    className: 'gx-pal center',
    // P2-3: hand the focus back to the control that opened the palette. openSheet falls back to whatever had focus,
    // and on macOS a click on a <button> does not give it focus, so that fallback was BODY and closing the palette
    // dropped the reader at the top of the page. The caller names its trigger instead.
    returnFocus: from ?? undefined,
    render(body, close) {
      body.innerHTML = `<div class="gx-pal-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" role="combobox" aria-expanded="true" aria-controls="gx-pal-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></div>
        <ul class="gx-pal-list" id="gx-pal-list" role="listbox"></ul><p class="gx-pal-hint"></p>`;
      const input = body.querySelector('input')!;
      const list = body.querySelector<HTMLElement>('#gx-pal-list')!;
      const hint = body.querySelector<HTMLElement>('.gx-pal-hint')!;
      let ix: GalleryIndex | null = null;
      let sums: Summaries | null = cachedSums;
      let rows: Result[] = [];
      let at = 0;

      const setHint = (s: string) => { hint.textContent = s; hint.hidden = !s; };
      const labels = () => {
        input.placeholder = t('John 3, a picture, a place or a game', '约3、画名、地点或游戏', 'Ин 3, картина, место или игра');
        input.setAttribute('aria-label', t('Search', '搜索', 'Поиск'));
      };
      const paint = () => {
        list.replaceChildren(...rows.map((row, n) => {
          const li = document.createElement('li');
          li.setAttribute('role', 'presentation');
          const a = document.createElement('a');
          a.className = 'gx-pal-row';
          a.id = `gx-pal-${n}`;
          a.href = row.href;
          a.setAttribute('role', 'option');
          a.setAttribute('aria-selected', String(n === at));
          const txt = document.createElement('span');
          const title = document.createElement('span'), ref = document.createElement('span');
          title.className = 't';
          ref.className = 'r';
          txt.append(title, ref);
          if ('scene' in row) {
            a.append(plate(row.scene, { kind: 'thumb' }));
            title.textContent = sceneTitle(row.scene);
            ref.textContent = refText(row.scene);
          } else if ('chapter' in row) {
            a.classList.add('gx-pal-chapter');
            title.textContent = t('Read the chapter', '读这一章', 'Читать главу');
            ref.textContent = referenceLabel(row.chapter, fullLocale());
          } else {
            const item = row.activity;
            const image = new Image(72, 41);
            image.src = item.still;
            image.alt = '';
            a.append(image);
            title.textContent = t(item.title.en, item.title.zh, item.title.ru);
            const kind = item.kind === 'games' ? t('Game', '游戏', 'Игра') : t('3D walk', '立体导览', 'Прогулка в 3D');
            ref.textContent = kind + ' · ' + t(item.ref.en, item.ref.zh, item.ref.ru);
          }
          a.append(txt);
          a.addEventListener('click', () => close());
          li.append(a);
          return li;
        }));
        input.setAttribute('aria-activedescendant', rows.length ? `gx-pal-${at}` : '');
      };
      let previous = '';
      const run = () => {
        const q = input.value.trim();
        const selected = q === previous ? rows[at]?.href : undefined;
        previous = q;
        at = 0;
        if (!q) { rows = []; paint(); setHint(t('Try 创 12, Gen 12:1, John 3, or a word from a title.', '试试「创 12」、Gen 12:1、John 3，或画名里的一个词。', 'Попробуйте «Быт 12», Gen 12:1, Ин 3 или слово из названия.')); return; }
        rows = searchResults(q, ix, () => searchIndex(indexFor(ix!, sums), q), hant);
        if (selected) at = Math.max(0, rows.findIndex(r => r.href === selected));
        paint();
        setHint(rows.length ? '' : t('No matches. Try a book name and chapter.', '没有找到。试试书卷名加章数。', 'Ничего не найдено. Попробуйте название книги и номер главы.'));
      };

      labels();
      setHint(t('Loading…', '正在载入…', 'Загрузка…'));
      void loadIndex().then((x) => {
        ix = x;
        input.value ||= initial;
        const ready = () => { warm(); run(); };
        if ('requestIdleCallback' in window) window.requestIdleCallback(ready); else setTimeout(ready, 0);
      }).catch(() => setHint(t('The scene list did not load. Close this and try again.', '画卷目录没有载入。关闭后重试。', 'Список сцен не загрузился. Закройте и попробуйте снова.')));
      // Warm the normalised index in idle time on first open. Fetch once; failed
      // summaries leave title/book matching available and can retry on input.
      let summaryPending: Promise<void> | null = null;
      const warm = () => {
        if (ix) indexFor(ix, sums);
        if (!sums && !summaryPending) summaryPending = loadSummaries().then((s) => {
          sums = s;
          const ready = () => { if (ix) indexFor(ix, sums); if (body.isConnected) run(); };
          if ('requestIdleCallback' in window) window.requestIdleCallback(ready); else setTimeout(ready, 0);
        }).catch(() => {}).finally(() => { summaryPending = null; });
      };
      if ('requestIdleCallback' in window) window.requestIdleCallback(warm); else setTimeout(warm, 0);
      let timer: ReturnType<typeof setTimeout> | undefined;
      input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { timer = undefined; if (body.isConnected) { warm(); run(); } }, 70);
      });
      input.addEventListener('keydown', (e) => {
        if (e.isComposing) return;
        if (e.key === 'Enter' && timer !== undefined) { clearTimeout(timer); timer = undefined; run(); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          if (!rows.length) return;
          e.preventDefault();
          at = (at + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length;
          list.querySelectorAll('[role=option]').forEach((el, n) => el.setAttribute('aria-selected', String(n === at)));
          input.setAttribute('aria-activedescendant', `gx-pal-${at}`);
          list.querySelector(`#gx-pal-${at}`)?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter' && rows[at]) {
          e.preventDefault();
          list.querySelector<HTMLAnchorElement>(`#gx-pal-${at}`)?.click();
        }
      });
      // A locale event for a previous opening must never repaint a newer palette.
      refresh = () => { labels(); run(); };
      queueMicrotask(() => input.focus());
    },
    onClose() { current = null; refresh = undefined; },
  });
}
