#!/usr/bin/env node
// P0 evidence: ark stage A1 in 4 languages x {390x844, 1440x900}, against a running `vite` dev server (the ?game=capture flag is dev only).
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:5173', out = 'handoff/games/shots-p0';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
try {
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const lang of ['en', 'zh-Hans', 'zh-Hant', 'ru']) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(`${lang} ${w}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${lang} ${w}: ${m.text()}`); });
    await page.addInitScript(l => { localStorage.setItem('ydh.locale', l); }, lang);
    for (const quest of ['a1.1', 'a1.2', 'a1.3', 'finish']) {
      await page.goto(`${base}/game-ark.html?game=capture&quest=${quest}`);
      await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 90000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${out}/ark-${quest}-${lang}-${w}x${h}.png` });
    }
    await page.close();
  }
  // Real Take -> Build -> Reveal run (no capture flag), phone + desktop.
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', e => errors.push(`play ${w}: ${e.message}`));
    await page.addInitScript(() => { if (!sessionStorage.getItem('x')) { localStorage.clear(); sessionStorage.setItem('x', '1'); localStorage.setItem('ydh.locale', 'en'); } });
    await page.goto(`${base}/game-ark.html`);
    await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 90000 });
    await page.waitForTimeout(1500);
    await page.locator('.game-title button').first().click();
    const q = () => page.evaluate(() => window.__gameMetrics?.quest + '/' + window.__gameMetrics?.phase);
    for (const step of ['a1.1', 'a1.2', 'a1.3']) {
      await page.waitForTimeout(300);
      const tokens = page.locator('.take-token');
      for (let i = 0; i < await tokens.count(); i++) { await tokens.nth(i).click(); await page.waitForTimeout(700); }
      await page.screenshot({ path: `${out}/play-${step}-taken-${w}x${h}.png` });
      await page.locator('.game-actions .primary').click();
      await page.waitForTimeout(step === 'a1.3' ? 1200 : 600);
      console.log(w, step, '->', await q());
    }
    await page.screenshot({ path: `${out}/play-reveal-mid-${w}x${h}.png` });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${out}/play-reveal-end-${w}x${h}.png` });
    await page.close();
  }
} finally { await browser.close(); }
console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'no console errors');
