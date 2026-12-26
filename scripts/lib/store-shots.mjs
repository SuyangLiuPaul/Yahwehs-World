import { join } from 'node:path';

export const DEVICES = {
  iphone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, width: 1320, height: 2868 },
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, width: 2064, height: 2752 },
  mac: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, width: 2880, height: 1800 },
};

export function checkPngSize(buffer, width, height) {
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) || buffer.readUInt32BE(8) !== 13 || buffer.toString('ascii', 12, 16) !== 'IHDR') throw new Error('Invalid PNG header');
  const actualWidth = buffer.readUInt32BE(16), actualHeight = buffer.readUInt32BE(20);
  if (actualWidth !== width || actualHeight !== height) throw new Error(`PNG size ${actualWidth}x${actualHeight}; expected ${width}x${height}`);
}

export function shotPath(lang, device, number, scene, root = 'store-shots') {
  return join(root, lang, device, `${String(number).padStart(2, '0')}-${scene}.png`);
}

/** A walk shot's URL in capture mode (src/walk/capture.ts): `view` is { stop, cam?, fov? }. */
export function captureUrl(page, view) {
  if (!Number.isInteger(view?.stop)) throw new Error(`${page}: a walk shot needs a stop index`);
  const q = new URLSearchParams({ capture: '1', stop: String(view.stop) });
  if (view.cam) q.set('cam', view.cam);
  if (view.fov) q.set('fov', String(view.fov));
  return `${page}?${q.toString().replace(/%2C/g, ',')}`;
}

/** The first scroll position at or after `from` (and not past `max`) where neither the top line (`top` px below the
 *  viewport's top) nor the bottom line (`bottom` px above its foot, `height` tall) runs through an atom (a card, a row, a
 *  heading: [top, bottom] in page coordinates). Searches upward from `from` when nothing below works. -1 if none.
 *  `topAtoms`, when given, is what the top line must not cut (a picture sliding under an opaque bar reads as scrolled; a
 *  line of text cut in half does not). */
export function cleanScroll(atoms, { from = 0, max, top = 0, bottom = 0, height, step = 1, topAtoms = atoms }) {
  const cuts = (list, y) => list.some(([a, b]) => a < y - 0.5 && b > y + 0.5);
  const ok = (s) => !cuts(topAtoms, s + top) && !cuts(atoms, s + height - bottom);
  for (let s = Math.max(0, from); s <= max; s += step) if (ok(s)) return s;
  for (let s = Math.min(from, max); s >= 0; s -= step) if (ok(s)) return s;
  return -1;
}

export const LANGS = ['en', 'zh-Hans', 'zh-Hant', 'ru'];
// Browser locale per app language, so Intl and navigator.languages agree with ydh.locale.
export const BROWSER_LOCALES = { en: 'en-US', 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', ru: 'ru-RU' };

/** Parses `--devices a,b --langs x --scenes s --base url --dir d --out o --view stop=N;cam=…;fov=…`. Every flag needs a value; unknown flags and duplicates throw. */
export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i], value = argv[i + 1];
    if (!['--devices', '--langs', '--scenes', '--base', '--dir', '--out', '--view'].includes(key)) throw new Error(`Invalid argument: ${key}`);
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${key}`);
    if (key.slice(2) in out) throw new Error(`Duplicate argument: ${key}`);
    out[key.slice(2)] = value;
  }
  return out;
}

export function select(value, allowed, label) {
  const selected = value ? value.split(',') : allowed;
  if (selected.some((item) => !allowed.includes(item)) || new Set(selected).size !== selected.length) throw new Error(`Invalid ${label}: ${selected.join(',')}; choose ${allowed.join(',')}`);
  return selected;
}
