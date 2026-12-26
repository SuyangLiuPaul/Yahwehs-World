import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cssRules as rules } from './helpers.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('src/games/game.css'), all = rules(css);
const last = (media: string, selector: string) => all.filter(r => r.media === media && r.selector === selector).map(r => r.body).at(-1) ?? '';

test('B4R4 item 1 (R3-P1-3): on a tablet the stage-end card lies inside the screen, upright and on its side', () => {
    const P = '@media(min-width:768px) and (max-width:1099px) and (orientation:portrait)', L = '@media(min-width:768px) and (max-width:1099px) and (orientation:landscape) and (min-height:541px)';
    assert.equal(last(P, '.g-moment'), 'left:50%;width:min(520px,calc(100% - 48px))');
    assert.equal(last(L, '.g-moment'), 'left:calc(409px + (100% - 409px)/2);width:min(520px,calc(100% - 409px - 24px))');
    // these rules come after the older band rule (same specificity: the later one wins), and the base rule centres with translateX(-50%)
    assert.ok(css.lastIndexOf(P) > css.indexOf('@media(min-width:768px) and (max-width:1099px){.g-moment{left:calc(409px'));
    assert.match(css, /\.g-moment,\.g-finish,\.g-start\{left:50%;transform:translateX\(-50%\)/);
    // the arithmetic of the two rules: the card's box at every width of the band
    for (let W = 768; W <= 1099; W++) {
        const wp = Math.min(520, W - 48), lp = W / 2 - wp / 2; assert.ok(lp >= 24 && lp + wp <= W - 24, `portrait ${W}`);
        const wl = Math.min(520, W - 409 - 24), cl = 409 + (W - 409) / 2, ll = cl - wl / 2; assert.ok(ll >= 409 && ll + wl <= W - 12, `landscape ${W}: ${ll}..${ll + wl}`);
    }
    // B4R3's state at 768: a 520 px card centred in the 359 px right of the verse card ran 80 px off the screen
    assert.ok(409 + 359 / 2 + 260 > 768 + 79);
    // the landscape phone's docked card is untouched (a stronger selector), and the band rule does not reach under 541 px of height
    assert.match(css, /@media\(max-height:480px\) and \(orientation:landscape\)\{\n\.g-ui \.g-moment,/);
    const check = read('scripts/check-game-layout.mjs');
    assert.match(check, /\[\[768, 1024\], \[820, 1180\], \[1024, 768\]\]\.map\(\(\[w, h\]\) => \(\{ kind: 'stage-end'/);
    assert.match(check, /\['momentCards', 72\]/);
});

test('B4R4 item 2 (R3-P2-3): the Walk button is 52 px for one line and grows only when its label wraps; no special case by height', () => {
    const gold = all.filter(r => r.selector === '.g-finish .g-row .g-btn--gold' && /max-width:479px/.test(r.media));
    assert.equal(gold.length, 1, 'one rule for all phones'); assert.equal(gold[0]!.media, '@media(max-width:479px)');
    assert.equal(gold[0]!.body, 'min-height:52px;padding:8px 12px;line-height:1.2');
    assert.doesNotMatch(css, /min-height:56px;font-size:16px/, 'the 667-high special case is removed');
    assert.match(last('', '.g-finish .g-btn'), /height:auto/);
    // one line: 52 px. Two lines at the phone sizes of type (17 and 19 px, line-height 1.2, 2 px border each side): 61 to 66 px
    for (const f of [17, 19]) { const two = 2 * f * 1.2 + 16 + 4; assert.ok(two > 52 && two >= 60 && two <= 66, `${f}px: ${two}`); assert.ok(f * 1.2 + 16 + 4 <= 52); }
    // 360 x 740: the card was 354 px (48 %); 12 px come off the button and the tight paddings take at least 10 more
    const tight = all.filter(r => r.media === '@media(max-width:479px) and (min-height:701px) and (max-height:760px)');
    assert.ok(tight.some(r => r.selector === '.g-finish' && /padding:10px 16px/.test(r.body)));
    assert.ok(354 - 12 - 8 - 2 <= 740 * .46);
});
