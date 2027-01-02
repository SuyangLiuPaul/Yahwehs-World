import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { installTourEnd, type TourEndOptions } from '../../src/walk/ui/tour-end.ts';
import { setLocale } from '../../src/locale.ts';

// Tour uses a TypeScript constructor parameter property, which Node cannot just strip.
registerHooks({ load(url, context, next) {
  if (!url.endsWith('/src/walk/tour.ts')) return next(url, context);
  return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }), shortCircuit: true };
} });
const { Tour, TOUR } = await import('../../src/walk/tour.ts');

class ElementStub extends EventTarget {
  open = false;
  children: ElementStub[] = [];
  textContent = '';
  href = '';
  append(el: ElementStub) { this.children.push(el); }
  setAttribute() {}
  showModal() { this.open = true; }
  close() { this.open = false; }
  click() { this.dispatchEvent(new Event('click')); }
}

function page(id: TourEndOptions['id'], gallery = true) {
  const body = new ElementStub(), next = new ElementStub(), enter = new ElementStub();
  const controls = { 'tour-next': next, 'tour-toggle': new ElementStub(), enter };
  Object.assign(globalThis, { document: {
    body, documentElement: {}, createElement: () => new ElementStub(),
    getElementById: (key: keyof typeof controls) => controls[key],
  } });
  const stops = TOUR.slice(0, 2).map(s => ({ ...s, travel: 0, dwell: 0.1 }));
  const tour = new Tour(1, stops);
  const actions: string[] = [];
  const startTour = () => tour.start(tour.poseOf(stops[0]!));
  const close = installTourEnd({
    id, tour, count: stops.length, startTour,
    keepCaption: id !== 'palace' && id !== 'nehemiah' && id !== 'herod' && id !== 'ezekiel' && id !== 'new-jerusalem',
    inspectStop(index) { tour.pause(); tour.goTo(index); },
    endTour() { tour.stop(); actions.push('end'); },
  }, gallery);
  tour.onStop = close;
  enter.addEventListener('click', () => actions.push('enter'));
  startTour();
  const dialog = body.children[0]!;
  return { dialog, next, tour, actions, close };
}

test('Next reaches the last stop, then finishes, and walking uses the gate control', () => {
  for (const id of ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'new-jerusalem'] as const) {
    const { dialog, next, tour, actions } = page(id);
    next.click();
    assert.equal(tour.currentIndex, 1);
    assert.equal(dialog.open, false);
    next.click();
    assert.equal(dialog.open, true);
    assert.equal(tour.running || tour.paused, false);
    dialog.children[1]!.click();
    assert.equal(dialog.open, false);
    assert.deepEqual(actions, ['end', 'enter']);
  }
});

test('natural completion, dismiss, Next again, replay and stop changes', () => {
  const { dialog, next, tour, close } = page('ark');
  tour.update(1);
  tour.update(1);
  assert.equal(dialog.open, true);
  dialog.children.at(-1)!.click();
  assert.equal(dialog.open, false);
  next.click();
  assert.equal(dialog.open, true);
  dialog.children[2]!.click();
  assert.equal(dialog.open, false);
  assert.equal(tour.currentIndex, 0);
  assert.equal(tour.running, true);
  tour.update(1);
  tour.update(1);
  tour.goTo(0);
  assert.equal(dialog.open, false);
  next.click();
  next.click();
  close();
  assert.equal(dialog.open, false);
});

test('only shipped games appear, with the camp exclusive to gallery tabernacle', () => {
  for (const gallery of [true, false]) {
    for (const id of ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'new-jerusalem'] as const) {
      const { dialog } = page(id, gallery);
      const expected = ['ark', 'tabernacle', 'temple', 'nehemiah', 'voyage'].includes(id) ? [`/game-${id}.html`] : [];
      if (gallery && id === 'tabernacle') expected.push('/camp.html');
      assert.deepEqual(dialog.children.map(el => el.href).filter(Boolean), expected);
    }
  }
});

test('the open card follows locale changes', async () => {
  const { dialog, next } = page('tabernacle');
  next.click();
  next.click();
  for (const [locale, heading] of [['en', 'You have seen the whole walk'], ['zh-Hans', '看完了全程'], ['ru', 'Вы прошли всю экскурсию']] as const) {
    await setLocale(locale);
    assert.equal(dialog.children[0]!.textContent, heading);
  }
});
