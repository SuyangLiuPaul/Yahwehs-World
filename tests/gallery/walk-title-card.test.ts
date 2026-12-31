// The big title that opens each stop lies at the top of a phone's screen, under Home, not over the stop's subject (W10).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WALK_NAV_CSS } from '../../scripts/lib/walk-navigation.mjs';

const css = readFileSync(new URL('../../src/walk/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** #walk-card's declarations as a window of this size gets them, later ones winning (every rule has the same weight). */
function card(width: number, height: number): Record<string, string> {
  const out: Record<string, string> = {};
  const hits = (query: string) => query.split(',').some((q) => [...q.matchAll(/\((max|min)-(width|height):\s*(\d+)px\)/g)].length > 0
    && [...q.matchAll(/\((max|min)-(width|height):\s*(\d+)px\)/g)].every(([, m, d, n]) => (m === 'max' ? (d === 'width' ? width : height) <= +n! : (d === 'width' ? width : height) >= +n!)));
  for (const m of css.matchAll(/@media ([^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}|([^{}@]+)\{([^{}]*)\}/g)) {
    const rules = m[1] ? (hits(m[1]) ? [...m[2]!.matchAll(/([^{}]+)\{([^{}]*)\}/g)] : []) : [[m[0], m[3]!, m[4]!]];
    for (const [, sel, body] of rules) if (sel!.trim() === '#walk-card') {
      for (const d of body!.split(';')) { const i = d.indexOf(':'); if (i > 0) out[d.slice(0, i).trim()] = d.slice(i + 1).trim(); }
    }
  }
  return out;
}

test('on a phone, upright or on its side, the title stands at the top and clear of Home and the safe area', () => {
  const home = /\.walk-leave\{position:fixed;top:calc\(env\(safe-area-inset-top,0px\) \+ (\d+)px\)[^}]*min-height:(\d+)px/.exec(WALK_NAV_CSS)!;
  const under = +home[1]! + +home[2]!;
  for (const [w, h] of [[380, 714], [380, 667], [320, 568], [667, 375], [844, 390]] as const) {
    const c = card(w, h), top = /^calc\(var\(--safe-top, 0px\) \+ (\d+)px\)$/.exec(c.top ?? '');
    assert.equal(c.bottom, 'auto', `${w}x${h}: ${c.bottom}`);
    assert.ok(top && +top[1]! >= under + 8, `${w}x${h}: top ${c.top}, Home ends at ${under}`);
  }
});

test('a tablet and a desktop keep it in the lower left, over the panel', () => {
  for (const [w, h] of [[768, 1024], [1024, 768], [1440, 900]] as const) {
    const c = card(w, h);
    assert.equal(c.top, undefined); assert.match(c.bottom!, /--walk-hud-h/);
  }
});
