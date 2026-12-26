// Dev aid: screenshot one tour stop after running a page expression. node scripts/walk-probe.mjs URL HANDLE STOP OUT.png 'expr'
import { chromium } from 'playwright';
const [url, handle, stop, out, expr] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(url, { timeout: 240000 });
await p.waitForFunction((h) => window[h] && window.__stage, handle, { timeout: 240000 });
await p.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage.ready]), handle);
await p.addStyleTag({ content: '*{visibility:hidden!important} #stage{visibility:visible!important}' });
await p.evaluate(({ h, s }) => { window[h].inspectStop(+s); }, { h: handle, s: stop });
if (expr) console.log(JSON.stringify(await p.evaluate(expr)));
await p.evaluate(() => window.__stage.shotAt(2));
await p.waitForTimeout(600);
await p.screenshot({ path: out });
await b.close();
