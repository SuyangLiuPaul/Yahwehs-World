// Back closes what is open over the page, not the page. Opening adds one history entry at the same address; Back takes it, and closing by
// hand takes it away again, so none is left behind. The pages never hear of these moves. Loaded on the first opening.
interface Over { id: number; url: string; close: () => void }
const open: Over[] = [];
let ours = false, last = 0, moving = false;
// a move to another page that has begun wins: going back now would call it off
addEventListener('beforeunload', () => { moving = true; });

addEventListener('popstate', (e) => {
  if (ours) { ours = false; e.stopImmediatePropagation(); return; }
  const top = open[open.length - 1];
  if (!top || history.state?.gxOver === top.id) return;
  open.pop();
  top.close();
  if (location.href === top.url) e.stopImmediatePropagation();
}, true);

/** Something has opened; `close` shuts it. Call the result when it has been shut; with `keep` the entry stays, for a move that takes its place. */
export function backCloses(close: () => void): (keep?: boolean) => void {
  const me: Over = { id: last = Math.max(Date.now(), last + 1), url: location.href, close };
  // an entry nothing answers to any more (one thing shut and the next opened from it) is taken over, not added to
  const spare = history.state?.gxOver && !open.some((o) => o.id === history.state.gxOver);
  // the entry underneath keeps where the page was scrolled to, for the reader to return there
  if (!spare) history.replaceState({ ...history.state, yrScroll: scrollY }, '');
  history[spare ? 'replaceState' : 'pushState']({ ...history.state, gxOver: me.id }, '');
  open.push(me);
  moving = false;   // still here: a mail link or a download began nothing
  return (keep) => {
    const at = open.indexOf(me);
    if (at < 0) return;                       // Back has already taken it
    open.splice(at, 1);
    if (!keep) setTimeout(() => { if (!moving && history.state?.gxOver === me.id) { ours = true; history.back(); } });
  };
}

const held = new WeakSet<HTMLDialogElement>();
/** The same for a dialog that is open. Its owner sets data-leaving before closing it when it is about to go somewhere else. */
export function overDialog(d: HTMLDialogElement): void {
  if (!d.open || held.has(d)) return;
  held.add(d);
  const done = backCloses(() => d.close());
  // a link inside takes the place of the entry, so Back from there returns to the page and not to the sheet
  const link = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.download || !a.protocol.startsWith('http')) return;
    e.preventDefault();
    done(true);
    location.replace(a.href);
  };
  d.addEventListener('click', link);
  d.addEventListener('close', () => {
    held.delete(d);
    d.removeEventListener('click', link);
    done(!!d.dataset.leaving);
    delete d.dataset.leaving;
  }, { once: true });
}
