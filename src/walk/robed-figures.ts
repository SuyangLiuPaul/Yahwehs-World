import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// People for the temple, the palace and Nehemiah's Jerusalem (walks spec §2.8; owner addendum 2026-11-22: believable
// crowds — colour, ±5 % scale and phase all vary; every figure is doing something; nobody moves in step).
//
// Built in code, instanced, zero shipped bytes. The spec's archetypes (mason, load-bearer, guard, Levite musician,
// elder, youth) are not new rigs: they are one robed figure whose ARMS are posed every frame for a task, plus the
// thing in its hands — basket, stone, sword at the side, spear, shield, trumpet, lyre, cymbals, scroll. The rules of
// §2.8 are built in: period dress, ankle-length tunic and mantle, undyed range with faded indigo/madder on at most one
// in six; women's heads covered; priests in plain white linen with sash and cap (Ex 28:40–42), no high-priest figure;
// no faces drawn (the head is a plain shape, nobody looks at the camera); no legible writing anywhere (the scroll is
// ruled tone). Callers keep everyone at least 8 m from a tour-stop camera.
//
// Cost: one InstancedMesh per part (robe, head, headcloth, arm ×2 shared, hands, each prop) — about a dozen draws for
// a whole crowd. Arms are re-posed on the CPU only for figures inside `animateRadius` of the camera (and only every
// other frame on a phone); beyond it the last pose holds, which at that distance nobody can see.

export type Action =
  | 'stand' | 'listen' | 'hammer' | 'set-stone' | 'carry-basket' | 'carry-stone' | 'lever' | 'haul' | 'guard'
  | 'pass' | 'walk' | 'trumpet' | 'lyre' | 'cymbals' | 'sing' | 'read' | 'pray' | 'water-jar' | 'saw' | 'plumb';
export type Kind = 'man' | 'woman' | 'priest' | 'levite' | 'elder' | 'youth' | 'child';
export type Prop = 'sword' | 'spear' | 'shield' | 'basket' | 'stone' | 'trumpet' | 'lyre' | 'cymbals' | 'scroll' | 'bow' | 'jar' | 'mallet';

export interface FigureSpec {
  x: number; y: number; z: number;
  /** Facing, radians; 0 looks toward -z (three's camera convention), like the walks' yaw. */
  yaw: number;
  action: Action;
  kind?: Kind;
  props?: Prop[];
  /** Keep the authored stance on a narrow support through crowd scatter and separation. */
  fixed?: boolean;
  /** Walk back and forth to this point (same units). */
  to?: [number, number, number];
  /** where on that way he is at first, 0 to 1 (else by his seed): one number for people who walk together */
  phase?: number;
  /** Walk along this polyline (same units), looping; `pathAt` is where along it (units) this figure starts. */
  path?: [number, number, number][];
  pathAt?: number;
  /** Walking speed along a path, metres a second (procession 0.9 per spec). */
  speed?: number;
  /** Deterministic seed: picks height, shade, tempo and phase. */
  seed: number;
}

export interface CrowdOpts {
  /** Scene units per metre (1 for metre walks, 1/cubit for cubit walks). */
  unitsPerMetre: number;
  animateRadius?: number;
  phone?: boolean;
  castShadow?: boolean;
  /** Tour-stop camera positions (scene units, x/z): no figure within `minClear` metres of any (art review 3.1). */
  keepClear?: { x: number; z: number }[];
  /** metres, default 10 */
  minClear?: number;
  /** metres: figures closer than this are pushed apart (rig crowds; default 0.85) */
  separation?: number;
  /** rig crowds: people of one pose this near together (metres, default 25) are one draw, and 6, 3 or 2 moments of each motion are shown */
  cell?: number; poses?: 6 | 3 | 2;
  /** height of the ground (scene units): who was placed on it keeps his feet on it, wherever he walks or is moved to */
  ground?: (x: number, z: number) => number;
  /** the same ground as its triangles are drawn, where that is not quite the height it was worked out at */
  drawn?: (x: number, z: number) => number;
}

// Undyed wool and linen: cream, oat, brown, grey-brown; faded indigo and madder as accents (≤ 1 in 6).
const CLOTH = ['#d9cfbb', '#cbbb9c', '#a58e70', '#8a7a68', '#b8a88c', '#e3dac6', '#9c8a73', '#c4b294'];
const ACCENT = ['#5d6a7c', '#8a5a4a', '#6c7060'];
// Nothing on a figure renders above sRGB ~235 in sun (art review 3.2): linen at oat, the cloths and headcloths ×0.82.
const LINEN = '#cfc6b2';
const DIM = 0.82;
const SKIN = ['#a87856', '#94684a', '#b98a66', '#8a5e42'];
const HEADCLOTH = ['#e6dcc6', '#cdbf9f', '#bba98a', '#e9e2d0'];

const rnd = (n: number, k: number): number => {
  let h = (n * 374761393 + k * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

function lathe(profile: [number, number][], seg: number, zScale = 0.78, phiStart = 0, phiLength = Math.PI * 2): THREE.BufferGeometry {
  // LatheGeometry faces outward only when the profile climbs; a profile written top-down is turned round.
  if (profile.length > 1 && profile[0]![1] > profile[profile.length - 1]![1]) profile = [...profile].reverse();
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLength);
  g.scale(1, 1, zScale);
  g.computeVertexNormals();
  return g;
}

/** Robe: hem → waist (sash) → chest → shoulders → neck. Slight forward drape; a mantle fold is a second lathe. */
function robeGeometry(kind: Kind): THREE.BufferGeometry {
  const wide = kind === 'woman' ? 1.04 : 1;
  // Art review 3.3: a flatter body with a front and a back (z 0.60), shoulders that square off and drop to a neck, a
  // narrower hem ending above two dark feet.
  const prof: [number, number][] = [
    [0.0, 0.08], [0.21 * wide, 0.08], [0.205 * wide, 0.2], [0.195 * wide, 0.55], [0.18, 0.92], [0.17, 1.0],
    [0.185, 1.12], [0.2, 1.3], [0.205, 1.4], [0.12, 1.45], [0.06, 1.47], [0.05, 1.51], [0.0, 1.52],
  ];
  const g = lathe(prof, 12, 0.6);
  {
    const q = g.attributes.position!;
    for (let i = 0; i < q.count; i++) { const y = q.getY(i); const k = 1 + 0.25 * THREE.MathUtils.smoothstep(y, 1.2, 1.32) * (1 - THREE.MathUtils.smoothstep(y, 1.42, 1.47)); q.setX(i, q.getX(i) * k); }
  }
  // Drape: the hem hangs a little behind the heels, the chest sits forward.
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setZ(i, p.getZ(i) + (y < 0.6 ? (0.6 - y) * 0.06 : -(y - 0.6) * 0.02));
  }
  g.computeVertexNormals();
  return g;
}

function headclothGeometry(kind: Kind): THREE.BufferGeometry {
  if (kind === 'priest' || kind === 'levite') {
    // A plain wound cap (Ex 28:40 "caps"), white.
    return lathe([[0, 1.74], [0.085, 1.735], [0.112, 1.69], [0.115, 1.64], [0.0, 1.64]], 10, 1);
  }
  if (kind === 'child') return new THREE.BufferGeometry();
  const top = 1.74;
  // Open at the front (250° of cloth round the back) so a plain face oval shows — no features drawn. Figures face −z;
  // the lathe's phi 0 is +z, so the cloth runs from −125° to +125°.
  const open = [-THREE.MathUtils.degToRad(125), THREE.MathUtils.degToRad(250)] as const;
  if (kind === 'woman') {
    // a veil falling to the upper back
    return lathe([[0, top + 0.02], [0.08, top + 0.01], [0.122, top - 0.05], [0.128, 1.62], [0.13, 1.56], [0.17, 1.46], [0.2, 1.3], [0.0, 1.28]], 12, 0.95, open[0], open[1]);
  }
  // men: the cloth stops at the neck (y 1.50, r 0.14) so the neck and the shoulder line show
  return lathe([[0, top + 0.02], [0.08, top + 0.01], [0.122, top - 0.05], [0.128, 1.62], [0.13, 1.56], [0.14, 1.5], [0.0, 1.49]], 12, 0.95, open[0], open[1]);
}

/** A short wound head-band (half the men wear this instead of a cloth). */
function headbandGeometry(): THREE.BufferGeometry {
  return lathe([[0, 1.745], [0.09, 1.74], [0.118, 1.7], [0.12, 1.66], [0.0, 1.66]], 12, 1);
}

/** A mantle over one shoulder: a half-lathe of the upper robe, a little larger, in a darker shade of the cloth. */
function mantleGeometry(): THREE.BufferGeometry {
  const g = lathe([[0.215, 0.62], [0.2, 0.95], [0.205, 1.15], [0.215, 1.32], [0.2, 1.42], [0.0, 1.43]], 12, 0.64, -THREE.MathUtils.degToRad(20), THREE.MathUtils.degToRad(200));
  g.scale(1.04, 1, 1.04);
  return g;
}

function armGeometry(): THREE.BufferGeometry {
  // Sleeve from the shoulder down 0.6 m, pivot at the top, widening at the cuff.
  const g = new THREE.CylinderGeometry(0.052, 0.068, 0.6, 7, 1);
  g.translate(0, -0.3, 0);
  return g;
}

interface Part { mesh: THREE.InstancedMesh; }

interface Member {
  spec: FigureSpec; kind: Kind; scale: number; tempo: number; phase: number;
  pos: THREE.Vector3; yaw: number; cloth: THREE.Color; skin: THREE.Color; head: THREE.Color;
  props: Prop[]; walkLen: number; pathLen: number[];
  /** position jitter (±0.35 m), yaw jitter (±20°), forward lean (2–6°), head turn (±25°), head-band instead of cloth */
  jx: number; jz: number; jyaw: number; lean0: number; turn: number; band: boolean;
}

const _m = new THREE.Matrix4(), _b = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class RobedCrowd extends THREE.Group {
  private members: Member[] = [];
  private parts: Record<string, Part> = {};
  private propIndex: Record<Prop, number[]> = {} as Record<Prop, number[]>;
  private upm: number;
  private radius: number;
  private phone: boolean;
  private frame = 0;
  private cam = new THREE.Vector3();

  constructor(specs: FigureSpec[], opts: CrowdOpts) {
    super();
    this.name = 'Robed figures (illustrative staffage)';
    this.upm = opts.unitsPerMetre;
    this.radius = (opts.animateRadius ?? 90) * this.upm;
    this.phone = !!opts.phone;
    if (opts.keepClear?.length) {
      const lim = ((opts.minClear ?? 10) + 0.4) * this.upm;   // + the ±0.35 m jitter applied after this filter
      specs = specs.filter((sp) => opts.keepClear!.every((c) => Math.hypot(sp.x - c.x, sp.z - c.z) >= lim
        && (!sp.to || Math.hypot(sp.to[0] - c.x, sp.to[2] - c.z) >= lim)
        && (!sp.path || sp.path.every((q) => Math.hypot(q[0] - c.x, q[2] - c.z) >= lim))));
    }
    const n = specs.length;
    const mat = (rough = 0.9) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0 });
    const kinds: Kind[] = ['man', 'woman', 'priest'];
    // Robe/headcloth geometry differ by build: three variants each, members bucketed.
    const robeGeo: Record<string, THREE.BufferGeometry> = {
      man: robeGeometry('man'), woman: robeGeometry('woman'), priest: robeGeometry('priest'),
    };
    const headGeo: Record<string, THREE.BufferGeometry> = {
      man: headclothGeometry('man'), woman: headclothGeometry('woman'), priest: headclothGeometry('priest'),
    };
    const bucket = (k: Kind): 'man' | 'woman' | 'priest' => (k === 'woman' ? 'woman' : k === 'priest' || k === 'levite' ? 'priest' : 'man');
    const counts: Record<string, number> = { man: 0, woman: 0, priest: 0 };
    for (const s of specs) counts[bucket(s.kind ?? 'man')]!++;
    const make = (key: string, geo: THREE.BufferGeometry, m: THREE.Material, cap: number) => {
      const mesh = new THREE.InstancedMesh(geo, m, Math.max(1, cap));
      mesh.count = 0;
      // Grounded by contact blobs, not the cascade: at crowd distances the soft shadow smears (it read as stains in
      // Nehemiah's temple court); figures nearer than 15 m are the CC0 lite figures, which cast real shadows.
      mesh.castShadow = opts.castShadow ?? false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.userData.noAO = false;
      this.parts[key] = { mesh };
      this.add(mesh);
      return mesh;
    };
    const robeMat = mat(0.95), skinMat = mat(0.6), clothMat = mat(0.95);
    clothMat.side = THREE.DoubleSide;   // the open head-cloth is seen from inside at the face
    for (const k of kinds) {
      make(`robe-${k}`, robeGeo[k]!, robeMat, counts[k]!);
      make(`hc-${k}`, headGeo[k]!, clothMat, counts[k]!);
    }
    make('band', headbandGeometry(), clothMat, counts.man!);
    make('mantle', mantleGeometry(), clothMat, n);
    // two dark foot wedges showing 8 cm in front of the hem
    const feetG = mergeGeometries([new THREE.BoxGeometry(0.075, 0.07, 0.16).translate(-0.07, 0.035, -0.11), new THREE.BoxGeometry(0.075, 0.07, 0.16).translate(0.07, 0.035, -0.11)])!;
    make('feet', feetG, mat(0.9), n);
    // a soft neutral contact blob on the ground under each (art review B3, 3.5)
    const blobG = new THREE.CircleGeometry(0.3, 16).rotateX(-Math.PI / 2).translate(0, 0.012, 0);
    { const c = blobG.attributes.position!; const a = new Float32Array(c.count); for (let i = 0; i < c.count; i++) a[i] = Math.hypot(c.getX(i), c.getZ(i)) < 0.01 ? 1 : 0; blobG.setAttribute('aBlob', new THREE.BufferAttribute(a, 1)); }
    const blobMat = new THREE.MeshBasicMaterial({ color: '#2a2622', transparent: true, opacity: 0.33, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: false });
    blobMat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBlob; varying float vBlob;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlob = aBlob;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBlob;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vBlob;\n#include <opaque_fragment>');
    };
    const blob = make('blob', blobG, blobMat, n);
    blob.castShadow = false; blob.receiveShadow = false; blob.userData.noAO = true;
    blob.visible = false; blob.userData.noCast = true; blob.userData.bakeIgnore = true;
    const headG = new THREE.SphereGeometry(0.1, 8, 6); headG.scale(0.92, 1.12, 1.0); headG.translate(0, 1.62, 0.01);
    make('head', headG, skinMat, n);
    make('arm', armGeometry(), robeMat, n * 2);
    const handG = new THREE.SphereGeometry(0.045, 6, 5);
    make('hand', handG, skinMat, n * 2);
    const sashG = new THREE.CylinderGeometry(0.178, 0.178, 0.07, 12, 1, true); sashG.scale(1, 1, 0.78); sashG.translate(0, 0.98, 0);
    make('sash', sashG, mat(0.9), n);
    // Props
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5a3c', roughness: 0.8 });
    const bronze = new THREE.MeshStandardMaterial({ color: '#b07a45', roughness: 0.4, metalness: 1 });
    const wicker = new THREE.MeshStandardMaterial({ color: '#a88e5e', roughness: 0.95 });
    const stoneM = new THREE.MeshStandardMaterial({ color: '#cdbf9f', roughness: 0.9 });
    const turned = (line: [number, number][], round: number) => new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), round);
    const clay = new THREE.MeshStandardMaterial({ color: '#94694a', roughness: 0.85 });
    const parchment = new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: 0.85 });
    const propDefs: Record<Prop, [THREE.BufferGeometry, THREE.Material]> = {
      sword: [new THREE.BoxGeometry(0.035, 0.62, 0.012).translate(0, -0.31, 0), bronze],
      spear: [new THREE.CylinderGeometry(0.014, 0.016, 2.2, 5).translate(0, 0.45, 0), wood],
      shield: [new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14).rotateX(Math.PI / 2), wood],
      basket: [turned([[0, 0], [0.14, 0], [0.175, 0.1], [0.2, 0.23], [0.19, 0.245], [0.165, 0.12], [0, 0.1]], 14), wicker],
      stone: [new THREE.BoxGeometry(0.42, 0.26, 0.3), stoneM],
      trumpet: [new THREE.CylinderGeometry(0.045, 0.008, 0.62, 7).rotateX(-Math.PI / 2).translate(0, 0, -0.31), new THREE.MeshStandardMaterial({ color: '#c9c3b6', roughness: 0.35, metalness: 1 })],
      lyre: [new THREE.BoxGeometry(0.3, 0.42, 0.04).translate(0, 0.1, 0), wood],
      cymbals: [new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12).rotateZ(Math.PI / 2), bronze],
      scroll: [new THREE.BoxGeometry(0.5, 0.02, 0.3), parchment],
      bow: [new THREE.TorusGeometry(0.55, 0.012, 4, 12, Math.PI * 0.8).rotateZ(Math.PI * 0.6), wood],
      jar: [turned([[0, 0], [0.06, 0], [0.115, 0.09], [0.13, 0.17], [0.105, 0.26], [0.055, 0.3], [0.05, 0.33], [0.07, 0.36], [0.03, 0.34]], 12), clay],
      mallet: [mergeGeometries([new THREE.BoxGeometry(0.12, 0.12, 0.2).translate(0, -0.34, 0), new THREE.BoxGeometry(0.03, 0.34, 0.03).translate(0, -0.17, 0)])!, wood],
    };
    const propCount: Record<string, number> = {};
    for (const s of specs) for (const p of s.props ?? []) propCount[p] = (propCount[p] ?? 0) + 1;
    for (const [k, [g, m]] of Object.entries(propDefs)) {
      if (!propCount[k]) continue;
      make(`p-${k}`, g, m, propCount[k]!);
      this.propIndex[k as Prop] = [];
    }

    const tint = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const s = specs[i]!;
      const kind = s.kind ?? 'man';
      const r = (k: number) => rnd(s.seed + 11, k);
      // height ±8 %; one in eight adults a youth at 0.75 (art review 3.4)
      const youth = (kind === 'man' || kind === 'woman') && r(31) < 1 / 8;
      const scale = (kind === 'child' ? 0.68 : kind === 'youth' || youth ? 0.75 : kind === 'woman' ? 0.95 : 1) * (0.92 + r(1) * 0.16);
      const accent = r(2) < 1 / 6;
      const cloth = new THREE.Color(kind === 'priest' || kind === 'levite' ? LINEN : accent ? ACCENT[Math.floor(r(3) * ACCENT.length)]! : CLOTH[Math.floor(r(4) * CLOTH.length)]!);
      cloth.multiplyScalar((0.94 + r(5) * 0.1) * (kind === 'priest' || kind === 'levite' ? 1 : DIM));
      const head = new THREE.Color(kind === 'priest' || kind === 'levite' ? LINEN : HEADCLOTH[Math.floor(r(6) * HEADCLOTH.length)]!).multiplyScalar(kind === 'priest' || kind === 'levite' ? 1 : DIM);
      const skin = new THREE.Color(SKIN[Math.floor(r(7) * SKIN.length)]!);
      const m: Member = {
        spec: s, kind, scale: scale * this.upm, tempo: 0.88 + r(8) * 0.26, phase: r(9) * 100,
        pos: new THREE.Vector3(s.x, s.y, s.z), yaw: s.yaw, cloth, skin, head, props: s.props ?? [],
        jx: (r(32) - 0.5) * 0.7 * this.upm, jz: (r(33) - 0.5) * 0.7 * this.upm, jyaw: (r(34) - 0.5) * 0.7,
        lean0: THREE.MathUtils.degToRad(2 + r(35) * 4), turn: (r(36) - 0.5) * THREE.MathUtils.degToRad(50),
        band: kind === 'man' && r(37) < 0.5,
        walkLen: s.to ? Math.hypot(s.to[0] - s.x, s.to[2] - s.z) : 0,
        pathLen: [],
      };
      if (s.path && s.path.length > 1) {
        let acc = 0; m.pathLen.push(0);
        for (let j = 1; j < s.path.length; j++) { const a = s.path[j - 1]!, c = s.path[j]!; acc += Math.hypot(c[0] - a[0], c[2] - a[2]); m.pathLen.push(acc); }
      }
      this.members.push(m);
      const b = bucket(kind);
      const robe = this.parts[`robe-${b}`]!.mesh, hc = this.parts[`hc-${b}`]!.mesh;
      robe.setColorAt(robe.count, cloth); robe.count++;
      tint.copy(head); hc.setColorAt(hc.count, tint); hc.count++;
      if (b === 'man') { const bd = this.parts.band!.mesh; bd.setColorAt(bd.count, tint); bd.count++; }
      const mt = this.parts.mantle!.mesh; mt.setColorAt(mt.count, tint.copy(cloth).multiplyScalar(kind === 'priest' || kind === 'levite' ? 0.9 : 0.72)); mt.count++;
      const ft = this.parts.feet!.mesh; ft.setColorAt(ft.count, tint.set('#3b3028')); ft.count++;
      const bl = this.parts.blob!.mesh; bl.count++;
      const hd = this.parts.head!.mesh; hd.setColorAt(hd.count, skin); hd.count++;
      const sash = this.parts.sash!.mesh;
      // the sash 25 % darker than the robe so the waist reads
      sash.setColorAt(sash.count, tint.copy(cloth).multiplyScalar(0.75));
      sash.count++;
      const arm = this.parts.arm!.mesh, hand = this.parts.hand!.mesh;
      for (let k = 0; k < 2; k++) { arm.setColorAt(arm.count++, cloth); hand.setColorAt(hand.count++, skin); }
      for (const p of m.props) {
        const pm = this.parts[`p-${p}`]!.mesh;
        this.propIndex[p].push(i);
        pm.setColorAt(pm.count, tint.set(0xffffff).multiplyScalar(0.9 + r(20 + pm.count % 7) * 0.2));
        pm.count++;
      }
    }
    for (const p of Object.values(this.parts)) if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
    // Record bucket slot per member for the robe/headcloth meshes.
    const slot: Record<string, number> = { man: 0, woman: 0, priest: 0 };
    this.slots = this.members.map((m) => slot[bucket(m.kind)]!++);
    let bandSlot = 0;
    this.bandSlots = this.members.map((m) => (bucket(m.kind) === 'man' ? bandSlot++ : -1));
    this.buckets = this.members.map((m) => bucket(m.kind));
    this.pose(0, true);
  }

  /** Existing hand-held geometry/materials for the realistic rig crowd. Bodies and contact blobs stay out. */
  propParts() {
    return Object.entries(this.parts).filter(([key]) => key.startsWith('p-')).map(([key,{mesh}]) => ({
      prop: key.slice(2) as Prop, geometry: mesh.geometry, material: mesh.material,
      matrix: (() => { const m = new THREE.Matrix4(); mesh.getMatrixAt(0,m); return m; })(),
    }));
  }

  private slots: number[] = [];
  private bandSlots: number[] = [];
  private buckets: string[] = [];

  /** Advance to time t (seconds) and re-pose what is near the camera. */
  update(t: number, camera?: THREE.Camera): void {
    this.frame++;
    if (this.phone && this.frame % 2) return;
    if (camera) { camera.updateMatrixWorld(); this.cam.setFromMatrixPosition(camera.matrixWorld); this.worldToLocal(this.cam); }
    this.pose(t, false, camera ? this.cam : null);
  }

  private pose(t: number, all: boolean, cam: THREE.Vector3 | null = null): void {
    const P = this.parts;
    const propSlot: Record<string, number> = {};
    const R2 = this.radius * this.radius;
    for (let i = 0; i < this.members.length; i++) {
      const m = this.members[i]!;
      const s = m.spec;
      const k = m.scale;
      const near = all || !cam || (m.pos.x - cam.x) ** 2 + (m.pos.z - cam.z) ** 2 < R2;
      // Props are indexed in member order, so their slots must advance even when this member is not re-posed.
      if (!near) { for (const p of m.props) propSlot[p] = (propSlot[p] ?? 0) + 1; continue; }
      const time = t * m.tempo + m.phase;
      // Position (walkers go back and forth along their path; the turn at each end is eased).
      let x = s.x + m.jx, y = s.y, z = s.z + m.jz, yaw = s.yaw + m.jyaw, bob = 0, lean = m.lean0, walking = false;
      if (s.path && m.pathLen.length > 1) {
        const total = m.pathLen[m.pathLen.length - 1]!;
        const d = (((s.pathAt ?? 0) + t * (s.speed ?? 0.9) * this.upm) % total + total) % total;
        let j = 1; while (j < m.pathLen.length - 1 && m.pathLen[j]! < d) j++;
        const a = s.path[j - 1]!, c = s.path[j]!;
        const f = (d - m.pathLen[j - 1]!) / Math.max(1e-6, m.pathLen[j]! - m.pathLen[j - 1]!);
        x = a[0] + (c[0] - a[0]) * f; y = a[1] + (c[1] - a[1]) * f; z = a[2] + (c[2] - a[2]) * f;
        yaw = Math.atan2(-(c[0] - a[0]), -(c[2] - a[2]));
        walking = true; bob = Math.abs(Math.sin(time * 5.2)) * 0.02;
      } else if (s.to && m.walkLen > 0.1) {
        const speed = 0.85 * this.upm;
        const period = (m.walkLen / speed) * 2 + 3;
        const u = (time % period) / period;
        let f: number;
        if (u < 0.5) f = Math.min(1, u * period / (m.walkLen / speed));
        else f = 1 - Math.min(1, (u - 0.5) * period / (m.walkLen / speed));
        walking = (u < 0.5 ? f < 1 : f > 0);
        x = s.x + (s.to[0] - s.x) * f; y = s.y + (s.to[1] - s.y) * f; z = s.z + (s.to[2] - s.z) * f;
        const dir = Math.atan2(-(s.to[0] - s.x), -(s.to[2] - s.z));
        yaw = u < 0.5 ? dir : dir + Math.PI;
        if (walking) bob = Math.abs(Math.sin(time * 5.2)) * 0.025;
      } else if (s.action === 'walk') {
        walking = true; bob = Math.abs(Math.sin(time * 5.2)) * 0.02;
      }
      // Arm angles: [pitchR, rollR, pitchL, rollL] — pitch < 0 lifts the arm forward.
      let aR = [0.05, 0.08], aL = [0.05, -0.08];
      const sw = Math.sin(time * 2.6);
      switch (s.action) {
        case 'hammer': { const c = Math.max(0, Math.sin(time * 5.0)); aR = [-1.2 - c * 1.2, 0.1]; aL = [-0.9, -0.2]; lean = 0.18; break; }
        case 'set-stone': aR = [-0.75 + Math.sin(time * 1.3) * 0.15, 0.25]; aL = [-0.75 + Math.sin(time * 1.3) * 0.15, -0.25]; lean = 0.35 + Math.sin(time * 1.3) * 0.08; break;
        case 'carry-basket': aL = [-2.9, -0.15]; aR = [0.15, 0.12]; break;
        case 'carry-stone': aR = [-0.9, 0.35]; aL = [-0.9, -0.35]; lean = -0.05; break;
        case 'lever': { const c = Math.sin(time * 1.6); aR = [-1.0 - c * 0.3, 0.15]; aL = [-1.0 - c * 0.3, -0.15]; lean = 0.25 + c * 0.1; break; }
        case 'haul': { const c = Math.sin(time * 1.8); aR = [-1.25 + c * 0.25, 0.1]; aL = [-1.15 + c * 0.25, -0.1]; lean = -0.22 + c * 0.06; break; }
        case 'guard': aR = [-0.35, 0.18]; aL = [-0.7, -0.45]; break;
        case 'pass': { const c = Math.sin(time * 1.4); aR = [-0.95, 0.2 + c * 0.35]; aL = [-0.95, -0.2 + c * 0.35]; lean = 0.08; break; }
        case 'trumpet': aR = [-1.45, 0.05]; aL = [-1.35, -0.05]; break;
        case 'lyre': aR = [-0.75 + Math.sin(time * 6) * 0.06, 0.35]; aL = [-0.9, -0.15]; break;
        case 'cymbals': { const c = Math.abs(Math.sin(time * 3.1)); aR = [-1.0, 0.15 + c * 0.45]; aL = [-1.0, -0.15 - c * 0.45]; break; }
        case 'sing': aR = [0.1, 0.1]; aL = [0.1, -0.1]; break;
        case 'read': aR = [-0.95, 0.3]; aL = [-0.95, -0.3]; break;
        case 'pray': aR = [-2.3, 0.45]; aL = [-2.3, -0.45]; break;
        case 'water-jar': aL = [-2.85, -0.2]; aR = [0.1, 0.1]; break;
        case 'saw': { const c = Math.sin(time * 4); aR = [-0.8 + c * 0.25, 0.2]; aL = [-0.7, -0.25]; lean = 0.3; break; }
        case 'plumb': aR = [-1.5, 0.1]; aL = [0.05, -0.1]; break;
        default: break;
      }
      if (walking && s.action !== 'carry-basket' && s.action !== 'carry-stone' && s.action !== 'water-jar' && s.action !== 'trumpet' && s.action !== 'lyre' && s.action !== 'cymbals') {
        aR = [aR[0]! + sw * 0.28, aR[1]!]; aL = [aL[0]! - sw * 0.28, aL[1]!];
      }
      m.pos.set(x, y, z);
      const idle = Math.sin(time * 0.7) * 0.015;
      // Body matrix
      _q.setFromAxisAngle(UP, yaw);
      _b.compose(_v.set(x, y + bob * k, z), _q, _s.set(k, k, k));
      _e.set(-lean - idle, 0, 0); _r.makeRotationFromEuler(_e);
      _m.multiplyMatrices(_b, _r);
      const b = this.buckets[i]!, sl = this.slots[i]!;
      P[`robe-${b}`]!.mesh.setMatrixAt(sl, _m);
      P.sash!.mesh.setMatrixAt(i, _m);
      P.mantle!.mesh.setMatrixAt(i, _m);
      P.feet!.mesh.setMatrixAt(i, _b);
      P.blob!.mesh.setMatrixAt(i, _t.compose(_v.set(x, y, z), _q, _s.set(k, k, k)));
      // the head turns a little on the neck (±25°)
      const headM = new THREE.Matrix4().multiplyMatrices(_m, new THREE.Matrix4().makeRotationY(m.turn));
      P.head!.mesh.setMatrixAt(i, headM);
      const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
      const bandIdx = this.bandSlots[i]!;
      P[`hc-${b}`]!.mesh.setMatrixAt(sl, m.band ? hidden : headM);
      if (bandIdx >= 0) P.band!.mesh.setMatrixAt(bandIdx, m.band ? headM : hidden);
      const hands: THREE.Vector3[] = [];
      for (let side = 0; side < 2; side++) {
        const a = side === 0 ? aR : aL;
        // Facing -z, the right hand is +x. Negative pitch values lift the arm FORWARD; roll is outward.
        const sx = side === 0 ? 0.2 : -0.2;
        _e.set(-a[0]!, 0, a[1]!, 'XZY');
        _r.makeRotationFromEuler(_e);
        _t.makeTranslation(sx, 1.4, 0.0);
        const arm = new THREE.Matrix4().multiplyMatrices(_m, _t).multiply(_r);
        P.arm!.mesh.setMatrixAt(i * 2 + side, arm);
        const hand = new THREE.Vector3(0, -0.62, 0).applyMatrix4(arm);
        hands.push(hand);
        _t.makeTranslation(hand.x, hand.y, hand.z);
        _t.scale(_s.set(k, k, k));
        P.hand!.mesh.setMatrixAt(i * 2 + side, _t);
      }
      // Props
      for (const p of m.props) {
        const pm = P[`p-${p}`]!.mesh;
        const idx = (propSlot[p] = (propSlot[p] ?? 0) + 1) - 1;
        const hR = hands[0]!, hL = hands[1]!;
        _q.setFromAxisAngle(UP, yaw);
        let at = hR;
        let extra = new THREE.Quaternion();
        switch (p) {
          case 'sword': { // at the left hip, scabbarded, hanging (Neh 4:18)
            at = new THREE.Vector3(-0.2, 0.98, 0.04).applyMatrix4(_m);
            extra.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.25);
            if (s.action === 'carry-basket' || s.action === 'guard') at = hR.clone();
            break;
          }
          case 'spear': at = hR; break;
          case 'shield': at = hL.clone().add(_v.set(0, 0.05, 0)); extra.setFromAxisAngle(UP, 0.4); break;
          case 'basket': at = (s.action === 'pass' ? hR.clone().lerp(hL, 0.5).add(_v.set(0, -0.1, 0)) : hL.clone().add(_v.set(0, 0.04, 0))); break;
          case 'stone': at = hR.clone().lerp(hL, 0.5).add(_v.set(0, 0.06, 0)); break;
          case 'jar': at = hL.clone(); break;
          case 'trumpet': at = hR.clone().lerp(hL, 0.5); extra.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5); break;
          case 'lyre': at = hL.clone(); break;
          case 'cymbals': at = hR.clone(); break;
          case 'scroll': at = hR.clone().lerp(hL, 0.5); break;
          case 'bow': at = new THREE.Vector3(-0.05, 1.25, 0.16).applyMatrix4(_m); break;
          case 'mallet': at = hR.clone(); extra.setFromAxisAngle(new THREE.Vector3(1, 0, 0), aR[0]! + Math.PI); break;
        }
        _q.multiply(extra);
        _t.compose(at, _q, _s.set(k, k, k));
        pm.setMatrixAt(idx, _t);
      }
    }
    for (const p of Object.values(P)) p.mesh.instanceMatrix.needsUpdate = true;
  }
}
