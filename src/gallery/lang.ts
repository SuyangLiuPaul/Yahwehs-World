// Settings opens on the four languages, each named in its own language.
import { applyStatic, fullLocale, onLocale, setLocale, t, type Locale } from '../locale.ts';

/** Each reading named in itself. A reader looking for 繁體 must not have to recognise the word in English. */
export const LANG_NAMES: { id: Locale; name: string; tag: string }[] = [
  { id: 'en', name: 'English', tag: 'en' },
  { id: 'zh-Hans', name: '简体中文', tag: 'zh-Hans' },
  { id: 'zh-Hant', name: '繁體中文', tag: 'zh-Hant' },
  { id: 'ru', name: 'Русский', tag: 'ru' },
];

const label = () => t('Settings', '设置', 'Настройки');

export function mountLangMenu(root: HTMLElement | null) {
  if (!root) return;
  const btn = root.querySelector<HTMLButtonElement>('.lang-btn');
  const pop = root.querySelector<HTMLElement>('.lang-pop');
  if (!btn || !pop) return;

  const items = () => Array.from(pop.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]'));

  const mark = () => {
    const cur = fullLocale();
    for (const el of items()) if (el.dataset.locale) el.setAttribute('aria-checked', String(el.dataset.locale === cur));
    const current = pop.querySelector<HTMLElement>('.lp-current')!;
    current.textContent = LANG_NAMES.find(l => l.id === cur)!.name;
    current.lang = cur;
    btn.setAttribute('aria-label', label());
    btn.title = label();
  };

  let openNow = false;
  let shut: ((keep?: boolean) => void) | undefined;
  /** `keep`: something else opens from here and takes over the history entry */
  const close = (refocus = true, keep = false) => {
    if (!openNow) return;
    openNow = false;
    shut?.(keep);
    shut = undefined;
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus({ preventScroll: true });
  };
  const open = (focus: 'first' | 'last' | 'current' = 'current') => {
    openNow = true;
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    void import('../back-close.ts').then((m) => { if (openNow && !shut) shut = m.backCloses(() => close()); });
    const list = items();
    const at = focus === 'last' ? list[list.length - 1]
      : focus === 'first' ? list[0]
        : list.find((el) => el.getAttribute('aria-checked') === 'true') ?? list[0];
    at?.focus({ preventScroll: true });
  };

  btn.addEventListener('click', () => (openNow ? close() : open()));
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); open('first'); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); open('last'); }
  });

  pop.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-settings]')) {
      close(true, true);
      void import('./settings.ts').then(m => m.openSettings(btn));
      return;
    }
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-locale]');
    if (!el) return;
    close();
    void setLocale(el.dataset.locale as Locale);
  });

  pop.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') { close(false); return; }   // Tab leaves the menu; the page behind it is not inert
    if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length]?.focus(); }
    else if (e.key === 'Home') { e.preventDefault(); list[0]?.focus(); }
    else if (e.key === 'End') { e.preventDefault(); list[list.length - 1]?.focus(); }
  });

  // one press anywhere else puts it away
  document.addEventListener('pointerdown', (e) => {
    if (openNow && !root.contains(e.target as Node)) close(false);
  }, true);

  mark();
  onLocale(() => { mark(); applyStatic(root); });
}
