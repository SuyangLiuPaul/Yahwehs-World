// Mount Sinai (Exodus 19 to 24 and 32 to 34): what the walk must keep true whatever is changed in it later.
import test from 'node:test';
import assert from 'node:assert/strict';
import type * as THREE from 'three';
import { readdirSync, readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';
const { buildMountain, mountainSolids } = await import('../../src/walk/sinai-mountain.ts');
const { mountain, offPath, PATH, plain, SHELF } = await import('../../src/walk/sinai-plan.ts');
const { SINAI_TOUR } = await import('../../src/walk/sinai-tour.ts');
const { clearFor } = await import('../../src/walk/sinai-views.ts');
const { BOUNDS_END, boundsAt, boundsClosed, boundsSolids } = await import('../../src/walk/sinai-things.ts');
const { SKY, STATE_OF_STOP } = await import('../../src/walk/sinai-states.ts');
const dir = new URL('../../src/walk/', import.meta.url), src = (f: string) => readFileSync(new URL(f, dir), 'utf8');
const files = readdirSync(dir).filter((f) => /^sinai-.*\.ts$/.test(f));

test('the way up can be walked from the plain to the shelf, on the drawn ground and past every solid stone', () => {
  for (const phone of [true, false]) {
    const m = buildMountain({ phone, clear: clearFor(SINAI_TOUR, phone) }), boxes = mountainSolids(m.blocks), steep: string[] = [], shut: string[] = [];
    const y = (x: number, z: number) => Math.max(plain(x, z), m.drawn(x, z));
    for (let i = 1; i < PATH.length; i++) for (let t = 0; t < 1; t += 0.02) {
      const a = PATH[i - 1]!, b = PATH[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, dx = (b[0] - a[0]) / l * 0.3, dz = (b[1] - a[1]) / l * 0.3;
      if (Math.abs(y(x + dx, z + dz) - y(x, z)) / 0.3 > 0.85) steep.push(`${x.toFixed(1)},${z.toFixed(1)}`);   // the walker (controls.ts) refuses anything steeper than 1 in 1
      const eye = y(x, z) + 1; if (boxes.some((q) => q.min.x < x + 0.35 && q.max.x > x - 0.35 && q.min.z < z + 0.35 && q.max.z > z - 0.35 && q.min.y < eye && q.max.y > eye)) shut.push(`${x.toFixed(1)},${z.toFixed(1)}`);
    }
    assert.deepEqual(steep, [], 'steep'); assert.deepEqual(shut, [], 'a stone in the way');
  }
});

test('the mountain has the size of a mountain, and the walk goes only as far as the shelf', () => {
  let top = 0; for (let x = -400; x <= 400; x += 10) for (let z = -700; z < -60; z += 10) top = Math.max(top, mountain(x, z));
  assert.ok(top > 480 && top < 640, `${top.toFixed(0)} m`);
  assert.ok(offPath(SHELF.x, SHELF.z).d < 8);
  assert.match(src('sinai-main.ts'), /offPath\(x, z\)\.d < 3\.2 \|\| shelfEdge\(x, z\) < 0\.98 \? y : y \+ 60/);
});

test('the light and the weather follow the account', () => {
  assert.deepEqual(SINAI_TOUR.map((_, i) => STATE_OF_STOP(i)), ['camp', 'camp', 'third', 'covenant', 'covered', 'broken', 'second', 'second']);
  for (const [s, sky] of Object.entries(SKY)) { assert.equal(sky.fire > 0, s === 'third', s); assert.equal(sky.cloud > 0, s === 'third' || s === 'covered', s); }
});

test('every card says what is written and what is not; the place of the mountain is debated; no form was seen', () => {
  for (const s of SINAI_TOUR) for (const l of ['en', 'zh', 'ru'] as const) assert.ok(s.note[l].length > 10, `${s.ref} ${l}`);
  assert.match(SINAI_TOUR[0]!.note.en, /debated/); assert.match(SINAI_TOUR[0]!.note.zh, /争议/); assert.match(SINAI_TOUR[0]!.note.ru, /спорно/);
  assert.match(SINAI_TOUR[2]!.note.en, /Only cloud, fire and smoke are shown.*Deut 4:12/);
  const text = (book: string, n: string) => readFileSync(new URL(`../../public/data/reader/text/${book}/${n}.json`, import.meta.url), 'utf8');
  const quote = (s: string) => /[“«]([^”»]+)[”»]/.exec(s)![1]!, bsb = text('bsb-yhwh', '5'), cuv = text('cuvs-yhwh', '5'), rst = text('rst-yhwh', '5');
  assert.ok(bsb.includes(quote(SINAI_TOUR[2]!.note.en))); assert.ok(cuv.includes(quote(SINAI_TOUR[2]!.note.zh))); assert.ok(rst.includes(quote(SINAI_TOUR[2]!.note.ru)));
  assert.ok(text('bsb-yhwh', '2').includes('You cannot see My face')); assert.ok(text('cuvs-yhwh', '2').includes(quote(SINAI_TOUR[6]!.zh))); assert.ok(text('rst-yhwh', '2').includes(quote(SINAI_TOUR[6]!.ru)));
});

test('no calf, no letters on the tablets, no beam of light, and no one on the mountain for the second tablets', () => {
  for (const f of files) assert.doesNotMatch(src(f), /addShafts|SpotLight|PointLight|loadModel\([^)]*(ox|calf|bull)/, f);
  assert.match(src('sinai-people.ts'), /waiting\.visible = state === 'covered'/);
  assert.match(src('sinai-main.ts'), /h\.visible = walkState !== 'second'/);
});

test('before the covenant there is no gap in the bounds from one end of the walk to the other (19:12); after it, only the way up and the brook', () => {
  const row = boundsSolids(plain), early = [...row, ...boundsClosed(plain)], R = 0.3;   // R: the walker's own half width (controls.ts)
  const holes = (boxes: THREE.Box3[]) => { const out: number[] = []; for (let x = -BOUNDS_END + 1; x < BOUNDS_END - 1; x += 0.1) { const y = plain(x, boundsAt(x)); if (!boxes.some((b) => b.min.x < x + R && b.max.x > x - R && b.min.y < y + 0.9 && b.max.y > y + 0.5 && Math.abs((b.min.z + b.max.z) / 2 - boundsAt(x)) < 1.2)) out.push(+x.toFixed(1)); } return out; };
  assert.deepEqual(holes(early), []);
  const open = holes(row); assert.ok(open.length && open.every((x) => (x > 2 && x < 12) || (x > -31 && x < -25)), `${open[0]} … ${open.at(-1)}`);
  assert.ok(Math.hypot(BOUNDS_END, boundsAt(BOUNDS_END) - 40) > 240 && /Math\.hypot\(x, z - 40\) < 240/.test(src('sinai-main.ts')), 'and the walk ends before the row does');
});

test('the tents: four shapes, several cloths, no more triangles than the one plain tent they replaced', async () => {
  const { TENTS, CLOTH, tentForm, roofAt } = await import('../../src/walk/sinai-tents.ts'), { tentGeometry } = await import('../../src/walk/tabernacle-camp.ts');
  assert.ok(TENTS.length >= 4 && CLOTH.length >= 4);
  const old = (d: number) => tentGeometry(d).attributes.position!.count / 3;
  for (const f of TENTS) {
    assert.ok(tentForm(f, 9, 6).index!.count / 3 <= old(12), 'desktop'); assert.ok(tentForm(f, 6, 4).index!.count / 3 <= old(8), 'phone');
    const p = tentForm(f, 9, 6).attributes.position!; for (let i = 0; i < p.count; i++) assert.ok(Number.isFinite(p.getX(i)) && p.getY(i) >= 0 && p.getY(i) < 1.3);
    // the cloth sags: half way between two poles the ridge is lower than the straight line between them
    const [a, b] = [f.ridge[0]!, f.ridge[1]!]; assert.ok(roofAt(f, (a[0] + b[0]) / 2, f.mid).y < (roofAt(f, a[0], f.mid).y + roofAt(f, b[0], f.mid).y) / 2 - 0.05);
  }
});

test('the trembling of 19:18 is slight, comes in swells, and is not there for a reader who asks for less motion', async () => {
  const { quake } = await import('../../src/walk/sinai-states.ts'); let most = 0, still = 0;
  for (let t = 0; t < 60; t += 0.05) { const q = quake(t); most = Math.max(most, q); if (!q) still++; }
  assert.ok(most > 0.0005 && most <= 0.0015); assert.ok(still > 500, 'more than half the time it is still');
  const main = readFileSync('src/walk/sinai-main.ts', 'utf8'); assert.match(main, /walkState === 'third' && !lessMotion\.matches/); assert.match(main, /prefers-reduced-motion: reduce/);
});

test('the fire on the mountain is one flare: every glow is taken from it, and nothing breaks it into patches', () => {
  const cloud = readFileSync('src/walk/sinai-cloud.ts', 'utf8'), rock = readFileSync('src/walk/sinai-rock.ts', 'utf8');
  assert.equal(rock.split('float flare(').length, 2); assert.equal((cloud.match(/= seenFlare\(/g) ?? []).length, 2);
  const body = rock.slice(rock.indexOf('float flare('), rock.indexOf('`;', rock.indexOf('float flare('))); assert.doesNotMatch(body, /rn3|rf3|n2\(|smoothstep/);
  const at = (s: string) => /new THREE\.Vector3\((84, 120, -190)\)/.exec(s)?.[1]; assert.ok(at(cloud) && at(cloud) === at(rock), 'the rock and the cloud take their light from the same place');
});

test('the crowds take their levels once: a second time would draw their undyed shadow copies over them', () => {
  const main = readFileSync('src/walk/sinai-main.ts', 'utf8');
  assert.match(main, /if \(!PHONE\) for \(const c of people\.crowds\) await addLevels\(c\);/); assert.equal(main.split('addLevels(').length, 2); assert.doesNotMatch(main, /\.thin\(\)/);
});
