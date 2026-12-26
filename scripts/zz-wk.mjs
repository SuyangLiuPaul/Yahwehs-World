import { webkit } from 'playwright';
const [walk, stops, tag='wk', extra=''] = process.argv.slice(2);
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs=[]; p.on('pageerror', e=>errs.push(String(e).slice(0,120)));
for (const s of stops.split(',')) {
  await p.goto(`http://localhost:8793/${walk}.html?capture=1&stop=${s}${extra}`);
  await p.waitForSelector('body[data-capture=settled]', { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(3000);
  const lm = await p.evaluate(() => document.body.dataset.lightmap ?? '(unset)');
  await p.screenshot({ path: `/tmp/wk-${walk}-${s}-${tag}.png` });
  console.log(walk, s, 'lightmap=', lm, errs.slice(0,2));
}
await b.close();
