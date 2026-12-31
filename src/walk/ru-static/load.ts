// The tables serve the gate as well as the HUD. Only a Russian reader needs
// them, both on arrival and when switching language during the walk.
import { applyStatic, fullLocale, onLocale } from '../../locale.ts';
import { fetchPart, optionalPart } from '../late.ts';

let translate: typeof import('../ru.ts').refRu | undefined;
const repaint = new Set<() => void>();
export const onRussianReady = (fn: () => void) => { repaint.add(fn); };
export const russianRef = (en: string) => translate?.(en) ?? en;

export function ruStatic(page: () => Promise<unknown>) {
  const request = optionalPart(n => Promise.all([
    fetchPart('ru', () => import('../ru.ts'), n),
    fetchPart('ru-common', () => import('./common.ts'), n),
    fetchPart('ru-page', page, n),
  ]), ([refs]) => {
    translate = refs.refRu;
    if (fullLocale() !== 'ru') return;
    applyStatic();
    for (const render of repaint) render();
  });
  const want = () => { if (fullLocale() === 'ru') request(); };
  want();
  onLocale(want);
}
