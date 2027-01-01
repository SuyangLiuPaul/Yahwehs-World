import type { Box } from '../../core/contracts.ts';
import { SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { animalBoxes, turn } from '../../engine/figures.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { BEASTS, folkBoxes, beastBoxes, type Folk } from '../../field/people.ts';
import type { FieldScene, Flame, Ground, P3, Subject } from '../../field/scene.ts';
import { sized, spin, Wild } from '../../field/wild.ts';

export { at };
export type Point = [number, number]; // across the view, then towards the reader
export function pos(u: number, v: number, y = 0): P3 {
    const [x, z] = at(u, v);
    return [x, y, z];
}
export const shift = (boxes: Box[], [x, y, z]: P3) => spin(boxes, x, z, y);
export const raised = ([x, y, z]: P3, dy: number): P3 => [x, y + dy, z];
const view = (width: number, low: number, high: number, max = 30): Subject => ({ u: [-width, width], y: [low, high], max });
export const SLOPE = view(12.2, -7.2, 11), WATER = view(8, -5, 6.4), WATCH = view(13, -7.5, 10.5),
    TALK = view(10.4, -5.6, 10.6), SUPPLY = view(9.6, -7, 7.4), VALLEY = view(15, -9, 11.2), COVER = view(10.6, -5.5, 9.5);
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const plain = ['#d9d3a0', '#c9c28b', '#bab47b', '#a9a66d'];
export const LOOK: Look = {
    sky: ['#8fb4da', '#b4c9dd', '#e3d3cb', '#f4d9b4', '#fbe7bd'], skyN: SKY_N,
    plain, plainN: darkPlain(plain), hillFar: '#b3b692', hillNear: '#98a36d', line: '#7f8a55', mat: 1, margin: 48,
};
const morning: Ground = {
    tones: ['#a9b166', '#9fa85c', '#b4bb72'], dry: ['#c2b479', '#b8a96c', '#cdc088'],
    path: ['#dcc096', '#d2b588', '#e5cca6'], specks: [['#7f8f4c', .02], ['#ebe2c4', .006], ['#d9a54a', .002]],
    water: ['#3984a0', '#51a3b5', '#8acac4'], bank: '#d9c699',
};
const night: Ground = {
    tones: ['#baa983', '#b19e7b', '#c5b493'], dry: ['#bba57c', '#b49b75', '#c0aa85'],
    path: ['#d6bd93', '#d1b58b', '#e0c9a7'], specks: [['#837756', .02], ['#f3e6c8', .008], ['#98714b', .006]],
};
// Light cloth: on the blue ground of the night a blue or a black robe is lost.
export const GIDEON: Folk = { dress: 'tunic', robe: 'linen', cloth: 'scarlet', beard: true };
export const PURAH: Folk = { dress: 'tunic', robe: 'robeOchre', cloth: 'linen' };
export const people = ['tentB', 'robeOchre', 'robeGreen', 'wicker', 'robeBlue', 'robeGrey'];
export const man = (i: number): Folk => ({
    dress: 'tunic', robe: people[i % people.length]!, cloth: ['wool', 'robeRed', 'tentB', 'robeBlue'][i % 4]!,
    beard: i % 3 !== 1, grey: i % 7 === 3,
});
export const leader = (i: number) => i === 0 ? GIDEON : man(i + 1);
const robes = ['robeBlue', 'scarlet', 'robeOchre'];
const tent = (w: Wild, u: number, v: number, s: number, i: number) => {
    const [x, z] = at(u, v);
    const from = w.boxes.length;
    w.pitch(x - 4 * s, z - 3.7 * s, robes[i % 3], s);
    // Goat hair is nearly black, and at night the roofs run into one another: here it is the brown kind.
    for (const b of w.boxes.slice(from)) if (b[6].startsWith('goatHair')) b[6] = b[6].endsWith('@1') ? 'hide@-1' : 'face@1';
};
function country(camp: boolean, slope = false) {
    const w = new Wild(), r = rng(712);
    w.hills(-78, 78, -94, -36, (u, v) => Math.max(0, (-v - 41) * .33 + 4 * Math.sin(u / 9) + 2 * Math.cos(v / 6)), { cell: 4 });
    w.scatter(704, 350, 58, -40, 50, (u, v) => Math.abs(u) < 22 && Math.abs(v) < 27, .09);
    if (camp) for (let j = 0; j < 5; j++) for (let i = -6; i <= 6; i++) {
        const u = i * 7 + (j % 2) * 3 + r(), v = -24 - 6 * j + r();
        if (slope && u < -4 && v > -38) continue;
        if (r() < .8) tent(w, u, v, .41 + r() * .16, i + 6);
        else w.add(...shift(beastBoxes({ kind: 'camel', scale: .59 }, i % 2 ? 2 : 0), pos(u, v)));
    }
    return w.boxes;
}
export function landscape(sc: FieldScene, dark: boolean, slope = false) {
    sc.clear(); sc.setGround(dark ? night : morning, LOOK); sc.setDim(dark); sc.setShade(dark ? .75 : 1.4);
    sc.setWays([]); sc.setCountry(country(dark, slope));
    return new Wild();
}
export const ascent: Point[] = [[-2.6, 3.6], [1, -3.4], [-4.4, -9]];
/** The slope goes up in low steps, so that the ground is not a net of small edges, and whoever climbs stands on them. */
export const height = (v: number) => Math.round(Math.max(0, Math.min(3.5, (1.5 - v) * .32)) * 2) / 2;
/** Sixteen men stand for the 32,000 at the spring, two thousand each. */
export const WAITING: Point[] = Array.from({ length: 16 }, (_, k) => [-9.3 + k % 8 * 2.05 + (k > 7 ? .95 : 0), k > 7 ? 12.4 : 9.4]);
function boulders(w: Wild, spots: readonly (readonly [number, number, number])[]) {
    for (const [u, v, k] of spots) w.add(...spin(sized([[-1, 0, -.8, 2, 1.1, 1.6, 'stone'], [-.7, 1.1, -.6, 1.3, .6, 1.1, 'stoneL'], [.7, 0, -.2, .8, .7, 1, 'stoneL']], k), ...at(u, v)));
}
export function spring(sc: FieldScene, slope: boolean) {
    const w = landscape(sc, false), r = rng(73);
    sc.setShade(.8);
    w.hills(-34, 34, -36, slope ? -11.5 : -9, (u, v) => (-v - 10) * .33 + 1.8 * Math.cos(u / 5) + (slope ? 2.6 : 1.4));
    const river: Point[] = slope ? [[8, -7.4], [7.4, -3], [8.2, 2], [7.4, 7], [10.5, 12], [18, 17], [30, 20]] : [[-26, 3], [-9, 5], [0, 4], [8, 4], [25, 7]];
    sc.setWays(slope ? [[[-2.6, 8], ...ascent].map(p => at(...p as Point))] : [], river.map(p => at(...p)), true);
    if (slope) {
        for (let x = -28; x < 8; x++) for (let z = -14; z < 22; z++) {
            const u = (x + .5 - z - .5) * Math.SQRT1_2, v = (x + z + 1) * Math.SQRT1_2, h = height(v);
            if (u > 4.2 || u < -27 || h <= 0 || v < -13) continue;
            const [a, b, c] = ascent as [Point, Point, Point], f = v > b[1] ? (v - b[1]) / (a[1] - b[1]) : (v - b[1]) / (c[1] - b[1]), to = v > b[1] ? a : c;
            const path = Math.abs(u - (b[0] + (to[0] - b[0]) * Math.min(1, f))) < 1.9;
            w.add([x, 0, z, 1, h, 1, path ? 'tentB' : Math.floor(u / 3 + v / 4) % 3 ? 'acacia@1' : 'acacia']);
        }
        w.elah(...at(-9.6, -5), .8, height(-5));
        // The spring comes out from under the rock at the foot of the hill.
        boulders(w, [[5.6, -7.6, 1.5], [10.4, -7.8, 1.6], [6.6, -9.6, 1.9], [9.3, -9.8, 2.1], [5.2, -4.8, .8], [11, -4.6, .9]]);
        w.add(...shift([[-1.2, 0, -1.2, 2.4, 1.7, 2.4, 'gap'], [-1.9, 1.6, -1.9, 3.6, .9, 3.4, 'stone'], [-1.3, 2.5, -1.4, 2.4, .6, 2.2, 'stoneL']], pos(8, -8.6)));
        w.palm(...at(12.2, -1.4), 6.4);
    } else {
        w.elah(...at(-9.4, -5), .8); w.palm(...at(9.6, -4.4), 6);
        boulders(w, [[-6.8, -6.2, .8], [6.6, -6.6, .9], [7.9, 8.6, .7]]);
        w.add(...shift(folkBoxes(GIDEON, 0), pos(0, -4.4)));
    }
    const edge = (d: number): Point => { const i = Math.max(1, river.findIndex(p => p[slope ? 1 : 0] >= d)), a = river[i - 1]!, b = river[i]!, k = slope ? 1 : 0, f = (d - a[k]) / (b[k] - a[k]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    for (let i = 0; i < 60; i++) {
        const d = slope ? -4 + r() * 15 : r() * 39 - 18, side = (r() > .5 ? 1 : -1) * (2.1 + r() * 1.1), [cu, cv] = edge(d);
        const u = cu + (slope ? side : 0), v = cv + (slope ? 0 : side * 1.1);
        // The men at the water, and those who wait, are not to stand in reeds.
        if (slope ? v > 8 && u < 7.6 : Math.abs(u) < 7.4 && v < 4.4) continue;
        const [x, z] = at(u, v);
        if (i % 3) w.grass(x, z, 0, 'leafBL');
        else w.add([x, .02, z, .58, .28 + .32 * r(), .72, 'stoneL']);
    }
    // Trees stand only behind: in front they would hide the men.
    const wet = (u: number, v: number) => slope ? u > 3 && u < 13 || v < 2 && u < 5 || Math.abs(u) < 11 && v < 14 : v > .4 && v < 8.6;
    w.scatter(72, 90, 34, -24, -9, (u, v) => slope && Math.abs(u - 8) < 5 || Math.abs(u) < 8 && v > -12, .1);
    w.scatter(74, 110, 30, -8, 30, (u, v) => wet(u, v) || Math.abs(u) < 8.4 && v < 4, 0);
    sc.setStatics(w.boxes);
}

/** Water in the palms, or both knees and shins on the ground, leaning right down to the stream. */
export function drink(i: number, hand: boolean, sipping: boolean) {
    const who = man(i);
    if (!hand) {
        if (!sipping) return folkBoxes({ ...who, pose: 'kneel' });
        // On both knees and right down to the stream: shins behind, the back sloping forward, both arms in the water, and the head clear of the back.
        const robe = who.robe, cloth = who.cloth!;
        return [[-.62, .012, -1.5, 1.24, .02, 4, 'goatHair'],
            [-.52, 0, -1.55, .4, .34, 1.25, 'skin'], [.14, 0, -1.55, .4, .34, 1.25, 'skin'], [-.56, 0, -1.9, .46, .42, .4, 'hide'], [.1, 0, -1.9, .46, .42, .4, 'hide'],
            [-.62, .02, -.5, 1.24, 1.5, 1, `${robe}@-1`], [-.58, 1.05, -.62, 1.16, .74, 1, robe],
            [-.57, 1.1, .2, 1.14, .62, .7, robe], [-.55, .98, .75, 1.1, .58, .6, robe], [-.6, 1.02, .1, 1.2, .2, .18, 'hide'],
            [-.84, .62, .95, .3, .7, .4, `${robe}@-1`], [.54, .62, .95, .3, .7, .4, `${robe}@-1`], [-.84, 0, 1.02, .28, .68, .32, 'skin'], [.56, 0, 1.02, .28, .68, .32, 'skin'],
            [-.17, .84, 1.3, .34, .4, .3, 'skin'], [-.35, .34, 1.55, .7, .66, .62, 'skin'], [-.39, .78, 1.4, .78, .5, .62, cloth], [-.38, .4, 1.36, .76, .44, .2, `${cloth}@-1`],
            [-.5, .03, 1.95, 1, .05, .6, 'silver@1'], [-.75, .03, 2.25, .3, .05, .3, 'silver@1'], [.45, .03, 2.3, .34, .05, .26, 'silver@1']] as Box[];
    }
    if (!sipping) return folkBoxes({ ...who, pose: 'bend' });
    return [...folkBoxes({ ...who, pose: 'eat' }), ...([
        [-.47, 2.6, .46, .94, .23, .43, 'skin@1'], [-.34, 2.83, .5, .68, .11, .34, 'blue@1'],
        [-.18, 2.95, .4, .35, .08, .3, 'silver@1'], [.22, 2.33, .86, .15, .21, .16, 'silver'],
        [.22, 1.91, .87, .13, .18, .13, 'blue@1'],
    ] as Box[])];
}

// A stepped curve with a hollow bell, a two-handled jar with a dark mouth and the bundle hidden inside it.
export function horn(): Box[] {
    const b: Box[] = [];
    for (let i = 0; i < 10; i++) {
        const f = i / 9, h = .21 + f * .61;
        b.push([.6 - f * 1.35, 1.03 - Math.sin(f * 3.1) * .93, -.5 + f * 1.15, h, h, h, i % 3 === 2 ? 'logEnd' : 'wool']);
    }
    b.push([-.66, 1.11, 1.47, .62, .56, .04, 'hide@-1']);
    return b;
}
export function jar(full = false): Box[] {
    const b: Box[] = [];
    for (const [r, y, h, k] of [[.45, 0, .24, 'clay@-1'], [.66, .24, .28, 'clay'], [.79, .52, .87, 'clay@1'],
        [.8, 1, .15, 'tentB'], [.67, 1.39, .26, 'clay'], [.49, 1.65, .29, 'clay@1'], [.6, 1.94, .16, 'clay']] as const)
        b.push([-r, y, -r, r * 2, h, r * 2, k]);
    b.push([-.43, 2.1, -.43, .86, .03, .86, 'gap']);
    for (const x of [-1, .8]) b.push([x, 1.1, -.13, .2, .57, .26, 'clay'], [x < 0 ? -1 : .52, 1.6, -.13, .48, .16, .26, 'clay@1']);
    if (full) b.push([-.16, 2.12, -.16, .32, .37, .32, 'trunk']);
    return b;
}
export function torch(): Box[] {
    return [[-.12, 0, -.12, .24, 1.85, .24, 'trunk'], [-.24, 1.55, -.24, .48, .7, .48, 'charcoal'],
        [-.27, 1.8, -.27, .54, .18, .54, 'wicker'], [-.3, 2.2, -.3, .6, .73, .6, 'fire'],
        [-.19, 2.24, .18, .34, .57, .21, 'flame'], [-.2, 2.86, -.16, .42, .43, .42, 'flame'], [.04, 3.25, -.1, .21, .32, .22, 'flame@1']];
}
export const gear = [horn, () => jar(), torch];
export const supply = (i: number) => pos((i - 1) * 5.5, 7, .25);
export const station = (i: number) => pos((i - 1) * 5.5, -1.5);
export function stores(sc: FieldScene) {
    const w = landscape(sc, true);
    tent(w, -9, -9, .75, 0); tent(w, 9, -9, .75, 1);
    w.scatter(716, 130, 25, -23, 24, (u, v) => Math.abs(u) < 10 && Math.abs(v) < 12, .03);
    for (let i = 0; i < 3; i++) {
        const [x, , z] = supply(i);
        w.add([x - 1.4, 0, z - 1.4, 2.8, .22, 2.8, 'wicker'], [x - 1.4, .22, z - 1.4, 2.8, .03, 2.8, 'tentB']);
        for (const dx of [-1.1, .95]) w.add([x + dx, .25, z - 1.4, .17, .03, 2.8, 'robeRed']);
    }
    sc.setStatics(w.boxes);
}
export const flame = ([x, y, z]: P3, bare = false): Flame => ({ x, y, z, bare });
export const fire = (u: number, v: number): Flame => flame(pos(u, v, .35));
// The field camel with a stepped neck, padded feet and a striped cloth behind the hump.
BEASTS.harodCamel = pose => {
    const b = animalBoxes('camel', 0, false, true);
    for (const x of [-2.58, 2]) for (const z of [-.77, .3]) b.push([x, 0, z, .55, .24, .48, 'face']);
    for (const z of [-.38, .18]) b.push([-2.72, 6.98, z, .25, .33, .2, 'hide']);
    b.push([-2.76,3.3,-.46,1.35,1.36,.92,'camel'],[-2.99,4.55,-.42,.98,1.47,.84,'camel'],
        [-3.99,6.08,-.35,.52,.5,.7,'hide'],[-.91,4.18,-.82,2.68,.36,1.64,'camel'],
        [-.33,5.28,-.48,1.38,.36,.96,'camel'],[2.45,2.62,-.1,.23,1.4,.2,'hide'],
        [2.49,2.22,pose ? .05 : -.15,.27,.55,.27,'face']);
    for (const z of [-.84,.75]) b.push([-.95,3.25,z,2.77,1.05,.1,'robeRed'],[-.95,3.44,z-.01,2.77,.17,.13,'tentB']);
    return b;
};
export const lights = [fire(-3.4, -1.6), fire(4.6, 1)];
export const campFolk: Point[] = [[-5.4, -.4], [-1.6, -2.4], [2.5, 2.2], [6.6, -.4], [-1, 5.4], [6.2, 3.8], [-1.9, 7.4], [3.2, -3.4]];
/** The way down to the camp: from rock to rock, round the man on watch, to the place where the two men sit and talk. */
export const approach: Point[] = [[-9.4, -7], [-9.8, -1.6], [-8.2, 3.6], [-4.6, 7.4], [.4, 8.6], [5, 6.8]];
export const GUARD: Point = [-.6, .8];
export function camp(sc: FieldScene, near: 'watch' | 'talk' | 'valley' | 'cover') {
    const w = landscape(sc, true, near === 'watch'), wide = near === 'valley';
    w.scatter(719, 70, 33, -22, -12, (u, v) => Math.abs(u) < 14, .05);
    w.scatter(721, 150, 33, -12, 30, (u, v) => Math.abs(u) < (wide ? 15.5 : 11.5) && v < 17, 0);
    if (wide) {
        for (const [u, v, s, i] of [[-5.4, -6, .6, 1], [1, -7, .6, 2], [7, -5, .56, 0], [0, 1.2, .46, 1]] as const) tent(w, u, v, s, i);
        sc.beast('camel', { kind: 'harodCamel', scale: .68 }, at(-4.6, 4.2), 0);
        sc.beast('calf', { kind: 'harodCamel', scale: .6 }, at(9.4, -.6), 2);
        sc.setFlames(lights);
    } else if (near === 'cover') {
        tent(w, 6.4, -6.4, .9, 1); tent(w, -6.6, -7.4, .9, 2); tent(w, .4, -12, .8, 0);
        sc.beast('camel', { kind: 'harodCamel', scale: .8 }, at(-.6, -4.4), 0);
    } else if (near === 'talk') {
        tent(w, 1.4, -7.4, .89, 1); tent(w, -8, -11, .73, 2); tent(w, 8.6, -12, .62, 0);
        sc.beast('camel', { kind: 'harodCamel', scale: .76 }, at(-7.2, -3.4), 0);
        sc.beast('calf', { kind: 'harodCamel', scale: .66 }, at(7.9, -4), 2);
        sc.setFlames([fire(0, 1)]);
        boulders(w, [[-4.6, 8.8, .95], [4.8, 9, .85]]);
        for (const [u, v] of [[-3.4, 10.4], [3.5, 10.6], [-6, 10.4], [6.2, 10]] as const) w.add(...spin(sized([[-1, 0, -1, 2, 1.1, 2, 'bush'], [-.5, 1.1, -.5, 1, .5, 1, 'bushL']], .8), ...at(u, v)));
    } else {
        tent(w, 8.4, -6.6, .86, 1); tent(w, .6, -11, .74, 2); 
        sc.beast('camel', { kind: 'harodCamel', scale: .74 }, at(10.4, -1.4), 0);
        sc.setFlames([fire(1.9, -1.4), fire(7.7, 2.6)]);
        // Rocks to stop beside: the way goes from one to the next, on the side away from the watchman.
        boulders(w, [[-7.3, -.6, 1], [-5.6, 3.5, 1.1], [-2.6, 5.9, .9], [2.3, 6.2, .75], [-12.2, -4, 1.2], [-12.6, 2.6, .8]]);
        for (const [u, v, k] of [[-11.7, 6.6, 1], [-6.2, -3.4, .8], [-8.4, 8.2, .9], [-12.4, -.4, .9], [-4.6, 11.6, .9], [1.8, 12.6, .8], [7.6, 10.4, 1], [-6.6, -7.4, 1]] as const) w.add(...spin(sized([[-1, 0, -1, 2, 1.1, 2, 'bush'], [-.5, 1.1, -.5, 1, .5, 1, 'bushL']], k), ...at(u, v)));
    }
    sc.setStatics(w.boxes);
}
/** The man on watch turns with his whole body, so that it is seen at a glance which way he looks. */
export const guard = (away: boolean): Box[] => turn([...folkBoxes({ ...man(4), robe: 'scarlet', cloth: 'wool' }, 0), [.98, 0, .2, .18, 5, .18, 'trunk'], [.93, 5, .15, .28, .6, .28, 'silver']], away ? 2 : 0);
/** The dream: a round loaf comes rolling, and a tent falls. It hangs over the fire on a cloud, so that nobody takes it for the camp. */
export const CLOUD: P3 = pos(0, 1, 6.2);
export const cloud = (): Box[] => [[-2.6, 0, -2.6, 5.2, .3, 5.2, 'wool'], [-3.3, 0, -1.7, 6.6, .3, 3.4, 'wool'], [-1.7, 0, -3.3, 3.4, .3, 6.6, 'wool'], [-2, -.5, -2, 4, .5, 4, 'robeGrey'], [1.9, .1, 1.3, 1.4, .5, 1.4, 'wool@1'], [-3.1, .1, .8, 1.5, .5, 1.5, 'wool@1']];
export const loaf = (roll: number): Box[] => [[-.8, .3, -.4, 1.6, .8, .8, 'hay@-1'], [-.6, .12, -.44, 1.2, 1.16, .88, 'hay'], [-.38, 0, -.46, .76, 1.4, .92, 'hay@1'], [-.5, .3, .42, 1, .8, .1, 'logEnd'], ...(roll % 2 ? [[-.1, .15, .5, .2, .9, .12, 'hide'] as Box] : [[-.45, .5, .5, .9, .2, .12, 'hide'] as Box])];
export const dreamTent = (fall: number): Box[] => {
    const b: Box[] = Array.from({ length: 6 }, (_, i) => [-1.5, i * .36, -1.35 + i * .22, 3, .37, 2.7 - i * .44, i % 2 ? 'robeBlue' : 'robeBlue@1'] as Box);
    b.push([1.5, 0, -.45, .06, 1.3, .9, 'gap'], [1.5, 0, .45, .1, 1.4, .4, 'linen']);
    return b.map(([x, y, z, w, h, d, k]) => [x + .5 + y * fall * .8, y * (1 - fall * .78), z - .7 + (y * 7 % 1 - .5) * fall * .5, w, h * (1 - fall * .55), d, k] as Box);
};
export function shards(i: number): Box[] {
    const r = rng(i + 720);
    return Array.from({ length: 10 }, (_, j) => [r() * 1.85 - .9, .02, r() * 1.7 - .8, .2 + r() * .3, .09 + r() * .18, .17 + r() * .28, j % 4 ? 'clay@1' : 'clay']);
}
export const lineUp = (i: number, j: number): Point => {
    const [u, v] = routes[i]!.at(-1)!;
    return [u + (j - 1) * 3.75, v + (j === 1 ? 0 : i ? -1.6 : .8)];
};
export const routes: Point[][] = [
    [[-8.6, 13], [-10.1, 6], [-10.1, -4.6], [-6.4, -12.4], [0, -13]],
    [[0, 15.4], [-4.4, 14.6], [-8.1, 12]],
    [[0, 15.4], [4.4, 14.6], [7.9, 12]],
];
export function soldier(i: number, items: number, blowing = false, open = false, step = 0) {
    const b = folkBoxes(leader(i), 0, step);
    if (items) b.push(...shift(sized(horn(), .73), blowing ? pos(-.95, .82, 2.48) : pos(-1.26, .24, 1.33)));
    if (items >= 2) b.push(...shift(open ? sized(torch(), .9) : sized(jar(items === 3), .71), pos(1.36, .28, open ? 1.48 : .78)));
    return b;
}
export const handAt = ([x, y, z]: P3, left: boolean): P3 => {
    const [a, b] = at(left ? 1.36 : -1.26, .28);
    return [x + a, y + 1.65, z + b];
};
export function cover(sc: FieldScene) {
    camp(sc, 'cover');
    const fires: Flame[] = [];
    for (let i = 0; i < 3; i++) {
        const p = pos((i - 1) * 6.2, i === 1 ? 5 : 2.4);
        sc.thing('front' + i, 'front' + i, () => sized(soldier(i === 1 ? 0 : i + 3, 3, true, true), 1.36), p);
        sc.thing('clay' + i, 'coverclay' + i, () => shards(i), raised(pos((i - 1) * 6.2 + 1.9, i === 1 ? 6.6 : 4), 0));
        fires.push(flame(raised(handAt(p, true), 2.6), true));
    }
    sc.setFlames(fires);
    return COVER;
}
