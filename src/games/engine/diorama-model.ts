import * as T from 'three';
import type { Box, GameDef } from '../core/contracts.ts';
import type { CollectionItem } from '../core/collection.ts';
import { arkWorld } from '../games/ark/world.ts';
import { tabernacleWorld } from '../games/tabernacle/world.ts';
import { furnishingBoxes, voxelise } from '../games/tabernacle/parts.ts';
import { genericBuild } from '../games/generic.ts';
import { animalBoxes, personBoxes, turn } from './figures.ts';
import { buildPillar, buildSea } from '../../structures/temple-parts.ts';
import { authoredScene, type Base, type Scene } from './diorama-scenes.ts';

export interface DioramaModel {
    boxes: Box[]; water: Box[]; flames: Box[]; smoke: Box[];
    loop: 'none' | 'bob' | 'smoke' | 'flames' | 'water'; base: Base; bow?: boolean; view?: Scene['view'];
}
const cache = new Map<string, Box[]>();
const move = (bs: Box[], x: number, y: number, z: number): Box[] => bs.map(b => [b[0] + x, b[1] + y, b[2] + z, b[3], b[4], b[5], b[6]]);
/** All geometry comes from the playing renderer/unchanged measured builders, with no textures or light sources. */
export function dioramaModel(game: GameDef, item: CollectionItem, tick = 0): DioramaModel {
    const id = item.quest.id, last = item.replay.at(-1)!, current = { quest: id, choice: last.choice };
    const scene = authoredScene(game.id, id);
    if (scene) {
        // Authored on the tile (B4 P1-8): lift onto the base slab (0.6), water-base scenes stand in the water.
        const lift = scene.base === 'water' ? .5 : .6, up = (bs: Box[] = []) => move(bs, 0, lift, 0);
        let boxes = up(scene.boxes), water = scene.water ? move(scene.water, 0, scene.base === 'water' ? .1 : lift - .6, 0) : [], smoke: Box[] = [];
        const flames = up(scene.flames), loop = scene.loop ?? 'none';
        if (loop === 'smoke' || scene.smoke) {
            const top = Math.max(...boxes.map(b => b[1] + b[4]));
            smoke = Array.from({ length: 3 }, (_, i) => { const u = (tick / 8 + i) % 3; return [Math.round(Math.sin(u) * 2) / 4, top + .5 + u, 0, .45 + u * .15, .35, .45 + u * .15, 'stoneL'] as Box; });
        }
        if (loop === 'bob') boxes = move(boxes, 0, Math.sin(tick * Math.PI / 16) * .12, 0);
        return { boxes, water, flames, smoke, loop, base: scene.base, bow: scene.bow, view: scene.view && { ...scene.view, height: scene.view.height + lift } };
    }
    let boxes: Box[] = [], water: Box[] = [], flames: Box[] = [], smoke: Box[] = [], loop: DioramaModel['loop'] = 'none';
    if (game.id === 'ark') {
        const w = arkWorld(item.replay, current);
        boxes = [...w.structure, ...w.near];
        if (id.startsWith('a4.') || id === 'a5.1') for (const f of w.figs) boxes.push(...move(turn(f.kind === 'person' ? personBoxes(f.robe ?? 'robeBlue', { ...f.opts, q: f.q ?? 0 }, 40) : animalBoxes(f.kind, f.pose), f.q ?? 0), f.x, f.y ?? 0, f.z));
        if (id === 'a6.3') {
            // Isolate the actual altar rather than adding smoke to the whole vessel.
            const [x, z] = w.altar ?? [60, 36];
            boxes = w.props.filter(b => b[0] >= x - 5 && b[0] <= x + 5 && b[2] >= z - 5 && b[2] <= z + 5);
            loop = 'smoke';
        } else if (w.length) loop = 'bob';
    } else if (game.id === 'tabernacle') {
        const w = tabernacleWorld(item.replay, current);
        const isolated: Record<string, string[]> = { 't4.1': ['ark'], 't4.3': ['table', 'lampstand'], 't4.4': ['incense'], 't5.1': ['altar'] };
        const kinds = isolated[id];
        boxes = kinds || id === 't5.2' ? [] : [...w.structure, ...w.near];
        for (const p of [...w.pieces, ...w.nearPieces].filter(p => !kinds || kinds.includes(p.kind))) {
            if (id === 't5.2') continue;
            boxes.push(...furnishingBoxes(p.kind).map(b => [p.x + b[0] * p.scale[0], b[1] * p.scale[1], p.z + b[2] * p.scale[2], b[3] * p.scale[0], b[4] * p.scale[1], b[5] * p.scale[2], b[6]] as Box));
        }
        if (id === 't5.2') {
            const x = last.choice.x ?? 10, z = last.choice.z ?? 0;
            boxes = w.structure.filter(b => Math.abs(b[0] - x) <= 1.1 && Math.abs(b[2] - z) <= 1.1);
            water = w.water; loop = 'water';
        } else if (id === 't4.3') {
            flames = w.flames.map(f => [f.x - .08, f.y, f.z - .08, .16, .28 + tick % 2 * .1, .16, 'flame']); loop = 'flames';
        } else if (id === 't5.1') loop = 'smoke';
        if (id.startsWith('t1.')) {
            boxes = [...w.props.filter(b => Math.abs(b[0]) < 22 && Math.abs(b[2]) < 14)];
            for (const f of w.figs.filter(f => f.kind === 'person' && f.x < 12 && f.z > 0)) boxes.push(...move(turn(personBoxes(f.robe ?? 'robeBlue', { ...f.opts, pose: f.pose, q: f.q ?? 0 }, 40), f.q ?? 0), f.x, 0, f.z));
        }
    } else {
        // Temple gameplay is still the existing P1 renderer. Use its boxes for stage snapshots,
        // and the unchanged walk builders for the completed bronze pieces.
        if (['s4.2', 's4.3', 's4.4', 's5.1', 's5.2'].includes(id)) {
            const sea = id.startsWith('s5.');
            const key = sea ? 'sea' : 'pillar';
            if (!cache.has(key)) {
                const mat = new T.MeshBasicMaterial({ color: 0x9f7641 });
                const root = sea ? buildSea({ cubit: 1, diameter: 10, height: 5, girth: 30 }, mat).group : buildPillar({ cubit: 1, height: 18, girth: 12, capital: 5, pomegranates: 200, lily: 'blades' }, mat).group;
                cache.set(key, voxelise(root, 'bronze'));
            }
            boxes = cache.get(key)!;
            if (!sea) boxes = [...move(boxes, -5, 0, 0), ...move(boxes, 5, 0, 0)];
            else { water = [[-4, 6.1, -4, 8, .06, 8, 'silver']]; loop = 'water'; }
        } else if (id === 's6.2') boxes = furnishingBoxes('ark');
        else if (id === 's6.1') {
            for (let i = 0; i < 10; i++) boxes.push(...move(furnishingBoxes('lampstand'), Math.floor(i / 5) * 7, 0, i % 5 * 5));
            for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) flames.push([Math.floor(i / 5) * 7 + (j - 3) * .47, 3, i % 5 * 5, .16, .3 + tick % 2 * .1, .16, 'flame']);
            loop = 'flames';
        } else boxes = genericBuild(game, item.replay).boxes;
    }
    if (!boxes.length) boxes = game.parts.find(p => p.id === item.quest.part)?.boxes ?? [];
    // Normalize each real piece to a display tile, without changing its proportions.
    const all = [...boxes, ...water, ...flames];
    const x0 = Math.min(...all.map(b => b[0])), x1 = Math.max(...all.map(b => b[0] + b[3]));
    const z0 = Math.min(...all.map(b => b[2])), z1 = Math.max(...all.map(b => b[2] + b[5]));
    const y0 = Math.min(...all.map(b => b[1])), y1 = Math.max(...all.map(b => b[1] + b[4]));
    const scale = 16 / Math.max(x1 - x0, z1 - z0, y1 - y0, 1);
    const normalize = (bs: Box[]) => bs.map(b => [(b[0] - (x0 + x1) / 2) * scale, (b[1] - y0) * scale + .7, (b[2] - (z0 + z1) / 2) * scale, b[3] * scale, b[4] * scale, b[5] * scale, b[6]] as Box);
    boxes = normalize(boxes); water = normalize(water); flames = normalize(flames);
    if (loop === 'bob') {
        boxes = move(boxes, 0, Math.sin(tick * Math.PI / 16) * .12, 0);
        water = [[-9, .6, -9, 18, .08, 18, 'silver']];
    }
    if (loop === 'smoke') {
        const top = Math.max(...boxes.map(b => b[1] + b[4]));
        smoke = Array.from({ length: 3 }, (_, i) => { const u = (tick / 8 + i) % 3; return [Math.round(Math.sin(u) * 2) / 4, top + .5 + u, 0, .45 + u * .15, .35, .45 + u * .15, 'stoneL'] as Box; });
    }
    return { boxes, water, flames, smoke, loop, base: game.id === 'tabernacle' ? 'sand' : game.id === 'temple' ? 'paving' : 'grass' };
}
