import './home.css';
import { tabPosition } from './tabs.ts';
import { applyStatic, brand, bindSwitch, onLocale, t } from '../locale.ts';
import { loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { lastChapter } from './chapter.ts';
import { lastActivity } from './last-activity.ts';

const restore = tabPosition();
const $ = (id: string) => document.getElementById(id)!;
const hash = new URLSearchParams(location.hash.slice(1));
const journey = hash.get('journey');
loadingSteps(1);
bindSwitch(null);
applyStatic();
loadingStep();
pageReady();

// Reserve the doors' aspect ratios immediately. Fetch each still only when it enters the viewport.
const doors = document.querySelectorAll<HTMLImageElement>('.hm-doors img');
if ('IntersectionObserver' in window) {
  const visible = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      const img = entry.target as HTMLImageElement;
      img.src = img.dataset.still!;
      visible.unobserve(img);
    }
  });
  doors.forEach(img => visible.observe(img));
} else doors.forEach(img => { img.src = img.dataset.still!; });

const activity = $('hm-activity') as HTMLAnchorElement;
const firstVisit = activity.cloneNode(true) as HTMLAnchorElement;
let revision = 0;
async function goOn() {
  const token = ++revision;
  const chapter = lastChapter();
  const path = lastActivity();
  const reader = $('hm-chapter') as HTMLAnchorElement;
  reader.hidden = !chapter;
  if (chapter) {
    const { bookTitle } = await import('./data.ts');
    if (token !== revision) return;
    reader.querySelector('span')!.textContent = bookTitle(chapter.book) + ' ' + chapter.chapter;
    reader.href = '/bible.html#ref=' + encodeURIComponent(bookTitle(chapter.book, 'en') + ' ' + chapter.chapter);
  }
  const item = path && (await import('./activities.ts')).activities.find(a => a.href === path);
  if (token !== revision) return;
  if (!item) {
    activity.hidden = !!chapter;
    activity.href = firstVisit.href;
    activity.classList.add('hm-start');
    activity.replaceChildren(...Array.from(firstVisit.children, el => el.cloneNode(true)));
    applyStatic(activity);
    return;
  }
  const resume = item.kind === 'places' && (await import('./walk-progress.ts')).reached(item.id);
  if (token !== revision) return;
  activity.hidden = false;
  activity.classList.remove('hm-start');
  activity.href = item.href + (resume ? '#resume' : '');
  const what = document.createElement('strong');
  what.textContent = item.kind === 'places' ? t('Go on walking', '继续走', 'Продолжить прогулку') : t('Go on playing', '继续游戏', 'Продолжить игру');
  const name = document.createElement('span');
  name.textContent = t(item.title.en, item.title.zh, item.title.ru);
  activity.replaceChildren(what, name);
  const { readProgress } = await import('./progress.ts');
  const status = (await readProgress())(item);
  if (status) name.append(' · ' + status);
}

$('hm-about').onclick = () => void import('./about.ts').then(m => m.openAbout($('hm-about')));
let repaint = () => {};
async function start() {
  try {
    const [ix, painted] = await Promise.all([import('./data.ts').then(m => m.loadIndex()), import('./home-painted.ts')]);
    repaint = () => {
      painted.paintHero(ix);
      if (journey !== null || hash.has('place')) painted.paintNotice(ix, journey);
    };
    repaint();
    if (restore) requestAnimationFrame(() => window.scrollTo(0, restore.y));
  } catch {
    const error = $('hm-error');
    error.innerHTML = '<div class="gx-fail"><p></p><button type="button" class="gx-btn primary"></button></div>';
    error.querySelector('p')!.textContent = t('The picture did not load.', '图片没有载入。', 'Картина не загрузилась.');
    const btn = error.querySelector('button')!;
    btn.textContent = t('Try again', '重试', 'Повторить');
    btn.onclick = () => { error.replaceChildren(); void start(); };
    $('hm-title').textContent = brand();
  }
}
const refresh = () => void goOn().catch(() => {});
onLocale(() => { applyStatic(); repaint(); refresh(); });
window.addEventListener('hashchange', () => location.reload());
window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
window.addEventListener('storage', refresh);
refresh();
void start();
