#!/usr/bin/env node
// One lab frame:  node scripts/lab-shot.mjs "game=tabernacle&moment=court&t=.2&st=64&sb=12" out.png [WxH]
import { webkit } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
const [qs, out, size = '375x812'] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
await gate('lab-shot');
const b = await webkit.launch(), p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })).newPage();
p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto(`${process.env.GAMES_URL ?? 'http://localhost:5191'}/game-lab.html?${qs}`);
await p.waitForSelector('body[data-ready="1"]', { timeout: 120000 });
await p.waitForTimeout(500);
await p.screenshot({ path: out }); await b.close();
