// Convert shipped v2 bakes without re-baking or recompressing their RGB. Safe to run again.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeAtlas, encodeVisibility, opaqueWebp, visibilityName } from './lib/bake-atlas.mjs';

const base = join(dirname(fileURLToPath(import.meta.url)), '../public/walks/bake');
for (const dir of readdirSync(base).sort()) {
  const manifestPath = join(base, dir, 'manifest.json');
  if (!existsSync(manifestPath)) continue;
  const source = readFileSync(manifestPath, 'utf8');
  const manifest = JSON.parse(source);
  const names = readdirSync(join(base, dir)).filter((n) => /^(light(?:-int)?|ground)(-half)?\.webp$/.test(n));
  if (manifest.vis === 'separate') {
    for (const name of names) {
      if (!existsSync(join(base, dir, visibilityName(name)))) throw new Error(`Missing visibility: ${dir}/${name}`);
      const { pixels, depth } = decodeAtlas(join(base, dir, name));
      if (depth === 4) for (let i = 3; i < pixels.length; i += 4) if (pixels[i] !== 255) throw new Error(`Nonopaque converted atlas: ${dir}/${name}`);
    }
    console.log(`${dir}: already separate`);
    continue;
  }
  if (manifest.version !== 2) throw new Error(`Expected v2 bake: ${dir}`);
  // Write all masks first. Only mark the manifest after every paired RGB file is opaque.
  const converted = names.map((name) => {
    const file = join(base, dir, name);
    encodeVisibility(join(base, dir, visibilityName(name)), decodeAtlas(file));
    return [file, opaqueWebp(file)];
  });
  for (const [file, data] of converted) writeFileSync(file, data);
  writeFileSync(manifestPath, source.replace(/\n}(\s*)$/, ',\n "vis": "separate"\n}$1'));
  console.log(`${dir}: split ${names.length} atlases (RGB payload unchanged)`);
}
