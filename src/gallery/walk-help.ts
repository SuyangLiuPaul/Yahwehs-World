import './walk-help.css';
import { t, onLocale } from '../locale.ts';
import { openSheet } from './sheet.ts';
import { walkSession as session } from './walk-session.ts';
import { compass } from '../walk/compass.ts';
import { reached, stopLabel } from './walk-progress.ts';
import { beganActivity } from './last-activity.ts';

const id = document.documentElement.dataset.walk!;
const hud = document.getElementById('hud')!;
const bar = document.getElementById('tour-bar')!;
const menu = document.querySelector<HTMLSelectElement>('#tour-stop')!;
const enter = document.getElementById('enter')!;
const help = document.querySelector<HTMLButtonElement>('.sitenav .gx-help')!;
const floating = help.cloneNode(true) as HTMLButtonElement;
floating.classList.add('gx-walk-help');
hud.before(floating);
// A drag uses the same pause as the control. Announce it without stealing focus.
const paused = document.createElement('div');
paused.className = 'gx-paused';
paused.setAttribute('role', 'status');
hud.before(paused);
function pauseLabel() {
  const text = document.documentElement.classList.contains('walk-paused') && !hud.hidden && !bar.hidden
    ? t('Paused', '已暂停', 'Пауза') : '';
  if (paused.textContent !== text) paused.textContent = text;
}
new MutationObserver(pauseLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
pauseLabel();
const resume = document.createElement('button');
resume.id = 'gx-resume';
resume.type = 'button';
enter.after(resume);

function restore() {
  const saved = reached(id, menu.options.length);
  if (!saved || !hud.hidden) return;
  // The walk's own picker restores the right zone, floor and scene as well as the camera. It leaves the guide waiting there,
  // so the guide is told to go on, as after "Show me round". It may still be on its way: wait for the pause it makes.
  const root = document.documentElement, toggle = document.getElementById('tour-toggle')!;
  const pause = new MutationObserver(() => {
    if (!root.classList.contains('walk-paused') || toggle.hidden) return;
    stopWaiting();
    toggle.click();
  });
  stopWaiting();
  stopWaiting = () => pause.disconnect();
  pause.observe(root, { attributes: true, attributeFilter: ['class'] });
  menu.value = String(saved.index);
  menu.dispatchEvent(new Event('change'));
  beganActivity();
}
// Leaving, or choosing to walk alone, before the guide arrives: nothing is pressed for the visitor later.
let stopWaiting = () => {};
// Nor for one who has taken hold of the view meanwhile (a drag, the wheel, a walking key): what they paused stays paused.
for (const type of ['pointerdown', 'wheel', 'keydown']) addEventListener(type, (e) => {
  if (type === 'keydown' ? /^(Arrow|Key[WASD]$|Space)/.test((e as KeyboardEvent).code) : (e.target as Element).tagName === 'CANVAS') stopWaiting();
}, true);
for (const other of [enter, document.getElementById('walk-exit'), document.getElementById('tour')]) other?.addEventListener('click', () => stopWaiting());
resume.onclick = restore;
function updateResume() {
  const saved = reached(id, menu.options.length);
  resume.hidden = !saved;
  // With something to go on with, that is the first button and the filled one.
  const round = document.getElementById('tour')!;
  if (saved && round.previousElementSibling !== resume) round.before(resume);
  resume.classList.toggle('primary', !!saved);
  round.classList.toggle('primary', !saved);
  if (saved) resume.textContent = t('Go on', '继续', 'Продолжить') + ' · ' + stopLabel(saved);
  if (saved && location.hash === '#resume') {
    history.replaceState(history.state, '', location.pathname + location.search);
    restore();
  }
}
new MutationObserver(updateResume).observe(menu, { childList: true });
updateResume();

const lesson = document.createElement('section');
lesson.className = 'gx-lesson';
lesson.hidden = true;
const instruction = document.createElement('p');
instruction.setAttribute('role', 'status');
instruction.setAttribute('aria-atomic', 'true');
const action = document.createElement('button'), skip = document.createElement('button');
action.type = skip.type = 'button';
lesson.append(instruction, action, skip);
hud.before(lesson);
const key = 'gx.learnedWalk';
let taught = false;
try { taught = localStorage.getItem(key) === '1'; } catch { /* this visit only */ }
let frame = 0, step = 0, touched = false;
let hideTimer = 0;
const free = () => !hud.hidden && bar.hidden;
function close() {
  cancelAnimationFrame(frame);
  clearTimeout(hideTimer);
  if (lesson.contains(document.activeElement)) (floating.offsetWidth ? floating : help).focus({ preventScroll: true });
  lesson.hidden = true;
}
function finish() {
  taught = true;
  try { localStorage.setItem(key, '1'); } catch { /* optional */ }
  close();
}
skip.onclick = finish;
function label() {
  skip.textContent = step === 3 ? t('Done', '完成', 'Готово') : t('Skip', '跳过', 'Пропустить');
  const look = t('Look', '看', 'Обзор'), move = t('Walk', '走', 'Шаг');
  const done = [look, move, t('Read', '阅读', 'Читать')].slice(0, touched ? 3 : Math.min(step, 2));
  const prefix = done.length ? done.join(' · ') + ' — ' + t('done', '已完成', 'готово') + '. ' : '';
  instruction.classList.toggle('completed', step > 0);
  instruction.textContent = prefix + [
    t('Drag on the right to look around.', '在右边拖动，看看四周。', 'Проведите справа, чтобы осмотреться.'),
    t('Push the stick on the left to walk.', '推左边的摇杆往前走。', 'Сдвиньте рычаг слева, чтобы идти.'),
    t('Touch an object to read about it.', '点一下眼前的物品，看看介绍。', 'Коснитесь предмета, чтобы прочитать о нём.'),
    '',
  ][step];
  action.textContent = [t('Turn right', '向右转', 'Повернуть вправо'), t('Step forward', '向前走', 'Шаг вперёд'), t('Read', '阅读', 'Читать')][step] ?? '';
  action.hidden = step === 3;
}
action.onclick = () => {
  const walker = session.walker;
  if (!walker || !free()) return;
  if (step === 0) walker.yaw.rotation.y -= .2 * compass.side;
  else if (step === 1) walker.stepForward();
  else {
    const thing = session.visible?.();
    if (thing) session.ask?.(thing);
  }
};
function start() {
  close();
  const walker = session.walker;
  if (!walker || !free()) return;
  step = 0;
  touched = false;
  lesson.hidden = false;
  label();
  action.focus({ preventScroll: true });
  let before = walker.pose, lastCheck = 0;
  const started = performance.now();
  const watch = () => {
    if (!free()) return close();
    const p = walker.pose;
    if (!step && Math.hypot(p.yaw - before.yaw, p.pitch - before.pitch) > .06) {
      step = 1;
      before = p;
      label();
    } else if (step === 1 && Math.hypot(p.x - before.x, p.z - before.z) > .1 &&
               (session.visible || performance.now() - started > 3000)) {
      step = session.visible?.() ? 2 : 3;
      label();
    } else if (step === 2) {
      const card = document.getElementById('walk-ask');
      if (card && !card.hidden) {
        touched = true;
        step = 3;
        label();
        card.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
        hideTimer = window.setTimeout(finish, 1400);
        return;
      }
      // Picking tests line of sight against solids. Do not run it on every frame.
      if (performance.now() - lastCheck > 250) {
        lastCheck = performance.now();
        if (!session.visible?.()) { step = 3; label(); }
      }
    }
    if (step === 3) { skip.focus({ preventScroll: true }); hideTimer = window.setTimeout(finish, 1400); return; }
    frame = requestAnimationFrame(watch);
  };
  frame = requestAnimationFrame(watch);
}

function hint(this: HTMLButtonElement) {
  if (free()) return start();
  if (!hud.hidden && !document.documentElement.classList.contains('walk-paused')) {
    session.walker?.onTap?.();
  }
  openSheet({
    title: t('How to walk', '怎样走', 'Как гулять'), returnFocus: this,
    render(body) {
      body.textContent = hud.hidden
        ? t('Choose Show me round to follow the guide. Choose Walk by myself to try the controls.', '选“带我走一遍”跟着导览走。选“自己走”练习操作。', 'Выберите «Показать мне всё» для экскурсии или «Гулять самому», чтобы освоить управление.')
        : t('Tap or drag to pause. Press ▶ to go on. Choose a stop from the list under More.', '轻点或拖动画面暂停。按 ▶ 继续。在“更多”里选择一站。', 'Коснитесь экрана или проведите по нему для паузы. Нажмите ▶, чтобы продолжить. Выберите остановку в меню «Ещё».');
    },
  });
}
for (const button of [help, floating]) button.addEventListener('click', hint);
function sync() {
  pauseLabel();
  if (!free()) close();
  if (hud.hidden) updateResume();
}
for (const el of [hud, bar]) new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['hidden'] });
enter.addEventListener('click', () => { if (!taught) requestAnimationFrame(start); });
if (!taught && free()) start();
onLocale(() => { label(); pauseLabel(); updateResume(); });
