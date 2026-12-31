import type { CameraRig } from './camera.ts';
/** Gestures are camera shortcuts. Every build operation also has a DOM/keyboard path. */
/** Something in the picture taken hold of by a finger: a pile of timber, a stone, a pillar. The camera does not move while it is held. */
export interface Grab { move(x: number, y: number): void; drop(x: number, y: number): void; cancel(): void }
export function bindInput(canvas: HTMLCanvasElement, rig: CameraRig, invalidate: () => void, action: (key: string) => void, tap?: (x: number, y: number) => void,
    grab?: (x: number, y: number) => Grab | undefined, perCubit = () => rig.zoom) {
    const points = new Map<number, {
        x: number;
        y: number;
    }>();
    let distance = 0, angle = 0;
    /* Step B, 2026-12-27: a thing under the finger is taken hold of and the camera stays where it is; bare ground still moves the camera, and a
       second finger always belongs to the camera, so the held thing goes back to where it came from. The finger must travel the same few pixels
       as a word of the verse does before anything lifts, so a tap on a thing is still a tap. */
    let held: { id: number; g: Grab; x: number; y: number; live: boolean } | undefined;
    /** A tap is one finger down and up within 9 px and half a second; anything else is the camera's. */
    let press: { id: number; x: number; y: number; t: number } | undefined;
    const letGo = () => { held?.g.cancel(); held = undefined; };
    const down = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); points.set(e.pointerId, { x: e.clientX, y: e.clientY }); press = points.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : undefined;
    if (points.size === 1 && e.button <= 0 && grab) { const g = grab(e.clientX, e.clientY); if (g) held = { id: e.pointerId, g, x: e.clientX, y: e.clientY, live: false }; }
    else if (points.size > 1) letGo();
    if (points.size === 2) {
        const [a, b] = [...points.values()];
        distance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        angle = Math.atan2(a!.y - b!.y, a!.x - b!.x);
    } };
    const move = (e: PointerEvent) => {
        const p = points.get(e.pointerId);
        if (!p)
            return;
        if (held && held.id === e.pointerId) {
            points.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (!held.live && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 7) return;   // the same few pixels a word of the verse travels before it lifts
            held.live = true; press = undefined;
            held.g.move(e.clientX, e.clientY);
            return;
        }
        if (press && press.id === e.pointerId) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 9) return; press = undefined; }   // a trembling finger does not move the camera
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        points.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (points.size === 2) {
            const [a, b] = [...points.values()], d = Math.hypot(a!.x - b!.x, a!.y - b!.y), ang = Math.atan2(a!.y - b!.y, a!.x - b!.x);
            if (Math.abs(d - distance) > 40) {
                rig.stepZoom(d > distance ? 1 : -1);
                distance = d;
            }
            /* the turn since the last step, the short way round: two fingers side by side stand at the seam of atan2, where one pixel is +pi to -pi */
            const turn = Math.atan2(Math.sin(ang - angle), Math.cos(ang - angle));
            if (Math.abs(turn) > Math.PI / 6) {
                rig.yaw += Math.sign(turn) * Math.PI / 2;
                angle = ang;
            }
        }
        else if (e.buttons === 2) {
            if (Math.abs(dx) > 4)
                rig.yaw += Math.sign(dx) * Math.PI / 2;
        }
        else
            rig.pan(-dx / perCubit(), -dy / perCubit());   // the ground goes with the finger, both ways and just as far: `perCubit` is CSS px to the cubit, for rig.zoom alone counts the engine's own big pixels
        invalidate();
    };
    const up = (e: PointerEvent) => {
        points.delete(e.pointerId);
        if (held?.id === e.pointerId) { const h = held; held = undefined; if (h.live && e.type === 'pointerup') h.g.drop(e.clientX, e.clientY); else h.g.cancel(); }
        if (e.type === 'pointerup' && press?.id === e.pointerId && performance.now() - press.t < 500 && e.button <= 0) tap?.(e.clientX, e.clientY);
        press = undefined;
    };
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
