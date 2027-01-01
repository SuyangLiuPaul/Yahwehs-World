// tools/font-first.json lists the Chinese characters on the opening screen of every open walk and game, and the small
// faces those pages ask first are cut from it (tools/cut-first.py). A character that is missing still draws, from the
// whole face, but the page then downloads about a megabyte more: nothing looks wrong, so this test says so. When it
// fails: VITE_SURFACE=gallery npm run build && node tools/font-first.mjs && python3 -I tools/cut-first.py
// A new page must also link fonts-first.css after fonts.css, or it opens on the whole faces.
// It reads the opening words from their sources, not from a browser, and against the sans and serif lists together: a
// word moved from a serif line to a sans one is not noticed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { galleryShell } from '../../scripts/lib/vite-gallery-surface.mjs';
import { OPEN_GAMES } from '../../src/gallery/games.ts';
import { OPEN_WALKS } from '../../src/gallery/walks.ts';
import { UI } from '../../src/games/ui/strings.ts';
import { activities } from '../../src/gallery/activities.ts';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const lists = JSON.parse(read('tools/font-first.json')) as { pages: string[]; names: Record<string, string>; first: Record<string, string> };
const table = JSON.parse(read('public/data/zh-hant.json')) as { phrases: Record<string, string>; chars: Record<string, string> };
/** As src/locale.ts hant() converts. */
const hant = (s: string) => table.phrases[s] ?? s.replace(/[\u3000-\u303f\u4e00-\u9fff\uff01-\uff65]+/g,
  (run) => table.phrases[run] ?? [...run].map((c) => table.chars[c] ?? c).join(''));
const HAN = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/gu;

/** The loading screen's words in one Chinese script, as the built page has them; the failure message is not on an opening screen. */
function loading(file: string, script: 'hans' | 'hant'): string[] {
  const html = JSON.stringify(galleryShell(file)).replaceAll('\\"', '"');
  const from = html.indexOf('<div id="loading"'), to = html.indexOf('<div id="loading-error"', from);
  assert.ok(from >= 0 && to > from, `${file}: the loading screen was not found`);
  return [...html.slice(from, to).matchAll(new RegExp(`<i class="l-${script}">([^<]*)</i>`, 'g'))].map((m) => m[1]!);
}

/** The words of a walk's gate that show before anything is opened: its place, name, opening paragraph and buttons. */
function gate(html: string): string[] {
  const from = html.indexOf('<div id="gate"'), to = html.indexOf('class="gate-back"', from);
  assert.ok(from >= 0 && to > from, 'the gate was not found');
  // the long introduction stands folded behind "More" in the gallery, so the whole face may bring it
  const shown = html.slice(from, to).replace(/<p class="lede"[\s\S]*?<\/p>/, '').replace(/<figure id="gate-film"[^>]*>[\s\S]*?<\/figure>/, '');
  assert.ok(shown.length < to - from, 'the gate has lost its introduction');
  const words = [...shown.matchAll(/\sdata-zh(?:-narrow)?="([^"]*)"/g)].map((m) => m[1]!);
  assert.ok(words.length >= 2, 'the gate has lost its words');
  return words;
}

async function gameCard(id: string): Promise<string[]> {
  // the card's own buttons; a build game's reference line (the books' names) is the one thing on it this does not check
  const watch = /const watchLabel = \(\) => t\('[^']*', '([^']*)'/.exec(read('src/games/main.ts'))?.[1];
  assert.ok(watch, 'the watch button was not found in src/games/main.ts');
  const labels = [UI.start[1], UI.how[1], watch];
  let build: { title?: { zh: string } } = {};
  try { build = JSON.parse(read(`src/games/data/${id}.json`)); } catch { /* a field game keeps its words in strings.ts */ }
  if (build.title) return [build.title.zh, ...labels, '项任务'];
  const { S } = await import(`../../src/games/games/${id}/strings.ts`) as { S: Record<'title' | 'chapter' | 'intro', { zh: string }> };
  return [S.title.zh, S.chapter.zh]; // the card shows Explore's one line, not S.intro
}

const pages = [...OPEN_WALKS.map((w) => `/${w}.html`), ...OPEN_GAMES.map((g) => `/game-${g}.html`), '/camp.html'];

test('the face for the names in an English page holds the names', () => {
  for (const c of '雅伟之界雅偉之界简体中文繁體中文') assert.ok(lists.names['cjk-sc-sans']!.includes(c), c);
});

test('the opening lists were read from the pages that are open now', () => {
  assert.deepEqual([...lists.pages].sort(), [...pages].sort());
});

test('every open walk and game page asks the small faces first', () => {
  const without = pages.filter((page) => {
    const html = read(page.slice(1)), whole = html.indexOf('href="/fonts/fonts.css"'), small = html.indexOf('href="/fonts/fonts-first.css"');
    return small < 0 || small < whole; // the later rule is asked first; the camp board gets fonts.css another way
  });
  assert.deepEqual(without, []);
});

test('every Chinese character of an opening screen is in the lists its small faces are cut from', async () => {
  const have = (script: 'sc' | 'tc') => new Set(lists.first[`cjk-${script}-sans`]! + lists.first[`cjk-${script}-serif`]!);
  const sc = have('sc'), tc = have('tc');
  const missing: string[] = [];
  const need = (set: Set<string>, script: string, page: string, words: string[]) => {
    const gone = [...new Set(words.join('').match(HAN) ?? [])].filter((c) => !set.has(c));
    if (gone.length) missing.push(`${page} ${script}: ${gone.join('')}`);
  };
  for (const page of pages) {
    const html = read(page.slice(1)), id = page.slice(1, -5).replace(/^game-/, '');
    let words: string[] = [];
    if (page.startsWith('/game-')) words = [...(await gameCard(id)), activities.find((x) => x.kind === 'games' && x.id === id)!.line[1]];
    else if (page !== '/camp.html') words = [...gate(html), activities.find((x) => x.kind === 'places' && x.id === id)!.line[1]];
    const screen = { hans: loading(page.slice(1), 'hans'), hant: loading(page.slice(1), 'hant') };
    // the loading screen's type names only the Simplified face, whichever script it is written in
    need(sc, 'zh-Hans', page, [...screen.hans, ...screen.hant, ...words]);
    need(tc, 'zh-Hant', page, words.map(hant));
  }
  assert.deepEqual(missing, [], 'tools/font-first.json is stale: see the top of this file');
});
