// Ramp, shadow-tint and edge rules adapted from pixel-plays (c) AmirMushich, MIT — https://github.com/amirmushichge/pixel-plays
// Full MIT notice: public/games/THIRD-PARTY-NOTICES.txt. No audio copied.
export type RGB = [number, number, number];
export const COOL: RGB = [46 / 255, 38 / 255, 84 / 255], WARM: RGB = [1, 232 / 255, 180 / 255];
export const SHADOW: RGB = [.54, .52, .72];
export const SILHOUETTE: RGB = [.68, .66, .76], LOWER_RIGHT: RGB = [.74, .72, .82], INK: RGB = [.34, .32, .40];
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const NIGHT: RGB = [.46, .52, .78];
export const SUN_ELEVATION = 28;
export function rampOf(hex: number): RGB[] {
    const c: RGB = [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
    return [[.40, .34], [.62, .18], [.84, .05], [1, 0], [1.10, .22]].map(([scale, mix], i) => c.map((n, k) => Math.min(1, n * scale! * (1 - mix!) + (i === 4 ? WARM : COOL)[k]! * mix!)) as RGB);
}
/** B4 P1-11: bronze is one material everywhere. Steps are shadow, low (the side away from the sun), base (the sun side), lit (tops) and
 *  glint (the 1-texel warm rim only). Every other key still derives its five steps from one hex with rampOf. */
export const EXPLICIT_RAMPS: Record<string, RGB[]> = {
    linen: rampOf(0xe8e0cf),
    /* B4R4 item 9 (R3-P2-2): the linen seen from inside the tent. Its two faces are these two tones and no other: #d9d2c2 toward the light (step 3),
       #c4bdae away from it (step 2); keyed linenIn@c1 (cast: the tent's own shade does not fall on it again, which made both walls one grey). */
    linenIn: ['#4d4853', '#7e7978', '#c4bdae', '#d9d2c2', '#fff3d9'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB),
    bronze: ['#6e3f1c', '#8f5526', '#b0732f', '#d99a48', '#f0c878'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB),
};
export function edgeColour(c: RGB, kind: 'silhouette' | 'upper-left' | 'lower-right'): RGB {
    return c.map((n, k) => kind === 'upper-left' ? n * .7 + WARM[k]! * .3 : n * (kind === 'silhouette' ? SILHOUETTE : LOWER_RIGHT)[k]!) as RGB;
}
export const hexRGB = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
/** Backdrop and ground materials per game (LOOK-SPEC §2.1, §2.3). Day then night. */
export interface Look {
    sky: string[]; skyN: string[]; plain: string[]; plainN: string[];
    hillFar: string; hillNear: string; line: string; mat: number; /* 0 grass 1 sand 2 paving */ margin: number;
}
export const SKY = ['#86c2ea', '#a2d2ee', '#bfe1ef', '#dcedde', '#f5e9c4'], SKY_N = ['#081a30', '#0c2440', '#143252', '#27425f', '#4d5068'];
/** B4 P2-3: the dark plain is each game's light plain multiplied by (.34, .42, .62), tuft specks and path included, so it reads as the
 *  same land in the evening, not as a sea. */
export const NIGHT_PLAIN: RGB = [.34, .42, .62];
export const darkPlain = (bands: string[]) => bands.map(h => '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(h.slice(i, i + 2), 16) * NIGHT_PLAIN[k]!).toString(16).padStart(2, '0')).join(''));
/** Sand, paving and terrace soil go moonlit blue-grey at night, not mauve. */
export const NIGHT_WARM_GROUND: RGB = [.38, .48, .82];
export const LOOKS: Record<string, Look> = {
    ark: { sky: SKY, skyN: SKY_N, plain: ['#d6e2a4', '#c9da96', '#bdd28a', '#b3cb80'], plainN: darkPlain(['#d6e2a4', '#c9da96', '#bdd28a', '#b3cb80']), hillFar: '#a8c7c4', hillNear: '#8fb98a', line: '#5f9a52', mat: 0, margin: 48 },
    tabernacle: { sky: SKY, skyN: SKY_N, plain: ['#f2e2bb', '#ecd9ad', '#e8d4a8', '#e3cf9f'], plainN: darkPlain(['#f2e2bb', '#ecd9ad', '#e8d4a8', '#e3cf9f']), hillFar: '#d9b9a0', hillNear: '#c99a78', line: '#b08a68', mat: 1, margin: 28 },
    temple: { sky: SKY, skyN: SKY_N, plain: ['#ebdfbb', '#e3d6b0', '#dfd0a4', '#d9c99c'], plainN: darkPlain(['#ebdfbb', '#e3d6b0', '#dfd0a4', '#d9c99c']), hillFar: '#cfc3a0', hillNear: '#a9b184', line: '#5f9a52', mat: 2, margin: 32 },
};
export const NIGHT_HILL = { far: '#2b4560', near: '#254055', line: '#1c3447' };
