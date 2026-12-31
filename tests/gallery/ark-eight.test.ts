import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';
const { ARK_TOUR } = await import('../../src/walk/ark-tour.ts');
const { settledCamera } = await import('../../src/walk/tour-framing.ts');
const { ARK_STANDING, PATROLS } = await import('../../src/walk/walkers-data.ts');
const C = .445, FLOOR = 10.5 * C, STOP = ARK_TOUR.findIndex(s => s.en.startsWith('Eight people'));

/** The place `u` (0..1) of the way round a loop. */
function along(loop: readonly (readonly [number, number])[], u: number): [number, number] {
  const len = loop.map((p, i) => { const q = loop[(i + 1) % loop.length]!; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  let d = u * len.reduce((a, b) => a + b, 0), i = 0;
  while (d > len[i]!) d -= len[i++]!;
  const p = loop[i]!, q = loop[(i + 1) % loop.length]!, t = d / len[i]!;
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}

// Gen 7:13. The caption says eight; a visitor counts them. Two used to stand behind two others, whichever way the four walkers were on their rounds.
for (const [name, aspect] of [['phone', 375 / 667], ['tall phone', 390 / 844], ['desktop', 1280 / 800]] as const) test(`ark: all eight people can be counted at their stop (${name})`, () => {
  const camera = settledCamera('ark', STOP, ARK_TOUR[STOP]!, aspect, C); camera.updateMatrixWorld(true);
  const eye = camera.position, patrols = PATROLS.ark!;
  assert.equal(patrols.length + ARK_STANDING.length, 8);
  const hidden = new Map<string, number>(); let bad = 0, off = 0, runs = 0;
  for (let k = 0; k < 4000; k++) {
    const people = [...ARK_STANDING.map(([x, z, n]) => ({ n: n as string, x, z })), ...patrols.map((p, i) => { const [x, z] = along(p.loop, (k * [.6180339, .7548777, .5698403, .4142136][i]!) % 1); return { n: p.id, x, z }; })]
      .map(p => { const at = new THREE.Vector3(p.x * C, FLOOR + 1.6, p.z * C); return { ...p, at, far: Math.hypot(at.x - eye.x, at.z - eye.z), bearing: Math.atan2(at.z - eye.z, at.x - eye.x), lift: Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)), ndc: at.clone().project(camera) }; })
      .sort((a, b) => a.far - b.far);
    runs++;
    let hides = false;
    for (const [j, b] of people.entries()) {
      if (Math.abs(b.ndc.x) > .97) { off++; hidden.set(b.n + ' off', (hidden.get(b.n + ' off') ?? 0) + 1); }
      // his face is lost when it falls behind the shoulders or the head of someone nearer
      for (const a of people.slice(0, j)) {
        const crown = Math.atan2(a.at.y + .1 - eye.y, a.far), chin = Math.atan2(a.at.y - .15 - eye.y, a.far), side = Math.abs(a.bearing - b.bearing);
        if (side < .1 / a.far + .02 / b.far && b.lift < crown || side < .24 / a.far && b.lift < chin) { hides = true; const key = `${b.n} behind ${a.n}`; hidden.set(key, (hidden.get(key) ?? 0) + 1); }
      }
    }
    bad += +hides;
  }
  const say = JSON.stringify(Object.fromEntries([...hidden].map(([k, v]) => [k, +(v / runs).toFixed(3)])));
  assert.equal(off, 0, `outside the picture: ${say}`);
  assert.ok(bad / runs < .1, `someone is hidden ${(100 * bad / runs).toFixed(0)}% of the time: ${say}`);
});
