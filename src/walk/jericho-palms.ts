// The date palms of the city of palm trees (Deut 34:3). Built in code: a ringed trunk with the stubs of old leaves, forty-odd arching
// fronds in three tiers, each a folded pair of blades cut from a small drawn picture of leaflets, and the dry skirt below. Metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture } from './library/materials.ts';
import { rnd } from './jericho-kit.ts';

export interface PalmSpot { x: number; y: number; z: number; scale: number; seed: number }

const frondPicture = (dry: boolean) => canvasTexture(512, (c, s) => {
  c.clearRect(0, 0, s, s);
  // one side of a frond: the rib runs up the left edge, the leaflets stand off it. Broad enough to live through the smaller mips.
  for (let i = 0; i < 44; i++) {
    const t = i / 43, y = s * (0.97 - t * 0.93), l = s * (0.34 + 0.62 * Math.sin(Math.PI * (0.10 + t * 0.80))) * (1 - 0.8 * t ** 5) * (0.88 + 0.16 * rnd(i, dry ? 5 : 3)), up = s * (0.07 + 0.16 * t);
    const v = (rnd(i, 9) - 0.5) * 12;
    c.fillStyle = dry ? `hsl(${36 + v * 0.4},${17 + v * 0.5}%,${40 + v}%)` : `hsl(${78 + v},${17 + v * 0.5}%,${34 + v * 0.8}%)`;
    c.beginPath(); c.moveTo(0, y + 3.0); c.quadraticCurveTo(l * 0.5, y - up * 0.30 + 3.6, l, y - up); c.quadraticCurveTo(l * 0.5, y - up * 0.62 - 1.4, 0, y - 2.2); c.fill();
  }
  c.fillStyle = dry ? '#7a6a50' : '#8d8a62'; c.fillRect(0, s * 0.02, 7, s * 0.98);
});

/** One frond along +z from the origin: `rise` the angle it leaves the crown at, `sag` how far it bends down. */
function frond(len: number, rise: number, sag: number, seg: number, width: number, turn: number): THREE.BufferGeometry {
  const p: number[] = [], uv: number[] = [], ix: number[] = [];
  let y = 0, z = 0.12, a = rise;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, w = width * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, t + 0.25))), fold = 0.42 - 0.2 * t, tw = turn * t;
    for (const side of [-1, 0, 1]) { const x = side * w, d = Math.abs(side) * w * fold; p.push(x * Math.cos(tw), y + d * Math.cos(a) + x * Math.sin(tw), z - d * Math.sin(a)); uv.push(side === 0 ? 0.004 : 0.98, 0.02 + 0.96 * t); }
    if (i < seg) { const b = i * 3; for (const k of [0, 1]) ix.push(b + k, b + k + 1, b + k + 3, b + k + 1, b + k + 4, b + k + 3); }
    y += Math.sin(a) * len / seg; z += Math.cos(a) * len / seg; a -= sag / seg * (0.55 + 0.9 * t);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  // crowns shade as a mass: bend the normals toward the sky
  const n = g.attributes.normal!, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.y < 0) v.negate(); v.y += 0.7; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

function form(seed: number, phone: boolean) {
  const h = 8.4 + 3.6 * rnd(seed, 1), bend = (rnd(seed, 2) - 0.5) * 1.5, seg = phone ? 4 : 7, sides = phone ? 7 : 11, rings = phone ? 14 : 44;
  const at = (t: number) => new THREE.Vector3(bend * t * t, h * t, 0.35 * bend * Math.sin(t * 2.4));
  // trunk: each old leaf leaves a lip, so the outline steps
  const p: number[] = [], ix: number[] = [], col: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, c = at(t), lip = phone ? 1 : i % 2 ? 1.09 : 0.94, r = (0.23 - 0.05 * t + 0.16 * Math.exp(-t * 26) + 0.09 * Math.exp(-(1 - t) * 14)) * lip;
    for (let k = 0; k <= sides; k++) { const a = (k + (i % 4) * 0.25) / sides * Math.PI * 2, q = r * (1 + 0.10 * (rnd(seed + i * 31 + (k % sides), 4) - 0.5)); p.push(c.x + Math.cos(a) * q, c.y, c.z + Math.sin(a) * q); const v = 0.72 + 0.4 * rnd(i * 17 + (k % sides), 6); col.push(v, v * 0.97, v * 0.92); }
    if (i < rings) for (let k = 0; k < sides; k++) { const b = i * (sides + 1) + k; ix.push(b, b + sides + 1, b + 1, b + 1, b + sides + 1, b + sides + 2); }
  }
  const trunk = new THREE.BufferGeometry(); trunk.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); trunk.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); trunk.setIndex(ix); trunk.computeVertexNormals();
  const top = at(1), green: THREE.BufferGeometry[] = [], dry: THREE.BufferGeometry[] = [];
  const n = phone ? 26 : 62;
  for (let i = 0; i < n; i++) {
    const tier = i / n, a = i * 2.39996 + rnd(seed + i, 11) * 0.3, len = (3.7 + 0.8 * rnd(seed + i, 12)) * (0.72 + 0.28 * Math.min(1, tier * 2.2));
    const g = frond(len, 1.42 - 1.75 * tier + (rnd(seed + i, 13) - 0.5) * 0.2, 1.05 + 0.55 * tier, seg, phone ? 0.56 : 0.46, (rnd(seed + i, 14) - 0.5) * 0.9);
    g.rotateY(a); g.translate(top.x, top.y + 0.12 - 0.25 * tier, top.z); green.push(g);
  }
  for (let i = 0; i < (phone ? 5 : 11); i++) { const g = frond(1.5 + 0.9 * rnd(seed + i, 15), -0.85 - 0.5 * rnd(seed + i, 16), 0.5, phone ? 2 : 4, 0.34, 0.5); g.rotateY(i * 2.39996 + 1); g.translate(top.x, top.y - 0.35, top.z); dry.push(g); }
  return { trunk, green: mergeGeometries(green)!, dry: mergeGeometries(dry)! };
}

export function buildPalms(spots: PalmSpot[], phone: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = 'Date palms (illustrative; Deut 34:3)';
  const leaf = new THREE.MeshStandardMaterial({ name: 'Palm frond', map: frondPicture(false), alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.72 });
  leaf.defines = { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.30' };
  const straw = new THREE.MeshStandardMaterial({ name: 'Dry palm frond', map: frondPicture(true), alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.95 });
  const bark = new THREE.MeshStandardMaterial({ name: 'Palm trunk', color: '#7d6950', vertexColors: true, roughness: 0.96 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const forms = [11, 23, 37, 51].map((s) => form(s, phone));
  // parts of 90 m, so a camera draws only the groves it sees
  const by = new Map<string, PalmSpot[]>(); for (const s of spots) { const k = `${s.seed % forms.length}:${Math.floor(s.x / 90)}:${Math.floor(s.z / 90)}`, l = by.get(k); if (l) l.push(s); else by.set(k, [s]); }
  for (const [k, l] of by) {
    const f = forms[Number(k.split(':')[0])]!;
    for (const [geo, mat] of [[f.trunk, bark], [f.green, leaf], [f.dry, straw]] as const) {
      const m = new THREE.InstancedMesh(geo, mat, l.length); m.name = 'Date palms';
      l.forEach((s, i) => { Q.setFromAxisAngle(Y, rnd(s.seed, 31) * 6.283); M.compose(P.set(s.x, s.y - 0.12, s.z), Q, S.set(s.scale, s.scale * (0.9 + 0.25 * rnd(s.seed, 33)), s.scale)); m.setMatrixAt(i, M); const v = 0.86 + 0.3 * rnd(s.seed, 32); m.setColorAt(i, C.setRGB(v * (0.96 + 0.1 * rnd(s.seed, 34)), v, v * 0.94)); });
      m.castShadow = m.receiveShadow = true; m.userData.noLightmap = true; m.userData.noWear = true; m.computeBoundingSphere(); g.add(m);
    }
  }
  return g;
}
