// Trees as forms, not lollipops (walks spec §2.6): a trunk with its main limbs and a canopy of alpha-tested leaf cards
// in clumps, with outward-bent normals so the canopy shades as a volume, 30 % back-light transmission and a slow sway.
// Three generic broadleaf forms (round, tall, spreading) — the ark's woodland is unnamed on purpose (the pre-flood flora
// is unknown and the label says illustrative). Leaf texture and geometry are generated at load (zero shipped bytes).
// Far trees are a two-quad cross impostor rendered at load from the same tree, so near and far are one hand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Stage } from '../render/stage.ts';
import { libraryMaterial } from './materials.ts';

export type TreeForm = 'round' | 'tall' | 'spreading';
export interface TreeSpot { x: number; z: number; form: TreeForm; scale: number; yaw: number }

function seeded(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function leafTexture(): THREE.CanvasTexture {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const r = seeded(7);
  for (let i = 0; i < 150; i++) {
    const x = s * (0.12 + r() * 0.76), y = s * (0.12 + r() * 0.76);
    const dx = x - s / 2, dy = y - s / 2;
    if (dx * dx + dy * dy > (s * 0.42) ** 2) continue;
    // foliage HSV saturation ≤ 45 %: muted olive-greens with a few yellowed leaves
    const l = 22 + r() * 22, h = 75 + r() * 25, sat = 22 + r() * 18;
    ctx.fillStyle = `hsl(${h}, ${sat}%, ${l}%)`;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r() * Math.PI * 2);
    ctx.beginPath(); ctx.ellipse(0, 0, 9 + r() * 6, 4 + r() * 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const FORMS: Record<TreeForm, { h: number; r: number; crown: [number, number, number]; at: number; clumps: number }> = {
  round: { h: 4.2, r: 0.26, crown: [3.4, 2.9, 3.4], at: 6.4, clumps: 16 },
  tall: { h: 6.5, r: 0.24, crown: [2.3, 4.6, 2.3], at: 8.4, clumps: 16 },
  spreading: { h: 3.4, r: 0.32, crown: [4.8, 2.2, 4.8], at: 5.2, clumps: 18 },
};

function treeGeometry(form: TreeForm): { wood: THREE.BufferGeometry; leaves: THREE.BufferGeometry } {
  const f = FORMS[form];
  const r = seeded(form.length * 97 + 3);
  const parts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(f.r * 0.62, f.r, f.h + 0.6, 8, 4);
  const tp = trunk.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i) + (f.h + 0.6) / 2; tp.setX(i, tp.getX(i) + Math.sin(y * 0.7) * 0.12); tp.setY(i, y); }
  parts.push(trunk);
  const limbs: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + r() * 0.6, tilt = 0.5 + r() * 0.35, len = f.crown[0] * (0.55 + r() * 0.3);
    const b = new THREE.CylinderGeometry(f.r * 0.25, f.r * 0.45, len, 6);
    b.translate(0, len / 2, 0);
    b.rotateZ(tilt); b.rotateY(a);
    const y0 = f.h * (0.82 + r() * 0.15);
    b.translate(0, y0, 0);
    parts.push(b);
    limbs.push(new THREE.Vector3(Math.cos(a) * Math.sin(tilt) * len, y0 + Math.cos(tilt) * len, -Math.sin(a) * Math.sin(tilt) * len));
  }
  const wood = mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p))!;
  wood.computeVertexNormals();

  // canopy: clumps on the crown ellipsoid, each a few crossed leaf cards; normals bent outward from the crown centre
  const centre = new THREE.Vector3(0, f.at, 0);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], sway: number[] = [];
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < f.clumps; k++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rr = 0.55 + 0.45 * Math.cbrt(r());
    const dir = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(th), u * 0.8, Math.sqrt(1 - u * u) * Math.sin(th));
    const c = centre.clone().add(new THREE.Vector3(dir.x * f.crown[0], dir.y * f.crown[1], dir.z * f.crown[2]).multiplyScalar(rr));
    const size = 1.5 + r() * 0.9;
    for (let j = 0; j < 5; j++) {
      e.set(r() * Math.PI, r() * Math.PI, r() * Math.PI); q.setFromEuler(e);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a! * size / 2, b! * size / 2, 0).applyQuaternion(q).add(c));
      const tri = [0, 1, 2, 0, 2, 3];
      for (const t of tri) {
        const p = corners[t]!;
        pos.push(p.x, p.y, p.z);
        const n = p.clone().sub(centre).normalize();
        nor.push(n.x, n.y, n.z);
        uv.push([0, 1, 1, 0][t]!, [0, 0, 1, 1][t]!);
        sway.push(Math.min(1, p.clone().sub(centre).length() / f.crown[0]));
      }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  leaves.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  leaves.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  return { wood, leaves };
}

export interface WoodlandOptions {
  spots: TreeSpot[];
  ground: (x: number, z: number) => number;
  /** trees nearer than this to `near` take the full model; the rest the impostor */
  fullWithin: (x: number, z: number) => boolean;
  leafColor?: THREE.ColorRepresentation;
}

export function buildWoodland(stage: Stage, o: WoodlandOptions) {
  const group = new THREE.Group(); group.name = 'Woodland (illustrative forms)';
  const leafTex = leafTexture();
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, color: o.leafColor ?? 0xffffff, name: 'Leaves' });
  leafMat.defines = { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.3', USE_SWAY: '', SWAY_AMP: '0.03', SWAY_PHASE: '0.0' };
  const barkMat = libraryMaterial('weathered-timber', { tile: 1.2, albedo: '#685340', roughness: [0.8, 0.95], name: 'Bark' });

  barkMat.defines = { ...barkMat.defines, WALK_INTERIOR_FILL: '0.04' };

  const forms: TreeForm[] = ['round', 'tall', 'spreading'];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const impostors = new Map<TreeForm, THREE.Texture>();

  for (const form of forms) {
    const { wood, leaves } = treeGeometry(form);
    const list = o.spots.filter((s) => s.form === form);
    const near = list.filter((s) => o.fullWithin(s.x, s.z));
    const far = list.filter((s) => !o.fullWithin(s.x, s.z));
    const woodMesh = new THREE.InstancedMesh(wood, barkMat, Math.max(1, near.length));
    const leafMesh = new THREE.InstancedMesh(leaves, leafMat, Math.max(1, near.length));
    near.forEach((s, i) => {
      q.setFromAxisAngle(up, s.yaw);
      m4.compose(new THREE.Vector3(s.x, o.ground(s.x, s.z) - 0.1, s.z), q, new THREE.Vector3(s.scale, s.scale * (0.92 + (i % 5) * 0.04), s.scale));
      woodMesh.setMatrixAt(i, m4); leafMesh.setMatrixAt(i, m4);
      col.setRGB(1, 1, 1).multiplyScalar(0.86 + ((i * 37) % 23) / 23 * 0.28); col.g *= 1 + ((i * 13) % 7 - 3) * 0.01;
      leafMesh.setColorAt(i, col);
    });
    woodMesh.count = leafMesh.count = near.length;
    woodMesh.castShadow = leafMesh.castShadow = true; woodMesh.receiveShadow = leafMesh.receiveShadow = true;
    group.add(woodMesh, leafMesh);

    // the impostor: the same tree rendered once, from the side, into a 256² card
    if (far.length) {
      const f = FORMS[form];
      const H = f.at + f.crown[1] * 1.15, Wd = f.crown[0] * 2.3;
      const rt = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const sc = new THREE.Scene();
      sc.environment = stage.sky.env;
      const dl = new THREE.DirectionalLight(stage.cascades.sun.color, stage.cascades.sun.intensity);
      dl.position.set(0.6, 0.5, 0.8); sc.add(dl);
      const lm = leafMat.clone(); lm.defines = { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.3' }; lm.fog = false;
      const bm = barkMat.clone(); bm.fog = false;
      sc.add(new THREE.Mesh(wood, bm), new THREE.Mesh(leaves, lm));
      const cam = new THREE.OrthographicCamera(-Wd / 2, Wd / 2, H, 0, 0.1, 50);
      cam.position.set(0, 0, 20); cam.lookAt(0, 0, 0); cam.position.y = 0; cam.updateMatrixWorld();
      const prev = stage.renderer.getClearAlpha(); const pc = stage.renderer.getClearColor(new THREE.Color());
      stage.renderer.setClearColor(0x000000, 0);
      stage.renderer.setRenderTarget(rt); stage.renderer.clear(); stage.renderer.render(sc, cam); stage.renderer.setRenderTarget(null);
      stage.renderer.setClearColor(pc, prev);
      rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
      impostors.set(form, rt.texture);
      const quad = new THREE.PlaneGeometry(Wd, H); quad.translate(0, H / 2, 0);
      const quad2 = quad.clone().rotateY(Math.PI / 2);
      const cross = mergeGeometries([quad, quad2])!;
      const imat = new THREE.MeshBasicMaterial({ map: rt.texture, alphaTest: 0.5, side: THREE.DoubleSide, name: 'Tree impostor' });
      const farMesh = new THREE.InstancedMesh(cross, imat, far.length);
      far.forEach((s, i) => {
        q.setFromAxisAngle(up, s.yaw);
        m4.compose(new THREE.Vector3(s.x, o.ground(s.x, s.z) - 0.1, s.z), q, new THREE.Vector3(s.scale, s.scale, s.scale));
        farMesh.setMatrixAt(i, m4);
        col.setRGB(1, 1, 1).multiplyScalar(0.8 + ((i * 29) % 17) / 17 * 0.3);
        farMesh.setColorAt(i, col);
      });
      farMesh.castShadow = false; farMesh.userData.noCast = true;
      group.add(farMesh);
    }
  }
  stage.scene.add(group);
  stage.addStatic(group, { wear: false });
  return { group, count: o.spots.length };
}
