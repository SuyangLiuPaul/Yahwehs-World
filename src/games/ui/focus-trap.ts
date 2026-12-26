/** Where Tab or Shift+Tab goes inside a modal: always one of its own controls, wrapping at both ends. Returns the index to focus. */
export function trapIndex(count: number, active: number, shift: boolean): number {
    if (count <= 0) return -1;
    if (active < 0) return shift ? count - 1 : 0;
    return (active + (shift ? -1 : 1) + count) % count;
}
const FOCUSABLE = 'button:not([disabled]), a[href], summary, select, input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** Keeps Tab inside `root` (a native dialog's own handling can let focus leave on some engines). */
export function trapFocus(root: HTMLElement): void {
    root.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(e => !e.closest('[hidden]') && e.getClientRects().length > 0);
        if (!items.length) { event.preventDefault(); return; }
        event.preventDefault();
        items[trapIndex(items.length, items.indexOf(document.activeElement as HTMLElement), event.shiftKey)]!.focus();
    });
}
