import { reached, stopLabel } from './walk-progress.ts';
import type { Activity } from './activities.ts';
import { t } from '../locale.ts';

export async function readProgress(): Promise<(item: Activity) => string> {
  const [platform, saves, field] = await Promise.all([import('../platform/index.ts'), import('../games/core/save.ts'), import('../games/field/save.ts')]);
  const storage = (await platform.getPlatform()).storage;
  const save = await saves.load(storage);
  const stages = new Map(await Promise.all(Object.keys(field.FIELD_STAGES).map(async id =>
    [id, field.standing(await storage.get(field.fieldKey(id)), id)] as const)));
  return ({ id, kind }) => {
    if (kind === 'places') {
      const stop = reached(id);
      if (!stop) return '';
      return stop.index + 1 === stop.total ? t('Done', '已完成', 'Завершено') : stopLabel(stop);
    }
    const at = stages.get(id);
    if (at?.state === 'on') return t(`Stage ${at.stage} of ${at.of}`, `第 ${at.stage} 关，共 ${at.of} 关`, `Этап ${at.stage} из ${at.of}`);
    if (at?.state === 'done' || save.achievements[`${id}.finished`]) return t('Done', '已完成', 'Завершено');
    const n = save.games[id as keyof typeof save.games]?.replay.length;
    return n ? t(`Steps done: ${n}`, `已完成 ${n} 步`, `Готово шагов: ${n}`) : '';
  };
}
