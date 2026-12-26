// Contrast of the gallery scope's colour tokens, computed (WCAG 2 relative luminance) from the CSS as built, for Dark, Light and Paper.
// Reads src/tokens.css (the Dark grounds) and src/gallery/chrome.css (the gallery scope and its Light / Paper blocks); changes nothing.
//
//   node scripts/check-gallery-contrast.mjs [--json]
//
// Thresholds (docs/design/world-redesign-spec-2026-11-20.md section 3.1): text 4.5:1 on the ground, the surface and the raised surface;
// a control's outline 3:1 against the ground and the surface; the picture hairline and --line are decorative and only reported.
// Exit 1 if any gated pair is under its threshold, or if a value the spec table states differs from the one computed here by more than 0.02.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = readFileSync(join(ROOT, 'src/tokens.css'), 'utf8');
const chrome = readFileSync(join(ROOT, 'src/gallery/chrome.css'), 'utf8');

/** the declarations of the first rule whose head is exactly `head` (comments stripped) */
function block(css, head) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const i = src.indexOf(head + ' {');
  if (i < 0) throw new Error(`no rule "${head}"`);
  const body = src.slice(i + head.length + 2, src.indexOf('}', i));
  const out = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}
const dark = { ...block(tokens, ':root'), ...block(chrome, 'html[data-surface="gallery"]') };
const light = { ...dark, ...block(chrome, 'html[data-surface="gallery"][data-surf="light"]') };
const paper = { ...dark, ...block(chrome, 'html[data-surface="gallery"][data-surf="paper"]') };
// the reader's own panel colours (src/reader/reader.css), where the reader's outlines are drawn
const yrPanel = { Dark: '#0f2a49', Light: '#ffffff', Paper: '#fbf8f1' };

const hex = (h) => {
  const m = /^#([0-9a-f]{3,8})$/i.exec(h.trim());
  if (!m) throw new Error(`not a hex colour: ${h}`);
  let x = m[1];
  if (x.length <= 4) x = [...x].map((c) => c + c).join('');
  return { r: parseInt(x.slice(0, 2), 16), g: parseInt(x.slice(2, 4), 16), b: parseInt(x.slice(4, 6), 16), a: x.length === 8 ? parseInt(x.slice(6, 8), 16) / 255 : 1 };
};
const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const THEMES = { Dark: dark, Light: light, Paper: paper };
// What the spec table (section 3.1) states for the new values: [ground, surface, hi]; null = not stated.
const SPEC = {
  '--ink-3': { Dark: [8.11, 6.46, 5.10], Light: [5.65, 5.95, 5.16], Paper: [5.86, 6.34, 5.31] },
  '--ink-4': { Dark: [5.82, 4.64, 3.66], Light: [4.79, 5.05, 4.38], Paper: [5.25, 5.68, 4.76] },
  '--gold-text': { Dark: [9.72, 7.75, 6.12], Light: [5.46, 5.75, 4.99], Paper: [5.31, 5.74, 4.81] },
  '--edge': { Dark: [4.07, 3.25, null], Light: [3.21, 3.38, null], Paper: [3.35, 3.62, null] },
  '--plate-edge': { Dark: [2.36, null, null], Light: [1.71, null, null], Paper: [1.72, null, null] },
  '--ink': { Dark: [15.17, 12.09, 9.55], Light: [15.45, 16.27, 14.12], Paper: [12.65, 13.68, 11.46] },
  '--ink-2': { Dark: [11.53, 9.19, 7.26], Light: [9.29, 9.79, 8.49], Paper: [7.89, 8.53, 7.15] },
};
// token -> minimum ratio on [ground, surface, surface-hi]; a 0 minimum is "report only"
const GATES = [
  { t: '--ink', min: [4.5, 4.5, 4.5], why: 'text' },
  { t: '--ink-2', min: [4.5, 4.5, 4.5], why: 'secondary text' },
  { t: '--ink-3', min: [4.5, 4.5, 4.5], why: 'captions, also on raised and hover rows' },
  { t: '--ink-4', min: [4.5, 4.5, 0], why: 'placeholder, disabled label (hi is not a ground it sits on)' },
  { t: '--gold-text', min: [4.5, 4.5, 4.5], why: 'gold as text' },
  { t: '--edge', min: [3, 3, 0], why: 'control outline (WCAG 1.4.11)' },
  { t: '--plate-edge', min: [0, 0, 0], why: 'picture hairline, decorative' },
  { t: '--line', min: [0, 0, 0], why: 'divider, decorative' },
];

let bad = 0;
const rows = [];
const fmt = (n) => n.toFixed(2);
for (const [theme, T] of Object.entries(THEMES)) {
  const grounds = [hex(T['--ground']), hex(T['--surface']), hex(T['--surface-hi'])];
  for (const g of GATES) {
    const fg = hex(T[g.t]);
    const rs = grounds.map((bg) => ratio(over(fg, bg), bg));
    const flags = rs.map((r, i) => (g.min[i] && r < g.min[i] ? `UNDER ${g.min[i]}` : ''));
    const spec = SPEC[g.t]?.[theme];
    const drift = spec ? rs.map((r, i) => (spec[i] != null && Math.abs(r - spec[i]) > 0.02 ? `spec says ${spec[i]}` : '')) : [];
    if (flags.some(Boolean) || drift.some(Boolean)) bad++;
    rows.push({ theme, token: g.t, value: T[g.t], ratios: rs.map(fmt), flags: flags.filter(Boolean), drift: drift.filter(Boolean), why: g.why });
  }
  // text on the gold fill of the primary button
  {
    const on = ratio(hex(T['--on-gold']), hex(T['--gold']));
    const fl = on < 4.5 ? 'UNDER 4.5' : '';
    if (fl) bad++;
    rows.push({ theme, token: '--on-gold on --gold', value: `${T['--on-gold']} on ${T['--gold']}`, ratios: [fmt(on)], flags: fl ? [fl] : [], drift: [], why: 'primary button label' });
  }
  // a pressed chip: gold text on its own gold wash, over the ground and the surface
  for (const [n, bg] of [['ground', grounds[0]], ['surface', grounds[1]]]) {
    const wash = over(hex(T['--gold-wash']), bg);
    const r = ratio(hex(T['--gold-text']), wash);
    if (r < 4.5) bad++;
    rows.push({ theme, token: `--gold-text on --gold-wash over ${n}`, value: '', ratios: [fmt(r)], flags: r < 4.5 ? ['UNDER 4.5'] : [], drift: [], why: 'pressed chip, pressed segment' });
  }
  // the reader's outline (--yr-edge = --edge from the host) on the reader's panel
  {
    const r = ratio(hex(T['--edge']), hex(yrPanel[theme]));
    if (r < 3) bad++;
    rows.push({ theme, token: '--edge on the reader panel', value: yrPanel[theme], ratios: [fmt(r)], flags: r < 3 ? ['UNDER 3'] : [], drift: [], why: 'reader controls: pills, segments, Aa' });
  }
  // the search palette's placeholder: --ink-4 over the field's inset, over the sheet's panel (the two ends of its gradient, taken as the ground and the surface)
  for (const [n, bg] of [['ground', grounds[0]], ['surface', grounds[1]]]) {
    const field = over(hex(T['--field']), bg);
    const r = ratio(hex(T['--ink-4']), field);
    if (r < 4.5) bad++;
    rows.push({ theme, token: `--ink-4 placeholder in the field over ${n}`, value: T['--field'], ratios: [fmt(r)], flags: r < 4.5 ? ['UNDER 4.5'] : [], drift: [], why: 'search palette placeholder' });
  }
  // the control outline against the search field's inset (the field is the control's own fill)
  {
    const field = over(hex(T['--field']), grounds[0]);
    const r = ratio(hex(T['--edge']), field);
    if (r < 3) bad++;
    rows.push({ theme, token: '--edge against the search field fill', value: '', ratios: [fmt(r)], flags: r < 3 ? ['UNDER 3'] : [], drift: [], why: 'search field outline' });
  }
}

if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else {
  let last = '';
  for (const r of rows) {
    if (r.theme !== last) { console.log(`\n== ${r.theme} ==`); last = r.theme; }
    console.log(`${r.token.padEnd(46)} ${String(r.value).padEnd(18)} ${r.ratios.join(' / ').padEnd(20)} ${[...r.flags, ...r.drift].join('; ') || 'ok'}   (${r.why})`);
  }
}
console.log(bad ? `\n${bad} pair(s) under threshold or off the spec table` : '\nevery gated pair meets its threshold and matches the spec table');
process.exit(bad ? 1 : 0);
