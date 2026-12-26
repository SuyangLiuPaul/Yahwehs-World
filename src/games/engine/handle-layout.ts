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
