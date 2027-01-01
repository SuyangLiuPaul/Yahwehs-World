// One question at the end of a stage (owner, 31 Dec 2026). No score, no timer, nothing lost: a wrong answer shows the verse with
// the words marked and the player chooses again; Skip (or Escape) is always there.
import './card.css';
import { fullLocale, t } from '../locale.ts';
import data from './checks.json';

type Lang = 'en' | 'zh-Hans' | 'zh-Hant' | 'ru';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

/** The verse with each of the answer's words marked. */
function marked(verse: string, words: readonly string[]) {
  const p = el('p', 'ck-verse'), low = verse.toLowerCase();
  const at = words.map((w) => [low.indexOf(w.toLowerCase()), w.length] as const).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
  let done = 0;
  for (const [i, n] of at) { if (i < done) continue; p.append(verse.slice(done, i), el('mark', '', verse.slice(i, i + n))); done = i + n; }
  p.append(verse.slice(done));
  return p;
}

/** Where the card's top edge stands: in the middle, but high enough that the verse of a wrong answer still fits below. It is set once, when the
 *  question opens, so that no answer moves under the finger when one is chosen. */
export const cardTop = (screen: number, now: number, longest: number) => Math.round(Math.max(12, Math.min((screen - now) / 2, screen - 12 - longest)));

/** Shows the question of `id` ("ark.a1") if there is one; `then` runs once, when the player has answered or skipped. */
export function askCheck(id: string, then: () => void = () => {}, reading?: { ref: string; text: string }[]) {
  const q = data.find((x) => x.id === id);
  if (!q || document.querySelector('dialog.ck')) { then(); return; }
  const lang = fullLocale() as Lang;
  const dialog = el('dialog', 'ck'), ask = el('h2', 'ck-ask', q.ask[lang]), list = el('div', 'ck-choices'), say = el('div', 'ck-say');
  ask.id = 'ck-ask';
  dialog.setAttribute('aria-labelledby', ask.id);
  say.setAttribute('role', 'status');
  const skip = el('button', 'ck-skip', t('Skip', '跳过', 'Пропустить')), next = el('button', 'ck-next', t('Continue', '继续', 'Дальше'));
  skip.type = next.type = 'button';
  next.hidden = true;
  let finished = false;
  const finish = () => { if (finished) return; finished = true; removeEventListener('resize', stand); dialog.close(); dialog.remove(); then(); };
  const again = () => [el('p', 'ck-line', `${t('Look at the verse again.', '再看看这节经文。', 'Посмотрите на стих ещё раз.')} ${q.ref[lang]}`), marked(q.verse[lang], q.mark[lang])];
  const stand = () => {
    if (!dialog.open || !list.isConnected) return;
    const held = Array.from(say.childNodes), nextHidden = next.hidden, skipHidden = skip.hidden;
    say.replaceChildren(); next.hidden = true; skip.hidden = false; const now = dialog.offsetHeight;
    say.replaceChildren(...again()); const longest = dialog.offsetHeight;
    say.replaceChildren(...held); next.hidden = nextHidden; skip.hidden = skipHidden;
    dialog.style.margin = `${cardTop(innerHeight, now, longest)}px auto auto`;
  };
  const choices = q.choices.map((c, i) => [Math.random(), c[lang], i === 0] as const).sort((a, b) => a[0] - b[0]);
  for (const [, text, right] of choices) {
    const b = el('button', 'ck-choice', text);
    b.type = 'button';
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-disabled') === 'true' || !next.hidden) return;
      if (right) {
        for (const other of Array.from(list.children)) other.setAttribute('aria-disabled', 'true');
        b.classList.add('right');
        say.replaceChildren(el('p', 'ck-line', `${t('Right.', '答对了。', 'Верно.')} ${q.ref[lang]}`));
        next.hidden = false; skip.hidden = true; next.focus();
      } else {
        b.setAttribute('aria-disabled', 'true');
        say.replaceChildren(...again());
      }
    });
    list.append(b);
  }
  skip.addEventListener('click', finish);
  next.addEventListener('click', finish);
  function question() {
    dialog.replaceChildren(ask, list, say, next, skip);
    if (dialog.open) { stand(); list.querySelector('button')?.focus(); }
  }
  const turn = el('button', 'ck-next ck-reading', next.textContent!);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); if (turn.isConnected) question(); else finish(); });
  if (reading?.length) {
    reading.forEach(({ ref, text }, i) => {
      const h = el('h2', 'ck-ask', ref);
      if (!i) h.id = ask.id;
      dialog.append(h, el('p', 'ck-verse', text));
    });
    turn.type = 'button';
    turn.addEventListener('click', question);
    dialog.append(turn);
  } else question();
  document.body.append(dialog);
  dialog.showModal();
  stand();
  addEventListener('resize', stand);
}
