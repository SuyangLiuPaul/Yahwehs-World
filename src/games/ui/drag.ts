import { el } from './dom.ts';
/** Pull a word of the verse down into the picture with a finger, a pen or the mouse. A press that does not move is left to the button's own click.
 *  The word is held a little above the finger, so the finger never hides it. */
export interface DragHooks {
    start(button: HTMLButtonElement): boolean;
    /** Over the picture (true) or over the verse and the buttons (false). */
    move(over: boolean): void;
    drop(button: HTMLButtonElement, from: DOMRect): void;
    end(): void;
    reduced(): boolean;
}
export const DRAG_FROM = 7, LIFT = 40;
export function bindWordDrag(root: HTMLElement, hooks: DragHooks) {
    let live: { id: number; b: HTMLButtonElement; x: number; y: number; copy?: HTMLElement; w: number; h: number; home: DOMRect } | undefined;
    const over = (x: number, y: number) => { const at = document.elementFromPoint(x, y); return !!at?.closest('.game-canvas, .g-handles, .g-task'); };
    const place = (x: number, y: number) => { const d = live!; d.copy!.style.transform = `translate(${x - d.w / 2}px,${y - d.h / 2 - LIFT}px)`; };
    root.addEventListener('pointerdown', e => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.take[aria-pressed=false]');
        if (!b || live || e.button > 0) return;
        delete b.dataset.dragged;
        const home = b.querySelector('.g-chip')!.getBoundingClientRect();
        live = { id: e.pointerId, b, x: e.clientX, y: e.clientY, w: home.width, h: home.height, home };
        try { b.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    });
    root.addEventListener('pointermove', e => {
        if (!live || e.pointerId !== live.id) return;
        if (!live.copy) {
            if (Math.hypot(e.clientX - live.x, e.clientY - live.y) < DRAG_FROM) return;
            if (!hooks.start(live.b)) { live = undefined; return; }
            live.b.dataset.dragged = 'true'; live.b.classList.add('lifted');
            live.copy = el('span', 'g-fly g-held', live.b.querySelector('.g-chip')!.textContent ?? '');
            live.copy.style.fontSize = getComputedStyle(live.b).fontSize;
            document.body.append(live.copy);
            const r = live.copy.getBoundingClientRect(); live.w = r.width; live.h = r.height;
        }
        if (e.pointerType === 'mouse' && e.cancelable) e.preventDefault();
        place(e.clientX, e.clientY);
        const on = over(e.clientX, e.clientY); live.copy.classList.toggle('over', on); hooks.move(on);
    });
    const finish = (e: PointerEvent) => {
        if (!live || e.pointerId !== live.id) return;
        const d = live, copy = d.copy; live = undefined;
        if (!copy) return;
        // the click that follows a drag is not a tap
        setTimeout(() => { delete d.b.dataset.dragged; }, 60);
        d.b.classList.remove('lifted');
        const from = copy.getBoundingClientRect(), ok = e.type === 'pointerup' && over(e.clientX, e.clientY);
        hooks.end();
        if (ok) { copy.remove(); hooks.drop(d.b, from); return; }
        if (hooks.reduced()) { copy.remove(); return; }
        const home = d.b.isConnected ? d.b.querySelector('.g-chip')!.getBoundingClientRect() : d.home;
        const glide = copy.animate([{ transform: copy.style.transform }, { transform: `translate(${home.left}px,${home.top}px)`, opacity: .6 }], { duration: 320, easing: 'cubic-bezier(.3,0,.2,1)' });
        glide.onfinish = glide.oncancel = () => copy.remove();
    };
    // touch-action has no effect on an inline element, so the card began to scroll and Chrome cancelled the pointer a frame later (2026-12-27):
    // the first move of a finger that came down on a word is kept for the word itself.
    root.addEventListener('touchmove', e => { if (live && e.cancelable) e.preventDefault(); }, { passive: false });
    root.addEventListener('pointerup', finish);
    root.addEventListener('pointercancel', finish);
    root.addEventListener('contextmenu', e => { if ((e.target as HTMLElement).closest('.take')) e.preventDefault(); });
    return { get active() { return !!live?.copy; } };
}
