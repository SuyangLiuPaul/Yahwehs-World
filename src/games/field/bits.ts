import { at } from './land.ts';
import { Wild, sized, spin } from './wild.ts';
/** Small things that fill the near ground, each at its own place in the picture: [kind, right, near, size]. */
export type Bit = ['stone' | 'bush' | 'grass' | 'log' | 'thorn' | 'shell', number, number, number?];
export const bits = (l: Wild, list: Bit[]) => { for (const [k, u, v, s = 1] of list) { const [x, z] = at(u, v);
    if (k === 'grass') l.grass(x, z).grass(x + .8, z - .5); else if (k === 'bush') l.bush(x, z, s);
    else l.add(...spin(sized(k === 'stone' ? [[-1.2, 0, -.8, 2.4, 1, 1.6, 'stone'], [-.4, 1, -.5, 1.2, .6, 1, 'stoneL']] : k === 'log' ? [[-2.4, 0, -.4, 4.8, .7, .8, 'log@1'], [.8, .5, -.2, .5, 1.2, .5, 'log'], [-1.4, .1, .3, .4, .4, 1.4, 'log@1']]
        : k === 'thorn' ? [[-1, 0, -.1, .22, 1.3, .22, 'acacia'], [-.2, 0, .3, .22, 1.7, .22, 'acacia@1'], [.6, 0, -.3, .22, 1.2, .22, 'acacia'], [-1.3, 1, -.4, 2.4, .3, .3, 'acacia@1'], [-.5, .6, -.8, .3, .3, 1.8, 'acacia']] : [[-.3, 0, -.2, .6, .2, .4, 'wool'], [.7, 0, .5, .4, .16, .3, 'swine@1'], [-1, 0, .9, .36, .16, .36, 'linen']], s), x, z)); } };
