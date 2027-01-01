import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { lastChapter, rememberChapter } from '../../src/gallery/chapter.ts';
import { beganActivity, lastActivity } from '../../src/gallery/last-activity.ts';

test('Home has two independent return links, one Read action and four pictured doors. Books live in Pictures', () => {
  const home = readFileSync('home.html', 'utf8');
  assert.doesNotMatch(home, /hm-books|hm-browse|hm-walks|hm-games|g-collection/);
  assert.match(home, /id="hm-chapter"[^>]+>[\s\S]*id="hm-activity" href="\/tabernacle.html"/);
  assert.equal(home.match(/class="gx-btn primary"/g)?.length, 1);
  const doors = [...home.matchAll(/<a href="([^"]+)"><img data-still="([^"]+)"/g)];
  assert.deepEqual(doors.map(m => m[1]), ['/explore.html#places','/explore.html#games','/scenes.html','/bible.html']);
  for (const d of doors) assert.ok(existsSync('public' + d[2]), d[2]);
  assert.match(readFileSync('gallery-scenes.html', 'utf8'), /id="hm-books"/);
  assert.match(readFileSync('src/gallery/home-painted.ts','utf8'), /'hm-read'\).href = '\/bible.html#ref='/);
});
test('a game cannot displace a chapter, and a picture excerpt cannot become one', t => {
  const data = new Map<string,string>();
  Object.assign(globalThis, { location: { pathname: '/game-voyage.html' }, localStorage: { getItem: (k:string) => data.get(k), setItem: (k:string,v:string) => data.set(k,v) } });
  t.after(() => { Reflect.deleteProperty(globalThis, 'location'); Reflect.deleteProperty(globalThis, 'localStorage'); });
  assert.equal(lastChapter(), undefined);
  rememberChapter({ book: 43, chapter: 3, v1: 16 });
  beganActivity();
  assert.equal(lastActivity(), '/game-voyage.html');
  assert.deepEqual(lastChapter(), { book: 43, chapter: 3, v1: 16 });
  assert.doesNotMatch(readFileSync('src/gallery/passage.ts','utf8'), /rememberChapter/);
});
