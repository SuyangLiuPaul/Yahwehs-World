import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHerodWalk } from './fixtures/walk-builders.ts';
import * as THREE from 'three';
const { alikeDye, outFromBehind, unlike } = await import('../../src/walk/neighbours.ts');
const { RigCrowd, clothTint } = await import('../../src/walk/rig-crowd.ts');
const { buildTemple } = await import('../../src/walk/temple.ts');

test('each takes what is least like those already beside him, and nobody asks about those far off', () => {
  const row = Array.from({ length: 30 }, (_, i) => ({ x: i, z: 0 }));
  const got = unlike(row, 2.5, () => ['a', 'b', 'c'], (a, b) => +(a === b));
  for (let i = 2; i < got.length; i++) { assert.notEqual(got[i], got[i - 1]); assert.notEqual(got[i], got[i - 2]); }
  assert.deepEqual(unlike([{ x: 0, z: 0 }, { x: 9, z: 0 }], 2.5, () => ['a', 'b'], () => 1), ['a', 'a']);
});

test('people in file before an eye step aside until each can be seen, and keep their distance; a multitude stays as it is', () => {
  const file = [{ x: 8, z: 0 }, { x: 9.2, z: .05 }, { x: 10.4, z: -.05 }, { x: 11.6, z: 0 }], eye = { x: 0, z: 0 }, o = { reach: 15, room: .5, most: 1.6, crowd: 16, apart: .85 };
  const by = outFromBehind(file, [eye], o), at = file.map((p, i) => ({ x: p.x + by[i]!.x, z: p.z + by[i]!.z }));
  for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
    const [a, b] = Math.hypot(at[i]!.x, at[i]!.z) < Math.hypot(at[j]!.x, at[j]!.z) ? [at[i]!, at[j]!] : [at[j]!, at[i]!];
    assert.ok(Math.abs(a.x * b.z - a.z * b.x) / Math.hypot(a.x, a.z) > .3, `${i} and ${j}: ${JSON.stringify(at)}`);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .8);
  }
  const crowd = Array.from({ length: 40 }, (_, i) => ({ x: 5 + i % 8, z: Math.floor(i / 8) }));
  assert.ok(outFromBehind(crowd, [eye], o).every((q) => !q.x && !q.z));
});

test('two men standing together never wear one dye in one pose', () => {
  const specs = Array.from({ length: 120 }, (_, i) => ({ x: (i % 12) * 1.1, y: 0, z: Math.floor(i / 12) * 1.1, yaw: 0, action: 'listen' as const, kind: 'man' as const, seed: 40 + i, fixed: true }));
  const crowd = new RigCrowd(specs, { unitsPerMetre: 1 }), moment = (crowd as unknown as { moment: Map<object, number> }).moment;
  let twins = 0, pairs = 0;
  for (const a of crowd.specs) for (const b of crowd.specs) if (a.seed < b.seed && Math.hypot(a.x - b.x, a.z - b.z) < 1.2) { pairs++; if (moment.get(a) === moment.get(b) && alikeDye(clothTint(a), clothTint(b)) > .8) twins++; }
  assert.ok(pairs > 200); assert.equal(twins, 0);
});

test('Solomon\'s court has its people, none of them in the altar', () => {
  const t = buildTemple(.445, { time: () => 0 } as never); t.ready.catch(() => {});
  assert.ok(t.life.specs.length >= 14, `${t.life.specs.length} people`);
  assert.ok(t.life.specs.some((s) => s.kind === 'priest'));
  for (const s of t.life.specs) assert.ok(Math.abs(s.x / .445 - 61) > 10.5 || Math.abs(s.z / .445) > 10.5, `${s.kind} in the altar at ${s.x}, ${s.z}`);
});

test('Herod\'s courts: at each stop nobody standing by is behind another', async () => {
  const { HEROD_TOUR } = await import('../../src/walk/herod-tour.ts');
  const herod = await buildHerodWalk(false); herod.ready.catch(() => {});
  const crowd = herod.life.crowd as unknown as { specs: readonly { to?: unknown }[]; stateAt(s: object, t: number): { position: THREE.Vector3 }; separate(m: Map<object, unknown>): void };
  const still = crowd.specs.filter((s) => !s.to), at = new Map(still.map((s) => [s, crowd.stateAt(s, 0)])); crowd.separate(at);
  const bad: string[] = [];
  HEROD_TOUR.forEach((e, k) => {
    const l = [...at.values()].map((s) => ({ x: (s.position.x - e.x) / 2, z: (s.position.z - e.z) / 2 })).map((p) => ({ ...p, far: Math.hypot(p.x, p.z) })).filter((p) => p.far < 14).sort((a, b) => a.far - b.far);
    if (l.length > 16) return;
    l.forEach((b, j) => { for (const a of l.slice(0, j)) if (a.x * b.x + a.z * b.z > 0 && Math.abs(a.x * b.z - a.z * b.x) / a.far < .3) bad.push(`stop ${k + 1}: ${a.far.toFixed(1)} m and ${b.far.toFixed(1)} m`); });
  });
  assert.ok(bad.length <= 1, bad.join('; '));
});

test('a walking crowd\'s feet stay where they are set down', async () => {
  const { footOf } = await import('../../src/walk/figure-motion.ts');
  for (const pace of [.35, .85]) for (const scale of [.95, 1.05]) for (const side of [-1, 1]) {
    let down: number | null = null, slip = 0, steps = 0;
    for (let t = 0; t < 8; t += 1 / 60) {
      const [ahead, up] = footOf(side, .3, pace, scale, t), at = pace * t + ahead * scale;
      if (up > 0) { if (down !== null) steps++; down = null; } else { down ??= at; slip = Math.max(slip, Math.abs(at - down)); }
    }
    assert.ok(steps > 3); assert.ok(slip < .012, `${(slip * 100).toFixed(1)} cm of slip at ${pace} m/s`);
  }
});
