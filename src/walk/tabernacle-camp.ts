// The camp of Israel round the tabernacle (walks spec §3.1 MUST 2; ruling 9: "at a distance per Num 2–3, as plain
// tents; no tribal emblems or banners with invented designs").
//
// What the text gives is an arrangement, not a plan: the Levites camp round the tabernacle (Num 1:53; 3:23–38 — the
// Gershonites west, the Kohathites south, the Merarites north, Moses, Aaron and his sons east before the entrance), and
// the tribes camp "at a distance" round about, three to a side (Num 2:2). Everything else — tent form, size, spacing,
// how far "at a distance" is — is NOT given, and is labelled illustrative in Evidence. The court and tent stay exactly
// as measured; nothing here touches them.
//
// Tents are goats'-hair (the material the text uses for the tabernacle's own tent, Ex 26:7), low and guyed, 3–4 m by
// 6–8 m. The near ring is real instanced geometry with guy ropes; the tribal camps beyond 300 m are the same tent at a
// few dozen triangles, 1 500 of them in one draw; thin cook-fire smoke rises from among them.
import * as THREE from 'three';
import { libraryMaterial } from './library/materials.ts';
import type { Stage } from './render/stage.ts';
import type { Tracks } from './terrain/ground.ts';
import { addSmoke } from './render/atmosphere.ts';

/** One goats'-hair tent, 1 × 1 × 1 at the origin (scaled per instance): a sagging roof on three ridge poles, sloping to
 *  low side walls, the front open. +x is the tent's length, the open front faces +z. */
export function tentGeometry(detail: number): THREE.BufferGeometry {
  const L = detail, W = Math.max(2, Math.round(detail * 0.6));
  const pos: number[] = [], idx: number[] = [];
  const v = (x: number, y: number, z: number) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  // roof: a grid sagging between three poles along x, falling from the ridge (y 1) to the eaves (y 0.55)
  const grid: number[][] = [];
  for (let i = 0; i <= L; i++) {
    const u = i / L, x = u - 0.5;
    const between = Math.abs(Math.sin(u * Math.PI * 2));          // poles at u = 0, 0.5, 1
    grid.push([]);
    for (let j = 0; j <= W; j++) {
      const w = j / W, z = w - 0.5;
      const across = Math.abs(z) * 2;                               // 0 at ridge, 1 at eaves
      const y = 1 - 0.45 * across ** 1.2 - 0.07 * between * (1 - across * 0.5);
      grid[i]!.push(v(x, y, z));
    }
  }
  for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) {
    const a = grid[i]![j]!, b = grid[i + 1]![j]!, c = grid[i]![j + 1]!, d = grid[i + 1]![j + 1]!;
    idx.push(a, c, b, b, c, d);
  }
  // back wall (−z eave down to the ground) and the two ends; the +z front is open on a shaded interior
  const back0 = v(-0.5, 0.55, -0.5), back1 = v(0.5, 0.55, -0.5), back2 = v(0.5, 0, -0.52), back3 = v(-0.5, 0, -0.52);
  idx.push(back0, back3, back1, back1, back3, back2);
  for (const sx of [-0.5, 0.5]) {
    const e0 = v(sx, 0.55, -0.5), e1 = v(sx, 1, 0), e2 = v(sx, 0.55, 0.5), e3 = v(sx * 1.02, 0, 0.45), e4 = v(sx * 1.02, 0, -0.5);
    if (sx < 0) idx.push(e0, e1, e4, e1, e3, e4, e1, e2, e3); else idx.push(e0, e4, e1, e1, e4, e3, e1, e3, e2);
  }
  // the dark inside, seen through the open front
  const in0 = v(-0.48, 0.02, 0.3), in1 = v(0.48, 0.02, 0.3), in2 = v(0.48, 0.6, 0.0), in3 = v(-0.48, 0.6, 0.0);
  idx.push(in0, in1, in3, in1, in2, in3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const ng = g.toNonIndexed();
  ng.computeVertexNormals();
  return ng;
}

export interface CampOptions {
  cubit: number;
  /** ground height */
  ground: ((x: number, z: number) => number) & { tracks?: Tracks; dress?: () => void };
  /** the court's half-extent in metres */
  court: { hx: number; hz: number };
}

type Tent = { x: number; z: number; yaw: number; l: number; w: number; h: number };

// Find paths from the doors with one flood out from the worn lanes. A direct
// spline from each outer door crossed the inner tents at 15 of the 59 doors.
// Half-metre cells leave room for the narrow gaps between guy ropes.
function doorPaths(tracks: Tracks, tents: Tent[], random: () => number) {
  const width = 288, height = 216, half = width * height / 2 + width / 2;
  const next = new Int32Array(width * height), queue = new Int32Array(next.length);
  const cell = (x: number, z: number) => half + Math.round(x*2) + Math.round(z*2)*width;
  for (const t of tents) {
    const cs = Math.cos(t.yaw), sn = Math.sin(t.yaw);
    for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
      const x = Math.round(t.x*2)*.5 + i*.5, z = Math.round(t.z*2)*.5 + j*.5;
      const dx = x-t.x, dz = z-t.z;
      if (Math.abs(dx*cs-dz*sn) < t.l/2+.46 && Math.abs(dx*sn+dz*cs) < t.w/2+.46) next[cell(x,z)] = -1;
    }
    tracks.dab('edge',t.x,t.z,t.l*.56,.83,t.w*.82);
  }
  let tail = 0;
  for (let z = -24; z <= 24; z += .5) for (let x = -36; x <= 68; x += .5) {
    if (Math.abs(x) < 24 && Math.abs(z) < 13 || tracks.at(x,z) < .56) continue;
    const at = cell(x,z);
    if (next[at] === 0) { next[at] = at; queue[tail++] = at; }
  }
  const offsets = [1,-1,width,-width,width+1,width-1,1-width,-width-1];
  for (let i = 0; i < tail; i++) {
    const at = queue[i]!;
    if (at % width === 0 || at % width === width-1) continue;
    for (const d of offsets) {
      const j = at+d;
      if (next[j] === 0) { next[j] = at; queue[tail++] = j; }
    }
  }
  for (const t of tents) {
    const dx = Math.sin(t.yaw), dz = Math.cos(t.yaw);
    const x = t.x+dx*t.w/2, z = t.z+dz*t.w/2;
    const path: [number,number][] = [[x,z]];
    let at = cell(x+dx,z+dz);
    for (let i = 0; next[at]! > 0; i++) {
      if (i%4 === 0 || next[at] === at) path.push([(at%width-width/2)*.5, (Math.floor(at/width)-height/2)*.5]);
      if (next[at] === at) break;
      at = next[at]!;
    }
    tracks.stroke('wear',.79+random()*.45,.72,path);
  }
}

export function buildCamp(stage: Stage, o: CampOptions) {
  const r = stage.rng('camp');
  const tracks = o.ground.tracks;
  const C = (n: number) => n * o.cubit;
  const group = new THREE.Group();
  group.name = 'The camp (illustrative: Num 2–3 in outline; tent form and spacing not given)';
  const mat = libraryMaterial('goat-hair-cloth', { tile: 0.3, albedo: '#3a2f29', roughness: [0.9, 0.97], side: THREE.DoubleSide, name: 'Camp goat hair' });

  // ── the Levites' ring: ≥ 50 cubits outside the court on N, W, S; the east before the gate open but for a few set back ──
  const near: Tent[] = [];
  const ring = (side: 'n' | 's' | 'w' | 'e') => {
    const off = [C(52), C(70)];
    for (const [ri, d] of off.entries()) {
      const along = side === 'w' ? o.court.hz + d : o.court.hx + d;
      const n = Math.round((along * 2) / (side === 'e' ? 22 : 10.5));
      for (let i = 0; i < n; i++) {
        if (side === 'e' && Math.abs(-along + (i + 0.5) * (2 * along / n)) < C(40)) continue;   // keep the approach open
        const t = -along + (i + 0.5) * (2 * along / n) + (r() - 0.5) * 3;
        const dd = (side === 'w' || side === 'e' ? o.court.hx : o.court.hz) + d + (r() - 0.5) * 4 + ri * 1.5;
        const x = side === 'w' ? -dd : side === 'e' ? dd + C(20) : t;
        const z = side === 'n' ? dd : side === 's' ? -dd : t;
        // fronts face the tabernacle, with a little disorder
        const yaw = Math.atan2(-x, -z) + (r() - 0.5) * 0.5;
        near.push({ x, z, yaw, l: 6 + r() * 2, w: 3 + r(), h: 1.7 + r() * 0.35 });
      }
    }
  };
  ring('n'); ring('s'); ring('w'); ring('e');

  if (tracks) {
    const { hx, hz } = o.court;
    const altar = C(28), laver = C(14);
    // The two side lanes meet outside the east gate. Foot traffic divides
    // round the altar and the basin, ending at the tent threshold.
    for (const side of [-1, 1]) {
      tracks.stroke('wear', 1.95, .86, [[-34, 0], [-33, side*15], [-25, side*21], [1, side*19],
        [21, side*20], [30, side*12], [31, side*5], [28, 0]]);
      tracks.stroke('wear', 1.24, .92, [[hx, 0], [17, side*.5], [altar, side*1.95],
        [9, side*1.16], [laver, side*.89], [2, side*.51], [C(-5), 0]]);
      tracks.stroke('edge', .46, .69, [[-hx, side*hz], [hx, side*hz]]);
      tracks.stroke('edge', .48, .72, [[hx, side*hz], [hx, side*C(10)]]);
      for (let i = 0; i < 8; i++) tracks.dab('edge', C(-6-i*4), side*C(10), .34);
      for (let i = 0; i < 20; i++) {
        const x = hx * (2*i/19 - 1);
        tracks.dab('edge', x, side*hz, .42);
        const d = i === 0 || i === 19 ? C(2.4)/Math.SQRT2 : C(2.4);
        tracks.dab('edge', x + (i === 0 ? -d : i === 19 ? d : 0), side*(hz+d), .32);
      }
    }
    tracks.stroke('edge', .46, .69, [[-hx,-hz],[-hx,hz]]);
    // Peg offsets follow hangingRun in tabernacle.ts, including the
    // diagonal stays at the east and west ends.
    for (const side of [-1,1]) {
      const d = C(2.4)/Math.SQRT2;
      for (let i = 0; i < 5; i++) {
        const z = side*hz*(1-2*i/9);
        tracks.dab('edge',-hx,z,.42);
        tracks.dab('edge',-hx-d,z+side*d,.32);
      }
      for (let i = 0; i < 3; i++) {
        const z = side*(hz-C(7.5*i));
        tracks.dab('edge',hx,z,.42);
        tracks.dab('edge',hx+d,z+side*d,.32);
      }
      tracks.dab('edge',hx,side*C(10/3),.42);
    }
    tracks.stroke('wear', 2.42, 1, [[68,1], [49,-.4], [33,.4], [hx,0], [16,0]]);
    tracks.dab('wear', altar, 0, 3.5, .85, 3.4);
    tracks.dab('edge', altar, 0, 2.1, .89);
    // Lev 1:16 places the ash heap east of the altar. The spread of ash
    // and splash marks beside the stand (Ex 30:18–19) are illustrative.
    tracks.dab('fines', altar+1.95, .72, 1.15, .98, .75);
    tracks.dab('wet', laver, -.17, 1.28, .97, 1.08);
    tracks.dab('edge', laver, 0, .55, 1);
    const detail = stage.rng('camp-ground');
    for (let i = 0; i < 54; i++) {
      tracks.dab('wet', laver+(detail()-.5)*2.7, (detail()-.56)*2.4, .13+detail()*.36, .3+detail()*.52);
      tracks.dab('fines', altar+1.36+detail()*1.63, detail()*1.85-.17, .11+detail()*.28, .3+detail()*.61);
    }
    doorPaths(tracks, near, detail);
    // Trampled bedding and small deposits around the grazing spots in main.ts.
    for (let i = 0; i < 11; i++) {
      const x = -hx-C(18)+Math.sin(i*2.3)*7, z = hz+C(30)+Math.cos(i*1.7)*6;
      tracks.dab('wear', x, z, 1.44, .53);
      for (let k = 0; k < 8; k++) tracks.dab('edge', x+detail()-.5, z+detail()-.5, .14, .84);
    }
  }

  // ── the tribes "at a distance" (Num 2:2), three to a side, from 300 m out ──
  const far: Tent[] = [];
  const camps = [[0, 1], [0, -1], [1, 0], [-1, 0]] as const;
  for (const [cx, cz] of camps) {
    for (let k = 0; k < 375; k++) {
      // a loose block 120 m deep and 520 m wide, starting at 300 m, thinning at its edges
      const across = (r() - 0.5) * 520 * (0.6 + 0.4 * r());
      const depth = 300 + r() ** 0.8 * 118;
      const x = cx !== 0 ? cx * depth : across, z = cz !== 0 ? cz * depth : across;
      far.push({ x, z, yaw: r() * Math.PI * 2, l: 6 + r() * 2, w: 3 + r(), h: 1.7 + r() * 0.3 });
    }
  }

  const fill = (mesh: THREE.InstancedMesh, list: Tent[]) => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach((t, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.yaw);
      m.compose(new THREE.Vector3(t.x, o.ground(t.x, t.z) - 0.04, t.z), q, new THREE.Vector3(t.l, t.h, t.w));
      mesh.setMatrixAt(i, m);
      // goats' hair weathers brown-grey; each tent its own
      c.setRGB(1, 1, 1).multiplyScalar(0.85 + r() * 0.3); c.r *= 1 + (r() - 0.5) * 0.08;
      mesh.setColorAt(i, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const nearMesh = new THREE.InstancedMesh(tentGeometry(12), mat, near.length);
  nearMesh.name = 'Levite tents';
  fill(nearMesh, near);
  nearMesh.castShadow = true; nearMesh.receiveShadow = true;
  const farMesh = new THREE.InstancedMesh(tentGeometry(4), mat, far.length);
  farMesh.name = 'Tribal camps (far)';
  fill(farMesh, far);
  farMesh.castShadow = false; farMesh.receiveShadow = true; farMesh.userData.noCast = true;
  group.add(nearMesh, farMesh);

  // guy ropes on the near tents: four per tent, from the eave to a peg 1.5 m out
  const ropeGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 4, 1, true);
  ropeGeo.translate(0, 0.5, 0);
  const ropes = new THREE.InstancedMesh(ropeGeo, libraryMaterial('rope-hemp', { tile: 0.05, albedo: '#8f7a5e' }), near.length * 4);
  ropes.name = 'Guy ropes';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  near.forEach((t, i) => {
    const cs = Math.cos(t.yaw), sn = Math.sin(t.yaw);
    [[-0.42, -1], [0.42, -1], [-0.42, 1], [0.42, 1]].forEach(([u, side], k) => {
      const lx = u! * t.l, lz = side! * t.w * 0.5;
      const a = new THREE.Vector3(t.x + lx * cs + lz * sn, 0, t.z - lx * sn + lz * cs);
      a.y = o.ground(a.x, a.z) + t.h * 0.55;
      const pz = side! * (t.w * 0.5 + 1.5);
      const b = new THREE.Vector3(t.x + lx * cs + pz * sn, 0, t.z - lx * sn + pz * cs);
      b.y = o.ground(b.x, b.z);
      tracks?.dab('edge', b.x, b.z, .32, .83);
      const d = a.clone().sub(b);
      q.setFromUnitVectors(up, d.clone().normalize());
      m.compose(b, q, new THREE.Vector3(1, d.length(), 1));
      ropes.setMatrixAt(i * 4 + k, m);
    });
  });
  ropes.castShadow = false;
  group.add(ropes);
  stage.scene.add(group);
  stage.addStatic(group, { wear: false });
  o.ground.dress?.();

  // cook-fire smoke: thin columns among the tribal camps (16)
  const smokeAt: THREE.Vector3[] = [];
  for (let i = 0; i < 16; i++) { const t = far[Math.floor(r() * far.length)]!; smokeAt.push(new THREE.Vector3(t.x + 4, o.ground(t.x, t.z), t.z + 3)); }
  addSmoke(stage, { sources: smokeAt, height: 26, puffs: 10, width: 2.2, opacity: 0.16, shear: [0.25, 0.08], speed: 0.9, color: 0xcfc8bd });

  return { group, near, far, count: near.length + far.length };
}
