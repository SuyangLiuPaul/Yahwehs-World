import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import { material, CLASS } from './mesh.ts';
/** One mark per whole cubit, longer at each tenth. Native-resolution labels stay in DOM. */
export function ruler(length: number, width: number, height: number) {
    const positions: number[] = [], colours: number[] = [];
    const line = (x: number, y: number, z: number, dx: number, dz: number) => { for (const [a, b] of [[0, 0], [dx, 0], [0, dz], [dx, 0], [dx, dz], [0, dz]]) {
        positions.push(x + a!, y, z + b!);
        colours.push(.91, .75, .35);
    } };
    for (let i = 0; i <= Math.min(400, length); i++)
        line(-length / 2 + i, .04, width / 2 + 3, .25, i % 10 === 0 ? 3 : 1.5);
    for (let i = 0; i <= Math.min(400, width); i++)
        line(length / 2 + 3, .04, -width / 2 + i, i % 10 === 0 ? 3 : 1.5, .25);
    for (let i = 0; i <= Math.min(400, height); i++)
        line(length / 2 + 3, i, width / 2 + 3, i % 10 === 0 ? 3 : 1.5, .35);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new Float32BufferAttribute(colours, 3));
    return new Mesh(g, material(CLASS.architecture));
}
