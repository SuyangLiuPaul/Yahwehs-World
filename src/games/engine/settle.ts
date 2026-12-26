import type { Object3D } from 'three';
import { mesh } from './mesh.ts';
/** Two frames of one-texel squash, four palette dust pixels. Caller skips entirely under reduced motion. */
export function settle(root: Object3D, zoom: number, draw: () => void) {
    const scale = root.scale.y, amount = 1 / Math.max(1, zoom * 30);
    const dust = mesh([[-2, .2, 28, .5, .5, .5, 'sand'], [0, .6, 29, .5, .5, .5, 'dirt'], [2, .3, 28, .5, .5, .5, 'sand'], [4, .8, 29, .5, .5, .5, 'dirt']]);
    root.add(dust);
    root.scale.y = scale - amount;
    draw();
    requestAnimationFrame(() => { root.scale.y = scale; draw(); requestAnimationFrame(() => { root.remove(dust); dust.geometry.dispose(); draw(); }); });
}
