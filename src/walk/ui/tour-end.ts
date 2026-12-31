import { GAMES, isOpenGame } from '../../gallery/games.ts';
import { isOpenWalk, type Walk } from '../../gallery/walks.ts';
import { onLocale, t } from '../../locale.ts';
import type { Tour } from '../tour.ts';

const CAMP = '/camp.html';

export interface TourEndOptions {
  id: Walk['id'];
  tour: Pick<Tour, 'currentIndex' | 'stop' | 'onEnd'>;
  count: number;
  inspectStop: (index: number) => void;
  endTour: () => void;
  startTour: () => void;
  keepCaption?: boolean;
}

export function installTourEnd({ id, tour, count, inspectStop, endTour, startTour, keepCaption = true }: TourEndOptions,
  gallery = import.meta.env.VITE_SURFACE === 'gallery') {
  const dialog = document.createElement('dialog');
  dialog.id = 'tour-end';
  dialog.setAttribute('aria-labelledby', 'tour-end-title');
  const heading = document.createElement('h2');
  heading.id = 'tour-end-title';
  dialog.append(heading);

  const close = () => { if (dialog.open) dialog.close(); };
  const button = (action?: () => void) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.addEventListener('click', () => { close(); action?.(); });
    dialog.append(el);
    return el;
  };
  const walk = button(() => {
    if (keepCaption) endTour();
    // Keep the gate's touch, pointer lock and drag fallback in the same user gesture.
    document.getElementById('enter')!.click();
  });
  const replay = button(startTour);
  const link = (href: string) => {
    const el = document.createElement('a');
    el.href = href;
    dialog.append(el);
    return el;
  };
  // Both inputs build the three games. Only galleryInput includes the camp.
  const game = GAMES.find(g => g.id === id && isOpenWalk(id) && isOpenGame(id));
  const play = game && link(game.href);
  const camp = gallery && id === 'tabernacle' && isOpenWalk(id) && link(CAMP);
  const dismiss = button();
  const label = () => {
    heading.textContent = t('You have seen the whole walk', '看完了全程', 'Вы прошли всю экскурсию');
    walk.textContent = t('Walk it myself', '自己走', 'Идти самому');
    replay.textContent = t('Replay the tour', '重新导览', 'Повторить экскурсию');
    if (play && game) play.textContent = t('Play: ', '玩一玩：', 'Игра: ') + t(game.title.en, game.title.zh, game.title.ru);
    if (camp) camp.textContent = t('Play: the camp of Israel', '玩一玩：以色列的营', 'Игра: стан Израиля');
    dismiss.textContent = t('Close', '关闭', 'Закрыть');
  };
  label();
  onLocale(label);
  // Let the native dialog handle Escape and Space before the walk's window shortcuts.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  document.body.append(dialog);

  const complete = () => {
    if (!keepCaption) endTour();
    else {
      tour.stop();
      const toggle = document.getElementById('tour-toggle')!;
      toggle.textContent = '↺';
      toggle.setAttribute('aria-label', t('Replay the tour', '重新导览', 'Повторить экскурсию'));
    }
    dialog.showModal();
  };
  tour.onEnd = complete;
  document.getElementById('tour-next')!.addEventListener('click', () => {
    // Tour.update advances one past the last index on natural completion.
    const last = tour.currentIndex >= count - 1;
    // A stop counts from the start of its incoming leg. Settle even a mid-cut Next.
    inspectStop(last ? count - 1 : tour.currentIndex + 1);
    if (last) complete();
  });
  return close;
}
