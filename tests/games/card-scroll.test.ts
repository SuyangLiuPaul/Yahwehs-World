import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cssRules } from './helpers.ts';
const rules = cssRules(readFileSync(new URL('../../src/games/game.css', import.meta.url), 'utf8'));

test('W16: nothing in the verse card scrolls sideways: every scroller of its body scrolls up and down only, and a long phrase wraps inside it', () => {
    const body = rules.filter(r => /\.g-body(>div)?$/.test(r.selector));
    let scrollers = 0;
    for (const r of body) for (const [, prop, value] of r.body.matchAll(/(?:^|;)(overflow(?:-[xy])?):([^;]+)/g)) {
        if (!/auto|scroll/.test(value!)) continue;
        scrollers++;
        assert.ok(prop === 'overflow' && value === 'hidden auto' || rules.slice(rules.indexOf(r) + 1).some(l => l.media === '' && l.selector === r.selector && l.body === 'overflow-x:hidden'), `${r.media} ${r.selector}{${prop}:${value}}: "overflow:auto" and a lone overflow-y both let it scroll sideways`);
    }
    assert.ok(scrollers >= 3, `${scrollers} scrollers`);
    assert.ok(rules.some(r => r.media === '' && r.selector === '.take' && /max-width:calc\(100% - \.08em\);overflow-wrap:break-word/.test(r.body)));
});
