import './explore.css';
import { tabPosition } from './tabs.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { activities, type Activity } from './activities.ts';

const restore = tabPosition();
loadingSteps(1);
bindSwitch(null);
const cards = activities.map(item => {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = item.href;
  const img = new Image(960, 540);
  img.alt = '';
  img.loading = 'lazy';
  img.src = item.still;
  const name = document.createElement('strong');
  const ref = document.createElement('span');
  const line = document.createElement('span');
  const mark = document.createElement('b');
  const copy = document.createElement('div');
  copy.className = 'ex-copy';
  copy.append(name, ref, line, mark);
  a.append(img, copy);
  li.append(a);
  document.getElementById('ex-' + item.kind)!.append(li);
  return { item, name, ref, line, mark };
});

let progress: (item: Activity) => string = () => '';
function paint() {
  applyStatic();
  for (const { item, name, ref, line, mark } of cards) {
    name.textContent = t(item.title.en, item.title.zh, item.title.ru);
    ref.textContent = t(item.ref.en, item.ref.zh, item.ref.ru);
    line.textContent = t(item.line[0], item.line[1], item.line[2]);
    mark.textContent = progress(item);
  }
}

async function refresh() {
  progress = await (await import('./progress.ts')).readProgress();
  paint();
}
const update = () => void refresh().catch(() => {}); // cards still work with storage blocked
paint();
onLocale(paint);
const nav = document.querySelector<HTMLElement>('.sitenav')!;
const jumps = document.querySelector<HTMLElement>('.ex-links')!;
function measure() {
  const style = document.documentElement.style;
  style.setProperty('--ex-nav', nav.offsetHeight + 'px');
  style.setProperty('--ex-jumps', jumps.offsetHeight + 'px');
}
measure();
const bars = new ResizeObserver(measure);
bars.observe(nav);
bars.observe(jumps);
loadingStep();
pageReady();
update();
if (restore) requestAnimationFrame(() => window.scrollTo(0, restore.y));
window.addEventListener('pageshow', e => { if (e.persisted) update(); });
window.addEventListener('storage', update);
