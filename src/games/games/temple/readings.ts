import data from './readings.json';
import type { Card, Edition, Words } from '../../core/contracts.ts';
import { el } from '../../ui/dom.ts';
import { refRow, verse } from '../../ui/card.ts';

/** A fixed, motionless wire comparison. Numbers label the two cited shafts; the
 * five-cubit capitals are retained. No porch/pomegranate alternative is drawn. */
export function pillarComparison(): HTMLElement {
    const root = el('figure', 'g-pillar-readings');
    root.style.margin = '16px 0';
    const columns = el('div'); columns.style.cssText = 'display:flex;align-items:flex-end;justify-content:center;gap:48px;height:248px';
    for (const height of [18, 35]) {
        const column = el('div'); column.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px';
        const shaft = el('div'); shaft.style.cssText = `width:28px;height:${(height + 5) * 5}px;border:2px ${height === 35 ? 'dashed' : 'solid'} currentColor;background:${height === 18 ? 'var(--gold)' : 'transparent'}`;
        const cap = el('div'); cap.style.cssText = 'height:25px;border-bottom:2px solid currentColor'; shaft.append(cap);
        column.append(shaft, el('span', '', String(height))); columns.append(column);
    }
    root.append(columns); return root;
}
export function addReadings(root: HTMLElement, edition: Edition, words: (w: Words) => string) {
    for (const [i, entry] of data.entries()) {
        const section = el('section', 'g-temple-reading'); section.append(el('p', '', words(entry.label)));
        for (const card of entry.cards[edition] as unknown as Card[]) section.append(refRow(card, edition), verse(card, edition, 100 + i, new Set(), () => {}, false, true));
        if (i === 1) section.append(pillarComparison());
        root.append(section);
    }
}
