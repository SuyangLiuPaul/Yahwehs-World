import type { Box } from '../core/contracts.ts';
/** Hand-built box models (LOOK-SPEC §3, ported from the reference renderer). Authored in cubits; people are 4 cubits tall. */
type Spec = { L: number; H: number; W: number; leg: number; key: string; lw?: number; legKey?: string; neck?: number[]; head: number[]; headY?: number; headIn?: number; headKey?: string; extra?: Box[] };
function quad(o: Spec): { boxes: Box[]; head: number } {
    const { L, H, W, leg, key } = o, lw = o.lw ?? Math.max(.3, W * .28), b: Box[] = [], x0 = -L / 2, z0 = -W / 2, lk = o.legKey ?? key;
    b.push([x0, leg, z0, L, H - leg, W, key]);
    for (const lx of [x0, x0 + L - lw]) for (const lz of [z0, z0 + W - lw]) b.push([lx, 0, lz, lw, leg, lw, lk]);
    const [hl, hh, hw] = o.head as [number, number, number], hy = o.headY ?? H - hh * .55;
    if (o.neck) b.push([x0 - o.neck[0]! * .2, H - .4, -o.neck[2]! / 2, o.neck[0]!, o.neck[1]!, o.neck[2]!, key]);
    const head = b.length;
    b.push([x0 - hl + (o.headIn ?? .2), hy, -hw / 2, hl, hh, hw, o.headKey ?? key]);
    for (const e of o.extra ?? []) b.push(e);
    return { boxes: b, head };
}
const SPECS: Record<string, () => { boxes: Box[]; head: number }> = {
    sheep: () => quad({ L: 2.2, H: 1.7, W: 1.2, leg: .55, key: 'wool', legKey: 'face', head: [.7, .7, .7], headKey: 'face' }),
    goat: () => quad({ L: 2.2, H: 1.7, W: .9, leg: .8, key: 'goat', head: [.7, .7, .6], extra: [[-1.6, 1.9, -.3, .25, .5, .2, 'face'], [-1.6, 1.9, .1, .25, .5, .2, 'face']] }),
    ass: () => quad({ L: 3, H: 2.6, W: 1, leg: 1.2, key: 'ass', head: [1, .9, .7], headY: 2.3, extra: [[-1.9, 3.2, -.3, .25, .7, .2, 'ass'], [-1.9, 3.2, .1, .25, .7, .2, 'ass'], [1.5, 1.4, -.1, .2, 1, .2, 'face']] }),
    ox: () => quad({ L: 4.4, H: 3.2, W: 1.7, leg: 1.2, key: 'ox', head: [1.2, 1.2, 1.2], headY: 2.2, extra: [[-3, 3.3, -1, .3, .3, .5, 'wool'], [-3, 3.3, .5, .3, .3, .5, 'wool'], [2.2, 1.6, -.1, .2, 1.4, .2, 'post']] }),
    horse: () => quad({ L: 4.2, H: 3.4, W: 1.2, leg: 1.7, key: 'horse', neck: [1, 1.6, .8], head: [1.3, .9, .7], headY: 4.3, extra: [[-2.1, 3.4, -.15, 1.1, 1.8, .3, 'post'], [2.1, 1.6, -.15, .25, 1.7, .3, 'post']] }),
    camel: () => quad({ L: 5, H: 4.2, W: 1.5, leg: 2.2, key: 'camel', neck: [.9, 2.4, .8], head: [1.4, .9, .8], headY: 6.1, extra: [[-.6, 4.2, -.6, 2, 1.1, 1.2, 'camel']] }),
    elephant: () => quad({ L: 7, H: 6.5, W: 3.4, leg: 2.4, lw: 1.2, key: 'eleph', head: [2.4, 3.2, 3], headY: 3.6, headIn: .4, extra: [[-6.2, .6, -.5, 1, 3.4, 1, 'eleph'], [-4.5, 3.5, -2.9, .6, 2.9, 1.5, 'wolf'], [-4.5, 3.5, 1.4, .6, 2.9, 1.5, 'wolf'], [-6.4, 2.8, -1.1, 1.3, .35, .35, 'wool'], [-6.4, 2.8, .75, 1.3, .35, .35, 'wool'], [-7.3, 1.0, -.3, .7, 3.4, .6, 'eleph'], [-7.0, .9, -.3, .4, .3, .6, 'gopherDark']] }),  /* B4R1 N-P2-10: a trunk hanging to the knee. B4R3 item 17 (R2-P3-4): the ears are plates in the darker grey of the palette (the wolf's), standing 1.4 out from each side of the head, so the head reads apart from the body */
    giraffe: () => quad({ L: 4.6, H: 6, W: 1.4, leg: 3.6, key: 'giraffe', neck: [.9, 4.6, .9], head: [1.5, .9, .8], headY: 10.3, extra: [[-.9, 4.2, -.72, 1.2, 1, 1.44, 'spot'], [.8, 4.6, -.72, 1, 1, 1.44, 'spot'], [-2.4, 7.2, -.47, .98, 1, .94, 'spot'], [-2.4, 9, -.47, .98, .7, .94, 'spot']] }),
    wolf: () => quad({ L: 2.6, H: 1.7, W: .8, leg: .8, key: 'wolf', head: [.9, .7, .6], extra: [[1.3, 1.2, -.1, .9, .3, .2, 'wolf']] }),
    swine: () => quad({ L: 2.2, H: 1.4, W: 1, leg: .45, key: 'swine', head: [.7, .8, .8] }),
};
export const ANIMAL_KINDS = ['sheep', 'goat', 'ass', 'ox', 'horse', 'camel', 'elephant', 'giraffe', 'wolf', 'swine', 'dove', 'raven', 'bird'] as const;
export type AnimalKind = typeof ANIMAL_KINDS[number];
const BIRD_KEY: Record<string, string> = { dove: 'wool', doveleaf: 'wool', raven: 'charcoal', bird: 'hide' };
/** Turn a box list by `q` quarter turns about the origin (front stays +z at q = 0). */
export function turn(bs: Box[], q: number): Box[] {
    q = ((q % 4) + 4) % 4;
    return q ? bs.map(([x, y, z, w, h, d, k]) => q === 1 ? [-z - d, y, x, d, h, w, k] : q === 2 ? [-x - w, y, -z - d, w, h, d, k] : [z, y, -x - w, d, h, w, k]) : bs;
}
/** Idle pose bits: 1 = head turned / dropped / arm up / step, 2 = tail, ear, trunk or head sway. Level of detail by zoom. */
export function animalBoxes(kind: string, pose = 0, far = false): Box[] {
    if (kind in BIRD_KEY) { const k = BIRD_KEY[kind]!, y = pose & 1 ? .3 : 0; const bird: Box[] = [[-.4, y, -.25, .8, .5, .5, k], [-.6, y + .4, -.2, .4, .4, .4, k]];
        // the dove of Gen 8:11 carries the olive leaf in her beak, and her wings are two flat boxes so she reads as a bird in flight
        if (kind === 'doveleaf') bird.push([-1.15, y + .45, -.1, .55, .08, .2, 'leaf'], [-.95, y + .53, -.08, .3, .1, .16, 'leafL'], [-.3, y + .5, -.9, .7, .12, .65, 'wool'], [-.3, y + .5, .25, .7, .12, .65, 'wool']);
        return bird; }
    const m = SPECS[kind]?.() ?? SPECS.sheep!();
    let b = m.boxes.map(x => [...x] as Box);
    const head = b[m.head]!;
    if (pose & 1 && !['elephant', 'giraffe', 'wolf'].includes(kind)) head[1] -= head[4] * (kind === 'horse' || kind === 'camel' ? .9 : .7);
    if (pose & 2) { const last = b[b.length - 1]!; if (kind === 'elephant') b[6]![0] += .35; else if (kind === 'giraffe') head[0] -= .3; else last[1] += .3; }
    if (far) b = [b[0]!, head];
    return b;
}
export interface PersonOpts { beard?: boolean; staff?: boolean; carry?: boolean; cloth?: string; work?: boolean; pose?: number; priest?: boolean }
/** Person: two boxes below zoom 2; nine at mid; beard, staff and load near (§3.1). */
export function personBoxes(robe: string, o: PersonOpts = {}, zoom = 3): Box[] {
    const pose = o.pose ?? 0;
    if (zoom < 2) { const s = Math.max(1.1, 1.9 / Math.max(.5, zoom) / 1.2); return [[-s / 2, 0, -s / 2, s, 2.7, s, robe], [-s * .45, 2.7, -s * .45, s * .9, 1.3, s * .9, 'skin']]; }
    const cloth = o.cloth ?? 'linen', step = pose & 1 && o.carry ? .35 : 0, hx = pose & 1 && !o.work && !o.carry ? .22 : 0;
    const arm = o.work && pose & 1 ? [.5, 1.9, -.25, .26, 1.4, .5] : [.5, 1.3, -.25, .26, 1.4, .5];
    const b: Box[] = [[-.42, step, -.25, .36, 1 - step * .5, .5, 'hide'], [.06, 0, -.25, .36, 1, .5, 'hide'], [-.5, 1, -.38, 1, 1.75, .76, robe], [-.52, 1.85, -.4, 1.04, .25, .8, o.priest ? 'robeBlue' : 'beam'],
        [-.76, 1.3, -.25, .26, 1.4, .5, 'skin'], [arm[0]!, arm[1]!, arm[2]!, arm[3]!, arm[4]!, arm[5]!, 'skin'], [-.38 + hx, 2.75, -.38, .76, .85, .76, 'skin'], [-.5 + hx, 3.5, -.5, 1, .5, 1, cloth], [-.5 + hx, 2.75, -.5, 1, .8, .2, cloth]];
    if (o.work && pose & 1) b.push([.4, 3.2, -.2, .5, .35, .4, 'iron']);
    if (zoom >= 4) {
        if (o.beard) b.push([-.3, 2.7, .38, .6, .55, .14, 'hairWhite']);
        if (o.staff) b.push([.86, 0, .1, .16, 4.6, .16, 'trunk']);
    }
    if (o.carry && zoom >= 2) b.push([-1.4, 3.3, -.3, 2.8, .5, .6, 'log']);
    return b;
}
export const ROBES = ['robeBlue', 'robeRed', 'robeGreen', 'robeOchre', 'robeGrey'];
