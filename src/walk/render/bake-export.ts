// Blender only. Keeping the exporter out of the viewer also keeps its three.js dependencies off the first frame.
import type { Stage } from './stage.ts';
import type { SkyResult } from './sky.ts';
import { sunVector } from './looks.ts';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ATLAS, MIN_CHART_AREA, lightmapTargets, splitBySet, packLayout, setUv1, planarTarget, bakePlanarUv as planarUv,
  visibleInWorld, type BakeManifest, type Layout, type LightmapSet } from './lightmap.ts';

function meanColor(map: THREE.Texture | null): THREE.Color {
  const out = new THREE.Color(1, 1, 1);
  const img = map?.image as CanvasImageSource & { width?: number; height?: number } | undefined;
  if (!img || !img.width) return out;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, 16, 16);
    const d = ctx.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]!; g += d[i + 1]!; b += d[i + 2]!; }
    const k = 1 / (d.length / 4) / 255;
    out.setRGB(r * k, g * k, b * k, THREE.SRGBColorSpace);
  } catch { /* tainted or not ready */ }
  return out;
}

function bakeMaterial(src: THREE.Material | THREE.Material[]): THREE.MeshStandardMaterial {
  const m = (Array.isArray(src) ? src[0] : src) as THREE.MeshStandardMaterial;
  const color = (m.color?.clone() ?? new THREE.Color(1, 1, 1)).multiply(meanColor(m.map ?? null));
  // metalness 0 always: the bake measures the light ARRIVING at a surface (Cycles' colour-free diffuse pass), and a metallic
  // surface has no diffuse pass at all — baked metal would read as 'no light here' and lose its reflections at runtime.
  const out = new THREE.MeshStandardMaterial({ color, roughness: m.roughness ?? 0.8, metalness: 0 });
  // cloth that lets light through (the door screen's warm leak): carried as opacity for Blender
  out.userData.bakeAlpha = m.userData?.bakeAlpha ?? 1;
  out.name = `${m.name || m.type}|alpha=${out.userData.bakeAlpha}`;
  return out;
}

/** GLB of the walk's static scene for Blender: lightmap targets (with TEXCOORD_1) plus occluders, in world space. */
async function exportBakeScene(roots: THREE.Object3D[], occluders: THREE.Object3D[], walk: string, scale: number, atlas = ATLAS,
  interior?: (p: THREE.Vector3) => boolean, atlasInt = atlas) {
  const targets = lightmapTargets(roots);
  const sets = interior ? splitBySet(targets, interior) : { ext: targets, int: [] as THREE.Mesh[] };
  const layout = packLayout(sets.ext, atlas, MIN_CHART_AREA, 10, true);
  const layoutInt = sets.int.length ? packLayout(sets.int, atlasInt, MIN_CHART_AREA, 10, true) : null;
  setUv1(layout);
  if (layoutInt) setUv1(layoutInt);
  const scene = new THREE.Scene();
  const addTargets = (lay: Layout, tag: string) => lay.meshes.forEach((m, i) => {
    const g = new THREE.BufferGeometry();
    const src = m.mesh.geometry;
    g.setAttribute('position', asFloat(src.attributes.position!).applyMatrix4(m.mesh.matrixWorld));
    g.setAttribute('normal', asFloat(src.attributes.normal!).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m.mesh.matrixWorld)));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(src.attributes.position!.count * 2), 2));
    g.setAttribute('uv1', new THREE.BufferAttribute(m.uv1, 2));
    const flag = src.attributes.lightmapOff;
    if (flag) {
      const baked: number[] = [], detail: number[] = [];
      for (let t = 0; t < flag.count; t += 3) (flag.getX(t) ? detail : baked).push(t, t + 1, t + 2);
      if (detail.length) {
        const dg = g.clone(); dg.setIndex(detail); dg.deleteAttribute('uv'); dg.deleteAttribute('uv1');
        const occluder = new THREE.Mesh(dg, bakeMaterial(m.mesh.material));
        occluder.name = `detail_${tag}_${i}`; scene.add(occluder);
      }
      g.setIndex(baked);
    }
    const mesh = new THREE.Mesh(g, bakeMaterial(m.mesh.material));
    mesh.name = `lm${tag}_${String(i).padStart(4, '0')}`;
    if (!g.index || g.index.count) scene.add(mesh);
  });
  addTargets(layout, '');
  if (layoutInt) addTargets(layoutInt, 'i');
  const ground = planarTarget(roots);
  let groundInfo: BakeManifest['ground'];
  if (ground) {
    const pu = planarUv(ground);
    const { x0, z0, size } = ground.userData.lightmapPlanar as { x0: number; z0: number; size: number };
    groundInfo = { vertices: pu.vertices, hash: pu.hash, x0, z0, size, scale: 1 };
    // crop to the bake square for Blender (the app clamps the rest to the square's edge)
    const src = ground.geometry;
    const P = src.attributes.position as THREE.BufferAttribute;
    const W = P.clone().applyMatrix4(ground.matrixWorld);          // crop in world metres (a ground may sit in a scaled group)
    const at = (t: number) => (src.index ? src.index.getX(t) : t);
    const count = src.index ? src.index.count : P.count;
    const keep: number[] = [];
    const Nw = asFloat(src.attributes.normal!).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(ground.matrixWorld));
    for (let t = 0; t < count; t += 3) {
      // only what looks up: uv1 is world xz, so the underside of a slab would land on the same texels as its top and
      // overwrite it with the dark under the ground (the palace court baked black)
      if (Nw.getY(at(t)) < 0.5) continue;
      let inside = true;
      for (let k = 0; k < 3; k++) {
        const i = at(t + k);
        const x = W.getX(i), z = W.getZ(i);
        if (x < x0 || z < z0 || x > x0 + size || z > z0 + size) { inside = false; break; }
      }
      if (inside) keep.push(at(t), at(t + 1), at(t + 2));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', W);
    g.setAttribute('normal', asFloat(src.attributes.normal!).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(ground.matrixWorld)));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.count * 2), 2));
    g.setAttribute('uv1', new THREE.BufferAttribute(pu.uv1, 2));
    g.setIndex(keep);
    const gm = new THREE.Mesh(g, bakeMaterial(ground.material));
    gm.name = 'lmg_ground';
    scene.add(gm);
  }
  let oi = 0;
  const v = new THREE.Vector3();
  for (const root of occluders) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !visibleInWorld(m) || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      if ((m.material as THREE.ShaderMaterial).isShaderMaterial || m.userData.bakeIgnore) return;
      if (targets.includes(m) || sets.int.includes(m) || m === ground) return;
      const mat = m.material as THREE.Material;
      if (!mat || (mat as THREE.Material).transparent && !(mat as THREE.Material).userData?.bakeAlpha) return;
      if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial || (m as unknown as THREE.Points).isPoints) return;
      const inst = m as THREE.InstancedMesh;
      const n = inst.isInstancedMesh ? inst.count : 1;
      for (let k = 0; k < n; k++) {
        const g = m.geometry.clone();
        for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
        floatAttributes(g);
        const mw = m.matrixWorld.clone();
        if (inst.isInstancedMesh) { const im = new THREE.Matrix4(); inst.getMatrixAt(k, im); mw.multiply(im); }
        g.applyMatrix4(mw);
        g.computeBoundingSphere();
        // the far terrain contributes nothing measurable to a 1.5 m AO ray or to bounce beyond 400 m
        if (g.boundingSphere!.center.distanceTo(v.set(0, g.boundingSphere!.center.y, 0)) - g.boundingSphere!.radius > 400) { g.dispose(); continue; }
        if (!g.attributes.normal) g.computeVertexNormals();
        const om = new THREE.Mesh(g, bakeMaterial(m.material));
        om.name = `occ_${String(oi++).padStart(5, '0')}`;
        scene.add(om);
      }
    });
  }
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true }) as ArrayBuffer;
  const manifest: BakeManifest = {
    walk, atlas, density: layout.density,
    meshes: [
      ...layout.meshes.map(({ name, vertices, hash }) => ({ name, vertices, hash, set: 'ext' as LightmapSet })),
      ...(layoutInt?.meshes ?? []).map(({ name, vertices, hash }) => ({ name, vertices, hash, set: 'int' as LightmapSet })),
    ],
    scale,
    encoding: 'cube',
    version: 2, layout: 3,
    ground: groundInfo,
    int: layoutInt ? { atlas: atlasInt, density: layoutInt.density, scale: 1 } : undefined,
  };
  return { glb, manifest, charts: layout.charts, neutral: layout.neutral, chartsInt: layoutInt?.charts ?? [], neutralInt: layoutInt?.neutral ?? [] };
}

// Quantized assets (KHR_mesh_quantization: the shrubs, some library props) store positions and normals as normalized
// Int16/Int8. applyMatrix4 on such an attribute writes world metres back through the normalization and clamps them
// to ±1, so every vertex landed on a corner of a ±32767 box: huge stray triangles in the bake's occluders, which baked
// square dark patches with nothing casting them (tabernacle s02 / s07, ThreeRT side by side, 11-23). Bake geometry is
// always plain Float32.
function asFloat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): THREE.BufferAttribute {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.BufferAttribute(out, a.itemSize);
}
function floatAttributes(g: THREE.BufferGeometry) {
  for (const name of ['position', 'normal']) {
    const a = g.attributes[name] as THREE.BufferAttribute | undefined;
    if (a && (!(a.array instanceof Float32Array) || (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute)) g.setAttribute(name, asFloat(a));
  }
}

/** Radiance HDR (RGBE) of the lighting copy, top row first, in Blender's equirect convention. */
function exportSkyHdr(eq: SkyResult['equirect']): Uint8Array {
  const head = new TextEncoder().encode(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${eq.height} +X ${eq.width}\n`);
  const out = new Uint8Array(head.length + eq.width * eq.height * 4);
  out.set(head);
  let o = head.length;
  for (let row = eq.height - 1; row >= 0; row--) {
    for (let i = 0; i < eq.width; i++) {
      const k = (row * eq.width + i) * 4;
      const r = eq.data[k]!, g = eq.data[k + 1]!, b = eq.data[k + 2]!;
      const m = Math.max(r, g, b);
      if (m < 1e-32) { o += 4; continue; }
      const e = Math.ceil(Math.log2(m) + 1e-9);
      const f = 256 / 2 ** e;
      out[o++] = Math.min(255, Math.floor(r * f)); out[o++] = Math.min(255, Math.floor(g * f));
      out[o++] = Math.min(255, Math.floor(b * f)); out[o++] = e + 128;
    }
  }
  return out;
}

export async function exportStage(stage: Stage) {
  const { glb, manifest, charts, neutral, chartsInt, neutralInt } = await exportBakeScene(stage.statics, [stage.scene], stage.walk, 1, stage.bakeAtlas, stage.interiorTest(), stage.bakeAtlasInt);
  const sun = stage.cascades.sun;
  const dir = sunVector(stage.look);
  const b64 = (u8: Uint8Array) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  return {
    glb: b64(new Uint8Array(glb)),
    hdr: b64(exportSkyHdr(stage.sky.equirect)),
    manifest: { ...manifest, variant: stage.variant },
    bake: {
      charts, neutral, chartsInt, neutralInt,
      // real openings (world metres, Blender axes applied in the script): light portals for the bake's sky sampling
      openings: stage.openings.map((o) => ({ name: o.name, corners: o.corners.map((p) => [p.x, p.y, p.z]) })),
      sun: { dir: dir.toArray(), intensity: sun.intensity, color: [sun.color.r, sun.color.g, sun.color.b] },
      // Blender point-light power for a three.js intensity I (candela, inverse square): P = 4π² I
      lamps: stage.bakeLamps.map((l) => ({ pos: [l.position.x, -l.position.z, l.position.y], power: 4 * Math.PI * Math.PI * l.intensity, color: [l.color.r, l.color.g, l.color.b] })),
    },
  };
}
