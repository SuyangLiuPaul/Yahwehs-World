// Framed App Store screenshots: a headline over the raw capture (scripts/store-shots.mjs), at the exact App Store sizes.
// Owner's ruling 2026-11-25 (Fable's review §3): iPhone, iPad and Mac, one consistent, restrained style. The app's navy,
// the app's serif title face (Spectral; Noto Serif SC / TC for Chinese, all in public/fonts), one headline line (two at
// most on iPhone), the screenshot with rounded corners. No device chrome anywhere.
//
//   node scripts/store-frames.mjs [--devices …] [--langs …] [--scenes …]     reads store-shots/, writes store-frames/
//
// Headlines: Fable's table (review §3) with the owner's fixes: 简体 reworded where it read as a translation, 繁體 in
// Traditional characters, Russian grammatical and short. Church rules: the name only as Yahweh / 雅伟 / 雅偉 / Яхве (no
// headline uses it), no Old / New Testament or 旧约 / 新约, nothing on the divine nature of Jesus. Checked below.
export const HEADLINES = {
  temple: { en: "Walk inside Solomon's temple", 'zh-Hans': '走进所罗门的圣殿', 'zh-Hant': '走進所羅門的聖殿', ru: 'Войдите в храм Соломона' },
  picture: { en: 'Every scene opens its verses', 'zh-Hans': '每一幕，都通向经文', 'zh-Hant': '每一幕，都通向經文', ru: 'От каждой сцены — к её стихам' },
  home: { en: 'A new scene every day', 'zh-Hans': '每日一幕', 'zh-Hant': '每日一幕', ru: 'Новая сцена каждый день' },
  tabernacle: { en: 'Built to the measurements given', 'zh-Hans': '按经文的尺寸建成', 'zh-Hant': '按經文的尺寸建成', ru: 'Построено по библейским размерам' },
  gallery: { en: '1,443 moments of the Bible, drawn', 'zh-Hans': '1443 幅圣经画卷', 'zh-Hant': '1443 幅聖經畫卷', ru: '1 443 сцены из Библии' },
  ark: { en: 'Three hundred cubits, at full size', 'zh-Hans': '三百肘，原大呈现', 'zh-Hant': '三百肘，原大呈現', ru: 'Триста локтей в натуральную величину' },
  parallel: { en: 'Two editions, verse by verse', 'zh-Hans': '两个译本，逐节对照', 'zh-Hant': '兩個譯本，逐節對照', ru: 'Два перевода, стих за стихом' },
  palace: { en: "Stand in Solomon's court", 'zh-Hans': '站在所罗门的王宫里', 'zh-Hant': '站在所羅門的王宮裡', ru: 'Во дворце Соломона' },
};
// Words a headline must never carry (church rules). The divine name in another form (LORD, 耶和華, Господь, Иегова, …)
// and the testament terms.
export const FORBIDDEN = /\bLORD\b|Jehovah|耶和华|耶和華|上主|Господ|Иегов|Old Testament|New Testament|旧约|新约|舊約|新約|Ветх\w* Завет|Нов\w* Завет/i;

// Layout per device, in output pixels: the shot's width, the headline's size, its line limit.
const LAYOUT = {
  iphone: { shotW: 1100, font: 104, lines: 2, radius: 64, gapBelow: 80 },
  ipad: { shotW: 1640, font: 116, lines: 1, radius: 40, gapBelow: 90 },
  mac: { shotW: 2240, font: 112, lines: 1, radius: 28, gapBelow: 70 },
};

import { chromium } from 'playwright';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEVICES, LANGS, checkPngSize, parseArgs, select } from './lib/store-shots.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FONTS = pathToFileURL(join(ROOT, 'public/fonts')).href;
const FACE = { en: "'Spectral'", ru: "'Spectral'", 'zh-Hans': "'Noto Serif SC'", 'zh-Hant': "'Noto Serif TC'" };

function page({ lang, device, headline, shot }) {
  const L = LAYOUT[device], D = DEVICES[device];
  const shotH = Math.round(L.shotW * D.height / D.width);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
@font-face { font-family: 'Spectral'; font-weight: 600; src: url('${FONTS}/Spectral-600-latin.woff2') format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: 'Spectral'; font-weight: 600; src: url('${FONTS}/Spectral-600-latin-ext.woff2') format('woff2'); unicode-range: U+0100-024F, U+1E00-1EFF; }
@font-face { font-family: 'Spectral'; font-weight: 600; src: url('${FONTS}/Spectral-600-cyrillic.woff2') format('woff2'); unicode-range: U+0400-04FF; }
@font-face { font-family: 'Noto Serif SC'; font-weight: 500; src: url('${FONTS}/NotoSerifSC-500-cjk-sc-serif.woff2') format('woff2'); }
@font-face { font-family: 'Noto Serif TC'; font-weight: 500; src: url('${FONTS}/NotoSerifTC-500-cjk-tc-serif.woff2') format('woff2'); }
html, body { margin: 0; width: ${D.width}px; height: ${D.height}px; overflow: hidden; }
body { background: radial-gradient(120% 70% at 50% 0%, #123052 0%, #0e2b4b 45%, #0a1e36 100%); display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
h1 { flex: 1; display: flex; align-items: center; justify-content: center; margin: 0; padding: 0 ${Math.round((D.width - L.shotW) / 2)}px; box-sizing: border-box; width: 100%;
  font-family: ${FACE[lang]}, serif; font-weight: ${lang.startsWith('zh') ? 500 : 600}; font-size: ${L.font}px; line-height: 1.18; color: #f9f3e6; text-align: center;
  letter-spacing: ${lang.startsWith('zh') ? '0.06em' : '-0.005em'}; text-wrap: balance; }
h1 span { display: block; }
.shot { width: ${L.shotW}px; height: ${shotH}px; margin-bottom: ${L.gapBelow}px; border-radius: ${L.radius}px; overflow: hidden;
  box-shadow: 0 0 0 2px rgba(198, 216, 236, .14), 0 30px 90px rgba(0, 0, 0, .45); flex: none; }
.shot img { width: 100%; height: 100%; display: block; }
</style></head><body><h1><span>${headline}</span></h1><div class="shot"><img src="${pathToFileURL(shot).href}"></div></body></html>`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs(process.argv.slice(2));
  const devices = select(args.devices, Object.keys(DEVICES), 'devices');
  const langs = select(args.langs, LANGS, 'languages');
  const names = select(args.scenes, Object.keys(HEADLINES), 'scenes');
  for (const [name, h] of Object.entries(HEADLINES)) for (const lang of LANGS) {
    if (!h[lang]) throw new Error(`${name}: no ${lang} headline`);
    if (FORBIDDEN.test(h[lang])) throw new Error(`${name} ${lang}: "${h[lang]}" breaks the church rules`);
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const device of devices) {
      const D = DEVICES[device];
      const context = await browser.newContext({ viewport: { width: D.width, height: D.height }, deviceScaleFactor: 1 });
      const tab = await context.newPage();
      try {
        for (const lang of langs) {
          const dir = join(ROOT, 'store-shots', lang, device);
          if (!existsSync(dir)) throw new Error(`${dir}: run scripts/store-shots.mjs first`);
          for (const file of (await readdir(dir)).filter((f) => /^\d\d-[a-z]+\.png$/.test(f)).sort()) {
            const name = file.slice(3, -4);
            if (!names.includes(name)) continue;
            const headline = HEADLINES[name][lang];
            // A file:// page, not setContent: an about:blank page may not load the file:// fonts and screenshot.
            const html = join(ROOT, 'store-frames', '.page.html');
            await mkdir(dirname(html), { recursive: true });
            await writeFile(html, page({ lang, device, headline, shot: join(dir, file) }));
            await tab.goto(pathToFileURL(html).href, { waitUntil: 'load' });
            await tab.evaluate(() => document.fonts.ready);
            // The headline in its own face, and within its line limit: shrink it, never let it wrap past the limit.
            const fit = await tab.evaluate(({ max, face }) => {
              const span = document.querySelector('h1 span'), h1 = document.querySelector('h1');
              const lines = () => Math.round(span.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight));
              let size = parseFloat(getComputedStyle(h1).fontSize);
              while ((lines() > max || span.scrollWidth > h1.clientWidth) && size > 40) { size -= 2; h1.style.fontSize = `${size}px`; }
              return { size, lines: lines(), loaded: document.fonts.check(`600 ${size}px ${face}`) || document.fonts.check(`500 ${size}px ${face}`) };
            }, { max: LAYOUT[device].lines, face: FACE[lang] });
            if (!fit.loaded) throw new Error(`${lang}/${device}/${file}: headline font ${FACE[lang]} not loaded`);
            const out = join(ROOT, 'store-frames', lang, device, file);
            await mkdir(dirname(out), { recursive: true });
            await tab.screenshot({ path: out, type: 'png' });
            checkPngSize(await readFile(out), D.width, D.height);
            console.log(`${out}  ${fit.size}px ${fit.lines} line${fit.lines > 1 ? 's' : ''}  "${headline}"`);
          }
        }
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
