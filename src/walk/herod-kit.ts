// The parts Herod's temple is put together from: its stone, its gold, its columns, and a builder that keeps the drawn box, the solid a
// walker meets and the floor he stands on in one call. Everything here is made in code, in cubits.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { batchStatic, bevelBox } from './craft.ts';
import { masonryMaterial } from './jerusalem-masonry.ts';
import { altarMaterial } from './herod-surfaces.ts';
import { plasterMaterial, timberMaterial } from './jerusalem-surfaces.ts';
import { castBronze, libraryMaterial } from './library/materials.ts';

export function herodMaterials(cubit: number) {
  const c = () => cubit;
  const gold = (name: string, rough: [number, number], tile = 0.9) =>
    libraryMaterial('gold-hammered', { tile, color: '#e0ad4c', metalness: 1, roughness: rough, normalScale: 0.5, name });
  return {
    // The great drafted stones of the retaining walls: courses of a metre and more, blocks up to five metres long.
    rampart: masonryMaterial({ kind: 'sawn', color: '#d9c8a4', course: 2.5, drafted: true, len: [4.5, 11], groundY: -70, wallH: 96, roughness: 0.84 }, c),
    court: masonryMaterial({ kind: 'sawn', color: '#dfd0b0', course: 1.9, drafted: true, len: [3, 6.4], groundY: 2.8, wallH: 30, roughness: 0.8 }, c),
    // The house itself: paler and finer than anything round it.
    white: masonryMaterial({ kind: 'sawn', color: '#efe7d6', course: 2.4, len: [5, 10], groundY: 6, wallH: 108, roughness: 0.62 }, c),
    // Columns, mouldings, steps: long pieces, a joint only now and then.
    dressed: masonryMaterial({ kind: 'sawn', color: '#e8dcc3', course: 5.2, len: [40, 60], groundY: -100, wallH: 300, roughness: 0.7 }, c),
    step: masonryMaterial({ kind: 'sawn', color: '#d8c9a9', course: 40, len: [4, 9], groundY: -100, wallH: 200, roughness: 0.82 }, c),
    paving: masonryMaterial({ kind: 'sawn', color: '#cdbd9b', course: 3.3, len: [3.2, 7], groundY: -100, wallH: 300, roughness: 0.86 }, c),
    pavingFine: masonryMaterial({ kind: 'sawn', color: '#dccfb3', course: 2.2, len: [2.2, 4.4], groundY: -100, wallH: 300, roughness: 0.74 }, c),
    roof: plasterMaterial('#cbbd9e', c),
    plaster: plasterMaterial('#eee8da', c),
    altar: altarMaterial(),
    cedar: timberMaterial('#8a5a38', c),
    cedarDark: timberMaterial('#6d4529', c),
    gold: gold('Herod gold', [0.3, 0.46]),
    goldIn: gold('Interior gold', [0.34, 0.5], 0.7),
    bronze: castBronze({ tile: 1.6, name: 'Gate bronze', patina: 0.25 }),
    basin: castBronze({ tile: 1.1, name: 'Laver bronze', patina: 0.4 }),
    rock: plasterMaterial('#b3a586', c, true),
    dark: new THREE.MeshStandardMaterial({ color: '#2a241d', roughness: 1, metalness: 0, name: 'Openings' }),
    ash: new THREE.MeshStandardMaterial({ color: '#4a423b', roughness: 1, metalness: 0, name: 'Ash' }),
    wood: libraryMaterial('weathered-timber', { tile: 1, albedo: '#8c7355', roughness: [0.75, 0.92], name: 'Cut wood' }),
  };
}
export type HerodMaterials = ReturnType<typeof herodMaterials>;

/** One batch of the building: drawn boxes gathered by material, so each part of the Mount is culled on its own. */
export class Part {
  readonly group = new THREE.Group();
  constructor(name: string, private readonly b: Works) { this.group.name = name; }
  /** Drawn only. Corner to corner, cubits. */
  draw(mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, bevel = 0): THREE.Mesh {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    const m = bevel > 0 ? bevelBox(w, h, d, mat, bevel) : new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.group.add(m);
    return m;
  }
  /** Drawn, and solid to a walker. */
  wall(mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, bevel = 0): THREE.Mesh {
    this.b.solid(x0, y0, z0, x1, y1, z1);
    return this.draw(mat, x0, y0, z0, x1, y1, z1, bevel);
  }
  /** Drawn, and a floor. */
  floor(mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): THREE.Mesh {
    this.b.stand(x0, y0, z0, x1, y1, z1);
    const m = this.draw(mat, x0, y0, z0, x1, y1, z1);
    return m;
  }
  /** Solid only: nothing drawn. */
  solidOnly(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void { this.b.solid(x0, y0, z0, x1, y1, z1); }
  add(mesh: THREE.Mesh, x: number, y: number, z: number): THREE.Mesh { mesh.position.set(x, y, z); this.group.add(mesh); return mesh; }
  /** A turned shape: [radius, height] from the foot up. */
  turned(mat: THREE.Material, profile: [number, number][], x: number, y: number, z: number, seg = 18): THREE.Mesh {
    return this.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), mat), x, y, z);
  }
  /** A moulded cornice along a wall's top edge: three steps out from the face. `out` is the way it leans. */
  cornice(mat: THREE.Material, axis: 'x' | 'z', a: number, b: number, face: number, out: 1 | -1, y: number, size = 1): void {
    [[0.35, 0.55], [0.75, 0.5], [1.2, 0.6]].reduce((up, [reach, tall]) => {
      const f = face + out * reach! * size;
      if (axis === 'x') this.draw(mat, a, y + up, face - out * 0.2, b, y + up + tall! * size, f); else this.draw(mat, face - out * 0.2, y + up, a, f, y + up + tall! * size, b);
      return up + tall! * size;
    }, 0);
  }
  seal(): THREE.Group { batchStatic(this.group); return this.group; }
}

export class Works {
  readonly solids: THREE.Box3[] = [];
  readonly floors: THREE.Box3[] = [];
  readonly parts: Part[] = [];
  part(name: string): Part { const p = new Part(name, this); this.parts.push(p); return p; }
  solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void { this.solids.push(box(x0, y0, z0, x1, y1, z1)); }
  stand(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void { this.floors.push(box(x0, y0, z0, x1, y1, z1)); }
  /** The highest floor at a point, or null where there is none. */
  top(x: number, z: number): number | null {
    let y: number | null = null;
    for (const f of this.floors) if (x >= f.min.x && x <= f.max.x && z >= f.min.z && z <= f.max.z && (y === null || f.max.y > y)) y = f.max.y;
    return y;
  }
}
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  new THREE.Box3(new THREE.Vector3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), new THREE.Vector3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)));

// ── columns ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** A Corinthian column of height h and lower radius r: Attic base, a shaft that swells a little, a bell with two rows of leaves, corner
 *  scrolls and a slab. Josephus names the order for the south portico (Antiquities 15.414); the detail is ours. */
export function columnGeometry(h: number, r: number, light: boolean, order: 'corinthian' | 'plain' = 'corinthian'): THREE.BufferGeometry {
  const seg = light ? 10 : 18, parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { g.translate(x, y, z); parts.push(g.index ? g.toNonIndexed() : g); };
  put(new THREE.BoxGeometry(r * 2.7, r * 0.42, r * 2.7), 0, r * 0.21, 0);
  const base = r * 0.42, capH = order === 'corinthian' ? r * 2.3 : r * 0.95, neck = h - capH;
  const p: [number, number][] = [[r * 1.3, base], [r * 1.37, base + r * 0.14], [r * 1.3, base + r * 0.28], [r * 1.12, base + r * 0.34], [r * 1.08, base + r * 0.46], [r * 1.2, base + r * 0.54],
    [r * 1.2, base + r * 0.66], [r * 1.03, base + r * 0.74], [r, base + r * 0.95], [r * 0.995, base + (neck - base) * 0.35], [r * 0.93, base + (neck - base) * 0.72], [r * 0.86, neck - r * 0.2], [r * 0.95, neck - r * 0.14], [r * 0.95, neck]];
  put(new THREE.LatheGeometry((light ? p.filter((_, i) => ![0, 3, 5, 7, 12].includes(i)) : p).map(([x, y]) => new THREE.Vector2(x, y)), seg));
  if (order === 'plain') {
    put(new THREE.LatheGeometry([[r * 0.86, neck], [r * 1.0, neck + r * 0.2], [r * 1.24, neck + r * 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), seg));
    put(new THREE.BoxGeometry(r * 2.6, r * 0.45, r * 2.6), 0, h - r * 0.225, 0);
  } else {
    put(new THREE.LatheGeometry([[r * 0.84, neck], [r * 0.88, neck + capH * 0.4], [r * 1.05, neck + capH * 0.72], [r * 1.3, neck + capH * 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), seg));
    const leaf = (tall: number, wide: number, out: number, from: number, angle: number) => {
      const g = new THREE.BoxGeometry(wide, tall, r * 0.1, 1, light ? 1 : 3, 1), v = g.attributes.position!;
      for (let i = 0; i < v.count; i++) {
        const t = v.getY(i) / tall + 0.5;
        v.setXYZ(i, v.getX(i) * (1 - 0.55 * t * t), v.getY(i) - (t > 0.9 ? tall * 0.06 : 0), v.getZ(i) + out * t * t);
      }
      g.computeVertexNormals(); g.translate(0, from + tall / 2, r * 0.9); g.rotateY(angle); parts.push(g.toNonIndexed());
    };
    for (let i = 0; i < 8; i++) {
      leaf(capH * 0.44, r * 0.62, r * 0.34, neck, (i / 8) * Math.PI * 2);
      if (!light) leaf(capH * 0.68, r * 0.56, r * 0.42, neck, ((i + 0.5) / 8) * Math.PI * 2);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * Math.PI / 2, g = new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 0.2, light ? 6 : 10);
      g.rotateX(Math.PI / 2); g.rotateY(a + Math.PI / 2); put(g, Math.sin(a) * r * 1.55, h - capH * 0.27, Math.cos(a) * r * 1.55);
    }
    put(new THREE.BoxGeometry(r * 2.75, capH * 0.12, r * 2.75), 0, h - capH * 0.06, 0);
  }
  for (const g of parts) for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
  return mergeGeometries(parts)!;
}

/** Rows of one column, drawn together. Runs longer than `span` cubits are cut, so what is behind the eye is not drawn. */
export function colonnade(w: Works, parent: THREE.Object3D, name: string, mat: THREE.Material, light: boolean, h: number, r: number, spots: [number, number, number][],
  opts: { solid?: boolean; order?: 'corinthian' | 'plain'; span?: number } = {}): number {
  const geo = columnGeometry(h, r, light, opts.order), span = opts.span ?? 110, cells = new Map<string, [number, number, number][]>();
  for (const s of spots) { const k = `${Math.floor(s[0] / span)}:${Math.floor(s[2] / span)}`; cells.set(k, [...(cells.get(k) ?? []), s]); }
  for (const cell of cells.values()) {
    const m = new THREE.InstancedMesh(geo, mat, cell.length); m.name = `Columns · ${name}`;
    cell.forEach(([x, y, z], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z)));
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m);
  }
  if (opts.solid !== false) for (const [x, y, z] of spots) w.solid(x - r * 1.2, y, z - r * 1.2, x + r * 1.2, y + h, z + r * 1.2);
  return spots.length;
}

/** The same small shape many times, cut into cells like the columns. */
export function many(parent: THREE.Object3D, name: string, geo: THREE.BufferGeometry, mat: THREE.Material, at: THREE.Matrix4[], cast = true): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(geo, mat, at.length); m.name = name;
  at.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m); return m;
}
export const boxes = (list: [number, number, number, number, number, number, number?][]): THREE.BufferGeometry => mergeGeometries(list.map(([x, y, z, w, h, d, turn]) => {
  const g = new THREE.BoxGeometry(w, h, d); if (turn) g.rotateX(turn); return g.translate(x, y, z).toNonIndexed();
}))!;
export const at = (x: number, y: number, z: number, turn = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(s, s, s));

// ── gates ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface Gate {
  /** the way the passage runs, and where its two faces stand along it */
  axis: 'x' | 'z'; from: number; to: number;
  /** middle of the opening across the passage, its width and height, the sill */
  at: number; w: number; h: number; y: number;
  /** half width and top of the gate house */
  half: number; top: number;
  leaf: THREE.Material; stone: THREE.Material; trim: THREE.Material; plate: THREE.Material;
  /** no leaves drawn, and which faces carry mouldings (1 the higher end, -1 the lower) */
  open?: boolean; faces?: (1 | -1)[];
}
/** A gate house: two piers and what lies over them, a stepped frame round the opening, the leaves folded back against the reveals. */
export function gateway(p: Part, g: Gate): void {
  const flip = g.axis === 'z';
  const draw = (solid: boolean, m: THREE.Material, u0: number, y0: number, v0: number, u1: number, y1: number, v1: number, bevel = 0) => {
    const a: [THREE.Material, number, number, number, number, number, number, number] = flip ? [m, v0, y0, u0, v1, y1, u1, bevel] : [m, u0, y0, v0, u1, y1, v1, bevel];
    if (solid) p.wall(...a); else p.draw(...a);
  };
  const { from, to, at: c, w, h, y, half, top } = g;
  for (const s of [-1, 1]) draw(true, g.stone, from, y, c + s * w / 2, to, top, c + s * half);
  draw(true, g.stone, from, y + h, c - w / 2, to, top, c + w / 2);
  for (const f of g.faces ?? [-1, 1]) {
    const face = f > 0 ? to : from;
    [[0, 1.0, 0.75], [1.0, 1.9, 0.5], [1.9, 2.6, 0.28]].forEach(([a, b, reach]) => {
      const out = face + f * reach!;
      for (const s of [-1, 1]) draw(false, g.trim, face - f * 0.1, y, c + s * (w / 2 + a!), out, y + h + b!, c + s * (w / 2 + b!));
      draw(false, g.trim, face - f * 0.1, y + h + a!, c - w / 2 - a!, out, y + h + b!, c + w / 2 + a!);
    });
    // A plated panel over the door, set in a frame, under the gate house's own cornice.
    const lo = y + h + 3.6, hi = Math.min(top - 3.4, lo + 4.4);
    if (hi - lo > 1.2) {
      draw(false, g.trim, face, lo - 0.5, c - half + 1.4, face + f * 0.35, hi + 0.5, c + half - 1.4);
      const n = Math.max(3, Math.round((half * 2 - 4) / 2.4)), step = (half * 2 - 4) / n;
      for (let i = 0; i < n; i++) draw(false, g.plate, face + f * 0.2, lo, c - half + 2 + i * step + 0.12, face + f * 0.55, hi, c - half + 2 + (i + 1) * step - 0.12, 0.1);
    }
    if (flip) p.cornice(g.trim, 'x', c - half - 0.9, c + half + 0.9, face, f, top - 1.7); else p.cornice(g.trim, 'z', c - half - 0.9, c + half + 0.9, face, f, top - 1.7);
  }
  if (g.open) return;
  const mid = (from + to) / 2, long = Math.min(w / 2 - 0.1, (to - from) * 0.92);
  for (const s of [-1, 1]) {
    const v = c + s * (w / 2 - 0.02), inner = v - s * 0.5;
    draw(true, g.leaf, mid - long / 2, y + 0.1, inner, mid + long / 2, y + h - 0.3, v);
    // raised panels, two across, on the side a visitor passes
    const rows = Math.max(3, Math.round(h / 3.2)), tall = (h - 1) / rows;
    for (let r = 0; r < rows; r++) for (const side of [0, 1]) {
      const u0 = mid - long / 2 + 0.28 + side * (long / 2), u1 = u0 + long / 2 - 0.56;
      draw(false, g.leaf, u0, y + 0.5 + r * tall + 0.16, inner, u1, y + 0.5 + (r + 1) * tall - 0.16, inner - s * 0.14, 0.05);
    }
  }
}
