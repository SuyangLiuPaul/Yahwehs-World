/** Original pixel-grid scene cut. The overlay never participates in hit testing. */
export const CUT_MS = 480, FADE_MS = 120;
export function cutSample(elapsed: number, reduced = false) {
    const t = Math.max(0, Math.min(1, elapsed / (reduced ? FADE_MS : CUT_MS)));
    return { t, done: t === 1, oldOpacity: reduced ? 1 - t : t < .5 ? 1 : 0 };
}
/** Alternating squares sweep diagonally inward, then clear along the same grid. */
export function covered(x: number, y: number, cols: number, rows: number, t: number) {
    if (t <= 0 || t >= 1) return false;
    const rank = ((x + y) / Math.max(1, cols + rows - 2) * .7 + ((x + y) % 2) * .3);
    return t <= .5 ? rank <= t * 2 : rank > (t - .5) * 2;
}
export class SceneDissolve {
    private overlay?: HTMLCanvasElement;
    private frame = 0;
    private timer?: ReturnType<typeof setTimeout>;
    cancel() {
        cancelAnimationFrame(this.frame); clearTimeout(this.timer);
        this.overlay?.remove(); this.overlay = undefined;
    }
    play(source: HTMLCanvasElement, reduced: boolean, cell: number) {
        this.cancel();
        const old = document.createElement('canvas'); old.width = source.width; old.height = source.height;
        old.getContext('2d')!.drawImage(source, 0, 0);
        const rect = source.getBoundingClientRect(), layer = document.createElement('canvas');
        // One backing pixel per scene texel. CSS integer scaling preserves the renderer's grid.
        layer.width = source.width; layer.height = source.height;
        Object.assign(layer.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, pointerEvents: 'none', imageRendering: 'pixelated', zIndex: '7' });
        layer.className = 'g-dissolve'; layer.setAttribute('aria-hidden', 'true');
        document.body.append(layer); this.overlay = layer;
        const ctx = layer.getContext('2d')!, start = performance.now(), duration = reduced ? FADE_MS : CUT_MS;
        const draw = (now: number) => {
            const s = cutSample(now - start, reduced);
            if (s.done) { this.cancel(); return; }
            ctx.clearRect(0, 0, layer.width, layer.height);
            ctx.globalAlpha = s.oldOpacity; ctx.drawImage(old, 0, 0); ctx.globalAlpha = 1;
            if (!reduced) {
                ctx.fillStyle = '#151a20';
                const n = Math.max(1, Math.round(cell)), cols = Math.ceil(layer.width / n), rows = Math.ceil(layer.height / n);
                for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (covered(x, y, cols, rows, s.t)) ctx.fillRect(x * n, y * n, n, n);
            }
            this.frame = requestAnimationFrame(draw);
        };
        draw(start);
        // Cleanup also runs when RAF is throttled/hidden; it never waits for an animation event.
        this.timer = setTimeout(() => this.cancel(), duration);
    }
}
