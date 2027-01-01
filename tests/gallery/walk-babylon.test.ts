// Babylon of the exiles (2 Kings 24–25, Jeremiah 29, Psalm 137, Daniel 1–6): what the walk must keep true whatever is changed in it later.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';
const { BABYLON_TOUR } = await import('../../src/walk/babylon-tour.ts');
const { BABYLON_PHONE, clearFor } = await import('../../src/walk/babylon-views.ts');
const { STATE_OF_STOP, LIGHT_OF } = await import('../../src/walk/babylon-states.ts');
const P = await import('../../src/walk/babylon-plan.ts');
const { THREE_MEN, TOWARD } = await import('../../src/walk/babylon-people.ts');
const { isOpenWalk, WALKS } = await import('../../src/gallery/walks.ts');
const dir = new URL('../../src/walk/', import.meta.url), src = (f: string) => readFileSync(new URL(f, dir), 'utf8');
const files = readdirSync(dir).filter((f) => /^babylon-.*\.ts$/.test(f)), page = readFileSync('babylon.html', 'utf8');
const text = (b: string, n: number) => readFileSync(`public/data/reader/text/${b}/${n}.json`, 'utf8').replace(/<note:[^>]*>/g, '').replace(/\\"/g, '"');
const BOOKS = [12, 19, 24, 26, 27], bible = { en: BOOKS.map((n) => text('bsb-yhwh', n)).join('\n'), zh: BOOKS.map((n) => text('cuvs-yhwh', n)).join('\n'), ru: BOOKS.map((n) => text('rst-yhwh', n)).join('\n') };
/** letters only: quotation marks, italics and spaces differ between the files and the card */
const plain = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();

test('every quotation on a card is the repo’s own Bible text, word for word, in three languages', () => {
  let n = 0;
  for (const l of ['en', 'zh', 'ru'] as const) { const all = plain(bible[l]); for (const s of BABYLON_TOUR) for (const m of s.note[l].matchAll(/[“«]([^”»]+)[”»]/g)) for (const part of m[1]!.split(/…+/)) { if (plain(part).length < 3 || part === '柳树' || part === 'Верба') continue; n++; assert.ok(all.includes(plain(part)), `${s.ref} ${l}: ${part}`); } }
  assert.ok(n >= 24, `${n} quotations read`);
  const en = plain(bible.en), said = [...page.matchAll(/&quot;([^&]+)&quot;/g)].map((m) => m[1]!); assert.ok(said.length >= 1); for (const q of said) assert.ok(en.includes(plain(q)), `page: ${q}`);
});

test('no hand, no letters, no image and no other god: the card says so and nothing draws them', () => {
  for (const f of files) assert.doesNotMatch(src(f), /fillText|strokeText|TextGeometry|FontLoader/, f);
  for (const l of ['en', 'zh', 'ru'] as const) for (const i of [5, 6]) assert.ok(BABYLON_TOUR[i]!.note[l].length > 40);
  assert.match(BABYLON_TOUR[5]!.note.en, /We do not draw it/); assert.match(BABYLON_TOUR[6]!.note.en, /the wall is left bare/);
  assert.doesNotMatch(page + files.map(src).join(''), /Ishtar|Marduk|伊什塔尔|马尔杜克|Иштар|Мардук/);
  // the plaster by the lampstand has no cracks that could be taken for writing
  assert.doesNotMatch(src('babylon-surfaces.ts'), /float crack/);
});

test('the crowd on the plain bows out of every picture, and three men stand in it, never four', () => {
  assert.equal(THREE_MEN.length, 3);
  const s = BABYLON_TOUR[5]!, look = Math.atan2(s.at.x - s.x, s.at.z - s.z), to = Math.atan2(TOWARD.x - s.x, TOWARD.z - s.z);
  assert.ok(Math.abs(look - to) > 0.7, `${(Math.abs(look - to) * 57.3).toFixed(0)} degrees off the middle of the picture`);
});

test('the hanging gardens and the tower are not drawn, and the Evidence page says why', () => {
  assert.match(page, /[Hh]anging [Gg]ardens/); assert.match(page, /disputed/); assert.match(page, /空中花园/); assert.match(src('ru-static/babylon.ts'), /[Вв]исяч/);
});

test('Daniel’s windows face west, where Jerusalem is, and the visitor can go up to them', () => {
  assert.ok(P.TO_JERUSALEM > 255 && P.TO_JERUSALEM < 285); const s = BABYLON_TOUR[7]!; assert.ok(s.at.x < s.x - 5 && s.x < P.HOUSE.x1 && s.x > P.HOUSE.x0);
  assert.ok(P.HOUSE.windows.length >= 2);
});

test('no camera stands in the lane of the captives or behind something that grows', () => {
  for (const phone of [false, true]) { const clear = clearFor(BABYLON_TOUR, phone); BABYLON_TOUR.forEach((s, i) => { const c = phone ? BABYLON_PHONE[i] ?? s : s; const l = Math.hypot(s.at.x - c.x, s.at.z - c.z), f = Math.min(l, 4) / l; assert.ok(clear(c.x + (s.at.x - c.x) * f, c.z + (s.at.z - c.z) * f, 0.5), `${i + 1} ${phone}`); }); }
  for (const c of [...BABYLON_TOUR, ...Object.values(BABYLON_PHONE)]) if (c.z > P.WAY.north && c.z < 60 && Math.abs(c.x) < 12) assert.ok(c.x > 3.4, `${c.x},${c.z}`);
});

test('light and people follow the account; the feast is by lamplight and the prayer at evening', () => {
  assert.deepEqual(BABYLON_TOUR.map((_, i) => STATE_OF_STOP(i)), ['led', 'led', 'court', 'settled', 'settled', 'dura', 'feast', 'late']);
  assert.equal(LIGHT_OF.feast, 'night'); assert.equal(LIGHT_OF.late, 'late');
});

test('it is listed and open; the crowds take their levels once', () => {
  assert.ok(WALKS.some((w) => w.id === 'babylon')); assert.equal(isOpenWalk('babylon'), true);
  const main = src('babylon-main.ts'); assert.equal(main.split('addLevels(').length, 2); assert.doesNotMatch(main, /\.thin\(\)/);
  assert.match(main, /\.\.\.WILLOWS\.map\(/); assert.match(main, /\.\.\.land\.palms\.map\(/);   // no trunk can be walked through
});

test('on foot from the way through the gate into the city, to the court, the hall and the foot of Daniel’s stair; the head of the stair is fenced', async () => {
  const { buildCity } = await import('../../src/walk/babylon-city.ts'), { solids, platforms } = buildCity({ phone: true }), R = 0.32, S = 0.25, cell = (v: number) => Math.floor(v / 4);
  const near = new Map<string, typeof solids>(); for (const b of solids) if (b.min.y < 1.6 && b.max.y > 0.5) for (let i = cell(b.min.x - R); i <= cell(b.max.x + R); i++) for (let j = cell(b.min.z - R); j <= cell(b.max.z + R); j++) near.set(`${i},${j}`, [...near.get(`${i},${j}`) ?? [], b]);
  const hit = (x: number, z: number) => (near.get(`${cell(x)},${cell(z)}`) ?? []).some((b) => b.min.x < x + R && b.max.x > x - R && b.min.z < z + R && b.max.z > z - R);
  const key = (x: number, z: number) => `${Math.round(x / S)},${Math.round(z / S)}`, seen = new Set([key(5, -78)]), queue: [number, number][] = [[5, -78]];
  while (queue.length) { const [x, z] = queue.pop()!; for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]] as const) { const u = x + a, v = z + b, k = key(u, v); if (u < -215 || u > 215 || v < -205 || v > 255 || seen.has(k) || hit(u, v)) continue; seen.add(k); queue.push([u, v]); } }
  for (const [name, x, z] of [['the gate', 0, 20], ['a lane of the city', 29, 124], ['the court', -120.5, 88], ['the lampstand', -113, 118], ['the stair', 51.5, 218.75]] as const) assert.ok(seen.has(key(x, z)), name);
  const top = platforms.filter((b) => b.max.y > P.HOUSE.floor - 0.01 && b.min.z >= P.STAIR.z0 - 0.01).sort((a, b) => b.max.x - a.max.x)[0]!; assert.ok(solids.some((b) => b.max.x > top.max.x - 0.05 && b.min.x < top.max.x && b.min.z < P.STAIR.z0 && b.max.z > P.STAIR.z1 - 0.3 && b.max.y > P.HOUSE.floor + 0.8), 'nobody walks off the end');
});
