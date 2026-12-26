import * as T from 'three';
import { PALETTE } from './palette.ts';
import { rampOf, EXPLICIT_RAMPS } from './look.ts';
import { material, CLASS, boxGeometry } from './mesh.ts';
import type { Box } from '../core/contracts.ts';
/** Call measured builders unchanged, with their default arguments, before passing their group here.
 * Flattens transforms and palette ramps; over-cap triangles are voxelised once on the 1/8-cubit grid.
 */
export function flat(root: T.Group, triCap: number, yaw = Math.PI / 4) {
    let triangles = 0;
    root.traverse(o => { if (o instanceof T.Mesh)
        triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3; });
    root.updateMatrixWorld(true);
    const positions: number[] = [], colours: number[] = [], aux: number[] = [], occupied = new Map<string, Box>();
    root.traverse(o => {
        if (!(o instanceof T.Mesh))
            return;
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(o.matrixWorld);
        geo.computeVertexNormals();
        const p = geo.getAttribute('position'), normal = geo.getAttribute('normal'), mat = Array.isArray(o.material) ? o.material[0] : o.material;
        const colour = (mat as T.MeshBasicMaterial).color ?? new T.Color(PALETTE.gopher);
        const distance = (hex: number) => { const c = new T.Color(hex); return (c.r - colour.r) ** 2 + (c.g - colour.g) ** 2 + (c.b - colour.b) ** 2; };
        const key = Object.keys(PALETTE).reduce((best, k) => distance(PALETTE[k]!) < distance(PALETTE[best]!) ? k : best, 'gopher');
        const ramp = EXPLICIT_RAMPS[key] ?? rampOf(PALETTE[key]!);
        for (let i = 0; i < p.count; i++) {
            positions.push(p.getX(i), p.getY(i), p.getZ(i));
            aux.push(normal.getY(i) > .5 ? 1 : 0, 1);
            colours.push(...ramp[normal.getY(i) > .5 ? 3 : -normal.getX(i) * Math.cos(yaw) + normal.getZ(i) * Math.sin(yaw) > 0 ? 2 : 1]!);
        }
        // Conservative triangle bounds, rather than centroid-only sampling which loses long thin parts.
        if (triangles > triCap)
            for (let i = 0; i < p.count; i += 3) {
                const box = new T.Box3();
                for (let v = 0; v < 3; v++)
                    box.expandByPoint(new T.Vector3().fromBufferAttribute(p, i + v));
                for (let x = Math.floor(box.min.x * 8); x <= Math.floor(box.max.x * 8); x++)
                    for (let y = Math.floor(box.min.y * 8); y <= Math.floor(box.max.y * 8); y++)
                        for (let z = Math.floor(box.min.z * 8); z <= Math.floor(box.max.z * 8); z++) {
                            if (occupied.size > 50000)
                                throw new Error('Builder voxel cap exceeded');
                            occupied.set(`${x},${y},${z}`, [x / 8, y / 8, z / 8, .125, .125, .125, key]);
                        }
            }
        geo.dispose();
    });
    let geometry: T.BufferGeometry;
    if (positions.length / 9 > triCap)
        geometry = boxGeometry([...occupied.values()]);
    else {
        geometry = new T.BufferGeometry();
        geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
        geometry.setAttribute('aux', new T.Float32BufferAttribute(aux, 2));
    }
    if (geometry.getAttribute('position').count / 3 > triCap) {
        geometry.dispose();
        throw new Error('Builder exceeds triangle cap after voxelisation');
    }
    return new T.Mesh(geometry, material(CLASS.architecture));
}
