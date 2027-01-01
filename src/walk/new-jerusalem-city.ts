// The city of Revelation 21: the wall of jasper on its twelve foundations, the gates of pearl, the houses of gold and the street. Cubits, in a group scaled to metres.
// Of the houses the text says only that the city was gold, clear as glass (21:18): the plain arcades are ours, and carry no figure, sign or ornament.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Works } from './herod-kit.ts';
import { APOSTLES, beside, BLOCK_END, BRIDGES, COURSE, COURSE_LINE, CUBIT, FOOT, GATE, GATES, HALF, LANE, RIVER, SIDE, STREET, TRIBES, WALL, WEST } from './new-jerusalem-plan.ts';
import { buildHouses, CROSS } from './new-jerusalem-houses.ts';
import { goldGlass, inAir, jasper, letters, pearl, stones, streetGold } from './new-jerusalem-surfaces.ts';

export interface City { group: THREE.Group; under: THREE.Group; colliders: THREE.Box3[]; platforms: THREE.Box3[]; top: (x: number, z: number) => number | null; counts: { gates: number; foundations: number } }

const geo = (pos: number[], uv?: number[], extra?: Record<string, [number[], number]>) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  for (const [k, [a, n]] of Object.entries(extra ?? {})) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.computeVertexNormals(); return g;
};
const bare = (g: THREE.BufferGeometry, shade?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number) => {
  const o = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(o.attributes)) if (!['position', 'normal'].includes(n)) o.deleteAttribute(n);
  const p = o.attributes.position!, n = o.attributes.normal!, c = new Float32Array(p.count * 3).fill(1); if (shade) for (let i = 0; i < p.count; i++) c.fill(shade(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)), i * 3, i * 3 + 3);
  o.setAttribute('color', new THREE.BufferAttribute(c, 3)); return o;
};

/** One gate, a single pearl (21:21): no joint anywhere, everything in it cut from the one piece. Rolls and hollows run round the way, a plain swelling band carries
 *  the name. Face towards +x, the middle of the way at z = 0. `at`: a point on the band, s = 0 to 1 round the arch, u = 0 to 1 across the band. */
function pearlGeometry(phone: boolean): { shell: THREE.BufferGeometry; at: (s: number, u: number) => THREE.Vector3 } {
  const H = GATE.half, S = GATE.spring, T = -WALL.thick, prof: [number, number, number][] = [[0, T - 3, 0.62], [0, T * 0.5, 0.5], [0, 6.5, 0.66]];   // out from the way, forward of the wall, how much light gets there
  const curve = (d0: number, x0: number, d1: number, x1: number, bulge: number, dark: number, n: number) => { for (let k = 1; k <= n; k++) { const t = k / n, L = Math.hypot(d1 - d0, x1 - x0), b = Math.sin(t * Math.PI) * bulge; prof.push([d0 + (d1 - d0) * t - (x1 - x0) / L * b, x0 + (x1 - x0) * t + (d1 - d0) / L * b, 1 - dark * (bulge < 0 ? Math.sin(t * Math.PI) : 1 - Math.sin(t * Math.PI))]); } };
  const n = phone ? 5 : 9;
  // three rolls stepping outward, a hollow after each
  let d = 0, x = 6.5; for (let k = 0; k < 3; k++) { curve(d, x, d + 2.6, x + 2.4, 1.1, 0.34, n); d += 2.6; x += 2.4; curve(d, x, d + 1.7, x + 1.9, -0.55, 0.42, 4); d += 1.7; x += 1.9; }
  const band0 = d, face = x; curve(d, x, d + 11, x, 1.5, 0.10, n + 2); d += 11; curve(d, x, d + 0.7, x - 0.8, -0.3, 0.3, 3); d += 0.7; x -= 0.8; curve(d, x, d + 2.6, x - 1.6, 1.3, 0.16, n); d += 2.6; x -= 1.6; prof.push([d, 0, 0.72], [d, T - 1, 0.7]);
  const arc = phone ? 26 : 52, ring = (o: number, i: number): [number, number] => { const r = H + o; if (i === 0) return [-r, -2]; if (i === arc + 2) return [r, -2]; const a = (i - 1) / arc * Math.PI; return [-Math.cos(a) * r, S + Math.sin(a) * r]; };
  const pos: number[] = [], col: number[] = [], index: number[] = [], rows = prof.length, cols = arc + 3;
  prof.forEach(([o, f, l]) => { for (let i = 0; i < cols; i++) { const [z, y] = ring(o, i); pos.push(f, y, z); col.push(l, l, l); } });
  for (let k = 0; k < rows - 1; k++) for (let i = 0; i < cols - 1; i++) { const a = k * cols + i, b = a + 1, c = a + cols, e = c + 1; index.push(a, b, c, b, e, c); }
  // the inner face, towards the city: a plain ring round the way
  { const base = pos.length / 3; for (const o of [0, d]) for (let i = 0; i < cols; i++) { const [z, y] = ring(o, i); pos.push(T - 3, y, z); col.push(0.9, 0.9, 0.9); } for (let i = 0; i < cols - 1; i++) { const a = base + i, b = a + 1, c = a + cols, e = c + 1; index.push(a, c, b, b, c, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals();
  return { shell: g, at: (s, u) => { const o = band0 + 2.1 + u * 6.8, a = s * Math.PI, t = (o - band0) / 11; return new THREE.Vector3(face + Math.sin(t * Math.PI) * 1.5 + 0.06, S + Math.sin(a) * (H + o), -Math.cos(a) * (H + o)); } };
}

/** The twelve foundations along a length of wall, from z = a to b, outer faces towards +x; ends closed; at a corner of the city each course runs on to meet the one round the corner. */
function courses(a0: number, b0: number, cornerA: boolean, cornerB: boolean): THREE.BufferGeometry {
  const p: number[] = [], quad = (v: number[][]) => { for (const k of [0, 1, 2, 0, 2, 3]) p.push(...v[k]!); };
  for (let k = 0; k < COURSE.count; k++) {
    const y0 = k * COURSE.high - (k ? 0 : 6), y1 = (k + 1) * COURSE.high, x = (COURSE.ledge + (COURSE.count - k) * COURSE.step), x1 = k === COURSE.count - 1 ? 0 : x - COURSE.step, e = 0.16, a = cornerA ? a0 - x : a0, b = cornerB ? b0 + x : b0;
    quad([[x, y0, b], [x, y0, a], [x, y1 - e, a], [x, y1 - e, b]]); quad([[x, y1 - e, b], [x, y1 - e, a], [x - e, y1, a], [x - e, y1, b]]); quad([[x - e, y1, b], [x - e, y1, a], [x1 - 0.1, y1, a], [x1 - 0.1, y1, b]]);
    quad([[-1, y0, b], [x, y0, b], [x, y1, b], [-1, y1, b]]); quad([[x, y0, a], [-1, y0, a], [-1, y1, a], [x, y1, a]]);
  }
  return geo(p);
}

/** A bay of the house fronts, `w` wide and `h` high, face at z = 0 looking +z: a round arch, a walk behind it, a wall with its own door. */
function bay(w: number, h: number, phone: boolean): THREE.BufferGeometry {
  const r = w * 0.34, spring = h * 0.5, seg = phone ? 8 : 16, deep = 8.5, parts: THREE.BufferGeometry[] = [], y1 = h - 4;
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-r, 0); s.lineTo(-r, spring); s.absarc(0, spring, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, y1); s.lineTo(-w / 2, y1); s.closePath();
  parts.push(bare(new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: !phone, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 2, curveSegments: seg }).translate(0, 0, -2), (_x, y, z) => (z < -0.5 ? 0.72 : 1) * (0.82 + 0.18 * Math.min(1, y / 4))));
  const box = (x0: number, y0: number, z0: number, x1: number, y2: number, z1: number, v: number | ((x: number, y: number, z: number) => number)) => parts.push(bare(new THREE.BoxGeometry(x1 - x0, y2 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y2) / 2, (z0 + z1) / 2), typeof v === 'number' ? () => v : v));
  // impost, string course and cornice
  for (const q of [-1, 1]) box(Math.min(q * r * 0.94, q * w / 2), spring - 0.9, -2.1, Math.max(q * r * 0.94, q * w / 2), spring, 0.42, 1);
  box(-w / 2, y1, -3, w / 2, y1 + 1.3, 0.55, 0.96); box(-w / 2, y1 + 1.3, -3, w / 2, y1 + 2.5, 1.25, 0.98); box(-w / 2, y1 + 2.5, -deep, w / 2, h, 1.9, 1);
  // the walk behind
  box(-w / 2, 0, -deep - 0.5, w / 2, y1, -deep, (_x, y) => 0.60 - 0.26 * y / y1); const d = w * 0.17; box(-d, 0, -deep, d, spring * 0.86, -deep + 0.12, (_x, y) => 0.30 + 0.12 * (1 - y / spring));
  return mergeGeometries(parts)!;
}

export function buildCity(phone: boolean): City {
  const c = CUBIT, w = new Works(), group = new THREE.Group(), under = new THREE.Group(); group.name = 'New Jerusalem (illustrative)'; under.name = 'Seen in the street';
  const M = { wall: jasper('Jasper wall'), pier: jasper('Jasper piers', { block: [40, 18], pale: 0.18 }), stones: stones(), pearl: pearl(), house: goldGlass('Gold houses'), street: streetGold(), bank: goldGlass('Gold kerb', { rough: 0.24, pale: 0.35 }) };
  const { shell, at } = pearlGeometry(phone);
  const cut = 26, gateNames = { east: letters(TRIBES.east), south: letters(TRIBES.south) }, nameMat = (map: THREE.Texture, name: string) => inAir(new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.8, name, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false, side: THREE.DoubleSide }), 'letters');
  const apostle = nameMat(letters(APOSTLES), 'Names on the foundations');

  /** One side of the wall in its own frame: face at x = 0 looking +x, running from z = a to b, with gates at `gates`. */
  const side = (name: string, a: number, b: number, gates: readonly number[], names: THREE.Texture | null, place: THREE.Matrix4, solids: boolean) => {
    const part = w.part(name), T = -WALL.thick, H = WALL.height, stops = [a, ...gates.flatMap((g) => [g - cut, g + cut]), b], turn = Math.abs(place.elements[0]!) < 0.5;
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, n: string) => { const k = g.index ? g.toNonIndexed() : g; k.applyMatrix4(place);
      if (place.determinant() < 0) for (const at of Object.values(k.attributes)) for (let i = 0; i < at.count; i += 3) for (let j = 0; j < at.itemSize; j++) { const v = at.getComponent(i + 1, j); at.setComponent(i + 1, j, at.getComponent(i + 2, j)); at.setComponent(i + 2, j, v); }
      const q = new THREE.Mesh(k, m); q.name = n; part.group.add(q); return q; };
    const block = (m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => { const q = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m, 'Wall'); return q; };
    for (let i = 0; i < stops.length; i += 2) {
      const z0 = stops[i]!, z1 = stops[i + 1]!; block(M.wall, T, -8, z0, 0, H - 14, z1);
      const first = i === 0, last = i === stops.length - 2; mesh(courses(first ? (turn ? 0 : z0) : z0 - cut + GATE.half + GATE.rim - 1.5, last ? (turn ? SIDE : z1) : z1 + cut - GATE.half - GATE.rim + 1.5, first, last), M.stones, 'Foundations');
      // tall flat piers carrying round arches under the cornice, so the height can be read
      const s0 = first ? z0 : z0 + 15, s1 = last ? z1 : z1 - 15, n = Math.max(1, Math.round((s1 - s0) / 33)), step = (s1 - s0) / n, r = step / 2 - 4, spring = H - 26 - r;
      const shape = new THREE.Shape(); shape.moveTo(-step / 2, FOOT - 1); shape.lineTo(-r, FOOT - 1); shape.lineTo(-r, spring); shape.absarc(0, spring, r, Math.PI, 0, true); shape.lineTo(r, FOOT - 1); shape.lineTo(step / 2, FOOT - 1); shape.lineTo(step / 2, H - 14); shape.lineTo(-step / 2, H - 14); shape.closePath();
      for (let k = 0; k < n; k++) mesh(new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 1, curveSegments: phone ? 10 : 18 }).rotateY(Math.PI / 2).translate(-0.2, 0, s0 + (k + 0.5) * step), M.pier, 'Piers');
      block(M.pier, 0, FOOT - 0.5, first ? z0 : z0 + 14, 2, FOOT + 3, last ? z1 : z1 - 14);
    }
    for (const g of gates) block(M.wall, T, GATE.top + 8, g - cut, 0, H - 14, g + cut);
    block(M.pier, T - 3, H - 14, a, 5.5, H - 9, b); block(M.pier, T - 4.5, H - 9, a, 8, H - 4, b); block(M.pier, T - 2, H - 4, a, 5.5, H, b);
    for (const [i, g] of gates.entries()) {
      const q = mesh(shell.clone().translate(0, 0, g), M.pearl, 'Gate, one pearl'); q.userData.dynamic = true;
      if (names) {   // the name on the face of the pearl, over the way
        const p: number[] = [], uv: number[] = [], n = 24, v0 = 1 - (i + 1) / 3, v1 = 1 - i / 3, spot = (s: number, u: number) => at(0.5 + (s - 0.5) * 0.42, u);
        for (let k = 0; k < n; k++) for (let h = 0; h < 1; h += 0.125) for (const [s, u] of [[k, h], [k + 1, h], [k + 1, h + 0.125], [k, h], [k + 1, h + 0.125], [k, h + 0.125]] as const) { const t = spot(s / n, u); p.push(t.x, t.y, t.z + g); uv.push(1 - s / n, v0 + u * (v1 - v0)); }
        mesh(geo(p, uv), nameMat(names, 'Names on the gates'), 'Name on the gate').userData.noCast = true;
      }
    }
    if (names) {   // a name on each foundation, all twelve beside each gate
      const p: number[] = [], uv: number[] = [], put = (z: number) => { for (let k = 0; k < 12; k++) { const x = (COURSE.ledge + (COURSE.count - k) * COURSE.step) + 0.03, y0 = k * COURSE.high + 0.42, y1 = y0 + 1.75, half = 7, v1 = 1 - k / 12, v0 = v1 - 1 / 12; for (const [dz, y, u, v] of [[half, y0, 0, v0], [-half, y0, 1, v0], [-half, y1, 1, v1], [half, y0, 0, v0], [-half, y1, 1, v1], [half, y1, 0, v1]] as const) { p.push(x, y, z + dz); uv.push(u, v); } } };
      for (const g of gates) { put(g - 74); put(g + 74); } mesh(geo(p, uv), apostle, 'Names of the apostles').userData.noCast = true;
    }
    if (solids) for (let i = 0; i < stops.length; i += 2) { const z0 = i === 0 ? stops[i]! - 14 : stops[i]! - cut + GATE.half, z1 = i === stops.length - 2 ? stops[i + 1]! + 14 : stops[i + 1]! + cut - GATE.half; w.solid(T, -8, z0, 14, H, z1); }
  };
  side('East wall', -HALF, HALF, GATES, gateNames.east, new THREE.Matrix4(), true);
  const SIDES = [SIDE / 4, SIDE / 2, SIDE * 3 / 4];
  // each of the others in its own frame, so the city is seen to be four square from the mountain
  side('South wall', WALL.thick - 0.5, SIDE - WALL.thick + 0.5, SIDES, gateNames.south, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(0, 0, HALF), false);
  side('West wall', -HALF, HALF, GATES, null, new THREE.Matrix4().makeRotationY(Math.PI).setPosition(-SIDE, 0, 0), false);
  side('North wall', WALL.thick - 0.5, SIDE - WALL.thick + 0.5, SIDES, null, new THREE.Matrix4().makeRotationY(-Math.PI / 2).scale(new THREE.Vector3(-1, 1, 1)).setPosition(0, 0, -HALF), false);

  // ── the houses ──
  const front = (name: string, w0: number, h: number, y: number, list: { x: number; z: number; yaw: number }[], mirror: boolean) => {
    const g = bay(w0, h, phone), cells = new Map<string, THREE.Matrix4[]>(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    for (const s of list) { const k = `${Math.floor(s.x / 200)}:${Math.floor(s.z / 200)}`; cells.set(k, [...(cells.get(k) ?? []), new THREE.Matrix4().compose(new THREE.Vector3(s.x, y, s.z), Q.setFromAxisAngle(U, s.yaw), one)]); }
    for (const l of cells.values()) for (const into of mirror ? [group, under] : [group]) { const m = new THREE.InstancedMesh(g, M.house, l.length); m.name = name; l.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = false; into.add(m); }
  };
  const rows: [number, number, number, number][] = [[14, 34, 0, 0], [11.5, 28, 34, 12], [9.4, 24, 62, 25]];   // bay width, height, foot, how far set back
  for (const [i, [bw, h, y, back]] of rows.entries()) {
    const list: { x: number; z: number; yaw: number }[] = [];
    for (const s of [-1, 1]) {
      const gap = (x: number) => CROSS.some((k) => Math.abs(x - k) < 11 + bw / 2 - 2), x0 = -LANE - back, z0 = STREET + back, z1 = BLOCK_END - back, nx = Math.floor((x0 - WEST) / bw), nz = Math.floor((z1 - z0) / bw), pz = (z1 - z0) / nz;
      for (let k = 0; k < nx; k++) { if (gap(x0 - (k + 0.5) * bw)) continue; list.push({ x: x0 - (k + 0.5) * bw, z: s * z0, yaw: s > 0 ? Math.PI : 0 }); if (i < 1) list.push({ x: x0 - (k + 0.5) * bw, z: s * z1, yaw: s > 0 ? 0 : Math.PI }); }
      for (let k = 0; k < nz; k++) list.push({ x: x0, z: s * (z0 + (k + 0.5) * pz), yaw: Math.PI / 2 });
    }
    front(`House fronts ${i + 1}`, bw, h, y, list, i === 0 || !phone);
  }
  { const h = buildHouses(phone); group.add(h.group); under.add(h.under); }
  for (const s of [-1, 1]) w.solid(WEST, 0, s * STREET, -LANE, 60, s * BLOCK_END);

  // ── the street: two sheets of it, one each side of the river ──
  const outer = beside(-RIVER.bank), inner = beside(RIVER.bank), sheet = (pts: (readonly [number, number])[]) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, M.street); m.name = 'Street of gold'; m.renderOrder = 1; m.userData.noCast = m.userData.dynamic = true; group.add(m); };
  const Z = HALF - WALL.thick;
  sheet([[WEST, -STREET], [-LANE, -STREET], [-LANE, -BLOCK_END], [WEST, -BLOCK_END], [WEST, 0], [-SIDE + WALL.thick, 0], [-SIDE + WALL.thick, -Z], [-WALL.thick, -Z], [-WALL.thick, Z], [WEST, Z], ...outer.slice().reverse()]);
  sheet([...inner, [WEST, BLOCK_END], [-LANE, BLOCK_END], [-LANE, STREET], [WEST, STREET]]);
  for (const [name, z] of [['east', 0], ['north', -HALF / 2], ['south', HALF / 2]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(WALL.thick + 26, GATE.half * 2 - 0.1).rotateX(-Math.PI / 2).translate(-(WALL.thick - 26) / 2, 0.02, z), M.bank); { const n = m.geometry.attributes.position!.count; m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(0.9), 3)); } m.name = `Way through the ${name} gate`; m.userData.noCast = true; group.add(m); }

  // ── kerbs of the planted banks, and the river's own edge ──
  const strip = (off0: number, off1: number, y0: number, y1: number, shade: number) => { const a = beside(off0), b = beside(off1), p: number[] = [], col: number[] = []; for (let i = 1; i < a.length; i++) for (const [k, j] of [[a, 1], [a, 0], [b, 0], [a, 1], [b, 0], [b, 1]] as const) { const q = k[i - j]!; p.push(q[0], k === a ? y0 : y1, q[1]); col.push(shade, shade, shade); } const g = geo(p, undefined, { color: [col, 3] }); return g; };
  const kerb: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const face = (o0: number, o1: number, y0: number, y1: number, v: number) => kerb.push(s > 0 ? strip(o1 * s, o0 * s, y1, y0, v) : strip(o0 * s, o1 * s, y0, y1, v));
    face(RIVER.bank + 0.4, RIVER.bank + 0.4, -0.05, 0.62, 0.85); face(RIVER.bank + 0.4, RIVER.bank - 0.9, 0.62, 0.62, 1); face(RIVER.bank - 0.9, RIVER.bank - 0.9, 0.62, 0.1, 0.75);
    face(RIVER.half + 1.4, RIVER.half + 1.4, 0.1, 0.42, 0.85); face(RIVER.half + 1.4, RIVER.half, 0.42, 0.42, 1); face(RIVER.half, RIVER.half, 0.42, RIVER.bed, 0.62);
  }
  { const m = new THREE.Mesh(mergeGeometries(kerb)!, goldGlass('Gold kerb, both sides', { rough: 0.24, pale: 0.35 })); (m.material as THREE.Material).side = THREE.DoubleSide; m.name = 'Kerbs'; m.userData.noCast = true; group.add(m); }

  // ── bridges ──
  for (const [x, z, alongX] of BRIDGES) {
    const half = RIVER.bank + 5, wide = 6, n = 14, rise = (t: number) => 2.7 * Math.cos(t * Math.PI / 2) ** 0.9, g: THREE.BufferGeometry[] = [];
    for (let k = 0; k < n; k++) {
      const a = -half + k / n * half * 2, b = -half + (k + 1) / n * half * 2, h = rise(Math.abs((a + b) / 2) / half), d = Math.max(0.05, h - 0.9);
      g.push(bare(new THREE.BoxGeometry(wide * 2, h - Math.min(d, h - 0.1) + 0.1, b - a + 0.02).translate(0, (h + Math.min(d, h - 0.1)) / 2, (a + b) / 2), (_x, _y, _z, _a, ny) => (ny < -0.5 ? 0.5 : 1)));
      const box: [number, number, number, number, number, number] = alongX ? [x + a, -0.5, z - wide, x + b, h, z + wide] : [x - wide, -0.5, z + a, x + wide, h, z + b]; w.stand(...box);
    }
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const a = -half + k / n * half * 2, b = -half + (k + 1) / n * half * 2, h = rise(Math.abs((a + b) / 2) / half); g.push(bare(new THREE.BoxGeometry(0.8, 1.5, b - a + 0.02).translate(s * (wide - 0.4), h + 0.7, (a + b) / 2))); if (alongX) w.solid(x + a, 0, z + s * wide - 0.8, x + b, 3, z + s * wide + 0.8); else w.solid(x + s * wide - 0.8, 0, z + a, x + s * wide + 0.8, 3, z + b); }
    const m = new THREE.Mesh(mergeGeometries(g)!, M.house); m.name = 'Bridge'; m.position.set(x, 0, z); if (alongX) m.rotation.y = Math.PI / 2; group.add(m);
  }
  // nobody walks in the river or over the beds
  for (let i = 1; i < COURSE_LINE.length; i++) { const [ax, az] = COURSE_LINE[i - 1]!, [bx, bz] = COURSE_LINE[i]!, mx = (ax + bx) / 2, mz = (az + bz) / 2, r = RIVER.half + 1, dx = Math.abs(bx - ax) / 2, dz = Math.abs(bz - az) / 2, straightX = dz < 0.5, straightZ = dx < 0.5; if (BRIDGES.some(([x, z]) => Math.hypot(x - mx, z - mz) < 11)) { const [x, z, ax2] = BRIDGES.find(([q, v]) => Math.hypot(q - mx, v - mz) < 11)!; if (ax2) { if (mz < z) w.solid(mx - r, -1, mz - dz, mx + r, 4, Math.min(mz + dz, z - 6)); else w.solid(mx - r, -1, Math.max(mz - dz, z + 6), mx + r, 4, mz + dz); } else if (mx < x) w.solid(mx - dx, -1, mz - r, Math.min(mx + dx, x - 6), 4, mz + r); else w.solid(Math.max(mx - dx, x + 6), -1, mz - r, mx + dx, 4, mz + r); continue; } w.solid(mx - (straightZ ? r : dx + 4), -1, mz - (straightX ? r : dz + 4), mx + (straightZ ? r : dx + 4), 4, mz + (straightX ? r : dz + 4)); }
  // how far a visitor may go: up the street and along the wall, well before anything ends
  w.solid(-432, 0, -STREET, -430, 40, STREET); for (const s of [-1, 1]) w.solid(-LANE, 0, s * 420, -WALL.thick, 40, s * 422);

  for (const p of w.parts) { p.seal(); group.add(p.group); }
  under.scale.y = -1; group.add(under); group.scale.setScalar(c);
  group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = false; m.userData.noCast = m.userData.noReceiveShadow = true; });
  const metres = (b: THREE.Box3) => new THREE.Box3(b.min.clone().multiplyScalar(c), b.max.clone().multiplyScalar(c));
  return { group, under, colliders: w.solids.map(metres), platforms: w.floors.map(metres), top: (x, z) => w.top(x, z), counts: { gates: 12, foundations: COURSE.count } };
}
