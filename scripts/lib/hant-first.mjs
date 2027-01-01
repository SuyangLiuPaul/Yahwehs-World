// 繁體 on a slow line. Most pages wait for the whole conversion table before their first module (HANT_TABLE in
// vite-gallery-surface.mjs). The pages listed here do not: their own words are few, and everything else they show is
// Traditional in its own data, so they carry a small table of those words and fetch the whole one beside the page.
// When it lands, locale.ts tells the page, which writes its words again.
import { readFileSync } from 'node:fs';

export const FIRST_PAGES = ['gallery-bible.html']; // published as /bible.html

/** Words a listed page's modules write with no data-zh in the markup to read them from (tests/gallery/hant-first). */
export const SCRIPTED = [];

const table = () => JSON.parse(readFileSync(new URL('../../public/data/zh-hant.json', import.meta.url), 'utf8'));
const CJK_RUN = /[\u3000-\u303f\u4e00-\u9fff\uff01-\uff65]+/g; // as src/locale.ts

/** The words of one page, Simplified, and each in Traditional as hant() would give it from the whole table. */
export function firstWords(html) {
  const found = [...html.matchAll(/data-(?:aria-)?zh(?:-narrow|-text)?="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  const full = table();
  const hant = (s) => full.phrases[s] ?? s.replace(CJK_RUN, (run) => full.phrases[run] ?? [...run].map((c) => full.chars[c] ?? c).join(''));
  return Object.fromEntries([...new Set([...found, ...SCRIPTED])].sort().map((s) => [s, hant(s)]));
}

/** In the head: only a 繁體 page does anything. `__zhHantWhole` settles when the whole table has come, or will not. */
export function firstTableScript(html) {
  const words = JSON.stringify(firstWords(html)).replace(/</g, '\\u003c');
  return `<script>if(document.documentElement.lang==="zh-Hant"){window.__zhHant={partial:1,phrases:${words},chars:{}};window.__zhHantWhole=new Promise(function(done){var s=document.createElement("script");s.src="/data/zh-hant.js";s.setAttribute("data-optional","");s.onload=s.onerror=done;document.head.appendChild(s)})}</script>`;
}
