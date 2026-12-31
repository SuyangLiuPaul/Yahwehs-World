import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildCherub } from './cherub.ts';

// A running chain of chased leaves just inside the bead. The two ridges meet at each tip.
function chasing(w: number, h: number, C: number) {
  const x = w / 2 - 0.065 * C, y = h / 2 - 0.065 * C, r = 0.1 * C, q = Math.PI / 2;
  const path = new THREE.Path();
  path.moveTo(x, 0); path.lineTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, q);
  path.absarc(r - x, y - r, r, q, 2 * q);
  path.absarc(r - x, r - y, r, 2 * q, 3 * q);
  path.absarc(x - r, r - y, r, 3 * q, 4 * q);
  path.closePath();
  // Eight sections per leaf, a whole number of leaves on each half of the circuit.
  const n = 16 * Math.round(path.getLength() / (0.3 * C));
  const p: number[] = [], ix: number[] = [];
  for (let i = 0; i < n; i++) {
    const at = path.getPoint(i / n), t = path.getTangent(i / n);
    const s = Math.sin(Math.PI * (i % 8) / 8), d = 0.004 + 0.018 * s;
    const point = (u: number, z: number) => p.push(at.x - t.y * u * C, at.y + t.x * u * C, z * C);
    point(-d - 0.011, -0.001); point(-d, 0.009); point(0, 0.009 - 0.018 * s);
    point(d, 0.009); point(d + 0.011, -0.001);
    for (let j = 0; j < 4; j++) {
      const a = i * 5 + j, b = ((i + 1) % n) * 5 + j;
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setIndex(ix); geo.computeVertexNormals();
  return geo;
}

/** Builds the Ark of the Covenant (2.5 × 1.5 × 1.5 cubits) with its mercy seat, carrying poles and two golden cherubim (Exod 25:10-20). */
export function buildArkChest(C: number): THREE.Group {
  const L = 2.5 * C;
  const W = 1.5 * C;
  const H = 1.5 * C;
  const g = new THREE.Group();

  const gold = new THREE.MeshStandardMaterial({
    color: 0xecb943,
    metalness: 0.88,
    roughness: 0.22,
  });
  const crownGold = new THREE.MeshStandardMaterial({
    color: 0xf7cf65,
    metalness: 0.92,
    roughness: 0.16,
  });

  // Parts are tagged so a walk can give each its finish: userData.arkPart = 'body' | 'recess' | 'crown' | 'pole'.
  // Everything is gold over acacia (Exod 25:11); the carving is code, not a texture: a plinth, corner stiles, raised rails
  // round recessed panels on all four faces, a bead and cove crown (the zer, 25:11) all round the lid's edge, a bead
  // round the mercy seat, ring mounts, and poles with collars and turned finials. Rounded edges catch the light.
  const part = (m: THREE.Mesh, tag: string) => { m.userData.arkPart = tag; g.add(m); return m; };
  const rbox = (w: number, h: number, d: number, r: number, mat: THREE.Material, tag: string, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)), mat);
    m.position.set(x, y, z); return part(m, tag);
  };
  const beadRing = (w: number, d: number, r: number, y: number, mat: THREE.Material, tag: string, n = 6) => {
    // a rounded-rectangle path with a round bead swept along it
    const pts: THREE.Vector3[] = [];
    const cr = Math.min(w, d) * 0.12;
    const corner = (cx: number, cz: number, a0: number) => { for (let k = 0; k <= n; k++) { const a = a0 + (k / n) * Math.PI / 2; pts.push(new THREE.Vector3(cx + Math.cos(a) * cr, y, cz + Math.sin(a) * cr)); } };
    corner(w / 2 - cr, d / 2 - cr, 0); corner(-w / 2 + cr, d / 2 - cr, Math.PI / 2); corner(-w / 2 + cr, -d / 2 + cr, Math.PI); corner(w / 2 - cr, -d / 2 + cr, Math.PI * 1.5);
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05);
    return part(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, r, 8, true), mat), tag);
  };

  const legH = 0.07 * C;
  const bodyH = H - legH - 0.1 * C;
  const bodyY = legH + bodyH * 0.5;
  // plinth and feet
  rbox(L + 0.03 * C, 0.05 * C, W + 0.03 * C, 0.012 * C, crownGold, 'crown', 0, legH + 0.025 * C, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(0.17 * C, legH, 0.17 * C, 0.02 * C, crownGold, 'crown', sx * (L * 0.5 - 0.1 * C), legH * 0.5, sz * (W * 0.5 - 0.1 * C));
  // the body, a little inside the rails so every panel sits back
  const inset = 0.02 * C;
  rbox(L - inset * 2, bodyH, W - inset * 2, 0.012 * C, gold, 'recess', 0, bodyY, 0);
  // corner stiles
  const stile = 0.1 * C;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(stile, bodyH, stile, 0.02 * C, crownGold, 'crown', sx * (L / 2 - stile / 2), bodyY, sz * (W / 2 - stile / 2));
  // raised rails round a recessed panel, on the long faces and the ends
  const rail = 0.05 * C, rd = 0.03 * C;
  const frame = (faceW: number, face: 'z' | 'x', sign: number) => {
    const off = (face === 'z' ? W : L) / 2 - rd / 2 + 0.004 * C;
    const iw = faceW - stile * 2, ih = bodyH;
    const at = (u: number, v: number, w: number, h: number) => {
      const dims: [number, number, number] = face === 'z' ? [w, h, rd] : [rd, h, w];
      const pos: [number, number, number] = face === 'z' ? [u, bodyY + v, sign * off] : [sign * off, bodyY + v, u];
      rbox(dims[0], dims[1], dims[2], 0.01 * C, face === 'z' ? crownGold : crownGold, 'crown', ...pos);
    };
    at(0, ih / 2 - rail / 2, iw, rail); at(0, -ih / 2 + rail / 2, iw, rail);
    at(-iw / 2 + rail / 2, 0, rail, ih - rail * 2); at(iw / 2 - rail / 2, 0, rail, ih - rail * 2);
    // an inner bead line, finer than the rails
    const bw = iw - rail * 2 - 0.03 * C, bh = ih - rail * 2 - 0.03 * C;
    const fine = 0.014 * C, fd = 0.016 * C;
    const fat = (u: number, v: number, w: number, h: number) => {
      const dims: [number, number, number] = face === 'z' ? [w, h, fd] : [fd, h, w];
      const pos: [number, number, number] = face === 'z' ? [u, bodyY + v, sign * ((W / 2) - fd / 2 - 0.004 * C)] : [sign * ((L / 2) - fd / 2 - 0.004 * C), bodyY + v, u];
      rbox(dims[0], dims[1], dims[2], 0.005 * C, crownGold, 'crown', ...pos);
    };
    fat(0, bh / 2, bw, fine); fat(0, -bh / 2, bw, fine); fat(-bw / 2, 0, fine, bh); fat(bw / 2, 0, fine, bh);
    const border = part(new THREE.Mesh(chasing(bw, bh, C), crownGold), 'crown');
    border.rotation.y = face === 'x' ? sign * Math.PI / 2 : sign < 0 ? Math.PI : 0;
    border.position.y = bodyY;
    border.translateZ((face === 'z' ? W : L) / 2 - inset);
  };
  for (const sg of [-1, 1]) { frame(L, 'z', sg); frame(W, 'x', sg); }

  // the zer: a golden crown round the top, bead over cove over fillet (Exod 25:11)
  const topY = legH + bodyH;
  rbox(L + 0.02 * C, 0.03 * C, W + 0.02 * C, 0.008 * C, crownGold, 'crown', 0, topY + 0.015 * C, 0);
  rbox(L - 0.01 * C, 0.025 * C, W - 0.01 * C, 0.008 * C, gold, 'recess', 0, topY + 0.043 * C, 0);       // the cove, set back
  rbox(L + 0.07 * C, 0.032 * C, W + 0.07 * C, 0.012 * C, crownGold, 'crown', 0, topY + 0.072 * C, 0);   // the overhanging fillet
  beadRing(L + 0.08 * C, W + 0.08 * C, 0.016 * C, topY + 0.095 * C, crownGold, 'crown');
  // the lid: the mercy seat, a plate with its own bead
  const lidY = topY + 0.1 * C + 0.02 * C;
  rbox(L + 0.02 * C, 0.04 * C, W + 0.02 * C, 0.01 * C, gold, 'body', 0, lidY, 0);
  beadRing(L + 0.01 * C, W + 0.01 * C, 0.012 * C, lidY + 0.022 * C, crownGold, 'crown');

  // Four gold rings with mounts at the four feet, and two carrying poles through them (Exod 25:12-15)
  const ringGeo = new THREE.TorusGeometry(0.07 * C, 0.02 * C, 10, 24);
  const poleY = legH + 0.12 * C;
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const ring = new THREE.Mesh(ringGeo, crownGold);
      ring.rotation.y = Math.PI / 2; ring.userData.arkPart = 'crown';
      ring.position.set(sx * (L * 0.5 - 0.12 * C), poleY, sz * (W * 0.5 + 0.045 * C));
      g.add(ring);
      rbox(0.06 * C, 0.1 * C, 0.04 * C, 0.01 * C, crownGold, 'crown', sx * (L * 0.5 - 0.12 * C), poleY + 0.02 * C, sz * (W * 0.5 + 0.012 * C));
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * C, 0.036 * C, L * 1.62, 16), gold);
    pole.rotation.z = Math.PI / 2; pole.position.set(0, poleY, sz * (W * 0.5 + 0.045 * C));
    part(pole, 'pole');
    for (const sx of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.047 * C, 0.047 * C, 0.035 * C, 16), crownGold);
      collar.rotation.z = Math.PI / 2; collar.position.set(sx * L * 0.81, poleY, sz * (W * 0.5 + 0.045 * C)); part(collar, 'crown');
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05 * C, 14, 10), crownGold);
      knob.position.set(sx * (L * 0.81 + 0.03 * C), poleY, sz * (W * 0.5 + 0.045 * C)); part(knob, 'crown');
    }
  }
  const lidTop = lidY + 0.02 * C;

  // Two golden Cherubim facing each other across the Mercy Seat (Exod 25:18-20)
  for (const sx of [-1, 1]) {
    const cherub = buildCherub(C * 0.88, crownGold);
    cherub.position.set(sx * L * 0.34, lidTop + 0.005 * C, 0);
    cherub.rotation.y = sx > 0 ? Math.PI : 0;
    cherub.userData.shimmer = sx > 0 ? 1 : 2;
    g.add(cherub);
  }

  return g;
}
