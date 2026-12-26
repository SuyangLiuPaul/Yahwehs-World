import './collection.css';
import { fullLocale, t } from '../../locale.ts';
import type { Cards, Edition, GameDef, Progress } from '../core/contracts.ts';
import { collection, type CollectionItem } from '../core/collection.ts';
import { el, button, ibtn } from './dom.ts';
import { refLabel, refRow, verse } from './card.ts';
import { label } from './strings.ts';
import { trapFocus } from './focus-trap.ts';

const words = (w: { en: string; zh: string; ru: string }) => t(w.en, w.zh, w.ru);
const edition = (): Edition => ({ 'zh-Hans': 'cuvs-yhwh', 'zh-Hant': 'cuvs-yhwh-tr', ru: 'rst-yhwh' } as Record<string, Edition>)[fullLocale()] ?? 'bsb-yhwh';
/** Quests whose interpretive note speaks of the scene's own view (temple s6.2: "The inner room is not shown"); the collection's picture of the
 *  piece shows it (1 Kgs 8:6), so its dialog does not carry the note. The quest card keeps it. */
export const SCENE_NOTE_ONLY: ReadonlySet<string> = new Set(['s6.2']);
export const collectionTitle = () => t('Collection', '收藏', 'Коллекция');
const title = collectionTitle;
const status = (built: boolean) => built ? label('finished') : t('Not built yet', '尚未建造', 'Ещё не построено');
/** `row`: under 768 px the shelf is one row that scrolls sideways, and its heading opens the game's whole collection in a dialog (Home). */
type Options = { reduced(): boolean; cards?: Cards; quest?: string; row?: boolean };
/** Independent shelf, usable by both the gallery home and the game finish screen. */
export function collectionShelf(game: GameDef, progress: Progress | undefined, options: Options) {
    const root = el('section', 'g-collection'), items = collection(game, progress), disposers: (() => void)[] = [];
    if (options.quest) root.classList.add('g-collection--piece');
    let disposed = false, closeDialog: (() => void) | undefined;
    const count = `${title()} · ${items.filter(i => i.built).length} / ${items.length}`;
    const heading = el('h3', '', options.row ? '' : count);
    let allOff: (() => void) | undefined;
    if (options.row) {
        /* B4R4 item 14 (R3-P2-8): on Home a phone gets one row per game; the heading opens the game's own collection, whole, in a dialog */
        root.classList.add('g-collection--row');
        const all = button(count, () => {
            const dialog = el('dialog', 'g-collection-dialog g-collection-all') as HTMLDialogElement, name = el('h2', '', `${words(game.title)} · ${count}`); name.tabIndex = -1;
            dialog.setAttribute('aria-label', `${words(game.title)} · ${title()}`);
            const whole = collectionShelf(game, progress, { reduced: options.reduced, cards: options.cards }), scroll = el('div', 'g-collection-scroll g-shelf-sheet');
            scroll.append(name, whole.root);
            dialog.append(ibtn('close', label('close'), () => dialog.close(), 'g-collection-close'), scroll);
            trapFocus(dialog); document.body.append(dialog); dialog.showModal(); name.focus({ preventScroll: true });
            let cleaned = false;
            const cleanup = () => { if (cleaned) return; cleaned = true; whole.dispose(); dialog.remove(); all.focus({ preventScroll: true }); allOff = undefined; };
            dialog.addEventListener('close', cleanup, { once: true });
            allOff = () => { dialog.close(); cleanup(); };
        }, 'g-collection-all-open');
        all.dataset.k = `collection-all-${game.id}`;
        heading.append(all);
    }
    root.setAttribute('aria-label', `${words(game.title)} · ${title()}`);
    const grid = el('div', 'g-collection-grid');
    const preview = (item: CollectionItem, large = false) => {
        const canvas = el('canvas', `g-diorama${item.built ? '' : ' g-diorama--locked'}${large ? ' g-diorama--large' : ''}`);
        canvas.width = 96; canvas.height = 72; canvas.setAttribute('aria-hidden', 'true');
        const observer = new IntersectionObserver(entries => {
            if (!entries.some(e => e.isIntersecting)) return;
            observer.disconnect();
            // Home does not load Three/the builders until a diorama enters the viewport.
            void import('../engine/diorama.ts').then(m => {
                if (disposed || !canvas.isConnected) return;
                const off = m.mountDiorama(canvas, game, item, options.reduced);
                if (large) dialogOff = off; else disposers.push(off);
            });
        });
        observer.observe(canvas);
        if (large) dialogOff = () => observer.disconnect(); else disposers.push(() => observer.disconnect());
        return canvas;
    };
    let dialogOff: (() => void) | undefined;
    async function open(item: CollectionItem, from: HTMLButtonElement) {
        closeDialog?.();
        const dialog = el('dialog', 'g-collection-dialog'); dialog.dataset.collectionDialog = '';
        dialog.setAttribute('aria-label', words(item.quest.title));
        const close = ibtn('close', label('close'), () => dialog.close(), 'g-collection-close');
        const body = el('div', 'g-collection-reading'), readings = el('div');
        body.append(readings);
        const heading = el('h2', '', words(item.quest.title)); heading.tabIndex = -1;
        const scroll = el('div', 'g-collection-scroll'); scroll.append(el('span', 'g-collection-stage', `${String(item.index + 1).padStart(2, '0')} / ${String(item.total).padStart(2, '0')} · ${status(item.built)}`), heading, preview(item, true), body);
        dialog.append(close, scroll);
        /* B4R4 item 13 (R3-P2-6b): a note about how the scene is drawn belongs to the scene's card, not to the collection's own picture */
        if (!SCENE_NOTE_ONLY.has(item.quest.id)) for (const note of item.quest.interp) body.append(el('p', 'g-note', words(note)));
        trapFocus(dialog);
        document.body.append(dialog); dialog.showModal();
        /* B4R3 item 17 (R2-P3-2): on opening, focus goes to the dialog's heading (the piece's name is what is read first), not to Close: a dialog opened by
           touch or mouse no longer shows a heavy ring on Close. Tab reaches Close next, and its ring shows for the keyboard only. */
        heading.focus({ preventScroll: true });
        let cleaned = false;
        const cleanup = () => { if (cleaned) return; cleaned = true; dialogOff?.(); dialogOff = undefined; dialog.remove(); from.focus({ preventScroll: true }); closeDialog = undefined; };
        dialog.addEventListener('close', cleanup, { once: true });
        closeDialog = () => { dialog.close(); cleanup(); };
        try {
            const cards: Cards = options.cards ?? await fetch(`/data/games/${game.id}-cards.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
            if (!dialog.isConnected) return;
            for (const [i, card] of (cards[item.quest.id]?.[edition()] ?? []).entries()) {
                if (card.ref.role === 'chip') continue;
                const block = el('div'); block.append(refRow(card, edition()), verse(card, edition(), i, new Set(), () => {}, false, true)); readings.append(block);
            }
        } catch { if (dialog.isConnected) body.prepend(el('p', '', label('retry'))); }
    }
    for (const item of items) {
        if (options.quest && item.quest.id !== options.quest) continue;
        const card = button('', () => { void open(item, card); }, 'g-collection-card');
        card.dataset.k = `collection-${item.quest.id}`;
        const ref = item.quest.refs.find(r => r.role === 'card') ?? item.quest.refs[0]!;
        const reference = refLabel({ ref, text: '', takes: [] });
        card.setAttribute('aria-label', `${words(item.quest.title)} · ${reference} · ${status(item.built)}`);
        card.append(el('span', 'g-collection-index', `${String(item.index + 1).padStart(2, '0')} / ${String(item.total).padStart(2, '0')}${item.built ? ' ✓' : ''}`), preview(item), el('b', '', words(item.quest.title)), el('span', 'g-collection-ref', reference));
        grid.append(card);
    }
    root.append(heading, grid);
    return { root, dispose() { disposed = true; closeDialog?.(); allOff?.(); for (const off of disposers) off(); } };
}
