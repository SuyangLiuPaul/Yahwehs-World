import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Trees of the Jerusalem hills (walks spec §2.6): species, not lollipops. Olive (6–8 m, grey-green, a twisted,
// split trunk and a broad, broken crown), fig (low, spreading, large dark leaves), pomegranate (small, dense),
// date palm (King's Garden only), and dry thorn scrub. Built in code from deterministic shapes — trunks as swept
// tubes, crowns as clusters of displaced lobes so the silhouette is ragged and the light breaks up inside it — and
// drawn instanced, three variants per species. Foliage saturation ≤ 45 % (HSV). Zero bytes.
//
// Units: metres; the caller scales the group (Nehemiah and the palace build in cubits: scale = 1 / cubit).

export type Species = 'olive' | 'fig' | 'pomegranate' | 'palm' | 'thorn';
export interface TreeSpot { x: number; y: number; z: number; species: Species; scale?: number; seed: number }

const ni = (g: THREE.BufferGeometry): THREE.BufferGeometry => (g.index ? g.toNonIndexed() : g);

const rnd = (n: number, k: number): number => {
  let h = (n * 374761393 + k * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** Phone tier: crowns from 20-triangle lobes instead of 80 (set before building). */
let LOBE_DETAIL = 1;

function lobe(r: number, seed: number, flat = 0.7): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, LOBE_DETAIL);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.78 + rnd(seed + Math.round(x * 37 + y * 53 + z * 71), 1) * 0.42;
    p.setXYZ(i, x * n, y * n * flat, z * n);
  }
  g.computeVertexNormals();
  return ni(g);
}

function trunkCurve(pts: [number, number, number][], r0: number, r1: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const g = new THREE.TubeGeometry(curve, 10, 1, 7, false);
  // taper
  const p = g.attributes.position!;
  const segs = 11, radial = 8;
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / radial);
    const t = ring / (segs - 1);
    const c = curve.getPoint(Math.min(1, t));
    const r = r0 + (r1 - r0) * t;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r);
  }
  g.computeVertexNormals();
  return ni(g);
}

interface Variant { trunk: THREE.BufferGeometry; crown: THREE.BufferGeometry }

function oliveVariant(seed: number): Variant {
  const r = (k: number) => rnd(seed, k);
  const lean = (r(1) - 0.5) * 0.5;
  const trunks: THREE.BufferGeometry[] = [];
  // Old olives split into two or three twisted stems from a broad bole.
  const stems = 2 + Math.floor(r(2) * 2);
  for (let s = 0; s < stems; s++) {
    const a = (s / stems) * Math.PI * 2 + r(3 + s);
    const ox = Math.cos(a) * 0.25, oz = Math.sin(a) * 0.25;
    trunks.push(trunkCurve([[0, 0, 0], [ox * 1.2 + lean * 0.3, 0.9, oz * 1.2], [ox * 2.4 + lean, 1.9, oz * 2.0 + 0.2], [ox * 3.4 + lean, 2.8, oz * 3.0]], 0.3, 0.1));
  }
  const crowns: THREE.BufferGeometry[] = [];
  const nL = 7 + Math.floor(r(9) * 4);
  for (let i = 0; i < nL; i++) {
    const a = r(10 + i) * Math.PI * 2, d = 0.6 + r(30 + i) * 1.9;
    const l = lobe(0.95 + r(50 + i) * 0.7, seed * 31 + i, 0.62);
    l.translate(Math.cos(a) * d + lean, 3.0 + r(70 + i) * 1.6 - d * 0.2, Math.sin(a) * d);
    crowns.push(l);
  }
  return { trunk: mergeGeometries(trunks)!, crown: mergeGeometries(crowns)! };
}

function figVariant(seed: number): Variant {
  const r = (k: number) => rnd(seed, k);
  const trunks: THREE.BufferGeometry[] = [];
  for (let s = 0; s < 4; s++) {
    const a = (s / 4) * Math.PI * 2 + r(s);
    trunks.push(trunkCurve([[0, 0, 0], [Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5], [Math.cos(a) * 1.4, 1.6, Math.sin(a) * 1.4]], 0.14, 0.06));
  }
  const crowns: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = r(10 + i) * Math.PI * 2, d = 0.5 + r(20 + i) * 1.6;
    const l = lobe(0.85 + r(40 + i) * 0.5, seed * 17 + i, 0.6);
    l.translate(Math.cos(a) * d, 2.0 + r(60 + i) * 0.8, Math.sin(a) * d);
    crowns.push(l);
  }
  return { trunk: mergeGeometries(trunks)!, crown: mergeGeometries(crowns)! };
}

function pomegranateVariant(seed: number): Variant {
  const r = (k: number) => rnd(seed, k);
  const trunk = trunkCurve([[0, 0, 0], [0.1, 0.6, 0], [0.05, 1.2, 0.1]], 0.08, 0.04);
  const crowns: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = r(10 + i) * Math.PI * 2, d = 0.2 + r(20 + i) * 0.7;
    const l = lobe(0.55 + r(40 + i) * 0.3, seed * 13 + i, 0.85);
    l.translate(Math.cos(a) * d, 1.5 + r(60 + i) * 0.9, Math.sin(a) * d);
    crowns.push(l);
  }
  return { trunk, crown: mergeGeometries(crowns)! };
}

function palmVariant(seed: number): Variant {
  const r = (k: number) => rnd(seed, k);
  const h = 8 + r(1) * 4;
  const bend = (r(2) - 0.5) * 1.2;
  const trunk = trunkCurve([[0, 0, 0], [bend * 0.2, h * 0.35, 0], [bend * 0.6, h * 0.7, 0.1], [bend, h, 0.2]], 0.22, 0.17);
  const fronds: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + r(10 + i) * 0.3;
    const g = new THREE.PlaneGeometry(0.6, 3.4, 1, 6);
    const p = g.attributes.position!;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k) + 1.7;
      p.setXYZ(k, p.getX(k) * (1 - y / 3.6), y, -0.05 * y * y);
    }
    g.rotateX(-0.9 - r(30 + i) * 0.6);
    g.rotateY(a);
    g.translate(bend, h, 0.2);
    fronds.push(ni(g));
  }
  const crown = mergeGeometries(fronds)!;
  crown.computeVertexNormals();
  return { trunk, crown };
}

function thornVariant(seed: number): Variant {
  const r = (k: number) => rnd(seed, k);
  const crowns: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const l = lobe(0.35 + r(i) * 0.25, seed * 7 + i, 0.55);
    l.translate((r(10 + i) - 0.5) * 0.8, 0.25, (r(20 + i) - 0.5) * 0.8);
    crowns.push(l);
  }
  return { trunk: ni(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 4).translate(0, 0.15, 0)), crown: mergeGeometries(crowns)! };
}

const BUILD: Record<Species, (s: number) => Variant> = { olive: oliveVariant, fig: figVariant, pomegranate: pomegranateVariant, palm: palmVariant, thorn: thornVariant };
const CROWN: Record<Species, string> = { olive: '#7c8264', fig: '#5f7046', pomegranate: '#62704a', palm: '#6f7752', thorn: '#9a8a62' };
const BARK: Record<Species, string> = { olive: '#6e6355', fig: '#8e8676', pomegranate: '#6a5a48', palm: '#7a6a54', thorn: '#5a4a3a' };

/** Instanced trees; returns a group in metres. One draw per species-variant-part. */
export function buildTrees(spots: TreeSpot[], opts: { phone?: boolean; castShadow?: boolean } = {}): THREE.Group {
  LOBE_DETAIL = opts.phone ? 0 : 1;
  const group = new THREE.Group();
  group.name = 'Trees (illustrative)';
  const bySpecies = new Map<Species, TreeSpot[]>();
  for (const s of spots) { if (!bySpecies.has(s.species)) bySpecies.set(s.species, []); bySpecies.get(s.species)!.push(s); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const col = new THREE.Color();
  for (const [sp, list] of bySpecies) {
    const variants = [0, 1, 2].map((k) => BUILD[sp](k * 101 + sp.length * 7));
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: sp !== 'palm', side: sp === 'palm' ? THREE.DoubleSide : THREE.FrontSide });
    const barkMat = new THREE.MeshStandardMaterial({ color: BARK[sp], roughness: 0.95 });
    variants.forEach((vt, k) => {
      const mine = list.filter((s) => s.seed % 3 === k);
      if (!mine.length) return;
      const crown = new THREE.InstancedMesh(vt.crown, crownMat, mine.length);
      const trunk = new THREE.InstancedMesh(vt.trunk, barkMat, mine.length);
      mine.forEach((s, i) => {
        const scl = (s.scale ?? 1) * (0.85 + rnd(s.seed, 5) * 0.3);
        q.setFromAxisAngle(v.set(0, 1, 0), rnd(s.seed, 6) * Math.PI * 2);
        m4.compose(v.set(s.x, s.y - 0.15, s.z), q, sc.set(scl, scl, scl));
        crown.setMatrixAt(i, m4); trunk.setMatrixAt(i, m4);
        col.set(CROWN[sp]).multiplyScalar(0.88 + rnd(s.seed, 7) * 0.22);
        crown.setColorAt(i, col);
      });
      for (const mesh of [crown, trunk]) {
        mesh.castShadow = opts.castShadow ?? true;
        mesh.receiveShadow = true;
        mesh.userData.dynamic = true;
        group.add(mesh);
      }
    });
  }
  return group;
}
