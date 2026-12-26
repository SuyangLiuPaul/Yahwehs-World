import type { Choice, GameDef, Quest } from '../core/contracts.ts';
import { button, el } from './dom.ts';
import { label } from './strings.ts';
/** DOM controls are the keyboard, touch and Assist path. They edit the same draft as scene gestures. */
export function buildControls(q: Quest, c: Choice, g: GameDef, change: (c: Choice) => void) {
    const root = el('div', 'game-controls');
    if (q.mech === 'measure' && c.dims)
        for (const key of Object.keys(q.expect.dims ?? {})) {
            const row = el('label', '', key), value = el('input');
            value.type = 'number';
            value.min = '.5';
            value.max = '400';
            value.step = g.parts.find(p => p.id === q.part)?.snap.toString() ?? '1';
            value.value = String(c.dims[key] ?? 1);
            value.addEventListener('change', () => { const n = value.valueAsNumber; if (Number.isFinite(n) && n > 0 && n <= 400)
                change({ ...c, dims: { ...c.dims, [key]: n } }); });
            row.append(value);
            root.append(row);
        }
    if (q.mech === 'count' && c.count !== undefined)
        for (const delta of [-1, 1])
            root.append(button(delta < 0 ? '−' : '+', () => change({ ...c, count: Math.max(1, Math.min(1000, c.count! + delta)) })));
    if (q.mech === 'orient')
        root.append(button('↻', () => change({ ...c, facing: ((c.facing ?? 0) + 90) % 360 })));
    if (q.mech === 'place') {
        const rotations = g.parts.find(p => p.id === q.part)?.rotations ?? 0;
        if (rotations)
            root.append(button('↻', () => change({ ...c, rot: ((c.rot ?? 0) + 1) % rotations })));
    }
    if (q.mech === 'order')
        for (const [i, item] of (c.order ?? []).entries())
            root.append(button(`${item} ↑`, () => { if (!i)
                return; const order = [...c.order!]; [order[i - 1], order[i]] = [order[i]!, order[i - 1]!]; change({ ...c, order }); }));
    root.setAttribute('aria-label', label('build'));
    return root;
}
