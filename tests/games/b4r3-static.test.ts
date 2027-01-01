import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { UI, HANT } from '../../src/games/ui/strings.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const data = (g: string) => JSON.parse(read(`src/games/data/${g}.json`));
const quest = (g: string, id: string) => data(g).stages.flatMap((s: any) => s.quests).find((q: any) => q.id === id);
const CYRILLIC = /[Ѐ-ӿ]/;

test('B4R3 item 15 (R2-P2-13): each language\'s note speaks of its own card; none names another language\'s edition', () => {
    const other: Record<string, RegExp> = { en: /Russian card|Chinese card|和合本|Synodal|\bBSB\b/, zh: /BSB|俄文|Synodal|英文卡/, ru: /BSB|和合本|Синодальн|русской карточке|китайск|английск/ };
    let n = 0;
    for (const g of ['ark', 'tabernacle', 'temple']) {
        const walk = (o: any, path: string): void => {
            if (!o || typeof o !== 'object') return;
            if (typeof o.en === 'string' && typeof o.zh === 'string' && typeof o.ru === 'string') {
                for (const l of ['en', 'zh', 'ru']) { n++; assert.doesNotMatch(o[l], other[l]!, `${g} ${path} ${l}: ${o[l].slice(0, 60)}`); }
                assert.doesNotMatch(o.en, CYRILLIC, `${g} ${path}: Russian words in the English note`); assert.doesNotMatch(o.zh, CYRILLIC, `${g} ${path}: Russian words in the Chinese note`);
                return;
            }
            for (const [k, v] of Object.entries(o)) if (k !== 'takes') walk(v, `${path}.${k}`);
        };
        walk(data(g), g);
    }
    assert.ok(n > 500, `${n} strings read`);
    const a43 = quest('ark', 'a4.3').interp; assert.equal(a43.length, 1);
    assert.equal(a43[0].en, 'The text can be read as seven or as seven pairs; the game shows seven pairs. Kinds are examples.');
    assert.equal(a43[0].zh, '原文可理解为七只或七对；本卡写七公七母，游戏也显示七对。种类是示例。');
    assert.equal(a43[0].ru, 'В карточке «по семи» — можно понять как семь или семь пар; игра показывает семь пар. Виды — примеры.');
    // each note matches its own card: the Chinese take is 七公七母, the Russian «по семи», the English "seven pairs"
    const takes = quest('ark', 'a4.3').takes; assert.equal(takes['cuvs-yhwh'][0].text, '七公七母'); assert.equal(takes['rst-yhwh'][0].text, 'по семи'); assert.equal(takes['bsb-yhwh'][0].text, 'seven pairs');
    const a3 = data('ark').stages.find((s: any) => s.id === 'a3').learn;
    assert.match(a3.en, /This card speaks of a roof, with the walls finished a cubit from the top; the verse can also be read as an opening for light, a cubit high\./);
    assert.match(a3.zh, /本卡的经文说留透光处，高一肘；这一句也可理解为造顶，墙在离顶一肘处完成。/);
    assert.match(a3.ru, /В карточке — отверстие, сведённое в локоть вверху; это место можно понять и как кровлю со стенами, доведёнными до локтя от верха\./);
    // and each says what its own card says (Gen 6:16 in that edition)
    const cards = JSON.parse(read('public/data/games/ark-cards.json'));
    const v616 = (ed: string) => (Object.values(cards) as any[]).flatMap(q => q[ed] ?? []).find((c: any) => c.ref?.b === 1 && c.ref.c === 6 && c.ref.v[0] <= 16 && c.ref.v[1] >= 16);
    assert.match(v616('bsb-yhwh').text, /roof/); assert.match(v616('cuvs-yhwh').text, /透光处/); assert.match(v616('rst-yhwh').text, /отверстие/);
    // CONTENT.md, the source the data is checked against, carries the same lines
    const content = read('handoff/games/CONTENT.md'); assert.ok(content.includes(a43[0].en) && content.includes(a43[0].zh) && content.includes(a43[0].ru) && content.includes(a3.en) && content.includes(a3.zh) && content.includes(a3.ru));
});

test('B4R3 item 15 (R2-P3-6): s6.2 says that the inner room is not shown and why the pole ends are, in every language', () => {
    const q = quest('temple', 's6.2'); assert.equal(q.interp.length, 1);
    assert.equal(q.interp[0].en, 'The inner room is not shown. The text says the ends of the poles could be seen from the Holy Place (1 Kings 8:8).');
    assert.equal(q.interp[0].zh, '内殿没有画出来。经文说，杠头在内殿前的圣所可以看见（列王纪上8:8）。');
    assert.equal(q.interp[0].ru, 'Давир не показан. В тексте сказано: головки шестов видны были из святилища (3 Царств 8:8).');
    assert.ok(q.refs.some((r: any) => r.b === 11 && r.c === 8 && r.v[0] === 8), '1 Kings 8:8 is one of the quest\'s own verses');
    // the note uses the words of each edition's own 1 Kgs 8:8 (the chip)
    const cards = JSON.parse(read('public/data/games/temple-cards.json'))['s6.2'], v8 = (ed: string) => cards[ed].find((c: any) => c.ref.v[0] === 8).text;
    assert.match(v8('cuvs-yhwh'), /杠头在内殿前的圣所可以看见/); assert.match(v8('rst-yhwh'), /головки шестов видны были из святилища/); assert.match(v8('bsb-yhwh'), /poles/i);
    assert.ok(read('handoff/games/CONTENT.md').includes('| `interp: true`<br>**en** The inner room is not shown. The text says the ends of the poles could be seen from the Holy Place (1 Kings 8:8).<br>**zh** 内殿没有画出来。'));
    // 繁體: the table converts it as OpenCC does
    const table = JSON.parse(read('public/data/zh-hant.json')), RUN = /[　-〿一-鿿！-･]+/g;
    const hant = (s: string) => table.phrases[s] ?? s.replace(RUN, (run: string) => table.phrases[run] ?? [...run].map(c => table.chars[c] ?? c).join(''));
    assert.equal(hant(q.interp[0].zh), '內殿沒有畫出來。經文說，槓頭在內殿前的聖所可以看見（列王紀上8:8）。');
});

test('B4R3 item 15 (R2-P3-1): in 繁體 the Settings title is 設定', () => {
    assert.equal(HANT.settings, '設定'); assert.equal(UI.settings[1], '设置', 'Simplified keeps 设置');
    assert.match(read('src/games/ui/strings.ts'), /return fullLocale\(\) === 'zh-Hant' && HANT\[key\] \? HANT\[key\]! : t\(w\[0\], w\[1\], w\[2\]\);/);
    const main = read('src/games/main.ts'); assert.match(main, /sheet\.open\(label\('settings'\), content,/); assert.match(main, /ibtn\('settings', label\('settings'\),/);
    assert.doesNotMatch(main + read('src/games/ui/strings.ts'), /設置/);
});

test('B4R3: no Scripture text was touched: the card files and the reader are as they were at the start of the round', () => {
    // The Scripture text itself stays pinned where this round found it: no card file may differ, ever, whatever else is built.
    // (A new game brings a new file of its own, which this does not look at: tests/games/field.test.ts holds those to the editions.)
    // 7df65942 was live on 2027-01-01 and had passed against 352ea5e, whose files were lost with a damaged disk
    assert.equal(execFileSync('git', ['diff', '--name-only', '--diff-filter=MDRT', '7df65942', '--', 'public/data/games'], { encoding: 'utf8' }).trim(), '', 'no card file differs from the tip the round started on');
    /* The reader's own code was re-pinned on 2026-12-27 to f9bd56d, this round's base. Between 352ea5e and f9bd56d two commits of the reader's
       work changed it on purpose — 2da34ef (F6: save a reader's explicit choice without persisting a shared link's settings) and 60d6f46
       (F8: retire the duplicate book cache) — and neither touches a word of Scripture. The games branch itself changes nothing here. */
    // Re-pinned 2027-01-01 to f5fb9390 (world/jan1-ends, navigation, not the games): view.ts closes an open sheet on going back and says when a
    // link names no such place; strings.ts gains that one line. No word of Scripture is in either.
    // Re-pinned 2027-01-01 to 050d0335 (world/jan1-ends): Back closes an open sheet (chrome.ts asks back-close.ts; view.ts lets a chapter picked
    // from a sheet take the sheet's history entry). No word of Scripture is in either.
    assert.equal(execFileSync('git', ['diff', '--name-only', '050d0335', '--', 'src/reader'], { encoding: 'utf8' }).trim(), '', 'the games round leaves the reader alone');
    // the names are Yahweh, 雅伟, 雅偉, Яхве; none of the forbidden forms in what this round wrote
    for (const f of ['src/games/ui/strings.ts', 'src/games/games/tabernacle/furniture.ts', 'src/games/engine/water.ts', 'src/games/games/temple/parts.ts']) assert.doesNotMatch(read(f), /\bLORD\b|耶和华|耶和華|上帝|Господь|Jehovah|Trinity|位格|三位一体|Троиц/);
});

test('B4R3 item 15: the tabernacle\'s covering note names its own card\'s word for the outer skin', () => {
    const learn = data('tabernacle').stages[2].learn;
    assert.match(learn.en, /an outer covering of fine leather \(other editions name this skin differently\)/);
    assert.match(learn.zh, /最外一层是海狗皮（各译本对这种皮的叫法不同）/);
    assert.match(learn.ru, /верхний покров из кож синих \(в других изданиях эта кожа названа иначе\)/);
    const cards = JSON.parse(read('public/data/games/tabernacle-cards.json')), all = (ed: string) => (Object.values(cards) as any[]).flatMap(q => q[ed] ?? []).map((c: any) => c.text).join(' ');
    assert.match(all('bsb-yhwh'), /fine leather/); assert.match(all('cuvs-yhwh'), /海狗皮/); assert.match(all('rst-yhwh'), /кож синих/);
});
