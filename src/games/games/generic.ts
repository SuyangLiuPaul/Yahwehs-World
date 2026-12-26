import type { Box, Choice, GameDef, ReplayEntry } from '../core/contracts.ts';
import { quests } from '../core/state.ts';
export interface Built { boxes: Box[]; length?: number; width?: number; height?: number }
/** Skeleton build for games whose part meshes are not written yet (P2): every finished quest shows its part's placeholder boxes,
 *  scaled to the measured dimensions where the player gave them, at the zone the player chose or at the world placement. */
export function genericBuild(game: GameDef, replay: ReplayEntry[], current?: { quest: string; choice: Choice }): Built {
    const boxes: Box[] = [], all = quests(game);
    for (const e of [...replay, ...(current ? [current] : [])]) {
        const q = all.find(v => v.id === e.quest), p = q && game.parts.find(v => v.id === q.part);
        if (!q || !p?.boxes) continue;
        const d = e.choice.dims ?? {}, sx = d.length ?? d.width1 ?? 0, [fw, fd] = p.footprint;
        const w = sx && d.width ? sx : fw, dep = d.width ?? d.length ? (d.width ?? fd) : fd;
        const place = game.world.placements[q.part], dx = e.choice.x ?? place?.[0] ?? 0, dz = e.choice.z ?? place?.[2] ?? 0;
        for (const b of p.boxes) boxes.push([dx + b[0] * (w / fw), (e.choice.y ?? 0) + b[1] * (d.height ? d.height / Math.max(b[4], 1) : 1), dz + b[2] * (dep / fd), b[3] * (w / fw), b[4] * (d.height ? d.height / Math.max(b[4], 1) : 1), b[5] * (dep / fd), b[6]]);
    }
    return { boxes };
}
