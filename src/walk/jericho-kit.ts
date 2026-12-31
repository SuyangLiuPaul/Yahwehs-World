// Small builders for Jericho: a mesh that is written face by face with metres in its uv, and strips swept round the ring of the wall.
import * as THREE from 'three';
import { earthAttribute } from './jericho-surfaces.ts';
import { ring, ringAt } from './jericho-plan.ts';

export const rnd = (n: number, k = 0) => { let h = (n * 374761393 + k * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
type V = [number, number, number];

/** Faces with their own corners, a uv in metres and one tone a part. */
export class Faces {
  private p: number[] = []; private n: number[] = []; private u: number[] = []; private e: number[] = []; private ix: number[] = [];
  get empty() { return this.ix.length === 0; }
  tone = 0; soil = 0;
  private at(p: V, n: V, u: number, v: number) { this.p.push(...p); this.n.push(...n); this.u.push(u, v); this.e.push(this.tone, this.soil); return this.p.length / 3 - 1; }
  /** a → b → c → d against the clock as seen from outside */
  quad(a: V, b: V, c: V, d: V, uv: [number, number][], normals?: [V, V, V, V]) {
    const e1 = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const f = e1.cross(e2).normalize(), n: V = [f.x, f.y, f.z], q = [a, b, c, d].map((p, i) => this.at(p, normals?.[i] ?? n, uv[i]![0], uv[i]![1]));
    this.ix.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  /** A block standing on y0, turned by yaw about its middle, with its upright edges and its top edge worn round. */
  block(cx: number, y0: number, cz: number, w: number, h: number, d: number, yaw = 0, o: { r?: number; lean?: number; u?: number; v?: number; top?: boolean; bottom?: boolean } = {}) {
    const r = Math.min(o.r ?? 0.09, w * 0.3, d * 0.3, h * 0.45), cs = Math.cos(yaw), sn = Math.sin(yaw), lean = o.lean ?? 0, u0 = o.u ?? (cx * 0.7 + cz * 1.3), v0 = o.v ?? 0;
    const ringOf = (hw: number, hd: number, y: number): V[] => ([[-hw + r, -hd], [hw - r, -hd], [hw, -hd + r], [hw, hd - r], [hw - r, hd], [-hw + r, hd], [-hw, hd - r], [-hw, -hd + r]] as const)
      .map(([x, z]) => [cx + x * cs + z * sn, y, cz - x * sn + z * cs]);
    const a = ringOf(w / 2, d / 2, y0), b = ringOf(w / 2 - lean, d / 2 - lean, y0 + h - r), c = ringOf(w / 2 - lean - r * 0.8, d / 2 - lean - r * 0.8, y0 + h);
    let run = u0;
    const nr = r > 0.001;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, l = Math.hypot(a[j]![0] - a[i]![0], a[j]![2] - a[i]![2]);
      if (l > 1e-4) {
        this.quad(a[j]!, a[i]!, b[i]!, b[j]!, [[run + l, v0], [run, v0], [run, v0 + h - r], [run + l, v0 + h - r]]);
        if (nr && o.top !== false) this.quad(b[j]!, b[i]!, c[i]!, c[j]!, [[run + l, v0 + h - r], [run, v0 + h - r], [run, v0 + h], [run + l, v0 + h]]);
      }
      run += l;
    }
    const lid = (q: V[], up: boolean) => { const s = up ? 1 : -1, id = q.map((p) => this.at(p, [0, s, 0], p[0], p[2])); for (let i = 1; i < 7; i++) up ? this.ix.push(id[0]!, id[i + 1]!, id[i]!) : this.ix.push(id[0]!, id[i]!, id[i + 1]!); };
    if (o.top !== false) lid(nr ? c : b, true);
    if (o.bottom) lid(a, false);
  }
  /** A strip of quads between a list of cross-sections of equal length. */
  loft(rows: { p: V; u: number; v: number }[][], flip = false) {
    const N = rows[0]!.length, id: number[][] = [], first = this.p.length / 3;
    for (const row of rows) id.push(row.map((q) => this.at(q.p, [0, 1, 0], q.u, q.v)));
    const nrm = new Float64Array(rows.length * N * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), P = (i: number, v: THREE.Vector3) => v.set(this.p[i * 3]!, this.p[i * 3 + 1]!, this.p[i * 3 + 2]!), O = new THREE.Vector3();
    const tri = (a: number, b: number, c: number) => { if (flip) [b, c] = [c, b]; this.ix.push(a, b, c); P(a, O); P(b, A).sub(O); P(c, B).sub(O); A.cross(B); for (const i of [a, b, c]) { const o = (i - first) * 3; nrm[o] = nrm[o]! + A.x; nrm[o + 1] = nrm[o + 1]! + A.y; nrm[o + 2] = nrm[o + 2]! + A.z; } };
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < N; j++) { const a = id[i - 1]![j - 1]!, b = id[i - 1]![j]!, c = id[i]![j]!, d = id[i]![j - 1]!; tri(a, b, c); tri(a, c, d); }
    for (let i = 0; i < nrm.length / 3; i++) { A.set(nrm[i * 3]!, nrm[i * 3 + 1]!, nrm[i * 3 + 2]!).normalize(); this.n[(first + i) * 3] = A.x; this.n[(first + i) * 3 + 1] = A.y; this.n[(first + i) * 3 + 2] = A.z; }
  }
  build(material: THREE.Material, name: string): THREE.Mesh {
    const g = new THREE.BufferGeometry(), e = this.e;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.ix); earthAttribute(g, (i) => e[i * 2]!, (i) => e[i * 2 + 1]!);
    const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.noWear = true;
    return m;
  }
}

/** A wall's cross-section carried round the ring from s0 to s1. `section` gives points (inward metres, height), from the outer foot over the top to the inner foot. */
export function sweep(f: Faces, s0: number, s1: number, step: number, section: (s: number) => [number, number][], caps = true) {
  const n = Math.max(1, Math.ceil((s1 - s0) / step)), rows: { s: number; q: [number, number][] }[] = [];
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; rows.push({ s, q: section(s) }); }
  const K = rows[0]!.q.length;
  // each face of the section is its own strip, so its edges stay edges
  for (let j = 1; j < K; j++) {
    f.loft(rows.map(({ s, q }) => [j - 1, j].map((k) => {
      const [e, y] = q[k]!, a = ringAt(s, -e), flat = Math.abs(q[j]![1] - q[j - 1]![1]) < Math.abs(q[j]![0] - q[j - 1]![0]);
      return { p: [a.x, y, a.z] as V, u: s, v: flat ? e + 40 : y };
    })), false);
  }
  if (caps) for (const [row, end] of [[rows[0]!, true], [rows[n]!, false]] as const) {
    const p = ring(row.s), foot = Math.min(row.q[0]![1], row.q[K - 1]![1]);
    const V3 = (e: number, y: number): V => [p.x - p.nx * e, y, p.z - p.nz * e];
    for (let j = 1; j < K; j++) {
      const [e0, y0] = row.q[j - 1]!, [e1, y1] = row.q[j]!;
      if (Math.abs(e1 - e0) < 1e-3) continue;
      const q: [V, V, V, V] = end ? [V3(e0, foot), V3(e1, foot), V3(e1, y1), V3(e0, y0)] : [V3(e1, foot), V3(e0, foot), V3(e0, y0), V3(e1, y1)];
      f.quad(...q, end ? [[e0, foot], [e1, foot], [e1, y1], [e0, y0]] : [[e1, foot], [e0, foot], [e0, y0], [e1, y1]]);
    }
  }
}

/** One uneven field stone, a metre across. */
export function stoneForm(seed: number, square = 0.55, cut = 2): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1, cut, cut, cut).toNonIndexed(), p = g.attributes.position!, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const key = Math.round(v.x * cut + 9) * 361 + Math.round(v.y * cut + 9) * 19 + Math.round(v.z * cut + 9);
    const round = v.clone().normalize().multiplyScalar(0.62); v.lerp(round, 1 - square);
    v.multiplyScalar(1 + (rnd(seed, key) - 0.5) * 0.48 / cut); v.x += (rnd(seed, key + 500) - 0.5) * 0.10; v.y += (rnd(seed, key + 900) - 0.5) * 0.10;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // joined corners, soft shading over the face of the stone
  const n = new Map<string, THREE.Vector3>(), k = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), face: THREE.Vector3[] = [];
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const f = b.clone().cross(c); face.push(f); for (let j = 0; j < 3; j++) { const q = n.get(k(i + j)) ?? new THREE.Vector3(); q.add(f); n.set(k(i + j), q); } }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { a.copy(n.get(k(i))!).normalize().lerp(face[Math.floor(i / 3)]!.clone().normalize(), 0.35).normalize().toArray(out, i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return earthAttribute(g);
}

/** Copies of one form, cut into parts that stand together so that only what is seen is drawn. */
export function scatter(name: string, forms: THREE.BufferGeometry[], material: THREE.Material, list: { m: THREE.Matrix4; c: THREE.Color; cell: number }[], opts: { cast?: boolean } = {}): THREE.Group {
  const g = new THREE.Group(); g.name = name;
  const by = new Map<string, typeof list>();
  list.forEach((q, i) => { const k = `${q.cell}:${i % forms.length}`; const l = by.get(k); if (l) l.push(q); else by.set(k, [q]); });
  for (const [k, l] of by) {
    const mesh = new THREE.InstancedMesh(forms[Number(k.split(':')[1])]!, material, l.length); mesh.name = name;
    l.forEach((q, i) => { mesh.setMatrixAt(i, q.m); mesh.setColorAt(i, q.c); });
    mesh.castShadow = opts.cast !== false; mesh.receiveShadow = true; if (opts.cast === false) mesh.userData.noCast = true;
    mesh.userData.noLightmap = true; mesh.computeBoundingSphere(); g.add(mesh);
  }
  return g;
}
