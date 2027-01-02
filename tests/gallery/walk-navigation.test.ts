import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { WALK_NAVIGATION, WALK_NAV_CSS } from '../../scripts/lib/walk-navigation.mjs';
import { galleryShell, WALK_PAGES } from '../../scripts/lib/vite-gallery-surface.mjs';
import { WALKS } from '../../src/gallery/walks.ts';

// A small DOM harness: navigation is deliberately a first-paint script with no renderer/module dependencies.
function harness(path = '/', lang = 'en', entry?: { to: string; from: string; at?: number }, origin = 'https://app.test', presets: Record<string, string> = {}) {
  type Handler = (e: any) => void;
  const observers: { root: unknown; fn: () => void }[] = [];
  class Element {
    children: Element[] = [];
    parentNode: Element | null = null;
    events: Record<string, Handler[]> = {};
    attrs: Record<string, string> = {};
    id = ''; className = ''; textContent = ''; href = ''; target = ''; src = ''; open = false;
    lang = ''; type = ''; width = 0; height = 0; alt = '';
    classes = new Set<string>();
    classList = { contains: (s: string) => this.classes.has(s), add: (s: string) => this.classes.add(s) };
    tagName: string;
    constructor(tagName: string) { this.tagName = tagName; }
    append(...nodes: Element[]) {
      for (const n of nodes) {
        if (n.parentNode) n.parentNode.children = n.parentNode.children.filter((c) => c !== n);
        this.children.push(n); n.parentNode = this;
      }
    }
    prepend(n: Element) { this.append(n); this.children = [n, ...this.children.filter((c) => c !== n)]; }
    after(n: Element) {
      const parent = this.parentNode!;
      parent.append(n);
      parent.children = parent.children.filter((c) => c !== n);
      parent.children.splice(parent.children.indexOf(this) + 1, 0, n);
    }
    get previousElementSibling() { const siblings = this.parentNode?.children ?? []; return siblings[siblings.indexOf(this) - 1] ?? null; }
    setAttribute(k: string, v: string) { this.attrs[k] = v; }
    hasAttribute(k: string) { return k in this.attrs; }
    addEventListener(type: string, fn: Handler) { (this.events[type] ??= []).push(fn); }
    focus() { doc.activeElement = this; }
    showModal() { this.open = true; }
    close() { this.open = false; }
    closest(selector: string): Element | null {
      return selector === 'a[href]' && this.tagName === 'a' ? this : this.parentNode?.closest(selector) ?? null;
    }
  }
  const root = new Element('html'); root.lang = lang;
  const body = new Element('body'); root.append(body);
  const loading = new Element('div'); loading.id = 'loading'; body.append(loading);
  const all = (el: Element): Element[] => [el, ...el.children.flatMap(all)];
  const doc = {
    documentElement: root, body, referrer: '', activeElement: null as Element | null,
    pointerLockElement: null as Element | null, unlocks: 0,
    exitPointerLock() { this.pointerLockElement = null; this.unlocks++; },
    getElementById: (id: string) => all(root).find((el) => el.id === id) ?? null,
    createElement: (tag: string) => new Element(tag),
    querySelectorAll: (s: string) => all(root).filter((el) => s === '.sitenav' ? el.className === 'sitenav' : el.tagName === 'dialog' && el.open),
    querySelector: (_s: string) => doc.querySelectorAll(_s)[0] ?? null,
    events: {} as Record<string, Handler[]>,
    addEventListener(type: string, fn: Handler) { (this.events[type] ??= []).push(fn); },
  };
  const storage = new Map<string, string>();
  if (entry) storage.set('ydh.walk-entry', JSON.stringify(entry));
  for (const [k, v] of Object.entries(presets)) storage.set(k, v);
  const assignments: string[] = [], replacements: string[] = [], frames: (() => void)[] = [];
  const url = new URL(path, origin);
  const location = { href: url.href, pathname: url.pathname, search: url.search, origin: url.origin,
    assign: (v: string) => assignments.push(v), replace: (v: string) => replacements.push(v) };
  const win = { events: {} as Record<string, Handler[]>, stops: 0,
    stop() { this.stops++; }, addEventListener(type: string, fn: Handler) { (this.events[type] ??= []).push(fn); } };
  const history = { length: 2, backs: 0, back() { this.backs++; } };
  const sessionStorage = { getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) };
  vm.runInNewContext(WALK_NAVIGATION, { document: doc, window: win, location, history, sessionStorage, URL, URLSearchParams,
    requestAnimationFrame: (fn: () => void) => frames.push(fn),
    // a timer is one more step of tick(), after the frames that scheduled it
    setTimeout: (fn: () => void) => frames.push(fn),
    MutationObserver: class { fn: () => void; constructor(fn: () => void) { this.fn = fn; } observe(root: unknown) { observers.push({ root, fn: this.fn }); } },
  });
  const event = (target?: Element, extra: Record<string, unknown> = {}) => ({
    target, button: 0, key: '', defaultPrevented: false, stopped: false,
    preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() { this.stopped = true; }, ...extra,
  });
  const fire = (at: { events: Record<string, Handler[]> }, type: string, e = event()) => {
    for (const fn of at.events[type] ?? []) { fn(e); if (e.stopped) break; } return e;
  };
  const link = (href: string) => { const a = new Element('a'); a.href = href; body.append(a); return a; };
  return { doc, win, loading, body, root, storage, location, history, assignments, replacements, frames, event, fire, link,
    get: (id: string) => doc.getElementById(id)!,
    click(a: Element, extra = {}) { return fire(doc, 'click', event(a, extra)); },
    tick() { const batch = frames.splice(0); for (const fn of batch) fn(); },
    mutate(root: unknown) { for (const o of observers) if (o.root === root) o.fn(); },
  };
}

test('all five walks open synchronously from any delegated link, with still/name/status/cancel in all four languages', () => {
  for (const w of WALKS) for (const lang of ['en', 'zh-Hans', 'zh-Hant', 'ru']) {
    for (const from of ['/', '/scenes.html#p=exodus-25-1', '/bible.html']) {
      const h = harness(from, lang);
      const a = h.link(`${w.href}?tier=phone#view`);
      const nested = h.doc.createElement('span'); a.append(nested);
      assert.equal(h.click(nested).defaultPrevented, true);
      assert.equal(h.get('walk-opening').open, true, `${w.id} ${lang} ${from}: same click, before rAF`);
      const content = h.get('walk-opening').children[0]!;
      assert.equal(content.children[0]!.src, w.still);
      assert.ok(h.get('walk-opening-title').textContent.length);
      const localeKey = lang === 'ru' ? 'ru' : lang === 'en' ? 'en' : 'zh';
      if (lang !== 'zh-Hant') assert.equal(h.get('walk-opening-title').textContent, w.title[localeKey]);
      assert.equal(content.children[2]!.textContent, { en: 'Opening…', 'zh-Hans': '正在打开…', 'zh-Hant': '正在打開…', ru: 'Открываем…' }[lang]);
      assert.equal(h.doc.activeElement, h.get('walk-opening-cancel'));
      assert.deepEqual(h.assignments, []);
      h.tick(); assert.deepEqual(h.assignments, [], 'first frame paints before navigation');
      h.tick(); assert.deepEqual(h.assignments, [], 'the navigation waits a moment after the paint, for a quick Cancel');
      h.tick();
      assert.deepEqual(h.assignments, [`https://app.test${w.href}?tier=phone#view`]);
      const entry = JSON.parse(h.storage.get('ydh.walk-entry')!);
      assert.deepEqual({ ...entry, at: 0 }, { to: w.href, from: `https://app.test${from}`, at: 0 });
      assert.ok(Date.now() - entry.at < 1000);
    }
  }
});

test('cancel before navigation prevents stale callbacks; cancel after starting stops navigation; BFCache clears the overlay', () => {
  for (const when of ['immediate', 'one frame', 'started', 'bfcache', 'escape']) {
    const h = harness(); const a = h.link('/tabernacle.html');
    h.click(a);
    h.click(a); // double taps must not schedule a second navigation
    if (when !== 'immediate') h.tick();
    if (when === 'started' || when === 'bfcache') { h.tick(); h.tick(); }
    if (when === 'bfcache') h.fire(h.win, 'pageshow');
    else if (when === 'escape') h.fire(h.get('walk-opening'), 'cancel');
    else h.fire(h.get('walk-opening-cancel'), 'click');
    h.tick(); h.tick(); h.tick();
    assert.equal(h.get('walk-opening').open, false, when);
    assert.equal(h.assignments.length, ['started', 'bfcache'].includes(when) ? 1 : 0, when);
    assert.equal(h.win.stops, ['started', 'bfcache'].includes(when) ? 1 : 0, when);
    assert.equal(h.doc.activeElement, a, when);
    // a Cancel after the navigation began leaves a note the walk page obeys if it commits anyway (WKWebView)
    // 'ydh.walk-row' (the list to go back to) is kept on purpose and is not counted here
    const notes = () => [...h.storage.keys()].filter((k) => k !== 'ydh.walk-row').length;
    assert.equal(notes(), ['started', 'bfcache'].includes(when) ? 1 : 0);
    if (notes()) assert.equal(JSON.parse(h.storage.get('ydh.walk-cancelled')!).to, '/tabernacle.html');
    h.click(a);
    assert.equal(notes(), 0, 'a new opening clears an old Cancel');
    h.tick(); h.tick();
    assert.equal(h.get('walk-opening').open, true, `${when}: re-entry works`);
  }
});

test('modified, download, external and new-tab links retain native behavior', () => {
  const h = harness();
  for (const extra of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
    const e = h.click(h.link('/ark.html'), extra);
    assert.equal(e.defaultPrevented, !!extra.defaultPrevented);
  }
  const blank = h.link('/ark.html'); blank.target = '_blank'; h.click(blank);
  const download = h.link('/ark.html'); download.setAttribute('download', ''); h.click(download);
  h.click(h.link('https://elsewhere.test/ark.html')); h.click(h.link('/scenes.html'));
  assert.equal(h.get('walk-opening'), null);
});

test('loading can cancel to an internal predecessor; direct/external entry goes Home, including custom app schemes', () => {
  for (const w of WALKS) for (const origin of ['https://app.test', 'tauri://localhost']) {
    const h = harness(w.href, 'en', { to: w.href, from: `${origin}/scenes.html#p=1`, at: Date.now() }, origin);
    const cancel = h.get('loading-cancel');
    assert.equal(cancel.parentNode, h.loading);
    assert.equal(cancel.tagName, 'button'); assert.equal(cancel.type, 'button');
    h.fire(cancel, 'click');
    assert.equal(h.history.backs, 0); assert.deepEqual(h.replacements, [`${origin}/scenes.html#p=1`]); assert.equal(h.win.stops, 1); assert.equal(h.storage.size, 0);
    for (const referrer of ['', 'https://outside.test/scenes.html', `${origin}/ark.html`]) {
      const direct = harness(w.href, 'en', undefined, origin); direct.doc.referrer = referrer;
      direct.fire(direct.get('loading-cancel'), 'click');
      assert.deepEqual(direct.replacements, ['/']); assert.equal(direct.history.backs, 0);
    }
    const entry = harness('/', 'en', undefined, origin); entry.click(entry.link(w.href)); entry.tick(); entry.tick(); entry.tick();
    assert.deepEqual(entry.assignments, [`${origin}${w.href}`]);
  }
});

test('persistent Home survives intro/tour/free/finished and modal overlays; Escape cancels only while loading', () => {
  for (const w of WALKS) for (const lang of ['en', 'zh-Hans', 'zh-Hant', 'ru']) {
    for (const state of ['loading', 'intro', 'tour', 'free', 'finished']) {
      const h = harness(w.href, lang);
      if (state !== 'loading') h.loading.classList.add('done');
      const home = h.get('walk-home');
      assert.equal(home.parentNode, h.get('walk-home-nav'), `${w.id} ${lang} ${state}`);
      assert.equal(home.parentNode?.attrs['aria-label'], home.textContent);
      assert.equal(home.textContent, { en: 'Home', 'zh-Hans': '首页', 'zh-Hant': '首頁', ru: 'Главная' }[lang]);
      h.doc.pointerLockElement = h.doc.createElement('canvas');
      h.fire(home, 'click'); assert.deepEqual(h.assignments, ['/']); assert.equal(h.doc.unlocks, 1);
      const e = h.fire(h.win, 'keydown', h.event(undefined, { key: 'Escape' }));
      assert.equal(e.stopped, state === 'loading'); assert.equal(e.defaultPrevented, state === 'loading');
      assert.equal(h.win.stops, state === 'loading' ? 2 : 1);
    }
  }
  const h = harness('/temple.html');
  const modal = h.doc.createElement('dialog'); h.body.append(modal); modal.showModal(); h.mutate(h.body);
  assert.equal(h.get('walk-home-nav').parentNode, modal, 'Home lives above modal backdrop and outside inert body');
  const e = h.fire(h.win, 'keydown', h.event(undefined, { key: 'Escape' }));
  assert.equal(e.defaultPrevented, false, 'Escape closes the modal before exiting the walk');
  h.fire(h.get('walk-home'), 'click'); assert.deepEqual(h.assignments, ['/']);
  modal.close(); h.mutate(h.body); assert.equal(h.get('walk-home-nav').parentNode, h.body);
  h.root.lang = 'ru'; h.mutate(h.root);
  assert.equal(h.get('walk-home').textContent, 'Главная'); assert.equal(h.get('loading-cancel').textContent, 'Отмена');
});

test('capture suppresses navigation UI; critical styles guarantee safe-area/44px controls without idle fading', () => {
  const h = harness('/ark.html?capture=1');
  assert.equal(h.get('walk-home'), null); assert.equal(h.get('loading-cancel'), null);
  assert.equal(h.win.events.keydown, undefined);
  assert.match(WALK_NAV_CSS, /safe-area-inset-top/); assert.match(WALK_NAV_CSS, /safe-area-inset-left/);
  assert.match(WALK_NAV_CSS, /min-width:44px;min-height:44px/);
  assert.match(WALK_NAV_CSS, /html\[data-capture-loading\] \.walk-leave/);
  assert.doesNotMatch(WALK_NAV_CSS, /walk-idle|opacity:0|pointer-events:none/);
});

test('full and gallery shells install navigation before walk modules; gallery walk loads keep round-1 still/progress', () => {
  for (const w of WALK_PAGES) {
    const full = readFileSync(new URL(`../../${w.file}`, import.meta.url), 'utf8');
    const gallery = galleryShell(w.file);
    for (const html of [full, gallery]) {
      assert.ok(html.includes(`<script>${WALK_NAVIGATION}</script>`), w.file);
      assert.ok(html.indexOf(WALK_NAVIGATION) < html.indexOf('class="sitenav"'), w.file);
      assert.match(html, new RegExp(`src="/walks/${w.id}\\.webp"`));
      assert.match(html, /<progress id="loading-progress"/);
      assert.match(html, /<div id="loading" aria-busy="true">/);
      assert.match(html, /<p id="loading-text" class="tri" role="status" aria-live="polite">/);
      assert.doesNotMatch(html, /<div id="loading"[^>]*(?:role="status"|aria-live)/);
      assert.doesNotMatch(html, /class="ld-cards"/);
    }
  }
  for (const file of ['home.html', 'gallery-scenes.html', 'gallery-bible.html']) {
    assert.ok(galleryShell(file).includes(`<script>${WALK_NAVIGATION}</script>`), file);
  }
});


test('Escape after load reaches walk/menu/pointer-lock handlers without cancellation or propagation changes', () => {
  for (const w of WALKS) for (const state of ['intro', 'walk', 'menu', 'shelf', 'pointer-lock']) {
    const h = harness(w.href);
    h.loading.classList.add('done');
    if (state === 'pointer-lock') h.doc.pointerLockElement = h.doc.createElement('canvas');
    let handled = 0;
    h.win.addEventListener('keydown', () => { handled++; });
    const e = h.fire(h.win, 'keydown', h.event(undefined, { key: 'Escape' }));
    assert.equal(handled, 1, `${w.id} ${state}`);
    assert.equal(e.stopped, false); assert.equal(e.defaultPrevented, false);
    assert.deepEqual(h.assignments, []); assert.equal(h.win.stops, 0); assert.equal(h.doc.unlocks, 0);
  }
  const h = harness('/ark.html');
  h.fire(h.win, 'keydown', h.event(undefined, { key: 'Escape', defaultPrevented: true }));
  assert.deepEqual(h.assignments, []);
});

test('entry expires in two minutes, rejects missing/future timestamps and clears on load completion/pagehide', () => {
  for (const at of [undefined, Date.now() - 120001, Date.now() + 10000]) {
    const h = harness('/ark.html', 'en', { to: '/ark.html', from: 'https://app.test/scenes.html', at });
    h.fire(h.get('loading-cancel'), 'click');
    assert.deepEqual(h.replacements, ['/']); assert.equal(h.history.backs, 0);
  }
  for (const finish of ['done', 'pagehide']) {
    const h = harness('/ark.html', 'en', { to: '/ark.html', from: 'https://app.test/scenes.html', at: Date.now() });
    if (finish === 'done') { h.loading.classList.add('done'); h.mutate(h.loading); }
    else h.fire(h.win, 'pagehide');
    assert.equal(h.storage.size, 0, finish);
  }
  const h = harness('/ark.html');
  h.doc.referrer = 'https://app.test/scenes.html#p=ark';
  h.fire(h.get('loading-cancel'), 'click');
  assert.deepEqual(h.replacements, [h.doc.referrer]); assert.equal(h.history.backs, 0);
});

test('Home is in a localized nav immediately after the parsed site nav, also after a modal closes', () => {
  const h = harness('/ark.html');
  const site = h.doc.createElement('nav'); site.className = 'sitenav'; h.body.append(site);
  const hud = h.doc.createElement('button'); h.body.append(hud);
  h.mutate(h.body);
  const nav = h.get('walk-home-nav');
  assert.equal(nav.tagName, 'nav'); assert.equal(nav.previousElementSibling, site);
  assert.ok(h.body.children.indexOf(nav) < h.body.children.indexOf(hud));
  const modal = h.doc.createElement('dialog'); h.body.append(modal); modal.showModal(); h.mutate(h.body);
  assert.equal(nav.parentNode, modal);
  modal.close(); h.mutate(h.body); assert.equal(nav.previousElementSibling, site);
  h.root.lang = 'ru'; h.mutate(h.root); assert.equal(nav.attrs['aria-label'], 'Главная');
});

test('a walk page that commits after its opening was cancelled goes straight back, once', () => {
  for (const w of WALKS) {
    const note = (extra = {}) => ({ 'ydh.walk-cancelled': JSON.stringify({ to: w.href, from: 'https://app.test/scenes.html#p=1', at: Date.now(), ...extra }) });
    const h = harness(w.href, 'en', undefined, 'https://app.test', note());
    assert.deepEqual(h.replacements, ['https://app.test/scenes.html#p=1'], w.id);
    assert.equal(h.win.stops, 1); assert.equal(h.storage.size, 0);
    assert.equal(h.get('loading-cancel'), null, 'no walk UI is built on the way out');
    // stale, for another walk, or from another app: the walk opens normally (and the note is gone)
    for (const extra of [{ at: Date.now() - 60001 }, { to: '/elsewhere.html' }]) {
      const x = harness(w.href, 'en', undefined, 'https://app.test', note(extra));
      assert.deepEqual(x.replacements, []); assert.ok(x.get('loading-cancel')); assert.equal(x.storage.size, 0);
    }
    const out = harness(w.href, 'en', undefined, 'https://app.test', note({ from: 'https://outside.test/' }));
    assert.deepEqual(out.replacements, ['/']);
  }
});

test('phone dialogs give Home a row of its own above the title, and native More works even before the gate is laid out (GAPS P1-10, P1-11, P2-15 to 17)', () => {
  const read = (f: string) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
  const phone = WALK_NAV_CSS.slice(WALK_NAV_CSS.indexOf('/* Where Home shows'));
  assert.match(phone, /#measures-panel:has\(#walk-home-nav\) \.mp-head-top\{position:relative;padding-top:52px\}/, '44 px control and 8 px of air');
  assert.match(phone, /#assumptions:has\(#walk-home-nav\)>form\{grid-row:1;position:sticky/);
  assert.match(WALK_NAV_CSS, /@media not all and \(min-width:768px\) and \(pointer:fine\)\{html\[data-walk-navigation\] \.sitenav \.brand\{visibility:hidden\}\}/, 'the brand is hidden only where Home stands in its place');
  assert.match(read('src/gallery/chrome.css'), /\.gx-sr \{ position: absolute; width: 1px; height: 1px;/, 'screen-reader labels take no room in the header');
  const fold = read('src/walk/gallery-walk.ts');
  assert.match(fold, /new ResizeObserver\(measure\)\.observe\(nav\)/);
  assert.doesNotMatch(fold, /lede\.clientWidth|is-folded/);
  assert.match(read('scripts/lib/vite-gallery-surface.mjs'), /<details class="gx-notes"><summary data-en="More"/);
  assert.match(read('src/walk/ui/tour-ui.ts'), /classList\.toggle\('walk-card-up', a > 0\)/); assert.match(read('src/walk/style.css'), /walk-card-up #hud #where \{ opacity: 0; \}/);
});
