// Textures on a phone: smaller where the size cannot be seen, and one copy instead of two.
import * as THREE from 'three';

/** every texture the scene's materials hold, by material */
function eachTexture(root: THREE.Object3D, fn: (t: THREE.Texture, slot: string, m: THREE.Material) => void) {
  const done = new Set<THREE.Material>();
  root.traverse((o) => {
    const own = (o as THREE.Mesh).material;
    for (const m of Array.isArray(own) ? own : own ? [own] : []) {
      if (done.has(m)) continue;
      done.add(m);
      for (const [slot, v] of Object.entries(m)) if ((v as THREE.Texture | null)?.isTexture) fn(v as THREE.Texture, slot, m);
    }
  });
}

/** Halves the relief and roughness pictures of the materials `which` names until no side is over `edge` pixels. Before their first upload. */
export function shrinkRelief(root: THREE.Object3D, which: RegExp, edge: number) {
  const made = new Map<THREE.Source<unknown>, THREE.Source<unknown>>();
  eachTexture(root, (t, slot, m) => {
    if (!which.test(m.name) || !/^(normalMap|roughnessMap|metalnessMap)$/.test(slot) || made.has(t.source) || [...made.values()].includes(t.source)) return;
    const from = t.image as ImageBitmap | undefined, k = from ? edge / Math.max(from.width, from.height) : 1;
    if (!from || k >= 1) return;
    const c = document.createElement('canvas'); c.width = Math.round(from.width * k); c.height = Math.round(from.height * k);
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height);
    const small = new THREE.Source(c); small.needsUpdate = true; made.set(t.source, small);
    from.close?.();
  });
  eachTexture(root, (t) => { const small = made.get(t.source); if (small) t.source = small; });
}

/** Lets go of every decoded model picture the graphics card already has (a 1024² one is 4 MB). Call when the walk is loaded and warmed up:
 *  nothing may upload them again after this. A lost context reloads the page (lost.ts). Returns the bytes freed. */
export function releasePictures(renderer: THREE.WebGLRenderer, root: THREE.Object3D): number {
  let bytes = 0;
  if (typeof ImageBitmap === 'undefined') return bytes;
  const waiting = new Set<THREE.Source<unknown>>(), sources = new Set<THREE.Source<unknown>>();
  eachTexture(root, (t) => {
    if (!(t.source.data instanceof ImageBitmap)) return;
    sources.add(t.source);
    if ((renderer.properties.get(t) as { __version?: number }).__version !== t.version) waiting.add(t.source);
  });
  for (const s of sources) if (!waiting.has(s)) {
    const b = s.data as ImageBitmap; bytes += b.width * b.height * 4;
    s.data = { width: b.width, height: b.height, freed: true }; b.close();
  }
  return bytes;
}
