/** One finger on a thing carries it; one finger on bare ground moves the view; two fingers bring it nearer. The view never turns. */
export interface Held { /** held from the first touch, before the finger has moved */ now?: boolean; /** false: it does not come */ move(x: number, y: number): boolean; drop(x: number, y: number): void; cancel(): void }
export interface Hands { grab(x: number, y: number, touch: boolean): Held | undefined; tap(x: number, y: number): void; pan(dx: number, dy: number): void; pinch(ratio: number): void }
export const SLOP = 7;
export function bindTouch(canvas: HTMLElement, h: Hands) {
    const at = new Map<number, { x: number; y: number }>();
    let one: { id: number; x: number; y: number; t: number; g?: Held; live: boolean; moved: boolean } | undefined, span = 0;
    const gap = () => { const [a, b] = [...at.values()]; return Math.hypot(a!.x - b!.x, a!.y - b!.y); };
    const down = (e: PointerEvent) => {
        if (e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
        at.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (at.size === 1) one = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), g: h.grab(e.clientX, e.clientY, e.pointerType !== 'mouse'), live: false, moved: false }, one.live = one.moved = !!one.g?.now;
        else { if (one?.live) one.g!.cancel(); one = undefined; if (at.size === 2) span = gap(); }
    };
    const move = (e: PointerEvent) => {
        const p = at.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
        if (at.size === 2) { p.x = e.clientX; p.y = e.clientY; const d = gap(); if (span > 0 && Math.abs(d - span) > 3) { h.pinch(d / span); span = d; } return; }
        if (!one || one.id !== e.pointerId) return;
        if (!one.moved && Math.hypot(e.clientX - one.x, e.clientY - one.y) < SLOP) return;
        one.moved = true; p.x = e.clientX; p.y = e.clientY;
        if (one.g) { one.live = one.g.move(e.clientX, e.clientY); if (!one.live) one = undefined; }
        else h.pan(dx, dy);
    };
    const up = (e: PointerEvent) => {
        at.delete(e.pointerId); if (!one || one.id !== e.pointerId) return; const o = one; one = undefined;
        if (o.live) { if (e.type === 'pointerup') o.g!.drop(e.clientX, e.clientY); else o.g!.cancel(); }
        else if (!o.moved && e.type === 'pointerup' && performance.now() - o.t < 700) h.tap(e.clientX, e.clientY);
    };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); h.pinch(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
}
