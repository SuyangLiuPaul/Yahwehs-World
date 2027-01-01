import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { Wild, spin } from '../../field/wild.ts';
import { basketBoxes, sackBoxes, type Folk } from '../../field/people.ts';
import type { Ground, P3, Subject } from '../../field/scene.ts';

export const COAST: [number, number, number, number] = [-140, -140, 140, 140];
const plain = ['#d7c295', '#c3ae81', '#ac966f', '#a28c64'];
export const LOOK: Look = { sky: SKY, skyN: SKY_N, plain, plainN: darkPlain(plain), hillFar: '#859b99', hillNear: '#708d81', line: '#65765e', mat: 1, margin: 48 };
export const SAND: Ground = { tones: ['#dfc79c', '#dac092', '#e8cfa3'], dry: plain.slice(0, 3), path: plain.slice(1), specks: [['#998665', .015], ['#f4e3c6', .008], ['#895634', .002]] };
export const water = {
    crete: { tones: ['#237e91', '#42a9b0', '#a4e5dc'] },
    storm: { tones: ['#27475e', '#416582', '#94b7c5'], rain: true, dull: true },
    night: { tones: ['#274060', '#355978', '#8baeca'], rain: true, dull: true },
    dawn: { tones: ['#445c79', '#61859e', '#d4c4ac'], dull: true },
    bay: { tones: ['#33677b', '#548e9b', '#b8d7ce'], rain: true, dull: true },
};
export const PAUL: Folk = { dress: 'tunic', beard: true, grey: true, robe: 'blue', cloth: 'linen', tall: 1.08 };
export const OFFICER: Folk = { dress: 'tunic', robe: 'scarlet', cloth: 'bronze', tall: 1.06 };
export const MEN: Folk[] = ['robeOchre', 'robeGreen', 'linen', 'cedar', 'purple', 'robeGrey'].map((robe, i) =>
    ({ dress: 'tunic', robe, beard: i % 2 === 0, cloth: ['robeRed', 'tentB', 'robeBlue', undefined, 'camel', 'robeGreen'][i] }));

// Like the walk, bow +x, starboard +z. Keep a level walking lane at z=3.
// The model compresses the spars vertically and enlarges the people and gear.
export const D = 3.4;
export const view = (left: number, right: number, low: number, high: number): Subject => ({ u: [left, right], y: [low, high], max: 30 });
export const WHOLE = view(-18, 18, -10, 21), DECK = view(-13, 12, -6, 14), AFT = view(-20, 3, -5, 18),
    SIDE = view(-11, 11, -11, 9), FORE = view(-1, 20, -9, 11), MEAL = view(-5, 13, -6, 11),
    WRECK = view(-13, 29, -18, 11), BEACH = view(-10, 10, -7, 9);
export function cord(a: P3, b: P3, k = 'beam', width = .16): Box[] {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .34);
    return Array.from({ length: n }, (_, i) => {
        const lo = (j: 0 | 1 | 2) => a[j] + (b[j] - a[j]) * (i + +(b[j] < a[j])) / n - width / 2;
        const span = (j: 0 | 1 | 2) => Math.abs(b[j] - a[j]) / n + width;
        return [lo(0), lo(1), lo(2), span(0), span(1), span(2), k];
    });
}
const beam = (x: number) => 6.5 * (1 - (Math.abs(x) / 20) ** 2.8) ** .86;
export function ship(broken = false): Box[] {
    const b: Box[] = [];
    for (let x = broken ? -7 : -19; x < 19; x++) {
        const m = x + .5, w = beam(m), rise = Math.max(0, (Math.abs(m) - 11) / 8) ** 2 * (x < 0 ? 3 : 2);
        b.push([x, 0, -w, 1, D + rise, w * 2, x % 2 ? 'deck' : 'deckB']);
        for (const s of [-1, 1]) {
            const z = w * s, y = D + rise;
            b.push([x, 0, z - .26, 1, y + .54, .52, x % 4 ? 'gopherDark' : 'cedar'],
                [x, .7 + rise, z - .34, 1, .39, .68, 'pitchSeam'], [x, 2.1 + rise, z - .35, 1, .28, .7, 'beam'],
                [x, y + .53, z - .35, 1, .24, .7, 'robeRed'], [x, y + .77, z - .34, 1, .11, .68, 'logEnd']);
            if (x % 3 === 0) b.push([x + .2, y - .78, z - .45, .48, .36, .9, 'logEnd']);
        }
        if (x % 2 === 0) b.push([x, .05, w + .48, 1.4, .13, .52, 'linen']);
    }
    // Curved stem, raking foremast, collar and mainmast.
    b.push(...cord([18, .2, 0], [20, 7, 0], 'beam', .64), [19.5, 6.7, -.45, 1, .6, .9, 'scarlet'],
        ...cord([14, D, 0], [18, 12.6, 0], 'trunk', .36), [2, D, -.33, .66, 14.9, .66, 'beam'],
        [1.6, D, -.72, 1.44, .52, 1.44, 'pitch'], [1.83, 17.7, -.47, 1, .4, .94, 'logEnd'],
        ...cord([2.3, 17.7, 0], [18, 12, 0]), ...cord([2.3, 17.7, 0], [6, 4.2, -6]));
    // Hatch abaft the mast, with boards laid over the opening.
    b.push([-7, D, -1.7, 5.5, .25, 3.4, 'post']);
    for (let x = -6.7; x < -1.8; x += .68) b.push([x, D + .25, -1.5, .5, .12, 3, 'log']);
    if (broken) {
        for (let i = 0; i < 10; i++) b.push([-9 - i % 3, 1 + i % 4 * .55, i - 5, 3 + i % 3, .36, .66, i % 2 ? 'beam' : 'deck']);
        return b;
    }
    // Stern house with windows and a little staircase, steering oars and goose-head finial.
    b.push([-16, D, -2.1, 4.6, 3.2, 4.2, 'cedar'], [-16.4, 6.6, -2.48, 5.4, .45, 4.96, 'beam'],
        [-16.4, 7.05, -2.48, 5.4, .15, 4.96, 'deck'], [-11.4, D, -1.55, .1, 2.75, 1.55, 'gap'],
        ...cord([-18, .2, 0], [-20, 8.7, 0], 'beam', .74), ...cord([-20, 8.7, 0], [-19.3, 10.5, 0], 'gopher', .58),
        [-19.8, 10.2, -.5, 1.65, .94, 1, 'gopher'], [-18.2, 10.18, -.32, .9, .42, .64, 'gold'], [-18.8, 10.66, .5, .25, .25, .08, 'gap'],
        ...cord([-19, 10.4, 0], [2.3, 17.7, 0]));
    for (const x of [-15.5, -13.7]) b.push([x, 5.28, 2.1, 1.26, .94, .08, 'gap'], [x + .52, 5.25, 2.18, .16, 1, .1, 'deck']);
    for (let i = 0; i < 7; i++) b.push([-11.4 + i * .45, D, .5, .46, (7 - i) * .54, 1.6, 'log']);
    for (const s of [-1, 1]) b.push(...cord([-12, 5.8, s * 5], [-17, .5, s * 6], 'beam', .34),
        [-18, .1, s * 6 - .18, 2.4, 1.5, .36, 'gopherDark']);
    return b;
}

// Yard and cloth are one load. The panels belly out in the middle as they fill.
export function sail(full: number, small = false): Box[] {
    const w = small ? 4 : 8, b: Box[] = [[-.24, 0, -w - 1, .48, .46, 2 * w + 2, 'beam']];
    for (let i = -w; i < w; i++) {
        const h = .64 + full * (small ? 4.3 : 7.2) + .16 * (i & 1);
        const belly = full * (1 - ((i + .5) / w) ** 2);
        for (let j = 0; j < 6; j++) {
            const x = belly * Math.sin((j + .5) * Math.PI / 6);
            b.push([x - .28, -(j + 1) * h / 6, i, .62, h / 6 + .02, 1, j === 5 && full > .3 ? 'robeRed' : i % 3 ? 'linen' : 'tent']);
        }
    }
    return b;
}
export const tackle = (): Box[] => [[-5, .54, -.2, 10, .45, .4, 'trunk'], ...Array.from({ length: 8 }, (_, i): Box =>
    [i - 4, .06, -.55, 1, 1.06, 1.1, i % 3 === 1 ? 'robeRed' : 'linen'])];
export function boat(): Box[] {
    const b: Box[] = [];
    for (let x = -3; x < 3; x++) {
        const w = Math.abs(x + .5) > 2 ? .72 : 1.25;
        b.push([x, 0, -w, 1, .35, 2 * w, 'beam']);
        for (const z of [-w, w]) b.push([x, .33, z - .16, 1, .84, .32, 'log'], [x, 1.17, z - .2, 1, .15, .4, 'linen']);
        if (x % 2 === 0) b.push([x, .86, -w, .5, .18, w * 2, 'deck']);
    }
    return b;
}
export const lash = (x: number): Box[] => [-1, 1].flatMap(s => {
    const z = (beam(x) + .54) * s;
    return [...cord([x, 0, z], [x, 4.5, z], 'tent', .26), ...cord([x, 4.5, z], [x, D + .1, z * .77], 'hay', .24)];
});
export const anchor = (): Box[] => [[-.2, .1, -.18, .4, 2.9, .36, 'iron'], [-1.1, 2.1, -.24, 2.2, .32, .48, 'silver'],
    [-.46, 2.85, -.24, .92, .48, .48, 'bronze'], ...[-1, 1].flatMap(s => [...cord([0, .1, 0], [s * 1.35, .9, 0], 'iron', .3),
        [s * 1.35 - .28, .7, -.25, .56, .64, .5, 'iron'] as Box])];
export const coil = (): Box[] => Array.from({ length: 20 }, (_, i) => {
    const a = i * Math.PI / 5;
    return [Math.cos(a) - .25, .45 * Math.floor(i / 10), Math.sin(a) - .25, .54, .48, .54, i % 3 ? 'hay' : 'wicker'];
});
export const cargo = [() => sackBoxes(), (): Box[] => [[-.75, 0, -.75, 1.5, 1.7, 1.5, 'clay'], [-.46, 1.7, -.46, .92, .6, .92, 'clay@1'], [-.6, 2.3, -.6, 1.2, .22, 1.2, 'robeRed'], [-.4, 2.52, -.4, .8, .04, .8, 'post']],
    (): Box[] => [[-1, 0, -.9, 2, 1.7, 1.8, 'wicker'], [-1.06, .3, -.96, 2.12, .2, 1.92, 'beam'], [-1.06, 1.3, -.96, 2.12, .2, 1.92, 'beam']], () => sackBoxes('wool')];
export const grain = () => basketBoxes(true);
export const plank = (): Box[] => [[-2.3, 0, -.75, 4.6, .34, 1.5, 'logEnd'], [-2, .34, -.38, 4, .04, .2, 'gopherDark'], [1.52, .35, .22, .18, .05, .18, 'iron']];
export const sticks = (): Box[] => [...[-.5, 0, .5].map((z, i): Box => [-1.6 + i * .19, i * .18, z, 3.2, .3, .32, i === 1 ? 'log' : 'beam']), [-.2, 0, -.6, .36, .74, 1.42, 'wicker']];
export const viper = (): Box[] => [...Array.from({ length: 17 }, (_, i): Box => [.44 * Math.sin(i * .52), -.14 * i, .08 * i, .36, .34, .32, i % 4 < 2 ? 'charcoal' : 'robeOchre']),
    [-.17, -.1, -.15, .7, .48, .54, 'goatHair'], [.3, .14, .38, .15, .14, .08, 'gold']];
export function bread(split = 0): Box[] {
    return [-1, 1].flatMap(s => spin([[-.54, 0, -.84, 1.08, .42, 1.68, 'gopher'], [-.54, .42, -.7, 1.08, .25, 1.4, 'logEnd'],
        [-.22, .67, -.52, .16, .06, 1.04, 'wool'], [.16, .67, -.52, .16, .06, 1.04, 'wool']], s * (.55 + split), 0));
}

// Breakers stand outside the working water on the near side.
export function sea(rough: boolean): Box[] {
    const b: Box[] = [], r = rng(27);
    for (let i = 0; i < 120; i++) {
        const [x, z] = at(106 * r() - 53, 127 * r() - 70);
        if (Math.abs(x) < 24 && Math.abs(z) < 14 || !rough && (z < -16 || x < -26)) continue;
        const h = (.4 + r() * 1.1) * (rough ? 1 : .18);
        for (let j = -3; j <= 3; j++) {
            const y = h * (1 - .23 * Math.abs(j));
            b.push([x + j, 0, z - j, 1.36, y, 1.36, 'robeBlue']);
            if (Math.abs(j) < 2) b.push([x + j, y, z - j, 1.18, .13, .78, 'wool']);
        }
    }
    return b;
}
export function havens(): Box[] {
    const l = new Wild();
    l.hills(-65, 65, -82, 24, (u, v) => {
        const [x, z] = at(u, v);
        return Math.max(-z - 21, -x - 32) * .4 + Math.cos(u / 5) * 1.9;
    }, { cell: 2.6, keys: ['camel', 'ashlar', 'acacia', 'acacia@1'], rock: 'stoneL' });
    for (let x = -26; x <= 16; x += 5) l.elah(x, -29, .66, l.top(x, -29));
    return l.boxes;
}
// A sandbar at the bow and a shallow arc of beach beyond it. No particular bay is identified.
export function bay(grounded: boolean): Box[] {
    const b: Box[] = [], r = rng(28);
    for (let z = -60; z < 60; z += 2) {
        const edge = 28 - Math.min(22, .013 * z * z) + 1.2 * r();
        b.push([edge, 0, z, 55, .66, 2, 'ashlar'], [edge - 1, 0, z, 1, .16, 2, 'wool'],
            [edge + 9, .66, z, 48, 1 + r() * 1.2, 2, 'camel']);
        if (Math.abs(z) > 10) {
            const h = 1 + r() * 1.5 + Math.abs(z) / 13;
            for (let j = 0; j < 10; j++) {
                const x = edge + 3 + j * 2, top = h + r() * 1.4;
                b.push([x, .66, z, 2, top, 2, r() > .4 ? 'stoneL' : 'stone']);
                if (j > 0 && r() > .28) b.push([x, .66 + top, z, 2, .35, 2, r() > .5 ? 'acacia' : 'acacia@1']);
            }
        }
        if (grounded && Math.abs(z) < 8) {
            const x = 16 + r() + .28 * Math.abs(z);
            b.push([x, 0, z, 5.2 + r() * 2 - .57 * Math.abs(z), .3, 2, 'ashlar'], [x - .9, 0, z, .86, .17, 2, 'linen']);
        }
    }
    return b;
}
export function beach(): Box[] {
    const l = new Wild(), r = rng(44);
    l.hills(-60, 60, -70, -12, (u, v) => (-v - 14) * .29 + 2 * Math.sin(u / 5), { cell: 2.5, keys: ['acacia', 'camel', 'stoneL'], rock: 'stone' });
    for (let i = 0; i < 165; i++) {
        const [x, z] = at(r() * 72 - 36, r() * 32 - 16);
        // Keep the three bundles of firewood clear of grass in the foreground.
        if (Math.hypot(x, z) < 8 || (z > 0 && x > -5 && x < 12 && z < 12)) continue;
        if (i % 4) l.grass(x, z); else l.bush(x, z, .5 + r());
    }
    for (let i = 0; i < 95; i++) {
        const [x, z] = at(r() * 28 - 14, r() * 25 - 12);
        l.add([x, .01, z, r() * .52 + .1, .09, .32, i % 3 ? 'stoneL' : 'wool']);
    }
    for (let i = 0; i < 12; i++) l.add([1.7 * Math.cos(i * Math.PI / 6) - .36, 0, 1.7 * Math.sin(i * Math.PI / 6) - .36, .72, .46, .72, 'stone']);
    return l.add(...sticks(), [-.22, .36, -1.45, .47, .45, 3, 'charcoal']).boxes;
}
