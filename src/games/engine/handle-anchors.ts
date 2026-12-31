import type { GameId } from '../core/contracts.ts';
/** Where each measure of a part is measured, in cubits: the point on the part itself that its label is joined to. Two measures of one part never share a point. */
export type P3 = [number, number, number];
export type Dims = Record<string, number | undefined>;
/** Slots whose labels stand one above the other in the order of their parts (the three storeys of the side chambers, 1 Kgs 6:6). */
export const STACKED: ReadonlySet<string> = new Set(['s2.3']);
export function measureAnchors(game: GameId, quest: string, keys: string[], d: Dims, box: readonly (number | undefined)[], draft: { x: number; z: number; length: number; width: number; height: number }): Record<string, P3> {
    const out: Record<string, P3> = {}, own = PARTS[quest]?.(d);
    const L = d.length ?? 300, W = d.width ?? 50, H = d.height ?? 30;
    for (const k of keys) {
        if (own?.[k]) out[k] = own[k]!;
        else if (game === 'ark') out[k] = k === 'length' ? [0, 0, W / 2 + 3] : k === 'width' ? [L / 2 + 3, 0, 0] : [L / 2 + 1, H / 2, W / 2 + 1];
        else if (quest === 't4.1') out[k] = k === 'length' ? [draft.x, 0, draft.z + draft.width / 2] : k === 'width' ? [draft.x + draft.length / 2, 0, draft.z] : [draft.x + draft.length / 2, draft.height / 2, draft.z + draft.width / 2];
        else out[k] = k === 'length' ? [(box[0]! + box[2]!) / 2, 0, box[3]! + 1] : k === 'width' ? [box[2]! + 1, 0, (box[1]! + box[3]!) / 2] : [box[2]!, box[4]! / 2, box[3]!];
    }
    return out;
}
/** length, width and height of a box standing on the ground: the middle of its south edge, of its east edge, and of the upright between them. */
const upright = (x0: number, z0: number, x1: number, z1: number, h: number): Record<string, P3> => ({ length: [(x0 + x1) / 2, 0, z1], width: [x1, 0, (z0 + z1) / 2], height: [x1, h / 2, z1] });
const PARTS: Record<string, (d: Dims) => Record<string, P3>> = {
    'a3.2': d => ({ height: [(d.length ?? 300) / 2, (d.houseHeight ?? 30) - 1, (d.width ?? 50) / 2] }),   // the cubit is at the top (Gen 6:16)
    's2.1': d => upright(-30, -(d.width ?? 20) / 2, -30 + (d.length ?? 60), (d.width ?? 20) / 2, d.height ?? 30),
    // the porch lies across the front of the house (1 Kgs 6:3): its length runs north to south, its depth goes out to the east
    's2.2': d => ({ length: [31 + (d.width ?? 10), 0, -(d.length ?? 20) / 4], width: [31 + (d.width ?? 10) / 2, 0, (d.length ?? 20) / 2 + 1] }),
    // each storey on its own outer wall, lowest first (1 Kgs 6:6)
    's2.3': d => Object.fromEntries([1, 2, 3].map(i => [`width${i}`, [22, i * 5 - 2.5, 14 - i + (d[`width${i}`] ?? i + 4)] as P3])),
    's3.2': d => upright(-30, -(d.width ?? 20) / 2, -30 + (d.length ?? 20), (d.width ?? 20) / 2, d.height ?? 20),
    's3.3': d => ({ height: [-22, (d.height ?? 10) * .6, 5] }),
    's4.2': d => ({ height: [36, (d.height ?? 18) * .72, 7], girth: [38, 2.5, 7] }),
    's5.1': d => ({ width: [48, 2 + (d.height ?? 5), 24 - (d.width ?? 10) / 4], height: [48 + (d.width ?? 10) / 2, 3.5, 24], girth: [46, 5, 24 + (d.width ?? 10) / 2] }),
    't2.1': d => ({ length: [-15, (d.length ?? 10) * .7, .15], width: [-15 + (d.width ?? 1.5) / 4, .3, .15] }),   // the board stands: its length is upright
    't3.1': d => ({ length: [-2, 6, 5.4], width: [-(d.width ?? 4) / 2, 10.2, -1] }), 't3.2': d => ({ length: [-2, 6, 5.5], width: [-(d.width ?? 4) / 2, 10.3, -1] }),
    't5.1': d => upright(20 - (d.length ?? 5) / 2, -(d.width ?? 5) / 2, 20 + (d.length ?? 5) / 2, (d.width ?? 5) / 2, d.height ?? 3),
    't5.3': d => upright(-(d.length ?? 100) / 2, -(d.width ?? 50) / 2, (d.length ?? 100) / 2, (d.width ?? 50) / 2, d.height ?? 5),
};
