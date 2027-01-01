#!/usr/bin/env node
// Writes tools/font-first.json: the Chinese characters that stand on the opening screen of every walk, game and the camp
// board (`first`), and those an English home page shows (`names`: the product's own names and the edition names).
// tools/cut-first.py cuts small opening faces by these lists, so those pages fetch some tens of KB before their words are
// right, not a megabyte or two. A character that is not listed comes from the whole face: a stale list costs speed, never a glyph.
//   VITE_SURFACE=gallery npm run build && node tools/font-first.mjs && python3 -I tools/cut-first.py
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serveDist } from '../scripts/lib/dist-server.mjs';
import { OPEN_GAMES as GAMES } from '../src/gallery/games.ts';
import { OPEN_WALKS as WALKS } from '../src/gallery/walks.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OPENINGS = [...WALKS.map((w) => `/${w}.html`), ...GAMES.map((g) => `/game-${g}.html`), '/camp.html'];

const srv = await serveDist(join(ROOT, 'dist'));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
/** The CJK characters a page lays out while it opens, by the face that draws them. */
async function read(path, locale, phone = true) {
  const ctx = await browser.newContext({ viewport: phone ? { width: 375, height: 667 } : { width: 1280, height: 800 }, locale, serviceWorkers: 'block', isMobile: phone, hasTouch: phone });
  const page = await ctx.newPage();
  // Everything that is ever laid out, not only what stands at the end: a Traditional page draws some of its words in
  // Simplified for a moment before they are converted, and the Traditional face is asked for those characters too.
  await page.addInitScript(() => {
    window.__seen = { 'sc-sans': new Set(), 'sc-serif': new Set(), 'tc-sans': new Set(), 'tc-serif': new Set() };
    new MutationObserver(() => {
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const found = node.data.match(/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/gu);
        if (!found || !node.parentElement?.checkVisibility()) continue;
        const family = getComputedStyle(node.parentElement).fontFamily;
        const at = (name) => { const i = family.indexOf(name); return i < 0 ? Infinity : i; };
        // by the face the stack names first, whatever the reader's language: a few Simplified blocks stand on Traditional pages
        const set = window.__seen[`${Math.min(at('Noto Sans TC'), at('Noto Serif TC')) < Math.min(at('Noto Sans SC'), at('Noto Serif SC')) ? 'tc' : 'sc'}-${at('Noto Serif') < at('Noto Sans') ? 'serif' : 'sans'}`];
        for (const c of found) set.add(c);
      }
    }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  await page.goto(srv.base + path);
  await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(4000);
  const got = await page.evaluate(() => Object.fromEntries(Object.entries(window.__seen).map(([k, v]) => [k, [...v].join('')])));
  await ctx.close();
  return got;
}
const sorted = (chars) => [...new Set(chars)].sort().join('');
// `pages`: what the lists were read from, so tests/gallery/font-first.test.ts can tell when a walk or game has opened since
const out = { pages: OPENINGS, names: {}, first: {} };
const seen = { 'sc-sans': '', 'sc-serif': '', 'tc-sans': '', 'tc-serif': '' };
for (const locale of ['zh-CN', 'zh-TW']) {
  for (const path of OPENINGS) for (const phone of [true, false]) for (const [key, chars] of Object.entries(await read(path, locale, phone))) seen[key] += chars;
}
// The loading screen's words are gone, with the screen, by the time a page is read, so they are taken from its HTML. Its
// type names only the Simplified face, in both scripts, so a phone with no Chinese face of its own asks that one.
for (const path of OPENINGS) {
  const html = readFileSync(join(ROOT, 'dist', path.slice(1)), 'utf8'), from = html.indexOf('<div id="loading"'), to = html.indexOf('<div id="loading-error"', from);
  if (from >= 0) for (const [, text] of html.slice(from, to).matchAll(/<i class="l-han[st]">([^<]*)<\/i>/g)) seen['sc-sans'] += text.match(/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/gu)?.join('') ?? '';
}
// an English page asks the Simplified face first, whichever script a name is written in
// The short Home shows no Chinese until the Settings menu or the About sheet opens, so the names that stand there are given:
// the product, its two sister apps, the edition and the languages. Without them this face would be empty, which is no font.
const NAMES = '雅伟之界雅偉之界雅伟之言雅偉之言雅伟之剑雅偉之劍和合本雅伟版简体中文繁體中文';
out.names['cjk-sc-sans'] = sorted((await read('/', 'en-US'))['sc-sans'] + NAMES);
for (const script of ['sc', 'tc']) {
  out.first[`cjk-${script}-sans`] = sorted(seen[`${script}-sans`]);
  out.first[`cjk-${script}-serif`] = sorted(seen[`${script}-serif`]);
}
await browser.close();
srv.close();
writeFileSync(join(ROOT, 'tools/font-first.json'), JSON.stringify(out, null, 1) + '\n');
for (const [part, lists] of Object.entries({ names: out.names, first: out.first })) for (const [group, chars] of Object.entries(lists)) console.log(part, group, [...chars].length);
