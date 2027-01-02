// The distant hills' heights, worked out beforehand (scripts/far-data.mjs → public/walks/far/<walk>.bin.gz). A far card needs about 25 readings
// of the walk's height function at each of 35,000 points per band: 2.5 s of a slow phone's one thread at the ark, 6.6 s at Nehemiah, 10 s at the
// tabernacle (2026-12-26). Only the numbers are kept, never a picture: the cards are still drawn and lit at load, exactly as before.
//
// File (gzip): Uint32 header length, JSON header { bands: [r0, r1, h0, hStep, s1][], suns: { [variant]: [x, y, z] }, A, R }, then per band the heights
// (Uint16, each less the one before it, wrapping), the slopes (Uint16, the same way), and per variant one bit a point: does the sun reach it.
export interface FarBand { height: Float32Array; slope: Float32Array; lit: (i: number) => boolean }
interface Header { A: number; R: number; bands: number[][]; suns: Record<string, number[]> }
export interface FarData { header: Header; band(i: number, sun: { x: number; y: number; z: number }): FarBand | null }

const cache = new Map<string, Promise<FarData | null>>();
/** The walk's numbers, or null (no file, an old browser, a damaged download): the caller then works them out itself, slower and the same. */
/** Resolves when the loading screen's still picture is on the screen (or after a second, if there is none). */
function stillShown(): Promise<void> {
  return new Promise<void>((done) => {
    if (typeof document === 'undefined') return done();
    const img = document.querySelector<HTMLImageElement>('.walk-still img, #loading img');
    if (!img || img.complete) return done();
    const go = () => done();
    img.addEventListener('load', go, { once: true });
    img.addEventListener('error', go, { once: true });
    setTimeout(go, 1500);
  });
}

/** Walks whose hills are ordinary ground, without far cards: nothing of theirs is stored, so nothing is asked for. */
export const NO_FAR: readonly string[] = ['voyage', 'capernaum', 'bethlehem', 'egypt'];

/** `wide`: the finer grid of tablets and desktops */
export function loadFarData(walk: string, wide = false): Promise<FarData | null> {
  const file = wide ? `${walk}.wide` : walk;
  let job = cache.get(file);
  if (!job) cache.set(file, job = (async () => {
    try {
      if (typeof DecompressionStream === 'undefined') return null;
      // The still picture on the loading screen comes first: on a phone's link this file (a quarter of a megabyte) was
      // downloading while that picture was, and the first thing to look at arrived at 3.0 s instead of 0.7 s (2026-12-27).
      // Nothing needs these numbers until the bands are baked, which is seconds later.
      await stillShown();
      const r = await fetch(`/walks/far/${file}.bin.gz`, { priority: 'low' } as RequestInit);
      if (!r.ok || !r.body) return null;
      let bytes = new Uint8Array(await r.arrayBuffer());
      // a host may already have unpacked it (Content-Encoding: gzip)
      if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      return parseFarData(bytes.buffer as ArrayBuffer);
    } catch { return null; }
  })());
  return job;
}

export function parseFarData(buf: ArrayBuffer): FarData {
  const n = new Uint32Array(buf, 0, 1)[0]!;
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Header;
  const N = (header.A + 1) * (header.R + 1), bitBytes = Math.ceil(N / 8), variants = Object.keys(header.suns), start = 4 + n;
  const size = N * 4 + bitBytes * variants.length + (bitBytes * variants.length) % 2;
  if (start % 2 || buf.byteLength !== start + size * header.bands.length) throw new Error('far data: wrong size');
  return {
    header,
    band(i, sun) {
      const v = variants.findIndex((k) => { const s = header.suns[k]!; return Math.abs(s[0]! - sun.x) + Math.abs(s[1]! - sun.y) + Math.abs(s[2]! - sun.z) < 1e-4; });
      if (v < 0) return null;
      const [, , h0, step, s1] = header.bands[i]! as [number, number, number, number, number], at = start + size * i;
      const unpack = (off: number, base: number, k: number) => {
        const src = new Uint16Array(buf, off, N), out = new Float32Array(N);
        for (let j = 0, q = 0; j < N; j++) { q = (q + src[j]!) & 0xffff; out[j] = base + q * k; }
        return out;
      };
      const bits = new Uint8Array(buf, at + N * 4 + bitBytes * v, bitBytes);
      return { height: unpack(at, h0, step), slope: unpack(at + N * 2, 0, s1), lit: (j) => (bits[j >> 3]! >> (j & 7) & 1) === 1 };
    },
  };
}

/** Pack what a page worked out (scripts/far-data.mjs calls this in the page). */
export function packFarData(A: number, R: number, bands: { r0: number; r1: number; height: Float32Array; slope: Float32Array }[], suns: Record<string, number[]>, lit: Record<string, Uint8Array[]>): Uint8Array {
  const N = (A + 1) * (R + 1), bitBytes = Math.ceil(N / 8), names = Object.keys(suns), head: number[][] = [], body: Uint8Array[] = [];
  bands.forEach((b, i) => {
    let lo = Infinity, hi = -Infinity, sm = 0;
    for (let j = 0; j < N; j++) { lo = Math.min(lo, b.height[j]!); hi = Math.max(hi, b.height[j]!); sm = Math.max(sm, b.slope[j]!); }
    const step = Math.max((hi - lo) / 65535, 1e-6), s1 = Math.max(sm / 65535, 1e-9);
    head.push([b.r0, b.r1, lo, step, s1]);
    const pack = (src: Float32Array, base: number, k: number) => {
      const out = new Uint16Array(N);
      for (let j = 0, was = 0; j < N; j++) { const q = Math.round((src[j]! - base) / k); out[j] = (q - was) & 0xffff; was = q; }
      return new Uint8Array(out.buffer);
    };
    body.push(pack(b.height, lo, step), pack(b.slope, 0, s1));
    for (const name of names) body.push(lit[name]![i]!);
    if ((bitBytes * names.length) % 2) body.push(new Uint8Array(1));
  });
  let json = JSON.stringify({ A, R, bands: head, suns });
  while ((4 + new TextEncoder().encode(json).length) % 2) json += ' ';
  const h = new TextEncoder().encode(json), out = new Uint8Array(4 + h.length + body.reduce((s, x) => s + x.length, 0));
  new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4);
  let at = 4 + h.length; for (const x of body) { out.set(x, at); at += x.length; }
  return out;
}

/** Development only: the hands scripts/far-data.mjs reaches for. */
export function exposeFar(o: unknown, workOutBand: unknown) {
  if (import.meta.env?.DEV) (window as unknown as { __far?: unknown }).__far = { o, workOutBand, packFarData };
}
