import { parseReference, BOOKS } from '../reader/books.ts';
import { formatHash } from '../reader/route.ts';
import { parseRef } from './refs.ts';
import { activities, type Activity } from './activities.ts';
import { otherWords } from './search-words.ts';
import type { GalleryIndex, Scene } from './data.ts';
import type { Ref } from '../reader/types.ts';

export type Result = { href: string } & ({ chapter: Ref } | { scene: Scene } | { activity: Activity });

const MAX = 12;
const keyOf = (b: number, ch: number, v: number) => b * 1_000_000 + ch * 1000 + v;

/** Scenes that cover a chapter (or a verse) of a book; failing that, the first scene after it in that book. */
function byReference(ix: GalleryIndex, b: number, ch: number, v: number | null): Scene[] {
  const lo = keyOf(b, ch, v ?? 0), hi = keyOf(b, ch, v ?? 999);
  const inBook = ix.scenes.filter((sc) => sc.b === b);
  const hit = inBook.filter((sc) => sc.s <= hi && sc.e >= lo);
  if (hit.length) return hit;
  const after = inBook.find((sc) => sc.s > hi);
  return after ? [after] : inBook.slice(-1);
}

const normalize = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/ё/g, 'е');

export function searchResults(q: string, ix: GalleryIndex | null, pictures: () => Scene[], hant: (s: string) => string): Result[] {
  if (!q.trim()) return [];
  const old = parseRef(q);
  // Keep gallery abbreviations alongside the reader's full set of aliases and verse ranges.
  const ref = parseReference(q) ?? (old && old.ch <= BOOKS[old.b - 1]!.chapters && !/\b0$/.test(q)
    ? { book: old.b, chapter: old.ch, v1: old.v ?? undefined } : null);
  const rows: Result[] = ref ? [{ chapter: ref, href: '/bible.html' + formatHash({ ref }) }] : [];
  // 的 is dropped on both sides, so 以西结的圣殿 finds 以西结圣殿.
  const plain = (s: string) => normalize(s).replace(/的/g, '');
  const terms = plain(q.trim()).split(/\s+/).filter(Boolean);
  const named = activities.filter(({ title, kind, id }) => {
    // The ark and the temple each have a walk and a game. Match the kind
    // printed on the result as well as the name, including unspaced Chinese.
    const tags = kind === 'games'
      ? ['game', 'games', 'игра', 'игры', '游戏'] : ['3d', 'walk', 'walks', 'прогулка', 'прогулки', '漫游', '立体导览'];
    const zh = tags[tags.length - 1]!;
    const also = otherWords({ kind, id });
    const words = plain([title.en, title.zh, hant(title.zh), title.ru, also, hant(also)].join(' '));
    return !!terms.length && terms.every(term => tags.includes(term) || words.includes(term) ||
      [zh, hant(zh)].some(s => term.endsWith(s) && words.includes(term.slice(0, -s.length))));
  }).map(activity => ({ activity, href: activity.href }));
  const scenes = ix && ref ? byReference(ix, ref.book, ref.chapter, ref.v1 ?? null) : ix ? pictures() : [];
  const matches = scenes.map(scene => ({ scene, href: '/scenes.html#p=' + scene.id }));
  // A popular picture title must not push a named destination beyond the result limit.
  if (ref) rows.push(...matches.slice(0, Math.max(1, MAX - 1 - named.length)), ...named);
  else rows.push(...named, ...matches);
  return rows.slice(0, MAX);
}
