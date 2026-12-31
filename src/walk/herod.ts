// Herod's temple and the Mount round it, as it stood in the days of the Gospels: the page's one call for everything that is built.
import * as THREE from 'three';
import { boxToWorld, figureToWorld, planToWorld, pointToWorld } from './herod-compass.ts';
import { buildHouse } from './herod-house.ts';
import { herodMaterials, Works } from './herod-kit.ts';
import { buildLife, herodPeople } from './herod-life.ts';
import { buildMount } from './herod-mount.ts';
import { footing } from './herod-plan.ts';

/** Metres to a cubit in this walk. The cubit of the second temple is argued between about 0.45 and 0.52 m; the Measures cards say so. */
export const CUBIT = 0.5;

/** The notice found in Jerusalem in 1871 (now in Istanbul), cut in Greek capitals: no foreigner is to go in past the balustrade. */
const NOTICE = ['ΜΗΘΕΝΑΑΛΛΟΓΕΝΗΕΙΣΠΟ', 'ΡΕΥΕΣΘΑΙΕΝΤΟΣΤΟΥΠΕ', 'ΡΙΤΟΙΕΡΟΝΤΡΥΦΑΚΤΟΥΚΑΙ', 'ΠΕΡΙΒΟΛΟΥΟΣΔΑΝΛΗ', 'ΦΘΗΕΑΥΤΩΙΑΙΤΙΟΣΕΣ', 'ΤΑΙΔΙΑΤΟΕΞΑΚΟΛΟΥ', 'ΘΕΙΝΘΑΝΑΤΟΝ'];
function noticeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 728; const g = c.getContext('2d')!;
  g.fillStyle = '#e6dac0'; g.fillRect(0, 0, 512, 728);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '120,100,70' : '255,250,235'},${0.04 + (i % 7) * 0.01})`; g.fillRect((i * 97) % 512, (i * 211) % 728, 2 + (i % 5), 2 + (i % 3)); }
  g.strokeStyle = 'rgba(110,90,60,.6)'; g.lineWidth = 7; g.strokeRect(16, 16, 480, 696);
  g.font = '600 50px Georgia, "Times New Roman", serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
  NOTICE.forEach((line, i) => {
    const y = 86 + i * 92, letters = [...line], step = 440 / Math.max(letters.length, 17);
    letters.forEach((ch, k) => { const x = 38 + k * step; g.save(); g.translate(x, y); g.scale(Math.min(1, step / 38), 1); g.fillStyle = 'rgba(255,250,235,.8)'; g.fillText(ch, 1.5, 2); g.fillStyle = '#7c2f22'; g.fillText(ch, 0, 0); g.restore(); });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Blue, fine linen, scarlet and purple in bands (War 5.212-213 names the four colours); no figures, since none is described on this veil in Scripture. */
function veilTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d')!;
  g.fillStyle = '#3c4a74'; g.fillRect(0, 0, 1024, 2048);
  const band = (y: number, h: number, colour: string) => { g.fillStyle = colour; g.fillRect(0, y, 1024, h); };
  for (const y of [96, 640, 1184, 1728]) { band(y, 150, '#5d3a58'); band(y + 14, 10, '#c9b98f'); band(y + 126, 10, '#c9b98f'); band(y + 54, 42, '#8c443c');
    g.fillStyle = '#c9b98f'; for (let x = 16; x < 1024; x += 64) { g.save(); g.translate(x + 16, y + 75); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); } }
  g.fillStyle = 'rgba(214,202,168,.8)'; for (let r = 0; r < 26; r++) for (let k = 0; k < 13; k++) { const y = 40 + r * 78; if ([96, 640, 1184, 1728].some((b) => y > b - 24 && y < b + 174)) continue; const x = 40 + k * 78 + (r % 2) * 39; g.beginPath(); for (let p = 0; p < 12; p++) { const a = p * Math.PI / 6, q = p % 2 ? 3 : 8.5; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  for (let y = 0; y < 2048; y += 3) { g.fillStyle = `rgba(0,0,0,${0.04 + ((y * 7) % 5) * 0.012})`; g.fillRect(0, y, 1024, 1); } for (let x = 0; x < 1024; x += 3) { g.fillStyle = 'rgba(255,255,255,.028)'; g.fillRect(x, 0, 1, 2048); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function buildHerod(opts: { phone?: boolean; cameras?: { x: number; z: number }[] } = {}) {
  const c = CUBIT, phone = !!opts.phone, group = new THREE.Group(), unit = new THREE.Group(), w = new Works();
  group.name = "Herod's temple"; unit.scale.setScalar(c); group.add(unit);
  const M = herodMaterials(c);
  const canvas = typeof document !== 'undefined' && typeof document.createElement === 'function' && !!document.createElement('canvas').getContext?.('2d');
  const STELE = new THREE.MeshStandardMaterial({ roughness: 0.85, name: 'Warning notice', map: canvas ? noticeTexture() : null });
  const VEIL = new THREE.MeshStandardMaterial({ roughness: 0.96, side: THREE.DoubleSide, name: 'Interior veil', map: canvas ? veilTexture() : null });
  const mount = buildMount(w, unit, M, phone, STELE), house = buildHouse(w, unit, M, phone, VEIL);
  for (const p of w.parts) unit.add(p.seal());
  planToWorld(unit);
  group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = !m.userData.noCast; m.receiveShadow = true; });

  const metres = (b: THREE.Box3) => { const k = boxToWorld(b); k.min.multiplyScalar(c); k.max.multiplyScalar(c); return k; };
  const colliders = w.solids.map(metres), platforms = w.floors.map(metres);
  /** what a foot finds at a point of the plan: the highest floor laid there, else the pavement or the hill (cubits) */
  const ground = (x: number, z: number) => Math.max(w.top(x, z) ?? -Infinity, footing(x, z) - (w.top(x, z) === null ? 0 : 1e4));
  const life = buildLife(herodPeople(ground, phone).map(figureToWorld), { unitsPerMetre: 1 / c, phone, keepClear: opts.cameras ?? [], ground: (x, z) => ground(x, -z) });
  life.group.scale.setScalar(c);

  return {
    group, materials: M, colliders, platforms, life,
    /** world metres (z to the south) */
    floorY: (x: number, z: number) => footing(x / c, -z / c) * c,
    standY: (x: number, z: number) => ground(x / c, -z / c) * c,
    counts: { columns: mount.columns, stelae: mount.stelae, chests: house.chests, lampstands: house.lampstands, steps: house.steps, courts: 4 },
    flames: house.flames.map((p) => pointToWorld(p).multiplyScalar(c)), altarFire: pointToWorld(house.altarFire).multiplyScalar(c),
    ready: Promise.all([life.ready]).then(() => undefined),
  };
}
