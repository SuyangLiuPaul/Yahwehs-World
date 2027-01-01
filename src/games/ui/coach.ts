import { el } from './dom.ts';
/** The hand that shows how to play: it presses a word, pulls it to its place and lets go, again and again until the player does it. It never takes a
 *  touch itself. Under reduced motion it stands still at the place it points to, with an arrow of dots from the start. */
const HAND = `<svg viewBox="0 0 48 56" width="48" height="56" aria-hidden="true"><path d="M17 5.5a4.5 4.5 0 0 1 9 0V24l1-.1V20a4 4 0 0 1 8 0v5l1-.1V23a3.8 3.8 0 0 1 7.6 0v13c0 9.500-6.400 16.500-16 16.500-7.500 0-11.500-3-15.500-9.500L5.300 33.500c-2.800-4.600 2.700-8.300 6.200-4.700L17 34z" fill="#fffaf0" stroke="#3a2607" stroke-width="2.600" stroke-linejoin="round"/></svg>`;
type P = { x: number; y: number };
export class Coach {
    private root = el('div', 'g-coach');
    private voice = el('span', 'g-coach-speech');
    say(text: string) {
        if (this.voice.textContent !== text) this.voice.textContent = text;
    }
    private hand = el('span', 'g-coach-hand'); private ghost = el('span', 'g-fly g-coach-word'); private ring = el('span', 'g-coach-ring'); private dots = el('span', 'g-coach-dots');
    private runs: Animation[] = []; private key = '';
    constructor() { this.hand.innerHTML = HAND; this.root.append(this.dots, this.ring, this.ghost, this.hand); this.root.setAttribute('aria-hidden', 'true'); this.root.hidden = true; this.voice.setAttribute('role', 'status'); this.voice.setAttribute('aria-atomic', 'true'); document.body.append(this.root, this.voice); }
    replay(text = this.voice.textContent ?? '') {
        this.say('');
        requestAnimationFrame(() => this.say(text));
    }
    get shown() { return !this.root.hidden; }
    hide() { if (this.root.hidden) return; for (const a of this.runs) a.cancel(); this.runs = []; this.key = ''; this.root.hidden = true; }
    /** Pull `word` from one point to another. */
    pull(word: string, from: P, to: P, still: boolean, times = Infinity) {
        const key = `${word}|${Math.round(from.x)},${Math.round(from.y)}|${Math.round(to.x / 8)},${Math.round(to.y / 8)}|${still}`;
        if (key === this.key) return;
        this.hide(); this.key = key; this.root.hidden = false;
        this.ghost.textContent = word; this.ghost.hidden = still; this.ring.hidden = false; this.dots.hidden = !still;
        const at = (p: P) => `translate(${p.x}px,${p.y}px)`;
        this.ring.style.left = `${to.x}px`; this.ring.style.top = `${to.y}px`;
        if (still) {
            this.hand.style.transform = at({ x: from.x - 6, y: from.y + 4 });
            const dx = to.x - from.x, dy = to.y - from.y;
            this.dots.style.width = `${Math.hypot(dx, dy)}px`; this.dots.style.transform = `${at(from)} rotate(${Math.atan2(dy, dx)}rad)`;
            return;
        }
        const o = { duration: 2600, iterations: times, easing: 'linear' }, go = 'cubic-bezier(.45,0,.25,1)';
        const path = (dx: number, dy: number, tail = '') => [
            { transform: `${at({ x: from.x + dx, y: from.y + dy + 16 })}${tail}`, opacity: 0, offset: 0 },
            { transform: `${at({ x: from.x + dx, y: from.y + dy })}${tail}`, opacity: 1, offset: .14 },
            { transform: `${at({ x: from.x + dx, y: from.y + dy })}${tail} scale(.92)`, opacity: 1, offset: .24, easing: go },
            { transform: `${at({ x: to.x + dx, y: to.y + dy })}${tail} scale(.92)`, opacity: 1, offset: .72 },
            { transform: `${at({ x: to.x + dx, y: to.y + dy })}${tail}`, opacity: 1, offset: .82 },
            { transform: `${at({ x: to.x + dx, y: to.y + dy + 10 })}${tail}`, opacity: 0, offset: 1 }];
        const word2 = path(0, 0, ' translate(-50%,-50%)'); word2[0]!.opacity = 0; word2[1]!.opacity = 0;
        this.runs = [this.hand.animate(path(-6, 6), o), this.ghost.animate(word2, o)];
        if (times !== Infinity) this.runs[0]!.onfinish = () => this.hide();
    }
    /** Follow a way with the finger down: a road, a rubbing to and fro, a circle. */
    follow(way: P[], still: boolean, ms = 2600) {
        const key = `follow|${way.map(p => `${Math.round(p.x / 6)},${Math.round(p.y / 6)}`).join(';')}|${still}`;
        if (key === this.key || !way.length) return;
        this.hide(); this.key = key; this.root.hidden = false; this.ghost.hidden = this.dots.hidden = this.ring.hidden = true;
        const pose = (p: P, s = 1) => `translate(${p.x - 6}px,${p.y + 6}px) scale(${s})`;
        this.hand.style.transform = pose(way.at(-1)!);
        if (!still) this.runs = [this.hand.animate([{ transform: pose(way[0]!), opacity: 0 }, ...way.map((p, i) => ({ transform: pose(p, .92), opacity: 1, offset: .12 + .74 * i / Math.max(1, way.length - 1) })), { transform: pose(way.at(-1)!), opacity: 0 }], { duration: ms, iterations: Infinity, easing: 'linear' })];
    }
    /** Point at a button and press it. */
    press(at: P, still: boolean) {
        const key = `press|${Math.round(at.x)},${Math.round(at.y)}|${still}`;
        if (key === this.key) return;
        this.hide(); this.key = key; this.root.hidden = false; this.ghost.hidden = this.dots.hidden = this.ring.hidden = true;
        const pose = (dy: number, s = 1) => `translate(${at.x - 6}px,${at.y + dy}px) scale(${s})`;   // not named t: that is the name of the translation call
        this.hand.style.transform = pose(6);
        if (!still) this.runs = [this.hand.animate([{ transform: pose(22) }, { transform: pose(6), offset: .4 }, { transform: pose(6, .88), offset: .52 }, { transform: pose(6), offset: .64 }, { transform: pose(22) }], { duration: 1300, iterations: Infinity, easing: 'ease-in-out' })];
    }
}
