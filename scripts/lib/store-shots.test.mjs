import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICES, checkPngSize, shotPath } from './store-shots.mjs';

function header(width, height) {
  const buffer = Buffer.alloc(24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(buffer);
  buffer.writeUInt32BE(13, 8); buffer.write('IHDR', 12);
  buffer.writeUInt32BE(width, 16); buffer.writeUInt32BE(height, 20);
  return buffer;
}
test('device dimensions match viewport and scale', () => {
  for (const d of Object.values(DEVICES)) {
    assert.equal(d.viewport.width * d.deviceScaleFactor, d.width);
    assert.equal(d.viewport.height * d.deviceScaleFactor, d.height);
  }
  assert.deepEqual(Object.values(DEVICES).map(({ width, height }) => [width, height]), [[1320, 2868], [2064, 2752], [2880, 1800]]);
});
test('PNG header validates signature, IHDR and dimensions', () => {
  assert.doesNotThrow(() => checkPngSize(header(1320, 2868), 1320, 2868));
  assert.throws(() => checkPngSize(header(1320, 2868), 2880, 1800), /expected 2880x1800/);
  assert.throws(() => checkPngSize(Buffer.alloc(24), 1, 1), /Invalid PNG/);
  assert.throws(() => checkPngSize(header(1, 1).subarray(0, 23), 1, 1), /Invalid PNG/);
  const invalid = header(1, 1); invalid.write('IDAT', 12);
  assert.throws(() => checkPngSize(invalid, 1, 1), /Invalid PNG/);
});
test('path keeps canonical numbering', () => {
  assert.equal(shotPath('zh-Hant', 'ipad', 3, 'picture'), 'store-shots/zh-Hant/ipad/03-picture.png');
});
test('capture URLs and clean scroll breaks', async () => {
  const { captureUrl, cleanScroll } = await import('./store-shots.mjs');
  assert.equal(captureUrl('/temple.html', { stop: 6 }), '/temple.html?capture=1&stop=6');
  assert.equal(captureUrl('/temple.html', { stop: 6, cam: '1,,2', fov: 55 }), '/temple.html?capture=1&stop=6&cam=1,,2&fov=55');
  assert.throws(() => captureUrl('/ark.html', {}), /stop index/);
  // atoms at 0-100, 120-300, 320-500; a 200 px window with a 10 px bar at its foot
  const atoms = [[0, 100], [120, 300], [320, 500]];
  const s = cleanScroll(atoms, { from: 0, max: 400, height: 200, bottom: 10 });
  assert.ok(s >= 0 && !atoms.some(([a, b]) => (a < s && b > s) || (a < s + 190 && b > s + 190)), `clean at ${s}`);
  assert.equal(cleanScroll(atoms, { from: 0, max: 400, height: 120 }), 0);
  assert.equal(cleanScroll([[0, 1000]], { from: 0, max: 400, height: 200 }), -1);
  // a picture may slide under the top bar: only the bottom line has to fall between atoms
  assert.equal(cleanScroll([[0, 300], [300, 340]], { from: 0, max: 400, height: 320, topAtoms: [] }), 20);
});
test('argument parsing rejects unknown, valueless and duplicate flags', async () => {
  const { parseArgs, select, LANGS } = await import('./store-shots.mjs');
  assert.deepEqual(parseArgs(['--langs', 'en,ru', '--devices', 'mac']), { langs: 'en,ru', devices: 'mac' });
  assert.throws(() => parseArgs(['--lang', 'en']), /Invalid argument/);
  assert.throws(() => parseArgs(['--langs']), /Missing value/);
  assert.throws(() => parseArgs(['--langs', '--devices', 'mac']), /Missing value/);
  assert.throws(() => parseArgs(['--langs', 'en', '--langs', 'ru']), /Duplicate/);
  assert.deepEqual(select(undefined, LANGS, 'languages'), LANGS);
  assert.throws(() => select('en,en', LANGS, 'languages'), /Invalid languages/);
  assert.throws(() => select('en,', LANGS, 'languages'), /Invalid languages/);
});
