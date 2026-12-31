// The native shells' build target: `VITE_TARGET=shell` (with VITE_SURFACE=gallery). One flag, three differences from the website build:
//
//   PICTURES   the shells carry every picture, thumbnails and full size (public/pictures, about 250 MiB), so opening one never
//              touches the network (owner, 2026-12-28: size is not a concern, the app should be faster than the web).
//   BOOT       src/shell/boot.ts is added to the three pages: platform detection, deep links, the offline-pack entry, the update check
//              of a direct-download build.
//   FONTS      the website loads its web-font stylesheet with an inline onload handler; the app's content-security policy forbids
//              inline handlers, so the link is marked and boot.ts switches it on. Offline the stylesheet simply never arrives and the
//              system faces show (self-hosted fonts are on the follow-up list, docs/gallery-shells.md).
//
// Everything else the website build does is left alone; scripts/shell-dist.mjs then removes what only a website needs (sitemap,
// share stubs, redirects, service worker) and writes data/packs.json.
export const TARGET = process.env.VITE_TARGET === 'shell' ? 'shell' : 'web';
export const OUT_DIR = process.env.VITE_OUT_DIR || 'dist';

/** Relative paths inside public/ that the shell bundle does not carry (a name matches itself and everything below it). */
export const SHELL_EXCLUDE = [];
export const isShellExcluded = (rel) => TARGET === 'shell' && SHELL_EXCLUDE.some((x) => rel === x || rel.startsWith(`${x}/`));

/** ...and what the website leaves out: nothing since 2026-12-26. From 2026-11-22 the walks' textures, models, baked light, sound and people were
 *  app-only to stay under a 300 MiB cap; the owner wants the walks online and has no size cap (2026-11-25), and without them a walk is flat and unlit. */
export const WEB_EXCLUDE = [];
export const isWebExcluded = (rel) => TARGET === 'web' && WEB_EXCLUDE.some((x) => rel === x || rel.startsWith(`${x}/`));
/** WORLD_TEST_SITE=1: the same build for the test address, which search engines must not index. */
export const TEST_SITE = process.env.WORLD_TEST_SITE === '1';

export const FONT_ONLOAD = `onload="this.media='all'"`;

/** An app is not a web page: no pinch or double-tap zoom, no sideways drag (owner, 2026-12-28). The full-screen picture viewer
 *  lifts the zoom lock while it is open (src/shell/boot.ts). */
export const SHELL_VIEWPORT_LOCK = ', maximum-scale=1, user-scalable=no';
const SHELL_STYLE = '<style data-shell-style>html{touch-action:manipulation;overscroll-behavior:none}body{overflow-x:clip}</style>';

export function shellHtml(html) {
  html = html.replace(/(<meta name="viewport" content="[^"]*)"/, (m, a) => (a.includes(SHELL_VIEWPORT_LOCK) ? m : `${a}${SHELL_VIEWPORT_LOCK}"`));
  if (!html.includes('data-shell-style')) html = html.replace('</head>', `${SHELL_STYLE}</head>`);
  html = html.replaceAll(FONT_ONLOAD, 'data-late-font');
  // the <noscript> twin of the font link: the app always has scripts
  html = html.replace(/\s*<noscript><link href="https:\/\/fonts\.googleapis\.com[^>]*><\/noscript>/g, '');
  if (!html.includes('/src/shell/boot.ts')) html = html.replace('</body>', '  <script type="module" src="/src/shell/boot.ts"></script>\n</body>');
  html = html.replace(/<html([^>]*)>/, (m, a) => (a.includes('data-target') ? m : `<html${a} data-target="shell">`));
  return html;
}

/** vite plugins for the shell target; [] on the website build so nothing else changes. */
export function shellTarget() {
  if (TARGET !== 'shell') return [];
  return [{
    name: 'shell-target',
    transformIndexHtml: { order: 'pre', handler: (html) => shellHtml(html) },
  }];
}
