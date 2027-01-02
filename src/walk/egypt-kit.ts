// Nile mud: brick laid in courses, plaster smeared by hand, whitewash. Worked out in the shader from metres in the uv; no picture is loaded. And the few shapes
// that only Egypt needs: a beehive silo, a wall that leans in toward its top, a doorway with a hollow cornice, a flat-roofed house.
import * as THREE from 'three';
import { Faces } from './jericho-kit.ts';
import { rnd } from './voyage-plan.ts';
import { Bag, box, round, sheet, v } from './voyage-kit.ts';
import { solid } from './egypt-plan.ts';

export { Faces };
const GLSL = /* glsl */`
  varying vec2 vWall; varying vec2 vEarth; float wBump = 0.0;
  float eh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float en(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); return mix(mix(eh(i), eh(i+vec2(1,0)), u.x), mix(eh(i+vec2(0,1)), eh(i+vec2(1,1)), u.x), u.y); }
  float ef(vec2 p){ return en(p) * 0.55 + en(p * 2.13 + 7.7) * 0.29 + en(p * 4.6 + 3.1) * 0.16; }`;
/** `bare`: how much of the brick shows through the plaster, 0 to 1 */
export function mud(name: string, color: THREE.ColorRepresentation, bare: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name, color, roughness: 0.94, side: THREE.DoubleSide }); m.userData.noWear = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uBare = { value: bare };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 earth; varying vec2 vWall; varying vec2 vEarth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = uv; vEarth = earth;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uBare;\n${GLSL}`)
      .replace('#include <map_fragment>', /* glsl */`{
        vec2 p = vWall; float fp = max(length(fwidth(p)), 1e-4), near = 1.0 - smoothstep(0.012, 0.045, fp), a = ef(p * vec2(0.33, 0.45) + 11.0 * vEarth.x), b = ef(p * vec2(1.9, 1.3) + 4.0);
        // plaster: broad sweeps of the hand, straw, a dark foot where the wet climbs, streaks under the top
        vec3 base = diffuseColor.rgb * (1.0 + 0.42 * vEarth.x), pl = base * (0.80 + 0.30 * a + 0.12 * b);
        vec2 st = p * vec2(31.0, 11.0) + 4.0 * vec2(en(p * 3.0), en(p * 3.0 + 5.0)); float straw = step(0.91, eh(floor(st))) * (1.0 - smoothstep(0.10, 0.22, abs(fract(st.x) - 0.5))) * (1.0 - smoothstep(0.004, 0.014, fp));
        pl = mix(pl, vec3(0.62, 0.50, 0.30), 0.45 * straw);
        // brick under it: courses of eleven centimetres, each brick of its own mud
        float row = floor(p.y / 0.115), bu = p.x / 0.36 + 0.5 * mod(row, 2.0), id = eh(vec2(floor(bu), row)); vec2 j = vec2((0.5 - abs(fract(bu) - 0.5)) * 0.36, (0.5 - abs(fract(p.y / 0.115) - 0.5)) * 0.115);
        float jd = min(j.x, j.y) + 0.006 * (en(p * 22.0) - 0.5), seam = 1.0 - smoothstep(0.003, 0.013 + fp, jd);
        vec3 br = vec3(0.262, 0.196, 0.134) * (1.0 + 0.3 * vEarth.x) * mix(1.0, 0.74 + 0.52 * id, near) * (0.84 + 0.32 * a); br = mix(br, vec3(0.36, 0.285, 0.20), 0.6 * seam * near);
        float gone = smoothstep(0.49, 0.545, ef(p * vec2(0.55, 0.8) + 27.0 * vEarth.x + 9.0) * 0.72 + 0.32 * en(p * 3.3) + (uBare - 0.5) * 0.62);
        vec3 col = mix(pl, br, gone);
        col *= 1.0 - 0.26 * (1.0 - smoothstep(0.0, 1.0, p.y - 0.45 * en(vec2(p.x * 0.9, 1.0)))); col *= 1.0 - 0.10 * smoothstep(0.55, 0.85, en(vec2(p.x * 2.6, p.y * 0.16)));
        wBump = mix(0.010 * b + 0.0025 * en(p * 26.0) * near, -0.011 + 0.010 * smoothstep(0.0, 0.016, jd) * near + 0.004 * id * near, gone); diffuseColor.rgb = col; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 ex = dFdx(-vViewPosition), ey = dFdy(-vViewPosition), r1 = cross(ey, normal), r2 = cross(normal, ex); float det = dot(ex, r1);
          vec3 g = sign(det) * (dFdx(wBump) * r1 + dFdy(wBump) * r2) / max(abs(det), 1e-8); normal = normalize(normal - clamp(g, -0.8, 0.8) * (1.0 - smoothstep(18.0, 60.0, length(vViewPosition)))); }`);
  };
  m.customProgramCacheKey = () => 'egypt-mud'; return m;
}
export function muds() {
  return { brick: mud('Mud brick', '#8d7152', 0.95), plaster: mud('Mud plaster', '#a98a64', 0.3), smooth: mud('Smooth mud', '#b3946c', 0.16), white: mud('Whitewash', '#d6c8ac', 0.24) };
}
export type Muds = ReturnType<typeof muds>;
export type Skin = keyof Muds;
type P3 = [number, number, number];

/** everything of one place, gathered by stuff */
export class Works {
  readonly faces: Record<Skin, Faces> = { brick: new Faces(), plaster: new Faces(), smooth: new Faces(), white: new Faces() };
  readonly bag = new Bag(); readonly solids: THREE.Box3[] = []; private n = 0;
  constructor(readonly phone: boolean) {}
  next() { return ++this.n; }
  hard(x: number, y: number, z: number, w: number, h: number, d: number) { this.solids.push(solid(x, y, z, w, h, d)); }
  /** an upright block, its corners worn round; lean: how far each face comes in at the top */
  block(skin: Skin, x: number, y: number, z: number, w: number, h: number, d: number, o: { lean?: number; r?: number; tone?: number; hard?: boolean } = {}) {
    const f = this.faces[skin], i = this.next(); f.tone = o.tone ?? (rnd(i, 401) - 0.5) * 0.24; f.block(x, y, z, w, h, d, 0, { r: o.r ?? 0.07, lean: o.lean ?? 0, u: rnd(i, 402) * 40, v: y }); if (o.hard !== false) this.hard(x, y, z, w, h, d);
  }
  /** a long wall cut into lengths, so that its line and its head are not ruled; along x or along z */
  wall(skin: Skin, x0: number, z0: number, x1: number, z1: number, t: number, h: number, o: { base?: number; lean?: number; round?: boolean } = {}) {
    const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0, n = Math.max(2, Math.round(L / (this.phone ? 1.5 : 0.8))), k = this.next(), f = this.faces[skin], base = o.base ?? 0, lean = o.lean ?? 0.1; f.tone = (rnd(k, 403) - 0.5) * 0.16;
    const rows: { p: P3; u: number; v: number }[][] = [], mid = along ? (z0 + z1) / 2 : (x0 + x1) / 2;
    for (let i = 0; i <= n; i++) {
      const u = i / n * L, a = (along ? x0 : z0) + u, w = 0.035 * Math.sin(u * 0.9 + k) + 0.03 * Math.sin(u * 2.3 + k * 2), y = base + h + 0.045 * Math.sin(u * 0.7 + k * 3) + 0.03 * Math.sin(u * 2.9 + k), half = t / 2, top = half - lean;
      const q: [number, number][] = [[-half, base - 0.3], [-half, base], [-top, y - 0.14], [-top * 0.72, y - 0.02], [0, y + 0.02], [top * 0.72, y - 0.02], [top, y - 0.14], [half, base], [half, base - 0.3]]; let run = 0;
      rows.push(q.map(([c, yy], j) => { if (j) run += Math.hypot(c - q[j - 1]![0], yy - q[j - 1]![1]); const e = mid + c + w; return { p: (along ? [a, yy, e] : [e, yy, a]) as P3, u: u + k * 3.7, v: j < 3 ? yy : j > 5 ? yy : base + h + Math.abs(c) }; }));
    }
    f.loft(rows, along); this.hard((x0 + x1) / 2, base - 0.3, (z0 + z1) / 2, along ? L : t, h + 0.35, along ? t : L);
    if (h > 1.5) for (const e of [0, L]) { const a = (along ? x0 : z0) + e; if (along) this.block(skin, a, base - 0.3, mid, 0.5, h + 0.28, t * 0.98, { lean, tone: f.tone, r: 0.12, hard: false }); else this.block(skin, mid, base - 0.3, a, t * 0.98, h + 0.28, 0.5, { lean, tone: f.tone, r: 0.12, hard: false }); }
  }
  timber(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c = '#7d5c38') { this.bag.add('beam', box(x0, x1, y0, y1, z0, z1), c); }
  pole(a: P3, b: P3, r: number, c = '#8a6a44') { this.bag.add('beam', round([v(a), v([(a[0] + b[0]) / 2 + r * 0.4, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + r * 0.3]), v(b)], (t) => r * (1.05 - 0.14 * t), this.phone ? 6 : 8, true), c); }
  /** a dark opening: a thin board a little before the wall. `way` is the side it looks to */
  hole(x: number, y: number, z: number, w: number, h: number, way: 'n' | 's' | 'e' | 'w', c = '#17100a') { const a = way === 'n' || way === 's', o = way === 's' || way === 'e' ? 1 : -1; this.bag.add('plain', a ? box(x - w / 2, x + w / 2, y, y + h, z + o * 0.004 - 0.006, z + o * 0.004 + 0.006) : box(x + o * 0.004 - 0.006, x + o * 0.004 + 0.006, y, y + h, z - w / 2, z + w / 2), c); }
  /** a door of boards in a frame */
  door(x: number, y: number, z: number, w: number, h: number, way: 'n' | 's' | 'e' | 'w', stone = false) {
    const a = way === 'n' || way === 's', o = way === 's' || way === 'e' ? 1 : -1, slab = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, c: string) => { const e = [Math.min(o * d0, o * d1), Math.max(o * d0, o * d1)] as const; if (a) this.timber(x + u0, x + u1, y + y0, y + y1, z + e[0], z + e[1], c); else this.timber(x + e[0], x + e[1], y + y0, y + y1, z + u0, z + u1, c); };
    this.hole(x, y, z, w, h, way); const n = Math.max(3, Math.round(w / 0.2)); for (let i = 0; i < n; i++) slab(-w / 2 + i * w / n + 0.006, -w / 2 + (i + 1) * w / n - 0.006, 0.03, h - 0.02, 0.012, 0.05, ['#7c5a34', '#8a663c', '#6f4f2d'][(i + this.next()) % 3]!);
    for (const q of [0.2, 0.78]) slab(-w / 2 + 0.03, w / 2 - 0.03, h * q, h * q + 0.09, 0.05, 0.085, '#604326');
    const f: [number, number, number, number][] = [[-w / 2 - 0.15, -w / 2, 0, h + 0.02], [w / 2, w / 2 + 0.15, 0, h + 0.02], [-w / 2 - 0.22, w / 2 + 0.22, h, h + 0.17]]; for (const [u0, u1, y0, y1] of f) { const b = a ? box(x + u0, x + u1, y + y0, y + y1, z + Math.min(0, o * 0.1), z + Math.max(0, o * 0.1)) : box(x + Math.min(0, o * 0.1), x + Math.max(0, o * 0.1), y + y0, y + y1, z + u0, z + u1); this.bag.add(stone ? 'plain' : 'beam', b, stone ? '#cfc2a4' : '#6c4c2b'); }
  }
  /** a beehive of brick, smeared with mud, with a hatch at its foot to the south and a window to the terrace behind */
  silo(x: number, z: number, r: number, h: number, radius: (t: number) => number, windowY: number) {
    const f = this.faces.smooth, k = this.next(), nr = this.phone ? 14 : 26, ns = this.phone ? 24 : 44; f.tone = (rnd(k, 404) - 0.5) * 0.22; const rows: { p: P3; u: number; v: number }[][] = []; let run = 0;
    for (let i = 0; i <= nr; i++) { const t = Math.min(0.9995, (i / nr) ** 0.82), q = Math.max(0.05, radius(t)), y = t * h; if (i) { const a = rows[i - 1]![0]!.p; run += Math.hypot(y - a[1], q - (Math.hypot(a[0] - x, a[2] - z))); } rows.push(Array.from({ length: ns + 1 }, (_, j) => { const a = -Math.PI / 2 + j / ns * 2 * Math.PI, w = 1 + 0.008 * Math.sin(a * 3 + k + y) + 0.006 * Math.sin(y * 2.3 + a * 2 + k * 2); return { p: [x + Math.cos(a) * q * w, y - (i ? 0 : 0.3), z + Math.sin(a) * q * w] as P3, u: (a + 2) * r * 0.9 + k * 5.3, v: run }; })); }
    f.loft(rows, false);
    // a ring of brick round the crown, closed with a mud lid
    const c = this.faces.brick; c.tone = 0; for (let j = 0, n = this.phone ? 10 : 16; j < n; j++) { const a = j / n * 6.283; c.block(x + Math.cos(a) * 0.5, h * 0.985, z + Math.sin(a) * 0.5, 0.16, 0.16, 0.24, -a, { r: 0.03, u: j * 0.3 }); }
    // the hatch: a sill, two jambs, a lintel, and a sliding board
    const face = radius(0.1), hz = z + face - 0.05; for (const s of [-1, 1]) this.block('brick', x + s * 0.60, 0, hz, 0.30, 1.35, 0.55, { hard: false }); this.block('brick', x, 1.3, hz, 1.5, 0.30, 0.55, { hard: false }); this.block('brick', x, 0, hz, 0.95, 0.42, 0.6, { hard: false });
    // the window on the back, toward the terrace
    const wr = radius(windowY / h); this.hole(x, windowY, z - wr - 0.16, 0.66, 0.56, 'n'); for (const s of [-1, 1]) this.block('brick', x + s * 0.43, windowY - 0.06, z - wr + 0.06, 0.2, 0.72, 0.46, { hard: false }); this.block('brick', x, windowY - 0.2, z - wr + 0.02, 1.06, 0.2, 0.54, { hard: false }); this.block('brick', x, windowY + 0.56, z - wr + 0.16, 1.06, 0.18, 0.42, { hard: false });
    this.block('brick', x, windowY - 0.64, z - wr - 0.06, 1.0, 0.46, 0.6, { hard: false }); // it stands on a footing on the terrace
    this.solids.push(solid(x, 0, z, r * 1.72, h * 0.9, r * 1.72), solid(x, 0, z, r * 2, h * 0.7, r * 1.1), solid(x, 0, z, r * 1.1, h * 0.7, r * 2));
  }
  /** a doorway of pale stone with the round moulding and the hollow cornice of Egypt, for a wall that runs along z */
  portal(x: number, z0: number, z1: number, h: number, t: number) {
    const stone = '#d3c6a8', mid = (z0 + z1) / 2, w = z1 - z0; for (const [z, s] of [[z0, -1], [z1, 1]] as const) { this.block('white', x, -0.3, z + s * 0.45, t + 0.3, h + 0.3, 0.9, { lean: 0.05, tone: 0.05 }); }
    this.bag.add('plain', box(x - t / 2 - 0.16, x + t / 2 + 0.16, h - 0.02, h + 0.56, z0 - 0.92, z1 + 0.92), stone); for (const s of [-1, 1]) {
      const X = x + s * (t / 2 + 0.16); this.bag.add('plain', round([v([X, h + 0.60, z0 - 0.95]), v([X, h + 0.60, z1 + 0.95])], 0.07, 8, true), '#c2b28e');
      // the hollow: a quarter round that swings out
      this.bag.add('plain', sheet(1, 7, (u, q) => { const a = q * Math.PI / 2; return [X - s * 0.02 + s * 0.34 * (1 - Math.cos(a)), h + 0.66 + 0.52 * Math.sin(a), (u ? z1 + 0.95 + 0.34 * (1 - Math.cos(a)) : z0 - 0.95 - 0.34 * (1 - Math.cos(a)))]; }, undefined, s < 0), (_x, _y, z) => { const k = Math.floor((z + 100) / 0.21) % 4; return ([[0.50, 0.42, 0.29], [0.21, 0.29, 0.27], [0.50, 0.42, 0.29], [0.36, 0.17, 0.10]] as const)[k]!; });
    }
    this.bag.add('plain', box(x - t / 2 - 0.5, x + t / 2 + 0.5, h + 1.18, h + 1.34, mid - w / 2 - 1.3, mid + w / 2 + 1.3), stone); this.bag.add('plain', box(x - t / 2 - 0.1, x + t / 2 + 0.1, h + 0.5, h + 1.2, z0 - 0.85, z1 + 0.85), stone);
    this.hard(x, h, mid, t + 1, 1.4, w + 2);
  }
  /** a flat-roofed house; `face`: the side its door is on */
  home(x: number, z: number, w: number, d: number, h: number, face: 'n' | 's' | 'e' | 'w', o: { upper?: boolean; awning?: boolean } = {}) {
    const k = this.next(), skins: Skin[] = ['plaster', 'smooth', 'plaster', 'white', 'smooth'], skin = skins[Math.floor(rnd(k, 405) * 5)]!, tone = (rnd(k, 406) - 0.5) * 0.34; this.block(skin, x, -0.3, z, w, h + 0.3, d, { lean: 0.1, tone });
    const rim = (cx: number, cz: number, rw: number, rd: number, y: number) => this.block(skin, cx, y, cz, rw, 0.42, rd, { r: 0.09, tone });
    const ring = (cx: number, cz: number, rw: number, rd: number, y: number) => { rim(cx, cz - rd / 2 + 0.22, rw - 0.2, 0.22, y); rim(cx, cz + rd / 2 - 0.22, rw - 0.2, 0.22, y); rim(cx - rw / 2 + 0.22, cz, 0.22, rd - 0.2, y); rim(cx + rw / 2 - 0.22, cz, 0.22, rd - 0.2, y); }; ring(x, z, w, d, h - 0.04);
    // ends of the palm logs that carry the roof
    for (let i = 0, n = Math.round(w / 0.85); i < n; i++) for (const s of [-1, 1]) { const a = x - w / 2 + 0.5 + (w - 1) * i / (n - 1); this.pole([a, h - 0.36, z + s * (d / 2 - 0.14)], [a + 0.01, h - 0.37, z + s * (d / 2 + 0.16)], 0.075, '#77593a'); }
    const ew = face === 'e' || face === 'w', o1 = face === 's' || face === 'e' ? 1 : -1, off = (rnd(k, 407) - 0.5) * (ew ? d : w) * 0.4, dx = ew ? x + o1 * (w / 2 - 0.045) : x + off, dz = ew ? z + off : z + o1 * (d / 2 - 0.045); this.door(dx, 0, dz, 0.95, 1.9, face, skin === 'white');
    // small windows high in the walls, barred with sticks
    for (const way of ['n', 's', 'e', 'w'] as const) for (const s of [-1, 1]) { if (rnd(k * 9 + s, way.charCodeAt(0)) < 0.35) continue; const a = way === 'n' || way === 's', q = way === 's' || way === 'e' ? 1 : -1, u = s * (a ? w : d) * 0.3, wx = a ? x + u : x + q * (w / 2 - 0.07), wz = a ? z + q * (d / 2 - 0.07) : z + u; if (way === face && Math.abs(u - off) < 1) continue; this.hole(wx, h - 1.25, wz, 0.5, 0.42, way); for (const b of [-0.15, 0, 0.15]) this.pole(a ? [wx + b, h - 1.26, wz + q * 0.03] : [wx + q * 0.03, h - 1.26, wz + b], a ? [wx + b, h - 0.82, wz + q * 0.03] : [wx + q * 0.03, h - 0.82, wz + b], 0.017); }
    if (o.upper) { const uw = w * 0.5, ud = d * 0.62, ux = x - w / 2 + uw / 2 + 0.3, uz = z; this.block(skin, ux, h - 0.1, uz, uw, 2.3, ud, { lean: 0.07, tone }); ring(ux, uz, uw, ud, h + 2.12); this.door(ux + uw / 2 - 0.04, h + 0.02, uz, 0.8, 1.65, 'e'); this.hole(ux, h + 1.2, uz + ud / 2 - 0.05, 0.5, 0.42, 's'); }
    else if (rnd(k, 408) > 0.4) { // the wind catcher that lets the north wind into the house
      const ux = x + w * 0.2, uz = z - d * 0.1; this.block(skin, ux, h - 0.05, uz, 1.1, 0.5, 1.3, { tone }); this.hole(ux, h + 0.2, uz - 0.64, 0.8, 0.28, 'n'); }
    if (o.awning) { const s = o.upper ? 1 : -1, ax = x + s * w * 0.22, az = z; for (const a of [-1.1, 1.1]) for (const b of [-0.9, 0.9]) this.pole([ax + a, h, az + b], [ax + a * 0.97, h + 1.85, az + b], 0.04); this.mat(ax, h + 1.9, az, 2.7, 2.3); }
    return skin;
  }
  /** a mat of reeds laid over poles */
  mat(x: number, y: number, z: number, w: number, d: number) { const k = this.next(); this.bag.add('sack', sheet(6, 5, (u, t) => [x + (u - 0.5) * w, y - 0.07 * Math.sin(u * 12.5) ** 2 + 0.03 * Math.sin(t * 9 + k), z + (t - 0.5) * d], (u, t) => [u * w, t * d], true), '#c3a566'); this.bag.add('sack', sheet(6, 5, (u, t) => [x + (u - 0.5) * w, y - 0.02 - 0.07 * Math.sin(u * 12.5) ** 2 + 0.03 * Math.sin(t * 9 + k), z + (t - 0.5) * d], (u, t) => [u * w, t * d]), '#8f7745'); }
  /** a broad basket coiled of palm leaf, heaped with grain when `fill` is given */
  basket(x: number, y: number, z: number, r: number, fill?: string) { basketOn(this.bag, x, y, z, r, this.phone, fill); this.hard(x, y, z, r * 1.7, r * 1.2, r * 1.7); }
  build(name: string, skins: Muds, stuffs: Record<'plank' | 'beam' | 'rope' | 'sail' | 'sack' | 'plain', THREE.Material>) {
    const g = new THREE.Group(); g.name = name; for (const k of Object.keys(this.faces) as Skin[]) if (!this.faces[k].empty) g.add(this.faces[k].build(skins[k], `${name}: ${k}`)); g.add(this.bag.join(`${name}: timber and clay`, stuffs)); g.traverse((o) => { o.userData = { ...o.userData, noLightmap: true, noWear: true }; }); return g;
  }
}
/** a broad basket of coiled palm leaf */
export function basketOn(bag: Bag, x: number, y: number, z: number, r: number, phone: boolean, fill?: string) {
  const n = phone ? 5 : 8, seg = phone ? 12 : 20; for (let i = 0; i < n; i++) { const t = i / (n - 1), q = r * (0.60 + 0.40 * t ** 0.7); bag.add('rope', round(Array.from({ length: seg + 1 }, (_, k) => v([x + q * Math.cos(k / seg * 6.283), y + 0.02 + t * r * 0.95, z + q * Math.sin(k / seg * 6.283)])), r * (phone ? 0.13 : 0.08), 5), i % 3 === 1 ? '#8f6b3a' : '#c9a765'); }
  bag.add('plain', new THREE.CircleGeometry(r * 0.66, seg).rotateX(-Math.PI / 2).translate(x, y + 0.015, z), '#8a6c3e');
  if (fill) bag.add('plain', new THREE.SphereGeometry(r * 0.97, seg, 6, 0, 6.3, 0, 1.5).scale(1, 0.40, 1).translate(x, y + r * 0.86, z), (a, b, c, i) => { const k = (0.72 + 0.4 * rnd(i, 409)) * (1 + 0 * (a + b + c)); return [0.60 * k, 0.40 * k, 0.155 * k]; });
}
