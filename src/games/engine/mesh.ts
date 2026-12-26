import * as T from 'three';
import type { Box } from '../core/contracts.ts';
import { PALETTE } from './palette.ts';
import { rampOf, EXPLICIT_RAMPS, type RGB } from './look.ts';
export const CLASS = { ground: 1, architecture: 2, figure: 3, water: 4, flame: 5 } as const;
/** Opaque RGB class attachment (R class, G face flag, B lit-side shadow ratio); alpha is always one. */
export function material(texelClass: number, instanced = false) {
    return new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: instanced ? { USE_INSTANCING: 1 } : {}, uniforms: { kind: { value: texelClass } }, vertexShader: `
precision highp float;
in vec3 position; in vec3 color; in vec2 aux; in vec2 bond; in vec3 joint; uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
out vec3 vColor; out vec2 vAux; out vec2 vBond; out vec3 vJoint;
#ifdef USE_INSTANCING
in mat4 instanceMatrix;
#endif
void main(){vec4 local=vec4(position,1.);
#ifdef USE_INSTANCING
local=instanceMatrix*local;
#endif
vColor=color;vAux=aux;vBond=bond;vJoint=joint;gl_Position=projectionMatrix*modelViewMatrix*local;}`,
        fragmentShader: `precision highp float;
in vec3 vColor; in vec2 vAux; in vec2 vBond; in vec3 vJoint; uniform float kind;
layout(location=0) out vec4 colour; layout(location=1) out vec4 classification;
/* B4R4 item 4: aux.x is the face flag (0..15) plus 16 x the outline id of a cast figure (0 none, 1..31). The id rides in the class channel above
   the class (R = class + 8 x id), so the post pass can outline each figure by its own id. */
/* B4R4 item 5 (R3-P1-4): a dressed block (key name@m<n>) carries bond: on each of its faces 1 at the block's foot rising to 2 at its top (x) and 1
   at one end rising to 2 at the other (y); 0 on everything else. The course line is the one row of texels at the foot of the block, drawn only
   where a course is ${COURSE_MIN} texels high or more; the joint is the one column at its end, only where the block is ${JOINT_MIN} texels long or more and its course has its line (no joints without courses).
   Both are solid one-texel lines in one colour a face: the face's base tone one ramp step down (joint), whichever of the two tones the block has.
   B4R4 item 9: an upright board (key name@j<n>) carries the joint alone, no line at its foot: y runs from 3 to 4, and the joint is drawn where the
   board is ${BOARD_MIN} texels wide or more (boards side by side are told apart by their joints at every zoom the game uses). */
void main(){float a=floor(vAux.x+.5),id=floor(a/16.);vec3 c=vColor;
if(vBond.x>.5){float dv=abs(dFdy(vBond.x)),du=abs(dFdx(vBond.y));bool board=vBond.y>2.5;float u=vBond.y-(board?3.:1.);
 if(board?(du<=1./${BOARD_MIN}.&&u<du):(dv<=1./${COURSE_MIN}.&&(vBond.x-1.<dv||(du<=1./${JOINT_MIN}.&&u<du))))c=vJoint;}
colour=vec4(c,1.);classification=vec4((kind+8.*id)/255.,(a-16.*id)/255.,vAux.y,1.);}` });
}
const rampCache = new Map<string, RGB[]>();
/** `key` or `key@-1`: one ramp step darker (or lighter) than the face would take. */
/** B4R4 item 5: a course line is drawn where a course is at least this many texels high on screen, a vertical joint where a block is at least this many long. */
export const COURSE_MIN = 6, JOINT_MIN = 8, BOARD_MIN = 3;
/** Ids 1..15 take the bronze ink, 16..31 the gold ink (pixel.ts). */
export const OUTLINE_GOLD = 16, OUTLINE_MAX = 31;
/** `key#<id>` (B4R4 item 4): the outline id of a cast figure, 1 to 31. Every texel of the figure carries it; the post pass draws a solid one-texel
 *  line round each id's own silhouette, also where it stands before another id. */
export const outlineId = (key: string) => { const i = key.lastIndexOf('#'); return i < 0 ? 0 : Math.max(0, Math.min(OUTLINE_MAX, Number(key.slice(i + 1)) || 0)); };
export function rampFor(full: string): { ramp: RGB[]; shift: number; flat: boolean; axis?: [number, number]; plain?: boolean; open?: boolean; block?: boolean; board?: boolean } {
    const hash = full.lastIndexOf('#'), key = hash < 0 ? full : full.slice(0, hash);
    const [name, shift] = key.split('@');
    let r = rampCache.get(name!);
    if (!r) { r = EXPLICIT_RAMPS[name!] ?? rampOf(PALETTE[name!] ?? PALETTE.gopher!); rampCache.set(name!, r); }
    // `name@f<n>` or `name@f<n>:x,z`: cast metal. Both side faces take one tone, so a round part has no tone alternating along its edge;
    // with an axis the tone follows the angle of the true circle (see boxData).
    const m = shift && /^f(-?\d+)?(?::(-?[\d.]+),(-?[\d.]+))?$/.exec(shift);
    if (m) return { ramp: r, shift: Number(m[1] ?? 0), flat: true, axis: m[2] !== undefined ? [Number(m[2]), Number(m[3])] : undefined };
    // `name@c<n>` (B4R3 item 5): a cast figure that is not round (the oxen under the Sea). It keeps the three tones of a box (top, sun side,
    // other side) and takes the cast-metal flag, so the post pass draws no depth-edge line on it and lays no dithered shadow edge across it.
    // `name@co<n>` (B4R4 item 3): the same with no top face. A skirt round a taller box of the same key (a robe's hem step) is drawn open: where
    // its ledge would be, the eye meets the side of the box it surrounds, in that side's own tone. A ledge under a texel deep drew as a dotted line.
    const c = shift && /^c(o)?(-?\d+)?$/.exec(shift);
    if (c) return { ramp: r, shift: Number(c[2] ?? 0), flat: true, plain: true, open: !!c[1] };
    // `name@b<n>` (B4R4 item 4): a cast block. Its top is the lit step and both its sides are one tone (the base step moved by n): a silhouette with
    // a light back line. Unlike `@f` it never takes an axis, so it is not toned by angle.
    const blk = shift && /^b(-?\d+)?$/.exec(shift);
    if (blk) return { ramp: r, shift: Number(blk[1] ?? 0), flat: true };
    // `name@m<n>` (B4R4 item 5): a dressed block of masonry. An ordinary box in its tones (top, sun side, other side, moved by n); the first pass
    // draws its course line and its joint (see material()).
    const blockM = shift && /^m(-?\d+)?$/.exec(shift);
    if (blockM) return { ramp: r, shift: Number(blockM[1] ?? 0), flat: false, block: true };
    // `name@j<n>` (B4R4 item 9): an upright board among boards (the frame of the tabernacle): the same, with the joint only.
    const boardJ = shift && /^j(-?\d+)?$/.exec(shift);
    if (boardJ) return { ramp: r, shift: Number(boardJ[1] ?? 0), flat: false, block: true, board: true };
    return { ramp: r, shift: shift ? Number(shift) : 0, flat: false };
}
/** B4R1 P2-9: ground-like materials (sand, paving, ashlar, terrace soil, quarry stone) throw warm (.62,.55,.62) shadows on every face, chosen by material, not by ground versus box. */
export const WARM_GROUND = new Set(['ashlar', 'stone', 'stoneL', 'goat', 'tent', 'tentB', 'deck', 'deckB']);
export interface MeshData { pos: number[]; col: number[]; aux: number[]; /** only where any box is a dressed block (B4R4 item 5): two per vertex, and the line colour, three per vertex */ bond?: number[]; joint?: number[] }
const lum = (c: RGB) => c[0] * .3 + c[1] * .59 + c[2] * .11;
/** Camera-facing faces only. Top = ramp 3; the side facing the sun = ramp 2; the other = ramp 1 (LOOK-SPEC §2.1, §10-9). */
export function boxData(boxes: Box[], yaw = Math.PI / 4, out: MeshData = { pos: [], col: [], aux: [] }, dx = 0, dy = 0, dz = 0): MeshData {
    const cx = Math.sin(yaw), cz = Math.cos(yaw), sx = -Math.cos(yaw), sz = Math.sin(yaw);
    for (const [x0, y0, z0, w, h, d, key] of boxes) {
        const { ramp, shift, flat, axis, plain, open, block, board } = rampFor(key), X = x0 + dx, Y = y0 + dy, Z = z0 + dz, oid = outlineId(key) * 16;
        if (block && !out.bond) { out.bond = new Array(out.pos.length / 3 * 2).fill(0); out.joint = new Array(out.pos.length).fill(0); }
        let sector = 0;
        if (flat && axis) {
            const ux = X + w / 2 - axis[0], uz = Z + d / 2 - axis[1], len = Math.hypot(ux, uz) || 1, u = (ux * sx + uz * sz) / len;
            sector = u > .5 ? 1 : u < -.5 ? -1 : 0;
        }
        const faces: [number, number, number][] = [[0, 1, 0], [cx > 0 ? 1 : -1, 0, 0], [0, 0, cz > 0 ? 1 : -1]];
        for (const [nx, ny, nz] of faces) {
            if (open && ny > 0) continue;
            const top = ny > 0, lit = !top && nx * sx + nz * sz > 0;
            const step = flat && !plain ? Math.max(0, Math.min(4, top ? 3 /* B4R3 item 13 (R2-P2-8): any top face of a round part is one tone, the lit step. Toned by sector, the capital's top read as a disc with a wedge cut out */ : 2 + shift + sector)) : Math.max(0, Math.min(4, (top ? 3 : lit ? 2 : 1) + shift));
            const c = ramp[step]!, flag = (top ? 1 : lit ? 2 : 0) + (flat ? 4 : 0) + (WARM_GROUND.has(key.split('@')[0]!) ? 8 : 0) + oid, ratio = lit ? Math.min(1, lum(ramp[Math.max(0, step - 1)]!) / Math.max(.001, lum(c))) : 1;
            let q: number[][];
            if (top) q = [[X, Y + h, Z], [X, Y + h, Z + d], [X + w, Y + h, Z + d], [X + w, Y + h, Z]];
            else if (nx) { const x = nx > 0 ? X + w : X; q = [[x, Y, Z], [x, Y + h, Z], [x, Y + h, Z + d], [x, Y, Z + d]]; }
            else { const z = nz > 0 ? Z + d : Z; q = [[X, Y, z], [X + w, Y, z], [X + w, Y + h, z], [X, Y + h, z]]; }
            // B4R2 item 1: a face whose normal is -x or -z (any view but the default one) is wound the other way, or it is a back face and is culled:
            // turned a quarter, every wall lost one side and the Sea's flank showed only the end faces of its cells, a lattice with holes.
            for (const i of (nx < 0 || nz < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])) {
                out.pos.push(...q[i]!); out.col.push(...c); out.aux.push(flag, ratio);
                // a block's side faces: height above its foot and distance along the face, each from 1 to 2 (its top face carries none)
                // the line colour is the face's BASE tone one step down (a block one step up takes the same line as its neighbours)
                if (out.bond) { const v = q[i]!; out.bond.push(block && !top ? 1 + (v[1]! - Y) / h : 0, block && !top ? (board ? 3 : 1) + (nx ? (v[2]! - Z) / d : (v[0]! - X) / w) : 0); out.joint!.push(...(block ? ramp[Math.max(0, (lit ? 2 : 1) - 1)]! : c)); }
            }
        }
    }
    return out;
}
export function geometryOf(a: MeshData) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(a.pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(a.col, 3));
    g.setAttribute('aux', new T.Float32BufferAttribute(a.aux, 2));
    if (a.bond && a.joint && a.bond.length === a.pos.length / 3 * 2) { g.setAttribute('bond', new T.Float32BufferAttribute(a.bond, 2)); g.setAttribute('joint', new T.Float32BufferAttribute(a.joint, 3)); }
    g.computeBoundingSphere();
    return g;
}
export function boxGeometry(boxes: Box[], _figure = false, yaw = Math.PI / 4): T.BufferGeometry { return geometryOf(boxData(boxes, yaw)); }
const materials = new Map<number, T.RawShaderMaterial>();
export const sharedMaterial = (kind: number) => { if (!materials.has(kind)) materials.set(kind, material(kind)); return materials.get(kind)!; };
export function mesh(boxes: Box[], kind: number = CLASS.architecture, yaw = Math.PI / 4) { const m = new T.Mesh(boxGeometry(boxes, false, yaw), sharedMaterial(kind)); m.frustumCulled = false; return m; }
export function disposeTree(root: T.Object3D) { root.traverse(o => { if (o instanceof T.Mesh) o.geometry.dispose(); }); root.clear(); }
