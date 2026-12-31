import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { finishReport } from '../../scripts/lib/hitcheck.mjs';
import { UI } from '../../src/games/ui/strings.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** Every style rule of a sheet with the media query it sits in ('' at the top level). Comments are dropped first. */
export function rules(css: string) {
    const out: { media: string; selector: string; body: string }[] = [], src = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const walk = (text: string, media: string) => {
        let i = 0;
        while (i < text.length) {
            const open = text.indexOf('{', i); if (open < 0) break;
            let depth = 1, j = open + 1; while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
            const head = text.slice(i, open).trim(), body = text.slice(open + 1, j - 1);
            if (head.startsWith('@media')) walk(body, head); else if (!head.startsWith('@')) for (const selector of head.split(',')) out.push({ media, selector: selector.trim(), body });
            i = j;
        }
    };
    walk(src, '');
    return out;
}
const css = read('src/games/game.css'), all = rules(css);

test('B4R3 item 1 (R2-P1-3): no finish button can end in an ellipsis or be clipped, at any size, in any language', () => {
    const finish = all.filter(r => /\.g-finish\b/.test(r.selector));
    assert.ok(finish.length > 30, `${finish.length} finish rules read`);
    for (const r of finish) {
        assert.doesNotMatch(r.body, /text-overflow\s*:\s*ellipsis/, `${r.media} ${r.selector}`);
        if (/\bspan\b/.test(r.selector)) assert.doesNotMatch(r.body, /white-space\s*:\s*nowrap/, `${r.media} ${r.selector}`);
        if (/\.g-btn/.test(r.selector)) assert.doesNotMatch(r.body, /overflow\s*:\s*hidden/, `${r.media} ${r.selector}: a button that hides its overflow hides a cut label`);
    }
    // the label span wraps everywhere (top-level rule, so it holds at every size)
    const span = all.filter(r => r.media === '' && r.selector === '.g-finish .g-btn span').map(r => r.body).join(';');
    assert.match(span, /white-space:normal/); assert.match(span, /overflow:visible/); assert.match(span, /text-overflow:clip/); assert.match(span, /line-height:1\.2/);
    // under 480 px the gold Walk button takes its height from its text (B4R4 item 2 replaced the fixed 64 px block: see b4r4-layout)
    const narrow = all.filter(r => /max-width:479px/.test(r.media) && !/max-height/.test(r.media) && r.selector === '.g-finish .g-row .g-btn--gold').map(r => r.body).join(';');
    assert.match(narrow, /min-height:52px/); assert.match(narrow, /line-height:1\.2/);
});

test('B4R3 item 1: the Russian Walk label is the short one the review allows; the other three are unchanged', () => {
    assert.deepEqual([...UI.walk], ['Walk inside at full size', '按原大走进去看', 'Войти: в натуральную величину']);
    for (const f of ['src/games/ui/strings.ts', 'src/games/games/ark/strings.ts', 'src/games/games/ark/parts.ts']) assert.doesNotMatch(read(f), /Войдите внутрь того/);
});

test('B4R3 item 1: finishReport reads the label span (a clipped span inside a button that does not overflow is a failure)', async () => {
    const original = { document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, getComputedStyle: globalThis.getComputedStyle, window: (globalThis as any).window };
    const run = async (span: { scrollWidth: number; clientWidth: number; textOverflow: string; whiteSpace: string; overflowX: string; rect?: number[] }) => {
        const box = { left: 16, top: 500, right: 359, bottom: 556, width: 343, height: 56 };
        const s = { scrollWidth: span.scrollWidth, clientWidth: span.clientWidth, __cs: { textOverflow: span.textOverflow, whiteSpace: span.whiteSpace, overflowX: span.overflowX, overflowY: 'visible' } };
        const b = { scrollWidth: 343, clientWidth: 343, textContent: 'Войдите внутрь того, что вы построили', checkVisibility: () => true, getBoundingClientRect: () => box, querySelectorAll: () => [s], querySelector: () => null };
        const f = { getBoundingClientRect: () => ({ height: 300, width: 375, left: 0 }), scrollHeight: 300, clientHeight: 300, className: 'g-finish', querySelector: () => null, querySelectorAll: (sel: string) => sel === '.g-btn' ? [b] : [] };
        const r = span.rect ?? [40, 510, 330, 530];
        Object.assign(globalThis, { window: {}, innerWidth: 375, innerHeight: 812, getComputedStyle: (n: any) => n.__cs ?? { overflowY: 'visible' }, document: { querySelector: (sel: string) => sel === '.g-finish' ? f : null, createRange: () => ({ selectNodeContents() { }, getClientRects: () => [{ left: r[0], top: r[1], right: r[2], bottom: r[3], width: r[2]! - r[0]! }] }) } });
        try { return await finishReport({ evaluate: (fn: () => unknown) => fn() }) as string[]; } finally { Object.assign(globalThis, original); }
    };
    assert.deepEqual(await run({ scrollWidth: 290, clientWidth: 290, textOverflow: 'clip', whiteSpace: 'normal', overflowX: 'visible' }), []);
    const cut = await run({ scrollWidth: 380, clientWidth: 290, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflowX: 'hidden' });   // the B4R2 state: the button itself did not overflow
    assert.ok(cut.some(m => /is cut/.test(m))); assert.ok(cut.some(m => /ellipsis/.test(m))); assert.ok(cut.some(m => /cannot wrap/.test(m)));
    assert.ok((await run({ scrollWidth: 290, clientWidth: 290, textOverflow: 'clip', whiteSpace: 'normal', overflowX: 'visible', rect: [40, 510, 372, 530] })).some(m => /outside its button/.test(m)));
});

test('B4R3 items 1 to 3 and 18: the layout check runs the narrow pass in four languages and prints what it measured', () => {
    const check = read('scripts/check-game-layout.mjs');
    assert.match(check, /const LANGS = \['en', 'zh-Hans', 'zh-Hant', 'ru'\]/);
    assert.match(check, /\[\[360, 740\], \[375, 667\], \[375, 812\], \[390, 844\]\]\.map\(\(\[w, h\]\) => \(\{ kind: 'finish'/);
    assert.match(check, /\[\[812, 375\], \[667, 375\], \[844, 390\]\]\.map\(\(\[w, h\]\) => \(\{ kind: 'stage-end'/);
    assert.match(check, /\[\[375, 812\], \[768, 1024\], \[1440, 900\], \[812, 375\], \[667, 375\]\]\.flatMap/);
    assert.match(check, /console\.log\(`MEASURED: \$\{measured\.states\} states; \$\{measured\.controls\} controls hit-tested; \$\{measured\.labelSpans\} label spans/);
    assert.match(check, /a green run must have looked/);
    assert.match(check, /finishReport\(page\), \.\.\.await momentReport\(page\), \.\.\.await finalReport\(page\)/);
});

test('B4R3 item 2 (R2-P1-4): on a landscape phone the stage-end card docks right, its list scrolls inside and the buttons are pinned whole', async () => {
    const land = all.filter(r => r.media === '@media(max-height:480px) and (orientation:landscape)');
    const of = (sel: string) => land.filter(r => r.selector === sel).map(r => r.body).join(';');
    const card = of('.g-ui .g-moment');
    for (const want of [/left:auto/, /right:calc\(var\(--sar\) \+ 12px\)/, /top:calc\(var\(--sat\) \+ 56px\)/, /bottom:calc\(var\(--sab\) \+ 8px\)/, /width:min\(360px,calc\(100% - 24px\)\)/, /transform:none/, /display:flex;flex-direction:column/, /overflow:hidden/, /max-height:none/]) assert.match(card, want);
    assert.equal(of('.g-ui .g-moment:has(.g-collection)'), card, 'the shelf variant cannot bring back its own max-height and scroll');
    assert.match(of('.g-ui .g-moment-list'), /flex:1 1 auto;min-height:0/); assert.match(of('.g-ui .g-moment-list'), /overflow-y:auto/);
    assert.match(of('.g-ui .g-moment>.g-row'), /flex:none/);
    assert.match(of('.g-ui .g-moment .g-collection'), /display:none/, 'the piece row drops first');
    assert.match(of('.g-ui .g-moment .g-row .g-btn'), /min-height:44px/);
    const main = read('src/games/main.ts'), fn = main.slice(main.indexOf('function momentCard()'), main.indexOf('function finalCard()'));
    assert.match(fn, /const list = el\('div', 'g-moment-list'\)/); assert.match(fn, /list\.append\(row\)/); assert.match(fn, /list\.append\(finishShelf\.root\)/); assert.match(fn, /card\.append\(list\);\s+const row = el\('div', 'g-row'\)/);
    // the scene frames left of a right-docked card at 667 px too (360 px card starts at 295 px = 44 % of the width)
    assert.match(main, /docked\.right > W - 40 && docked\.left > W \* \.3 && docked\.width < W \* \.6 && ui\.querySelector\('\.g-finish, \.g-moment'\)/);
    // the browser assertion exists and is wired
    const { momentReport } = await import('../../scripts/lib/hitcheck.mjs');
    assert.equal(typeof momentReport, 'function');
    assert.match(read('scripts/lib/hitcheck.mjs'), /stage-end button .* leaves the screen|leaves the screen/);
});

test('B4R3 item 2: momentReport fails a card whose buttons are cut by the bottom edge, and passes a docked one', async () => {
    const { momentReport } = await import('../../scripts/lib/hitcheck.mjs');
    const original = { document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, getComputedStyle: globalThis.getComputedStyle, window: (globalThis as any).window };
    const R = (l: number, t: number, r: number, b: number) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t });
    const run = async (W: number, H: number, card: number[], buttons: number[][]) => {
        const btns = buttons.map(b => ({ textContent: 'Next', getBoundingClientRect: () => R(b[0]!, b[1]!, b[2]!, b[3]!), querySelectorAll: () => [], contains(n: unknown) { return n === this; } }));
        const m = { getBoundingClientRect: () => R(card[0]!, card[1]!, card[2]!, card[3]!), querySelectorAll: () => btns };
        const probe = { style: {}, getBoundingClientRect: () => R(0, 0, W, H), remove() { } };
        Object.assign(globalThis, { window: {}, innerWidth: W, innerHeight: H, document: { querySelector: (s: string) => s === '.g-moment' ? m : s === '.g-top' ? { getBoundingClientRect: () => R(8, 6, W - 8, 50) } : null, createElement: () => probe, body: { append() { } }, elementFromPoint: (x: number, y: number) => y < H ? btns.find(b => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) : null } });
        try { return await momentReport({ evaluate: (fn: () => unknown) => fn() }) as string[]; } finally { Object.assign(globalThis, original); }
    };
    // B4R2 at 812 x 375: a 480 px card centred right of the verse card, buttons half under the bottom edge
    const cut = await run(812, 375, [328, 120, 808, 400], [[344, 348, 568, 392], [578, 348, 792, 392]]);
    assert.ok(cut.some(m => /stage-end card leaves the screen/.test(m))); assert.ok(cut.some(m => /button .* leaves the screen/.test(m))); assert.ok(cut.some(m => /not docked right/.test(m)));
    // B4R2 at 667 x 375: runs off the right edge
    assert.ok((await run(667, 375, [255, 56, 735, 367], [[271, 315, 495, 359], [505, 315, 719, 359]])).some(m => /leaves the screen/.test(m)));
    // docked: 360 px, right 12, top 56, bottom 8
    for (const W of [812, 667, 844]) assert.deepEqual(await run(W, 375, [W - 372, 56, W - 12, 367], [[W - 358, 313, W - 195, 357], [W - 189, 313, W - 26, 357]]), []);
});

test('B4R3 item 3 (R2-P1-5): the final card strips footnote markers in every edition and changes no word of the verse', async () => {
    const { tokenize, tokensToHtml } = await import('../../src/reader/text.ts');
    const card = read('src/games/ui/card.ts');
    assert.match(card, /export const plainTokens = \(raw: string, edition: Edition\) => tokenize\(raw, edition\)\.filter\(t => t\.k !== 'note'\);/);
    assert.match(card, /tokensToHtml\(plain \? plainTokens\(raw, edition\) : tokenize\(raw, edition\), edition,/);
    const plain = (raw: string, ed: string) => tokenize(raw, ed).filter((t: any) => t.k !== 'note');
    let noted = 0, seen = 0;
    for (const game of ['tabernacle', 'temple']) {
        const cards = JSON.parse(read(`public/data/games/${game}-cards.json`));
        for (const ed of ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh']) for (const c of cards.final[ed]) {
            seen++;
            const full = tokensToHtml(tokenize(c.text, ed), ed, 'n', (n: number) => String(n)), html = tokensToHtml(plain(c.text, ed), ed, 'n', (n: number) => String(n));
            if (/yr-fn/.test(full)) noted++;
            assert.doesNotMatch(html, /<button|yr-fn|yr-note|<sup|role="note"/, `${game} ${ed}`);
            // the words are the edition's own: what is left is exactly the full rendering minus the marker and its hidden note
            assert.equal(html, full.replace(/<button type="button" class="yr-fn"[\s\S]*?<\/button><span class="yr-note"[\s\S]*?<\/span>/g, ''), `${game} ${ed}`);
            assert.match(html, /Yahweh|雅伟|雅偉|Яхве/);
        }
    }
    assert.equal(seen, 8); assert.ok(noted >= 2, `${noted} final cards carry an edition footnote (the Chinese ones did in B4R2)`);
    const main = read('src/games/main.ts'), fn = main.slice(main.indexOf('function finalCard('), main.indexOf('function finalTop('));
    assert.match(fn, /verse\(c, edition\(\), i, new Set\(\), \(\) => \{ \}, false, true, true\)/, 'read-only and plain');
});

test('B4R3 item 3: the final card is centred above Next, grows or scrolls with a fade, 19/22 px type, paper in light and navy in dark, Home only', async () => {
    const top = (sel: string) => all.filter(r => r.media === '' && r.selector === sel).map(r => r.body).join(';');
    assert.match(top('.g-final-wrap'), /inset:0/); assert.match(top('.g-final-wrap'), /display:flex;flex-direction:column;align-items:center;justify-content:center/);
    assert.match(top('.g-final-wrap'), /padding:calc\(var\(--sat\) \+ 96px\) calc\(var\(--sar\) \+ 16px\) calc\(var\(--sab\) \+ 96px\) calc\(var\(--sal\) \+ 16px\)/, 'equal room above and below: the card is centred on the screen; 16 px side margins');
    const card = top('.g-ui .g-card.g-final');
    assert.match(card, /width:min\(560px,100%\)/); assert.match(card, /max-height:100%/); assert.match(card, /position:relative/);
    assert.match(top('.g-final-scroll'), /overflow-y:auto/); assert.match(top('.g-final-scroll'), /min-height:0/);
    assert.match(top('.g-final.more .g-final-scroll'), /mask-image:linear-gradient\(#000 calc\(100% - 44px\),transparent\)/);
    assert.match(top('.g-final .g-verse'), /font-size:19px;line-height:1\.5/); assert.match(top('.g-final .g-verse'), /overflow:visible/);
    assert.ok(all.some(r => r.media === '@media(min-width:768px) and (min-height:481px)' && r.selector === '.g-final .g-verse' && /font-size:22px/.test(r.body)));
    assert.match(top('.g-ui.final-on'), /background:var\(--g-cream-lo\)/);
    assert.match(top('html[data-surf=dark] .g-ui.final-on'), /background:#0a1e36/);
    assert.ok(all.some(r => r.media === '@media(min-width:768px)' && r.selector === '.g-final-next' && /max-width:320px/.test(r.body)));
    assert.match(top('.g-final-next'), /left:50%;transform:translateX\(-50%\)/);
    assert.ok(!all.some(r => /\.g-final\b/.test(r.selector) && /box-shadow:[^;]*(glow|#fff[0-9a-f]{0,2} 0 0 [2-9]\d)/.test(r.body)), 'no light on the final card');
    const main = read('src/games/main.ts');
    assert.match(main, /parts: Node\[\] = finalOnly \? \[finalTop\(\)\] : \[top\(\)\]/); assert.match(main, /ui\.classList\.toggle\('final-on', finalOnly\)/);
    const bar = main.slice(main.indexOf('function finalTop()'), main.indexOf('function finishCard()'));
    assert.match(bar, /bar\.append\(home\);/); assert.doesNotMatch(bar, /g-prog|settings/);
    assert.match(main, /card\.classList\.toggle\('more', scroll\.scrollHeight - scroll\.scrollTop - scroll\.clientHeight > 2\)/);
    assert.doesNotMatch(read('src/games/game.css'), /\.g-final \.g-body/);
});

test('B4R3 item 3: finalReport fails the three B4R2 faults (corner card, clipped verse, footnote button) and passes a centred card', async () => {
    const { finalReport } = await import('../../scripts/lib/hitcheck.mjs');
    const original = { document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, getComputedStyle: globalThis.getComputedStyle, window: (globalThis as any).window };
    const R = (l: number, t: number, r: number, b: number) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t });
    const run = async (W: number, H: number, o: { card: number[]; verse?: [number, number]; body?: [number, number]; oy?: string; fn?: boolean; more?: boolean; size?: number; next?: number[] }) => {
        const v = { scrollHeight: o.verse?.[0] ?? 100, clientHeight: o.verse?.[1] ?? 100, querySelector: () => o.fn ? {} : null, __cs: { fontSize: `${o.size ?? (W >= 768 ? 22 : 19)}px` } };
        const body = { scrollHeight: o.body?.[0] ?? 150, clientHeight: o.body?.[1] ?? 150, scrollTop: 0, __cs: { overflowY: o.oy ?? 'auto' } };
        const card = { getBoundingClientRect: () => R(o.card[0]!, o.card[1]!, o.card[2]!, o.card[3]!), querySelector: (s: string) => s === '.g-final-scroll' ? body : null, querySelectorAll: () => [v], classList: { contains: () => !!o.more } };
        const n = o.next ?? [W / 2 - 160, H - 76, W / 2 + 160, H - 20], next = { checkVisibility: () => true, getBoundingClientRect: () => R(n[0]!, n[1]!, n[2]!, n[3]!) };
        Object.assign(globalThis, { window: {}, innerWidth: W, innerHeight: H, getComputedStyle: (x: any) => x.__cs, document: { querySelector: (s: string) => s === '.g-final' ? card : s === '.g-final-next .g-btn' ? next : null, querySelectorAll: () => [] } });
        try { return await finalReport({ evaluate: (fn: () => unknown) => fn() }) as string[]; } finally { Object.assign(globalThis, original); }
    };
    assert.deepEqual(await run(1440, 900, { card: [440, 300, 1000, 600] }), []);
    assert.deepEqual(await run(375, 812, { card: [16, 250, 359, 560], next: [16, 736, 359, 792] }), []);
    assert.deepEqual(await run(667, 375, { card: [54, 62, 614, 309], body: [300, 220], more: true, next: [174, 321, 494, 365] }), [], 'a long text scrolls inside with the fade');
    assert.ok((await run(1440, 900, { card: [29, 84, 409, 279] })).some(m => /off centre/.test(m)), 'B4R2: a 195 px card in the top left corner');
    assert.ok((await run(375, 812, { card: [16, 250, 359, 560], verse: [140, 100], next: [16, 736, 359, 792] })).some(m => /verse is clipped/.test(m)), 'B4R2: the last English line sliced');
    assert.ok((await run(812, 375, { card: [126, 62, 686, 309], body: [300, 220], oy: 'hidden', next: [246, 321, 566, 365] })).some(m => /clips its text/.test(m)), 'B4R2: Russian hidden in landscape');
    assert.ok((await run(812, 375, { card: [126, 62, 686, 309], body: [300, 220], next: [246, 321, 566, 365] })).some(m => /no fade/.test(m)), 'hidden text with no sign of more');
    assert.ok((await run(375, 812, { card: [16, 250, 359, 560], fn: true, next: [16, 736, 359, 792] })).some(m => /footnote marker/.test(m)), 'B4R2: the black "1" button in the Chinese verse');
    assert.ok((await run(1440, 900, { card: [440, 300, 1000, 600], size: 19 })).some(m => /verse type/.test(m)));
});

test('B4R3 item 16 (R2-P2-14): Home\'s Games shelf sits in the page gutter; the check refuses a server that is not the gallery surface and shoots each shelf whole', () => {
    const home = read('src/gallery/home.ts'), homeCss = read('src/gallery/home.css'), chrome = read('src/gallery/chrome.css'), plugin = read('scripts/lib/vite-gallery-surface.mjs'), check = read('scripts/check-home-collection.mjs');
    // the shelf is a section of .hm-body, whose side padding is the gutter; the gutter is 16 px on a phone
    assert.match(home, /document\.getElementById\('hm-walks'\)\?\.closest\('section'\)\?\.after\(shelf\);/);
    assert.match(read('home.html'), /<div class="hm-body">[\s\S]*<section class="hm-walks" aria-labelledby="hm-walks-h">/);
    assert.match(homeCss, /\.hm-body \{ padding: var\(--sp-5\) calc\(var\(--gutter\) \+ var\(--safe-right\)\) calc\(var\(--sp-5\) \+ var\(--safe-bottom\)\) calc\(var\(--gutter\) \+ var\(--safe-left\)\);/);
    assert.match(chrome, /--gutter: 16px;/);
    // why the B4R2 shots had none: --gutter and the plates live in chrome.css, which only the gallery surface injects
    assert.doesNotMatch(homeCss + read('src/tokens.css'), /--gutter\s*:/, 'the token is defined in chrome.css alone');
    assert.match(plugin, /if \(SURFACE !== 'gallery'\) return \[\];/); assert.match(plugin, /<link rel="stylesheet" href="\/src\/gallery\/chrome\.css">/);
    assert.match(read('package.json'), /"dev:gallery": "VITE_SURFACE=gallery vite"/);
    // the check: surface, gutter, sideways scroll, 16:9 tiles, both sizes; shots of each shelf
    assert.match(check, /if \(root\.dataset\.surface !== 'gallery'\) return \['this is not the gallery surface/);
    assert.match(check, /const want = |want = innerWidth >= 1100 \? 32 : innerWidth >= 768 \? 24 : 16/);
    assert.match(check, /if \(root\.scrollWidth > innerWidth \+ 1\) bad\.push\(`the page scrolls sideways/);
    assert.match(check, /for \(const \[gw, gh\] of \[\[390, 844\], \[1440, 900\]\]\) for \(const theme of \['light', 'paper', 'dark'\]\) for \(const full of \[true, false\]\)/);
    assert.match(check, /-\$\{i \+ 1\}-shelf\.png/); assert.match(check, /fullPage: true/);
});

test('B4R3 item 18 (R2-P2-16): a green layout run says what it measured, and a run that measured too little is a failure', async () => {
    const check = read('scripts/check-game-layout.mjs'), lib = read('scripts/lib/hitcheck.mjs');
    assert.match(check, /const measured = \{ states: 0, controls: 0, labelSpans: 0, momentRects: 0, finalVerses: 0, finishCards: 0, momentCards: 0, finalCards: 0, bows: 0 \};/);
    assert.match(check, /console\.log\(`MEASURED: \$\{measured\.states\} states; \$\{measured\.controls\} controls hit-tested; \$\{measured\.labelSpans\} label spans; \$\{measured\.finishCards\} finish cards; \$\{measured\.momentCards\} stage-end cards \(\$\{measured\.momentRects\} rectangles\); \$\{measured\.finalCards\} final cards \(\$\{measured\.finalVerses\} verses\); \$\{measured\.bows\} bows`\);/);
    assert.match(check, /for \(const \[k, min\] of \[\['controls', 3000\], \['labelSpans', 400\], \['finishCards', \d+\], \['momentCards', \d+\], \['finalCards', 80\], \['finalVerses', 80\], \['bows', 64\]\]\) if \(measured\[k\] < min\) fails\.push\(/);
    assert.match(check, /await tally\(page\);/); assert.equal(check.split('await tally(page);').length - 1, 2, 'both the grid and the narrow pass are counted');
    for (const counter of ['__hitControls', '__labelSpans', '__momentRects', '__finalVerses']) assert.ok(lib.includes(`window.${counter} = (window.${counter} ?? 0) +`), counter);
    // the counters count: one finish card with four buttons adds four label spans
    const original = { document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, getComputedStyle: globalThis.getComputedStyle, window: (globalThis as any).window };
    const win: any = {}, box = { left: 16, top: 500, right: 359, bottom: 556, width: 343, height: 56 };
    const btn = () => ({ scrollWidth: 100, clientWidth: 100, textContent: 'x', checkVisibility: () => true, getBoundingClientRect: () => box, querySelectorAll: () => [{ scrollWidth: 50, clientWidth: 50, __cs: { textOverflow: 'clip', whiteSpace: 'normal', overflowX: 'visible', overflowY: 'visible' } }], querySelector: () => null });
    const f = { getBoundingClientRect: () => ({ height: 300, width: 375, left: 0 }), scrollHeight: 300, clientHeight: 300, className: 'g-finish', querySelector: () => null, querySelectorAll: (sel: string) => sel === '.g-btn' ? [btn(), btn(), btn(), btn()] : [] };
    Object.assign(globalThis, { window: win, innerWidth: 375, innerHeight: 812, getComputedStyle: (n: any) => n.__cs ?? { overflowY: 'visible' }, document: { querySelector: (sel: string) => sel === '.g-finish' ? f : null, createRange: () => ({ selectNodeContents() { }, getClientRects: () => [{ left: 40, top: 510, right: 300, bottom: 530, width: 260 }] }) } });
    try { assert.deepEqual(await finishReport({ evaluate: (fn: () => unknown) => fn() }), []); assert.equal(win.__labelSpans, 4); } finally { Object.assign(globalThis, original); }
});
