import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { decodeAtlas, visibilityName } from '../../scripts/lib/bake-atlas.mjs';

const base = fileURLToPath(new URL('../../public/walks/bake/', import.meta.url));
test('every shipped light/ground atlas is opaque, with paired opaque greyscale visibility', () => {
  let files = 0, texels = 0, nonopaque = 0, hiddenRGB = 0;
  const bad: string[] = [];
  for (const dir of readdirSync(base).sort()) {
    const man = JSON.parse(readFileSync(join(base, dir, 'manifest.json'), 'utf8'));
    for (const name of readdirSync(join(base, dir)).filter((n) => /^(light(?:-int)?|ground)(-half)?\.webp$/.test(n))) {
      const image = decodeAtlas(join(base, dir, name));
      files++; texels += image.width * image.height;
      let count = 0;
      for (let i = 0; i < image.pixels.length; i += image.depth) {
        if (image.depth === 4 && image.pixels[i + 3] !== 255) {
          count++; nonopaque++;
          if (image.pixels[i] || image.pixels[i + 1] || image.pixels[i + 2]) hiddenRGB++;
        }
      }
      if (count) bad.push(`${dir}/${name}: ${count}`);
      if (man.vis !== 'separate') { bad.push(`${dir}: no separate visibility flag`); continue; }
      const vis = join(base, dir, visibilityName(name));
      assert.ok(existsSync(vis), vis);
      const mask = decodeAtlas(vis);
      assert.equal(mask.width, image.width); assert.equal(mask.height, image.height);
      for (let i = 0; i < mask.pixels.length; i += mask.depth) {
        assert.ok(mask.pixels[i] === mask.pixels[i + 1] && mask.pixels[i] === mask.pixels[i + 2], `${vis}: grey`);
        if (mask.depth === 4) assert.equal(mask.pixels[i + 3], 255, `${vis}: opaque`);
      }
    }
  }
  console.log(JSON.stringify({ files, texels, nonopaque, hiddenRGB }));
  assert.ok(files > 0);
  assert.equal(bad.length, 0, bad.join('\n'));
});
