// Ground cover near the camera only (walks spec §2.6): instanced grass/thorn tufts — two crossed alpha-tested cards with
// generated blades — within 35 m (phone 20 m), density by a mask, re-laid from a hashed grid when the camera has moved
// a few metres, faded by scale at the edge rather than popped. Zero shipped bytes.
import * as THREE from 'three';
import type { Stage } from '../render/stage.ts';
import { FOOTING } from './ground.ts';
import { QUALITY } from '../quality.ts';

function bladeTexture(dry: boolean): THREE.CanvasTexture {
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  let seed = dry ? 11 : 5;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i++) {
    const x0 = s * (0.15 + r() * 0.7), lean = (r() - 0.5) * s * 0.35, h = s * (0.45 + r() * 0.5);
    const hue = dry ? 45 + r() * 10 : 70 + r() * 25, sat = dry ? 25 + r() * 15 : 22 + r() * 20, l = dry ? 50 + r() * 15 : 26 + r() * 18;
    ctx.strokeStyle = `hsl(${hue}, ${sat}%, ${l}%)`;
    ctx.lineWidth = 1.2 + r() * 1.6;
    ctx.beginPath(); ctx.moveTo(x0, s); ctx.quadraticCurveTo(x0 + lean * 0.3, s - h * 0.6, x0 + lean, s - h); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface GrassOptions {
  ground: (x: number, z: number) => number;
  /** tufts per m² at this point (0 = none) */
  density: (x: number, z: number) => number;
  dry?: boolean;
  height?: number;
}

export function addGrass(stage: Stage, o: GrassOptions): THREE.InstancedMesh {
  const R = QUALITY.groundCoverRadius;
  const maxD = 3;
  const cap = Math.round(Math.PI * R * R * maxD);
  const h = o.height ?? 0.45;
  const a = new THREE.PlaneGeometry(0.6, h); a.translate(0, h / 2, 0);
  const b = a.clone().rotateY(Math.PI / 2);
  const geo = new THREE.BufferGeometry();
  const pa = a.attributes.position!.array as Float32Array, pb = b.attributes.position!.array as Float32Array;
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...pa, ...pb], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([...(a.attributes.uv!.array as Float32Array), ...(b.attributes.uv!.array as Float32Array)], 2));
  // normals straight up: tufts shade like the ground they stand on, not like cards
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(8).fill([0, 1, 0]).flat(), 3));
  geo.setAttribute('aSway', new THREE.Float32BufferAttribute([1,1,0,0,1,1,0,0],1));
  geo.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  const mat = new THREE.MeshStandardMaterial({ map: bladeTexture(!!o.dry), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, name: 'Grass tufts' });
  mat.defines = { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.25', USE_SWAY: '', SWAY_AMP: String(FOOTING.sway), SWAY_PHASE: 'instanceMatrix[3].x * .48' };
  const mesh = new THREE.InstancedMesh(geo, mat, cap);
  mesh.name = 'Ground cover';
  mesh.userData.dynamic = true; mesh.userData.bakeIgnore = true;
  mesh.castShadow = false; mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  stage.scene.add(mesh);
  const last = new THREE.Vector3(1e9, 0, 0), cam = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const hash = (x: number, z: number, k: number) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const relay = () => {
    let n = 0;
    const cx = Math.round(cam.x), cz = Math.round(cam.z);
    for (let gx = cx - R; gx <= cx + R; gx++) for (let gz = cz - R; gz <= cz + R; gz++) {
      const d2 = (gx - cam.x) ** 2 + (gz - cam.z) ** 2;
      if (d2 > R * R) continue;
      const dens = o.density(gx, gz);
      for (let k = 0; k < maxD && n < cap; k++) {
        if (hash(gx, gz, k) * maxD > dens) continue;
        const x = gx + hash(gx, gz, k + 7) - 0.5, z = gz + hash(gx, gz, k + 13) - 0.5;
        const edge = 1 - THREE.MathUtils.smoothstep(Math.sqrt(d2), R * 0.75, R);
        const sc = (0.6 + 0.7 * hash(gx, gz, k + 19)) * edge;
        if (sc < 0.05) continue;
        q.setFromAxisAngle(up, hash(gx, gz, k + 23) * Math.PI);
        m.compose(new THREE.Vector3(x, o.ground(x, z) - 0.02, z), q, new THREE.Vector3(sc, sc, sc));
        mesh.setMatrixAt(n, m);
        col.setRGB(1, 1, 1).multiplyScalar(0.8 + 0.4 * hash(gx, gz, k + 29));
        mesh.setColorAt(n, col);
        n++;
      }
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  stage.onFrame(() => {
    cam.setFromMatrixPosition(stage.camera.matrixWorld);
    const above = cam.y - o.ground(cam.x, cam.z);
    mesh.visible = above < 25;
    if (mesh.visible && last.distanceTo(cam) > 4) { last.copy(cam); relay(); }
  });
  return mesh;
}
