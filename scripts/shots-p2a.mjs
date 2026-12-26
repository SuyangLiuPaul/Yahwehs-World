#!/usr/bin/env node
// P2a evidence: every ark stage end plus mid-quest frames, 4 languages x {390x844, 844x390 (WebKit iPhone 15), 1440x900 (Chrome)}, plus dark.
// Needs a running dev server (the ?game=capture flag is dev only):  npx vite --port 5190 --strictPort
// GAMES_URL=http://localhost:5190 node scripts/shots-p2a.mjs [--sizes=phone,land,desk] [--langs=en,ru] [--themes=light,dark]
import { mkdirSync } from 'node:fs';
import { chromium, webkit, devices } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
const base = process.env.GAMES_URL ?? 'http://localhost:5190', out = 'handoff/games/shots-p2a';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=')[1].split(',');
const sizes = arg('sizes', 'phone,land,desk'), langs = arg('langs', 'en,zh-Hans,zh-Hant,ru'), themes = arg('themes', 'light,dark');
const ENDS = ['a1.3', 'a2.3', 'a3.2', 'a4.3', 'a5.2', 'a6.4'];
const SIZE = { phone: { w: 390, h: 844, engine: 'webkit' }, land: { w: 844, h: 390, engine: 'webkit' }, desk: { w: 1440, h: 900, engine: 'chrome' } };
mkdirSync(out, { recursive: true });
const errors = [];
for (const size of sizes) for (const theme of themes) {
  // dark is one language per size: the dark theme is a colour change, not a text change.
  const list = theme === 'dark' ? ['en'] : langs;
  for (const lang of list) {
    await gate(`${size} ${theme} ${lang}`);
    const { w, h, engine } = SIZE[size];
    const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
    const device = engine === 'webkit' ? { ...devices['iPhone 15'], viewport: { width: w, height: h }, screen: { width: w, height: h } } : { viewport: { width: w, height: h }, deviceScaleFactor: 1 };
    const ctx = await browser.newContext({ ...device, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${size} ${lang}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${size} ${lang}: ${m.text()}`); });
    await page.addInitScript(({ lang, theme }) => { localStorage.setItem('ydh.locale', lang); localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: theme === 'dark' ? 'dark' : 'light' })); }, { lang, theme });
    const open = async url => { await page.goto(`${base}/game-ark.html?game=capture&${url}`); await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 }); await page.waitForTimeout(1200); };
    const name = tag => `${out}/ark-${tag}-${lang}-${theme}-${w}x${h}.png`;
    for (const q of ENDS) { await open(`quest=${q}&end=1`); await page.screenshot({ path: name(`end-${q}`) }); }
    // mid-quest: a1.2 after the first take has flown and the part has grown; a4.2 at its start (animals in view)
    await open('quest=a1.2');
    await page.locator('.take').first().tap();
    await page.waitForTimeout(2200);
    await page.screenshot({ path: name('mid-a1.2') });
    if (lang === 'en' && theme === 'light') { await open('quest=a1.2&motion=full'); await page.locator('.take').first().tap(); await page.waitForTimeout(300); await page.screenshot({ path: name('flight-a1.2') }); }
    await open('quest=a4.2'); await page.screenshot({ path: name('mid-a4.2') });
    await open('quest=finish'); await page.screenshot({ path: name('finish') });
    await ctx.close(); await browser.close();
  }
}
console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'no console errors');
