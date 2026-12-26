// libwebp decodes raw channels without a browser's alpha premultiplication.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';

export function decodeAtlas(file) {
  const pam = execFileSync('dwebp', ['-quiet', file, '-pam', '-o', '-'], { maxBuffer: 160 * 1024 * 1024 });
  const end = pam.indexOf('ENDHDR\n') + 7;
  const header = pam.subarray(0, end).toString();
  const width = Number(/WIDTH (\d+)/.exec(header)?.[1]);
  const height = Number(/HEIGHT (\d+)/.exec(header)?.[1]);
  const depth = Number(/DEPTH (\d+)/.exec(header)?.[1]);
  if (!width || !height || ![3, 4].includes(depth) || pam.length - end !== width * height * depth) throw new Error(`Invalid PAM: ${file}`);
  return { width, height, depth, pixels: pam.subarray(end) };
}

export function visibilityName(name) {
  return name.replace(/^light/, 'vis').replace(/^ground(?=-half\.|\.)/, 'ground-vis');
}

export function encodeVisibility(file, { width, height, depth, pixels }) {
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) rgb.fill(depth === 4 ? pixels[i * depth + 3] : 255, i * 3, i * 3 + 3);
  // Through a file, not stdin: a 4096² PPM piped into cwebp deadlocked for hours (ark, 2026-11-26).
  const tmp = `${file}.tmp.ppm`;
  writeFileSync(tmp, Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`), rgb]));
  try { execFileSync('cwebp', ['-quiet', '-lossless', '-m', '6', tmp, '-o', file], { stdio: ['ignore', 'ignore', 'inherit'], timeout: 30 * 60 * 1000 }); }
  finally { unlinkSync(tmp); }
}

/** Keep the q95/sharp_yuv VP8 payload byte-for-byte: no RGB recompression generation at all. */
export function opaqueWebp(file) {
  const src = readFileSync(file);
  if (src.toString('ascii', 0, 4) !== 'RIFF' || src.toString('ascii', 8, 12) !== 'WEBP') throw new Error(`Not WebP: ${file}`);
  const chunks = [];
  let vp8 = false;
  for (let i = 12; i < src.length;) {
    const id = src.toString('ascii', i, i + 4), len = src.readUInt32LE(i + 4);
    const chunk = Buffer.from(src.subarray(i, i + 8 + len + (len & 1)));
    if (id === 'VP8 ') vp8 = true;
    if (id === 'VP8X') chunk[8] &= ~0x10; // alpha feature flag
    if (id !== 'ALPH') chunks.push(chunk);
    i += 8 + len + (len & 1);
  }
  if (!vp8) throw new Error(`Expected a lossy VP8 light atlas: ${file}`);
  const out = Buffer.concat([Buffer.from(src.subarray(0, 12)), ...chunks]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}
