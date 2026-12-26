import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

for (const dir of (process.env.CAPTURE_BUILDS ?? 'dist').split(',')) {
  test('only explicit screenshot builds may suppress navigation or capture input in ' + dir, {
    skip: !process.env.CAPTURE_BUILDS && !existsSync(dir) && 'Build the web pages first',
  }, () => {
    const shots = dir === process.env.SCREENSHOT_BUILD;
    const html = readFileSync(join(dir, 'ark.html'), 'utf8');
    assert.equal(/\.get\(['"]capture['"]\)/.test(html), shots);
    const assets = join(dir, 'assets');
    const capture = readdirSync(assets).filter(f => f.endsWith('.js')).some(f =>
      readFileSync(join(assets, f), 'utf8').includes('bad-camera'));
    assert.equal(capture, shots);
  });
}
