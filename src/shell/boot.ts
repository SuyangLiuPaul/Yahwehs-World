// The native shell's start-up, added to the three pages only by the shell build (scripts/lib/vite-shell-target.mjs).
// It is the one file that knows the page is inside an app; the pages themselves ask the platform layer (src/platform/) for
// anything that differs between the web and a shell, and a feature never imports this file.
//
//   1. tells the CSS what it is running in:  <html data-shell="ios|android|macos|windows|linux" data-channel="store|direct">
//   2. switches the web-font stylesheet on (the site's inline onload handler is not allowed by the app's content-security policy)
//   3. opens links the OS hands to the app (src/shell/deeplink.ts)
//   4. on a direct-download build only (never a store build: a store app must not offer a download elsewhere) checks for a newer release
import { getPlatform } from '../platform/index.ts';
import { channelOf } from '../config/site.ts';
import { routeForDeepLink } from './deeplink.ts';
import { toast } from '../gallery/sheet.ts';
import { t } from '../locale.ts';
import { followDocumentTitle } from './title.ts';
import type { Platform } from '../platform/types.ts';

function follow(raw: string, platform: Platform) {
  void platform;
  const target = routeForDeepLink(raw);
  if (!target) return;
  location.assign(target.href);
}

/** The pages are locked against zoom (scripts/lib/vite-shell-target.mjs); the full-screen picture is the one thing a reader
 *  pinches, so the lock is off exactly while that viewer is open. Putting it back also returns the page to its own size. */
function viewerZoom() {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (!meta) return;
  const locked = meta.content;
  const open = locked.replace('maximum-scale=1, user-scalable=no', 'maximum-scale=5');
  new MutationObserver(() => {
    const want = document.querySelector('dialog.gx-fs') ? open : locked;
    if (meta.content !== want) meta.content = want;
  }).observe(document.body, { childList: true });
}

async function boot() {
  viewerZoom();
  document.querySelectorAll<HTMLLinkElement>('link[data-late-font]').forEach((l) => { l.media = 'all'; });
  const platform = await getPlatform();
  const root = document.documentElement;
  root.dataset.shell = platform.info.os;
  root.dataset.channel = channelOf(import.meta.env);

  // The page owns the localised title (including changes made after data arrives or the language switches).
  // Shell boot also runs with the web fallback in previews, where the native window API is unavailable.
  if (platform.kind === 'tauri') {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const appWindow = getCurrentWindow();
    followDocumentTitle(document, (title) => appWindow.setTitle(title));
  }


  platform.deepLinks.onOpen((url) => follow(url, platform));
  void platform.deepLinks.current().then((url) => { if (url) follow(url, platform); }).catch(() => {});

  // A link that leaves the app goes to the system browser, never into this window. Inside a shell there is no
  // address bar and no Back, so a page loaded over the app would be a dead end; `target="_blank"` does nothing in
  // a WKWebView/WebView either way. The native capability lists the app's HTTPS destinations and support address.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0) return;
    const a = (e.target as HTMLElement | null)?.closest?.<HTMLAnchorElement>('a[href]');
    if (!a) return;
    const href = a.href;
    if (!/^(https?:|mailto:)/i.test(href)) return;
    if (new URL(href).origin === location.origin && !a.hasAttribute('data-yr-external')) return;
    e.preventDefault();
    void platform.openExternal(href).catch(() => {
      toast(t('Could not open the link.', '无法打开链接。', 'Не удалось открыть ссылку.'));
    });
  });

  if (platform.capabilities.updates && channelOf(import.meta.env) === 'direct') {
    void platform.updates.check().then((u) => {
      if (!u) return;
      root.dataset.updateAvailable = u.version;
      // STUB wording (reader-visible; needs the Opus medium review)
      toast(t(`Version ${u.version} is available`, `有新版本 ${u.version}`, `Доступна версия ${u.version}`));
    }).catch(() => {});
  }
}

void boot();
