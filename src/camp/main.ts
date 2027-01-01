// The camp of Israel: put the twelve tribes on their four sides (Numbers 2), then the Levite houses next to the tent
// (Numbers 3), then set the camp on the march in order. Words are dragged, or tapped and then their side tapped.
import { askCheck } from '../checks/card.ts';
import { applyStatic, fullLocale, onLocale, t } from '../locale.ts';
import { openSheet } from '../gallery/sheet.ts';
import { pageReady } from '../site-shell.ts';
import { installWalkPassage, rememberRef } from '../walk/ui/passage.ts';
import { refIn } from '../walk/ru.ts';
import { HOUSES, SIDES, TENT_ORDER, TOTAL, TRIBES, type Side, type Text } from './data.ts';

type Stage = 'tribes' | 'houses' | 'march' | 'done';
type Spot = Side | 'tent';

const $ = <E extends HTMLElement>(sel: string) => document.querySelector(sel) as E;
const say = (x: Text) => t(x[0], x[1], x[2]);
const shuffled = <T>(a: readonly T[]) => a.map((v) => [Math.random(), v] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const count = (n: number) => n.toLocaleString(fullLocale());

let stage: Stage = 'tribes';
let tray = shuffled(TRIBES).map((x) => x.id);
const placed = new Set<string>();
let marched: Spot[] = [];
let picked: string | null = null;
let message: (() => string) | null = null;
let verse = 'Numbers 2:2';

const item = (id: string) => (TRIBES.find((x) => x.id === id) ?? HOUSES.find((x) => x.id === id))!;
/** The reference as the reader reads it, in the page's language. */
const localRef = (ref: string) => {
  const [, ch] = ref.match(/^Numbers (.*)$/)!;
  const shown = t(ref, `民数记 ${ch}`, refIn(ref, 'ru'));
  rememberRef(shown, ref);
  return shown;
};

const orderOf = (spot: Spot) => (spot === 'tent' ? TENT_ORDER : SIDES[spot].order);

function place(id: string, side: Side) {
  const x = item(id);
  picked = null;
  if (x.side !== side) {
    verse = x.verse;
    message = () => t(`${say(x.name)} did not camp there. Look at the verse below.`, `${say(x.name)}不在这一边安营。看下面的经文。`, `${say(x.name)}: стан не с этой стороны. Посмотрите стих ниже.`);
    paint();
    $(`[data-item="${id}"]`)?.classList.add('no');
    return;
  }
  placed.add(id);
  tray = tray.filter((v) => v !== id);
  verse = x.verse;
  message = () => `${say(x.name)} · ${say(SIDES[side].name)}`;
  if (!tray.length) {
    if (stage === 'tribes') { stage = 'houses'; tray = shuffled(HOUSES).map((h) => h.id); verse = 'Numbers 3:23'; message = () => t('All twelve tribes are in place. Now the Levites, close around the tent.', '十二支派都安营了。现在安置利未人，紧靠着帐幕。', 'Все двенадцать колен на местах. Теперь левиты, вокруг самой скинии.'); }
    else { stage = 'march'; verse = 'Numbers 2:17'; message = () => t('The camp is complete. The cloud is taken up: who sets out first?', '营安好了。云彩收上去了：谁先起行？', 'Стан готов. Облако поднялось: кто выступает первым?'); }
    paint();
    askCheck(stage === 'houses' ? 'camp.tribes' : 'camp.houses');   // the stage just finished: one question, over the next one
    return;
  }
  paint();
}

function march(spot: Spot) {
  if (marched.includes(spot)) return;
  if (orderOf(spot) !== marched.length + 1) {
    verse = 'Numbers 2:9-31';
    message = () => t('Not yet. Each camp’s verses say when it sets out.', '还没轮到。各营的经文写明第几队起行。', 'Ещё рано. В стихах о каждом стане сказано, когда он выступает.');
    paint();
    return;
  }
  marched.push(spot);
  verse = spot === 'tent' ? 'Numbers 2:17' : SIDES[spot].verse;
  message = () => `${marched.length}. ${spot === 'tent' ? t('The tent of meeting, with the Levites', '会幕与利未营', 'Скиния собрания и левиты') : say(SIDES[spot].camp)}`;
  if (marched.length === 5) {
    stage = 'done';
    verse = 'Numbers 2:32-34';
    message = () => t(`All on the march. ${count(TOTAL)} were numbered by their camps; the Levites were not numbered among them.`, `各队都上路了。按军队数点的共有 ${count(TOTAL)} 名；利未人没有数在其中。`, `Все в пути. Исчислено по ополчениям ${count(TOTAL)}; левиты не были исчислены вместе с ними.`);
    paint();
    askCheck('camp.march');
    return;
  }
  paint();
}

function chose(spot: Spot) {
  if (stage === 'march') march(spot);
  else if (spot !== 'tent' && picked) place(picked, spot);
  else if (spot !== 'tent') { verse = SIDES[spot].verse; message = () => `${say(SIDES[spot].name)} · ${t('choose a name below first', '先在下面选一个名字', 'сначала выберите имя внизу')}`; paint(); }
}

const instructions = () => t('Drag a name to a side, or tap the name and then the side.', '把名字拖到一边，或先点名字再点那一边。', 'Перетащите имя на сторону или нажмите имя, затем сторону.');
const help = $<HTMLButtonElement>('.sitenav .gx-help');
help?.addEventListener('click', () => openSheet({
  title: t('How to play', '怎么玩', 'Как играть'), returnFocus: help,
  render(body) {
    const action = stage === 'done' ? $('#cp-again').textContent
      : stage === 'march' ? t('Include the tent when the Levites set out.', '利未人起行时，点会幕。', 'Когда выступают левиты, нажмите на скинию.')
      : instructions();
    body.textContent = $('#cp-task').textContent + '. ' + action;
  },
}));

function paint() {
  $('#cp-task').textContent = {
    tribes: t('Put each tribe on its side of the tent', '把各支派安在帐幕的哪一边', 'Поставьте каждое колено с нужной стороны'),
    houses: t('Put the Levites around the tent', '把利未人安在帐幕四围', 'Расставьте левитов вокруг скинии'),
    march: t('Tap the camps in the order they set out', '按起行的次序点各营', 'Нажимайте станы в порядке выступления'),
    done: t('The camp sets out', '全营起行', 'Стан выступает'),
  }[stage];
  $('#cp-count').textContent = stage === 'march' || stage === 'done' ? `${marched.length}/5` : `${placed.size}/${stage === 'tribes' ? TRIBES.length : TRIBES.length + HOUSES.length}`;
  $('#cp-say').textContent = message?.() ?? instructions();

  for (const side of Object.keys(SIDES) as Side[]) {
    const el = $(`[data-spot="${side}"]`);
    el.querySelector('h2')!.textContent = say(SIDES[side].name);
    el.querySelector('ul')!.replaceChildren(...TRIBES.filter((x) => x.side === side && placed.has(x.id)).map((x) => {
      const li = document.createElement('li');
      li.textContent = say(x.name);
      if (stage === 'done') { const n = document.createElement('small'); n.textContent = count(x.count); li.append(n); }
      return li;
    }));
    el.querySelector('.cp-house')!.textContent = HOUSES.filter((h) => h.side === side && placed.has(h.id)).map((h) => say(h.name)).join('');
  }
  $('[data-spot="tent"] b').textContent = t('Tent of meeting', '会幕', 'Скиния');
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-spot]'))) {
    const n = marched.indexOf(el.dataset.spot as Spot) + 1;
    el.dataset.n = n ? String(n) : '';
  }

  $('#cp-tray').replaceChildren(...(stage === 'march' || stage === 'done' ? [] : tray).map((id) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cp-chip'; b.dataset.item = id;
    b.textContent = say(item(id).name);
    b.setAttribute('aria-pressed', String(picked === id));
    return b;
  }));
  $('#cp-again').hidden = stage !== 'done';
  $('#cp-again').textContent = t('Play again', '再玩一次', 'Ещё раз');
  $('#cp-ref').textContent = localRef(verse);
}

// ── one finger: drag a name onto a side, or tap it and then tap the side ──
const spotAt = (x: number, y: number) => (document.elementFromPoint(x, y)?.closest('[data-spot]') as HTMLElement | null)?.dataset.spot as Spot | undefined;
let drag: { id: string; chip: HTMLElement; x: number; y: number; moved: boolean; pointer: number } | null = null;
const endDrag = () => {
  drag?.chip.classList.remove('held');
  document.getElementById('cp-ghost')?.remove();
  for (const el of Array.from(document.querySelectorAll('[data-spot].over'))) el.classList.remove('over');
  drag = null;
};
$('#cp-tray').addEventListener('pointerdown', (e) => {
  const chip = (e.target as HTMLElement).closest('.cp-chip') as HTMLElement | null;
  if (!chip || drag || e.button > 0) return;
  drag = { id: chip.dataset.item!, chip, x: e.clientX, y: e.clientY, moved: false, pointer: e.pointerId };
  chip.setPointerCapture(e.pointerId);
});
$('#cp-tray').addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pointer) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
  let ghost = document.getElementById('cp-ghost');
  if (!ghost) {
    drag.moved = true;
    drag.chip.classList.add('held');
    ghost = drag.chip.cloneNode(true) as HTMLElement;
    ghost.id = 'cp-ghost'; ghost.classList.remove('held'); ghost.removeAttribute('data-item'); ghost.setAttribute('aria-hidden', 'true');
    document.body.append(ghost);
  }
  ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`;
  const over = spotAt(e.clientX, e.clientY);
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-spot]'))) el.classList.toggle('over', el.dataset.spot === over && over !== 'tent');
});
$('#cp-tray').addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.pointer) return;
  const { id, moved } = drag, spot = moved ? spotAt(e.clientX, e.clientY) : undefined;
  endDrag();
  if (!moved) return;   // a tap: the click below picks it up
  if (spot && spot !== 'tent') place(id, spot);
});
$('#cp-tray').addEventListener('pointercancel', endDrag);
$('#cp-tray').addEventListener('click', (e) => {
  const chip = (e.target as HTMLElement).closest('.cp-chip') as HTMLElement | null;
  if (!chip) return;
  const id = chip.dataset.item!;
  picked = picked === id ? null : id;
  message = picked ? () => t(`${say(item(id).name)}: now tap a side.`, `${say(item(id).name)}：现在点一边。`, `${say(item(id).name)}: теперь нажмите сторону.`) : null;
  paint();
  $(`[data-item="${id}"]`)?.focus();
});
for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-spot]'))) {
  el.addEventListener('click', () => chose(el.dataset.spot as Spot));
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chose(el.dataset.spot as Spot); } });
}
$('#cp-again').addEventListener('click', () => {
  stage = 'tribes'; tray = shuffled(TRIBES).map((x) => x.id); placed.clear(); marched = []; picked = null; message = null; verse = 'Numbers 2:2';
  paint();
});

applyStatic();
installWalkPassage($('#cp-ref'));
onLocale(() => { applyStatic(); paint(); });
paint();
document.body.dataset.gameReady = 'true';
document.documentElement.dataset.surf = 'dark';   // the camp is drawn on the night ground, so the bars match it
pageReady();
