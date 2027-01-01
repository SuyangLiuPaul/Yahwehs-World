// Only the chapter reader writes this. A picture excerpt also updates the reader's "recent" list.
import type { Ref } from '../reader/types.ts';

const key = 'gx.chapter';
export function lastChapter(): Ref | undefined {
  try {
    const r = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (r && Number.isInteger(r.book) && r.book >= 1 && r.book <= 66 &&
        Number.isInteger(r.chapter) && r.chapter >= 1 && r.chapter <= 150) return r;
  } catch { /* no saved chapter */ }
}
export function rememberChapter(ref: Ref) {
  try { localStorage.setItem(key, JSON.stringify(ref)); } catch { /* reading still works */ }
}
