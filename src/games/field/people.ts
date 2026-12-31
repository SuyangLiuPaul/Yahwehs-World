import type { Box } from '../core/contracts.ts';
import { animalBoxes, turn } from '../engine/figures.ts';
/** The people of the hands-on games. They are cousins of engine/figures.ts personBoxes — four cubits tall, built facing the camera, only the
 *  head turning with the walk — with what those lack: women in long dress and headcloth, Egyptians in linen, and the postures of the harvest. */
export type Pose = 'stand' | 'bend' | 'sit' | 'raise' | 'strike' | 'give' | 'carry' | 'eat' | 'kneel' | 'bow';
export interface Folk {
    /** 'long' a woman's dress to the ankle; 'tunic' a man's to the shin; 'kilt' an Egyptian's linen from the waist; 'gown' an Egyptian's long linen */
    dress: 'long' | 'tunic' | 'kilt' | 'gown'; robe: string; /** headcloth; on an Egyptian the collar and the sash */ cloth?: string; grey?: boolean; beard?: boolean; chain?: boolean; child?: boolean;
    /** things worn over the dress (WEAR) */ wear?: string[]; /** times the common height */ tall?: number; pose?: Pose; load?: 'basket' | 'grain' | 'sack' | 'sheaf' | 'ears' | 'empty' | 'bundle'; tool?: 'sickle' | 'stick' | 'staff' | 'reed'; glad?: boolean;
}
export interface Beast { kind: string; load?: number; scale?: number; /** without its saddlecloth */ bare?: boolean; /** a cloth over the back */ cloth?: string }

/** A sack of grain, tied at the neck. */
export const sackBoxes = (key = 'tentB'): Box[] => [[-.85, 0, -.7, 1.7, 1.25, 1.4, key], [-.7, 1.25, -.55, 1.4, .35, 1.1, `${key}@1`], [-.32, 1.55, -.3, .64, .2, .6, 'hide'], [-.45, 1.75, -.4, .9, .3, .8, key]];
/** A sheaf standing on its foot: stalks, a tie, and the ears spread above it. */
export const sheafBoxes = (tie = 'hide', s = 1): Box[] => ([
    // stalks: a foot spread wide and uneven, drawn in to the tie
    [-.8, 0, -.5, .55, .75, .5, 'hay'], [.25, 0, -.8, .5, .75, .55, 'hay@-1'], [-.45, 0, .3, .55, .75, .5, 'hay@1'], [.3, 0, .2, .5, .75, .5, 'hay'], [-.5, 0, -.5, 1, .95, 1, 'hay@-1'],
    [-.42, .8, -.42, .84, .5, .84, 'hay'], [-.5, 1.08, -.5, 1, .26, 1, tie],
    // the ears, spreading over the tie and nodding outward
    [-.56, 1.34, -.56, 1.12, .5, 1.12, 'hay'], [-.78, 1.75, -.5, .5, .75, .5, 'hay@1'], [.3, 1.7, -.6, .5, .8, .5, 'hay'], [-.4, 1.75, .36, .5, .75, .5, 'hay@1'], [.28, 1.8, .24, .48, .7, .48, 'logEnd'], [-.3, 1.8, -.8, .5, .85, .5, 'hay'], [-.3, 1.84, -.3, .7, .95, .7, 'hay@1'], [-.05, 2.7, -.1, .26, .3, .26, 'logEnd'], [-.72, 2.45, -.4, .24, .28, .24, 'logEnd'], [.42, 2.45, -.5, .24, .26, .24, 'logEnd'],
] as Box[]).map(([x, y, z, w, h, d, k]) => [x * s, y * s, z * s, w * s, h * s, d * s, k]);
export const basketBoxes = (full = true): Box[] => [[-.8, 0, -.8, 1.6, .85, 1.6, 'wicker'], [-.9, .8, -.9, 1.8, .22, 1.8, 'wicker@-1'], full ? [-.62, 1, -.62, 1.24, .3, 1.24, 'hay@1'] : [-.68, .98, -.68, 1.36, .06, 1.36, 'post']];
const raise = (bs: Box[], y: number, x = 0, z = 0): Box[] => bs.map(([a, b, c, w, h, d, k]) => [a + x, b + y, c + z, w, h, d, k]);
/** What a game's people wear beside the common dress: a helmet, a coat of mail, sackcloth. `body` faces the eye and stands with the chest; `head` turns with the face. */
export const WEAR: Record<string, { body?: Box[]; head?: Box[] }> = {};
/** A game's own beasts, made as engine/figures.ts makes its own: they face -x. */
export const BEASTS: Record<string, (pose: number) => Box[]> = {};
const LOADS: Record<string, () => Box[]> = {
    basket: () => basketBoxes(true), grain: () => basketBoxes(true), empty: () => basketBoxes(false), sack: () => sackBoxes(),
    sheaf: () => sheafBoxes('hide', .8), ears: () => sheafBoxes('hide', .5), bundle: () => [[-.8, 0, -.8, 1.6, .9, 1.6, 'camel'], [-.5, .9, -.5, 1, .35, 1, 'camel@-1'], [-.2, 1.2, -.2, .4, .3, .4, 'hide']],
};
/** `q` turns the head: 0 down-left, 3 down-right, 1 and 2 away. `step` 1 and 2 are the two halves of a stride. */
export function folkBoxes(o: Folk, q = 0, step = 0): Box[] {
    const b: Box[] = [], pose = o.pose ?? 'stand', robe = o.chain ? `${o.robe}@1` : o.robe, dark = o.chain ? o.robe : `${robe}@-1`, long = o.dress === 'long' || o.dress === 'gown', kilt = o.dress === 'kilt', woman = o.dress === 'long';
    const hair = o.grey ? 'hairWhite' : 'charcoal@1', veil = o.cloth ?? 'linen';
    const dir: [number, number] = q === 0 ? [0, 1] : q === 3 ? [1, 0] : q === 1 ? [-1, 0] : [0, -1];
    b.push([-.62, .012, -.62, 1.24, .02, 1.24, 'goatHair']);   // the shade under the feet
    if (pose === 'bow') {   // on the knees, the back stretched forward, the face to the ground and both hands before it
        const [dx, dz] = dir, L = (d: number, y: number, w: number, h: number, deep: number, k: string, side = 0) => b.push([dx * d - dz * side - (dx ? deep : w) / 2, y, dz * d + dx * side - (dx ? w : deep) / 2, dx ? deep : w, h, dx ? w : deep, k]);
        L(-.75, 0, 1.2, .95, 1.1, dark); L(-1.3, 0, .9, .22, .5, 'skin'); L(-.1, .42, 1.14, .66, 1.1, robe); L(.55, .26, 1.1, .6, .8, robe); L(1.2, .06, .7, .56, .66, 'skin'); L(1.05, .3, .82, .46, .78, woman ? veil : o.cloth ?? hair); for (const s of [-.52, .52]) L(1.55, 0, .3, .2, .9, 'skin', s);
        const m = (o.child ? .66 : 1) * (o.tall ?? 1); return m === 1 ? b : b.map(([x, yy, z, w, h, d, k]) => [x * m, yy * m, z * m, w * m, h * m, d * m, k]);
    }
    const swing = step === 1 ? .26 : step === 2 ? -.26 : 0;
    let y = 0, lean = 0;   // where the chest stands, and how far it leans the way the face looks
    if (pose === 'sit') {
        // seated on the ground: the lap forward, the feet out from under the hem
        b.push([-.7, 0, -.7, 1.4, .72, 1.4, dark], [-.62 + dir[0] * .6, .05, -.62 + dir[1] * .6, 1.24, .62, 1.24, robe], [-.3 + dir[0] * 1.3, 0, -.3 + dir[1] * 1.3, .6, .26, .6, 'skin']);
        y = -1.28;
    } else if (pose === 'kneel') {
        // upright on the knees: the thighs under the body, the shins and the feet behind
        b.push([-.62, 0, -.62, 1.24, 1.02, 1.24, dark], [-.5 - dir[0] * .8, 0, -.5 - dir[1] * .8, 1, .5, 1, robe], [-.36 - dir[0] * 1.25, 0, -.36 - dir[1] * 1.25, .72, .24, .72, 'skin']);
        y = -1.02;
    } else {
        const f = swing;
        if (!long) b.push([-.46, .17, .1 + f, .34, 1, .4, 'skin'], [.12, .17, -.42 - f, .34, 1, .4, 'skin'], [-.5, 0, .06 + f, .42, .17, .56, 'hide'], [.08, 0, -.48 - f, .42, .17, .56, 'hide']);
        else b.push([-.5, 0, .1 + f * 1.4, .4, .2, .56, 'hide'], [.1, 0, -.42 - f * 1.4, .4, .2, .56, 'hide'], [-.68, .2, -.56, 1.36, .5, 1.12, dark], [-.62, .7, -.5, 1.24, .5, 1, robe]);
        if (kilt) b.push([-.6, 1.02, -.48, 1.2, .9, .96, robe], [-.62, 1.02, -.5, 1.24, .16, 1, dark]);
        else b.push([-.6, 1, -.48, 1.2, .28, .92, dark], [-.54, 1.28, -.42, 1.08, .74, .82, robe]);
        if (pose === 'bend') { y = -.62; lean = .75; } else if (pose === 'strike') { y = -.12; lean = .3; }
    }
    const cx = dir[0] * lean, cz = dir[1] * lean, C = (x: number, yy: number, z: number, w: number, h: number, d: number, k: string) => b.push([x + cx, yy + y, z + cz, w, h, d, k]);
    if (lean > .5) b.push([-.56 + cx * .45, 1.62, -.46 + cz * .45, 1.12, .55, .9, kilt ? 'skin' : robe]);   // the back of one who bends
    C(-.56, 2.02, -.44, 1.12, .14, .86, kilt || o.dress === 'gown' ? o.cloth ?? 'linen@-1' : woman ? veil : 'hide');                          // sash
    C(-.58, 2.16, -.46, 1.16, .64, .9, kilt ? 'skin' : robe);
    if (o.dress === 'gown' || kilt) C(-.5, 2.56, -.38, 1.0, .28, .9, o.chain ? 'gold' : o.cloth ?? 'blue');               // the broad collar
    if (o.chain) {   // the gold chain (Genesis 41:42): from both shoulders down to a broad plate, one V about the corner of the body that the eye sees
        for (const [t, yy] of [[.04, 2.42], [.26, 2.26], [.48, 2.1], [.7, 1.94]] as const) C(-.58 + t, yy, .42, .34, .24, .1, 'gold'), C(.56, yy, -.46 + t * .8, .1, .24, .3, 'gold');
        C(.16, 1.5, .4, .52, .46, .14, 'gold@1'); C(.55, 1.5, .1, .14, .46, .44, 'gold');
    }
    // arms: one either side of the body across the screen, with air between
    const sleeve = kilt ? 'skin' : dark, up = pose === 'raise' || pose === 'carry';
    const L = (yy: number, h: number, k: string) => C(-.98, yy, .42, .27, h, .5, k), R = (yy: number, h: number, k: string) => C(.71, yy, -.94, .27, h, .5, k);
    if (up) { L(2.3, .5, sleeve); L(2.8, .78, 'skin'); L(3.5, .24, 'skin@1'); if (pose === 'raise') { R(2.3, .5, sleeve); R(2.8, .78, 'skin'); } else { R(2.18, .5, sleeve); R(1.44, .74, 'skin'); } }
    else if (pose === 'bend') { for (const s of [-1, 1]) { const px = -dir[1] * s * .5 + cx * 1.7, pz = dir[0] * s * .5 + cz * 1.7; b.push([px - .16, .5, pz - .16, .32, 1.1, .32, 'skin'], [px - .17, .32, pz - .17, .34, .22, .34, 'skin@1']); } }
    else if (pose === 'give' || pose === 'eat' || pose === 'strike' || pose === 'kneel') {
        const h = pose === 'eat' ? 2.5 : 2.05, r = pose === 'eat' ? .55 : .95;
        L(2.24, .46, sleeve); R(2.24, .46, sleeve);
        for (const s of [-1, 1]) C(-dir[1] * s * .5 + dir[0] * r - .17, h, dir[0] * s * .5 + dir[1] * r - .17, .34, .3, .34, 'skin');
        for (const s of [-1, 1]) C(-dir[1] * s * .5 + dir[0] * r * .5 - .16, h - .05, dir[0] * s * .5 + dir[1] * r * .5 - .16, .32, .28, .32, 'skin');
    } else { const s = swing * .8; C(-.98, 2.18, .42 - s * .4, .27, .52, .5, sleeve); C(-.98, 1.44, .42 - s, .27, .76, .46, 'skin'); C(-.98, 1.24, .42 - s, .27, .2, .46, 'skin@1'); C(.71, 2.18, -.94 + s * .4, .27, .52, .5, sleeve); C(.71, 1.44, -.94 + s, .27, .76, .46, 'skin'); C(.71, 1.24, -.94 + s, .27, .2, .46, 'skin@1'); }
    if (o.tool === 'staff') b.push([.98, 0, -1.2, .16, 4.5, .16, 'trunk']);
    if (o.tool === 'sickle') { const bx = pose === 'bend' ? cx * 2 : .8, bz = pose === 'bend' ? cz * 2 : -.9, by = pose === 'bend' ? .4 : 1.0; b.push([bx - .1, by, bz - .1, .2, .3, .2, 'trunk'], [bx - .1 + dir[0] * .1, by + .1, bz + dir[1] * .1, .2 + Math.abs(dir[0]) * .7, .14, .2 + Math.abs(dir[1]) * .7, 'silver'], [bx + dir[0] * .8, by + .1, bz + dir[1] * .8, .24, .14, .24, 'silver@1']); }
    if (o.tool === 'reed') C(-.9, 1.9, .9, .95, 1, .12, 'linen'), C(-.86, 2.5, 1.02, .8, .08, .04, 'post'), C(-.86, 2.25, 1.02, .6, .08, .04, 'post');
    if (o.tool === 'stick') { if (pose === 'raise') b.push([-.95, 3.7, .5, .18, 1.9, .18, 'trunk'], [-.95, 5.3, .5, .18, .3, .18, 'beam']); else b.push([dir[0] * .9 - .1, .95, dir[1] * .9 - .1, .2 + Math.abs(dir[0]) * 1.7, .18, .2 + Math.abs(dir[1]) * 1.7, 'trunk']); }
    C(-.16, 2.72, -.14, .32, .28, .3, 'skin');
    // the head, drawn facing +z and turned
    const h: Box[] = [[-.34, 2.94, -.3, .68, .62, .64, 'skin']];
    if (woman) h.push([-.44, 3.46, -.42, .88, .58, .5, veil], [-.46, 2.6, -.52, .92, 1.1, .4, veil], [-.47, 2.86, -.14, .13, .7, .2, `${veil}@-1`], [.34, 2.86, -.14, .13, .7, .2, `${veil}@-1`],
        [-.39, 3.42, .08, .78, .44, .3, hair], [-.4, 2.92, .06, .1, .56, .22, hair], [.3, 2.92, .06, .1, .56, .22, hair]);   // the cloth lies on the back of the head, and the hair shows before it
    else if (kilt || o.dress === 'gown') h.push([-.4, 3.44, -.38, .8, .56, .74, hair], [-.42, 2.84, -.42, .84, .66, .3, hair], [-.44, 2.96, -.24, .13, .52, .42, hair], [.31, 2.96, -.24, .13, .52, .42, hair]);
    else h.push([-.37, 3.46, -.35, .74, .54, .68, o.cloth ?? (o.grey ? 'hairWhite' : 'face')], [-.37, 3.02, -.38, .74, .5, .16, o.cloth ? `${o.cloth}@-1` : o.grey ? 'hairWhite' : 'face']);
    if (o.beard) h.push([-.29, 2.86, .26, .58, .42, .14, o.grey ? 'hairWhite' : 'face']);
    h.push([-.26, 3.26, .34, .18, .15, .05, 'charcoal'], [.08, 3.26, .34, .18, .15, .05, 'charcoal'], [-.06, 3.12, .35, .12, .14, .05, 'skin@-1']);
    if (!o.beard) h.push(o.glad ? [-.17, 3.0, .345, .34, .09, .05, 'scarlet'] : [-.14, 3.01, .345, .28, .06, .05, 'hide']);
    for (const w of o.wear ?? []) { h.push(...WEAR[w]?.head ?? []); for (const [x, yy, z, ww, hh, d, k] of WEAR[w]?.body ?? []) C(x, yy, z, ww, hh, d, k); }
    b.push(...raise(turn(h, q), y - (pose === 'bend' ? .35 : 0), cx * (pose === 'bend' ? 1.45 : 1), cz * (pose === 'bend' ? 1.45 : 1)));
    if (o.load) {
        const l = LOADS[o.load]!();
        if (pose === 'carry') b.push(...raise(l.map(([x, yy, z, w, hh, d, k]) => [x * .9, yy * .9, z * .9, w * .9, hh * .9, d * .9, k] as Box), 4 + y));                         // on the head
        else b.push(...raise(l.map(([x, yy, z, w, hh, d, k]) => [x * .72, yy * .72, z * .72, w * .72, hh * .72, d * .72, k] as Box), (pose === 'sit' ? .72 : 1.66) + (pose === 'sit' ? 0 : y), dir[0] * 1.0 + cx, dir[1] * 1.0 + cz));   // before the chest, in both arms
    }
    const m = (o.child ? .66 : 1) * (o.tall ?? 1); return m === 1 ? b : b.map(([x, yy, z, w, hh, d, k]) => [x * m, yy * m, z * m, w * m, hh * m, d * m, k]);
}
/** A beast of burden with 0, 1 or 2 sacks across its back. They face -x when q = 0. */
export function beastBoxes(o: Beast, q = 0, step = 0): Box[] {
    const s = o.scale ?? 1, b = (BEASTS[o.kind]?.(step) ?? animalBoxes(o.kind, step === 3 ? 2 : step === 1 ? 1 : 0, false, true)).map(x => [...x] as Box), top = o.kind === 'camel' ? 4.25 : o.kind === 'ox' ? 3.2 : 2.6, w = o.kind === 'camel' ? .75 : o.kind === 'ox' ? .85 : .5;
    if (step === 1 || step === 2) { let n = 0; for (const p of b) if (p[1] === 0 && p[4] > .4 && n < 4) { p[0] += (n % 3 ? 1 : -1) * (step === 1 ? .22 : -.22); n++; } }
    if (['ass', 'ox', 'camel'].includes(o.kind) && !o.bare) b.push([-.9, top - .05, -w - .1, 1.9, .16, w * 2 + .2, 'scarlet']);
    if (o.cloth) { const c = b[0]!; b.push([c[0] - .1, c[1] + c[4] * .35, c[2] - .12, c[3] + .2, c[4] * .65 + .14, c[5] + .24, o.cloth], [c[0] + .3, c[1] + c[4] + .1, c[2] + .1, c[3] - .6, .1, c[5] - .2, `${o.cloth}@1`]); }
    for (let i = 0; i < (o.load ?? 0); i++) { const z = i ? -w - 1.15 : w + .05; b.push([-.8, top - 1.35, z, 1.7, 1.3, 1.1, 'tentB'], [-.55, top - .1, z + .15, 1.2, .3, .8, 'tentB@1'], [-.15, top - .12, i ? -w - .3 : -.1, .4, .12, w + .5, 'hide']); }
    b.push([-1.6 * s, .012, -.7, 3.2, .02, 1.4, 'goatHair']);
    return turn(b.map(([x, y, z, ww, h, d, k]) => [x * s, y * s, z * s, ww * s, h * s, d * s, k] as Box), q);
}
