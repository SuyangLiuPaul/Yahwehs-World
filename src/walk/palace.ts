import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { batchStatic, bevelBox } from './craft';
import { buildJerusalemOuterRing, buildJerusalemTerrain, jerusalemGroundMaterial, localNatural, PALACE_FRAME, smoothstep as sstep } from './jerusalem-terrain';
import { masonryMaterial } from './jerusalem-masonry';
import { buildHillDress } from './hill-dress.ts';
import { joinLevels } from './phone-lod.ts';
import { METAL, metalNote } from './render/interior-env.ts';
import { ivoryMaterial, plasterMaterial, timberMaterial } from './jerusalem-surfaces';
import { libraryMaterial } from './library/materials';
import { placeThroneLions } from './palace-throne';
import { buildPalaceLife } from './palace-life';
import { PALACE_TOUR } from './palace-tour';

export interface PalaceCounts {
  cedarPillars: number;
  sideChambers: number;
  windowRanks: number;
  largeShields: number;
  smallShields: number;
  throneSteps: number;
  stepLions: number;
  armrestLions: number;
  goldVessels: number;
}

export interface SolomonPalace {
  group: THREE.Group;
  ready: Promise<void>;
  colliders: THREE.Box3[];
  platforms: THREE.Box3[];
  counts: PalaceCounts;
  CUBIT: number;
  OUTSIDE_Y: number;
  COURT_Y: number;
  FOREST_Y: number;
  GALLERY_Y: number;
  PORCH_Y: number;
  THRONE_Y: number;
  DAIS_Y: number;
  TERRACE_Y: number;
  floorY: (x: number, z: number) => number;
  rescale: (newCubit: number) => number;
  update: (dt: number, elapsed: number, camera?: THREE.Camera) => void;
  /** the cubit-scaled group: anything added here in cubits follows the Measures cubit slider */
  unitGroup: THREE.Group;
  /** everything that never moves (batched), and the moving figures, for the shared stage */
  staticGroup: THREE.Group;
  crowd: THREE.Object3D;
  trees: import('./jerusalem-flora').TreeSpot[];
  /** real openings the sun comes through, in cubits: [x0, x1, y0, y1, z] (the cedar hall's south clerestory) */
  sunWindows: [number, number, number, number, number][];
  /** the throne hall's west clerestory openings, in cubits: [z0, z1, y0, y1, x] */
  hallWindows: [number, number, number, number, number][];
  /** the temple altar's coal bed on Moriah, cubits */
  templeAltar: THREE.Vector3;
}

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic Ophel & Southern Mount Moriah ridge height in CUBITS (1 Kings 7:1-12; 10:5).
 * Great Court sits level at 0 c; South Royal Approach sits at -1.20 c (5 steps below);
 * Northern Mount Moriah rises smoothly north of the Great Court (+Z) up to +18 c for Solomon's Temple.
 */
export function ophelCubits(cx: number, cz: number, visual = false): number {
  const OUTSIDE = -1.20;
  const ax = Math.abs(cx);

  // Inside the 180 x 240 cubit Great Court
  if (ax <= 89.6 && cz >= -119.6 && cz <= 119.6) {
    return 0;
  }

  // Smooth physics ramp beneath the 5 South Royal Gate steps (gradient 0.20 << MAX_CLIMB = 1.0)
  if (ax <= 14 && cz < -119.6 && cz >= -125.6) {
    return visual ? OUTSIDE : OUTSIDE * ((-119.6 - cz) / 6.0);
  }

  // Level South Royal Approach Plaza
  if (ax <= 48 && cz < -119.6 && cz >= -154) {
    return OUTSIDE;
  }

  // Everything else is the shared Jerusalem hills (jerusalem-terrain.ts) in the palace's frame — the same ground as the
  // temple walk and Nehemiah's — levelled where the palace stands: the temple's platform at +18 c to the north, and
  // dropping clear of the court wall on the south, east and west so its foundation course shows (no wall meets the
  // ground in a clean line, §2.5). The dunes are gone.
  let h = localNatural(PALACE_FRAME, cx, cz) + OUTSIDE * 0;
  // the temple platform pad (z 165–285), +18 c
  {
    const ex = Math.max(-62 - cx, 0, cx - 62), ez = Math.max(165 - cz, 0, cz - 285);
    const d = Math.hypot(ex, ez);
    if (d < 26) h = h + (18 - h) * (1 - sstep(0, 26, d));
  }
  // the saddle between the precinct and the temple: the ground north of the terrace stays below the terrace's eye
  // line and climbs to the temple's platform, so from the terrace the temple is seen across it (stop 13)
  if (cz > 112 && cz < 175 && Math.abs(cx) < 140) {
    const cap = 1.5 + 16.5 * sstep(130, 175, cz) + Math.max(0, Math.abs(cx) - 70) * 0.25;
    h = Math.min(h, cap);
  }
  // the south approach (z −154…−120): the plaza's own level, feathered out
  {
    const ex = Math.max(-48 - cx, 0, cx - 48), ez = Math.max(-154 - cz, 0, cz + 120);
    const d = Math.hypot(ex, ez);
    if (d < 18) h = h + (OUTSIDE - h) * (1 - sstep(0, 18, d));
  }
  // clear of the court wall on three sides; on the north the hill rises to the temple behind the terrace
  if (cz < 112) {
    const ex = Math.max(-89.6 - cx, 0, cx - 89.6), ez = Math.max(-119.6 - cz, 0, cz - 119.6);
    const d = Math.hypot(ex, ez);
    if (d < 40) h = Math.min(h, OUTSIDE - 0.3 - d * 0.35 + sstep(18, 40, d) * 40);
  }
  void ax;
  return h;
}

interface PalaceMaterials {
  pavingMat: THREE.MeshStandardMaterial;
  plazaMat: THREE.MeshStandardMaterial;
  ashlarMat: THREE.MeshStandardMaterial;
  megalithMat: THREE.MeshStandardMaterial;
  cedarMat: THREE.MeshStandardMaterial;
  cedarPostMat: THREE.MeshStandardMaterial;
  darkCedarMat: THREE.MeshStandardMaterial;
  carvedCedarMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  ivoryMat: THREE.MeshStandardMaterial;
  bronzeMat: THREE.MeshStandardMaterial;
  royalCarpetMat: THREE.MeshStandardMaterial;
  windowGlowMat: THREE.MeshStandardMaterial;
  emberMat: THREE.MeshStandardMaterial;
  smokeTex: THREE.CanvasTexture;
}

let palaceCubit = 0.445;

function buildPalaceMaterials(): PalaceMaterials {
  metalNote('palace');
  const makeTex = (
    size: number,
    draw: (ctx: CanvasRenderingContext2D, s: number) => void,
    rx = 1,
    ry = 1,
    srgb = true,
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    draw(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };

  // 1. Costly sawed & drafted Jerusalem meleke limestone ashlars (1 Kgs 7:9-12)
  const ashlarMap = makeTex(512, (ctx, s) => {
    ctx.fillStyle = '#dfd3ba';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const off = (r % 2) * (s * 0.25);
      for (let c = -1; c < 4; c++) {
        const x = c * (s * 0.5) + off;
        const v = (((r * 13 + c * 29) & 15) - 7) * 1.8;
        ctx.fillStyle = `rgb(${224 + v}, ${211 + v}, ${184 + v})`;
        ctx.fillRect(x + 3, y + 3, s * 0.5 - 6, rh - 6);
        // Drafted margin bevel
        ctx.strokeStyle = 'rgba(250, 243, 226, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 7, y + 7, s * 0.5 - 14, rh - 14);
        ctx.strokeStyle = 'rgba(116, 102, 78, 0.42)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, s * 0.5 - 4, rh - 4);
      }
    }
  });

  const ashlarBump = makeTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const rh = s / rows;
      ctx.fillStyle = '#555555';
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        ctx.fillRect(0, y, s, 3);
        const off = (r % 2) * (s * 0.25);
        for (let c = 0; c < 4; c++) {
          ctx.fillRect((c * s * 0.5 + off) % s, y, 3, rh);
        }
      }
    },
    1,
    1,
    false,
  );

  // 2. Great Court Limestone Paving Flags
  const pavingMap = makeTex(
    512,
    (ctx, s) => {
      ctx.fillStyle = '#d8cbb2';
      ctx.fillRect(0, 0, s, s);
      const n = 8;
      const cell = s / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const shade = (((r * 17 + c * 31) & 15) - 8) * 1.6;
          ctx.fillStyle = `rgb(${216 + shade}, ${203 + shade}, ${178 + shade})`;
          ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
        }
      }
      ctx.strokeStyle = 'rgba(110, 96, 74, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= n; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, s);
        ctx.moveTo(0, i * cell);
        ctx.lineTo(s, i * cell);
        ctx.stroke();
      }
    },
    34,
    44,
  );

  // 3. Trimmed Lebanon Cedar Planks & Columns (1 Kgs 7:2-3)
  const cedarMap = makeTex(512, (ctx, s) => {
    ctx.fillStyle = '#824b28';
    ctx.fillRect(0, 0, s, s);
    for (let p = 0; p < 8; p++) {
      const y = (p * s) / 8;
      const tone = ((p * 11) % 5) * 5 - 10;
      ctx.fillStyle = `rgb(${132 + tone}, ${76 + Math.round(tone * 0.6)}, ${41 + Math.round(tone * 0.4)})`;
      ctx.fillRect(0, y, s, s / 8 - 2);
      // Woodgrain streaks
      for (let g = 0; g < 18; g++) {
        const gy = y + ((g * 3.5) % (s / 8 - 4));
        ctx.fillStyle = g % 2 === 0 ? 'rgba(64, 32, 14, 0.22)' : 'rgba(176, 112, 66, 0.16)';
        ctx.fillRect(0, gy, s, 1.5);
      }
      ctx.fillStyle = 'rgba(42, 20, 8, 0.55)';
      ctx.fillRect(0, y + s / 8 - 2, s, 2);
    }
  });

  // 4. The cedar of the Hall of Judgment (1 Kgs 7:7: "it was panelled with cedar from floor to floor"). One tile is 4.5 cubits square: six upright boards, each
  // its own tone and grain, and across them one carved band of open flowers and buds on a stem (the ornament 1 Kgs 6:18 names for the cedar of the house).
  // It used to be sixteen little coffers to a tile, which over a wall 37 cubits wide read as printed wallpaper (2026-12-22).
  const carvedCedarMap = makeTex(1024, (ctx, s) => {
    let seed = 97;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const boards = 6, bw = s / boards;
    for (let i = 0; i < boards; i++) {
      const x0 = i * bw, k = 0.90 + rnd() * 0.20, warm = rnd() * 6;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, bw, s); ctx.clip();
      ctx.fillStyle = `rgb(${Math.round(118 * k + warm)}, ${Math.round(67 * k)}, ${Math.round(36 * k)})`; ctx.fillRect(x0, 0, bw, s);
      // grain: long upright lines that bow round a heart, closing on themselves so that tiles meet
      const heart = x0 + bw * (0.3 + rnd() * 0.4);
      for (let g = 0; g < 46; g++) {
        const gx = x0 + rnd() * bw, bow = (gx - heart) * 0.16, dark = rnd() < 0.6;
        ctx.strokeStyle = dark ? `rgba(54, 26, 11, ${0.10 + rnd() * 0.16})` : `rgba(190, 122, 72, ${0.06 + rnd() * 0.10})`;
        ctx.lineWidth = 0.8 + rnd() * 2.2;
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.bezierCurveTo(gx + bow, s * 0.3, gx + bow, s * 0.7, gx, s); ctx.stroke();
      }
      if (i % 2) { const ky = s * (0.5 + rnd() * 0.35); for (let r = 7; r > 0; r--) { ctx.strokeStyle = `rgba(48, 22, 9, ${0.10 + 0.05 * (7 - r)})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(heart, ky, r * 2.1, r * 4.2, 0, 0, Math.PI * 2); ctx.stroke(); } }
      ctx.restore();
      ctx.fillStyle = 'rgba(30, 13, 5, 0.75)'; ctx.fillRect(x0, 0, 2.5, s);
      ctx.fillStyle = 'rgba(206, 140, 88, 0.22)'; ctx.fillRect(x0 + 2.5, 0, 2, s);
    }
    // the carved band, 0.95 cubit deep: every form is cut with a dark lower edge and a lit upper one, so it stands as relief and not as a drawn line
    const y0 = s * 0.10, h = s * 0.21, cy = y0 + h * 0.52;
    ctx.fillStyle = 'rgba(38, 17, 7, 0.34)'; ctx.fillRect(0, y0, s, h);
    for (const [y, w] of [[y0, 5], [y0 + h - 5, 5]] as const) { ctx.fillStyle = 'rgba(28, 12, 5, 0.8)'; ctx.fillRect(0, y + w, s, 3); ctx.fillStyle = 'rgba(204, 140, 86, 0.75)'; ctx.fillRect(0, y, s, w); }
    const cut = (draw: () => void, tone: string) => {
      ctx.save(); ctx.translate(2.5, 4); ctx.fillStyle = 'rgba(24, 10, 4, 0.7)'; draw(); ctx.restore();
      ctx.fillStyle = 'rgba(224, 160, 104, 0.9)'; ctx.save(); ctx.translate(-1.2, -1.8); draw(); ctx.restore();
      ctx.fillStyle = tone; draw();
    };
    const petal = (x: number, y: number, a: number, len: number, wide: number) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-wide, -len * 0.55, 0, -len); ctx.quadraticCurveTo(wide, -len * 0.55, 0, 0); ctx.fill(); ctx.restore();
    };
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * s / 6;
      if (i % 2 === 0) {
        for (let k = 0; k < 10; k++) cut(() => petal(x, cy, k * Math.PI / 5, h * 0.36, 11), '#8f5329');
        cut(() => { ctx.beginPath(); ctx.arc(x, cy, 12, 0, Math.PI * 2); ctx.fill(); }, '#a5653a');
      } else {
        for (const a of [-0.62, 0.62, -0.3, 0.3, 0]) cut(() => petal(x, cy + h * 0.30, a, h * (a === 0 ? 0.62 : 0.54), 10), '#8a4f27');
        cut(() => ctx.fillRect(x - 3, cy + h * 0.28, 6, h * 0.12), '#8a4f27');
      }
    }
  });

  // 6. Carved Elephant Ivory with subtle grain & gold inlay border (1 Kgs 10:18)
  const ivoryMap = makeTex(256, (ctx, s) => {
    ctx.fillStyle = '#efe4c8';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = 'rgba(222, 206, 175, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, i * 7.2);
      ctx.quadraticCurveTo(s * 0.5, i * 7.2 + 5, s, i * 7.2);
      ctx.stroke();
    }
    // (No painted gold border: the texture tiles across each face, and its borders met in a cross on the throne's back,
    // seat, armrests and footstool. The gold is geometry: a frame and two stiles on the back.)
  });

  // 7. Soft Rising Smoke Sprite Texture (for distant Temple Bronze Altar)
  const smokeTex = makeTex(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s * 0.5, s * 0.5, 4, s * 0.5, s * 0.5, s * 0.48);
    g.addColorStop(0, 'rgba(246, 238, 224, 0.52)');
    g.addColorStop(0.5, 'rgba(228, 218, 204, 0.22)');
    g.addColorStop(1, 'rgba(228, 218, 204, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  const pavingMat = new THREE.MeshStandardMaterial({
    name: 'CourtPaving',
    map: pavingMap,
    roughness: 0.86,
    metalness: 0.02,
  });

  const plazaMat = new THREE.MeshStandardMaterial({
    name: 'ApproachPaving',
    color: new THREE.Color('#cbbca0'),
    roughness: 0.9,
    metalness: 0.02,
  });

  const ashlarMat = new THREE.MeshStandardMaterial({
    name: 'CostlyAshlar',
    map: ashlarMap,
    bumpMap: ashlarBump,
    bumpScale: 0.03,
    roughness: 0.82,
    metalness: 0.02,
  });

  const megalithMat = new THREE.MeshStandardMaterial({
    name: 'FoundationMegalith',
    color: new THREE.Color('#cfc0a3'),
    map: ashlarMap,
    bumpMap: ashlarBump,
    bumpScale: 0.045,
    roughness: 0.86,
    metalness: 0.02,
  });

  const cedarMat = new THREE.MeshStandardMaterial({
    name: 'InteriorCedar',
    map: cedarMap,
    roughness: 0.72,
    metalness: 0.04,
  });

  const darkCedarMat = new THREE.MeshStandardMaterial({
    name: 'InteriorDarkCedar',
    color: new THREE.Color('#68391c'),
    map: cedarMap,
    roughness: 0.76,
    metalness: 0.04,
  });

  const carvedCedarMat = new THREE.MeshStandardMaterial({
    name: 'InteriorCarvedCedar',
    map: carvedCedarMap,
    roughness: 0.66,
    metalness: 0.08,
  });

  // InteriorGold is registered by palace-main with the three existing
  // box-projected probes. A uniform amber panorama hid the windows and the
  // difference between cedar and floor. Reuse the actual hall, with a soft
  // highlight shoulder for its high exposure. No new texture or capture.
  const goldMat = new THREE.MeshStandardMaterial({
    name: 'InteriorGold', metalness: 1, color: new THREE.Color(...METAL.gold), roughness: .31,
  });
  goldMat.onBeforeCompile = shader => {
    // The profile marks the roll, dark return and bronze peg on both shapes.
    const varying = '\n#ifdef WALK_SHIELD\nvarying vec3 vShield;\n#endif\n';
    shader.vertexShader = varying + '\n#ifdef WALK_SHIELD\nattribute vec3 shieldFinish;\n#endif\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef WALK_SHIELD
        vShield = shieldFinish;
      #endif
    `);
    shader.fragmentShader = varying + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        #ifdef WALK_SHIELD
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .19, .06), .85 * vShield.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40, .20, .075), vShield.z);
        #endif
      `)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        #ifdef WALK_SHIELD
          // the hollow faces a dark shaft at a hand's breadth: as a pure mirror it was a black disc from behind
          metalnessFactor *= 1.0 - .5 * max(vShield.y, vShield.z);
        #endif
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float sizeM = max(length(fwidth(vWalkWorld)), .0001);
        float relief = walkNoise3(vWalkWorld * 23.0);
        float resolved = 1.0 - smoothstep(.008, .03, sizeM);
        float beat = ${METAL.hallBeat} * (relief - .5);
        float ridge = smoothstep(4.0, 16.0, length(fwidth(nonPerturbedNormal)) / sizeM);
        #ifdef WALK_SHIELD
          float rolled = smoothstep(.0, 1.0, vShield.x);
          beat -= ${METAL.shieldRoll} * rolled;
          ridge = max(ridge, rolled);
        #endif
        // Filter after differentiation. The screen footprint itself uses
        // derivatives, whose higher-order derivatives are undefined in GLSL.
        normal = walkBump(-vViewPosition, normal, vec2(dFdx(beat), dFdy(beat)) * resolved * walkEnv.detailNormals, faceDirection);
        float beaten = ${METAL.hallRough[1]} - .10 * mix(.5, relief, resolved);
        roughnessFactor = mix(roughnessFactor, mix(beaten, ${METAL.hallRough[0]}, ridge), walkEnv.detailWear);
      `)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #ifdef USE_ENVMAP
          radiance *= ${METAL.hallGain} / (1.0 + .35 * max3(radiance));
        #endif
      `);
  };
  const ivoryMat = ivoryMaterial(() => palaceCubit, '#94795a');   // ivory overlaid with gold (1 Kgs 10:18): warm and a little aged, not the hall's white
  ivoryMat.name = 'InteriorIvory';
  const bronzeMat = libraryMaterial('bronze', {
    tile: 0.8, albedo: new THREE.Color().setRGB(0.72, 0.45, 0.22, THREE.LinearSRGBColorSpace), metalness: 1, roughness: [0.38, 0.5], normalScale: 0.4, name: 'BurnishedBronze',
  });
  void ivoryMap;

  const royalCarpetMat = new THREE.MeshStandardMaterial({
    name: 'InteriorRoyalTrim',
    color: new THREE.Color('#7a2226'),
    roughness: 0.82,
    metalness: 0.04,
  });

  const windowGlowMat = new THREE.MeshStandardMaterial({
    name: 'Interior window reveal', color: new THREE.Color('#c9b998'), roughness: 0.86,
  });

  const emberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ff8c2b'),
    emissive: new THREE.Color('#ff6a14'),
    emissiveIntensity: 1.6,
    roughness: 0.7,
  });

  // Built masonry, timber and plaster (jerusalem-masonry.ts / jerusalem-surfaces.ts): sawn ashlar — "sawed with
  // saws, inside and outside" (1 Kgs 7:9) — 4 mm joints, courses 1.35 c so the court wall's three courses are the
  // shader's own; the foundation course of 10- and 8-cubit stones with drafted margins (7:10); flagged paving with
  // the checkerboard gone; cedar warm red-brown, not maroon; the court wall's cedar weathered silver-brown.
  const pc = () => palaceCubit;
  void ashlarMat; void pavingMat; void plazaMat; void megalithMat; void cedarMat; void darkCedarMat;
  const namedTimber = (m: THREE.MeshStandardMaterial) => { m.name = 'Interior cedar'; return m; };
  return {
    pavingMat: masonryMaterial({ kind: 'sawn', color: '#cfc3a8', course: 1.9, len: [1.4, 2.6], roughness: 0.72 }, pc),
    plazaMat: masonryMaterial({ kind: 'sawn', color: '#c9bb9c', course: 1.7, len: [1.3, 2.3], roughness: 0.76 }, pc),
    ashlarMat: masonryMaterial({ kind: 'sawn', color: '#e3d8c0', course: 1.35, len: [2.2, 3.8], groundY: 0, wallH: 31 }, pc),
    megalithMat: masonryMaterial({ kind: 'sawn', color: '#d9cdb2', course: 2.0, len: [8.0, 10.0], drafted: true, groundY: -0.2, wallH: 2 }, pc),
    cedarMat: namedTimber(timberMaterial('#8f5a36', pc)),
    cedarPostMat: namedTimber(timberMaterial('#86583a', pc, false, true)),
    darkCedarMat: namedTimber(timberMaterial('#74523a', pc, true)),
    carvedCedarMat,
    goldMat,
    ivoryMat,
    bronzeMat,
    royalCarpetMat,
    windowGlowMat,
    emberMat,
    smokeTex,
  };
}

/**
 * Builds a noble sculpted standing lion geometry in unit cubits (+Z forward, +Y up, base at Y = 0),
 * with strictly positive scales so all triangle normals wind outward cleanly.
 */
function createStandingLionGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const pushPart = (geo: THREE.BufferGeometry, m: THREE.Matrix4) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    }
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count * 2), 2));
    }
    parts.push(g);
    geo.dispose();
  };

  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);
  const eul = new THREE.Euler();

  const addPrim = (
    geo: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    pos.set(x, y, z);
    eul.set(rx, ry, rz);
    q.setFromEuler(eul);
    scl.set(sx, sy, sz);
    mat4.compose(pos, q, scl);
    pushPart(geo, mat4);
  };

  // Plinth base
  addPrim(new THREE.BoxGeometry(0.92, 0.16, 1.56), 0, 0.08, 0);
  // Four standing legs + paws
  for (const lx of [-0.26, 0.26]) {
    for (const lz of [-0.46, 0.46]) {
      addPrim(new THREE.CylinderGeometry(0.10, 0.09, 0.72, 10), lx, 0.52, lz);
      addPrim(new THREE.SphereGeometry(0.12, 10, 8), lx, 0.20, lz + 0.06, 0.95, 0.65, 1.25);
    }
  }
  // Muscular torso & ribcage
  addPrim(new THREE.SphereGeometry(0.36, 14, 10), 0, 0.96, -0.08, 0.88, 0.86, 1.65);
  addPrim(new THREE.SphereGeometry(0.39, 14, 10), 0, 1.06, 0.34, 0.96, 0.98, 1.05);
  // Royal sculpted mane collar
  addPrim(new THREE.SphereGeometry(0.44, 14, 12), 0, 1.32, 0.48, 1.02, 1.12, 0.96, -0.18, 0, 0);
  // Lion head, broad brow & muzzle
  addPrim(new THREE.SphereGeometry(0.28, 12, 10), 0, 1.44, 0.68, 0.96, 0.92, 1.05);
  addPrim(new THREE.BoxGeometry(0.28, 0.22, 0.28), 0, 1.36, 0.88);
  // Rounded ears
  for (const ex of [-0.21, 0.21]) {
    addPrim(new THREE.SphereGeometry(0.085, 8, 8), ex, 1.66, 0.58, 0.8, 1.0, 0.6);
  }
  // Curved tail rising proudly at rear
  addPrim(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 8), 0, 1.22, -0.68, 1, 1, 1, -0.42, 0, 0);
  addPrim(new THREE.SphereGeometry(0.09, 8, 8), 0, 1.50, -0.80, 0.9, 1.2, 0.9);

  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  merged.computeVertexNormals();
  return merged;
}

// Sweep one continuous sheet from the boss out over the lip and back into
// the hollow. Radii and relief are cubits. A .067-wide roll is 3 cm at .445.
type ShieldRing = [rx: number, ry: number, z: number, roll?: number, back?: number];
function shieldGeometry(large: boolean, phone: boolean): THREE.BufferGeometry {
  const w = large ? .82 * .72 : .515, h = large ? .82 * 1.38 : .515;
  const depth = large ? .25 : .276;
  // The instance origin stays at the old mounting point. Only the peg
  // reaches the cedar, with one dish depth of air behind the rolled edge.
  const mount = large ? -.06 : -.045, edge = mount + depth;
  const lip: ShieldRing[] = [
    [w - .067, h - .067, .027], [w - .053, h - .053, .058, 1],
    [w - .032, h - .032, .072, 1], [w, h, .035, 1, .25], [w - .03, h - .03, 0, 0, 1],
  ];
  const rings: ShieldRing[] = large ? [
    // A long low spine fades into the bow of the field.
    [.045, .38, .246], [.082, .529, .231], [.114, .606, .19],
    [.16, .665, .187], [.29, .75, .157], [.42, .90, .099],
    ...lip, [.35, .75, .095, 0, 1],
  ] : [
    [.085, .085, .258], [.15, .15, .218], [.18, .18, .144],
    [.21, .21, .138], [.335, .335, .098], ...lip,
  ];

  function form(steps: number, profile: ShieldRing[]) {
    const positions = [0, 0, edge + depth], finish = [0, 0, 0], indices: number[] = [];
    for (const [rx, ry, z, roll = 0, back = 0] of profile) {
      const start = positions.length / 3;
      for (let i = 0; i < steps; i++) {
        const angle = 2 * Math.PI * i / steps, x = Math.cos(angle), y = Math.sin(angle);
        // Broader shoulders and straighter sides on the body shield.
        positions.push(rx * x * (large ? 1 + .32 * y * y : 1), ry * y * (large ? 1 + .22 * x * x : 1), edge + z);
        finish.push(roll, back, 0);
        const a = start + i, b = start + (i + 1) % steps;
        if (start === 1) indices.push(0, a, b);
        else indices.push(a - steps, a, b, a - steps, b, b - steps);
      }
    }
    const end = positions.length / 3;
    positions.push(0, 0, edge + (large ? .165 : .107));
    finish.push(0, 1, 0);
    for (let i = 0; i < steps; i++) indices.push(end, end - steps + (i + 1) % steps, end - steps + i);
    const dish = new THREE.BufferGeometry();
    dish.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    dish.setAttribute('shieldFinish', new THREE.Float32BufferAttribute(finish, 3));
    dish.setIndex(indices);
    dish.computeVertexNormals();

    // A short bronze peg through the top roll, in the same instanced draw.
    const length = depth + .085;
    const peg = new THREE.CylinderGeometry(.049, .039, length, 5).rotateX(Math.PI / 2);
    // Sink the foot just enough to meet the shaft where it tapers above the anchor.
    peg.translate(0, h - .025, mount + length / 2 - (large ? 0 : .004));
    peg.deleteAttribute('uv');
    const bronze = new THREE.Float32BufferAttribute(new Float32Array(peg.attributes.position!.count * 3), 3);
    for (let i = 0; i < bronze.count; i++) bronze.setZ(i, 1);
    peg.setAttribute('shieldFinish', bronze);
    return mergeGeometries([dish, peg]);
  }

  const full = form(large ? 28 : 24, rings);
  if (!phone) return full;
  const middle = form(large ? 16 : 12, rings);
  // Keep the back of the roll so its normals stay separate from the hollow.
  const far = form(large ? 12 : 8, [rings[1]!, lip[0]!, [w, h, .065, 1], [w - .02, h - .02, 0, 0, 1]]);
  return joinLevels([full, middle, far], [5, 14], 2);
}

export function buildPalace(initialCubit = 0.445, opts: { phone?: boolean } = {}): SolomonPalace {
  palaceCubit = initialCubit;
  const mats = buildPalaceMaterials();
  const roofPlaster = plasterMaterial('#d8cdb6', () => palaceCubit);
  const root = new THREE.Group();
  root.name = 'SolomonPalaceRoot';

  // Build in 1-unit = 1-cubit space and scale unitGroup by cubit so live rescaling is < 1 ms
  const unitGroup = new THREE.Group();
  unitGroup.name = 'PalaceUnitScale';
  root.add(unitGroup);

  const OUTSIDE_C = -1.20;
  const COURT_C = 0.0;
  const FOREST_C = 1.20;
  const GALLERY_C = FOREST_C + 15.0; // +16.20 c (15 cubits above Forest House floor)
  const PORCH_C = 1.80;
  const THRONE_C = 2.40;
  const DAIS_C = THRONE_C + 6 * 0.36; // +4.56 c (6 steps above Hall of Judgment floor)
  const TERRACE_C = 3.60; // 12 steps up to Northern Temple-Vista Overlook Terrace

  const staticGroup = new THREE.Group();
  const dynamicGroup = new THREE.Group();
  unitGroup.add(staticGroup);
  unitGroup.add(dynamicGroup);

  const rawColliders: THREE.Box3[] = [];
  const rawPlatforms: THREE.Box3[] = [];
  const colliders: THREE.Box3[] = [];
  const platforms: THREE.Box3[] = [];

  const counts: PalaceCounts = {
    cedarPillars: 0,
    sideChambers: 0,
    windowRanks: 3,
    largeShields: 0,
    smallShields: 0,
    throneSteps: 0,
    stepLions: 0,
    armrestLions: 0,
    goldVessels: 0,
  };

  function pushCollider(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    rawColliders.push(
      new THREE.Box3(
        new THREE.Vector3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
        new THREE.Vector3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
      ),
    );
  }

  function pushPlatform(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    rawPlatforms.push(
      new THREE.Box3(
        new THREE.Vector3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
        new THREE.Vector3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
      ),
    );
  }

  /** A raised mass that is stone to its foot: from beside it nobody walks in under what stands on it (it stops a little short of the top, so a step is still a step). */
  function stoneUnder(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    if (y1 - 0.25 > y0) pushCollider(x0, y0, z0, x1, y1 - 0.25, z1);
  }

  function addBoxMesh(
    parent: THREE.Object3D,
    cx: number,
    y0: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    bevel = 0.03,
    uvMul = 0.16,
  ): THREE.Mesh {
    const m = bevelBox(w, h, d, mat, bevel);
    m.position.set(cx, y0 + h * 0.5, cz);
    const uv = m.geometry.attributes.uv;
    if (uv) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * uvMul, uv.getY(i) * uvMul);
      }
      uv.needsUpdate = true;
    }
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addSolidBlock(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    mat: THREE.Material,
    collide = true,
  ): THREE.Mesh {
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const w = Math.abs(x1 - x0);
    const h = Math.abs(y1 - y0);
    const d = Math.abs(z1 - z0);
    const m = addBoxMesh(staticGroup, cx, Math.min(y0, y1), cz, w, h, d, mat);
    if (collide) pushCollider(x0, y0, z0, x1, y1, z1);
    return m;
  }

  /** A flat roof of lime plaster on the cedar deck: slab with a gentle fall, parapet all round, a stair hatch. */
  function addFlatRoof(cx: number, cz: number, w: number, d: number, y: number): void {
    addBoxMesh(staticGroup, cx, y, cz, w - 0.4, 0.35, d - 0.4, roofPlaster, 0.05, 0.2);
    const pT = 0.6, pH = 1.6;
    for (const [ox, oz, pw, pd] of [[0, -d / 2 + pT / 2, w, pT], [0, d / 2 - pT / 2, w, pT], [-w / 2 + pT / 2, 0, pT, d], [w / 2 - pT / 2, 0, pT, d]] as const) {
      addBoxMesh(staticGroup, cx + ox, y, cz + oz, pw, pH, pd, roofPlaster, 0.05, 0.2);
    }
    addBoxMesh(staticGroup, cx + w * 0.3, y + 0.3, cz - d * 0.2, 3.2, 0.5, 2.2, mats.cedarMat, 0.03, 0.3);
  }

  /** A proto-Aeolic (volute) pilaster capital, interpretive (§4.2 C): a flat slab with two volutes and a triangle. */
  function protoAeolic(x: number, y: number, z: number, width: number, mat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    const w = width / 2, h = width * 0.55;
    shape.moveTo(-w * 0.3, 0); shape.lineTo(w * 0.3, 0); shape.lineTo(0, h * 0.75); shape.closePath();
    const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false }), mat);
    g.add(tri);
    for (const sx of [-1, 1]) {
      const vol = new THREE.Mesh(new THREE.TorusGeometry(w * 0.32, w * 0.09, 6, 18), mat);
      vol.position.set(sx * w * 0.6, h * 0.62, 0.12);
      g.add(vol);
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.12, w * 0.12, 0.3, 10).rotateX(Math.PI / 2), mat);
      eye.position.set(sx * w * 0.6, h * 0.62, 0.12);
      g.add(eye);
    }
    const abacus = bevelBox(width * 1.05, 0.3, 0.6, mat, 0.03);
    abacus.position.set(0, h + 0.15, 0.1);
    g.add(abacus);
    // The rings above read as Ionic scrolls, a Greek form (GAPS P2-10); they stay only in the bake's layout. The form found at Jerusalem, Ramat Rahel, Hazor
    // and Megiddo is one broad low slab: a plain triangle in the middle, and from its foot two ribbed stems that rise, turn outward and curl under.
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh && o !== abacus) o.userData.retired = true; });
    const cut = new THREE.Group(); cut.name = 'Proto-Aeolic capital (interpretive)';
    const slab = new THREE.Shape();
    slab.moveTo(-w * 0.46, 0); slab.lineTo(w * 0.46, 0); slab.quadraticCurveTo(w * 0.62, h * 0.24, w * 1.0, h * 0.36); slab.lineTo(w * 1.02, h); slab.lineTo(-w * 1.02, h); slab.lineTo(-w * 1.0, h * 0.36); slab.quadraticCurveTo(-w * 0.62, h * 0.24, -w * 0.46, 0);
    cut.add(new THREE.Mesh(new THREE.ExtrudeGeometry(slab, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), mat));
    const wedge = new THREE.Shape(); wedge.moveTo(-w * 0.24, h * 0.04); wedge.lineTo(w * 0.24, h * 0.04); wedge.lineTo(0, h * 0.80); wedge.closePath();
    const wedgeMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 1 }), mat); wedgeMesh.position.z = 0.17; cut.add(wedgeMesh);
    for (const sx of [-1, 1]) {
      for (const [k, r] of [[1, 0.070], [0.80, 0.048], [0.62, 0.040]] as const) {   // three ribs, one inside the other, about the eye of the curl
        const ex = 0.68, ey = 0.64, at = ([px, py]: readonly [number, number]) => new THREE.Vector3(sx * w * (ex + (px - ex) * k), h * (ey + (py - ey) * k), 0.20);
        const stem = ([[0.34, 0.03], [0.32, 0.34], [0.38, 0.64], [0.52, 0.88], [0.72, 0.94], [0.90, 0.82], [0.95, 0.60], [0.84, 0.42], [0.68, 0.42], [0.60, 0.54], [0.64, 0.68], [0.74, 0.68]] as const).map(at);
        cut.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stem), 40, w * r, 6), mat));
      }
      const eyeCut = new THREE.Mesh(new THREE.SphereGeometry(w * 0.075, 12, 8), mat); eyeCut.position.set(sx * w * 0.69, h * 0.60, 0.20); cut.add(eyeCut);
    }
    cut.traverse((o) => { o.userData.dynamic = true; });
    g.add(cut);
    g.position.set(x, y, z);
    g.rotation.y = Math.PI;
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }

  /**
   * Builds a 1 Kings 7:12 wall segment: 3 courses of costly hewn limestone + 1 top course of cedar beams.
   */
  function addCourtWallSegment(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    baseY = 0,
    courseH = 1.35,
    collide = true,
  ): void {
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const w = Math.abs(x1 - x0);
    const d = Math.abs(z1 - z0);
    // 3 dressed ashlar courses
    for (let c = 0; c < 3; c++) {
      const inset = c * 0.04;
      addBoxMesh(
        staticGroup,
        cx,
        baseY + c * courseH,
        cz,
        Math.max(0.4, w - inset * 2),
        courseH - 0.02,
        Math.max(0.4, d - inset * 2),
        mats.ashlarMat,
        0.03,
        0.18,
      );
    }
    // 1 top course of trimmed Lebanon cedar beams (1 Kgs 7:12)
    // the cedar course: beams laid lengthwise with a weather bevel, cross-tie ends showing every 6 cubits (§4.2 A)
    const cedarH = courseH * 0.88;
    addBoxMesh(staticGroup, cx, baseY + 3 * courseH, cz, w + 0.14, cedarH, d + 0.14, mats.darkCedarMat, 0.1, 0.2);
    const alongX = w > d;
    const L = alongX ? w : d;
    for (let u = -L / 2 + 3; u < L / 2 - 1; u += 6) {
      const tx = alongX ? cx + u : cx, tz = alongX ? cz : cz + u;
      addBoxMesh(staticGroup, tx, baseY + 3 * courseH + cedarH * 0.15, tz, alongX ? 0.8 : (w + 0.7), cedarH * 0.7, alongX ? (d + 0.7) : 0.8, mats.darkCedarMat, 0.06, 0.2);
    }
    if (collide) {
      pushCollider(x0, baseY - 0.5, z0, x1, baseY + 3 * courseH + cedarH, z1);
    }
  }

  // ---------------------------------------------------------------------------
  // 1. OPHEL & MOUNT MORIAH RIDGE + DISTANT DESERT HORIZON (ZERO HILLS IN COURT)
  // ---------------------------------------------------------------------------
  const groundMat = jerusalemGroundMaterial(() => palaceCubit, true);
  const hills = buildJerusalemTerrain({
    size: 900, seg: opts.phone ? 150 : 225, cx: 0, cz: 40,
    // sunk under the court AND under the south plaza's slab: where the terrain lay in the slab's own plane the two fought
    // for the depth buffer in blocks of smeared lines (review B4, the 'stripe glitch' at stop 2)
    heightAt: (x, z) => ophelCubits(x, z, true) - ((Math.abs(x) <= 90.2 && z >= -120.2 && z <= 120.2) || (Math.abs(x) <= 40 && z >= -150 && z <= -120) ? 0.55 : 0),
    toNeh: (x, z) => [x + PALACE_FRAME.ox, z + PALACE_FRAME.oz],
    unitsPerCubit: 1,
  }, groundMat);
  dynamicGroup.add(hills.mesh);
  // terraces, stones and scrub, clear of the great court, the plaza with its road, and the temple's own summit to the north
  dynamicGroup.add(buildHillDress({ heightAt: hills.drawnHeight, cx: 0, cz: 0, hx: 330, hz: 330, u: 1 / palaceCubit, phone: !!opts.phone, seed: 2,
    clear: (x, z) => !(Math.abs(x) < 98 && Math.abs(z) < 128) && !(Math.abs(x) < 60 && z < -115 && z > -330) && !(Math.abs(x) < 96 && z > 120) }));
  const life = buildPalaceLife({ ground: (x, z) => ophelCubits(x, z, true), cubit: () => palaceCubit, phone: !!opts.phone, cameras: [...PALACE_TOUR.map((s) => ({ x: s.x, z: s.z })), { x: -16, z: -125 }, { x: 0, z: 29.5 }] });
  dynamicGroup.add(life.group);
  // the ring only bridges the near grid to the far cards (addJerusalemFar from 520 m, ~1170 c, out)
  // Its own 6 c drop is not enough here: the natural hill stands up to 12 c over the court at its north end, and the coarse triangles came up through the
  // paving (6.3 c high at x 2, z 118). Every vertex of a triangle that touches the court (35 c a side) goes 14 c lower; the near grid hides them all.
  dynamicGroup.add(buildJerusalemOuterRing({ size: 2500, inner: 900, cx: 0, cz: 40, seg: 72, heightAt: (x, z) => localNatural(PALACE_FRAME, x, z) - (Math.abs(x) < 130 && Math.abs(z) < 160 ? 14 : 0), toNeh: (x, z) => [x + PALACE_FRAME.ox, z + PALACE_FRAME.oz], unitsPerCubit: 1 }, groundMat));

  // ---------------------------------------------------------------------------
  // 2. GREAT COURT PAVEMENT, SOUTH APPROACH PLAZA & 3-STONE + 1-CEDAR WALL (7:9, 12)
  // ---------------------------------------------------------------------------
  const courtSlab = new THREE.Mesh(new THREE.BoxGeometry(180, 0.5, 240), mats.pavingMat);
  courtSlab.position.set(0, -0.25, 0);
  courtSlab.receiveShadow = true;
  courtSlab.userData.noCast = true;
  // the court's paving takes the planar ground bake (world metres; render/lightmap.ts planarTarget)
  courtSlab.userData.lightmapPlanar = { x0: -60, z0: -60, size: 120 };
  dynamicGroup.add(courtSlab);
  pushPlatform(-90, -0.5, -120, 90, COURT_C, 120);

  // South Royal Approach Plaza outside the South Gate
  const southPlaza = new THREE.Mesh(new THREE.BoxGeometry(88, 0.4, 34), mats.plazaMat);
  southPlaza.position.set(0, OUTSIDE_C - 0.2, -137);
  southPlaza.receiveShadow = true;
  southPlaza.userData.dynamic = true;
  southPlaza.userData.noCast = true;
  dynamicGroup.add(southPlaza);
  pushPlatform(-44, OUTSIDE_C - 0.4, -154, 44, OUTSIDE_C, -120);

  // Perimeter Great Court Wall (180 x 240 c): 3 courses hewn stone + 1 course cedar beams
  // West & East perimeter walls
  addCourtWallSegment(-92.2, -121.5, -89.6, 121.5, COURT_C, 1.38, true);
  addCourtWallSegment(89.6, -121.5, 92.2, 121.5, COURT_C, 1.38, true);
  // North perimeter wall (acts as waist-high balustrade above the +3.60c Northern Overlook Terrace!)
  addCourtWallSegment(-92.2, 118.8, 92.2, 121.4, COURT_C, 1.38, true);
  // South perimeter wall split cleanly around the 14-cubit-wide South Royal Gate (X in [-7, +7])
  addCourtWallSegment(-92.2, -121.5, -11.5, -118.9, OUTSIDE_C, 1.68, true);
  addCourtWallSegment(11.5, -121.5, 92.2, -118.9, OUTSIDE_C, 1.68, true);

  // South Royal Gatehouse Piers & Cedar Architrave Lintel (clear doorway X in [-7, +7])
  addSolidBlock(-11.5, OUTSIDE_C, -122.4, -7.0, 12.6, -118.2, mats.ashlarMat, true);
  addSolidBlock(7.0, OUTSIDE_C, -122.4, 11.5, 12.6, -118.2, mats.ashlarMat, true);
  // The lintel: three squared cedar beams side by side on the piers, ends showing — not one brown slab — with a
  // stone relieving course above and a plain coping (§4.2 E).
  pushCollider(-12.2, 9.6, -122.8, 12.2, 11.4, -117.8);
  for (const bz of [-121.9, -120.25, -118.6]) addBoxMesh(staticGroup, 0, 9.75, bz, 24.6, 1.5, 1.45, mats.cedarMat, 0.08, 0.2);
  addSolidBlock(-12.0, 11.3, -122.5, 12.0, 13.2, -118.0, mats.ashlarMat, false);
  addBoxMesh(staticGroup, 0, 13.2, -120.25, 25.0, 0.7, 5.0, mats.ashlarMat);
  // proto-Aeolic pilaster capitals on the piers' outer faces (interpretive: the one capital form found in Iron Age
  // royal buildings of Judah and Israel)
  for (const px of [-9.25, 9.25]) staticGroup.add(protoAeolic(px, 7.4, -122.55, 3.2, mats.ashlarMat));
  // door leaves of cedar with bronze bands, standing open against the piers
  for (const sx of [-1, 1]) {
    addBoxMesh(staticGroup, sx * 6.6, OUTSIDE_C + 0.4, -116.6, 0.32, 8.9, 3.4, mats.cedarMat, 0.02, 0.25);
    for (const by of [1.4, 4.4, 7.4]) addBoxMesh(staticGroup, sx * 6.6, OUTSIDE_C + by, -116.6, 0.4, 0.22, 3.5, mats.bronzeMat, 0.01, 0.3);
  }

  // 5 Walkable Limestone Steps ascending through South Royal Gate (-1.20 c -> 0.00 c)
  for (let i = 0; i < 5; i++) {
    const z0 = -125.0 + i * 1.05;
    const topY = OUTSIDE_C + (i + 1) * 0.24;
    addBoxMesh(staticGroup, 0, OUTSIDE_C - 0.1, (z0 - 118.9) * 0.5, 15.6, topY - OUTSIDE_C + 0.1, -118.9 - z0, mats.ashlarMat);
    pushPlatform(-7.8, OUTSIDE_C - 0.2, z0, 7.8, topY, -118.8);
    stoneUnder(-7.8, OUTSIDE_C - 0.2, z0, 7.8, topY, -118.8);
  }

  // ---------------------------------------------------------------------------
  // 3. HOUSE OF THE FOREST OF LEBANON (100 x 50 x 30 CUBITS, 1 Kgs 7:2-5; 10:16-17, 21)
  //    Bounds: X in [-50, +50] (100c), Z in [-95, -45] (50c), Height = 30c above plinth (1.20c..31.20c)
  // ---------------------------------------------------------------------------
  // Costly 8- and 10-cubit foundation stone podium (1 Kgs 7:10)
  addBoxMesh(staticGroup, 0, -0.2, -70, 102.4, FOREST_C + 0.2, 52.4, mats.megalithMat, 0.04, 0.1);
  // Cedar floor planking across the 100 x 50 interior
  addBoxMesh(staticGroup, 0, FOREST_C - 0.08, -70, 97.0, 0.1, 47.0, mats.cedarMat, 0.01, 0.25);
  pushPlatform(-50, 0, -95, 50, FOREST_C, -45);

  // 5 Walkable Steps at South Portal (Z = -100.2 .. -95.0, X in [-8.5, +8.5])
  for (let i = 0; i < 5; i++) {
    const z0 = -100.2 + i * 1.04;
    const topY = (i + 1) * 0.24;
    addBoxMesh(staticGroup, 0, 0, (z0 - 94.8) * 0.5, 17.0, topY, -94.8 - z0, mats.ashlarMat);
    pushPlatform(-8.5, 0, z0, 8.5, topY, -94.8);
    stoneUnder(-8.5, 0, z0, 8.5, topY, -94.8);
  }
  // 5 Walkable Steps at North Portal (Z = -45.0 .. -39.8, X in [-8.5, +8.5])
  for (let i = 0; i < 5; i++) {
    const z1 = -39.8 - i * 1.04;
    const topY = (i + 1) * 0.24;
    addBoxMesh(staticGroup, 0, 0, (-45.2 + z1) * 0.5, 17.0, topY, z1 + 45.2, mats.ashlarMat);
    pushPlatform(-8.5, 0, -45.2, 8.5, topY, z1);
    stoneUnder(-8.5, 0, -45.2, 8.5, topY, z1);
  }

  const FH_TOP = FOREST_C + 30.0; // 31.20 c

  // East & West End Walls (X = +-50, solid costly ashlar exterior + warm cedar interior lining)
  addSolidBlock(-50.0, 0, -95.0, -48.4, FH_TOP, -45.0, mats.ashlarMat, true);
  addBoxMesh(staticGroup, -48.25, FOREST_C, -70, 0.28, 29.6, 46.8, mats.cedarMat);
  addSolidBlock(48.4, 0, -95.0, 50.0, FH_TOP, -45.0, mats.ashlarMat, true);
  addBoxMesh(staticGroup, 48.25, FOREST_C, -70, 0.28, 29.6, 46.8, mats.cedarMat);

  // South & North Long Walls (Z = -95 and Z = -45) with 15c-wide portals (X in [-7.5, +7.5])
  // Lower wall zone up to clerestory sill (Y = 0 .. 17.8 c)
  const CLERESTORY_BASE = FOREST_C + 16.6; // 17.80 c
  const sunWindows: [number, number, number, number, number][] = [];
  const hallWindows: [number, number, number, number, number][] = [];
  for (const wz of [-94.2, -45.8]) {
    const zMin = wz - 0.8;
    const zMax = wz + 0.8;
    // West & East lower wall wings flanking the central portal
    addSolidBlock(-50.0, 0, zMin, -7.5, CLERESTORY_BASE, zMax, mats.ashlarMat, true);
    addSolidBlock(7.5, 0, zMin, 50.0, CLERESTORY_BASE, zMax, mats.ashlarMat, true);
    // Squared cedar portal jambs & lintel (1 Kgs 7:5, clear headroom 14.5 c)
    addBoxMesh(staticGroup, -7.8, FOREST_C, wz, 0.9, 14.6, 2.1, mats.darkCedarMat);
    addBoxMesh(staticGroup, 7.8, FOREST_C, wz, 0.9, 14.6, 2.1, mats.darkCedarMat);
    addSolidBlock(-8.2, FOREST_C + 14.4, zMin, 8.2, CLERESTORY_BASE, zMax, mats.darkCedarMat, true);
    // Interior cedar paneling along lower walls
    const innerZ = wz < -70 ? wz + 0.88 : wz - 0.88;
    addBoxMesh(staticGroup, -28.0, FOREST_C, innerZ, 40.5, 16.4, 0.22, mats.cedarMat);
    addBoxMesh(staticGroup, 28.0, FOREST_C, innerZ, 40.5, 16.4, 0.22, mats.cedarMat);
    // Open folded cedar door leaves recessed against jambs
    for (const dx of [-6.9, 6.9]) {
      addBoxMesh(staticGroup, dx, FOREST_C, wz + (wz < -70 ? 1.5 : -1.5), 0.35, 13.8, 2.6, mats.carvedCedarMat);
    }
  }

  // 3 Tiers of Opposing Squared Clerestory Windows (1 Kgs 7:4-5: window opposite window in 3 ranks!)
  // 12 window bays across X (-41.25 .. +41.25, step 7.5 c), North directly opposite South!
  const sunBeams: { mesh: THREE.Mesh; baseOpacity: number; phase: number }[] = [];
  const sunBeamMatProto = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff2a0'),
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  for (const wz of [-94.2, -45.8]) {
    const zMin = wz - 0.8;
    const zMax = wz + 0.8;
    // Collider for upper clerestory wall (well above gallery head height if kept inside wall thickness!)
    pushCollider(-50.0, CLERESTORY_BASE, zMin, 50.0, FH_TOP, zMax);

    // Corner masonry piers
    addBoxMesh(staticGroup, -47.2, CLERESTORY_BASE, wz, 5.6, FH_TOP - CLERESTORY_BASE, 1.6, mats.ashlarMat);
    addBoxMesh(staticGroup, 47.2, CLERESTORY_BASE, wz, 5.6, FH_TOP - CLERESTORY_BASE, 1.6, mats.ashlarMat);

    for (let rank = 0; rank < 3; rank++) {
      const bandY = CLERESTORY_BASE + rank * 4.2;
      // Horizontal ashlar spandrel & cedar sill beam
      addBoxMesh(staticGroup, 0, bandY, wz, 88.8, 1.15, 1.6, mats.ashlarMat);
      addBoxMesh(staticGroup, 0, bandY + 1.15, wz, 89.2, 0.35, 1.85, mats.darkCedarMat);
      const winH = 2.35;
      const winY = bandY + 1.5;

      // Mullion piers between the 12 squared windows
      for (let m = 0; m <= 12; m++) {
        const mx = -45.0 + m * 7.5;
        addBoxMesh(staticGroup, mx, winY, wz, 4.1, winH, 1.6, mats.ashlarMat);
      }
      // 12 Squared Cedar Window Frames ("all doorways & windows had squared frames", 1 Kgs 7:5)
      for (let wIdx = 0; wIdx < 12; wIdx++) {
        const wx = -41.25 + wIdx * 7.5;
        if (wz < -70) sunWindows.push([wx - 1.39, wx + 1.39, winY, winY + winH - 0.3, wz + 0.8]);   // the inner face
        // Left, right, top squared cedar casing
        addBoxMesh(staticGroup, wx - 1.55, winY, wz, 0.32, winH, 1.9, mats.darkCedarMat);
        addBoxMesh(staticGroup, wx + 1.55, winY, wz, 0.32, winH, 1.9, mats.darkCedarMat);
        addBoxMesh(staticGroup, wx, winY + winH - 0.3, wz, 3.4, 0.32, 1.9, mats.darkCedarMat);
        // A lattice of square cedar bars (interpretive), fine enough to read as a window, coarse enough not to
        // alias — the opening itself is open, so the sun through it is real (§4.2 B).
        for (const lx of [-0.7, 0, 0.7]) addBoxMesh(staticGroup, wx + lx, winY, wz, 0.16, winH - 0.3, 0.16, mats.cedarMat, 0.01, 0.3);
        for (let k = 1; k < 4; k++) addBoxMesh(staticGroup, wx, winY + ((winH - 0.3) * k) / 4, wz, 2.9, 0.16, 0.16, mats.cedarMat, 0.01, 0.3);
      }
      // Top cornice above rank
      addBoxMesh(staticGroup, 0, winY + winH, wz, 89.2, 0.35, 1.85, mats.darkCedarMat);
    }
    // Roof beam ends under a projecting stone cornice ("from foundation to coping", 7:9) — no dark wall cap.
    for (let bx = -49; bx <= 49; bx += 1.75) addBoxMesh(staticGroup, bx, FH_TOP - 1.25, wz + (wz < -70 ? -0.95 : 0.95), 0.55, 0.55, 0.5, mats.cedarMat, 0.02, 0.3);
    addBoxMesh(staticGroup, 0, FH_TOP - 0.7, wz, 101.0, 0.7, 2.6, mats.ashlarMat, 0.06);
  }

  // Angled warm golden sunlight shafts slanting down from South clerestory windows into the cedar hall
  // The solid golden cones are gone: shafts come only from the real windows and the real sun (shared addShafts,
  // part A — adapter listed). Nothing is drawn here.
  for (let b = 0; b < 0; b++) {
    const bx = -37.5 + b * 10.7;
    const beamMat = sunBeamMatProto.clone();
    const beamGeo = new THREE.CylinderGeometry(1.15, 2.65, 24.5, 12, 1, true);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(bx, FOREST_C + 14.8, -82.5);
    beam.rotation.x = -0.62; // slants from South high windows northward (+Z) onto nave & pillars
    beam.rotation.z = -0.14;
    beam.castShadow = false;
    beam.receiveShadow = false;
    beam.userData.noAO = true;
    beam.userData.dynamic = true;
    beam.userData.noCast = true;
    dynamicGroup.add(beam);
    sunBeams.push({ mesh: beam, baseOpacity: 0.075 + (b % 3) * 0.012, phase: b * 0.9 });
  }

  // 4 Rows of 15 Towering Lebanon Cedar Pillars (4 x 15 = 60 per MT 7:2; LXX 3x15=45 noted in Evidence)
  const rowZs = [-85.5, -77.0, -63.0, -54.5];
  const colH = 27.2;
  for (const rz of rowZs) {
    for (let i = 0; i < 15; i++) {
      const cx = -42.0 + i * 6.0;
      // Plain stone base: a square plinth and a low torus drum, 0.75 c in all (interpretive)
      addBoxMesh(staticGroup, cx, FOREST_C, rz, 2.0, 0.45, 2.0, mats.ashlarMat);
      const drum = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.17, 6, 16).rotateX(Math.PI / 2), mats.ashlarMat);
      drum.position.set(cx, FOREST_C + 0.55, rz);
      // Its 0.17 c tube gets 3–5 atlas texels a face, next to a sky-lit chart: the bleed, ×44 in the hall, drew a white
      // ring at every pillar foot. Kept in the bake's layout, drawn lit by the hall's probe instead (lightmap.ts).
      drum.userData.lightmapOff = true;
      staticGroup.add(drum);
      // A cedar trunk, 1.5 c at the base tapering to 1.25 at the top (interpretive), adze-faceted (16 flats)
      const shaftGeo = new THREE.CylinderGeometry(0.625, 0.75, colH, 40, 4).toNonIndexed();
      // Smooth round the trunk (the triangles stay as they are: the bake's layout is made from them). Flat normals gave the grain shader a new
      // direction on every flat, and the shafts came out in dark and salmon stripes.
      {
        const sp = shaftGeo.attributes.position as THREE.BufferAttribute, sn = shaftGeo.attributes.normal as THREE.BufferAttribute;
        for (let v = 0; v < sp.count; v++) if (Math.abs(sn.getY(v)) < .5) { const x = sp.getX(v), z = sp.getZ(v), r = Math.hypot(x, z); sn.setXYZ(v, x / r, .0046, z / r); }
      }
      const shaft = new THREE.Mesh(shaftGeo, mats.cedarPostMat);
      // Forty narrow strips a trunk, two or three atlas texels each: the bake gave neighbours a dark and a pale one, and the shafts came out in hard stripes with
      // black tongues at the top. Like the drums, they stay in the bake's layout and are lit by the hall's probe.
      shaft.userData.lightmapOff = true;
      shaft.position.set(cx, FOREST_C + 0.65 + colH * 0.5, rz);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      staticGroup.add(shaft);
      // A timber bolster under the beam, 1.5 c long, shaped — no classical capital, no metal band (not in the text)
      addBoxMesh(staticGroup, cx, FOREST_C + 0.65 + colH, rz, 1.4, 0.7, 1.4, mats.cedarMat, 0.05);
      addBoxMesh(staticGroup, cx, FOREST_C + 0.65 + colH + 0.45, rz, 1.0, 0.5, 2.9, mats.cedarMat, 0.12);

      pushCollider(cx - 0.80, FOREST_C, rz - 0.80, cx + 0.80, FOREST_C + 29.0, rz + 0.80);
      counts.cedarPillars++;
    }
    // Massive longitudinal trimmed cedar architrave beam (1 Kgs 7:2)
    addBoxMesh(staticGroup, 0, FOREST_C + 28.8, rz, 96.4, 1.15, 1.5, mats.darkCedarMat);
  }

  // 15 Transverse Cedar Roof Beams + Full Coffered Cedar Roof Deck (1 Kgs 7:3)
  for (let i = 0; i < 15; i++) {
    const cx = -42.0 + i * 6.0;
    addBoxMesh(staticGroup, cx, FOREST_C + 29.2, -70, 1.1, 0.95, 47.6, mats.cedarMat);
  }
  addBoxMesh(staticGroup, 0, FH_TOP - 0.1, -70, 99.6, 0.85, 49.6, mats.cedarMat);
  // A flat roof finished in lime plaster with a gentle fall, parapet all round, a stair hatch — not red boards.
  addFlatRoof(0, -70, 100.6, 50.6, FH_TOP + 0.75);

  // 3 Tiers x 15 = 45 Upper Cedar Side-Chamber Alcove Beams (1 Kgs 7:3: "45, 15 in a row")
  // Built as framed cedar structural chamber-bays along the North upper colonnade aisle (Z = -58.8)
  // above head height so both MT counts (4 rows of pillars AND 45 chamber-beams in 3x15) stand visibly!
  for (let tier = 0; tier < 3; tier++) {
    const ty = FOREST_C + 16.2 + tier * 4.1;
    addBoxMesh(staticGroup, 0, ty, -58.75, 90.0, 0.38, 6.8, mats.cedarMat);
    for (let b = 0; b < 15; b++) {
      const bx = -42.0 + b * 6.0;
      addBoxMesh(staticGroup, bx, ty + 0.38, -58.75, 0.42, 3.65, 6.4, mats.darkCedarMat);
      counts.sideChambers++;
    }
  }

  // ---------------------------------------------------------------------------
  // WALKABLE CEDAR STAIRWAY (+15.0 CUBITS) & UPPER CEDAR GALLERY OVERLOOK
  // ---------------------------------------------------------------------------
  // 40 wide cedar steps ascending East along the South aisle (Z in [-93.0, -88.1]):
  // Starts at X = -36.0 (Y = 1.20 c) -> reaches X = +2.0 at GALLERY_C = 16.20 c (+15.0 c net rise!)
  // Step rise = 0.375 c (0.167 m at 0.445 m, 0.197 m at 0.525 m — well under 0.50 m!)
  for (let s = 0; s < 40; s++) {
    const sx0 = -36.0 + s * 0.95;
    const sx1 = sx0 + 1.12;
    const topY = FOREST_C + (s + 1) * 0.375;
    // Visual cedar tread + stringer support
    addBoxMesh(staticGroup, (sx0 + sx1) * 0.5, topY - 0.38, -90.55, 1.12, 0.38, 4.9, mats.cedarMat);
    if (s % 4 === 0) {
      addBoxMesh(staticGroup, (sx0 + sx1) * 0.5, FOREST_C, -90.55, 0.55, topY - FOREST_C, 4.5, mats.darkCedarMat);
      pushCollider((sx0 + sx1) * 0.5 - 0.275, FOREST_C, -92.8, (sx0 + sx1) * 0.5 + 0.275, topY - 0.38, -88.3);
    }
    pushPlatform(sx0, FOREST_C, -93.0, sx1, topY, -88.1);
    // open under the treads, so only the part lower than a head is closed
    if (topY - FOREST_C < 4.5) stoneUnder(sx0, FOREST_C, -93.0, sx1, topY, -88.1);
  }
  // Stair north-side carved cedar guardrail (guides walker cleanly up the 4.9c-wide stair)
  for (let s = 0; s < 10; s++) {
    const rx = -34.2 + s * 3.8;
    const ry = FOREST_C + (s + 0.5) * 1.5;
    addBoxMesh(staticGroup, rx, ry, -88.0, 0.35, 2.1, 0.35, mats.darkCedarMat);
    addBoxMesh(staticGroup, rx, ry + 1.85, -88.0, 3.9, 0.25, 0.38, mats.goldMat);
  }
  pushCollider(-36.0, FOREST_C, -88.15, 1.8, GALLERY_C + 1.8, -87.8);

  // Upper Cedar Gallery Deck (Y = 16.20 c, 15.0 c above hall floor):
  // 1) South-East Promenade (X: +1.8 .. +48.2, Z: -93.2 .. -87.8)
  addBoxMesh(staticGroup, 25.0, GALLERY_C - 0.55, -90.5, 46.6, 0.55, 5.5, mats.cedarMat);
  pushPlatform(1.8, GALLERY_C - 0.6, -93.2, 48.2, GALLERY_C, -87.8);
  // 2) East Grand Overlook Balcony spanning full 50-cubit hall width! (X: +42.2 .. +48.2, Z: -93.2 .. -46.8)
  addBoxMesh(staticGroup, 45.2, GALLERY_C - 0.55, -70.0, 6.2, 0.55, 46.4, mats.cedarMat);
  pushPlatform(42.2, GALLERY_C - 0.6, -93.2, 48.2, GALLERY_C, -46.8);
  // 3) North Upper Gallery Promenade (X: -48.2 .. +48.2, Z: -52.2 .. -46.8)
  addBoxMesh(staticGroup, 0.0, GALLERY_C - 0.55, -49.5, 96.4, 0.55, 5.5, mats.cedarMat);
  pushPlatform(-48.2, GALLERY_C - 0.6, -52.2, 48.2, GALLERY_C, -46.8);
  // 4) West Overlook Balcony (X: -48.2 .. -42.2, Z: -85.5 .. -46.8)
  addBoxMesh(staticGroup, -45.2, GALLERY_C - 0.55, -66.15, 6.2, 0.55, 38.7, mats.cedarMat);
  pushPlatform(-48.2, GALLERY_C - 0.6, -85.5, -42.2, GALLERY_C, -46.8);

  // Gallery Carved Cedar & Gold Balustrades (1.85 c = 0.82 m high so walker stays safely on gallery)
  const addBalustrade = (x0: number, z0: number, x1: number, z1: number) => {
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const w = Math.max(0.36, Math.abs(x1 - x0));
    const d = Math.max(0.36, Math.abs(z1 - z0));
    addBoxMesh(staticGroup, cx, GALLERY_C, cz, w, 0.35, d, mats.darkCedarMat);
    addBoxMesh(staticGroup, cx, GALLERY_C + 1.55, cz, w, 0.3, d, mats.darkCedarMat);
    addBoxMesh(staticGroup, cx, GALLERY_C + 1.85, cz, w + 0.06, 0.1, d + 0.06, mats.goldMat);
    const len = Math.max(w, d);
    const posts = Math.max(2, Math.floor(len / 2.2));
    for (let p = 0; p <= posts; p++) {
      const t = p / posts;
      const px = w >= d ? THREE.MathUtils.lerp(Math.min(x0, x1) + 0.2, Math.max(x0, x1) - 0.2, t) : cx;
      const pz = d > w ? THREE.MathUtils.lerp(Math.min(z0, z1) + 0.2, Math.max(z0, z1) - 0.2, t) : cz;
      addBoxMesh(staticGroup, px, GALLERY_C + 0.35, pz, 0.24, 1.2, 0.24, mats.cedarMat);
    }
    pushCollider(x0, GALLERY_C, z0, x1, GALLERY_C + 1.95, z1);
  };
  addBalustrade(2.2, -87.95, 42.2, -87.6); // South-East inner rail
  addBalustrade(42.0, -87.8, 42.38, -52.2); // East Balcony nave overlook rail
  addBalustrade(-42.2, -52.4, 42.2, -52.05); // North Gallery inner rail
  addBalustrade(-42.38, -85.5, -42.0, -52.2); // West Balcony nave overlook rail
  addBalustrade(-48.2, -85.7, -42.0, -85.35); // West Balcony south stop rail

  // ---------------------------------------------------------------------------
  // 200 LARGE GOLD SHIELDS + 300 GOLD BUCKLERS + PURE-GOLD VESSELS (1 Kgs 10:16-17, 21)
  // ---------------------------------------------------------------------------
  // 200 Large Beaten-Gold Shields (tsinnah, 10:16) via InstancedMesh
  // The throne lions also instance InteriorGold, but have no shield attributes.
  const shieldGold = mats.goldMat.clone();
  shieldGold.onBeforeCompile = mats.goldMat.onBeforeCompile;
  shieldGold.defines = { ...mats.goldMat.defines, WALK_SHIELD: '' };
  const largeShieldGeo = shieldGeometry(true, !!opts.phone);
  const largeShieldMesh = new THREE.InstancedMesh(largeShieldGeo, shieldGold, 200);
  largeShieldMesh.name = 'Large gold shields'; largeShieldMesh.castShadow = true;
  largeShieldMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let lsIdx = 0;
  // Fifty on each of the four walls.
  for (const side of [-1, 1]) {
    // Peg ends flush with the cedar lining (south -93.21, north -46.57).
    const wz = side < 0 ? -93.21 + 0.06 : -46.57 - 0.06;
    const rotY = side < 0 ? 0 : Math.PI;
    // 25 on West lower wall + 25 on East lower wall
    for (const wing of [-1, 1]) {
      for (let k = 0; k < 25; k++) {
        const row = k < 13 ? 0 : 1;
        const col = k < 13 ? k : k - 13;
        const span = k < 13 ? 12 : 11;
        const wx = wing * (9.8 + (col / span) * 36.2);
        // Above stair on SW wing, lift shields cleanly above stair line
        const baseY = side < 0 && wing < 0 ? FOREST_C + 10.2 + row * 3.1 : FOREST_C + 6.8 + row * 3.4;
        dummy.position.set(wx, baseY, wz);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        largeShieldMesh.setMatrixAt(lsIdx++, dummy.matrix);
      }
    }
  }
  for (const exSide of [-1, 1]) {
    const wx = exSide < 0 ? -(48.25 - 0.14) + 0.06 : (48.25 - 0.14) - 0.06;
    const rotY = exSide < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    for (let k = 0; k < 50; k++) {
      const row = Math.floor(k / 10); // 5 tiers of 10 shields across the 50-cubit cedar end walls!
      const col = k % 10;
      const wz = -90.5 + (col / 9) * 41.0;
      const wy = FOREST_C + 5.8 + row * 4.4 + (row >= 2 ? 3.2 : 0);
      dummy.position.set(wx, wy, wz);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      largeShieldMesh.setMatrixAt(lsIdx++, dummy.matrix);
    }
  }
  largeShieldMesh.count = lsIdx;
  largeShieldMesh.instanceMatrix.needsUpdate = true;
  dynamicGroup.add(largeShieldMesh);
  counts.largeShields = lsIdx; // 200 exact!

  // 300 Beaten-Gold Bucklers (magen, 10:17): 5 round convex shields mounted on each of the 60 cedar pillars!
  const bucklerGeo = shieldGeometry(false, !!opts.phone);

  const bucklerMesh = new THREE.InstancedMesh(bucklerGeo, shieldGold, 300);
  bucklerMesh.name = 'Gold bucklers'; bucklerMesh.castShadow = true;
  bucklerMesh.receiveShadow = true;
  let bkIdx = 0;
  for (const rz of rowZs) {
    const faceNaveRot = rz < -70 ? 0 : Math.PI;
    const faceAisleRot = rz < -70 ? Math.PI : 0;
    const dzSign = rz < -70 ? 1 : -1;
    // The peg reaches back .045 to the tapered shaft.
    const pillarR = (hOff: number) => 0.75 - 0.125 * (hOff - 0.65) / colH;
    for (let i = 0; i < 15; i++) {
      const cx = -42.0 + i * 6.0;
      // 3 bucklers facing the central nave (low, mid, high) + 2 facing the side aisle = 5 per pillar x 60 = 300!
      for (const hOff of [7.2, 13.5, 20.4]) {
        dummy.position.set(cx, FOREST_C + hOff, rz + dzSign * (pillarR(hOff) + 0.045));
        dummy.rotation.set(0, faceNaveRot, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bucklerMesh.setMatrixAt(bkIdx++, dummy.matrix);
      }
      for (const hOff of [9.6, 17.6]) {
        dummy.position.set(cx, FOREST_C + hOff, rz - dzSign * (pillarR(hOff) + 0.045));
        dummy.rotation.set(0, faceAisleRot, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bucklerMesh.setMatrixAt(bkIdx++, dummy.matrix);
      }
    }
  }
  bucklerMesh.count = bkIdx;
  bucklerMesh.instanceMatrix.needsUpdate = true;
  dynamicGroup.add(bucklerMesh);
  counts.smallShields = bkIdx; // 300 exact!

  // Pure-Gold Royal Drinking Vessels on Two Carved Cedar Banquet Tables (1 Kgs 10:21)
  // Placed along nave margins Z = -74.0 and Z = -66.0 so central Z = -70 nave stays 100% open!
  for (const [tx, tz] of [
    [-18.0, -74.0],
    [18.0, -74.0],
  ] as const) {
    addBoxMesh(staticGroup, tx, FOREST_C + 1.65, tz, 7.6, 0.28, 2.2, mats.carvedCedarMat);
    addBoxMesh(staticGroup, tx, FOREST_C + 1.93, tz, 7.7, 0.06, 2.3, mats.goldMat);
    for (const lx of [-3.3, 3.3]) {
      for (const lz of [-0.85, 0.85]) {
        addBoxMesh(staticGroup, tx + lx, FOREST_C, tz + lz, 0.34, 1.65, 0.34, mats.darkCedarMat);
      }
    }
    pushCollider(tx - 3.9, FOREST_C, tz - 1.2, tx + 3.9, FOREST_C + 2.5, tz + 1.2);

    // 12 pure-gold chalices, pitchers & platters per table
    for (let v = 0; v < 12; v++) {
      const vx = tx - 3.1 + (v % 6) * 1.24;
      const vz = tz + (v < 6 ? -0.46 : 0.46);
      const isPitcher = v % 3 === 0;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(isPitcher ? 0.22 : 0.16, 0.14, isPitcher ? 0.72 : 0.46, 32),
        mats.goldMat,
      );
      stem.position.set(vx, FOREST_C + 1.99 + (isPitcher ? 0.36 : 0.23), vz);
      stem.castShadow = true;
      staticGroup.add(stem);
      counts.goldVessels++;
    }
  }

  // ---------------------------------------------------------------------------
  // 4. PORCH OF PILLARS (50 x 30 CUBITS, 1 Kgs 7:6) + THRESHOLD CANOPY (AV)
  //    Bounds: X in [-25, +25] (50c), Z in [-22, +8] (30c), Fore-Porch Z in [-28, -22]
  // ---------------------------------------------------------------------------
  addBoxMesh(staticGroup, 0, -0.2, -7.0, 51.6, PORCH_C + 0.2, 31.2, mats.ashlarMat, 0.03, 0.14);
  addBoxMesh(staticGroup, 0, -0.2, -25.0, 33.0, PORCH_C + 0.2, 6.8, mats.ashlarMat, 0.03, 0.14);
  pushPlatform(-25, 0, -22, 25, PORCH_C, 8);
  stoneUnder(-25.8, 0, -22.6, 25.8, PORCH_C, 8.6);   // as wide as the podium is drawn
  pushPlatform(-16.5, 0, -28.4, 16.5, PORCH_C, -22);
  stoneUnder(-16.5, 0, -28.4, 16.5, PORCH_C, -22);

  // 6 Walkable Limestone Steps ascending North from Great Court (Z = -34.4 .. -28.4, X in [-12, +12])
  for (let i = 0; i < 6; i++) {
    const z0 = -34.4 + i * 1.0;
    const topY = (i + 1) * 0.30;
    addBoxMesh(staticGroup, 0, 0, (z0 - 28.2) * 0.5, 24.0, topY, -28.2 - z0, mats.ashlarMat);
    pushPlatform(-12.0, 0, z0, 12.0, topY, -28.2);
    stoneUnder(-12.0, 0, z0, 12.0, topY, -28.2);
  }
  // Low flanking cheek-walls beside Porch steps
  addSolidBlock(-13.8, 0, -34.4, -12.0, 2.5, -28.0, mats.ashlarMat, true);
  addSolidBlock(12.0, 0, -34.4, 13.8, 2.5, -28.0, mats.ashlarMat, true);

  const PORCH_TOP = PORCH_C + 22.0; // 23.80 c
  // Fore-Porch Columns & Heavy Carved Cedar Canopy Beam ("av", 1 Kgs 7:6)
  for (const fx of [-14.5, -9.0, 9.0, 14.5]) {
    addBoxMesh(staticGroup, fx, PORCH_C, -26.4, 1.9, 0.6, 1.9, mats.ashlarMat);
    const fc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 15.6, 14), mats.cedarMat);
    fc.position.set(fx, PORCH_C + 0.6 + 7.8, -26.4);
    fc.castShadow = true;
    staticGroup.add(fc);
    addBoxMesh(staticGroup, fx, PORCH_C + 16.2, -26.4, 2.1, 0.85, 2.1, mats.darkCedarMat);
    pushCollider(fx - 0.75, PORCH_C, -27.15, fx + 0.75, PORCH_C + 17.0, -25.65);
  }
  // Projecting Threshold Canopy Entablature ("av")
  addBoxMesh(staticGroup, 0, PORCH_C + 17.05, -25.0, 34.4, 1.85, 7.2, mats.darkCedarMat);
  addBoxMesh(staticGroup, 0, PORCH_C + 18.9, -25.0, 35.2, 0.55, 7.8, mats.goldMat);

  // Double Hypostyle Colonnade inside Porch of Pillars (leaving 16.4c wide central axis!)
  for (const pz of [-20.5, -10.5, -0.5]) {
    for (const px of [-20.5, -14.8, -9.0, 9.0, 14.8, 20.5]) {
      addBoxMesh(staticGroup, px, PORCH_C, pz, 2.0, 0.65, 2.0, mats.ashlarMat);
      const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 19.6, 14), mats.cedarMat);
      pc.position.set(px, PORCH_C + 0.65 + 9.8, pz);
      pc.castShadow = true;
      staticGroup.add(pc);
      addBoxMesh(staticGroup, px, PORCH_C + 20.25, pz, 2.3, 0.95, 2.3, mats.darkCedarMat);
      pushCollider(px - 0.82, PORCH_C, pz - 0.82, px + 0.82, PORCH_C + 21.2, pz + 0.82);
    }
    addBoxMesh(staticGroup, 0, PORCH_C + 21.2, pz, 48.6, 0.8, 1.5, mats.darkCedarMat);
  }

  // Porch East & West Wing Walls + Coffered Roof
  addSolidBlock(-25.0, 0, -22.0, -23.5, PORCH_TOP, 8.0, mats.ashlarMat, true);
  addBoxMesh(staticGroup, -23.35, PORCH_C, -7.0, 0.25, 21.4, 28.8, mats.cedarMat);
  addSolidBlock(23.5, 0, -22.0, 25.0, PORCH_TOP, 8.0, mats.ashlarMat, true);
  addBoxMesh(staticGroup, 23.35, PORCH_C, -7.0, 0.25, 21.4, 28.8, mats.cedarMat);
  addBoxMesh(staticGroup, 0, PORCH_TOP, -7.0, 50.6, 1.1, 30.6, mats.darkCedarMat);
  addBoxMesh(staticGroup, 0, PORCH_TOP + 1.1, -7.0, 51.2, 0.7, 31.2, mats.ashlarMat);

  // North Partition Wall between Porch of Pillars and Hall of the Throne (clear 14c portal X in [-7, +7])
  addSolidBlock(-25.0, 0, 6.6, -7.0, PORCH_TOP + 1.5, 8.2, mats.ashlarMat, true);
  addSolidBlock(7.0, 0, 6.6, 25.0, PORCH_TOP + 1.5, 8.2, mats.ashlarMat, true);
  addSolidBlock(-7.6, PORCH_C + 15.2, 6.5, 7.6, PORCH_TOP + 1.5, 8.3, mats.darkCedarMat, true);

  // ---------------------------------------------------------------------------
  // 5. HALL OF THE THRONE / PORCH OF JUDGMENT (1 Kgs 7:7) & IVORY-GOLD LION THRONE (10:18-20)
  //    Bounds: X in [-20, +20] (40c), Z in [+8, +44] (36c), Height = 24c above 2.40c floor
  // ---------------------------------------------------------------------------
  // 2 Threshold Steps from Porch (1.80c) up into Hall of Judgment (2.40c)
  addBoxMesh(staticGroup, 0, PORCH_C, 8.5, 14.0, 0.30, 1.0, mats.ashlarMat);
  pushPlatform(-7.0, PORCH_C, 8.0, 7.0, PORCH_C + 0.30, 9.2);
  addBoxMesh(staticGroup, 0, PORCH_C, 9.5, 14.0, 0.60, 1.0, mats.ashlarMat);
  pushPlatform(-7.0, PORCH_C, 9.0, 7.0, THRONE_C, 10.2);

  // Hall Podium + Floor-to-Rafter Cedar Floor & Coffered Paneling ("from floor to rafters", 1 Kgs 7:7)
  addBoxMesh(staticGroup, 0, -0.2, 26.0, 41.2, THRONE_C + 0.2, 36.4, mats.ashlarMat, 0.03, 0.14);
  addBoxMesh(staticGroup, 0, THRONE_C - 0.06, 26.5, 37.2, 0.08, 33.4, mats.cedarMat, 0.01, 0.22);
  // (The crimson-and-gold runner is removed: not in the text — ruling 6.)
  pushPlatform(-20, 0, 9.8, 20, THRONE_C, 44.0);
  stoneUnder(-20, 0, 9.8, 20, THRONE_C, 44.0);

  const HALL_TOP = THRONE_C + 24.0; // 26.40 c

  // North Rear Wall behind Throne (Z in [42.4, 44.0]) — solid stone outside, full carved cedar + gold fillets inside
  addSolidBlock(-20.0, 0, 42.4, 20.0, HALL_TOP, 44.0, mats.ashlarMat, true);
  addBoxMesh(staticGroup, 0, THRONE_C, 42.18, 37.2, 23.6, 0.32, mats.carvedCedarMat, 0.02, 0.22);

  // West & East Walls (X = +-20) with 7-cubit clear royal doors (Z in [17.0, 24.0]) + exterior 8-step stairs!
  for (const sx of [-1, 1]) {
    const xOut = sx * 20.0;
    const xIn = sx * 18.5;
    // South segment (Z: 8.0 .. 17.0) & North segment (Z: 24.0 .. 44.0)
    addSolidBlock(xOut, 0, 8.0, xIn, HALL_TOP, 17.0, mats.ashlarMat, true);
    // North segment, pierced by three high clerestory openings (interpretive, as before — now real openings the
    // afternoon sun comes through, where glowing panes stood): below the sill, above the head, and the piers between.
    const W0 = THRONE_C + 17.5, W1 = THRONE_C + 20.1, WZ = [26.4, 31.9, 37.4];
    addSolidBlock(xOut, 0, 24.0, xIn, W0, 44.0, mats.ashlarMat, true);
    addSolidBlock(xOut, W1, 24.0, xIn, HALL_TOP, 44.0, mats.ashlarMat, false);
    for (const [z0, z1] of [[24.0, WZ[0]!], [WZ[0]! + 2.2, WZ[1]!], [WZ[1]! + 2.2, WZ[2]!], [WZ[2]! + 2.2, 44.0]] as const) {
      addSolidBlock(xOut, W0, z0, xIn, W1, z1, mats.ashlarMat, false);
    }
    if (sx < 0) for (const z0 of WZ) hallWindows.push([z0, z0 + 2.2, W0, W1, sx * 18.15]);   // the inner face (past the panelling)
    addSolidBlock(xOut, THRONE_C + 13.0, 17.0, xIn, HALL_TOP, 24.0, mats.darkCedarMat, true);

    // Interior floor-to-rafter carved cedar paneling
    const panelX = sx * 18.32;
    addBoxMesh(staticGroup, panelX, THRONE_C, 12.6, 0.28, 23.4, 8.8, mats.carvedCedarMat, 0.02, 0.22);
    addBoxMesh(staticGroup, panelX, THRONE_C, 33.2, 0.28, 17.5 - 0.1, 18.2, mats.carvedCedarMat, 0.02, 0.22);
    addBoxMesh(staticGroup, panelX, THRONE_C + 20.2, 33.2, 0.28, 23.4 - 20.2, 18.2, mats.carvedCedarMat, 0.02, 0.22);
    for (const [z0, z1] of [[24.1, 26.4], [28.6, 31.9], [34.1, 37.4], [39.6, 42.3]] as const) {
      addBoxMesh(staticGroup, panelX, THRONE_C + 17.4, (z0 + z1) / 2, 0.28, 2.8, z1 - z0, mats.carvedCedarMat, 0.02, 0.22);
    }
    addBoxMesh(staticGroup, panelX, THRONE_C + 13.0, 20.5, 0.28, 10.4, 7.0, mats.carvedCedarMat, 0.02, 0.22);

    // Exterior 8-step stairs descending from side portal (2.40 c) to Great Court (0.0 c)
    for (let st = 0; st < 8; st++) {
      const topY = THRONE_C - st * 0.30;
      const xa = sx * (20.0 + st * 0.95);
      const xb = sx * (20.0 + (st + 1) * 0.95 + 0.12);
      addBoxMesh(staticGroup, (xa + xb) * 0.5, 0, 20.5, Math.abs(xb - xa), topY, 7.2, mats.ashlarMat);
      pushPlatform(xa, 0, 16.9, xb, topY, 24.1);
      stoneUnder(Math.min(xa, xb), 0, 16.9, Math.max(xa, xb), topY, 24.1);
    }

  }

  // Carved Cedar Coffered Rafters & Ceiling in Hall of Judgment (1 Kgs 7:7)
  for (let r = 0; r < 7; r++) {
    const rz = 11.5 + r * 5.0;
    addBoxMesh(staticGroup, 0, HALL_TOP - 1.1, rz, 37.6, 0.95, 0.95, mats.darkCedarMat);
    addBoxMesh(staticGroup, 0, HALL_TOP - 1.16, rz, 37.6, 0.1, 0.3, mats.goldMat);
  }
  addBoxMesh(staticGroup, 0, HALL_TOP - 0.15, 26.0, 40.4, 0.9, 36.4, mats.cedarMat);
  addBoxMesh(staticGroup, 0, HALL_TOP + 0.75, 26.0, 41.0, 0.65, 37.0, mats.ashlarMat);
  addFlatRoof(0, 26.0, 41.0, 37.0, HALL_TOP + 1.4);

  // Golden clerestory light shaft illuminating Solomon's Ivory-and-Gold Throne (noAO = true)
  const throneShaftMat = sunBeamMatProto.clone();
  throneShaftMat.opacity = 0.11;
  const throneShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.2, 21.5, 16, 1, true), throneShaftMat);
  throneShaft.position.set(3.5, THRONE_C + 12.2, 35.6);
  throneShaft.rotation.z = 0.32;
  throneShaft.userData.noAO = true;
  throneShaft.userData.dynamic = true;
  throneShaft.userData.noCast = true;
  // The "golden shaft on the throne" was decoration (no gap, no sun behind it): removed (§4.2 D).
  throneShaft.geometry.dispose();

  // ---------------------------------------------------------------------------
  // SOLOMON'S GREAT IVORY THRONE OVERLAID WITH PURE GOLD (1 Kgs 10:18-20; 2 Chr 9:17-19)
  // ---------------------------------------------------------------------------
  const lionGeo = createStandingLionGeometry();
  const lionSpots: { x: number; y: number; z: number; rotY: number; scale: number }[] = [];
  const placeGoldenLion = (x: number, y: number, z: number, rotY: number, scale = 1.0) => {
    // The count and place come from the text (12 on the steps, 2 by the arms); the form is the authored sculpt
    // (public/models/walks-b/lion.glb, ruling 7), swapped in by placeThroneLions. This box lion holds the place until
    // it loads and is then hidden.
    lionSpots.push({ x, y, z, rotY, scale });
    const lion = new THREE.Mesh(lionGeo.clone(), mats.goldMat);
    lion.userData.dynamic = true;
    lion.userData.placeholderLion = true;
    lion.position.set(x, y, z);
    lion.rotation.y = rotY;
    lion.scale.setScalar(scale);
    lion.castShadow = true;
    lion.receiveShadow = true;
    staticGroup.add(lion);
  };

  // 6 Walkable Ascending Steps (Z = 26.0 .. 33.2, each 1.20c deep x 0.36c rise) + 12 Standing Golden Lions!
  for (let s = 0; s < 6; s++) {
    const z0 = 26.0 + s * 1.20;
    const topY = THRONE_C + (s + 1) * 0.36;
    // Ivory step riser framed in pure gold, extending back under dais
    addBoxMesh(staticGroup, 0, THRONE_C, (z0 + 33.4) * 0.5, 13.0, topY - THRONE_C, 33.4 - z0, mats.ivoryMat);
    addBoxMesh(staticGroup, 0, topY - 0.07, z0 + 0.1, 13.08, 0.08, 0.22, mats.goldMat);
    // Royal runner up central 5.6-cubit walkable path
    // ivory-faced riser with a gold nosing (§4.2 D); no runner
    addBoxMesh(staticGroup, 0, topY - 0.36, z0 + 0.02, 10.4, 0.34, 0.06, mats.ivoryMat, 0.004);
    addBoxMesh(staticGroup, 0, topY - 0.04, z0 + 0.04, 10.5, 0.06, 0.12, mats.goldMat, 0.004);

    pushPlatform(-6.5, THRONE_C, z0, 6.5, topY, 33.4);
    counts.throneSteps++;

    // Two standing golden lions on each step (left X = -5.35, right X = +5.35 -> 12 step lions, 1 Kgs 10:20!)
    // Facing south (-Z, rotY = Math.PI) with slight inward regal turn toward approaching supplicants!
    placeGoldenLion(-5.35, topY, z0 + 0.62, Math.PI - 0.18, 0.96);
    placeGoldenLion(5.35, topY, z0 + 0.62, -Math.PI + 0.18, 0.96);
    counts.stepLions += 2;

    // Small pedestal colliders around the outer lion rows, leaving X in [-4.4, +4.4] (8.8c = 3.9m) wide open!
    pushCollider(-6.4, topY, z0, -4.45, topY + 2.2, z0 + 1.2);
    pushCollider(4.45, topY, z0, 6.4, topY + 2.2, z0 + 1.2);
  }

  // Throne Dais Platform (X in [-7.5, +7.5], Z in [33.2, 40.8], Y = DAIS_C = 4.56 c): ivory-faced, a gold sheet on top
  addBoxMesh(staticGroup, 0, THRONE_C, 37.0, 15.0, DAIS_C - THRONE_C, 7.6, mats.ivoryMat);
  addBoxMesh(staticGroup, 0, DAIS_C - 0.08, 37.0, 15.14, 0.1, 7.74, mats.goldMat);
  pushPlatform(-7.5, THRONE_C, 33.2, 7.5, DAIS_C, 40.8);
  // Low ivory parapets on the dais sides with a gold cap rail (so a walker cannot drop 2.16 c off the sides)
  for (const sx of [-1, 1]) {
    addBoxMesh(staticGroup, sx * 7.3, DAIS_C, 37.1, 0.4, 1.7, 7.4, mats.ivoryMat);
    addBoxMesh(staticGroup, sx * 7.3, DAIS_C + 1.7, 37.1, 0.48, 0.15, 7.5, mats.goldMat);
    pushCollider(sx * 7.1, DAIS_C, 33.4, sx * 7.5, DAIS_C + 1.85, 40.8);
  }

  // Gold over ivory as a FRAME: rails along every edge of a face and two vertical stiles at the thirds — no centred
  // horizontal ever crosses a centred vertical (spec §2.8 no crosses; review B2). The previous tiled border did.
  const RAIL = 0.075;
  const goldFrame = (cx: number, y0: number, cz: number, w: number, h: number, d: number, stiles = true) => {
    for (const sy of [0, 1]) {
      const y = sy ? y0 + h - RAIL : y0;
      for (const sz of [-1, 1]) addBoxMesh(staticGroup, cx, y, cz + sz * d / 2, w + RAIL, RAIL, RAIL, mats.goldMat, 0.01, 0.4);
      for (const sx of [-1, 1]) addBoxMesh(staticGroup, cx + sx * w / 2, y, cz, RAIL, RAIL, d + RAIL, mats.goldMat, 0.01, 0.4);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBoxMesh(staticGroup, cx + sx * w / 2, y0, cz + sz * d / 2, RAIL, h, RAIL, mats.goldMat, 0.01, 0.4);
    if (stiles) for (const sx of [-1 / 6, 1 / 6]) for (const sz of [-1, 1]) addBoxMesh(staticGroup, cx + sx * w, y0 + RAIL, cz + sz * d / 2, RAIL * 0.8, h - 2 * RAIL, RAIL * 0.7, mats.goldMat, 0.01, 0.4);
  };

  // Golden Footstool Fastened to the Throne (2 Chr 9:18: "a footstool of gold attached to the throne")
  addBoxMesh(staticGroup, 0, DAIS_C, 35.35, 2.4, 0.52, 1.35, mats.goldMat);
  addBoxMesh(staticGroup, 0, DAIS_C + 0.52, 35.35, 2.1, 0.12, 1.1, mats.ivoryMat);

  // Great Ivory Throne Seat, Carved Armrests ("yadot") & Rounded Back ("rosh agol", 1 Kgs 10:18-19)
  // Throne base plinth
  addBoxMesh(staticGroup, 0, DAIS_C, 37.2, 4.2, 0.55, 2.8, mats.goldMat);
  // Ivory seat box in a gold frame; a plain cushion of undyed linen on it (an empty seat: nobody sits here)
  addBoxMesh(staticGroup, 0, DAIS_C + 0.55, 37.1, 3.3, 1.15, 2.3, mats.ivoryMat);
  goldFrame(0, DAIS_C + 0.55, 37.1, 3.3, 1.15, 2.3);
  addBoxMesh(staticGroup, 0, DAIS_C + 1.70, 37.05, 3.0, 0.2, 2.05, mats.ivoryMat);
  // Armrests (yadot): ivory panels, gold edge rails, a gold cap
  for (const ax of [-1.52, 1.52]) {
    addBoxMesh(staticGroup, ax, DAIS_C + 1.70, 37.05, 0.34, 1.05, 2.2, mats.ivoryMat);
    goldFrame(ax, DAIS_C + 1.70, 37.05, 0.34, 1.05, 2.2, false);
    addBoxMesh(staticGroup, ax, DAIS_C + 2.75, 37.05, 0.42, 0.18, 2.35, mats.goldMat);
  }
  // Rounded Back of the Throne (1 Kgs 10:19: "the throne had a rounded top behind it"): an ivory panel framed in gold
  // with stiles at the thirds; a gold plate behind it
  addBoxMesh(staticGroup, 0, DAIS_C + 1.70, 38.12, 3.36, 3.2, 0.42, mats.ivoryMat);
  goldFrame(0, DAIS_C + 1.70, 38.12, 3.36, 3.2, 0.42);
  addBoxMesh(staticGroup, 0, DAIS_C + 1.70, 38.34, 3.52, 3.25, 0.14, mats.goldMat);
  // Arched semicircular ivory-and-gold crown (Cylinder along Z axis)
  const roundTopIvory = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 0.42, 24, 1, false, 0, Math.PI), mats.ivoryMat);
  roundTopIvory.rotation.z = Math.PI * 0.5;
  roundTopIvory.rotation.y = Math.PI * 0.5;
  roundTopIvory.position.set(0, DAIS_C + 4.90, 38.12);
  roundTopIvory.castShadow = true;
  staticGroup.add(roundTopIvory);

  const roundTopGold = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.16, 12, 28, Math.PI), mats.goldMat);
  roundTopGold.position.set(0, DAIS_C + 4.90, 38.12);
  roundTopGold.castShadow = true;
  staticGroup.add(roundTopGold);

  // Two Standing Golden Lions beside the Armrests (1 Kgs 10:19)!
  placeGoldenLion(-2.25, DAIS_C + 0.55, 37.0, Math.PI, 1.08);
  placeGoldenLion(2.25, DAIS_C + 0.55, 37.0, Math.PI, 1.08);
  counts.armrestLions = 2;
  lionGeo.dispose();
  const ready = Promise.all([placeThroneLions(dynamicGroup, lionSpots, mats.goldMat, staticGroup), life.crowd.ready]).then(() => {});
  void ready.catch(() => {}); // Keep the returned rejection observable; collider-only fixtures do not await asset I/O.

  // Collider around Throne & Armrest Lions (leaving Z in [33.2, 34.6] in front of footstool walkable!)
  pushCollider(-2.9, DAIS_C, 34.7, 2.9, DAIS_C + 7.2, 38.8);

  // ---------------------------------------------------------------------------
  // 6. INNER COURTYARD GATE & FACADE TOWARD SOLOMON'S OWN HOUSE (1 Kgs 7:8)
  //    Bounds: X in [-78, -16], Z in [+54, +86] (explicitly unmeasured in 1 Kgs 7:8)
  // ---------------------------------------------------------------------------
  // 3-stone + 1-cedar Inner Court Wall with open 8-cubit bronze-and-cedar portal at X in [-51, -43]
  addCourtWallSegment(-78.0, 53.6, -51.0, 55.4, COURT_C, 1.32, true);
  addCourtWallSegment(-43.0, 53.6, -16.0, 55.4, COURT_C, 1.32, true);
  addCourtWallSegment(-78.0, 53.6, -76.2, 86.0, COURT_C, 1.32, true);
  addCourtWallSegment(-17.8, 53.6, -16.0, 86.0, COURT_C, 1.32, true);

  // Inner Courtyard Gate Piers & Cedar Architrave (X in [-51, -43] clear!)
  addSolidBlock(-53.2, COURT_C, 53.2, -51.0, 10.5, 55.8, mats.ashlarMat, true);
  addSolidBlock(-43.0, COURT_C, 53.2, -40.8, 10.5, 55.8, mats.ashlarMat, true);
  addSolidBlock(-53.8, 8.6, 53.0, -40.2, 10.6, 56.0, mats.darkCedarMat, true);
  // Open bronze-overlaid cedar gate leaves
  addBoxMesh(staticGroup, -50.5, COURT_C, 56.6, 0.32, 8.2, 3.2, mats.bronzeMat);
  addBoxMesh(staticGroup, -43.5, COURT_C, 56.6, 0.32, 8.2, 3.2, mats.bronzeMat);

  // Exterior Colonnaded Facade of Solomon's Own Residence & House of Pharaoh's Daughter (Z = 69..86)
  // Rendered honestly as an exterior porticoed massing rather than an invented room layout (1 Kgs 7:8)
  addSolidBlock(-76.2, COURT_C, 69.5, -17.8, 16.8, 86.0, mats.ashlarMat, true);
  addBoxMesh(staticGroup, -47.0, 15.2, 69.3, 58.6, 1.6, 1.2, mats.darkCedarMat);
  // Cedar portico colonnade across residence courtyard facade
  for (let i = 0; i < 7; i++) {
    const rx = -68.0 + i * 7.0;
    const rc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.66, 12.6, 12), mats.cedarMat);
    rc.position.set(rx, 6.8, 66.8);
    rc.castShadow = true;
    staticGroup.add(rc);
    addBoxMesh(staticGroup, rx, 0, 66.8, 1.6, 0.5, 1.6, mats.ashlarMat);
    pushCollider(rx - 0.65, 0, 66.15, rx + 0.65, 13.5, 67.45);
  }
  addBoxMesh(staticGroup, -47.0, 13.1, 68.0, 48.0, 1.1, 3.4, mats.darkCedarMat);

  // ---------------------------------------------------------------------------
  // 7. NORTHERN STEPPED OVERLOOK TERRACE (1 Kgs 7:12; 10:5) & SOLOMON'S TEMPLE VISTA
  // ---------------------------------------------------------------------------
  // 12 Walkable Limestone Steps ascending North from Z = 90.0 to Z = 104.4 (X in [-24, +24], rise = 0.30 c)
  for (let i = 0; i < 12; i++) {
    const z0 = 90.0 + i * 1.20;
    const topY = (i + 1) * 0.30;
    addBoxMesh(staticGroup, 0, 0, (z0 + 104.6) * 0.5, 48.0, topY, 104.6 - z0, mats.ashlarMat);
    pushPlatform(-24.0, 0, z0, 24.0, topY, 104.6);
    stoneUnder(-24.0, 0, z0, 24.0, topY, 104.6);
  }
  // Retaining cheek walls flanking the 12 steps
  addSolidBlock(-25.8, 0, 90.0, -24.0, 4.2, 104.4, mats.ashlarMat, true);
  addSolidBlock(24.0, 0, 90.0, 25.8, 4.2, 104.4, mats.ashlarMat, true);

  // Panoramic Northern Overlook Terrace (X in [-45, +45], Z in [104.4, 118.8], Y = TERRACE_C = 3.60 c)
  addBoxMesh(staticGroup, 0, 0, 111.6, 90.0, TERRACE_C, 14.4, mats.ashlarMat, 0.03, 0.14);
  addBoxMesh(staticGroup, 0, TERRACE_C - 0.06, 111.6, 88.6, 0.08, 13.8, mats.pavingMat, 0.01, 0.18);
  pushPlatform(-45.0, 0, 104.4, 45.0, TERRACE_C, 118.8);
  stoneUnder(-45.0, 0, 104.4, 45.0, TERRACE_C, 118.8);
  // Terrace side & south-wing parapets so walker cannot drop off the 3.60c terrace sides
  addSolidBlock(-45.6, 0, 104.2, -44.6, TERRACE_C + 2.0, 119.0, mats.ashlarMat, true);
  addSolidBlock(44.6, 0, 104.2, 45.6, TERRACE_C + 2.0, 119.0, mats.ashlarMat, true);
  addSolidBlock(-45.0, TERRACE_C, 104.2, -24.0, TERRACE_C + 1.9, 104.9, mats.ashlarMat, true);
  addSolidBlock(24.0, TERRACE_C, 104.2, 45.0, TERRACE_C + 1.9, 104.9, mats.ashlarMat, true);

  // Bronze Decorative Braziers along the Great Court & Northern Terrace
  for (const [bx, by, bz] of [
    [-10.5, COURT_C, -102.0],
    [10.5, COURT_C, -102.0],
    [-15.0, COURT_C, -35.5],
    [15.0, COURT_C, -35.5],
    [-20.0, TERRACE_C, 116.5],
    [20.0, TERRACE_C, 116.5],
  ] as const) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 2.2, 10), mats.bronzeMat);
    stand.position.set(bx, by + 1.1, bz);
    stand.castShadow = true;
    staticGroup.add(stand);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.45, 0.55, 12), mats.bronzeMat);
    bowl.position.set(bx, by + 2.35, bz);
    staticGroup.add(bowl);
    const coal = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mats.emberMat);
    coal.scale.set(1, 0.35, 1);
    coal.position.set(bx, by + 2.55, bz);
    coal.userData.noAO = true;
    coal.userData.dynamic = true;
    // unlit by day (§4.2 E): no coals drawn
    coal.geometry.dispose();
    pushCollider(bx - 0.75, by, bz - 0.75, bx + 0.75, by + 2.8, bz + 0.75);
  }

  // ---------------------------------------------------------------------------
  // 8. SOLOMON'S TEMPLE RISING ON THE NORTHERN MOUNT MORIAH RIDGE (1 Kgs 6-7; 7:12; 10:5)
  //    Oriented East (+X) on the summit platform (Z = 175..275, Y_base = +18.0 c)
  // ---------------------------------------------------------------------------
  const TM_Y = 18.0;
  // King's Stepped Stone Ascent Viaduct ("his ascent by which he went up to the house of Yahweh", 1 Kgs 10:5)
  for (let v = 0; v < 14; v++) {
    const vz = 123.5 + v * 3.7;
    const vy = 1.0 + (v / 13) * (TM_Y - 1.0);
    addBoxMesh(staticGroup, 0, vy - 5.0, vz, 14.0, 5.2, 4.0, mats.ashlarMat, 0.03, 0.12);
    addBoxMesh(staticGroup, -6.6, vy + 0.2, vz, 0.8, 1.5, 4.0, mats.ashlarMat);
    addBoxMesh(staticGroup, 6.6, vy + 0.2, vz, 0.8, 1.5, 4.0, mats.ashlarMat);
  }

  // Temple Mount Summit Platform & Inner Court Wall (3 stone courses + 1 cedar course, 1 Kgs 6:36; 7:12)
  addBoxMesh(staticGroup, 8.0, TM_Y - 8.0, 224.0, 132.0, 8.0, 96.0, mats.megalithMat, 0.04, 0.08);
  addCourtWallSegment(-58.0, 176.0, -7.5, 178.4, TM_Y, 1.35, false);
  addCourtWallSegment(7.5, 176.0, 74.0, 178.4, TM_Y, 1.35, false);
  addCourtWallSegment(-58.0, 270.0, 74.0, 272.4, TM_Y, 1.35, false);
  addCourtWallSegment(-58.0, 176.0, -55.6, 272.4, TM_Y, 1.35, false);
  addCourtWallSegment(71.6, 176.0, 74.0, 272.4, TM_Y, 1.35, false);
  // Temple South Inner Court Gatehouse
  addBoxMesh(staticGroup, -9.5, TM_Y, 177.2, 4.0, 11.0, 4.2, mats.ashlarMat);
  addBoxMesh(staticGroup, 9.5, TM_Y, 177.2, 4.0, 11.0, 4.2, mats.ashlarMat);
  addBoxMesh(staticGroup, 0, TM_Y + 9.2, 177.2, 23.5, 2.2, 4.6, mats.darkCedarMat);

  // Solomon's Temple Sanctuary (60 x 20 x 30 cubits, 1 Kgs 6:2) on raised 2-cubit stylobate (Y = 20..50 c)
  const T_FLOOR = TM_Y + 2.2;
  addBoxMesh(staticGroup, -4.0, TM_Y, 224.0, 76.0, 2.2, 38.0, mats.ashlarMat);
  // Main 60 x 20 x 30 Sanctuary Body (X: -36..+24, Z: 214..234)
  addBoxMesh(staticGroup, -6.0, T_FLOOR, 224.0, 60.0, 30.0, 20.0, mats.ashlarMat, 0.04, 0.12);
  addBoxMesh(staticGroup, -6.0, T_FLOOR + 29.2, 224.0, 61.2, 1.4, 21.2, mats.goldMat);
  // 3-Story Stepped Cedar Side Chambers (5, 6, 7 cubits wide, each 5 cubits high = 15c, 1 Kgs 6:5-10)
  for (let st = 0; st < 3; st++) {
    const w = 20.0 + (5 + st) * 2;
    addBoxMesh(staticGroup, -10.0, T_FLOOR + st * 5.2, 224.0, 65.0 + st * 1.2, 5.1, w, mats.cedarMat, 0.03, 0.15);
  }
  // Gilded East Ulam Porch (20 wide x 10 deep x 30 high, X: +24..+34, 1 Kgs 6:3; 2 Chr 3:4)
  addBoxMesh(staticGroup, 29.0, T_FLOOR, 224.0, 10.0, 30.0, 20.0, mats.ashlarMat, 0.04, 0.12);
  addBoxMesh(staticGroup, 34.1, T_FLOOR + 1.0, 224.0, 0.5, 24.0, 11.0, mats.goldMat);

  // Jachin & Boaz (18c bronze shafts + 5c lily capitals = 23c, 1 Kgs 7:15-22)
  for (const pz of [217.0, 231.0]) {
    addBoxMesh(staticGroup, 36.8, T_FLOOR, pz, 3.2, 1.2, 3.2, mats.ashlarMat);
    const bShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.95, 18.0, 16), mats.bronzeMat);
    bShaft.position.set(36.8, T_FLOOR + 1.2 + 9.0, pz);
    bShaft.castShadow = true;
    staticGroup.add(bShaft);
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.8, 5.0, 16), mats.bronzeMat);
    bCap.position.set(36.8, T_FLOOR + 19.2 + 2.5, pz);
    staticGroup.add(bCap);
  }

  // Molten Bronze Sea (10c diameter x 5c high, 1 Kgs 7:23-26) at SE of Temple
  const seaBowl = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 3.6, 5.0, 20), mats.bronzeMat);
  seaBowl.position.set(42.0, TM_Y + 4.2, 204.0);
  staticGroup.add(seaBowl);
  addBoxMesh(staticGroup, 42.0, TM_Y, 204.0, 7.6, 1.8, 7.6, mats.bronzeMat);

  // 20 x 20 x 10 Bronze Altar (2 Chr 4:1) at X = +54, Z = +224 + Sacrificial Ember & Rising Smoke
  addBoxMesh(staticGroup, 54.0, TM_Y, 224.0, 20.0, 6.0, 20.0, mats.bronzeMat);
  addBoxMesh(staticGroup, 54.0, TM_Y + 6.0, 224.0, 16.0, 4.0, 16.0, mats.bronzeMat);
  const altarGlow = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.6, 12.0), mats.emberMat);
  altarGlow.position.set(54.0, TM_Y + 10.2, 224.0);
  altarGlow.userData.noAO = true;
  altarGlow.userData.dynamic = true;
  dynamicGroup.add(altarGlow);

  // its smoke column is the stage's (addSmoke in palace-main.ts at templeAltar)
  const templeAltar = new THREE.Vector3(54.0, TM_Y + 10.5, 224.0);

  // (The four warm "fill" lights in the cedar hall, the porch and the throne hall are gone: a room is lit by the sun
  // through its real windows and doors, and by the bounce the Cycles bake carries — spec §2.1, §4.2.)

  // Batch all static architectural geometry into minimal GPU draw calls
  batchStatic(staticGroup);

  let currentCubit = initialCubit;
  const syncScaledBoxes = (cubitVal: number) => {
    colliders.length = 0;
    for (const b of rawColliders) {
      colliders.push(
        new THREE.Box3(b.min.clone().multiplyScalar(cubitVal), b.max.clone().multiplyScalar(cubitVal)),
      );
    }
    platforms.length = 0;
    for (const p of rawPlatforms) {
      platforms.push(
        new THREE.Box3(p.min.clone().multiplyScalar(cubitVal), p.max.clone().multiplyScalar(cubitVal)),
      );
    }
    unitGroup.scale.setScalar(cubitVal);
    palaceCubit = cubitVal;
    unitGroup.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; (m?.userData?.setCubit as ((c: number) => void) | undefined)?.(cubitVal); });
  };

  syncScaledBoxes(currentCubit);

  const result: SolomonPalace = {
    group: root,
    ready,
    colliders,
    platforms,
    counts,
    CUBIT: currentCubit,
    OUTSIDE_Y: OUTSIDE_C * currentCubit,
    COURT_Y: COURT_C * currentCubit,
    FOREST_Y: FOREST_C * currentCubit,
    GALLERY_Y: GALLERY_C * currentCubit,
    PORCH_Y: PORCH_C * currentCubit,
    THRONE_Y: THRONE_C * currentCubit,
    DAIS_Y: DAIS_C * currentCubit,
    TERRACE_Y: TERRACE_C * currentCubit,
    floorY(x: number, z: number): number {
      return ophelCubits(x / result.CUBIT, z / result.CUBIT) * result.CUBIT;
    },
    rescale(newCubit: number): number {
      const clamped = Math.max(0.4, Math.min(0.6, newCubit));
      currentCubit = clamped;
      result.CUBIT = clamped;
      result.OUTSIDE_Y = OUTSIDE_C * clamped;
      result.COURT_Y = COURT_C * clamped;
      result.FOREST_Y = FOREST_C * clamped;
      result.GALLERY_Y = GALLERY_C * clamped;
      result.PORCH_Y = PORCH_C * clamped;
      result.THRONE_Y = THRONE_C * clamped;
      result.DAIS_Y = DAIS_C * clamped;
      result.TERRACE_Y = TERRACE_C * clamped;
      syncScaledBoxes(clamped);
      return clamped;
    },
    unitGroup, staticGroup, crowd: life.group, trees: life.trees, sunWindows, hallWindows, templeAltar,
    update(_dt: number, elapsed: number, camera?: THREE.Camera): void {
      if (camera) life.update(elapsed, camera);
      // Subtle sunbeam shimmer inside House of the Forest & Hall of Judgment
      for (const b of sunBeams) {
        const mat = b.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = b.baseOpacity * (0.88 + 0.12 * Math.sin(elapsed * 0.95 + b.phase));
      }
      // Brazier & Temple Altar ember pulse
      mats.emberMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 3.2) * 0.25;
    },
  };

  return result;
}
