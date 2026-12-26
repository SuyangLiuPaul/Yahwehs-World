import { Walker, type InputMode } from './controls.ts';
import { applyStatic } from '../locale.ts';

// The on-screen half of the controls, shared by both walks.
//
// The page shows what the visitor is actually using. It does not decide that
// at load from the shape of the device — see the note at the top of
// controls.ts — it follows the walker's observed input mode, which changes the
// moment a thumb, a key or a stick arrives. So a phone gets a stick and a
// jump button, a keyboard gets the key legend, a gamepad gets neither, and an
// iPad with a trackpad gets whichever of them its owner reaches for next.

// [en, zh, ru] — kbd entries are keycaps and are the same in every language.
type LegendItem = ['kbd', string] | [string, string, string];
const LEGEND: Record<InputMode, LegendItem[]> = {
  key: [
    ['kbd', 'W'], ['kbd', 'A'], ['kbd', 'S'], ['kbd', 'D'], ['move', '走动', 'идти'],
    ['kbd', '↑'], ['kbd', '↓'], ['walk', '前后', 'вперёд и назад'],
    ['kbd', '←'], ['kbd', '→'], ['turn', '转身', 'поворот'],
    ['kbd', 'Shift'], ['run', '快走', 'бежать'],
    ['kbd', 'Space'], ['jump', '跳', 'прыжок'],
    ['mouse to look', '鼠标转头', 'мышь — осмотреться'],
    ['kbd', 'Esc'], ['exit', '退出', 'выход'],
  ],
  touch: [
    ['left half: a stick to walk', '左半屏：摇杆走动', 'левая половина: джойстик для ходьбы'],
    ['right half: drag to look', '右半屏：拖动转头', 'правая половина: провести пальцем — осмотреться'],
    ['Run and Jump are buttons', '快走与跳是按钮', 'бег и прыжок — кнопки'],
  ],
  pad: [
    ['left stick to walk', '左摇杆走动', 'левый стик — ходьба'],
    ['right stick to look', '右摇杆转头', 'правый стик — осмотреться'],
    ['A to jump, trigger to run', 'A 跳，扳机快走', 'A — прыжок, курок — бег'],
  ],
};

/** Builds the legend for one mode. */
function legend(mode: InputMode): string {
  return LEGEND[mode]
    .map((it) => (it[0] === 'kbd'
      ? `<kbd>${it[1]}</kbd>`
      : `<span data-en="${it[0]}" data-zh="${it[1]}" data-ru="${it[2]}">${it[0]}</span>`))
    .join('');
}

export function bindInputUi(walker: Walker) {
  const stick = document.getElementById('stick');
  const knob = stick?.querySelector('i') as HTMLElement | null;
  const jump = document.getElementById('walk-jump') as HTMLButtonElement | null;
  const run = document.getElementById('walk-run') as HTMLButtonElement | null;
  const keys = document.querySelector('.keys');

  walker.onStick = ({ active, x, y, dx, dy }) => {
    if (!stick || !knob) return;
    stick.hidden = !active;
    if (!active) return;
    stick.style.left = `${x}px`;
    stick.style.top = `${y}px`;
    knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  };

  const show = (mode: InputMode) => {
    if (jump) jump.hidden = mode !== 'touch';
    if (run) run.hidden = mode !== 'touch';
    if (keys) { keys.innerHTML = legend(mode); applyStatic(); }
  };
  walker.onModeChange = show;
  // The opening guess, and only a guess: it is replaced by the first thing
  // the visitor actually does. It goes through the walker so that the walker's
  // own idea of the mode and the page's agree.
  walker.assume(Walker.touchOnly ? 'touch' : 'key');

  jump?.addEventListener('click', () => { walker.jump(); });
  run?.addEventListener('click', () => {
    const on = walker.toggleRun();
    run.setAttribute('aria-pressed', String(on));
    run.classList.toggle('on', on);
  });
}
