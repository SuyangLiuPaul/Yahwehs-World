// After 2.5 s without input the plan, the stop list and the verse fade away, and must not be pressed by a tap meant for the
// picture: the first tap only brings them back (W8). The row of buttons only dims, and its first tap acts (2027-01-01). The real tour-ui runs here on a stand-in page; the cascade is read from the real CSS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({ resolve: (specifier, context, next) => (specifier === './sound.ts'
  ? { url: 'data:text/javascript,export class WalkSound {}', shortCircuit: true } : next(specifier, context)) });

type Fn = (e: { type: string }) => void;
class El {
  id = ''; hidden = false; textContent = ''; innerHTML = ''; offsetHeight = 120; style: Record<string, unknown> = { setProperty() {} };
  kids = new Map<string, El>(); names = new Set<string>();
  classList = { add: (c: string) => { this.names.add(c); }, remove: (c: string) => { this.names.delete(c); }, contains: (c: string) => this.names.has(c),
    toggle: (c: string, on = !this.names.has(c)) => { if (on) this.names.add(c); else this.names.delete(c); return on; } };
  setAttribute() {} append() {} after() {} addEventListener() {}
  querySelector(s: string) { if (!this.kids.has(s)) this.kids.set(s, new El()); return this.kids.get(s)!; }
}
const listeners = new Map<string, Fn[]>();
const root = new El(), hud = new El(), body = new El();
Object.assign(globalThis, {
  addEventListener: (type: string, fn: Fn) => { listeners.set(type, [...listeners.get(type) ?? [], fn]); },
  matchMedia: () => ({ matches: true, addEventListener() {} }),
  document: { documentElement: root, body, getElementById: (id: string) => (id === 'hud' ? hud : null), createElement: () => new El(),
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent: () => true },
});
const { installTourUi } = await import('../../src/walk/ui/tour-ui.ts');

const frames: ((dt: number) => void)[] = [];
installTourUi({ title: { en: 'Walk', zh: '行' }, stage: { camera: {}, onShot() {}, onFrame: (fn: (dt: number) => void) => frames.push(fn) } } as never);
const fire = (type: string) => { for (const fn of listeners.get(type) ?? []) fn({ type }); };
const frame = (dt = 1 / 60) => { for (const fn of frames) fn(dt); };
const inert = () => root.names.has('walk-idle') || root.names.has('walk-waking');

test('a tap where something has faded away only brings them back; the next one presses', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  frame(); assert.equal(inert(), false, 'shown: they take taps');
  frame(2.6); assert.ok(root.names.has('walk-idle')); assert.equal(inert(), true);
  fire('pointerdown'); fire('touchstart'); frame();
  assert.equal(root.names.has('walk-idle'), false, 'the touch brings them back at once');
  assert.equal(inert(), true, 'and they take nothing while that finger is down');
  fire('pointerup'); frame(); t.mock.timers.tick(350); frame();
  assert.equal(inert(), true, 'nor when its click arrives, up to 350 ms late');
  t.mock.timers.tick(60); frame(); assert.equal(inert(), false);
  fire('pointerdown'); frame(); assert.equal(inert(), false, 'the next tap presses');
  fire('pointerup'); frame();
});

test('a key brings the controls back ready to press', () => {
  frame(2.6); assert.equal(inert(), true);
  fire('keydown'); frame(); assert.equal(inert(), false);
});

test('while faded or waking, the bar catches the tap and only the row of buttons, still to be seen, can be hit', () => {
  const css = ['style.css', 'gallery-walk.css'].map((f) => readFileSync(new URL(`../../src/walk/${f}`, import.meta.url), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const weight = (sel: string) => (sel.match(/#[\w-]+/g)?.length ?? 0) * 100 + (sel.match(/\.[\w-]+|\[[^\]]+\]/g)?.length ?? 0) * 10;
  const taps = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, sel, decl]) => {
    const value = /pointer-events:\s*(auto|none)/.exec(decl!)?.[1];
    return value ? [{ sel: sel!.trim(), value }] : [];
  });
  const [bar, inside] = ['#hud', '#hud :not(.hud-side, .hud-side *)'].map((s) => taps.find((r) => r.sel === `html.walk-ui:is(.walk-idle, .walk-waking) ${s}`));
  assert.equal(bar?.value, 'auto', 'or the tap falls through to the 3D view, which ends the tour');
  assert.equal(inside?.value, 'none');
  // :is() counts one class, so the two rules weigh one id and two classes; nothing on the page's controls may weigh as much
  for (const r of taps) if (r !== bar && r !== inside) for (const sel of r.sel.split(',')) assert.ok(weight(sel) < 120, `${sel} beats the faded state`);
  // the row itself: dimmed, never gone, and nothing takes its taps away
  const dims = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => /walk-idle[^,]*\.hud-side/.test(sel!));
  const opacity = dims.flatMap(([, , d]) => /opacity:\s*([\d.]+)/.exec(d!)?.[1] ?? []).map(Number);
  assert.ok(opacity.length === 1 && opacity[0]! >= 0.6, `the row stays readable: ${opacity}`);
  assert.ok(!taps.some((r) => r.value === 'none' && /\.hud-side(?! \*\)|, )/.test(r.sel)), 'no rule makes the row deaf');
});
