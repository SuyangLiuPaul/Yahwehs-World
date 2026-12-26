// Dev aid: print a walk page's console warnings/errors. node scripts/walk-console.mjs URL [ms]
import { chromium } from 'playwright';
const url = process.argv[2];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
const msgs = [];
p.on('console', (m) => { if (m.type() !== 'log' && m.type() !== 'debug') msgs.push(m.type() + ': ' + m.text().slice(0, 1500)); });
p.on('pageerror', (e) => msgs.push('pageerror: ' + e.message));
await p.goto(url, { timeout: 120000 });
await p.waitForTimeout(Number(process.argv[3] || 12000));
console.log(msgs.slice(0, 12).join('\n---\n'));
await b.close();
