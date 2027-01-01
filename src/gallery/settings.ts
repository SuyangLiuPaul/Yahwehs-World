import { t } from '../locale.ts';
import { choice, briefOf } from './editions.ts';
import { mountInstall, mountOffline } from './install.ts';
import { openSheet } from './sheet.ts';
import { readTheme, setReadTheme, type ReadTheme } from './chrome.ts';

// Keep one pair of hosts and one set of install listeners across repeated openings.
const install = document.createElement('div'), offline = document.createElement('p');
install.id = 'hm-install';
offline.id = 'hm-offline';
install.hidden = offline.hidden = true;
mountInstall(install);
void mountOffline(offline);

export function openSettings(from: HTMLElement) {
  openSheet({
    title: t('Settings', '设置', 'Настройки'), returnFocus: from, className: 'gx-settings',
    render(body) {
      const edition = document.createElement('button');
      edition.id = 'hm-edition';
      edition.className = 'gx-pill';
      edition.setAttribute('aria-haspopup', 'dialog');
      const update = () => {
        const c = choice();
        edition.textContent = t('Edition', '译本', 'Издание') + ' · ' + (c.parallel || briefOf(c.id)?.label || c.id);
      };
      edition.onclick = async () => {
        const [{ readerSession }, reader] = await Promise.all([import('./reader-bridge.ts'), import('../reader/index.ts')]);
        reader.openEditionPicker(readerSession(), edition);
      };
      update();
      document.addEventListener('gx:edition', update);
      body.closest('dialog')!.addEventListener('close', () => document.removeEventListener('gx:edition', update), { once: true });
      body.append(edition);
      const title = document.createElement('h3');
      title.textContent = t('Reading surface', '阅读底色', 'Фон для чтения');
      body.append(title);
      const pills = document.createElement('div');
      pills.className = 'hm-theme-pills';
      body.append(pills);
      // Keep a chosen Light surface. Paper is the default light ground on new installs.
      const light = readTheme() === 'light' ? 'light' : 'paper';
      const options: [ReadTheme, string][] = [
        ['auto', t('System', '跟随系统', 'Системная')],
        [light, light === 'light' ? t('Light', '浅色', 'Светлая') : t('Paper', '纸色', 'Бумага')],
        ['dark', t('Dark', '深色', 'Тёмная')],
      ];
      for (const [value, text] of options) {
        const b = document.createElement('button');
        b.className = 'gx-pill';
        b.dataset.read = value;
        b.textContent = text;
        b.setAttribute('aria-pressed', String(readTheme() === value));
        b.onclick = () => {
          setReadTheme(value);
          for (const peer of Array.from(body.querySelectorAll<HTMLElement>('[data-read]'))) peer.setAttribute('aria-pressed', String(peer === b));
        };
        pills.append(b);
      }
      body.append(install, offline);
    },
  });
}
