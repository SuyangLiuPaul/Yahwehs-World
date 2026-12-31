import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

// A touch on the scene used to end the tour and, from an overhead stop, set the visitor back at the start.
const listeners = new Map<string, ((e: any) => void)[]>();
const dom = { addEventListener: (k: string, f: any) => { listeners.set(k, [...(listeners.get(k) ?? []), f]); }, setPointerCapture() {} };
const toggle = { click: () => {} };
Object.assign(document, { addEventListener() {}, getElementById: () => toggle });
Object.assign(globalThis, { addEventListener() {}, innerWidth: 393 });
const { Walker } = await import('../../src/walk/controls.ts');
const { installTakeover } = await import('../../src/walk/takeover.ts');
const { Tour, TOUR } = await import('../../src/walk/tour.ts');
const C = .445;

function setup(canStand: boolean) {
  listeners.clear();
  const walker = new Walker(new THREE.PerspectiveCamera(), dom as any, []), tour = new Tour(C, TOUR), ended: number[] = [];
  toggle.click = () => tour.pause();
  installTakeover({ walker, tour, stops: TOUR, canStand: () => canStand, endTour: () => { ended.push(1); tour.stop(); } });
  tour.start({ x: 0, z: 0, yaw: 0, pitch: 0 });
  for (let i = 0; i < 20; i++) { const p = tour.update(.1); if (p) walker.setPose(p); }
  const touch = (type: string, x: number, at: number) => { for (const f of listeners.get(type) ?? []) f({ type, timeStamp: at, changedTouches: [{ identifier: 1, clientX: x, clientY: 400 }], preventDefault() {} }); };
  return { walker, tour, ended, touch };
}

test('a tap pauses the tour where the camera is, and Resume goes on', () => {
  const { walker, tour, ended, touch } = setup(true);
  const before = walker.position.clone();
  touch('touchstart', 300, 0); touch('touchend', 300, 100);
  assert.equal(tour.paused, true);
  assert.equal(ended.length, 0);
  const held = tour.update(.1)!;
  assert.ok(Math.hypot(held.x - before.x, held.z - before.z) < 1e-6, 'the camera has not moved');
  tour.resume();
  assert.equal(tour.running, true);
});

test('a drag hands over where one can stand, and only pauses where one cannot', () => {
  for (const canStand of [true, false]) {
    const { tour, ended, touch } = setup(canStand);
    touch('touchstart', 300, 0); touch('touchmove', 340, 50); touch('touchend', 340, 100);
    assert.equal(ended.length, canStand ? 1 : 0);
    assert.equal(tour.paused, !canStand);
  }
});
