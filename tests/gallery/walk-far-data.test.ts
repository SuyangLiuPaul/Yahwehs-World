import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { NO_FAR, packFarData, parseFarData } from '../../src/walk/render/far-data.ts';
import { workOutBand } from '../../src/walk/render/farcards.ts';
import { sinaiMassif } from '../../src/walk/terrain/sinai.ts';
import { OPEN_WALKS } from '../../src/gallery/walks.ts';
import { DISTANCE, resolveLook, sunVector } from '../../src/walk/render/looks.ts';

test('the stored hills come back as they were worked out', () => {
  const height = (x: number, z: number) => 120 * Math.sin(x / 300) * Math.cos(z / 260) + 80, A = 60, R = 8, sun = new THREE.Vector3(0.5, 0.3, 0.2).normalize();
  const bands = [[1000, 3200], [430, 1600]].map(([r0, r1]) => ({ r0: r0!, r1: r1!, ...workOutBand({ height }, r0!, r1!, sun, A, R) }));
  const data = parseFarData(packFarData(A, R, bands, { '': [sun.x, sun.y, sun.z] }, { '': bands.map((b) => b.bits) }).buffer as ArrayBuffer);
  bands.forEach((b, i) => {
    const got = data.band(i, sun)!;
    for (let n = 0; n < b.height.length; n++) {
      assert.ok(Math.abs(got.height[n]! - b.height[n]!) < 0.01); assert.ok(Math.abs(got.slope[n]! - b.slope[n]!) < 1e-3); assert.equal(got.lit(n), b.lit(n));
    }
  });
  assert.equal(data.band(0, { x: 1, y: 0, z: 0 }), null, 'another sun has no stored shadows');
});

for (const [file, layout] of [['tabernacle', DISTANCE.phone], ['tabernacle.wide', DISTANCE.desktop]] as const) test(`${file}: the massif's own heights on its tier's own grid, for its own sun`, () => {
  const raw = gunzipSync(readFileSync(`public/walks/far/${file}.bin.gz`)), data = parseFarData(new Uint8Array(raw).buffer as ArrayBuffer), { A, R, bands } = data.header;
  assert.deepEqual([A, R], [layout.angular, layout.radial], 'another grid would be thrown away and worked out again at every visit');
  const sun = sunVector(resolveLook('tabernacle', null));
  bands.forEach(([r0, r1], i) => {
    const band = data.band(i, sun); assert.ok(band, 'the sun has moved: run scripts/far-data.mjs');
    for (let n = 0; n < 200; n++) {
      const a = (n * 577) % A, j = (n * 13) % (R + 1), r = r0! * (r1! / r0!) ** (j / R), t = (a / A) * Math.PI * 2;
      assert.ok(Math.abs(sinaiMassif(Math.sin(t) * r, Math.cos(t) * r) - band!.height[j * (A + 1) + a]!) < 0.05, 'the hills have changed: run scripts/far-data.mjs');
    }
  });
});

test('every walk ships both grids', () => {
  for (const walk of ['tabernacle', 'temple', 'palace', 'ark', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'new-jerusalem']) for (const [end, layout] of [['', DISTANCE.phone], ['.wide', DISTANCE.desktop]] as const) {
    const h = parseFarData(new Uint8Array(gunzipSync(readFileSync(`public/walks/far/${walk}${end}.bin.gz`))).buffer as ArrayBuffer).header;
    assert.deepEqual([h.A, h.R], [layout.angular, layout.radial], walk + end);
  }
});

test('every open walk either ships its hills or never asks for them', () => {
  for (const walk of OPEN_WALKS) assert.notEqual(existsSync(`public/walks/far/${walk}.bin.gz`), NO_FAR.includes(walk), walk);
});
