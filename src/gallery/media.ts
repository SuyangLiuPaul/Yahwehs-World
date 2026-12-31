// Pictures. Every plate on the gallery surface is the text-free square, served from this site's own
// /pictures/ (scripts/build-pictures.mjs). No picture comes from another host, and none has words in its
// pixels: the title, the reference and the summary are HTML beside it.
import type { Scene } from './data.ts';
import { fullLocale, t } from '../locale.ts';
import { fullPictureHost, thumbPictureHost } from '../config/site.ts';
import { versioned } from '../picture-version.ts';

// Web: this site's own /pictures/. Native shell (VITE_TARGET=shell): thumbnails and full pictures are both inside the app and
// come from its own origin (src/config/site.ts).
const THUMB_HOST = thumbPictureHost(import.meta.env);
const FULL_HOST = fullPictureHost(import.meta.env);
// Both carry the picture's version (src/picture-version.ts): a square drawn again has a new address, so no
// browser and no worker can answer it with the copy it already holds.
export const thumbUrl = (id: string) => versioned(`${THUMB_HOST}/pictures/thumb/${id}.webp`, id);
export const fullUrl = (id: string) => versioned(`${FULL_HOST}/pictures/full/${id}.webp`, id);

/** Set by the native shell (src/shell/boot.ts) once the offline pack manager knows which full pictures are stored on the device. */
export const localFull: { url: ((id: string) => string | null) | null } = { url: null };

/** "<8 chars>" = base64url of the top half's RGB then the bottom half's -> a vertical gradient. */
export function lqipGradient(code: string): string | null {
  if (code.length < 8) return null;
  try {
    const b = atob(code.replace(/-/g, '+').replace(/_/g, '/').padEnd(8, '='));
    const c = (i: number) => `rgb(${b.charCodeAt(i)},${b.charCodeAt(i + 1)},${b.charCodeAt(i + 2)})`;
    return `linear-gradient(180deg, ${c(0)}, ${c(3)})`;
  } catch { return null; }
}

export interface PlateOptions {
  kind: 'thumb' | 'full';
  /** the first screen's picture: loaded now, at high priority */ eager?: boolean;
  alt?: string;
  /** where the "needs a connection / Try again" line goes when a full picture cannot be fetched. Default: right after the
   *  link or button the plate sits in (it can never sit inside a button), so a page needs no markup of its own for it. */
  noteHost?: HTMLElement;
}

/** The four languages by hand where Traditional is not just the Simplified converted (the spec's zh-Hant wording for
 *  "connection" is 連線, the Taiwan usage; OpenCC would give 聯網). */
const four = (en: string, hans: string, hant: string, ru: string) => (fullLocale() === 'zh-Hant' ? hant : t(en, hans, ru));

/** The line under a plate whose full picture did not arrive. HTML beside the picture, never over it. */
function plateNote(el: HTMLElement, host: HTMLElement | undefined, retry: () => void): void {
  const note = document.createElement('div');
  note.className = 'gx-plate-note';
  note.setAttribute('role', 'status');
  const msg = document.createElement('span');
  msg.textContent = four('The full picture needs a connection.', '原图需要联网才能载入。', '原圖需要連線才能載入。', 'Полное изображение загружается только при подключении к сети.');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'gx-btn quiet sm';
  btn.textContent = t('Try again', '重试', 'Повторить');
  btn.addEventListener('click', () => { note.remove(); retry(); });
  note.append(msg, btn);
  const anchor = el.closest('a, button') ?? el;
  if (host) host.replaceChildren(note); else anchor.after(note);
  // The page paints the next picture into the same link or button with replaceChildren: the line goes with the plate it belongs to.
  const parent = el.parentElement;
  if (parent) {
    const mo = new MutationObserver(() => { if (!el.isConnected) { note.remove(); mo.disconnect(); } });
    mo.observe(parent, { childList: true });
  }
}

/** A plate: the colour placeholder at once, the picture fading in over it. A scene whose picture is not served
 *  (held by the gate, or excluded by the owner) shows the plain plate and one line of words; it still has its page.
 *
 *  A FULL plate has three steps, so it is never a blank rectangle: the colour, then the thumbnail (bundled in every
 *  native shell, and already cached on the web from the grid) as the plate's own background, then the full picture
 *  fading in over it. If the full picture fails the thumbnail stays and a line under the plate says why, with a way to try
 *  again. It is the same crop (cover) for both, so nothing shifts at the swap, and there is still only one <img>. */
export function plate(sc: Scene, o: PlateOptions): HTMLElement {
  const el = document.createElement('span');
  el.className = 'gx-plate';
  const grad = lqipGradient(sc.q);
  if (!sc.ok) {
    el.classList.add('is-pending');
    const p = document.createElement('span');
    p.className = 'gx-pending';
    p.textContent = t('This scene is still being drawn', '这一幕的画还在画', 'Эта сцена ещё рисуется');
    el.append(p);
    return el;
  }
  if (o.kind === 'thumb' && grad) el.style.background = grad;
  const img = document.createElement('img');
  img.alt = o.alt ?? '';
  img.decoding = 'async';
  if (o.eager) { img.loading = 'eager'; img.fetchPriority = 'high'; } else img.loading = 'lazy';
  if (o.kind === 'full') fullOverThumb(sc, el, img, { under: grad, noteHost: o.noteHost });
  else {
    img.addEventListener('load', () => { el.classList.remove('is-failed'); el.classList.add('is-loaded'); });
    img.addEventListener('error', () => el.classList.add('is-failed'));
    img.src = thumbUrl(sc.id);
    if (img.complete && img.naturalWidth) el.classList.add('is-loaded');
  }
  el.append(img);
  return el;
}

/** The full picture over its thumbnail, on `holder` (which gets .has-thumb, then .is-loaded or .is-failed) with `img` inside
 *  it: the thumbnail is the holder's own background at once, the full picture fades in over it (the page's CSS fades
 *  `.is-loaded img`), and if it fails the thumbnail stays with the "needs a connection / Try again" line (plateNote).
 *  The full plate uses it with `cover`; the picture page's full-screen view with `contain`, so the whole square shows. */
export function fullOverThumb(sc: Scene, holder: HTMLElement, img: HTMLImageElement, o: { fit?: 'cover' | 'contain'; under?: string | null; noteHost?: HTMLElement } = {}): void {
  holder.classList.add('has-thumb');
  holder.style.background = `url("${thumbUrl(sc.id)}") center / ${o.fit ?? 'cover'} no-repeat${o.under ? `, ${o.under}` : ''}`;
  const src = localFull.url?.(sc.id) ?? fullUrl(sc.id);
  img.addEventListener('load', () => { holder.classList.remove('is-failed'); holder.classList.add('is-loaded'); });
  img.addEventListener('error', () => {
    holder.classList.add('is-failed');
    plateNote(holder, o.noteHost, () => { holder.classList.remove('is-failed'); img.removeAttribute('src'); img.src = src; });
  });
  img.src = src;
  if (img.complete && img.naturalWidth) holder.classList.add('is-loaded');
}
