// Dev aid: evaluate an expression in a walk page once its stage is ready. node scripts/walk-eval.mjs URL 'expr'
import { chromium } from 'playwright';
const [url, expr] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
p.on('pageerror', (e) => console.error('pageerror', e.message));
await p.goto(url, { timeout: 120000 });
await p.waitForFunction(() => window.__stage && window.__stage.ready, null, { timeout: 120000 });
await p.evaluate(() => window.__stage.ready);
console.log(JSON.stringify(await p.evaluate(expr), null, 1));
await b.close();
