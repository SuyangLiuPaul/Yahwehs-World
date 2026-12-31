// What only this walk needs: its stone and wood, the two carvings the text names (palm trees; cherubim with a man's face and a young lion's, 41:18-19), and
// running water. All made in code, in cubits.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { masonryMaterial } from './jerusalem-masonry.ts';
import { plasterMaterial, timberMaterial } from './jerusalem-surfaces.ts';
import { castBronze, libraryMaterial } from './library/materials.ts';
import { loadModel } from './render/life.ts';

export function ezekielMaterials(cubit: number) {
  const c = () => cubit;
  const wood = (name: string, albedo: string, tile: number) => libraryMaterial('acacia-wood', { tile, albedo, roughness: [0.5, 0.78], name });
  return {
    wall: masonryMaterial({ kind: 'sawn', color: '#d6c39b', course: 1.5, drafted: true, len: [3, 6.5], groundY: -4, wallH: 26, roughness: 0.84 }, c),
    gate: masonryMaterial({ kind: 'sawn', color: '#e0d0ac', course: 1.7, len: [2.6, 5.6], groundY: -3.5, wallH: 30, roughness: 0.78 }, c),
    room: masonryMaterial({ kind: 'sawn', color: '#d9c7a1', course: 1.25, len: [2, 4.4], groundY: 0, wallH: 22, roughness: 0.84 }, c),
    house: masonryMaterial({ kind: 'sawn', color: '#ece0c4', course: 2.1, len: [4, 8.5], groundY: 4, wallH: 48, roughness: 0.68 }, c),
    dressed: masonryMaterial({ kind: 'sawn', color: '#eadfc6', course: 5.2, len: [40, 60], groundY: -100, wallH: 300, roughness: 0.72 }, c),
    step: masonryMaterial({ kind: 'sawn', color: '#d5c5a2', course: 40, len: [4, 9], groundY: -100, wallH: 200, roughness: 0.84 }, c),
    court: masonryMaterial({ kind: 'sawn', color: '#c6b48e', course: 3.6, len: [3.4, 7.4], groundY: -100, wallH: 300, roughness: 0.88 }, c),
    pavement: masonryMaterial({ kind: 'sawn', color: '#dbccaa', course: 2.2, len: [2.2, 4.2], groundY: -100, wallH: 300, roughness: 0.8 }, c),
    fine: masonryMaterial({ kind: 'sawn', color: '#e4d6b8', course: 2.8, len: [2.8, 5.4], groundY: -100, wallH: 300, roughness: 0.74 }, c),
    roof: plasterMaterial('#cdbd99', c),
    altar: masonryMaterial({ kind: 'sawn', color: '#d3c3a2', course: 1, len: [2.4, 5], groundY: 4, wallH: 14, roughness: 0.88 }, c),
    cedar: timberMaterial('#8a5a38', c),
    cedarDark: timberMaterial('#6b4429', c),
    panel: wood('Interior panelling', '#62492c', 1.4),
    carved: wood('Interior carving', '#97774a', 0.9),
    relief: carvedWood(libraryMaterial('acacia-wood', { tile: 2.6, albedo: '#93784c', roughness: [0.5, 0.78], normalScale: 0.22, name: 'Interior relief' })),
    floorWood: wood('Interior boards', '#5c4a30', 1.8),
    bronze: castBronze({ tile: 1.2, name: 'Hooks and pots', patina: 0.3 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2a241d', roughness: 1, metalness: 0, name: 'Openings' }),
    ash: new THREE.MeshStandardMaterial({ color: '#4a423b', roughness: 1, metalness: 0, name: 'Ash' }),
    log: libraryMaterial('weathered-timber', { tile: 1, albedo: '#8c7355', roughness: [0.75, 0.92], name: 'Cut wood' }),
  };
}
/** Carved wood rubbed smooth: the grain is only a breath on it, or the light along a wall turns it into hair. The shade kept in the points is held to its own
 *  range: at the very edge of a triangle the chip reads past its corners, and a few points came out black. */
function carvedWood(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.vertexColors = true;
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\n{ float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb*=mix(1.,clamp(.215/max(l,.02),.4,2.4),.6); }\n#endif').replace('#include <color_fragment>', 'vec3 bareWood=diffuseColor.rgb;\n#include <color_fragment>\ndiffuseColor.rgb=clamp(diffuseColor.rgb,bareWood*.16,bareWood);'); };
  m.customProgramCacheKey = () => 'ezekiel-carved-wood'; return m;
}
export type EzekielMaterials = ReturnType<typeof ezekielMaterials>;

// ── carvings ───────────────────────────────────────────────────────────────────────────────
type P2 = [number, number];
const raise = (pts: P2[], depth: number, bevel: number, z = 0): THREE.BufferGeometry => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, steps: 1 });
  g.deleteAttribute('uv'); return g.translate(0, 0, z);
};
const join = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const g = mergeGeometries(parts.map((p) => { const q = p.index ? p.toNonIndexed() : p; for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); return q; }))!;
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2)); return g;
};
/** A long leaf from (x, y) at an angle, bent down by `bend`, broadest at `belly` of its length. */
function leaf(x: number, y: number, angle: number, long: number, wide: number, bend: number, belly = 0.42, n = 7): P2[] {
  const mid: P2[] = [], left: P2[] = [], right: P2[] = [];
  let a = angle, px = x, py = y;
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = wide * Math.sin(Math.PI * Math.min(1, t < belly ? 0.12 + t / belly * 0.38 : 0.5 + (t - belly) / (1 - belly) * 0.5));
    mid.push([px, py]); left.push([px - Math.sin(a) * w, py + Math.cos(a) * w]); right.push([px + Math.sin(a) * w, py - Math.cos(a) * w]);
    px += Math.cos(a) * long / n; py += Math.sin(a) * long / n; a += (Math.cos(angle) >= 0 ? -1 : 1) * bend / n;
  }
  return [...right, ...left.reverse()];
}

/** A palm tree in low relief, one unit high, facing +z from the wall at z = 0. */
export function palmRelief(light: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], crown = 0.66, rings = light ? 5 : 11;
  for (let i = 0; i < rings; i++) {
    const a = i / rings, b = (i + 1) / rings, w0 = 0.043 - a * 0.014, w1 = 0.043 - b * 0.014 + 0.007;
    parts.push(raise([[-w0, a * crown], [w0, a * crown], [w1, b * crown], [-w1, b * crown]], 0.024, 0.006));
  }
  parts.push(raise([[-0.1, 0], [0.1, 0], [0.065, 0.035], [-0.065, 0.035]], 0.016, 0.006));
  const n = light ? 7 : 11, seg = light ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), angle = Math.PI * (1.07 - 1.14 * t), up = Math.sin(angle);
    parts.push(raise(leaf(0, crown, angle, 0.3 + 0.07 * Math.max(0, up), 0.028, 0.55 + 0.8 * (1 - Math.abs(up)), 0.4, seg), 0.016 + 0.01 * (i % 2), 0.007));
  }
  for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(0.034, light ? 6 : 10, light ? 4 : 7); g.scale(0.8, 1.35, 0.6); parts.push(g.translate(s * 0.066, crown - 0.075, 0.018)); }
  return shaded(join(parts), 0.034);
}

/** The cherub is cut offline from our own meshes (scripts/bake-ezekiel-cherub.mjs); until it is here, a plain board of its size holds the place. */
export const cherubBlank = (): THREE.BufferGeometry => shaded(join([raise([[-0.1, 0], [0.1, 0], [0.08, 0.6], [-0.08, 0.6]], 0.02, 0.006)]), 0.03);
/** The cherub itself: a man's face to the left and a young lion's to the right (41:18-19), with its own shade in the hollows. One unit high. */
export async function cherubRelief(light: boolean): Promise<THREE.BufferGeometry> {
  const { scene } = await loadModel(`/models/cherubim/relief-two-faces${light ? '-s' : ''}.glb`); scene.updateMatrixWorld(true);
  let g: THREE.BufferGeometry | null = null; scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) g ??= fullFloat(m.geometry).applyMatrix4(m.matrixWorld); });
  if (!g) throw Error('no cherub'); return g;
}
/** packed whole numbers opened out, so the geometry can be moved without losing its places */
function fullFloat(from: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = from.getAttribute('position').count; g.setIndex(from.index!.clone());
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3]] as const) { const a = from.getAttribute(name), out = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) out[i * size + k] = a.getComponent(i, k); g.setAttribute(name, new THREE.BufferAttribute(out, size)); }
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g;
}
/** Darker toward the board a carving stands on. */
function shaded(g: THREE.BufferGeometry, high: number): THREE.BufferGeometry {
  const p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(0.34 + 0.62 * THREE.MathUtils.clamp(p.getZ(i) / high, 0, 1), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

// ── water ──────────────────────────────────────────────────────────────────────────────────
/** A strip of running water. uv.x runs down the stream in cubits, uv.y across from -1 to 1; the attribute `deep` is 0 at the ankle and 1 where nobody can cross. */
export function waterMaterial(): { material: THREE.MeshStandardMaterial; time: { value: number } } {
  const time = { value: 0 };
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.09, metalness: 0, transparent: true, name: 'River water' });
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.uFlow = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float deep; varying float vDeep; varying vec2 vRun; varying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = deep; vRun = uv; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vDeep; varying vec2 vRun; varying vec3 vWp; uniform float uFlow;
float wh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f); return mix(mix(wh(i), wh(i+vec2(1,0)), u.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), u.x), u.y); }
float wf(vec2 p){ float slow = 1.0 - abs(vRun.y) * 0.55; vec2 q = vec2(p.x - uFlow * 2.3 * slow, p.y); return wn(q * vec2(0.55, 1.3)) * 0.55 + wn(q * vec2(1.5, 3.1) + 7.0) * 0.3 + wn(vec2(p.x - uFlow * 3.4, p.y) * vec2(3.6, 6.0)) * 0.15; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float edge = smoothstep(0.62, 1.0, abs(vRun.y)), body = clamp(vDeep * (1.0 - edge * 0.75), 0.0, 1.0);
  float ripple = wf(vWp.xz * 1.9);
  vec3 bed = vec3(0.30, 0.25, 0.165) * (0.7 + 0.55 * wn(vWp.xz * 4.4)), sea = vec3(0.028, 0.088, 0.082);
  diffuseColor.rgb = mix(mix(bed, vec3(0.055, 0.15, 0.15), 0.35 + 0.5 * smoothstep(0.02, 0.12, vDeep)), sea, smoothstep(0.03, 0.75, body));
  float foam = smoothstep(0.60, 0.78, ripple) * (0.32 - 0.26 * smoothstep(0.1, 0.6, vDeep));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.78, 0.76), foam);
  diffuseColor.a = mix(0.72, 0.97, smoothstep(0.0, 0.4, body)) * (1.0 - smoothstep(0.93, 1.0, abs(vRun.y)) * 0.8); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float away = length(cameraPosition - vWp), k = 1.9, e = 0.06 + away * 0.0016; vec2 p = vWp.xz * k; float a = wf(p), b = wf(p + vec2(e, 0.0)), c = wf(p + vec2(0.0, e));
  vec3 bend = vec3(-(b - a) / e, 0.0, -(c - a) / e) * 0.13 / (1.0 + away * 0.012);
  normal = normalize(normal + (viewMatrix * vec4(bend, 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => 'ezekiel-water-1';
  return { material: m, time };
}
/** A ribbon of water along a line of points: [x, y, z, half width, depth 0-1]. */
export function ribbon(points: [number, number, number, number, number][], across = 6): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], deep: number[] = [], index: number[] = [], row = across + 1; let run = 0;
  points.forEach(([x, y, z, half, d], i) => {
    const a = points[Math.max(0, i - 1)]!, b = points[Math.min(points.length - 1, i + 1)]!, L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L;
    if (i) run += Math.hypot(x - points[i - 1]![0], y - points[i - 1]![1], z - points[i - 1]![2]);
    for (let k = 0; k <= across; k++) { const v = k / across * 2 - 1; pos.push(x + nx * v * half, y, z + nz * v * half); uv.push(run, v); deep.push(d); }
    if (i) for (let k = 0; k < across; k++) { const p = (i - 1) * row + k, q = i * row + k; index.push(p, p + 1, q, q, p + 1, q + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 1));
  g.setIndex(index); g.computeVertexNormals(); return g;
}
