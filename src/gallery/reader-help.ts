import { t } from '../locale.ts';
import { readerSession } from './reader-bridge.ts';
import { openSheet } from './sheet.ts';

const hint = () => t('Tap another verse to select a passage. Then copy or share it.', '再点另一节，选取一段经文，就能复制或分享。', 'Коснитесь другого стиха, чтобы выбрать отрывок. Его можно скопировать или отправить.');
export function teachSelection(label: HTMLElement) {
  if (!label.isConnected) return;
  try {
    if (localStorage.getItem('gx.verseHint')) return;
    localStorage.setItem('gx.verseHint', '1');
  } catch { /* once on this page */ }
  const note = document.createElement('span');
  note.setAttribute('role', 'status');
  label.append(note);
  note.textContent = ' ' + hint();
}
export function showHelp(button: HTMLElement) {
  openSheet({
    title: t('Reading', '阅读', 'Чтение'), returnFocus: button,
    render(body) {
      const tips = [
        readerSession().tr('selectVerseHint'), hint(),
        t('Hold a word to select text on your phone.', '长按一个字，用手机选取文字。', 'Нажмите и удерживайте слово, чтобы выделить текст.'),
        t('Tap the chapter name to change chapters. Use Aa to change the text size.', '点章名换章。点 Aa 调整字号。', 'Выберите другую главу по её названию. Кнопка Aa меняет размер текста.'),
      ];
      for (const tip of tips) {
        const p = document.createElement('p');
        p.textContent = tip;
        body.append(p);
      }
    },
  });
}
