import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R2 item 6: the knock\'s upper bar modes carry the review table\'s gains (.7, .45, .25)', () => {
    const synth = read('scripts/audio/synth-foley.py');
    assert.match(synth, /\(410, \.025, \.7\), \(730, \.015, \.45\), \(1180, \.010, \.25\)\]: place\(knock/);
    assert.doesNotMatch(synth, /\(410, \.025, \.9\)/);
});

test('B4R2 item 7: s5.2 carries the oxen note first and the altar-ramp note second, in en, zh and ru; zh-Hant comes from the build table', () => {
    const temple = JSON.parse(read('src/games/data/temple.json'));
    const q = temple.stages.flatMap((s: any) => s.quests).find((q: any) => q.id === 's5.2');
    assert.equal(q.interp.length, 2);
    assert.match(q.interp[0].en, /no size or form for the oxen/);
    assert.equal(q.interp[1].en, 'The approach to the bronze altar is not described in Kings or Chronicles; the game draws a ramp.');
    assert.equal(q.interp[1].zh, '列王纪和历代志都没有描述上铜坛的路；游戏画了一道斜坡。');
    assert.equal(q.interp[1].ru, 'Как всходили на медный жертвенник, ни Царств, ни Паралипоменон не описывают; игра рисует пологий подъём.');
    assert.match(read('handoff/games/CONTENT.md'), /здесь то и другое выбрано нами\.<br>\*\*en\*\* The approach to the bronze altar/);
    // the ramp the note speaks of is still drawn
    assert.match(read('src/games/games/temple/world.ts'), /interpretive ramp/);
});

test('B4R2 item 7: every zh reading in the three games reaches a 繁體 reader as OpenCC writes it (历代志 -> 歷代志, 这里 -> 這裡, 只 -> 隻)', async () => {
    const OpenCC: any = await import('opencc-js');
    const cc = OpenCC.Converter({ from: 'cn', to: 'tw' });
    const table = JSON.parse(read('public/data/zh-hant.json')) as { phrases: Record<string, string>; chars: Record<string, string> };
    const RUN = /[　-〿一-鿿！-･]+/g;   // as src/locale.ts hant()
    const hant = (s: string) => table.phrases[s] ?? s.replace(RUN, run => table.phrases[run] ?? [...run].map(c => table.chars[c] ?? c).join(''));
    let n = 0;
    const walk = (o: any) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'zh' && typeof v === 'string') { n++; assert.equal(hant(v), cc(v)); } else walk(v); } };
    for (const g of ['ark', 'tabernacle', 'temple']) walk(JSON.parse(read('src/games/data/' + g + '.json')));
    assert.ok(n >= 187, n + ' readings checked');
    assert.equal(hant('列王纪和历代志都没有描述上铜坛的路；游戏画了一道斜坡。'), '列王紀和歷代志都沒有描述上銅壇的路；遊戲畫了一道斜坡。');
});
