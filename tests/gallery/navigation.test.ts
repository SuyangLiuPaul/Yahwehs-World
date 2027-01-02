import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { galleryShell, WALK_PAGES, GAME_PAGES } from '../../scripts/lib/vite-gallery-surface.mjs';

const want = ['/', '/explore.html', '/scenes.html', '/bible.html'];
const globe = ['/', '/bible.html', '/scenes.html'];
const hrefs = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map((m) => m[1]);

test('all gallery pages build desktop and phone bars in Home, Explore, Pictures, Bible order', () => {
  for (const file of ['home.html', 'explore.html', 'gallery-scenes.html', 'gallery-bible.html', 'camp.html', ...WALK_PAGES.map(w => w.file), ...GAME_PAGES.map(g => g.file)]) {
    const html = galleryShell(file);
    assert.equal((html.match(/data-en="Home" data-zh="首页" data-ru="Главная"/g) ?? []).length >= 2, true);
    assert.ok(html.includes('data-en="Explore" data-zh="走进去" data-ru="Места"'));
    for (const cls of ['tab', 'tb']) {
      assert.deepEqual(hrefs(html, new RegExp(`class="${cls}" href="([^" ]+)"`, 'g')), want, `${file} ${cls}`);
      const current = new RegExp(`class="${cls}" href="([^" ]+)" aria-current="page"`).exec(html)?.[1];
      assert.equal(current, { 'home.html': '/', 'explore.html': '/explore.html', 'gallery-scenes.html': '/scenes.html', 'gallery-bible.html': '/bible.html' }[file]);
    }
  }
});

test('inside a walk no tab is current (D14)', async () => {
  const { WALK_PAGES } = await import('../../scripts/lib/vite-gallery-surface.mjs');
  assert.equal(WALK_PAGES.length, 16);
  for (const w of WALK_PAGES) {
    const html = galleryShell(w.file);
    assert.doesNotMatch(html, /class="(?:tab|tb)" href="[^"]+" aria-current/, w.file);
  }
});

test('committed root bars and fallback page links keep the same order', () => {
  for (const file of ['index.html', 'scenes.html', 'bible.html']) {
    const html = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    for (const cls of ['tab', 'tb']) assert.deepEqual(hrefs(html, new RegExp(`class="${cls}" href="([^" ]+)"`, 'g')).slice(0, 3), globe, `${file} ${cls}`);
  }
  for (const file of ['404.html', 'privacy.html', 'support.html', 'offline.html']) {
    const html = readFileSync(new URL(`../../src/pwa/${file}`, import.meta.url), 'utf8');
    assert.deepEqual(hrefs(html, /<a href="([^" ]+)"><span class="t en">(?:Home|Explore|Bible|Pictures)<\/span>/g), want, file);
  }
});

test('four columns keep words intact at enlarged text and allow the bar to grow', () => {
  const css = readFileSync(new URL('../../src/gallery/chrome.css', import.meta.url), 'utf8');
  assert.match(css, /\.tabbar \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.tb span \{ white-space: normal;.*overflow: visible;.*overflow-wrap: normal; word-break: keep-all/);
  assert.match(css, /\.tb \{ min-height: 44px; font-size: min\(var\(--fs-100\), 5vw\)/);
  assert.match(css, /\.sitenav \.brand \{ min-height: 44px/);
  assert.doesNotMatch(css, /\.brand-words\s*\{[^}]*(display: none|clip-path)/);
  assert.match(css, /\.tabbar \{ height: auto/);
});

test('tab positions restore once and cannot override a direct address', async t => {
  const { tabPosition } = await import('../../src/gallery/tabs.ts');
  const data = new Map<string,string>();
  const here = { pathname: '/scenes.html', hash: '#b=2' };
  Object.assign(globalThis, { location: here, sessionStorage: { getItem: (k:string) => data.get(k), removeItem: (k:string) => data.delete(k) } });
  t.after(() => { Reflect.deleteProperty(globalThis, 'location'); Reflect.deleteProperty(globalThis, 'sessionStorage'); });
  const saved = { hash: '#b=2', y: 1720, n: 120 };
  data.set('gx.tab:/scenes.html', JSON.stringify(saved));
  assert.equal(tabPosition(), undefined);
  data.set('gx.restore', here.pathname);
  assert.deepEqual(tabPosition(), saved);
  assert.equal(tabPosition(), undefined);
  data.set('gx.restore', here.pathname);
  here.hash = '#p=genesis-1-1';
  assert.equal(tabPosition(), undefined);
});

test('every gallery walk opens with two choices, Help, and original evidence behind More', async () => {
  const { transformGalleryHtml } = await import('../../scripts/lib/vite-gallery-surface.mjs');
  for (const { file } of WALK_PAGES) {
    const src = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    const html = transformGalleryHtml(src, file);
    assert.match(html, /class="gx-iconbtn gx-help"[^>]*>\?<\/button>/);
    assert.match(html, /id="tour"[^>]+>Show me round<\/button>\s*<button id="enter"[^>]+>Walk by myself<\/button>/);
    const details = html.split('<details class="gx-notes">')[1]!.split('</details>')[0]!;
    assert.ok(details.includes('gx-evidence') && details.includes('/bible.html#ref='), file);
    assert.equal(details.includes('id="gate-measures"'), src.includes('id="gate-measures"'));
    for (const name of ['tour', 'enter', 'tour-stop', 'hud']) assert.equal(html.split('id="' + name + '"').length, 2);
  }
  assert.match(galleryShell('gallery-bible.html'), /gx-iconbtn gx-help/);
});

test('walk progress stays with its own itinerary and rejects stale or broken saves', async t => {
  const { reached, saveStop } = await import('../../src/gallery/walk-progress.ts');
  const values = new Map<string,string>();
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => values.get(k), setItem: (k: string, v: string) => values.set(k, v) } });
  t.after(() => { Reflect.deleteProperty(globalThis, 'localStorage'); });
  saveStop('ark', 2, 8);
  assert.deepEqual(reached('ark', 8), { index: 2, total: 8 });
  assert.equal(reached('temple'), null);
  assert.equal(reached('ark', 7), null);
  for (const n of [-1, 1.3, 8]) { saveStop('ark', n, 8); assert.equal(reached('ark'), null); }
  values.set('gx.stop:ark', '{');
  assert.equal(reached('ark'), null);
});

test('Settings starts with the current language and keeps all four choices before reading preferences', () => {
  for (const file of ['home.html', 'explore.html', 'gallery-scenes.html', 'gallery-bible.html', 'camp.html', ...WALK_PAGES.map(w => w.file)]) {
    const html = galleryShell(file);
    const menu = html.split('class="lang-menu"')[1]!.split('</nav>')[0]!;
    assert.match(menu, /class="gx-iconbtn lang-btn".*<svg.*data-en="Settings"/);
    assert.match(menu, /role="menu"[^>]*>\s*<div class="lp-heading"[^>]*>.*data-en="Language".*class="lp-current"/);
    assert.deepEqual(hrefs(menu, /data-locale="([^"]+)"/g), ['en', 'zh-Hans', 'zh-Hant', 'ru']);
    assert.ok(menu.indexOf('data-settings') > menu.lastIndexOf('data-locale='));
    if (['gallery-bible.html', 'camp.html', ...WALK_PAGES.map(w => w.file)].includes(file))
      assert.match(menu, /class="gx-iconbtn gx-help"[^>]*>\?<\/button>\s*$/, file);
  }
});
