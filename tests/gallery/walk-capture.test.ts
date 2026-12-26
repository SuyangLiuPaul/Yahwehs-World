// Capture mode (src/walk/capture.ts) is for the store screenshots only: off by default, never linked from the interface.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAPTURE, captureStop } from '../../src/walk/capture.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('capture mode is off without ?capture=1', () => {
  assert.equal(CAPTURE, false);
});

test('a walk keeps its interface active until a capture stop has been validated', async () => {
  const url = new URL('../../src/walk/capture.ts', import.meta.url);
  url.search = '?test=mount';
  let activated = 0;
  const locationBefore = Object.getOwnPropertyDescriptor(globalThis, 'location');
  const documentBefore = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const eventsBefore = Object.getOwnPropertyDescriptor(globalThis, 'addEventListener');
  try {
    Object.defineProperty(globalThis, 'location', { configurable: true, value: { search: '?capture=1&stop=1.5' } });
    Object.defineProperty(globalThis, 'document', { configurable: true, value: {
      documentElement: { classList: { add() { activated++; } } },
      createElement: () => ({}), head: { appendChild() {} }, body: { dataset: {} },
    } });
    Object.defineProperty(globalThis, 'addEventListener', { configurable: true, value: () => {} });
    const capture = await import(url.href) as typeof import('../../src/walk/capture.ts');
    capture.installCapture({ stops: [] } as Parameters<typeof capture.installCapture>[0]);
    assert.equal(activated, 0);
  } finally {
    for (const [key, before] of [['location', locationBefore], ['document', documentBefore], ['addEventListener', eventsBefore]] as const) {
      if (before) Object.defineProperty(globalThis, key, before);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});

test('a cam override replaces only the fields it gives', () => {
  const stop = { x: 1, z: 2, y: 3, at: { x: 4, z: 5 }, atY: 6, travel: 1, dwell: 1, en: 'a — b', zh: 'a — b', ref: '' };
  assert.equal(captureStop(stop, null), stop);
  assert.deepEqual(captureStop(stop, '10,,12,,15,'), { ...stop, x: 10, y: 12, at: { x: 4, z: 15 } });
  assert.throws(() => captureStop(stop, 'x,1'));
});

test('nothing the app ships links to capture mode', () => {
  const hits: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(ts|html|css|json|mjs)$/.test(name) || p.endsWith(join('walk', 'capture.ts'))) continue;
      if (/capture=1|[?&]capture\b/.test(readFileSync(p, 'utf8'))) hits.push(p.slice(root.length));
    }
  };
  walk(join(root, 'src'));
  for (const f of readdirSync(root).filter((f) => f.endsWith('.html'))) if (/capture=1|[?&]capture\b/.test(readFileSync(join(root, f), 'utf8'))) hits.push(f);
  assert.deepEqual(hits, []);
});

test('incense phase pins both A/B exposures and ignores elapsed time only when specified', async()=>{
  const {incensePhase}=await import('../../src/walk/capture.ts');
  const q=new URLSearchParams('wisp=2');
  assert.deepEqual([incensePhase(10,q),incensePhase(100,q),incensePhase(3)],[2,2,3]);
});

test('the debug ID pass paints the two cherubim 200 and 255, left to right, and everything else black', async () => {
  const THREE = await import('three');
  const { idPass } = await import('../../src/walk/capture.ts');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, .5, .1, 100);
  camera.position.set(0, 0, 5); camera.updateMatrixWorld(true);
  const mesh = (x: number, cherub?: string) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xff00ff, side: THREE.DoubleSide }));
    m.position.x = x; if (cherub) m.userData.cherub = cherub; scene.add(m); return m;
  };
  const right = mesh(1, 'standing'), wall = mesh(0), left = mesh(-1, 'standing');
  const points = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial()); scene.add(points);
  assert.equal(idPass(scene, camera), 2);
  const grey = (m: THREE.Mesh) => Math.round((m.material as THREE.MeshBasicMaterial).color.r * 255);
  assert.deepEqual([grey(left), grey(right), grey(wall)], [200, 255, 0]);
  assert.ok([left, right, wall].every(m => (m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial && (m.material as THREE.Material).side === THREE.DoubleSide));
  assert.equal(points.visible, false);
});

test('a capture holds its pose and field of view for the life of the page, not for 30 frames', () => {
  const src = readFileSync(join(root, 'src/walk/capture.ts'), 'utf8');
  assert.match(src, /const tick = \(\) => \{ hold\(\);[^}]*requestAnimationFrame\(tick\); \}/);
  assert.doesNotMatch(src, /\+\+n < 30/);
});
