// The shared PBR material library (walks spec §2.7). CC0 sets from Poly Haven / ambientCG (credited in the app's
// licences sheet), served from public/walks/tex/<id>/{color,nrm,rm}.webp. A library material samples them in WORLD
// space at the material's real tile width (chunks.ts, USE_WORLDMAP), so a cubit-built box and a lathe both show stone at
// stone's scale without UVs; colour is pulled into the walk's palette by the material's own `color` (a multiply),
// roughness keeps its texture variation inside the range the spec gives, and the wear patch (dirt line, dust, per-block
// jitter) is added when the mesh is passed to stage.addStatic.
//
// Until the textures arrive the material renders as its flat tinted colour, which is the procedural placeholder.
import * as THREE from 'three';
import { PHONE } from '../quality.ts';
import { METAL } from '../render/interior-env.ts';

export type LibraryId = 'acacia-wood' | 'bronze' | 'cedar-wood' | 'desert-ground' | 'drafted-margin-masonry' | 'goat-hair-cloth'
  | 'gold-hammered' | 'leather-hide' | 'limestone-ashlar' | 'linen-cloth' | 'mudbrick-straw' | 'olive-wood' | 'plaster-lime'
  | 'rope-hemp' | 'rough-stone' | 'sand-dune' | 'silver' | 'weathered-timber';

interface Maps { color: THREE.Texture; nrm: THREE.Texture; rm: THREE.Texture }
const cache = new Map<LibraryId, Promise<Maps | null>>();
const jobs: Promise<unknown>[] = [];
const loader = new THREE.TextureLoader();

function load(id: LibraryId): Promise<Maps | null> {
  if (!cache.has(id)) {
    const get = (f: string, srgb: boolean) => loader.loadAsync(`/walks/tex/${id}/${f}.webp`).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      return t;
    });
    cache.set(id, Promise.all([get('color', true), get('nrm', false), get('rm', false)])
      .then(([color, nrm, rm]) => ({ color, nrm, rm })).catch(() => null));
  }
  return cache.get(id)!;
}

export interface LibraryOptions {
  /** real width of one texture tile, metres */
  tile: number;
  /** multiply on the texture's albedo, sRGB */
  color?: THREE.ColorRepresentation;
  /** palette swatch the texture's MEAN albedo is moved onto (spec §2.0 conformance); overrides `color` */
  albedo?: THREE.ColorRepresentation;
  /** roughness range the texture's own variation is mapped into */
  roughness?: [number, number];
  metalness?: number;
  normalScale?: number;
  side?: THREE.Side;
  name?: string;
  physical?: boolean;
}

/** A material from the library. The flat colour shows until the maps load (materialsReady() waits for them). */
export function libraryMaterial(id: LibraryId, o: LibraryOptions): THREE.MeshStandardMaterial {
  const [r0, r1] = o.roughness ?? [0.7, 0.9];
  const params: THREE.MeshStandardMaterialParameters = {
    name: o.name ?? `Library ${id}`,
    color: new THREE.Color(o.albedo ?? o.color ?? 0xffffff),
    roughness: r1, metalness: o.metalness ?? 0, side: o.side ?? THREE.FrontSide,
  };
  const mat = o.physical ? new THREE.MeshPhysicalMaterial(params) : new THREE.MeshStandardMaterial(params);
  mat.defines = { ...(mat.defines ?? {}), USE_WORLDMAP: '', WALK_ROUGH_MIN: r0.toFixed(3), WALK_ROUGH_MAX: r1.toFixed(3), WORLDMAP_SCALE: (1 / o.tile).toFixed(5) };
  // a placeholder that already sits in the palette: the albedo multiply times a mid texture value
  if (o.albedo === undefined) mat.color.multiplyScalar(0.62);
  mat.userData.library = id;
  const job = load(id).then((maps) => {
    if (!maps) return false;
    for (const m of [mat, ...(clones.get(mat) ?? [])]) apply(m, maps);
    clones.delete(mat);
    return true;
  });
  const apply = (mat: THREE.MeshStandardMaterial, maps: NonNullable<Awaited<ReturnType<typeof load>>>) => {
    if (o.albedo !== undefined) mat.color.copy(conformTint(maps.color, o.albedo));
    else mat.color.set(o.color ?? 0xffffff);
    mat.map = maps.color;
    mat.normalMap = maps.nrm;
    mat.normalScale.setScalar(o.normalScale ?? 1);
    mat.roughnessMap = maps.rm;
    mat.roughness = r1;                                    // texture G scales it: r1 × [r0/r1 … 1] keeps the range
    // Metals are fully metallic with no metalness map (tech roadmap §4.2): a packed map with B < 1 left gold and bronze
    // half-dielectric with white speculars. Partial values (worked surfaces) still take the map.
    if ((o.metalness ?? 0) >= 1) { mat.metalnessMap = null; mat.metalness = 1; }
    else if ((o.metalness ?? 0) > 0.5) { mat.metalnessMap = maps.rm; mat.metalness = o.metalness!; }
    mat.needsUpdate = true;
    void r0;
  };
  jobs.push(job);
  loaded.set(mat, job);
  return mat;
}

// Clones taken before a library material's maps arrived (a per-run sway variant, say) would keep the flat placeholder
// for good: material.clone() copies the map slots as they are at that moment (the court linen rendered untextured).
const clones = new WeakMap<THREE.Material, THREE.MeshStandardMaterial[]>();
const loaded = new WeakMap<THREE.Material, Promise<boolean>>();

/** clone a material; if it is a library material whose maps are still loading, the clone gets them too */
export function cloneLibraryMaterial<M extends THREE.MeshStandardMaterial>(src: M): M {
  const c = src.clone() as M;
  if (loaded.has(src) && !src.map) {
    const list = clones.get(src) ?? [];
    list.push(c);
    clones.set(src, list);
  }
  return c;
}

/** Mean albedo of a loaded texture, linear — for the palette conformance pass (spec §2.0). */
export function meanAlbedo(tex: THREE.Texture): THREE.Color {
  const out = new THREE.Color(0.5, 0.5, 0.5);
  const img = tex.image as CanvasImageSource & { width?: number } | undefined;
  if (!img || !img.width) return out;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data;
    const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += lin(d[i]!); g += lin(d[i + 1]!); b += lin(d[i + 2]!); }
    const n = d.length / 4;
    out.setRGB(r / n, g / n, b / n, THREE.LinearSRGBColorSpace);
  } catch { /* not readable */ }
  return out;
}

/** The multiply that moves a texture's mean albedo onto a palette swatch (clamped so a dark scan is not blown up). */
export function conformTint(tex: THREE.Texture, swatch: THREE.ColorRepresentation): THREE.Color {
  const m = meanAlbedo(tex), t = new THREE.Color(swatch);
  return new THREE.Color(Math.min(3, t.r / Math.max(m.r, 1e-3)), Math.min(3, t.g / Math.max(m.g, 1e-3)), Math.min(3, t.b / Math.max(m.b, 1e-3)));
}

export function libraryReady() { return Promise.all(jobs).then(() => true); }

/** A small canvas texture generated at load (seams, skins, sheets) — zero shipped bytes. */
export function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, srgb = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

// ── cast bronze, as code ─────────────────────────────────────────────────────────────────────────────────────────────
// REVIEW3 new 6: the Sea read as parchment, Jachin and Boaz as sandstone, the altar as cork: a pale stain texture used as
// albedo over a low-metal base. Cast bronze is a dark warm metal (metalness 1) whose variation is mostly in how it
// weathers: darker tarnish in the recesses, a green-brown patina in streaks and patches, rubbed warm highlights; the
// roughness follows the patina (patina is rougher), and a fine casting grain sits in the normal. All three maps are
// generated here at load (periodic value noise, so they tile), nothing is shipped.
function periodicNoise(size: number, cells: number, seed: number) {
  const g = new Float32Array(cells * cells);
  let s = seed >>> 0;
  for (let i = 0; i < g.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; g[i] = s / 4294967296; }
  // Interpolate across the few grid rows once. Each subsequent scanline
  // only blends two rows, and has no per-texel function calls or divisions.
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const rows = new Float32Array(cells * size), line = new Float32Array(size);
  for (let j = 0; j < cells; j++) for (let i = 0; i < size; i++) {
    const x = i * cells / size, k = Math.floor(x);
    const a = g[j * cells + k]!, b = g[j * cells + (k + 1) % cells]!;
    rows[j * size + i] = a + (b - a) * smooth(x - k);
  }
  return (j: number) => {
    const y = j * cells / size, k = Math.floor(y), t = smooth(y - k);
    const top = k * size, bottom = ((k + 1) % cells) * size;
    for (let i = 0; i < size; i++) {
      const a = rows[top + i]!;
      line[i] = a + (rows[bottom + i]! - a) * t;
    }
    return line;
  };
}
export interface BronzeOptions { name?: string; tile?: number; side?: THREE.Side; patina?: number }
const bronzeMaps = new Map<string, { color: THREE.CanvasTexture; rough: THREE.CanvasTexture; normal: THREE.CanvasTexture }>();
function bronzeMapSet(patina: number, molten: boolean) {
  const key = patina.toFixed(2) + (molten ? '-molten' : '');
  const hit = bronzeMaps.get(key); if (hit) return hit;
  // Six samples per finest noise cell, four on phones. Scale the
  // central difference with resolution to keep the same physical slope.
  const N = PHONE ? 128 : 192, slope = 6 * N / 256;
  const broad = periodicNoise(N, 4, 11), patch = periodicNoise(N, 8, 988), spot = periodicNoise(N, 16, 1965);
  const cast = periodicNoise(N, 8, 29), pit = periodicNoise(N, 16, 1006);
  const fine = periodicNoise(N, 32, 53), streak = periodicNoise(N, 3, 71);
  const col = new Uint8ClampedArray(N * N * 4), rgh = new Uint8ClampedArray(N * N * 4), hgt = new Float32Array(N * N);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  function paintRow(j: number) {
    const broadRow = broad(j), patchRow = patch(j), spotRow = spot(j);
    const castRow = cast(j), pitRow = pit(j), fineRow = fine(j), streakRow = streak(j);
    for (let i = 0; i < N; i++) {
      const b = (4 * broadRow[i]! + 2 * patchRow[i]! + spotRow[i]!) / 7;
      const m = (2 * castRow[i]! + pitRow[i]!) / 3, f = fineRow[i]!;
      const st = streakRow[i * 3 % N]!;   // vertical drips from the rim
      const p = Math.max(0, Math.min(1, (b * 0.55 + st * 0.55 - 0.5) * 2.4 * patina));   // patina cover
      const dark = Math.max(0, Math.min(1, (0.46 - m) * 2));                               // tarnish in the low places
      // base cast bronze, sRGB: a dark warm brown, rubbed lighter where it is handled
      const rub = Math.max(0, Math.min(1, 0.45 + (m - 0.5) * 1.1 + (f - 0.5) * 0.5));
      let r = lerp(112, 145, rub), g = lerp(75, 102, rub), bl = lerp(42, 57, rub);
      r = lerp(r, 52, dark * 0.5); g = lerp(g, 34, dark * 0.5); bl = lerp(bl, 20, dark * 0.5);
      // verdigris: a muted green, the more where patina is thick
      r = lerp(r, 84, p * 0.4); g = lerp(g, 100, p * 0.4); bl = lerp(bl, 76, p * 0.4);
      const k = (j * N + i) * 4;
      if (molten) {
        // Darken the hollows of the casting, within twelve percent of the rubbed face.
        const depth = Math.min(1,dark+.35*p);
        const value = 1-.12*depth;
        r=(124-12*depth)*value; g=(83+3*depth)*value; bl=(48+4*depth)*value;
      }
      col[k] = r; col[k + 1] = g; col[k + 2] = bl; col[k + 3] = 255;
      const rough = Math.max(0, Math.min(1, 0.42 + p * 0.40 + dark * 0.33 + (f - 0.5) * 0.12 - rub * 0.32));
      rgh[k] = 0; rgh[k + 1] = rough * 255; rgh[k + 2] = 255; rgh[k + 3] = 255;
      hgt[j * N + i] = (f - 0.5) * 0.12 + (m - 0.5) * 0.26 + (b - .5) * .3;
    }
  }
  const nrm = new Uint8ClampedArray(N * N * 4);
  function normalRow(j: number) {
    for (let i = 0; i < N; i++) {
      const dx = (hgt[j * N + (i + 1) % N]! - hgt[j * N + (i + N - 1) % N]!) * slope;
      const dy = (hgt[((j + 1) % N) * N + i]! - hgt[((j + N - 1) % N) * N + i]!) * slope;
      const l = Math.sqrt(dx * dx + dy * dy + 1);
      const k = (j * N + i) * 4;
      nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[k + 3] = 255;
    }
  }
  for (let j = 0; j < N; j++) paintRow(j);
  for (let j = 0; j < N; j++) normalRow(j);
  const mk = (data: Uint8ClampedArray, srgb: boolean) => {
    const t = canvasTexture(N, (ctx) => { const img = ctx.createImageData(N, N); img.data.set(data); ctx.putImageData(img, 0, 0); }, srgb);
    return t;
  };
  const set = { color: mk(col, true), rough: mk(rgh, false), normal: mk(nrm, false) };
  bronzeMaps.set(key, set);
  return set;
}
/** Cast bronze for the Sea, Jachin and Boaz, the altar, the laver stands: dark warm metal with code-made patina, tarnish
 * and casting grain, sampled in world space (the same triplanar route as the library's materials, so a lathe, a box and a
 * ramp all show the same bronze at the same scale). */
export function castBronze(o: BronzeOptions = {}): THREE.MeshStandardMaterial {
  const molten = o.name === 'Molten bronze';
  const maps = bronzeMapSet(o.patina ?? 1,molten);
  const mat = new THREE.MeshStandardMaterial({
    name: o.name ?? 'Cast bronze', color: 0xffffff, metalness: 1, roughness: 0.5, side: o.side ?? THREE.FrontSide,
    map: maps.color, roughnessMap: maps.rough, normalMap: maps.normal, envMapIntensity: 0.9,
  });
  mat.normalScale.setScalar(METAL.castingNormal);
  mat.defines = { ...(mat.defines ?? {}), USE_WORLDMAP: '', WALK_ROUGH_MIN: molten ? '0.48' : '0.45', WALK_ROUGH_MAX: molten ? '0.58' : '0.60', WORLDMAP_SCALE: (1 / (o.tile ?? 1.2)).toFixed(5) };
  // The atlas clone preserves triplanar coordinates for cast surfaces
  // carrying this tag. Otherwise the altar reads the box UVs after baking.
  mat.defines.WALK_CAST_BOWL = '';
  mat.onBeforeCompile = workedBronze;
  return mat;
}

// Signed change of the unperturbed normal along the surface. Convex lips
// are rubbed smooth, inside bends hold oxide. Use the same field on a cast
// ox and a rolled edge, without requiring UVs or another atlas.
const workedBronze: THREE.Material['onBeforeCompile'] = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    vec3 bx = dFdx(-vViewPosition), by = dFdy(-vViewPosition);
    float bend = (dot(bx, dFdx(nonPerturbedNormal)) + dot(by, dFdy(nonPerturbedNormal)))
               / max(1e-8, dot(bx, bx) + dot(by, by));
    float oxide = smoothstep(.8, 8.0, -bend);
    float rub = smoothstep(2.0, 17.0, bend);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0) - ${METAL.oxide} * vec3(1.5,1.0,1.125), oxide * walkEnv.detailWear);
    float workedRough = clamp(roughnessFactor + .10 * oxide - .12 * rub, .22, .68);
    #ifndef WALK_CAST_BOWL
      // Ex 38:8. The imported basin already has separate polished lips and
      // recessed bands. Leave these distinctions and its water intact.
      float grain = walkNoise3(vWalkWorld * 19.0);
      float relief = ${METAL.washNormal} * .02 * (grain - .5);
      normal = walkBump(-vViewPosition, normal, vec2(dFdx(relief), dFdy(relief)) * walkEnv.detailNormals, faceDirection);
      workedRough += .085 * grain;
    #endif
    roughnessFactor = mix(roughnessFactor, workedRough, walkEnv.detailWear);
  `);
};

/** The GLB arrives before useBake. Match just the three alloy slots of
 * Laver_Exodus30_18, never its removable water or other temple fittings. */
export function finishLaver(mat: THREE.MeshStandardMaterial) {
  if (mat.name === 'Bronze • warm worked alloy' || mat.name === 'Polished rolled bronze edges' || mat.name === 'Recessed bronze') {
    mat.onBeforeCompile = workedBronze;
  }
}
