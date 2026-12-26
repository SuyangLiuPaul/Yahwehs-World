import * as T from 'three';
import type { Box } from '../../core/contracts.ts';
import { buildBronzeAltar } from '../../../structures/furnishings.ts';
import type { FurnishingKind } from './world.ts';
import { PALETTE } from '../../engine/palette.ts';
import { arkBoxes, tableBoxes, incenseBoxes, lampstandBoxes } from './furniture.ts';

const cache = new Map<FurnishingKind, Box[]>();
/** Surface voxelisation on the 1/8-cubit grid, then merge x-runs. Call builders unchanged;
 * discard their textures, materials and animation metadata. No emissive material reaches the game.
 * Triangle/cell intersection preserves thin branches and poles; centroid sampling loses them. */
export function voxelise(root: T.Group, colour: string, sourceColours = false): Box[] {
    root.updateMatrixWorld(true);
    const cells = new Map<string, string>(), tri = new T.Triangle(), bounds = new T.Box3(), cell = new T.Box3();
    const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>(), textures = new Set<T.Texture>();
    root.traverse(o => {
        if (!(o instanceof T.Mesh)) return;
        geometries.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            materials.add(m);
            for (const value of Object.values(m)) if (value instanceof T.Texture && !value.userData.shared) textures.add(value);
        }
        // The source altar's coals are added only by our t5.5 flame layer.
        if (o.userData.ember || o.userData.flame || o.userData.smoke || !o.visible) return;
        const source = (Array.isArray(o.material) ? o.material[0] : o.material) as T.MeshStandardMaterial;
        const distance = (hex: number) => { const c = new T.Color(hex); return (c.r - source.color.r) ** 2 + (c.g - source.color.g) ** 2 + (c.b - source.color.b) ** 2; };
        const palette = sourceColours ? Object.keys(PALETTE).reduce((a, b) => distance(PALETTE[a]!) < distance(PALETTE[b]!) ? a : b) : colour;
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(o.matrixWorld);
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i += 3) {
            tri.a.fromBufferAttribute(p, i); tri.b.fromBufferAttribute(p, i + 1); tri.c.fromBufferAttribute(p, i + 2);
            bounds.setFromPoints([tri.a, tri.b, tri.c]);
            for (let y = Math.floor(bounds.min.y * 8); y <= Math.floor(bounds.max.y * 8); y++)
                for (let z = Math.floor(bounds.min.z * 8); z <= Math.floor(bounds.max.z * 8); z++)
                    for (let x = Math.floor(bounds.min.x * 8); x <= Math.floor(bounds.max.x * 8); x++) {
                        const key = `${x},${y},${z}`;
                        if (cells.has(key)) continue;
                        cell.min.set(x / 8, y / 8, z / 8); cell.max.set((x + 1) / 8, (y + 1) / 8, (z + 1) / 8);
                        if (cell.intersectsTriangle(tri)) cells.set(key, palette);
                    }
        }
        g.dispose();
    });
    for (const g of geometries) g.dispose();
    for (const t of textures) t.dispose();
    for (const m of materials) m.dispose();
    const rows = new Map<string, number[]>();
    for (const [key, palette] of cells) { const [x, y, z] = key.split(',').map(Number); const row = `${y},${z},${palette}`; if (!rows.has(row)) rows.set(row, []); rows.get(row)!.push(x!); }
    const boxes: Box[] = [];
    for (const [key, xs] of rows) {
        const [y, z, palette] = key.split(','); xs.sort((a, b) => a - b);
        for (let i = 0; i < xs.length;) { const start = xs[i]!; let end = start; while (++i < xs.length && xs[i] === end + 1) end++; boxes.push([start / 8, Number(y) / 8, Number(z) / 8, (end - start + 1) / 8, .125, .125, palette!]); }
    }
    return boxes;
}

/** The four gold pieces are authored boxes (furniture.ts, B4R3 item 11); the bronze altar is still the walk's model on the 1/8-cubit grid.
 *  `texel` (cubits to a screen texel) only matters to the lampstand, whose branches are drawn one texel thick. */
const authored = new Map<string, Box[]>();
export function furnishingBoxes(kind: FurnishingKind, texel = .125): Box[] {
    if (kind !== 'altar') {
        // a level of detail every eighth of a ladder step: the lines of a piece (branches, poles) follow the texel, so they are solid at every zoom
        const k = (Math.round(Math.max(.05, Math.min(1, texel)) * 40) / 40).toFixed(3), key = `${kind}|${k}`; let b = authored.get(key);
        if (!b) { b = kind === 'lampstand' ? lampstandBoxes(Number(k)) : kind === 'ark' ? arkBoxes(Number(k)) : kind === 'table' ? tableBoxes(Number(k)) : incenseBoxes(Number(k)); authored.set(key, b); }
        return b;
    }
    const existing = cache.get(kind); if (existing) return existing;
    const root = buildBronzeAltar(1, 'tabernacle-full');
    let boxes = voxelise(root, 'bronze', true);
    {
        // B4 P1-14: the altar is bronze in the one bronze ramp (dark parts, the grate and coals, stay charcoal); base darker, rim and horns lit.
        const top = Math.max(...boxes.map(b => b[1] + b[4]));
        boxes = boxes.map(b => { const lum = ((PALETTE[b[6].split('@')[0]!] ?? 0) >> 16 & 255) * .3 + ((PALETTE[b[6].split('@')[0]!] ?? 0) >> 8 & 255) * .59 + ((PALETTE[b[6].split('@')[0]!] ?? 0) & 255) * .11;
            const k = lum < 70 ? 'charcoal' : b[1] + b[4] > top - .45 ? 'bronze@1' : b[1] < .5 ? 'bronze@-1' : 'bronze'; return [b[0], b[1], b[2], b[3], b[4], b[5], k] as Box; });
    }
    cache.set(kind, boxes);
    return boxes;
}
