/** The screen is built anew at every paint, and a button that is taken out from under a finger loses its tap, or leaves the word that hangs on the
 *  finger hanging for good. So a paint that comes while a finger is down on the screen waits until it is up. */
export function steady(root: EventTarget, page: EventTarget, paint: () => void) {
    let down = false, owed = false, late: ReturnType<typeof setTimeout> | undefined;
    const up = () => { down = false; clearTimeout(late); if (owed) setTimeout(() => { if (owed && !down) paint(); }); };
    root.addEventListener('pointerdown', () => { down = true; clearTimeout(late); });
    page.addEventListener('click', up, true);   // before the button's own answer, which paints at once
    page.addEventListener('pointerup', () => { if (down) late = setTimeout(up, 120); }, true);   // a finger that slid away sends no click
    page.addEventListener('pointercancel', up, true);
    return {
        /** Asked first by paint(): true means not now, and it is called again when the finger is up. */
        wait() { owed = down; return down; },
        up,
    };
}
