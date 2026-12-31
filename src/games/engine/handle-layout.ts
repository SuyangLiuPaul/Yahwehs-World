/** Pure layout for the measuring handles: each sits as near its scene point as it can without covering or touching any control or another handle. */
export interface Box { left: number; top: number; right: number; bottom: number }
export interface HandleIn { x: number; y: number; w: number; h: number }
const hits = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const boxAt = (x: number, y: number, w: number, h: number): Box => ({ left: x - w / 2, top: y - h / 2, right: x + w / 2, bottom: y + h / 2 });
/** w and h already include the breathing gap. Handles are placed in order; later ones also avoid earlier ones. Falls back to the desired point when no free place exists. */
export function layoutHandles(handles: HandleIn[], obstacles: Box[], view: { width: number; height: number }, step = 6): { x: number; y: number; free: boolean }[] {
    const placed: Box[] = [], out: { x: number; y: number; free: boolean }[] = [];
    for (const hd of handles) {
        const { x, y, w, h } = hd, ok = (cx: number, cy: number) => {
            const me = boxAt(cx, cy, w, h);
            return me.left >= 0 && me.top >= 0 && me.right <= view.width && me.bottom <= view.height && !obstacles.some(o => hits(me, o)) && !placed.some(o => hits(me, o));
        };
        let best: { x: number; y: number } | undefined;
        if (ok(x, y)) best = { x, y };
        else {
            let d = Infinity;
            for (let cy = h / 2; cy <= view.height - h / 2; cy += step) for (let cx = w / 2; cx <= view.width - w / 2; cx += step) {
                const dist = Math.hypot(cx - x, cy - y);
                if (dist < d && ok(cx, cy)) { d = dist; best = { x: cx, y: cy }; }
            }
        }
        if (!best) {
            // B4 P3-5: no place clear of every control. Handles still never touch each other (w and h carry the 8 px gap): relax the controls, not the handles.
            let d = Infinity;
            for (let cy = h / 2; cy <= view.height - h / 2; cy += step) for (let cx = w / 2; cx <= view.width - w / 2; cx += step) {
                const dist = Math.hypot(cx - x, cy - y), me = boxAt(cx, cy, w, h);
                if (dist < d && !placed.some(o => hits(me, o))) { d = dist; best = { x: cx, y: cy }; }
            }
        }
        const at = best ?? { x, y };
        placed.push(boxAt(at.x, at.y, w, h));
        out.push({ ...at, free: !!best });
    }
    return out;
}

/** A label and the point of the part it names (`ax`, `ay`, on the screen). */
export interface LabelIn extends HandleIn { ax: number; ay: number }
/** Labels that can be told apart by eye: each stands nearest to its own part, and labels of parts that lie one above the other keep that order
 *  (Paul, 2026-12-26: the three storeys' labels had changed places, so a right answer looked wrong and a wrong one right). `stacked` sets them in
 *  one column beside the parts, top part first. */
export function arrangeLabels(labels: LabelIn[], obstacles: Box[], view: { width: number; height: number }, stacked = false): { x: number; y: number; free: boolean }[] {
    if (stacked && labels.length > 1) {
        const order = labels.map((_, i) => i).sort((a, b) => labels[a]!.ay - labels[b]!.ay), w = Math.max(...labels.map(l => l.w)), H = labels.reduce((n, l) => n + l.h, 0);
        const ax = Math.max(...labels.map(l => l.ax)), ay = labels.reduce((n, l) => n + l.ay, 0) / labels.length;
        const [at] = layoutHandles([{ x: Math.min(view.width - w / 2 - 4, ax + w / 2 + 26), y: ay, w, h: H }], obstacles, view), out: { x: number; y: number; free: boolean }[] = [];
        let y = at!.y - H / 2;
        for (const i of order) { out[i] = { x: at!.x, y: y + labels[i]!.h / 2, free: at!.free }; y += labels[i]!.h; }
        return out;
    }
    // Where the first try would leave a label nearer to another part than to its own, the labels step outwards, away from the middle of the parts.
    const cx = labels.reduce((n, l) => n + l.ax, 0) / labels.length, cy = labels.reduce((n, l) => n + l.ay, 0) / labels.length;
    let best: { x: number; y: number; free: boolean }[] | undefined, least = Infinity;
    for (const push of labels.length < 2 ? [0] : [0, 16, 32, 48, 64, 84]) {
        const at = matched(labels.map(l => { const d = Math.hypot(l.ax - cx, l.ay - cy) || 1; return { ...l, x: l.x + (l.ax - cx) / d * push, y: l.y + (l.ay - cy) / d * push }; }), obstacles, view), n = misplaced(labels, at);
        if (n < least) { least = n; best = at; }
        if (!n) break;
    }
    return best!;
}
/** How many labels stand nearer to another part than to their own. */
export function misplaced(labels: LabelIn[], at: { x: number; y: number }[]): number {
    const gap = (i: number, j: number) => Math.hypot(Math.max(0, Math.abs(at[i]!.x - labels[j]!.ax) - labels[j]!.w / 2), Math.max(0, Math.abs(at[i]!.y - labels[j]!.ay) - labels[j]!.h / 2));
    return labels.filter((_, i) => labels.some((_, j) => j !== i && gap(i, j) < gap(i, i) - 1)).length;
}
/** The free places, shared out so that the lines are shortest: the shortest lines never cross. */
function matched(labels: LabelIn[], obstacles: Box[], view: { width: number; height: number }) {
    const spots = layoutHandles(labels, obstacles, view), n = labels.length;
    if (n < 2 || n > 4) return spots;
    const fits = (order: number[]) => { const b = order.map((s, i) => boxAt(spots[s]!.x, spots[s]!.y, labels[i]!.w, labels[i]!.h)); return b.every((q, i) => q.left >= 0 && q.right <= view.width && !obstacles.some(o => hits(q, o)) && !b.some((r, j) => j > i && hits(q, r))); };
    const cost = (order: number[]) => order.reduce((c, s, i) => c + Math.hypot(spots[s]!.x - labels[i]!.ax, spots[s]!.y - labels[i]!.ay), 0);
    let best = labels.map((_, i) => i), least = cost(best);
    const walk = (order: number[]) => { if (order.length === n) { const c = cost(order); if (c < least - .5 && fits(order)) { least = c; best = order; } return; } for (let s = 0; s < n; s++) if (!order.includes(s)) walk([...order, s]); };
    walk([]);
    return best.map(s => spots[s]!);
}
