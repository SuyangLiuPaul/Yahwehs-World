import type { Walker } from '../walk/controls.ts';
import type { Thing } from '../walk/ui/ask.ts';

// A page has one walker. The guide can become ready before or after the visitor enters.
export const walkSession: {
  walker?: Walker;
  visible?: () => Thing | null;
  ask?: (thing: Thing) => void;
} = {};

export const stopKey = (id: string) => 'gx.stop:' + id;
export function saveStop(id: string, index: number, total: number) {
  try { localStorage.setItem(stopKey(id), JSON.stringify({ index, total })); } catch { /* optional */ }
}
