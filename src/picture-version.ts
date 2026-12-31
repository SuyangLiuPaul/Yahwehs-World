// Every picture's URL carries the first eight characters of its file's SHA-256 (the "h" that
// scripts/build-pictures.mjs writes into data/gallery/pictures.json, carried to the pages in
// data/gallery/index.json). A square that is drawn again gets a new URL, so a browser that
// already holds the old one cannot answer with it: neither its own cache (the pictures are sent
// with max-age a day and stale-while-revalidate a year) nor the service worker's picture cache,
// which is keyed on the whole URL, query and all (src/pwa/sw.ts, budgeted()).
//
// Found on 2026-12-27: the pastor's seven new squares were served by the site, and a browser that
// had seen the old ones went on showing the old ones.
const versions = new Map<string, string>();

/** Called once, when the gallery index is parsed (src/gallery/data.ts). */
export function setPictureVersions(entries: Iterable<readonly [string, string]>): void {
  for (const [id, v] of entries) if (v) versions.set(id, v);
}

/** The picture's address with its version, or unchanged while the index has not been read yet. */
export function versioned(url: string, id: string): string {
  const v = versions.get(id);
  return v ? `${url}?v=${v}` : url;
}

/** For the build's own pages (share stubs): the same spelling, from the index row. */
export const versionQuery = (v: string | undefined): string => (v ? `?v=${v}` : '');
