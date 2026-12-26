import { el, ibtn } from './dom.ts';
import { label } from './strings.ts';
/** A cream plate over a scrim. On a phone it is a bottom sheet (CSS). Escape and the scrim close it; focus returns to the opener. */
export class Sheet {
    root = el('div', 'g-scrim');
    private panel = el('section', 'g-sheet');
    private from: HTMLElement | null = null;
    onClose?: () => void;
    constructor() {
        this.root.hidden = true;
        this.panel.setAttribute('role', 'dialog');
        this.panel.setAttribute('aria-modal', 'true');
        this.root.append(this.panel);
        this.root.addEventListener('pointerdown', e => { if (e.target === this.root) this.close(); });
        document.body.append(this.root);
    }
    get isOpen() { return !this.root.hidden; }
    open(title: string, content: HTMLElement, from: HTMLElement | null = document.activeElement as HTMLElement) {
        this.from = from;
        const close = ibtn('close', label('close'), () => this.close(), 'sheet-close');
        const scroll = el('div', 'g-sheet-scroll'); scroll.append(content);
        this.panel.replaceChildren(el('h2', '', title), close, scroll);
        this.panel.setAttribute('aria-label', title);
        this.root.hidden = false;
        close.focus();
    }
    close() { if (this.root.hidden) return; this.root.hidden = true; this.from?.focus?.(); this.onClose?.(); }
}
