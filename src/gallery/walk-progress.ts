import { t } from '../locale.ts';
import { stopKey } from './walk-session.ts';
export { saveStop } from './walk-session.ts';

export interface Reached { index: number; total: number }
export function reached(id: string, total?: number): Reached | null {
  try {
    const v = JSON.parse(localStorage.getItem(stopKey(id)) ?? 'null');
    if (v && Number.isSafeInteger(v.index) && Number.isSafeInteger(v.total) &&
      v.index >= 0 && v.index < v.total && (total === undefined || total === v.total)) return v;
  } catch { /* The walk also works without storage. */ }
  return null;
}
export function stopLabel({ index, total }: Reached) {
  return t(`Stop ${index + 1} of ${total}`, `第 ${index + 1} 站，共 ${total} 站`, `Остановка ${index + 1} из ${total}`);
}
