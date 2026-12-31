import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { prepareGuide } from '../../src/walk/guide-loader.ts';
import { optionalPart } from '../../src/walk/late.ts';
import { TourPlayer } from '../../src/walk/tour-player.ts';
import { pick, things, type Thing } from '../../src/walk/ui/ask.ts';

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

test('a delayed guide uses the tapped view, keeps input order and ignores cancelled gestures', async () => {
  const gate = Promise.withResolvers<void>();
  const download = Promise.withResolvers<any>();
  const next = new EventTarget();
  const canvas = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 600 }),
  });
  Object.assign(globalThis, { document: { body: { dataset: {} },
    getElementById: (id: string) => id === 'tour-next' ? next : null } });
  const rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(50, 2/3);
  rig.add(camera);
  rig.position.set(12, 2, 0);
  rig.rotation.y = Math.PI / 2;
  const events: string[] = [];
  let loads = 0;
  const guide = prepareGuide({
    stage: { camera, firstPicture: gate.promise, renderer: { domElement: canvas } } as any,
    walk: 'tabernacle', cubit: () => 1, colliders: () => [],
    stops: [{ x: 12, z: 0, at: { x: 0, z: 0 }, travel: 0, dwell: 1, en: 'Gate', zh: '', ref: '' }],
  }, () => { loads++; return download.promise; });
  guide.connect(() => events.push('connected'));
  guide.run(() => events.push('cancelled'));
  guide.cancel();
  guide.run(() => events.push('tour'));
  await flush();
  assert.equal(loads, 0);
  gate.resolve();
  await flush();
  const pointer = (type: string, x = 200) => canvas.dispatchEvent(Object.assign(new Event(type),
    { clientX: x, clientY: 300, pointerId: 1 }));
  pointer('pointerdown'); pointer('pointercancel'); pointer('pointerup');
  pointer('pointerdown'); pointer('pointerup', 220);
  pointer('pointerdown');
  rig.position.x = 100;
  pointer('pointerup');
  guide.run(() => events.push('next'));
  assert.equal(loads, 1);
  assert.deepEqual(events, []);
  download.resolve({ TourPlayer, pick, things, installAsk: () => (thing: Thing | null) => events.push(thing?.stop.en ?? 'miss') });
  await flush();
  assert.deepEqual(events, ['connected', 'tour', 'Gate', 'next']);
  guide.run(() => events.push('live'));
  assert.equal(events.at(-1), 'live');
});

test('optional parts retry once, recover on reconnect and install exactly once', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const network = new EventTarget();
  Object.assign(globalThis, { addEventListener: network.addEventListener.bind(network),
    removeEventListener: network.removeEventListener.bind(network) });
  const attempts: number[] = [], installed: number[] = [];
  const request = optionalPart(async n => {
    attempts.push(n);
    if (n < 2) throw Error('offline');
    return n;
  }, n => installed.push(n));
  request(); request();
  await flush();
  t.mock.timers.tick(500);
  await flush();
  t.mock.timers.tick(60_000);
  assert.deepEqual(attempts, [0, 1]);
  network.dispatchEvent(new Event('online'));
  await flush();
  request(); network.dispatchEvent(new Event('online'));
  await flush();
  assert.deepEqual(attempts, [0, 1, 2]);
  assert.deepEqual(installed, [2]);
});
