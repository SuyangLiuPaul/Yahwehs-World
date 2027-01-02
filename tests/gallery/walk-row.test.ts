import test from 'node:test';
import assert from 'node:assert/strict';
import { installWalkNavigation } from '../../scripts/lib/walk-navigation.mjs';

/** Where the game's Home sign goes, given what the click that opened the game left behind. */
function home(from: string | null, to = '/game-ruth.html') {
  const store = new Map<string, string>(from ? [['ydh.walk-row', JSON.stringify({ to, from })]] : []);
  let went = '';
  let click: (e: { preventDefault(): void }) => void = () => {};
  const nothing = () => {};
  const sign = { addEventListener: (_: string, f: typeof click) => { click = f; } };
  const globals: Record<string, unknown> = {
    location: { href: 'https://x.test/game-ruth.html', pathname: '/game-ruth.html', search: '', assign: (u: string) => { went = u; }, replace: (u: string) => { went = u; } },
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
    document: { addEventListener: nothing, referrer: '', body: {}, getElementById: (id: string) => (id === 'game-home' ? sign : null), querySelectorAll: () => [], documentElement: { setAttribute: nothing, lang: 'en' } },
    window: { addEventListener: nothing, stop: nothing },
    MutationObserver: class { observe() {} },
  };
  const before = Object.fromEntries(Object.keys(globals).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, value] of Object.entries(globals)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  try {
    installWalkNavigation([{ href: '/game-ruth.html' }]);
    click({ preventDefault: nothing });
  } finally {
    for (const [k, d] of Object.entries(before)) d ? Object.defineProperty(globalThis, k, d) : Reflect.deleteProperty(globalThis, k);
  }
  return { went, restore: store.get('gx.restore') };
}

test('Home in a game opened from the Explore list goes back to that row', () => {
  assert.deepEqual(home('https://x.test/explore.html#games'), { went: 'https://x.test/explore.html#games', restore: '/explore.html' });
});

test('opened any other way, Home is still Home', () => {
  for (const from of [null, 'https://x.test/', 'https://elsewhere.test/explore.html']) assert.equal(home(from).went, '/', String(from));
  assert.equal(home('https://x.test/explore.html', '/temple.html').went, '/');
});
