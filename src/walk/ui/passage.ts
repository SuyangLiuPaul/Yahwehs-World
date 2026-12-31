// "Read it where it stands": the verse reference in a walk's caption opens those verses over the walk, in the same
// reader the pictures use (editions, side by side, copy, "read the whole chapter"). The reader is loaded on the first
// press, not with the walk. The tour waits while the passage is open and goes on when it is closed.
import { onLocale, t } from '../../locale.ts';
import type { PassageSpec, ReaderHandle } from '../../reader/index.ts';

/** The first range of a caption reference: "出 25:23–40、26:35" → "出 25:23–40". */
export const firstRange = (s: string): string => s.split(/[、；;,]| · /)[0]!.trim();

/** What the reader can parse for each reference as it is shown. The shown form is the reader's language, and the
 *  Synodal short names ("3 Цар") are not names the parser knows, so the English one is kept beside it. */
const english = new Map<string, string>();
export const rememberRef = (shown: string, en: string) => { english.set(shown, en); };

export function installWalkPassage(verse: HTMLElement) {
  verse.setAttribute('role', 'button');
  verse.tabIndex = 0;
  let dialog: HTMLDialogElement | null = null;
  let host: HTMLElement;
  let handle: ReaderHandle | null = null;
  let resume = false;

  const label = () => {
    const word = t('Read the passage', '读这段经文', 'Читать этот отрывок');
    verse.title = word;
    verse.setAttribute('aria-label', `${verse.textContent ?? ''} — ${word}`);
    dialog?.querySelector('button.wp-close')?.replaceChildren(t('Back to the walk', '回到走进', 'Вернуться к прогулке'));
  };
  onLocale(label);
  new MutationObserver(label).observe(verse, { childList: true, characterData: true, subtree: true });
  label();

  const build = () => {
    dialog = document.createElement('dialog');
    dialog.id = 'walk-passage';
    dialog.innerHTML = '<div class="wp-body"></div><button type="button" class="wp-close"></button>';
    host = dialog.querySelector('.wp-body') as HTMLElement;
    dialog.querySelector('.wp-close')!.addEventListener('click', () => dialog!.close());
    dialog.addEventListener('close', () => {
      // only if it is still paused: the reader may have moved on with the arrow keys
      const toggle = document.getElementById('tour-toggle');
      if (resume && toggle?.textContent === '▶') toggle.click();
      resume = false;
    });
    // keys and touches in the passage are not steps in the walk
    for (const ev of ['keydown', 'keyup', 'wheel', 'touchstart', 'touchmove', 'pointerdown']) dialog.addEventListener(ev, (e) => e.stopPropagation());
    document.body.append(dialog);
    label();
  };

  const open = async () => {
    const [reader, bridge] = await Promise.all([import('../../reader/index.ts'), import('../../gallery/reader-bridge.ts')]);
    const ref = reader.parseReference(firstRange(english.get(verse.textContent ?? '') ?? verse.textContent ?? ''));
    if (!ref || dialog?.open) return;
    if (!dialog) build();
    const toggle = document.getElementById('tour-toggle');
    if (toggle && !toggle.hidden && toggle.textContent === '❚❚') { toggle.click(); resume = true; }
    const from = ref.v1 ?? 1;
    const spec: PassageSpec = { book: ref.book, from: { chapter: ref.chapter, verse: from }, to: { chapter: ref.chapter, verse: ref.v1 == null ? 200 : ref.v2 ?? from }, limit: 24 };
    dialog!.showModal();
    if (handle) { await handle.goto(spec); return; }
    handle = await reader.mountPassage(host, {
      session: bridge.readerSession(), route: 'none', origin: bridge.ORIGIN,
      onOpenChapter: (r) => { location.href = `/bible.html${reader.formatHash({ ref: r })}`; },
    }, spec);
  };

  verse.addEventListener('click', () => void open());
  verse.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); void open(); } });
}
