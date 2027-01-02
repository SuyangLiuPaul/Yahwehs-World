// On a phone the walk's panel is the caption and one row of buttons; the plan, the stop list and the tools wait behind
// "More" (W9). It used to be four rows, 36 % of the screen, where the thumbs go. The real tour-ui runs on a stand-in page;
// what the row keeps and what it hides is read from the real CSS against the real buttons of the walks' pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({ resolve: (specifier, context, next) => (specifier === './sound.ts'
  ? { url: 'data:text/javascript,export class WalkSound {}', shortCircuit: true } : next(specifier, context)) });

class El {
  id = ''; type = ''; hidden = false; textContent = ''; innerHTML = ''; offsetHeight = 0; style: Record<string, unknown> = { setProperty() {} };
  attrs: Record<string, string> = {}; kids = new Map<string, El>(); names = new Set<string>(); followers: El[] = []; clicks: (() => void)[] = [];
  classList = { add: (c: string) => { this.names.add(c); }, remove: (c: string) => { this.names.delete(c); }, contains: (c: string) => this.names.has(c),
    toggle: (c: string, on = !this.names.has(c)) => { if (on) this.names.add(c); else this.names.delete(c); return on; } };
  setAttribute(k: string, v: string) { this.attrs[k] = v; } append() {} after(e: El) { this.followers.push(e); }
  addEventListener(type: string, fn: () => void) { if (type === 'click') this.clicks.push(fn); }
  querySelector(s: string) { if (!this.kids.has(s)) this.kids.set(s, new El()); return this.kids.get(s)!; }
}
const hud = new El(), next = new El();
Object.assign(globalThis, {
  addEventListener() {}, matchMedia: () => ({ matches: true, addEventListener() {} }),
  document: { documentElement: new El(), body: new El(), getElementById: (id: string) => ({ hud, 'tour-next': next } as Record<string, El>)[id] ?? null,
    createElement: () => new El(), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent: () => true },
});
const { installTourUi } = await import('../../src/walk/ui/tour-ui.ts');
const { setLocale } = await import('../../src/locale.ts');
installTourUi({ title: { en: 'Walk', zh: '行' }, stage: { camera: {}, onShot() {}, onFrame() {} } } as never);

test('More opens and closes the rest, says so to a screen reader, and speaks the reader\'s language', async () => {
  const more = next.followers[0];
  assert.ok(more, 'a button after Next');
  assert.equal(more.id, 'walk-more'); assert.equal(more.type, 'button');
  assert.equal(more.attrs['aria-expanded'], 'false'); assert.equal(hud.names.has('more'), false);
  more.clicks[0]!(); assert.equal(more.attrs['aria-expanded'], 'true'); assert.equal(hud.names.has('more'), true);
  more.clicks[0]!(); assert.equal(more.attrs['aria-expanded'], 'false'); assert.equal(hud.names.has('more'), false);
  for (const [lang, word] of [['en', 'More'], ['zh-Hans', '更多'], ['ru', 'Ещё']] as const) { await setLocale(lang); assert.equal(more.textContent, word, lang); }
});

test('closed, a phone shows only the caption, the tour\'s buttons, Run and Jump, More and Exit, in one row, on every walk', () => {
  const css = readFileSync(new URL('../../src/walk/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const at = css.indexOf('@media (max-width: 767px), (max-height: 480px)');
  assert.ok(at > 0, 'a phone upright or on its side');
  const phone = css.slice(at, css.indexOf('\n}', at));
  const kept = /\.hud-side > :not\(([^)]*)\)/.exec(phone)?.[1]!.split(',').map((s) => s.trim().slice(1)) ?? [];
  assert.deepEqual(kept, ['tour-prev', 'tour-toggle', 'tour-next', 'walk-more', 'walk-run', 'walk-jump', 'walk-exit']);
  assert.match(phone, /#hud:not\(\.more\) :is\(#plan, #tour-stop, label\)/);
  assert.match(css, /\.hud-side \{[^}]*flex-wrap: wrap/); assert.doesNotMatch(phone, /nowrap/); // long words on a narrow phone wrap: Exit is never pushed off the screen
  assert.match(phone, /#walk-more \{[^}]*min-width: 44px/); // .hud-side button gives every button its 44 px of height
  for (const file of ['ark', 'tabernacle', 'temple', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'new-jerusalem']) {
    const html = readFileSync(new URL(`../../${file}.html`, import.meta.url), 'utf8');
    const side = html.slice(html.indexOf('class="hud-side"'), html.indexOf('</div>', html.indexOf('class="hud-side"')));
    const ids = [...side.matchAll(/<button id="([\w-]+)"/g)].map((m) => m[1]!);
    assert.deepEqual(kept.filter((id) => id !== 'walk-more' && !ids.includes(id)), [], `${file}: a button the row counts on is missing`);
    // Scripture gives no measure of Jericho, of Mount Sinai, of the sea or of Paul's ship, so those walks have no such button; their tool behind "More" is the other light
    assert.ok(ids.includes(file === 'jericho' || file === 'sinai' || file === 'crossing' || file === 'babylon' || file === 'capernaum' || file === 'bethlehem' || file === 'egypt' || file === 'voyage' ? 'state-toggle' : 'measures') && !kept.includes('measures') && !kept.includes('state-toggle'), file);
    assert.ok(ids.indexOf('tour-toggle') < ids.indexOf('walk-run'), `${file}: Run follows the pause button that hides it`);
  }
});
