import type { Box } from '../../core/contracts.ts';
import { SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng, vnoise } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { folkBoxes, type Folk } from '../../field/people.ts';
import type { FieldScene, Flame, Ground, P3, Subject } from '../../field/scene.ts';
import { Wild, sized, spin, uv } from '../../field/wild.ts';

export { at };
export type Point = [number, number];
export function pos(u: number, v: number, h = 0): P3 {
    const [x, z] = at(u, v);
    return [x, h, z];
}
export const shift = (b: Box[], [x, y, z]: P3) => spin(b, x, z, y);
export const up = ([x, y, z]: P3, h: number): P3 => [x, y + h, z];
const view = (half: number, low: number, high: number, max = 34): Subject => ({ u: [-half, half], y: [low, high], max });
export const FOLD = view(10.5, -5, 8.4), HILL = view(11, -5.4, 8.2), BUSH = view(7, -4, 5.5, 48),
    LIFT = view(7.5, -4, 7.2, 44), ROAD = view(12, -5, 9), YARD = view(11, -5.5, 9),
    ROOM = view(11, -6.3, 9), MONEY = view(7, -5.6, 5.6, 48), COVER = view(8.5, -3.5, 7.4, 52);
export const COAST: [number, number, number, number] = [-150, -150, 110, 110];
const plain = ['#d9b880', '#caa677', '#b69062', '#ab8158'];
export const LOOK: Look = {
    sky: ['#7679a5', '#b28298', '#e49576', '#ffba74', '#ffe3af'], skyN: SKY_N,
    plain, plainN: darkPlain(plain), hillFar: '#a88687', hillNear: '#a07e62', line: '#776a47', mat: 1, margin: 48,
};
const dusk: Ground = {
    tones: ['#c89e70', '#bb9060', '#d5ad7a'], dry: ['#c39866', '#ae8557', '#d3aa72'],
    path: ['#e3c598', '#dabb88', '#efd2a4'], specks: [['#8b7544', .018], ['#fce5bc', .008], ['#a77651', .013]],
};
/** The same hills as the light goes: from gold to the grey-violet before dark. */
const evening: Ground[] = [dusk, {
    tones: ['#bd8f6c', '#b0845f', '#c89b74'], dry: ['#b5885f', '#a17755', '#c39468'],
    path: ['#dcb994', '#d0ac83', '#e6c6a0'], specks: [['#7d6a49', .018], ['#f0cfae', .008], ['#96694f', .013]],
}, {
    tones: ['#a47d6c', '#967064', '#b08976'], dry: ['#99735f', '#86655b', '#a98270'],
    path: ['#cbab96', '#bd9c88', '#d6b8a2'], specks: [['#6a5c4e', .018], ['#dcbfae', .007], ['#835e52', .013]],
}];
const earth: Ground = {
    tones: ['#74645a', '#816e5b', '#786752'], dry: ['#6f5b4c', '#715d4e', '#745f54'],
    path: dusk.path, specks: [['#5d5148', .016], ['#8b7a69', .01], ['#6d6056', .01]],
};
export const man: Folk = { dress: 'tunic', robe: 'robeBlue', cloth: 'robeRed', beard: true };
export const woman: Folk = { dress: 'long', robe: 'robeRed', cloth: 'linen' };
export const neighbour = (i: number, women = false): Folk => ({
    dress: women || i === 1 ? 'long' : 'tunic', robe: ['robeGreen', 'robeOchre', 'robeBlue'][i]!,
    cloth: ['tent', 'purple', 'robeOchre'][i]!, grey: i === 0, beard: !women && i === 2, glad: true, pose: 'raise',
});

// Place a square tuft by its centre across the screen. A row of these follows the ridge of the back.
function tuft(u: number, v: number, y: number, size: number, h: number, k: string): Box {
    const [x, z] = at(u, v);
    return [x - size / 2, y, z - size / 2, size, h, size, k];
}
/** A brown head with a pale blaze, long hanging ears, a convex nose and the heavy, wool-covered tail.
 * The near pair of feet are offset from the far pair. The legs hang either side of the man's neck. */
export function sheep(step = 0, carried = false, variant = 0): Box[] {
    const b: Box[] = [], brown = ['horse', 'ox', 'face'][variant % 3]!, wool = variant % 3 === 2 ? 'tent' : 'wool';
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const u = s * (carried ? 1.12 : .84) + t * .14, v = t * .35 + (carried ? .65 : 0);
        const stride = step ? (step === 1 ? .17 : -.17) * s * t : 0;
        b.push(tuft(u, v, .46, .29, .68, wool), tuft(u + stride, v, .12, .19, .5, brown), tuft(u + stride + .03, v, .01, .22, .17, 'charcoal'));
    }
    for (let j = -2; j <= 2; j++) {
        const a = Math.abs(j), u = .44 * j;
        b.push(tuft(u, 0, .61 + a * .06, 1.08 - a * .07, 1.16 - a * .08, wool),
            tuft(u, -.03, 1.65 - a * .06, .73, .24 - a * .03, 'wool@1'),
            tuft(u, .47, .87 + a * .04, .46, j % 2 ? .56 : .68, j % 2 ? wool : 'linen'));
    }
    b.push(tuft(-1.32, 0, .58, .7, .92, 'tent'), tuft(-1.51, .03, .48, .49, .55, wool),
        tuft(-1.56, .1, .31, .23, .22, 'horse'), tuft(1.09, 0, .94, .76, 1.09, brown),
        tuft(1.42, .21, 1.47, .72, .82, brown), tuft(1.7, .39, 1.3, .53, .64, brown),
        tuft(1.84, .49, 1.23, .36, .27, 'charcoal'), tuft(1.51, .6, 1.77, .16, .49, 'tent'),
        tuft(1.39, .69, 1.81, .19, .19, 'charcoal'), tuft(1.43, .78, 1.91, .07, .07, 'wool'));
    for (const s of [-1, 1]) b.push(tuft(1.15, .19 + .44 * s, 1.92, .38, .22, brown),
        tuft(.98, .2 + .56 * s, 1.44, .32, .58, brown + '@1'), tuft(.9, .22 + .61 * s, 1.23, .26, .32, 'hide'));
    return b;
}
export function load(tilt = 0) {
    return shift(sized(sheep(0, true), .94), pos(0, -.76, 2.63)).map(([x,y,z,w,h,d,k]): Box =>
        [x, y + tilt * (x - z) * .15, z, w, h, d, k]);
}
export function carrier(step = 0, tilt = 0) {
    return [...folkBoxes({ ...man, pose: 'raise' }, 3, step), ...load(tilt)];
}
export function rod() {
    return Array.from({ length: 16 }, (_, i) => tuft(-i * .045, -.2 * i, i * .03, i === 0 ? .31 : .2, .21, i === 1 || i === 12 ? 'hay' : 'post'));
}

function outdoors(sc: FieldScene, seed: number, dark = false, late = 0) {
    sc.clear(); sc.setGround(evening[late]!, LOOK); sc.setDim(dark); sc.setShade(1.65); sc.setWays([]);
    const far = new Wild(), w = new Wild(), r = rng(seed);
    far.hills(-72, 72, -84, -20, (u,v) => 3 + (-v - 20) * .27 + 3 * Math.cos(u / 5 + seed) + 1.8 * Math.sin(v / 4),
        { cell: 3, keys: ['robeGrey', 'camel', 'roof', 'acacia@-1'] });
    far.scatter(seed, 320, 56, -32, 46, (u,v) => Math.abs(u) < 22 && v > -21, .08)   // no crown of a tree pushes up into the phone's picture from below;
    sc.setCountry(far.boxes);
    w.hills(-30, 30, -24, -6, (u,v) => Math.max(0, -v - 9 + 1.7 * Math.cos(u / 4 + seed)) * (.36 + .26 * Math.sin(seed + u / 6)),
        { cell: 1.25, keys: ['camel', 'acacia@1', 'hide@1', 'ashlar@-1'], rock: 'stoneL' });
    for (let i = 0; i < 205; i++) {
        const u = r() * 46 - 23, v = r() * 33 - 15, [x,z] = at(u,v);
        if (Math.abs(u) < 11 && v > -6.4 && v < 8.1) continue;
        const y = w.top(x,z), a = r();
        if (a < .13 && (v < -7 || Math.abs(u) > 14)) w.elah(x,z,.35 + r() * .42,y);
        else if (a < .36) w.grass(x,z,y,'hay');
        else w.add([x,y,z,.22 + r() * .83,.22 + r() * .52,.4 + r() * .66,a < .65 ? 'ashlar' : 'stone']);
    }
    w.clearOf(0);   // what grows on the slopes stands high: its long evening shade would lie over the people
    return w;
}
function wall(w: Wild, u: number, v: number, n: number, along = false) {
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        const d = i * .83 + j % 2 * .24;
        w.add(tuft(u + (along ? d : 0),v + (along ? 0 : d),j * .49,.94 - j * .07,.5 + (j === 2 ? .14 * Math.sin(i) : 0),
            ['stone','ashlar@-1','tentB','stoneL'][(i * 5 + j * 3) % 4]!));
    }
}
/** A wall of rough stones along one side of the fold, from `a` to `b` cubits along the land's own x or z. */
function pen(w: Wild, along: 'x' | 'z', line: number, a: number, b: number) {
    for (let j = 0; j < 3; j++) for (let p = a + (j % 2) * .45, i = 0; p < b - .3; p += .98, i++) {
        const k = ['stone','ashlar@-1','tentB','stoneL'][(i * 5 + j * 3) % 4]!, h = .5 + (j === 2 ? .16 * Math.sin(i * 2.1) : 0), q = .9 - j * .07;
        w.add(along === 'z' ? [line, j * .49, p, q, h, .94, k] : [p, j * .49, line, .94, h, q, k]);
    }
}
export const GATE = 3.5;
/** Where the sheep that are in lie down, clear of the way the others come. */
export const LAIR: Point[] = [[8.7,-2.3],[6.6,5.2],[3.9,5.5],[8.6,6.7],[5.9,7],[3,7.3],[7.5,8.7],[4.7,9],[1.9,9]];
export function fold(sc: FieldScene) {
    const w = outdoors(sc, 34);
    pen(w,'z',GATE,-9.5,-5); pen(w,'z',GATE,3.1,8.2); pen(w,'x',7.6,GATE,20); pen(w,'x',-10,GATE,17);
    for (const z of [-5,2.5]) w.add([GATE,0,z,.72,2.7,.72,'beam'],[GATE - .06,2.7,z - .06,.84,.2,.84,'logEnd'],[GATE - .05,1.1,z - .05,.82,.22,.82,'wicker']);
    for (let j = 0; j < 7; j++) w.add([GATE + .8 + j * .12,.1,-6.1 - j * .16,.2,2 - j * .1,.3,j % 2 ? 'trunk' : 'post']);   // the hurdle that shuts it, drawn aside
    w.olive(...at(-7.7,-5.2),1.14); w.trough(...at(-7.5,7.4));
    for (let j = 0; j < 22; j++) w.grass(...at(-6 + Math.cos(j * 1.4) * 4,9.6 + Math.sin(j)),0,'hay');
    sc.setWays([[at(-20,1.6), at(9,1.6)]]); sc.setStatics(w.boxes);
}
export const keeper = (step = 0) => folkBoxes({ ...man, pose: 'give' }, 3, step);
export const routes: Point[][] = [
    [[-8,5.6],[-4,1],[.3,3.4],[4,-2],[8,-4.2]],
    [[8,5.4],[4,0],[.5,-3],[-4,1],[-8,-3.8]],
    [[-8,4],[-4,-2.6],[0,1],[4,4.2],[8,-2.5]],
];
function thorn(side: number, rise: number, length: number): Box[] {
    const b: Box[] = [];
    for (let j = 0; j <= 12; j++) {
        const u = side * j * length / 12, v = -.07 * j, y = rise * j / 12 + .13 * Math.sin(j * .75);
        b.push(tuft(u,v,y,.25,.28,j % 3 ? 'post' : 'trunk'));
        if (j % 3 === 1) b.push(tuft(u,v,y + .22,.12,.39,'logEnd'), tuft(u - side * .13,v,y + .52,.09,.2,'tentB'));
        if (j % 4 === 0) b.push(tuft(u,v + .13,y - .14,.32,.28,'acacia@-1'));
    }
    return b;
}
export function hills(sc: FieldScene, i: number) {
    const w = outdoors(sc, 70 + i, false, i), route = routes[i]!;
    sc.setWays([route.map(p => at(...p))]);
    for (const [u,v] of [[-10.1,-6.2],[10.1,-6.2],[.3,7.5],[-10,1],[10,2]] as Point[]) {
        w.rock(...at(u,v),.48); w.grass(...at(u + .9,v),0,'hay');
    }
    w.olive(...at(i === 1 ? -3 : 2,-6.2),.83);
    const r = rng(51 + i);
    for (let k = 0; k < 40; k++) {
        const u = r() * 24 - 12, v = r() * 13 - 6;
        if (route.some(([x,y]) => Math.hypot(x-u,y-v) < 3.5)) continue;
        w.add(tuft(u,v,0,.24 + r() * .5,.14 + r() * .2,k % 2 ? 'ashlar' : 'stone'));
        if (k % 4 === 0) w.grass(...at(u - .25,v),0,'hay');
    }
    for (let j = 1; j <= 3; j++) {
        const [u,v] = route[j]!;
        if (j === 2) {
            w.add(...shift(thorn(1,.72,1.4),pos(u - .52,v,.08)));
            for (let k = 0; k < 6; k++) w.add(tuft(u + k * .14 - .34,v - .4,.6 + .12 * Math.sin(k),.48,.48,'wool@1'));
        } else for (let k = 0; k < 3; k++) for (const t of [-1,1])
            w.add(tuft(u + .24 * t + (k - 1) * .74,v + (k - 1) * .91 + .34 * (k % 2),.025,.34,.11,'post'));
    }
    sc.setStatics(w.boxes);
}
export function soundRing(n: number) {
    return Array.from({ length: 32 }, (_, i) => {
        const a = i * Math.PI / 16, r = .66 + n * .21;
        return tuft(Math.cos(a) * r,0,Math.sin(a) * r / .866,.17,.18,'wool');
    });
}
export const side = (i: number) => i % 2 ? 1 : -1;
// The branches lie across the sheep, the nearest and highest first. Each is held by its tip and comes away to its own side.
export const twig = (i: number) => pos(side(i) * (1.05 - .1 * i), 2.3 - .14 * i, 2.95 - .36 * i);
export const branch = (i: number) => [...thorn(side(i),-.5 - i * .05,3.1 - i * .1), ...thorn(-side(i),.55,1.5 - i * .06)];
export function bush(sc: FieldScene) {
    const w = outdoors(sc, 73, false, 2), r = rng(417);
    for (const s of [-1,1]) {
        w.rock(...at(s * 5.1,-2.6),.92);
        for (let j = 0; j < 8; j++) w.grass(...at(s * (5 + .18 * j),4.4 + Math.sin(j)),0,'hay');
    }
    // one old thorn bush: a dark heart, canes arching out of it on every side, pale spines
    for (let j = 0; j < 26; j++) {
        const u = r() * 7 - 3.5, v = -1.3 - r() * 2.2, h = (.7 + r() * 1.3) * (1.25 - Math.abs(u) / 4.6);
        w.add(tuft(u,v,0,.7 + r() * .8,h,['acacia@-1','leafB@-1','trunk@-1','acacia@-1'][j % 4]!));
    }
    for (let j = 0; j < 15; j++) {
        const u = -3.6 + j * .51, s = u < 0 ? -1 : 1;
        w.add(...shift(thorn(j % 3 === 1 ? -s : s,2.1 + r() * 1.5 - Math.abs(u) * .35,1.1 + r() * 1.7),pos(u * .8,-1.1 - r() * 1.3,.5)));
    }
    sc.setStatics(w.boxes);
    sc.thing('sheep','trapped',() => sized(sheep(),1.25),pos(0,0));
}
export function cover(sc: FieldScene) {
    const w = outdoors(sc, 20);
    wall(w,-10,-5,11,true); w.olive(...at(-6.6,-3),1.06);
    w.add(...shift(thorn(1,1.6,3.7), pos(4.45,4.5,.12)), ...shift(thorn(-1,1.85,2.8),pos(8.1,3.8,.15)));
    for (let j = 0; j < 14; j++) w.grass(...at(-6 + Math.sin(j) * 2,4.6 + Math.cos(j)),0,'hay');
    sc.setStatics(w.boxes); sc.person('man',{ ...man, tool: 'staff', tall: 1.45 },at(-3.1,-.6),3);
    sc.thing('sheep','cover',() => sized(sheep(),1.74),pos(1.7,1.8)); return COVER;
}

// Return route. The walking surface is also the one sampled by the carrier's feet.
export const stepHeight = (u: number, reach: number) => {
    const a = Math.abs(u);
    if (reach === 1) return a < 3 ? .08 : a < 4.3 ? .39 : .76;
    return .14 + [.08,.4,.67,.27,.52][Math.floor((u + 24) / 1.5 + reach) % 5]!;
};
export function road(sc: FieldScene, reach: number) {
    const w = outdoors(sc, 82 + reach), r = rng(814 + reach);
    if (reach === 1) {
        // Wide dry channel, broken banks and a seam of shingle. No water shader.
        for (let x = -18; x < 18; x++) for (let z = -18; z < 18; z++) {
            const [u,v] = uv(x + .5,z + .5);
            const q = u - Math.sin((v - 2) * .4) * 1.5, bank = Math.abs(q) > 3.3;
            if (Math.abs(v - 2) < 1.4) continue;
            const h = bank ? .5 + .32 * vnoise(x,z,3) : .055 + r() * .12;
            w.add([x,0,z,1,h,1,bank ? vnoise(x,z,4) > .53 ? 'camel' : 'hide@1' : r() < .5 ? 'stoneL' : 'ashlar@-1']);
            if (!bank && r() < .76) w.add(tuft(u + r() * .42,v,h,.19 + r() * .52,.12 + r() * .29,r() < .5 ? 'stone' : 'tentB'));
            if (bank && Math.abs(q) < 5.6 && r() < .48) w.add(tuft(u,v,h,.6 + r() * .64,.34 + r() * .65,'ashlar@-1'));
            else if (bank && r() < .07) w.grass(x,z,h,'hay');
        }
    } else {
        for (let j = -9; j <= 9; j++) {
            const p = j * 1.45 + r() * .6;
            if (r() < .61) w.rock(...at(p,-1.6 - r() * 4),.5 + r());
            else w.bush(...at(p,-1.8 - r() * 3),.6 + r() * .6);
            if (r() < .47) w.grass(...at(p,5.6 + r() * 2),0,'hay');
            else w.add(tuft(p,6 + r() * 2,0,r() + .35,r() * .64,'stoneL'));
        }
        if (reach === 2) w.house(1,-13,7,4,6,'ashlar','robeRed');
        else w.olive(...at(-7,-4),1.2);
    }
    for (let j = -26; j <= 26; j++) for (const v of [1.4,2,2.6]) {
        const u = j * .5;
        w.add(tuft(u,v + (v - 2) * r() * .75,0,.77 + r() * .21,stepHeight(u,reach) - r() * .04,r() < .5 ? 'stoneL' : 'ashlar'));
    }
    sc.setStatics(w.boxes);
}
export const lamp = (lit: boolean): Box[] => [
    [-.5,0,-.5,1,.26,1,'clay@-1'],[-.6,.2,-.6,1.2,.25,1.2,'clay'],[-.46,.43,-.46,.92,.13,.92,'clay@1'],
    [-.26,.55,-.26,.52,.04,.52,'post'],[.42,.24,-.28,.69,.27,.56,'clay@1'],[.89,.49,-.1,.16,.23,.2,'charcoal'],
    ...lit ? [[.81,.64,-.16,.32,.38,.32,'fire'],[.87,.83,-.1,.2,.52,.2,'flame'],[.95,1.28,-.06,.13,.18,.13,'linen']] as Box[] : [],
];
export const light = ([x,y,z]: P3): Flame => ({ x: x + .96, y: y + .83, z, bare: true });
export function yard(sc: FieldScene) {
    const w = outdoors(sc,83,true);
    w.house(-5,-12,9,5,7,'ashlar','robeRed'); w.house(-12,-9,7,3.8,5,'tentB','robeBlue');
    w.olive(...at(-8,-3)); w.jar(2,-4.8); w.basket(-4.4,-4);
    const lamps = [pos(-5.9,2,1.23),pos(5.9,2,1.23),pos(1,-4,1.23)];
    for (const p of lamps) w.add([p[0] - .7,0,p[2] - .7,1.4,1.23,1.4,'ashlar'], ...shift(lamp(true),p));
    sc.setFlames(lamps.map(light)); sc.setStatics(w.boxes);
    sc.thing('man','home',carrier,pos(0,3));
}

// The room is cut open towards the eye. The western doorway is a gap right down to the sill.
export const hinges: P3 = [-6.48,.22,1.29];
export function door(n: number) {
    const a = n * Math.PI / 24, b: Box[] = [];
    for (let j = 0; j < 12; j++) {
        const x = -.208 * j * Math.sin(a), z = .208 * j * Math.cos(a);
        b.push([x,0,z,.25,3.76,.23,j % 3 === 0 ? 'beam' : 'roof']);
        for (const y of [.44,2.86]) b.push([x + .13,y,z,.21,.22,.25,'gopherDark']);
        if (j === 10) b.push([x + .21,1.88,z,.32,.32,.32,'bronze@1']);
    }
    return b;
}
/** The town asleep round the opened room: roofs behind it, the yard before it with a wall, a mill and jars. */
function outside(w: Wild) {
    const r = rng(219);
    w.house(-5,-19,9,5,7,'ashlar','robeBlue'); w.house(-18.5,-6,7,4.4,9,'tentB','robeRed'); w.house(-19,-21,9,6,8,'ashlar','robeOchre');
    w.house(9,-22,8,4.2,7,'tentB','robeRed'); w.house(-24,7,7,4.2,8,'ashlar','robeGreen');
    w.olive(...at(-13.5,4),1.05); w.olive(...at(13.5,-1.5),1.1);
    for (let x = 8; x < 17; x++) for (let z = -4; z < 17; z++) if (r() < .5) w.add([x + r() * .2,0,z + r() * .2,.8,.07,.8,r() < .5 ? 'stone' : 'ashlar@-1']);
    for (let x = -4; x < 8; x++) for (let z = 8; z < 17; z++) if (r() < .5) w.add([x + r() * .2,0,z + r() * .2,.8,.07,.8,r() < .5 ? 'stone' : 'ashlar@-1']);
    pen(w,'x',17.5,-7,17); pen(w,'z',17.5,-7,18.2);
    w.add([8.6,0,10.2,2.2,.5,2.2,'stone@-1'],[8.9,.5,10.5,1.6,.5,1.6,'stone'],[9.3,1,10.9,.8,.4,.8,'stoneL'],[10.4,.62,11.1,1,.18,.18,'trunk']);
    w.jar(12.6,6.2); w.jar(13.8,7.4); w.basket(6.2,12.2);
}
function room(sc: FieldScene, shut = false) {
    sc.clear(); sc.setGround(earth,LOOK); sc.setDim(true); sc.setShade(.8); sc.setWays([]); sc.setCountry([]);
    const w = new Wild(), r = rng(705);
    w.add([-6.5,0,-6.5,13,.12,13,'roofB']);
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
        const k = vnoise(i,j,2), a = r();
        w.add([i - .48,.11,j - .48,.95,.11,.95,k < .3 ? 'stoneL' : a < .25 ? 'tentB' : a < .6 ? 'ashlar@-1' : 'ashlar']);
        if (a < .18) w.add([i - .24,.22,j + .14,.33,.02,.14,'tentB@-1']);
    }
    for (let row = 0; row < 7; row++) for (let col = 0; col < 10; col++) {
        const x = -6.5 + col * 1.3, y = .68 * row;
        for (const side of [0,1]) {
            if (side && (col === 6 || col === 7) && row < 6) continue;
            if (!side && (col === 3 || col === 4) && (row === 4 || row === 5)) continue;
            const k = r() < .22 ? 'stoneL' : r() < .6 ? 'ashlar' : 'tentB@-1', d = .72 + r() * .08;
            w.add(side ? [-7.2,y,x,d,.67,1.29,k] : [x,y,-7.2,1.29,.67,d,k]);
        }
    }
    w.add([-7.3,4.74,-7.3,13.9,.28,1,'beam'],[-7.3,4.74,-6.3,1,.28,12.9,'beam'],
        [-2.88,2.57,-7.26,3.1,.21,1.15,'beam'],[-1.42,2.72,-6.68,.13,1.42,.16,'beam'],
        [-7.3,4,1.08,1,.31,3.06,'beam'],[-7,.2,1.14,.8,3.9,.2,'trunk'],[-7,.2,3.85,.8,3.9,.2,'trunk']);
    // Built-in shelves, stoppered jars, a rolled sleeping mat and a woven hanging.
    w.add([.8,1.34,-6.45,4.42,.24,1.4,'beam'],[1,.22,-6.2,.46,1.12,.88,'post'],[4.5,.22,-6.2,.46,1.12,.88,'post']);
    for (const x of [1.64,3,4.39]) {
        w.add([x - .43,1.58,-6.17,.86,.78,.88,'clay'],[x - .27,2.36,-6,.54,.32,.54,'clay@1'],[x - .2,2.68,-5.95,.4,.08,.4,'post']);
    }
    for (let j = 0; j < 12; j++) w.add([-6.37,1.34 + j * .21,-4.2,.13,.22,2.7,['robeRed','robeRed','robeOchre','linen','robeBlue','robeBlue'][j % 6]!]);
    w.add([-6.4,3.91,-4.58,.28,.18,3.5,'beam'],[5.3,.24,-1.7,.94,.76,3.4,'wicker']);
    for (const z of [-1,1]) w.add([5.26,.22,z,.99,.82,.2,'robeRed']);
    w.basket(-6.34,-6.17); w.jar(-6.15,-2.02);
    if (shut) w.add(...shift(door(0),hinges));
    outside(w);
    sc.setStatics(w.clearOf(0).boxes);
}
export const strawAt = [pos(-5,.5,.24),pos(.36,-5.6,.24),pos(5,.4,.24),pos(.35,5.9,.24)];
export const wickAt = [pos(-2.6,3.9,.28),pos(-5.65,-2.5,.28),pos(2.64,-4.45,.28),pos(4.55,3.68,.28),pos(-2.74,5.12,.28)];
/** How often the broom goes over one corner. */
export const STROKES = 3;
export function straw(corner: number, swept: number) {
    const r = rng(69 + corner), b: Box[] = [], all = STROKES * 2, away = corner === 2 ? -1 : 1;
    for (let j = 0; j < 64; j++) {
        const u = r() * 3.3 - 1.65, v = r() * 2.85 - 1.42, [x,z] = at(u,v), across = r() < .5;
        if (j < swept * 64 / all) continue;
        b.push([x - .23,.03 + r() * .25,z - .12,across ? .68 : .14,.11,across ? .13 : .7,j % 3 ? 'hay' : 'wicker']);
    }
    // what is swept lies together in a low heap at the edge of the clean floor
    for (let j = 0; j < swept * 26 / all; j++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * .8, [x,z] = at(away * 1.95 + Math.cos(a) * q,-1.1 + Math.sin(a) * q), across = r() < .5;
        b.push([x - .25,(1 - q / .8) * .42 + r() * .08,z - .12,across ? .6 : .13,.12,across ? .13 : .6,j % 3 ? 'hay' : 'wicker']);
    }
    return b;
}
/** A piece of a broken jar, turned up by the broom. */
export const sherd = (): Box[] => [[-.34,0,-.2,.62,.14,.3,'clay'],[-.2,0,.08,.36,.14,.22,'clay@-1'],[.2,0,-.34,.2,.14,.24,'clay@1']];
/** Where the woman stands at each corner: beside the straw and behind it. */
export const stands: Point[] = [[-2.5,-.3],[2.7,-4.7],[2.3,-.9],[2.8,4.5]];
export function broom(s = 1) {
    const b: Box[] = [];
    for (let j = 0; j < 10; j++) b.push(tuft(.11 * j * s,-.08 * j,.68 + j * .2,.17,.26,'trunk'));
    for (let j = -4; j <= 4; j++) b.push(tuft(j * .17,0,0,.19,.45,'wicker'), tuft(j * .1,0,.39,.19,.3,'hay'));
    b.push(tuft(0,0,.6,.62,.17,'robeRed')); return b;
}
export function search(sc: FieldScene, corner = 0) {
    room(sc,true);
    sc.person('woman',woman,at(...stands[corner]!),corner === 2 ? 3 : 0,.23);
}
export function coin(): Box[] {
    const b: Box[] = [];
    for (let i = -4; i <= 4; i++) {
        const d = Math.sqrt(1 - (i / 4.6) ** 2), e = d * 1.24 - .3;
        b.push([i * .135 - .068,0,-d * .62,.136,.14,d * 1.24,'silver@-2']);
        if (Math.abs(i) < 4) b.push([i * .135 - .068,.14,-e / 2,.136,.05,e,'silver@1']);
    }
    // a worn head in profile, as much as can be made out by lamplight
    return [...b,[-.2,.19,-.2,.34,.035,.34,'silver@-1'],[-.28,.19,.12,.3,.035,.14,'silver@-2']];
}
/** Light thrown back by the metal: short rays in a fan over the coin, now long, now short. */
export const glint = (big = false): Box[] => [18,54,90,126,162].flatMap((deg, i) => {
    const a = deg * Math.PI / 180, far = big === (i % 2 === 0) ? 3 : 1;
    return Array.from({ length: far }, (_, j) => { const q = 1.06 + j * .17; return tuft(Math.cos(a) * q,0,.25 + Math.sin(a) * q,.13,.15,far === 1 ? 'flame@1' : 'wool@1'); });
});
export const place = (i: number) => pos((i % 5 - 2) * 1.62, i < 5 ? .22 : 2.52,.37);
export const found = pos(-2,7,.26), host = at(2.6,-2.4);
export const guests: Point[] = [at(0,-3.6),at(-2.8,-3.3),at(-5,-.4)];
export function coins(sc: FieldScene, all: boolean) {
    room(sc,!all);
    const mat: Box[] = [];
    for (let j = -11; j <= 11; j++) for (let k = -6; k <= 6; k++)
        mat.push(tuft(j * .39,k * .39 + 1.35,.235,.54,.1,Math.abs(j) === 11 || Math.abs(k) === 6 ? 'robeRed' :
            Math.abs(j) === 10 || Math.abs(k) === 5 ? 'robeOchre' : 'robeBlue@-1'));
    sc.thing('cloth','mat',() => mat,pos(0,0));
    for (let j = 0; j < 9; j++) sc.thing('coin' + j,'silver',coin,place(j));
    sc.thing('tenth','silver',coin,all ? place(9) : found);
    const p = pos(5.7,.9,.25);
    sc.thing('lamp','lit',() => lamp(true),p); sc.setFlames([light(p)]);
    if (all) sc.person('woman',{ ...woman, pose: 'give', glad: true },host,0,.23);
}
export function gathering(sc: FieldScene) {
    coins(sc,true);
    guests.forEach((p,i) => sc.person('friend' + i,neighbour(i,true),p,3,.23));
    sc.act('woman',{pose:'raise'}); return ROOM;
}
