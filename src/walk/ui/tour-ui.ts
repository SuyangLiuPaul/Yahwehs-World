// The tour's interface as a caption, not a dashboard (walks spec §2.12, §1 quality 8).
//
//  · a title card as each stop begins — the place in the display serif, the verse reference small and italic beneath,
//    lower-left third, 0.6 s in, 3.5 s hold, then out (the HUD's one-line caption carries on);
//  · at the walk's start, the walk's name with its hour ("Early morning — the morning offering");
//  · one contextual prompt at a time, letter-spaced small caps, bottom centre; keyboard hints only with a keyboard;
//  · idle fade: 2.5 s without input and the plan, the stop list and the verse fade out; the row of buttons only dims, and
//    acts on the first tap. Any touch, key or pointer move brings all back in 0.2 s, and a tap where something had faded
//    away presses nothing; while the tour is paused nothing fades;
//  · a SOUND toggle in the HUD's one quiet row (off by default; ui/sound.ts).
//
// Timing runs on the stage's clock, so a review capture at `shot=1` and t = 1.5 s / 8 s is repeatable.
import { onLocale, t, fullLocale, hant } from '../../locale.ts';
import type { TourEndOptions } from './tour-end.ts';
import { russianRef, onRussianReady } from '../ru-static/load.ts';
import type { Stage } from '../render/stage.ts';
import type { SoundOptions } from './sound.ts';
import { soundToggle } from './sound-toggle.ts';
import { installWalkPassage, rememberRef } from './passage.ts';

interface Text { en: string; zh: string; ru?: string }
interface StopLike extends Text { ref: string; title?: Text }

export interface TourUiOptions {
  stage: Stage;
  title: Text;
  sound?: Omit<SoundOptions, 'camera'>;
  /** the element whose visibility means "walking" (default #hud) */
  hud?: HTMLElement | null;
}

const IN = 0.6, HOLD = 3.5, OUT = 0.6, IDLE = 2.5;
const WAKE = 400; // ms after the waking finger lifts: longer than the 300-350 ms a phone may hold a tap's click back

/** The place line of a caption: the part before its first " — " / " · " / ": ", and short (spec 2.12; the review found
 *  five-line cards over the subject): past ~36 Latin / 16 CJK characters it stops at the first comma or bracket. */
export function placeLine(s: string): string {
  let m = s.split(/\s+—\s+|\s·\s|：|: /)[0]!.trim();
  const cjk = /[\u3000-\u9fff]/.test(m);
  if (m.length > (cjk ? 16 : 36)) {
    const cut = m.split(cjk ? /[，、（(；]/ : /,\s|\s\(|;\s|\s—\s/)[0]!.trim();
    if (cut.length >= 4) m = cut;
    if (m.length > (cjk ? 16 : 40)) {
      if (cjk) m = m.slice(0, 16);
      else { const w = m.slice(0, 40); m = w.slice(0, Math.max(w.lastIndexOf(' '), 24)); }
      m = m.replace(/[\s,;:—-]+$/, '') + '…';
    }
  }
  return m;
}

/** A stop's reference in the reader's language only: "王上 7:15 · 1 Kgs 7:15" shows "1 Kgs 7:15" in English,
 *  "王上 7:15" in Chinese (Traditional for zh-Hant) and "3 Цар 7:15" in Russian (ru.ts `refIn`). */
export function refFor(ref: string): string {
  const loc = fullLocale();
  const parts = ref.split(' · ');
  const en = parts[parts.length - 1]!;
  const shown = loc === 'ru' ? russianRef(en) : loc === 'en' ? en : hant(parts[0]!);
  rememberRef(shown, en);
  return shown;
}

export function installTourUi(opts: TourUiOptions) {
  const { stage } = opts;
  const hud = opts.hud ?? document.getElementById('hud');
  const root = document.documentElement;
  root.classList.add('walk-ui');
  const verseButton = document.getElementById('verse');
  if (verseButton) installWalkPassage(verseButton);

  const card = document.createElement('div');
  card.id = 'walk-card';
  card.setAttribute('aria-hidden', 'true');
  card.innerHTML = '<p class="wc-place"></p><p class="wc-ref"></p>';
  const prompt = document.createElement('div');
  prompt.id = 'walk-prompt';
  prompt.setAttribute('aria-hidden', 'true');
  document.body.append(card, prompt);
  if (hud && typeof ResizeObserver !== 'undefined') {
    const measure = () => { if (hud.offsetHeight) root.style.setProperty('--walk-hud-h', `${Math.round(innerHeight - hud.getBoundingClientRect().top)}px`); };
    new ResizeObserver(measure).observe(hud);
  }
  const placeEl = card.querySelector('.wc-place') as HTMLElement;
  const refEl = card.querySelector('.wc-ref') as HTMLElement;

  let cardText: { place: () => string; ref: () => string } | null = null;
  let since = 1e9;          // seconds since the card was raised
  let idle = 0;             // seconds since the last input
  let promptKind: string | null = null;
  let startedAt: number | null = null;
  let keyboard = !matchMedia('(pointer: coarse)').matches;

  const render = () => {
    if (!cardText) return;
    placeEl.textContent = cardText.place();
    refEl.textContent = cardText.ref();
  };
  const showCard = (place: () => string, ref: () => string) => {
    cardText = { place, ref };
    since = 0;
    render();
  };

  const PROMPTS: Record<string, () => string> = {
    look: () => keyboard ? t('Drag · look around   W A S D · walk on', '拖动 · 环顾   W A S D · 自己走', 'Перетащите · осмотреться   W A S D · идти самому')
      : t('Drag · look around', '拖动 · 环顾四周', 'Проведите · осмотреться'),
    walk: () => keyboard ? t('W A S D · walk   Mouse · look', 'W A S D · 行走   鼠标 · 环顾', 'W A S D · идти   Мышь · смотреть')
      : t('Left thumb · walk   Right · look', '左手 · 行走   右手 · 环顾', 'Левый палец · идти   правый · смотреть'),
  };
  const setPrompt = (kind: string | null) => { promptKind = kind; prompt.textContent = kind ? PROMPTS[kind]?.() ?? '' : ''; };

  // ── sound toggle in the quiet row ──
  let sound: ReturnType<typeof soundToggle> | null = null;
  let soundBtn: HTMLButtonElement | null = null;
  if (opts.sound) {
    sound = soundToggle({ ...opts.sound, camera: stage.camera });
    soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.id = 'walk-sound';
    const label = () => {
      soundBtn!.textContent = t('Sound', '声音', 'Звук');
      soundBtn!.setAttribute('aria-pressed', String(sound!.on));
      soundBtn!.setAttribute('aria-label', sound!.on ? t('Sound on — turn off', '声音已开 · 点按关闭', 'Звук включён — выключить') : t('Sound off — turn on', '声音已关 · 点按开启', 'Звук выключен — включить'));
    };
    label();
    soundBtn.addEventListener('click', () => { sound!.toggle(); label(); });
    const side = document.querySelector('.hud-side');
    const anchor = document.getElementById('model-info');
    if (anchor?.parentElement === side) anchor!.after(soundBtn); else side?.append(soundBtn);
    onLocale(label);
  }

  // ── a phone keeps one row of buttons; "More" opens the plan, the stop list and the page's tools (style.css) ──
  const next = document.getElementById('tour-next');
  if (hud && next) {
    const more = document.createElement('button');
    more.type = 'button';
    more.id = 'walk-more';
    more.setAttribute('aria-expanded', 'false');
    const word = () => { more.textContent = t('More', '更多', 'Ещё'); };
    more.addEventListener('click', () => more.setAttribute('aria-expanded', String(hud.classList.toggle('more'))));
    next.after(more);
    word();
    onLocale(word);
  }

  // ── idle ──
  const wake = (e?: Event) => {
    if (e && (e.type === 'keydown')) keyboard = true;
    if (e && e.type === 'touchstart') keyboard = false;
    idle = 0;
  };
  for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, wake, { passive: true, capture: true });
  // A tap where the plan, the stop list or the verse has faded only brings them back (style.css): they take no taps from its first touch until its click,
  // which a browser aims anew after the finger lifts, has come and gone. Keys and a screen reader's activation still reach them.
  let settle: ReturnType<typeof setTimeout> | undefined;
  addEventListener('pointerdown', () => {
    if (!root.classList.contains('walk-idle')) return;
    clearTimeout(settle);
    root.classList.add('walk-waking');
  }, { passive: true, capture: true });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => {
    if (!root.classList.contains('walk-waking')) return;
    clearTimeout(settle);
    settle = setTimeout(() => root.classList.remove('walk-waking'), WAKE);
  }, { passive: true, capture: true });

  stage.onShot((tt) => { since = tt; idle = tt; });

  // On a wide screen the closed stop menu shows its number only: the name is already in the line under it, and cut at
  // that width no stray dot is left behind it.
  const menu = document.getElementById('tour-stop') as HTMLSelectElement | null, ink = document.createElement('canvas').getContext?.('2d');
  let menuShown = '';
  // A closed native menu cannot wrap, so a phone shows the stop's whole name in a box of its own under the menu, which lies
  // over it unseen and still takes the tap (style.css).
  const full = menu?.parentElement ? document.createElement('div') : null;
  if (menu && full) {
    const pick = document.createElement('div');
    pick.className = 'stop-pick';
    full.id = 'tour-stop-name';
    full.setAttribute('aria-hidden', 'true');
    menu.before(pick);
    pick.append(full, menu);
  }
  void document.fonts?.ready.then(() => { menuShown = ''; });   // measure again in the real face
  const fitMenu = () => {
    // A phone on its side is wide, but there the menu lies unseen over the name's box (style.css) and keeps that box's width.
    const text = menu?.selectedOptions?.[0]?.textContent ?? '', wide = typeof matchMedia === 'function' && matchMedia('(min-width: 768px) and (min-height: 481px)').matches;
    const key = `${wide}|${text}|${menu?.offsetParent ? 1 : 0}`;
    if (!menu || !ink || key === menuShown) return;
    menuShown = key;
    if (full) full.textContent = text;
    if (!wide || !text) { menu.style.width = ''; return; }
    const css = getComputedStyle(menu), px = (v: string) => parseFloat(v) || 0;
    ink.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    menu.style.width = `${Math.ceil(ink.measureText(text.split(' · ')[0]!).width + px(css.paddingLeft) + px(css.paddingRight) + px(css.borderLeftWidth) + px(css.borderRightWidth)) + 2}px`;
    menu.style.textOverflow = 'clip';
  };
  stage.onFrame((dt) => {
    fitMenu();
    since += dt;
    if (cardText && root.classList.contains('walk-travel')) since = 0;   // the title card rises when the camera arrives, not when it sets off
    idle += dt;
    const walking = !hud || !hud.hidden;
    // card
    let a = 0;
    if (walking && cardText) {
      if (since < IN) a = since / IN;
      else if (since < IN + HOLD) a = 1;
      else if (since < IN + HOLD + OUT) a = 1 - (since - IN - HOLD) / OUT;
    }
    card.style.opacity = a.toFixed(3);
    card.style.visibility = a > 0 ? 'visible' : 'hidden';
    // a phone's caption line repeats the card's words a hand's width under them: it waits for the card to go (style.css)
    root.classList.toggle('walk-card-up', a > 0);
    // prompt: one at a time, after the card has landed, gone before the chrome goes
    const p = walking && promptKind && since > 0.8 && since < 6 ? Math.min(1, (since - 0.8) / 0.4, (6 - since) / 0.4) : 0;
    prompt.style.opacity = p.toFixed(3);
    prompt.style.visibility = p > 0 ? 'visible' : 'hidden';
    // idle fade of the chrome (CSS does the easing: 0.4 s out, 0.2 s in)
    root.classList.toggle('walk-idle', walking && idle > IDLE && !root.classList.contains('walk-paused') && !document.querySelector('dialog[open]'));
    sound?.update();
  });

  onRussianReady(render);
  onLocale(() => { render(); setPrompt(promptKind); });

  let closeEnd: (() => void) | undefined;
  return {
    sound,
    connect(part: typeof import('../guide.ts'), options: TourEndOptions) {
      sound?.connect(part.WalkSound);
      closeEnd = part.installTourEnd(options);
    },
    dismissEnd() { closeEnd?.(); },
    /** a tour stop begins */
    stop(s: StopLike, index = 1) {
      closeEnd?.();
      if (index === 0 && startedAt !== null && since < 0.5) { setPrompt('look'); return; }
      const title = s.title;
      showCard(() => (title ? t(title.en, title.zh, title.ru) : placeLine(t(s.en, s.zh, s.ru ?? s.en))), () => refFor(s.ref));
      setPrompt('look');
    },
    /** the walk begins: its name and hour */
    start() {
      closeEnd?.();
      startedAt = 0;
      const look = stage.look;
      showCard(() => t(opts.title.en, opts.title.zh, opts.title.ru), () => t(look.hour.en, look.hour.zh, look.hour.ru));
      setPrompt(null);
    },
    /** free walking begins */
    free() { closeEnd?.(); since = 0; cardText = null; setPrompt('walk'); },
    prompt: setPrompt,
  };
}
