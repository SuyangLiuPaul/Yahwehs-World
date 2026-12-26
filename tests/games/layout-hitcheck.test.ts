import test from 'node:test';
import assert from 'node:assert/strict';
import { hitReport, verseTapReport } from '../../scripts/lib/hitcheck.mjs';

// Detector unit fixtures. Real CSS layout/elementFromPoint checks remain in check-game-layout.mjs.
// In particular, centres alone miss an overlap along two controls' edges.
async function scan(width: number, height: number, boxes: number[][][], take = false) {
    const original = { document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, getComputedStyle: globalThis.getComputedStyle };
    const body = {}, ui = {}, style = { display: 'block', visibility: 'visible', opacity: '1', overflowY: 'visible' };
    const controls = boxes.map((rects, i) => ({
        tagName: 'BUTTON', dataset: { k: `control-${i}` }, className: take ? 'take' : 'g-icon', textContent: '', parentElement: body,
        getAttribute: () => '', closest: (s: string) => s.includes('.g-ui') ? ui : null,
        matches: (s: string) => s === '.take' && take,
        contains(el: unknown) { return el === this; },
        getClientRects: () => rects.map(([x, y, w, h]) => ({ left: x, top: y, right: x! + w!, bottom: y! + h!, width: w, height: h }))
    }));
    Object.assign(globalThis, { innerWidth: width, innerHeight: height, getComputedStyle: () => style, document: {
        body, querySelector: () => null, querySelectorAll: (s: string) => s === '.g-scrim' ? [] : controls,
        elementFromPoint: (x: number, y: number) => controls.findLast(el => el.getClientRects().some(r => x >= r.left! && x <= r.right && y >= r.top! && y <= r.bottom))
    } });
    try { return await hitReport({ evaluate: (fn: () => unknown) => fn() }); }
    finally { Object.assign(globalThis, original); }
}

test('overlap detector accepts separated controls at every required viewport', async () => {
    for (const [w, h] of [[390, 844], [375, 667], [375, 812], [768, 1024], [1024, 768], [844, 390], [1440, 900]]) {
        assert.deepEqual(await scan(w!, h!, [[[20, h! - 60, 44, 44]], [[80, h! - 60, 44, 44]]]), []);
    }
});
test('overlap detector rejects both a covered centre and an edge overlap whose centres remain hittable', async () => {
    assert.ok((await scan(768, 1024, [[[600, 900, 44, 44]], [[600, 900, 100, 56]]])).some((m: string) => m.includes('covered')));
    const bad = await scan(768, 1024, [[[600, 900, 44, 44]], [[640, 900, 44, 44]]]);
    assert.ok(bad.some((m: string) => m.includes('overlaps')));
    assert.ok(!bad.some((m: string) => m.includes('covered')));
});
test('wrapped inline takes are checked at every fragment, including overlap with another take', async () => {
    const bad = await scan(390, 844, [[[20, 100, 80, 20], [20, 130, 80, 20]], [[70, 130, 80, 20]]], true);
    assert.ok(bad.some((m: string) => m.includes('overlaps')));
});

test('verse containment rejects a fully scrolled-out take and a clipped wrapped fragment at both phone sizes', async () => {
    const original = { document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, getComputedStyle: globalThis.getComputedStyle };
    const rect = (top: number, bottom: number) => ({ left: 20, right: 340, top, bottom });
    try {
        for (const [width, height] of [[390, 844], [375, 667]]) {
            let fragments = [rect(130, 150)];
            const card = { getBoundingClientRect: () => rect(66, 300), querySelectorAll: () => [take] };
            const clip = { parentElement: card, getBoundingClientRect: () => rect(110, 280) };
            const take = { dataset: { take: '0:take' }, parentElement: clip, getClientRects: () => fragments };
            Object.assign(globalThis, { innerWidth: width, innerHeight: height, getComputedStyle: () => ({ overflowY: 'auto', overflowX: 'hidden' }), document: { querySelector: () => card } });
            const scan = () => verseTapReport({ evaluate: (fn: () => unknown) => fn() });
            assert.deepEqual(await scan(), []);
            fragments = [rect(310, 330)]; assert.equal((await scan()).length, 1, 'invisible centre cannot escape the check');
            fragments = [rect(130, 150), rect(270, 290)]; assert.equal((await scan()).length, 1, 'second wrapped fragment clips');
        }
    } finally { Object.assign(globalThis, original); }
});
