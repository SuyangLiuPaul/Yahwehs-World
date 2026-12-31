import { tokenize, tokensToHtml } from '../../reader/text.ts';
import { refText } from '../../gallery/data.ts';
import type { Card, Edition, ResolvedTake } from '../core/contracts.ts';
import { el, ico, link } from './dom.ts';
import { label } from './strings.ts';
import { takeKey } from '../core/guide.ts';
export { takeKey };
const BOOKS: Record<number, string> = { 1: 'Genesis', 2: 'Exodus', 11: '1 Kings', 14: '2 Chronicles' };
const langOf = (e: Edition) => e === 'cuvs-yhwh' ? 'zh-Hans' : e === 'cuvs-yhwh-tr' ? 'zh-Hant' : e === 'rst-yhwh' ? 'ru' : 'en';
/** "Genesis 6:15", never an edition code. */
export const refLabel = (card: Card) => refText({ b: card.ref.b, s: card.ref.b * 1000000 + card.ref.c * 1000 + card.ref.v[0], e: card.ref.b * 1000000 + card.ref.c * 1000 + card.ref.v[1] }) || `${card.ref.b} ${card.ref.c}:${card.ref.v.join('–')}`;
/** The reference row: the verse's address on the left, a Read link on the right (a 44 px hit area). */
export function refRow(card: Card, edition: Edition) {
    const row = el('div', 'g-ref');
    const read = link('', `/bible.html#ref=${encodeURIComponent(`${BOOKS[card.ref.b] ?? card.ref.b} ${card.ref.c}:${card.ref.v[0]}`)}`);
    read.append(label('read'), ico('next'));
    read.setAttribute('aria-label', `${label('read')}: ${refLabel(card)} (${edition})`);
    row.append(el('span', '', refLabel(card)), read);
    return row;
}
/** One pass over the whole verse. The text is byte-exact: each take's character range is wrapped where it stands, and the
 *  whitespace at the edge of a slice is kept (a tokenizer trims it), so no space or comma is lost. */
/** The tokens of a slice without its footnote markers (B4R3 item 3). Only the edition's note marker goes; every word and mark of the verse stays. */
export const plainTokens = (raw: string, edition: Edition) => tokenize(raw, edition).filter(t => t.k !== 'note');
export function verse(card: Card, edition: Edition, cardIndex: number, taken: ReadonlySet<string>, onTake: (t: ResolvedTake, from: DOMRect | undefined) => void, hinted = false, readOnly = false, plain = false) {
    const root = el('p', 'g-verse');
    root.lang = langOf(edition);
    let notes = 0;
    const slice = (raw: string) => {
        const lead = raw.match(/^\s*/)![0], trail = raw.length > lead.length ? raw.match(/\s*$/)![0] : '';
        const holder = el('span');
        holder.innerHTML = tokensToHtml(plain ? plainTokens(raw, edition) : tokenize(raw, edition), edition, `game-note-${cardIndex}-${notes++}`, n => String(n));
        holder.prepend(lead);
        holder.append(trail);
        return holder;
    };
    let from = 0;
    // A take is a button, which is an atomic box: a line may break right after it, so a comma, a closing quote or bracket, or a Chinese
    // stop could start the next line (an opening bracket could end one). Neither a no-wrap pair nor a word joiner holds across the button.
    // So the mark stays with its take: it is drawn inside the button, after (or before) the take's own words, where it can never be
    // separated. The take's words, its aria-label and the verse text are unchanged; the mark is an aria-hidden .g-edge.
    const closing = /^[,.;:!?)\]}"'\u2019\u201d\u00bb\u2026\u3001\u3002\uff0c\uff1b\uff1a\uff01\uff1f\uff09\u300d\u300f\u3009\u300b]+/, opening = /[(\[{"'\u2018\u201c\u00ab\uff08\u300c\u300e\u3008\u300a]+$/;
    for (const take of card.takes) {
        if (take.start < from) continue;
        const gap = card.text.slice(from, take.start), open = readOnly ? '' : gap.match(opening)?.[0] ?? '';
        root.append(slice(gap.slice(0, gap.length - open.length)));
        if (readOnly) root.append(slice(card.text.slice(take.start, take.end)));
        else {
            const b = el('button', hinted ? 'take hint' : 'take'), tail = card.text.slice(take.end).match(closing)?.[0] ?? '';
            b.type = 'button';
            b.dataset.take = takeKey(cardIndex, take);
            const edge = (mark: string) => { const e = el('span', 'g-edge'); e.setAttribute('aria-hidden', 'true'); e.textContent = mark; return e; };
            if (open) b.append(edge(open));
            const chip = el('span', 'g-chip'); chip.append(slice(card.text.slice(take.start, take.end)));
            b.append(chip);
            if (tail) b.append(edge(tail));
            b.setAttribute('aria-label', `${label('take')}: ${take.text}`);
            b.setAttribute('aria-pressed', String(taken.has(takeKey(cardIndex, take))));
            b.dataset.card = String(cardIndex);
            b.addEventListener('click', () => { if (!b.dataset.dragged) onTake(take, chip.getBoundingClientRect()); });
            root.append(b);
            from = take.end + tail.length; continue;
        }
        from = take.end;
    }
    root.append(slice(card.text.slice(from)));
    root.addEventListener('click', event => {
        const target = event.target as HTMLElement;
        const b = target.closest<HTMLButtonElement>('.yr-fn');
        if (b) { const note = root.querySelector<HTMLElement>(`#${b.getAttribute('aria-controls')}`); if (note) { note.hidden = !note.hidden; b.setAttribute('aria-expanded', String(!note.hidden)); } return; }
        if (!target.closest('.take') && !readOnly) { const dot = el('span', 'g-tap'); dot.style.left = `${event.clientX}px`; dot.style.top = `${event.clientY}px`; document.body.append(dot); setTimeout(() => dot.remove(), 200); }
    });
    return root;
}
