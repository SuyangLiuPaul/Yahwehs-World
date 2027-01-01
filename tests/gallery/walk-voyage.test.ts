// Paul's voyage (voyage.html, Acts 27; 28:1): the order of the chapter, all 276 on the ship and on the beach, a ship with nothing sticking out through
// her sides, a way over her decks, cameras that stand clear, and what is told in words only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import './fixtures/walk-builders.ts';
const { boardFloors, boardWalls, deck, half, HATCH, HOLD, HOUSE, inside, malta, STAIR, STEPS } = await import('../../src/walk/voyage-plan.ts');
const { ORDER, OUTSIDE, STATE_OF_STOP, STATES } = await import('../../src/walk/voyage-states.ts');
const { CROWD_NOTE, VOYAGE_TOUR } = await import('../../src/walk/voyage-tour.ts');
const { clearFor, VOYAGE_PHONE } = await import('../../src/walk/voyage-views.ts');
const { ALL, PAUL, voyageLists } = await import('../../src/walk/voyage-people.ts');
const { buildShip } = await import('../../src/walk/voyage-ship.ts');
const { OPEN_WALKS, WALKS } = await import('../../src/gallery/walks.ts');

const read = (f: string) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), none = () => false, open = Object.fromEntries(STATES.map((s) => [s, none])) as unknown as Parameters<typeof voyageLists>[1]['clear'];
const clear = (phone: boolean) => Object.fromEntries(STATES.map((s) => [s, clearFor(VOYAGE_TOUR, phone, VOYAGE_TOUR.flatMap((_, i) => STATE_OF_STOP(i) === s && (!OUTSIDE.includes(i) || i === 10) ? [i] : []), s === 'beach' ? 16 : s === 'cables' ? 6.2 : 4.4)])) as typeof open;

test('the days go on in the order of the chapter', () => {
  assert.equal(VOYAGE_TOUR.length, ORDER.length); let last = 0;
  VOYAGE_TOUR.forEach((s, i) => { const at = STATES.indexOf(STATE_OF_STOP(i)); assert.ok(at >= last, `stop ${i + 1} goes back`); last = at; assert.ok(i === 0 || s.cut, `stop ${i + 1} would fly through the ship`); });
  const verse = VOYAGE_TOUR.map((s) => +/Acts 27:(\d+)/.exec(s.ref)![1]!); assert.deepEqual([...verse.slice(3)].sort((a, b) => a - b), verse.slice(3));
});
test('all 276 stand on the ship before daybreak and on the beach on a wide screen; a phone shows fewer and says so', () => {
  const wide = voyageLists(false, { clear: clear(false), blocks: [] }), small = voyageLists(true, { clear: clear(true), blocks: [] });
  for (const s of ['dawn', 'beach'] as const) { assert.equal(wide.lists[s].length + wide.casts(s), ALL, s); const n = small.lists[s].length + small.casts(s); assert.ok(n >= 100 && n < ALL, `${s} on a phone: ${n}`); }
  assert.equal(ALL, 276); assert.match(CROWD_NOTE.all.en, /276/); assert.match(CROWD_NOTE.some.en, /fewer/); assert.match(read('voyage.html'), /about 100 people stand for the 276/);
  assert.equal(small.lists.dawn.length + small.casts('dawn'), 100); assert.equal(small.lists.beach.length + small.casts('beach'), 100);
});
test('everybody has something under his feet, and nobody is in deep water', () => {
  for (const phone of [true, false]) { const { lists } = voyageLists(phone, { clear: clear(phone), blocks: [] }); for (const s of STATES) for (const p of lists[s]) for (const [x, y, z] of p.path ?? [[p.x, p.y, p.z]] as [number, number, number][]) {
    if (s === 'beach') { assert.ok(Math.abs(y - malta(x, z)) < 0.2, `${s} ${x}`); assert.ok(y > -1.75, `${s}: ${(-0.55 - y).toFixed(2)} m deep at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
    else { const on = [deck(x), HOUSE.top, HOLD.floor].some((f) => Math.abs(f - y) < 0.01); assert.ok(on, `${s}: ${x}, ${y}`); assert.ok(Math.abs(z) < inside(x), `${s}: through the side at ${x}`); } } }
});
test('the hold has an open way from the stair to its fore end, and nobody stands in the stair', () => {
  for (const phone of [true, false]) { const { lists } = voyageLists(phone, { clear: clear(phone), blocks: [] }); for (const s of STATES) { const below = lists[s].filter((p) => p.y < 1 && s !== 'beach');
    for (const p of below) assert.ok(!(p.x > STAIR.x - STAIR.steps * STAIR.tread - 0.3 && p.x < STAIR.x + 0.3 && p.z > STAIR.z0 - 0.2 && p.z < STAIR.z1 + 0.2), `${s}: somebody in the stair at ${p.x}, ${p.z.toFixed(2)}`);
    for (const p of below) assert.ok(p.z - 0.16 > 0.42 + 0.6 || p.z + 0.16 < 0.2, `${s}: somebody in the way at ${p.x}, ${p.z.toFixed(2)}`); } }
});
test('nothing of the hold comes out through her sides, and her boards lie at the water where she floats', () => {
  const ship = buildShip(true), v = new THREE.Vector3(); let n = 0;
  for (const p of ship.parts.filter((q) => /^(The hold|Decks|Frames)$/.test(q.o.name))) p.o.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes.position!; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (v.x < -17 || v.x > 16 || v.y > 3 || v.y < -0.7) continue; n++; assert.ok(Math.abs(v.z) <= half(v.x, v.y) + 0.08, `${p.o.name}: ${v.x.toFixed(1)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)} outside ${half(v.x, v.y).toFixed(2)}`); } });
  assert.ok(n > 2000, `${n}`);
  for (const s of STATES) { ship.set(s); const seen = ship.parts.filter((q) => q.o.visible).map((q) => q.o.name).join('|'); assert.equal(/four cables/i.test(seen), s === 'night' || s === 'dawn', s); assert.equal(/broken up/.test(seen), s === 'beach', s); assert.equal(/Ropes round/.test(seen), ['cables', 'night', 'dawn', 'beach'].includes(s), s); assert.equal(/foresail to the wind/.test(seen), s === 'beach', s); }
});
test('the decks have no hole, and the two stairs can be climbed', () => {
  for (const broken of [false, true]) { const floors = boardFloors(broken); for (let x = broken ? -6.8 : -12; x < 17; x += 0.31) for (const z of [-0.9, 0.9].map((k) => k * inside(x))) assert.ok(floors.some((b) => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z && Math.abs(b.max.y - deck(x)) < 0.1), `no deck at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
  assert.ok((deck(STAIR.x) - HOLD.floor) / STAIR.steps < 0.6); assert.ok((HOUSE.top - deck(HOUSE.x1)) / STEPS.n < 0.6); assert.ok(STAIR.z0 >= -HATCH.z);
});
test("the tour's cameras stand clear of the ship's walls and of the people", () => {
  for (const phone of [true, false]) { const { lists } = voyageLists(phone, { clear: clear(phone), blocks: [] }); VOYAGE_TOUR.forEach((s, i) => { if (OUTSIDE.includes(i) && i !== 10) return; const at = phone ? VOYAGE_PHONE[i]! : s, st = STATE_OF_STOP(i);
    for (const p of lists[st]) if (!p.path) assert.ok(Math.hypot(p.x - at.x, p.z - at.z) > 0.7 || Math.abs(p.y - (at.y! - 1.9)) > 1.7, `stop ${i + 1}: somebody at the camera`);
    if (i !== 10) for (const b of boardWalls({ boat: st === 'cables', broken: false, yard: st === 'storm' })) assert.ok(!b.containsPoint(new THREE.Vector3(at.x, at.y!, at.z)), `stop ${i + 1} is in the wood`); }); }
});
test('the angel, the soldiers\' plan and the swimmers are told in words only, and nobody is named but Paul', () => {
  const html = read('voyage.html'), src = ['people', 'ship', 'main', 'land', 'sea'].map((f) => read(`src/walk/voyage-${f}.ts`)).join('\n');
  for (const s of ['The verse tells it, and it is not drawn', 'This is told in words only', 'Not written; only likely', 'none is copied here']) assert.ok(html.includes(s), s);
  for (const m of src.matchAll(/name[:=] ?'([^']+)'/g)) assert.doesNotMatch(m[1]!, /angel|jesus|christ|god|luke|julius/i); assert.doesNotMatch(src, /addShaft|lightning/i);
  assert.match(VOYAGE_TOUR[6]!.note.en, /no angel is drawn/); assert.ok(PAUL.dawn && PAUL.cables && PAUL.harbour && !PAUL.storm);
});
test('the walk is listed, with its page and picture, and open', () => { assert.ok(WALKS.some((w) => w.id === 'voyage' && w.href === '/voyage.html')); assert.ok(OPEN_WALKS.includes('voyage')); assert.ok(readFileSync(new URL('../../public/walks/voyage.webp', import.meta.url)).length > 5000); });
test("the phrases the cards take from the chapter stand in the repository's own Bibles", () => {
  const text = (f: string) => (JSON.parse(read(`data/text/bible/${f}.json`)) as { id: string; text: string }[]).filter((v) => /^0440(27|28)/.test(v.id)).map((v) => v.text).join('\n'), zh = text('cuvs-yhwh'), en = text('bsb-yhwh'), ru = text('rst');
  const cards = VOYAGE_TOUR.map((s) => `${s.zh}${s.note.zh}`).join('\n') + read('voyage.html'), enCards = VOYAGE_TOUR.map((s) => `${s.en}${s.note.en}`).join('\n') + read('voyage.html');
  for (const q of ['一个也不失丧，惟独失丧这船', '太阳和星辰多日不显露', '第十四天夜间', '有岸可登', '船头胶住不动', '天渐亮的时候', '二百七十六个人', '掌船的和船主', '捆绑船底', '众人都得了救，上了岸', '那岛名叫马耳他', '佳澳', '友拉革罗']) { assert.ok(zh.includes(q), q); assert.ok(cards.includes(q), `not on a card: ${q}`); }
  for (const q of ['gave thanks to God in front of them all', 'bow stuck fast', 'four anchors from the stern', 'safely to land', 'Fair Havens', 'twenty fathoms']) { assert.ok(en.includes(q), q); assert.ok(enCards.includes(q), `not on a card: ${q}`); }
  for (const q of ['двести семьдесят шесть', 'четыре якоря', 'двадцать сажен', 'спаслись на землю', 'возблагодарил Бога перед всеми', 'Мелит']) assert.ok(ru.includes(q), q);
});
