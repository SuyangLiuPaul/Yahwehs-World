import { Group, InstancedMesh, Matrix4 } from 'three';
import type { PartDef } from '../core/contracts.ts';
import { boxGeometry, material, CLASS, mesh } from './mesh.ts';
/** Builder names resolve through an explicit game-owned registry, never dynamic evaluation. */
export class Parts {
    private definitions = new Map<string, PartDef>();
    constructor(parts: PartDef[], private builders: Record<string, () => Group> = {}) { for (const p of parts)
        this.definitions.set(p.id, p); }
    make(id: string) { const p = this.definitions.get(id); if (!p)
        throw new Error(`Unknown part: ${id}`); if (p.boxes)
        return mesh(p.boxes); const builder = this.builders[p.builder]; if (!builder)
        throw new Error(`Unknown builder: ${p.builder}`); return builder(); }
    repeat(id: string, transforms: Matrix4[]) {
        const p = this.definitions.get(id);
        if (!p?.boxes || !p.instanced)
            throw new Error(`Part is not instanced: ${id}`);
        const out = new InstancedMesh(boxGeometry(p.boxes), material(CLASS.architecture, true), transforms.length);
        transforms.forEach((m, i) => out.setMatrixAt(i, m));
        out.instanceMatrix.needsUpdate = true;
        return out;
    }
}
