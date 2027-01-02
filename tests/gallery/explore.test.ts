import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { activities } from '../../src/gallery/activities.ts';
import { OPEN_WALKS } from '../../src/gallery/walks.ts';
import { OPEN_GAMES } from '../../src/gallery/games.ts';
import { routeForDeepLink } from '../../src/shell/deeplink.ts';
import { SITE_HOST } from '../../src/config/site.ts';

test('Explore has every open walk and game once, in passage order, including Camp', () => {
  for (const [kind, ids] of [['places', OPEN_WALKS], ['games', [...OPEN_GAMES, 'camp']]] as const) {
    const cards = activities.filter(a => a.kind === kind);
    assert.deepEqual(cards.map(c => c.id).sort(), [...ids].sort());
    assert.deepEqual(cards.map(c => c.id), kind === 'places'
      ? 'ark egypt crossing sinai tabernacle jericho bethlehem temple palace nehemiah babylon ezekiel capernaum herod voyage new-jerusalem'.split(' ')
      : 'ark rebekah joseph passover manna tabernacle camp gideon ruth david temple elijah nehemiah esther daniel jonah builder sower samaritan lost loaves voyage'.split(' '));
    for (const c of cards) {
      assert.ok(existsSync('.' + c.href) && existsSync('public' + c.still), c.href);
      assert.ok(c.line.length === 3 && c.line.every(s => s.trim().length));
    }
  }
});
test('both Explore links open the right section in the shell', () => {
  for (const path of ['/explore', '/explore.html']) assert.deepEqual(routeForDeepLink(SITE_HOST + path + '#games'), { kind: 'page', href: '/explore.html#games' });
});
