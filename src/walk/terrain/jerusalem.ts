// The Jerusalem hills kit (walks spec §2.5), shared by the temple, the palace and Nehemiah so the three walks are
// recognisably the same place. One height function — Nehemiah's `naturalCubits`, defined once in ../jerusalem-terrain.ts
// and re-exported here as `jerusalemCubits` — plus what the spec adds to it: slopes over 22° break into horizontal limestone
// ledges 0.6–1.5 m high, 4–12 m apart (the bedding of the Judean hills); dry-stone agricultural terraces 1–1.8 m high on
// the Kidron and City of David slopes; terra rossa in pockets, pale outcrop, dry grass; far layers to the Mount of Olives
// and the wilderness ridges. Illustrative, not a survey.
//
// COORDINATES: Nehemiah's frame, in cubits: +x east, +z north, the temple summit near (135, 250), the City of David spur
// running south from it, the Kidron east of it and the Mount of Olives across the Kidron at about (540, 250). A walk in
// another frame passes its own origin (where its (0, 0) lies in this frame, in cubits) and its cubit.
import * as THREE from 'three';
import { buildGround } from './ground.ts';
import { addFarLayers } from '../render/farcards.ts';
import type { Stage } from '../render/stage.ts';
import { localNatural, naturalCubits, type JerusalemFrame } from '../jerusalem-terrain.ts';

const ss = THREE.MathUtils.smoothstep;

/** The shared natural surface, cubits, Nehemiah's frame. It is not a copy: it IS `naturalCubits` (src/walk/jerusalem-terrain.ts),
 *  the one height function the temple, the palace and Nehemiah stand on; this name is kept for the kit's callers. */
export const jerusalemCubits = naturalCubits;

/** Far layers for a Jerusalem walk (spec §2.5): the shared hills, in the walk's own frame and metres, baked into haze-separated
 *  silhouette cards from 520 m out to the Mount of Olives and the wilderness ridges. Replaces the old outer ring of geometry. */
export function addJerusalemFar(stage: Stage, frame: JerusalemFrame, cubit: number, eye = 1.6) {
  const c = cubit;
  return addFarLayers(stage, {
    height: (x, z) => localNatural(frame, x / c, z / c) * c + 30 * ss(Math.hypot(x, z), 1500, 4000) * (0.5 + 0.5 * Math.sin(x * 0.0011 + z * 0.0007)),
    bands: [[520, 1100], [1100, 2200], [2200, 4400], [4400, 9000]],
    eye,
    color: farColour,
  });
}

const C_GRASS = new THREE.Color('#b9a46a'), C_OUTCROP = new THREE.Color('#cdbfa3'), C_SOIL = new THREE.Color('#8a5a3c');
function farColour(x: number, z: number, _h: number, slope: number, out: THREE.Color) {
  return out.copy(C_GRASS).lerp(C_OUTCROP, ss(slope, 0.15, 0.4)).lerp(C_SOIL, 0.25 * (0.5 + 0.5 * Math.sin(x * 0.01 + z * 0.013)));
}

/** With the spec's ledges and terraces, metres; `cubit` converts. Slope-gated, so the summits and platforms stay smooth. */
export function jerusalemMetres(x: number, z: number, cubit: number): number {
  const xc = x / cubit, zc = z / cubit;
  const h = jerusalemCubits(xc, zc) * cubit;
  const e = 2;
  const sx = (jerusalemCubits(xc + e / cubit, zc) - jerusalemCubits(xc - e / cubit, zc)) * cubit / (2 * e);
  const sz = (jerusalemCubits(xc, zc + e / cubit) - jerusalemCubits(xc, zc - e / cubit)) * cubit / (2 * e);
  const slope = Math.hypot(sx, sz);
  // limestone ledges on slopes over 22° (tan 0.40): benches 0.6–1.5 m high every 4–12 m of height
  const ledge = ss(slope, 0.36, 0.5);
  const step = 1.1 + 0.4 * Math.sin(x * 0.013 + z * 0.011);
  const q = h / step;
  const benched = (Math.floor(q) + ss(q - Math.floor(q), 0.75, 1)) * step;
  // dry-stone terraces on the Kidron and City of David slopes (east and south-east of the summit), 1–1.8 m risers
  const kidron = ss(xc, 150, 230) * (1 - ss(xc, 420, 480)) * (1 - ss(Math.abs(zc - 100), 260, 380));
  const cod = ss(-zc, -150, 80) * (1 - ss(Math.abs(xc - 70), 90, 160));
  const terr = Math.max(kidron, cod) * ss(slope, 0.12, 0.25) * (1 - ledge);
  const tq = h / 1.4;
  const terraced = (Math.floor(tq) + ss(tq - Math.floor(tq), 0.82, 1)) * 1.4;
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h, benched, ledge * 0.85), terraced, terr * 0.9);
}

export interface JerusalemOptions {
  cubit: number;
  /** where this walk's (0, 0) lies in Nehemiah's frame, cubits */
  origin?: [number, number];
  /** level built ground (platforms, courts): return a height in metres to hold, or null for natural ground */
  level?: (x: number, z: number) => number | null;
  core?: number;
  extent?: number;
}

export function buildJerusalem(stage: Stage, o: JerusalemOptions) {
  const [ox, oz] = o.origin ?? [0, 0];
  const c = o.cubit;
  const natural = (x: number, z: number) => jerusalemMetres(x + ox * c, z + oz * c, c);
  const height = (x: number, z: number) => o.level?.(x, z) ?? natural(x, z);
  const slopeAt = (x: number, z: number) => Math.hypot(natural(x + 1, z) - natural(x - 1, z), natural(x, z + 1) - natural(x, z - 1)) / 2;
  const ground = buildGround({
    height, core: o.core ?? 140, extent: o.extent ?? 520,
    layer1: { id: 'desert-ground', albedo: '#8a5a3c', tile: 2.2 },     // terra rossa
    layer2: { id: 'rough-stone', albedo: '#cdbfa3', tile: 3 },         // pale limestone outcrop
    masks: {
      layer2: (x, z) => Math.min(1, ss(slopeAt(x, z), 0.18, 0.45) + 0.35 * (0.5 + 0.5 * Math.sin(x * 0.07) * Math.cos(z * 0.09))),
    },
  });
  ground.mesh.userData.lightmapPlanar = { x0: -90, z0: -90, size: 180 };
  stage.scene.add(ground.mesh);
  stage.addStatic(ground.mesh, { wear: false });
  stage.waitFor(ground.ready);
  const far = addFarLayers(stage, {
    height: (x, z) => jerusalemCubits((x / c) + ox, (z / c) + oz) * c + 30 * ss(Math.hypot(x, z), 1500, 4000) * (0.5 + 0.5 * Math.sin(x * 0.0011 + z * 0.0007)),
    bands: [[520, 1100], [1100, 2200], [2200, 4400], [4400, 9000]],
    eye: height(0, 0) + 1.6,
    color: farColour,
  });
  return { ground: ground.mesh, far, height, natural };
}
