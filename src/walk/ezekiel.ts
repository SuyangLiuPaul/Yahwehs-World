// The temple Ezekiel was shown "in visions of God" (Ezekiel 40-48): the page's one call for everything that is built.
import * as THREE from 'three';
import { boxToWorld, figureToWorld, planToWorld, pointToWorld } from './herod-compass.ts';
import { many, Works } from './herod-kit.ts';
import { buildCourts } from './ezekiel-courts.ts';
import { eastLeaves, windows, type Decor } from './ezekiel-gates.ts';
import { buildHouse } from './ezekiel-house.ts';
import { buildEzekielLife, ezekielPeople } from './ezekiel-life.ts';
import { CUBIT, footing, HALF } from './ezekiel-plan.ts';
import { cherubBlank, cherubRelief, ezekielMaterials, palmRelief } from './ezekiel-surfaces.ts';

export { CUBIT };

export function buildEzekiel(opts: { phone?: boolean; cameras?: { x: number; z: number }[] } = {}) {
  const c = CUBIT, phone = !!opts.phone, group = new THREE.Group(), unit = new THREE.Group(), w = new Works();
  group.name = "Ezekiel's temple"; unit.scale.setScalar(c); group.add(unit);
  const M = ezekielMaterials(c), d: Decor = { palms: [], windows: [] };
  const courts = buildCourts(w, unit, M, phone, d), house = buildHouse(w, unit, M, phone, d);
  for (const p of w.parts) unit.add(p.seal());
  // the reliefs are cut in cells, so what is behind the eye is not drawn
  const cells = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[]) => {
    const by = new Map<string, THREE.Matrix4[]>(); for (const m of list) { const k = `${Math.floor(m.elements[12]! / 90)}:${Math.floor(m.elements[14]! / 90)}`; by.set(k, [...(by.get(k) ?? []), m]); }
    for (const l of by.values()) many(unit, name, geo, mat, l);
  };
  const palm = palmRelief(phone), cherub = cherubBlank();
  cells('Carved palm trees', palm, M.dressed, d.palms);
  { const by = new Map<string, THREE.Matrix4[]>(); for (const m of d.windows) { const k = `${Math.floor(m.elements[12]! / 90)}:${Math.floor(m.elements[14]! / 90)}`; by.set(k, [...(by.get(k) ?? []), m]); } for (const l of by.values()) windows(unit, M, l); }
  const g = house.carvings;
  many(unit, 'Palm trees on the walls', palm, M.relief, g.palms); many(unit, 'Cherubim on the walls', cherub, M.relief, g.cherubim);
  many(unit, 'Palm trees on the doors', palm, M.relief, g.doorPalms); many(unit, 'Cherubim on the doors', cherub, M.relief, g.doorCherubim);
  const carved = cherubRelief(phone).then((geo) => { const turned = new THREE.Group(); turned.add(new THREE.Mesh(geo, M.relief)); planToWorld(turned); unit.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh && m.geometry === cherub) { m.geometry = geo; m.computeBoundingSphere(); m.computeBoundingBox(); } }); }).catch((e: unknown) => { console.warn('carved cherubim:', e); });
  planToWorld(unit);
  const leaves = eastLeaves(M); leaves.group.scale.setScalar(c); group.add(leaves.group);
  group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = !m.userData.noCast && !/slits|windows|Double hooks|Mouths/.test(m.name); m.receiveShadow = true; });
  leaves.group.traverse((o) => { o.userData.dynamic = o.userData.bakeIgnore = true; });

  const metres = (b: THREE.Box3) => { const k = boxToWorld(b); k.min.multiplyScalar(c); k.max.multiplyScalar(c); return k; };
  const colliders = w.solids.map(metres), platforms = w.floors.map(metres);
  // the shut leaves stop a visitor only while they are shut
  const shutBox = new THREE.Box3(new THREE.Vector3((HALF - 5.7) * c, 0, -5 * c), new THREE.Vector3((HALF - 4.7) * c, 12 * c, 5 * c));
  const setShut = (on: boolean) => { if (on === leaves.isShut()) return; leaves.shut(on); const i = colliders.indexOf(shutBox); if (on && i < 0) colliders.push(shutBox); else if (!on && i >= 0) colliders.splice(i, 1); };
  /** what a foot finds at a point of the plan: the highest floor laid there, else the court or the mountain (cubits) */
  const ground = (x: number, z: number) => w.top(x, z) ?? footing(x, z);
  const life = buildEzekielLife(ezekielPeople(ground, phone).map(figureToWorld), { cubit: c, phone, keepClear: opts.cameras ?? [] });

  return {
    group, materials: M, colliders, platforms, life, setShut, isShut: leaves.isShut,
    /** world metres (z to the south) */
    floorY: (x: number, z: number) => footing(x / c, -z / c) * c,
    standY: (x: number, z: number) => ground(x / c, -z / c) * c,
    counts: { chambers: courts.chambers, kitchens: courts.kitchens, tables: courts.tables, stoneTables: courts.stoneTables, steps: house.steps, gates: 6, sideRooms: house.sideRooms, altarSteps: courts.altarSteps },
    pots: courts.pots.map((p) => pointToWorld(p).multiplyScalar(c)), altarFire: pointToWorld(courts.altarFire).multiplyScalar(c),
    ready: Promise.all([life.ready, carved]).then(() => undefined),
  };
}
