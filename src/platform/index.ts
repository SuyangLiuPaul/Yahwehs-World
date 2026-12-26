import type { Platform } from './types.ts';

let memo: Promise<Platform> | null = null;
let override: Platform | null = null;

/** The platform of the page that is running: the Tauri adapter inside a native shell, the web adapter anywhere else. */
export function getPlatform(): Promise<Platform> {
  if (override) return Promise.resolve(override);
  if (!memo) {
    const pending = (async () => {
      const { isTauri } = await import('@tauri-apps/api/core');
      if (isTauri()) {
        const [{ createTauriPlatform }, { channelOf }] = await Promise.all([import('./tauri.ts'), import('../config/site.ts')]);
        const channel = channelOf(import.meta.env);
        return createTauriPlatform({
          channel: channel === 'store' ? 'store' : 'direct',
          isTablet: Math.min(screen.width, screen.height) >= 600,
        });
      }
      return (await import('./web.ts')).createWebPlatform();
    })();
    memo = pending;
    void pending.catch(() => { if (memo === pending) memo = null; });
  }
  return memo;
}
export function setPlatformForTests(p: Platform | null): void { override = p; memo = null; }
