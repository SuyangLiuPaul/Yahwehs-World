import type { CameraRig } from './camera.ts';
/** Gestures are camera shortcuts. Every build operation also has a DOM/keyboard path. */
export function bindInput(canvas: HTMLCanvasElement, rig: CameraRig, invalidate: () => void, action: (key: string) => void) {
    const points = new Map<number, {
        x: number;
        y: number;
    }>();
    let distance = 0, angle = 0;
    const down = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); points.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (points.size === 2) {
        const [a, b] = [...points.values()];
        distance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        angle = Math.atan2(a!.y - b!.y, a!.x - b!.x);
    } };
    const move = (e: PointerEvent) => {
        const p = points.get(e.pointerId);
        if (!p)
            return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        points.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (points.size === 2) {
            const [a, b] = [...points.values()], d = Math.hypot(a!.x - b!.x, a!.y - b!.y), ang = Math.atan2(a!.y - b!.y, a!.x - b!.x);
            if (Math.abs(d - distance) > 40) {
                rig.stepZoom(d > distance ? 1 : -1);
                distance = d;
            }
            if (Math.abs(ang - angle) > Math.PI / 6) {
                rig.yaw += Math.sign(ang - angle) * Math.PI / 2;
                angle = ang;
            }
        }
        else if (e.buttons === 2) {
            if (Math.abs(dx) > 4)
                rig.yaw += Math.sign(dx) * Math.PI / 2;
        }
        else
            rig.pan(-dx / rig.zoom, dy / rig.zoom);
        invalidate();
    };
    const up = (e: PointerEvent) => points.delete(e.pointerId);
    const wheel = (e: WheelEvent) => { e.preventDefault(); rig.stepZoom(e.deltaY < 0 ? 1 : -1); invalidate(); };
    const key = (e: KeyboardEvent) => {
        if ((e.target as HTMLElement)?.closest('input,select,textarea,button,dialog'))
            return;
        const k = e.key.toLowerCase();
        let handled = true;
        if (['arrowleft', 'a'].includes(k))
            rig.pan(-8, 0);
        else if (['arrowright', 'd'].includes(k))
            rig.pan(8, 0);
        else if (['arrowup', 'w'].includes(k))
            rig.pan(0, -8);
        else if (['arrowdown', 's'].includes(k))
            rig.pan(0, 8);
        else if (k === '+' || k === '=')
            rig.stepZoom(1);
        else if (k === '-')
            rig.stepZoom(-1);
        else if (k === 'q' || k === 'e')
            rig.yaw += (k === 'q' ? -1 : 1) * Math.PI / 2;
        else if (['enter', 'z', 'h', 'escape', 'r', 'home'].includes(k) || /^[1-9]$/.test(k))
            action(k);
        else
            handled = false;
        if (handled) {
            e.preventDefault();
            invalidate();
        }
    };
    const context = (e: Event) => e.preventDefault();
    const home = () => action('home');
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('contextmenu', context);
    canvas.addEventListener('dblclick', home);
    document.addEventListener('keydown', key);
    return () => { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('contextmenu', context); canvas.removeEventListener('dblclick', home); document.removeEventListener('keydown', key); };
}
