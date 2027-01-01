// The Bible page: the reader module's chapter view, on the same Session as the passages under the pictures.
// /bible.html#ref=Genesis 15:1-5 (and &ed=, &par=, &m=, &lang=) is the reader's own address; a picture's "whole chapter"
// link lands here with the picture's verses marked. The old address /bible.html?book=1&ch=15 still works.
import './reader-page.css';
import { lastChapter, rememberChapter } from './chapter.ts';
import { tabPosition } from './tabs.ts';
import { applyStatic, bindSwitch, ensureScript, onLocale } from '../locale.ts';
import { loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { BOOKS, mountReader } from '../reader/index.ts';
import { legacyBookQueryNumber } from '../book-query.ts';
import { formatHash } from '../reader/route.ts';
import { readerSession } from './reader-bridge.ts';

loadingSteps(1);
bindSwitch(null); // the Settings menu is wired by src/gallery/chrome.ts; this is here for <html lang>
applyStatic();
// The page's own words (the hidden h1) follow the language, and the Traditional table arrives after the first pass, so run again.
onLocale(() => applyStatic());

// An address from before the reader module: ?book=<1..66>&ch=<n> becomes #ref=
{
  const q = new URLSearchParams(location.search);
  const book = legacyBookQueryNumber(q.get('book'), BOOKS.length);
  if (book !== null && !/(?:^|[#&])ref=/.test(location.hash)) {
    const chapter = legacyBookQueryNumber(q.get('ch'), BOOKS[book - 1]!.chapters) ?? 1;
    history.replaceState(null, '', `/bible.html${formatHash({ ref: { book, chapter } })}`);
  }
}

const restore = tabPosition();
const saved = lastChapter();
if (!location.hash && saved && saved.chapter <= BOOKS[saved.book - 1]!.chapters) {
  history.replaceState(history.state, '', formatHash({ ref: saved }));
}

// The chapter bar sticks under the site's own bar, whatever height it has on this screen.
const nav = document.querySelector<HTMLElement>('.sitenav');
const host = document.getElementById('reader')!;
const stick = () => host.style.setProperty('--yr-sticky-top', `${nav?.offsetHeight ?? 0}px`);
stick();
if (nav && 'ResizeObserver' in window) new ResizeObserver(stick).observe(nav);

// The chapter and its pictures are one view. The gallery index is a separate (small) file, so the chapter is not
// held up by it: the reader mounts at once with whatever platesFor can answer, and re-renders once the index is in.
// The chapter and its pictures are one view, but they are two files. The page is ready as soon as the TEXT is on
// screen; the gallery index is fetched alongside and the plates appear in place when it lands (refresh keeps the
// reader's scroll anchor, so the words the reader is looking at do not move).
// Start the index alongside the plates without making its decoder a dependency of the chapter.
void import('./data.ts').then(m => m.loadIndex()).catch(() => {});
// The code that turns the index into plates is small and fetched beside them: it is not needed to read the chapter.
let painter: typeof import('./plates.ts') | null = null;
// Their captions are converted for a 繁體 reader, so they wait for the whole table; the chapter does not.
const plates = Promise.all([import('./plates.ts'), ensureScript()]).then(([m]) => { painter = m; return m.readyPlates(); }).catch(() => false);
const platesFor = (book: number) => painter?.platesFor(book) ?? [];
// The opening screen lifts on the FIRST PAINT of the chapter (onNavigate fires inside the reader's show(), straight
// after it has written the verses), not when mountReader's promise settles. The scrim was still fully opaque over a
// completely rendered, legible chapter four seconds in (P1-4): it made the fastest page on the site feel like the
// slowest and dimmed text the reader could already read. .finally() stays, because a chapter that FAILS to load
// never reaches onNavigate and its error state must not sit behind the scrim either. pageReady() is idempotent.
const standing = () => { loadingStep(); pageReady(); };
const session = readerSession();
void mountReader(host, { session, route: 'hash', platesFor, onNavigate: ref => { rememberChapter(ref); standing(); } })
  .finally(standing)
  .then(async (r) => { if (await plates) await r.refresh(); if (restore && restore.hash === location.hash) window.scrollTo(0, restore.y); });

// ReaderView builds the bar at mount and replaces its children on navigation,
// edition and language changes. Decorate the host's buttons only, before paint.
const bar = host.querySelector('.yr-bar')!;
function labelBar() {
  const edition = bar.querySelector<HTMLElement>('[data-act="edition"]');
  const pick = bar.querySelector<HTMLElement>('[data-act="pick"]');
  if (!edition || !pick) return;
  const set = session.set();
  edition.dataset.compact = set.length > 1 ? '×' + set.length : set[0]!.narrow;
  edition.setAttribute('aria-label', set.map(e => e.menu).join(', '));
  const chapter = pick.firstElementChild!.textContent!;
  pick.toggleAttribute('data-long', chapter.length > 13);
  pick.setAttribute('aria-label', chapter + ', ' + session.tr('pickChapter'));
}
labelBar();
new MutationObserver(labelBar).observe(bar, { childList: true });

// Leave native text selection alone. The reader opens its own action bar only after a verse tap.
const help = nav?.querySelector<HTMLButtonElement>('.gx-help');
help?.addEventListener('click', () => void import('./reader-help.ts').then(m => m.showHelp(help)));
const firstTap = new MutationObserver(() => {
  const label = host.querySelector<HTMLElement>('.yr-selbar:not([hidden]) .yr-sel-n');
  if (!label) return;
  firstTap.disconnect();
  void import('./reader-help.ts').then(m => m.teachSelection(label));
});
firstTap.observe(host, { childList: true, subtree: true });
