import type { Box } from '../../core/contracts.ts';
// B4R3 item 11 (R2-P2-4): the gold furniture under the metal rule. Each piece is a few plain boxes in three flat steps of one gold, every key a
// cast figure (`@c<n>`, engine/mesh.ts): no speckle, no dither, no dotted edge. They replace the 1/8-cubit voxel shells of the walk's models,
// which drew as lumps at the game's zooms. Measures the text gives are kept exactly; what it does not give is marked "ours".
//   ark      2.5 x 1.5 x 1.5 (Exod 25:10), the cover 2.5 x 1.5 (25:17), two cherubim on its ends, wings spread upward (25:18-20; no form given: ours),
//            two poles in rings at the feet (25:12-15)
//   table    2 x 1 x 1.5 (Exod 25:23), a rim, two poles, the bread in two rows (Lev 24:6)
//   incense  1 x 1 x 2 with horns (Exod 30:2), a moulding, two poles
//   lampstand a shaft and six branches, three to a side, seven lamps (Exod 25:31-37). No measure is given: 3 cubits high and wide here (ours).
const G = 'gold@c0', LO = 'gold@c-1', HI = 'gold@c1';
/** A carrying pole is drawn about one texel thick (a thinner box is a dotted line); `texel` is the size of a screen texel in the model's cubits. */
const pole = (texel: number) => Math.max(.12, Math.min(.3, texel * 1.25));

export function arkBoxes(texel = .125): Box[] {
    const p = pole(texel);
    const b: Box[] = [
        [-1.25, .12, -.75, 2.5, 1.26, 1.5, G],          // the chest
        [-1.25, 0, -.75, 2.5, .12, 1.5, LO],            // its foot
        [-1.3, 1.38, -.8, 2.6, .12, 1.6, HI],           // the moulding of gold round it (25:11)
        [-1.25, 1.5, -.75, 2.5, .12, 1.5, HI],          // the cover (25:17): the chest and its cover make the 1.5 and a little
    ];
    for (const z of [-.78 - p, .78]) b.push([-2.13, .14, z, 4.26, p, p, LO]);   // the poles
    for (const s of [-1, 1]) {
        const x = (a: number, w: number) => s > 0 ? a : -a - w;
        b.push([x(.85, .4), 1.62, -.3, .4, .42, .6, G]);                        // a cherub at the end of the cover, facing the other
        b.push([x(.92, .26), 2.04, -.13, .26, .22, .26, HI]);                   // its head
        b.push([x(.45, .42), 2.02, -.3, .42, .12, .6, LO]);                     // its wing spread upward and inward, in two steps
        b.push([x(.12, .36), 2.14, -.3, .36, .12, .6, LO]);
    }
    return b;
}
export function tableBoxes(texel = .125): Box[] {
    const p = pole(texel);
    const b: Box[] = [[-1, 1.32, -.5, 2, .18, 1, G], [-1.04, 1.44, -.54, 2.08, .1, 1.08, HI], [-.92, 1.14, -.42, 1.84, .18, .84, LO]];   // the top, its rim, the frame under it
    for (const x of [-1, .8]) for (const z of [-.5, .3]) b.push([x, 0, z, .2, 1.14, .2, LO]);                                     // four legs
    for (const z of [-.54 - p, .54]) b.push([-1.63, 1.16, z, 3.26, p, p, LO]);                                                     // the poles
    for (const z of [-.36, .06]) b.push([-.7, 1.54, z, 1.4, .22, .3, 'wool']);                                                     // the bread, two rows
    return b;
}
export function incenseBoxes(texel = .125): Box[] {
    const p = pole(texel);
    const b: Box[] = [[-.5, 0, -.5, 1, 1.84, 1, G], [-.56, 1.7, -.56, 1.12, .16, 1.12, HI], [-.5, 1.84, -.5, 1, .16, 1, LO]];   // the body, its moulding, the top
    for (const x of [-.5, .32]) for (const z of [-.5, .32]) b.push([x, 2, z, .18, .13, .18, HI]);                              // four horns
    for (const z of [-.54 - p, .54]) b.push([-1.3, 1.5, z, 2.6, p, p, LO]);                                                     // the poles
    return b;
}
/** Where the lamps stand along the lampstand's width, and the height of their flames' feet (the tabernacle scene lights seven). */
export const LAMP_X = [-1.41, -.94, -.47, 0, .47, .94, 1.41] as const, LAMP_TOP = 3;
/** The lampstand. `texel` is the size of a screen texel in the model's cubits: its shaft and branches are drawn about one texel thick, so they are
 *  clean lines when near and still solid when far. When seven lamps would run together (under a texel between them) it shows five, then three. */
export function lampstandBoxes(texel = .125): Box[] {
    const t = Math.max(.14, Math.min(.5, texel * 1.3)), gap = (pitch: number) => pitch - t >= texel * 1.5 - 1e-9;   // a texel and a half of air between neighbouring branches
    const lamps = gap(.47) ? [...LAMP_X] : gap(.7) ? [-1.4, -.7, 0, .7, 1.4] : [-1.25, 0, 1.25], pairs = (lamps.length - 1) / 2, top = LAMP_TOP - .15;
    const b: Box[] = [[-.6, 0, -.35, 1.2, .2, .7, LO], [-.35, .2, -.22, .7, .16, .44, LO], [-t / 2, .36, -t / 2, t, top - .36, t, G]];   // the base, in two steps, and the shaft
    for (let k = 1; k <= pairs; k++) {
        const x = lamps[pairs + k]!, y = 2.25 - (k - 1) * (1.2 / Math.max(1, pairs - 1 || 1)) * (pairs > 1 ? 1 : 0) - (pairs === 1 ? .6 : 0);   // the outer pair branches lowest
        b.push([-x - t / 2, y, -t / 2, 2 * x + t, t, t, G]);                                         // the pair's bar across the shaft
        for (const s of [-1, 1]) b.push([s * x - t / 2, y + t, -t / 2, t, top - y - t, t, G]);     // and its two uprights
    }
    for (const x of lamps) b.push([x - Math.max(t, .2) / 2, top, -Math.max(t, .2) / 2, Math.max(t, .2), .15, Math.max(t, .2), HI]);   // a lamp at each tip
    return b;
}
