#!/usr/bin/env node
// Lab frames, one browser for many:  node scripts/lab-shot.mjs WxH outdir "name|game=temple&at=s2.1" "name2|game=temple&moment=gold&t=.5" ...
// Waits for the 1-minute load average < 12 before launching.
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { webkit } from 'playwright';
const [size, dir, ...frames] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
mkdirSync(dir, { recursive: true });
for (;;) { const l = Number(execFileSync('sysctl', ['-n', 'vm.loadavg'], { encoding: 'utf8' }).replace(/[{}]/g, '').trim().split(/\s+/)[0]); if (l < 12) break; console.log('load', l, 'waiting'); await new Promise(r => setTimeout(r, 20000)); }
const b = await webkit.launch();
for (const f of frames) {
  const [name, qs] = f.split('|'), p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })).newPage();
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto(`${process.env.GAMES_URL ?? 'http://localhost:5191'}/game-lab.html?${qs}`);
  await p.waitForSelector('body[data-ready="1"]', { timeout: 120000 });
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${dir}/${name}.png` }); await p.close();
}
await b.close();
