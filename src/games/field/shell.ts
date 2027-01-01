import '../game.css';
import './field.css';
import { beganActivity } from '../../gallery/last-activity.ts';
import { applyStatic, bindSwitch, fullLocale, onLocale, setLocale, t } from '../../locale.ts';
import { loadingSteps, loadingStep, pageReady } from '../../site-shell.ts';
import { getPlatform } from '../../platform/index.ts';
import { readTheme, setReadTheme, type ReadTheme } from '../../gallery/chrome.ts';
import { refText } from '../../gallery/data.ts';
import { askCheck } from '../../checks/card.ts';
import type { Card, Edition, Words } from '../core/contracts.ts';
import { parsed, SAVE_KEY, type Storage } from '../core/save.ts';
import { createSound } from '../engine/audio.ts';
import { el, gbtn, ibtn, ico, link, fitName } from '../ui/dom.ts';
import { verse } from '../ui/card.ts';
import { gameHelp, gameIntro } from '../ui/help.ts';
import { Coach } from '../ui/coach.ts';
import { Sheet } from '../ui/sheet.ts';
import { label } from '../ui/strings.ts';
import { plaqueFoot, type GameSpec, type Kit, type Own, type Piece, type Ref, type Run, type Stroke, type Target } from './kit.ts';
import { FieldScene, type P3 } from './scene.ts';
import { bindTouch, SLOP } from './touch.ts';
import { decode, encode, fieldKey, fresh, type FieldSave } from './save.ts';
import { F } from './strings.ts';

/** The frame round a hands-on game: the site's header, the verse, one line that says what to do, the hand that shows it, the question at the end
 *  of a stage, saving. A game gives its stages (kit.ts Run); everything here is the same for all of them. */
export function play(spec: GameSpec) {
    const query = new URLSearchParams(location.search), capture = import.meta.env.DEV && query.get('game') === 'capture';
    const words = (w: Words) => t(w.en, w.zh, w.ru), audio = createSound();
    const key = fieldKey(spec.id);
    let save: FieldSave = fresh(), storage: Storage | undefined, writing: Promise<unknown> = Promise.resolve();
    let mode: 'title' | 'play' | 'between' | 'finish' = 'title', run: Run | undefined, serial = 0, scene: FieldScene;
    let cards: Record<string, Record<Edition, string>> = {}, chosen = '', held: { id: string; to?: string } | undefined, said: { w: Words; kind: string; t: number } | undefined, sayTimer: ReturnType<typeof setTimeout> | undefined, asked = '', roof = 0, idleTimer: ReturnType<typeof setTimeout> | undefined, coaching = false;
    const system = matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = () => save.settings.motion === 'reduced' || save.settings.motion === 'auto' && system.matches;
    const edition = (): Edition => ({ 'zh-Hans': 'cuvs-yhwh', 'zh-Hant': 'cuvs-yhwh-tr', ru: 'rst-yhwh', en: 'bsb-yhwh' } as Record<string, Edition>)[fullLocale()] ?? 'bsb-yhwh';
    const home = document.getElementById('game-home') as HTMLAnchorElement | null ?? link('', '/'); home.id = 'game-home';
    const canvas = el('canvas', 'game-canvas'), ui = el('div', 'g-ui f-ui'), pins = el('div', 'f-pins'), keys = el('div', 'f-keys'), sheet = new Sheet(), coach = new Coach();
    canvas.setAttribute('role', 'img');
    pins.setAttribute('aria-hidden', 'true');
    document.body.prepend(ui); document.body.append(canvas);
    const motionAttr = () => { document.documentElement.dataset.motion = reduced() ? 'reduced' : 'full'; };
    const cardOf = (r: Ref): Card => ({ ref: { b: r.b, c: r.c, v: [r.v, r.v], role: 'card' }, text: cards[`${r.b}.${r.c}.${r.v}`]?.[edition()] ?? '', takes: [] } as unknown as Card);
    const refName = (r: Ref) => { const s = r.b * 1e6 + r.c * 1000 + r.v; return refText({ b: r.b, s, e: s }) || `${r.c}:${r.v}`; };
    const readHref = (r: Ref) => `/bible.html#ref=${encodeURIComponent(`${spec.books?.[r.b] ?? spec.book} ${r.c}:${r.v}`)}`;
    const stage = () => spec.stages[save.at];
    const store = () => { if (capture || !storage) return; const raw = encode(save); writing = writing.catch(() => {}).then(() => storage!.set(key, raw)).catch(() => {}); };

    // ── the picture's pins: plaques, rings, and the same things for the keyboard ─────────
    const pinned = new Map<string, HTMLElement>();
    function drawPins() {
        if (!run || mode !== 'play') { pins.replaceChildren(); pinned.clear(); keys.replaceChildren(); return; }
        const want = new Set<string>(), put = (id: string, cls: string, at: P3, fill: (n: HTMLElement) => void, r = 0) => {
            want.add(id); let n = pinned.get(id); if (!n) { n = el('span'); pinned.set(id, n); pins.append(n); }
            if (n.className !== cls) n.className = cls; fill(n);
            const p = scene.project(at), half = r ? 0 : Number(n.dataset.w ?? 0) / 2 + 6, x = r ? p.x : Math.max(half, Math.min(innerWidth - half, p.x)); n.style.left = `${x.toFixed(1)}px`; n.style.top = `${(cls.startsWith('f-tag') ? plaqueFoot(p.y, cls.includes('strong') ? 27 : 22, roof) : p.y).toFixed(1)}px`; if (r) n.style.width = n.style.height = `${r * 2}px`;
        };
        const tags = run.tags(); for (const g of tags) put(`tag-${g.id}`, `f-tag${g.strong ? ' f-tag--strong' : ''}`, g.at, n => { if (n.dataset.t !== g.text) { n.dataset.t = g.text; n.textContent = g.text; n.dataset.w = String(n.offsetWidth); } if (g.colour) n.style.setProperty('--dot', g.colour); n.classList.toggle('f-tag--dot', !!g.colour); });
        apart(tags.map(g => pinned.get(`tag-${g.id}`)!));
        const inHand = held?.id ?? chosen;
        if (inHand) for (const g of run.targets(inHand)) put(`ring-${g.id}`, `f-ring${held?.to === g.id ? ' on' : ''}`, g.at, () => {}, reach(g));
        const goal = !inHand && marked(); if (goal) put('mark', 'f-ring', goal.g.at, () => {}, reach(goal.g));
        const o = inHand ? undefined : run.own?.();
        if (o) { const r = reach(o); if (o.goal) put('mark', 'f-ring', o.goal, () => {}, Math.max(24, 1.9 * scene.perCubit())); else put('own', `f-dial f-dial--${o.kind}${o.ready ? ' on' : ''}`, o.at, n => { n.style.setProperty('--p', String(Math.min(1, o.full ?? 0))); if (o.letGo !== undefined) { n.style.setProperty('--from', `${(o.letGo - o.wide!) * 180 / Math.PI + 90}deg`); n.style.setProperty('--wide', `${o.wide! * 360 / Math.PI}deg`); } }, r * 1.12); }
        if (chosen) { const p = run.pieces().find(x => x.id === chosen); if (p) put('chosen', 'f-ring f-ring--piece', p.at, () => {}, 26); }
        for (const [id, n] of pinned) if (!want.has(id)) { n.remove(); pinned.delete(id); }
        placeKeys();
    }
    /** No plaque lies on another: where two would, the one further off is lifted until it stands clear, or goes to the side where the verse is in the way. */
    function apart(list: HTMLElement[]) {
        const set: { x: number; y: number; w: number; h: number }[] = [];
        for (const n of list.map(n => ({ n, x: parseFloat(n.style.left), y: parseFloat(n.style.top), w: Number(n.dataset.w ?? 0), h: n.classList.contains('f-tag--strong') ? 27 : 22 })).sort((a, b) => b.y - a.y)) {
            const y0 = n.y; for (const o of set) if (Math.abs(n.x - o.x) < (n.w + o.w) / 2 + 2 && n.y > o.y - o.h - 2 && n.y - n.h < o.y + 2) { if (o.y - o.h - 2 - n.h > roof) n.y = o.y - o.h - 2; else n.x = o.x + (n.x < o.x ? -1 : 1) * ((n.w + o.w) / 2 + 3); }
            if (y0 - n.y < 52) { n.n.style.top = `${n.y.toFixed(1)}px`; n.n.style.left = `${n.x.toFixed(1)}px`; } set.push(n);
        }
    }
    /** Every thing in the picture has a button of its own for the keyboard and for a screen reader; a finger goes through it to the picture. */
    function placeKeys() {
        if (!run) return;
        const inHand = chosen, own = inHand ? undefined : run.own?.(), list: { g: { id: string; at: P3; name: Words }; act: () => void }[] = inHand ? run.targets(inHand).map(g => ({ g, act: () => put(inHand, g.id) })) : [...(own ? [{ g: own, act: () => once(own) }] : []), ...run.pieces().map(g => ({ g, act: () => press(g as Piece) }))];
        const sig = list.map(x => x.g.id).join();
        if (keys.dataset.sig !== sig) { const had = keys.contains(document.activeElement); keys.dataset.sig = sig; keys.replaceChildren(...list.map(({ g }) => { const b = el('button', 'f-key'); b.type = 'button'; b.dataset.id = g.id; return b; })); if (had) (keys.firstElementChild as HTMLElement | null)?.focus(); }
        list.forEach(({ g, act }, i) => { const b = keys.children[i] as HTMLButtonElement, p = scene.project(g.at); b.setAttribute('aria-label', words(g.name)); b.onclick = act; b.style.left = `${p.x}px`; b.style.top = `${p.y}px`; });
    }
    /** The ringed goal while nothing is in hand. */
    function marked() { const m = run?.mark?.(), g = m && run!.targets(m.piece).find(x => x.id === m.target); return m && g ? { piece: m.piece, g } : undefined; }
    const reach = (g: { r: number }) => Math.max(24, g.r * scene.perCubit());

    // ── hands ────────────────────────────────────────────────────────────
    const dist = (a: { x: number; y: number }, x: number, y: number) => Math.hypot(a.x - x, a.y - y);
    function pieceAt(x: number, y: number): Piece | undefined {
        if (!run || mode !== 'play') return undefined;
        let best: Piece | undefined, d0 = 1e9;
        for (const p of run.pieces()) { const d = dist(scene.project(p.at), x, y) / reach(p); if (d < 1.15 && d < d0) { best = p; d0 = d; } }
        return best;
    }
    function targetAt(id: string, x: number, y: number, y2 = y): Target | undefined {
        let best: Target | undefined, d0 = 1e9;
        for (const g of run?.targets(id) ?? []) { const c = scene.project(g.at), d = Math.min(dist(c, x, y), dist(c, x, y2)) / reach(g); if (d < 1.1 && d < d0) { best = g; d0 = d; } }
        return best;
    }
    // a doing of the stage's own: the finger is told of from the first touch to the last
    const STILL = { move: () => false, drop() { /* the story is moving: the picture stays where it is */ }, cancel() { /* as above */ } };
    const once = (o: Own) => { coach.hide(); coaching = false; o.once(); drawPins(); idle(); };
    /** A finger is put on the line of the ring as often as inside it, and round a sling it is put well outside: neither may push the picture about instead. */
    const catches = (o: Own) => o.about ? o.about * scene.perCubit() : reach(o) * (o.kind === 'swing' ? 2.4 : 1.4);
    function ownAt(x: number, y: number) { const o = mode === 'play' ? run?.own?.() : undefined; return o && dist(scene.project(o.at), x, y) <= catches(o) ? o : undefined; }
    function hold(o: Own, x: number, y: number) {
        const t0 = performance.now(), size = reach(o), mine = serial, about = (px: number, py: number) => { const c = scene.project(o.at); return Math.atan2(py - c.y, px - c.x); };
        let lx = x, ly = y, far = 0, turn = about(x, y), last = t0, over = false;
        const now = () => { const n = mine === serial ? run?.own?.() : undefined; return n?.id === o.id ? n : undefined; };
        const stroke = (px: number, py: number): Stroke => { const a = about(px, py), d = Math.atan2(Math.sin(a - turn), Math.cos(a - turn)), step = Math.hypot(px - lx, py - ly), at = performance.now(), ms = at - last; far += step; turn = a; lx = px; ly = py; last = at; return { ground: scene.ground2(px, py), angle: a, turned: d, path: step / size, ms }; };
        coach.hide(); coaching = false; clearTimeout(idleTimer); o.begin?.();
        const beat = o.kind === 'hold' ? setInterval(() => { const n = now(); if (!n) { clearInterval(beat); return; } n.move?.(stroke(lx, ly)); drawPins(); }, 90) : undefined;
        const end = (px: number, py: number, touch: boolean) => { if (over) return; over = true; clearInterval(beat); const n = now(); if (!n) { idle(); return; } const s = stroke(px, py); if (touch && far < SLOP && performance.now() - t0 < 400) n.once(); else n.end?.(s); drawPins(); idle(); };
        return { now: true, move(px: number, py: number) { const n = now(); if (!n) { clearInterval(beat); return o.kind === 'lead' && mine === serial && !run?.pieces().length && !run?.own?.(); } n.move?.(stroke(px, py)); drawPins(); return true; }, drop(px: number, py: number) { end(px, py, true); }, cancel() { end(lx, ly, false); } };
    }
    function put(id: string, target: string) { chosen = ''; held = undefined; run?.drop(id, target); drawPins(); idle(); }
    function press(p: Piece) {
        coach.hide(); coaching = false;
        const no = run?.refuse?.(p.id); if (no) { say(no, 'no'); audio.play('knock', .8); return; }
        if (p.tap) { run?.tap?.(p.id); idle(); return; }
        const only = run!.targets(p.id);
        chosen = chosen === p.id ? '' : p.id; if (chosen) { audio.play('take'); if (only.length > 1 || only.length === 1) say(F.picked); }
        drawPins(); idle();
    }
    function tap(x: number, y: number) {
        if (mode !== 'play' || !run) return;
        if (chosen) { const g = targetAt(chosen, x, y); if (g) { put(chosen, g.id); return; } }
        const p = pieceAt(x, y); if (p) { press(p); return; } if (chosen) { chosen = ''; drawPins(); return; }
        const o = run.own?.(); if (o?.goal && dist(scene.project(o.goal), x, y) <= Math.max(30, 2.4 * scene.perCubit())) { once(o); return; }
        const goal = marked(); if (goal && dist(scene.project(goal.g.at), x, y) <= reach(goal.g)) { coach.hide(); coaching = false; put(goal.piece, goal.g.id); }
    }
    /** The next thing is taken in hand: what was said of the last one makes room for what there is to do now. */
    const heard = () => { if (said && performance.now() - said.t > 700) { clearTimeout(sayTimer); said = undefined; line(); } };
    function grab(x: number, y: number, touch: boolean) {
        const p = pieceAt(x, y), o = p ? undefined : ownAt(x, y); if (o || p && !p.tap) heard(); if (o) return hold(o, x, y); if (mode === 'play' && run && !run.pieces().length && !run.own?.()) return STILL; if (!p || p.tap) return undefined;
        const raise = touch ? 34 : 0, from = scene.at(p.id);
        return {
            move(px: number, py: number) {
                if (!held) {
                    const no = run?.refuse?.(p.id); if (no) { say(no, 'no'); audio.play('knock', .8); return false; }
                    coach.hide(); coaching = false; chosen = ''; held = { id: p.id }; run?.lift?.(p.id); audio.play('take');
                }
                const [gx, gz] = scene.ground2(px, py - raise + 14); scene.move(p.id, [gx, 0, gz], 24);
                held.to = targetAt(p.id, px, py - raise, py)?.id; drawPins(); return true;
            },
            drop(px: number, py: number) { const g = targetAt(p.id, px, py - raise, py); held = undefined; if (g) put(p.id, g.id); else { this.cancel(); say(F.missed); } },
            cancel() { held = undefined; if (from) { const now = scene.at(p.id); if (now) { scene.move(p.id, now, 0); void scene.fly(p.id, from, 260, .6); } } run?.back?.(p.id); drawPins(); idle(); },
        };
    }

    // ── saying, showing ──────────────────────────────────────────────────
    function say(w: Words, kind = '') { said = { w, kind, t: performance.now() }; clearTimeout(sayTimer); sayTimer = setTimeout(() => { said = undefined; line(); }, 4200); line(); }
    function line() {
        const strip = ui.querySelector<HTMLElement>('.f-task'); if (!strip || !run) return;
        const text = words(said?.w ?? run.task()); if (!said) asked = text; const n = strip.querySelector('.f-line')!, c = run.count();
        strip.dataset.kind = said?.kind ?? ''; if (n.textContent !== text) n.textContent = text;
        const count = strip.querySelector('.f-count')!; count.textContent = c.of ? `${c.n} / ${c.of}` : ''; count.setAttribute('aria-label', `${c.n} / ${c.of}`);
        const bar = ui.querySelector<HTMLElement>('.f-bar i'); if (bar) bar.style.width = `${c.of ? c.n / c.of * 100 : 0}%`;
    }
    /** There is something else to do now: what was said of the last thing is left standing long enough to be read, and no longer. */
    function onward() { if (!said || said.kind === 'no' || !run?.hint() || words(run.task()) === asked) return; clearTimeout(sayTimer); sayTimer = setTimeout(() => { said = undefined; line(); }, Math.max(0, said.t + 1800 - performance.now())); }
    const middle = (p: P3) => scene.project(p);
    /** What the finger does in a doing of the stage's own, on the glass. */
    function way(o: Own): { x: number; y: number }[] {
        const c = middle(o.at), r = reach(o);
        if (o.kind === 'swing') { const n = 30, end = o.letGo ?? 0; return Array.from({ length: n + 1 }, (_, i) => { const a = end - (1 - i / n) * Math.PI * 5; return { x: c.x + Math.cos(a) * r * .8, y: c.y + Math.sin(a) * r * .8 }; }); }
        if (o.kind === 'rub') return Array.from({ length: 9 }, (_, i) => ({ x: c.x + (i % 2 ? .6 : -.6) * r, y: c.y + (i / 8 - .5) * r * .7 }));
        return o.trace ? o.trace().map(middle) : [c];
    }
    /** The hand shows the next thing to do, on the very things in the picture. */
    function show() {
        if (!run || mode !== 'play' || sheet.isOpen || document.querySelector('dialog[open]')) return;
        const h = run.hint(); if (!h) { coach.hide(); return; }
        coaching = true;
        const task = words(run.task());
        if (h.press) { coach.say(task); coach.press(middle(h.press), reduced()); return; }
        const o = h.own && run.own?.(); if (o) { coach.say(task + ' · ' + words(o.name)); if (o.kind === 'hold') coach.press(middle(o.at), reduced()); else coach.follow(way(o), reduced(), o.kind === 'swing' ? 3600 : 2600); return; }
        const p = run.pieces().find(x => x.id === h.piece), g = p && run.targets(p.id).find(x => x.id === h.target); if (!p) return;
        const name = words(p.name);
        coach.say(task + ' ' + (p.tap || !g
            ? t(`Tap “${name}”.`, `点「${name}」。`, `Нажмите «${name}».`)
            : t(`Move “${name}” to “${words(g.name)}”.`, `把「${name}」移到「${words(g.name)}」。`, `Перенесите «${name}» на «${words(g.name)}».`)));
        if (p.tap || !g) coach.press(middle(p.at), reduced()); else coach.pull(words(p.name), middle(p.at), middle(g.at), reduced());
    }
    function idle() { clearTimeout(idleTimer); if (capture && !query.get('teach')) return; idleTimer = setTimeout(show, 9000); }

    // ── the page ─────────────────────────────────────────────────────────
    function header() {
        const top = el('header', 'g-top'); home.className = 'g-sign game-home'; home.setAttribute('aria-label', label('home')); const sign = el('b', '', words(spec.title)); home.replaceChildren(ico('home'), sign);
        requestAnimationFrame(() => sign.classList.toggle('two', sign.scrollWidth > sign.clientWidth));   // a long name takes two lines, as in the other games
        const prog = el('button', 'g-plate g-prog'); prog.type = 'button'; prog.dataset.k = 'stages'; const pips = el('span', 'g-pips');
        spec.stages.forEach((_, i) => { const p = el('i', i < save.at || mode === 'finish' ? 'done' : i === save.at ? 'now' : ''); pips.append(p); });
        prog.append(pips, el('span', 'f-at', `${mode === 'finish' ? spec.stages.length : save.at + 1} / ${spec.stages.length}`)); prog.setAttribute('aria-label', `${words(F.stages)}: ${Math.min(save.at + 1, spec.stages.length)} / ${spec.stages.length}`); prog.addEventListener('click', openStages);
        const set = ibtn('settings', label('settings'), () => openSettings(), 'g-plate g-settings'); set.dataset.k = 'settings';
        const help = gameHelp(() => {
            if (mode === 'play' && run?.hint()) { coach.hide(); show(); coach.replay(); }
            else howToPlay(help);
        });
        top.append(home, el('span', 'sp'), prog, set, help); fitName(top); return top;
    }
    const refRow = (r: Ref, notes: boolean) => {
        const row = el('div', 'g-ref'), read = link('', readHref(r)); read.append(label('read'), ico('next')); read.setAttribute('aria-label', `${label('read')}: ${refName(r)}`);
        row.append(el('span', 'f-refname', refName(r)));
        if (notes) { const b = el('button', 'f-notes', words(F.notes)); b.type = 'button'; b.dataset.k = 'notes'; b.addEventListener('click', openNotes); row.append(b); }
        row.append(read); return row;
    };
    const verseOf = (r: Ref) => verse(cardOf(r), edition(), 0, new Set(), () => {}, false, true, true);
    const stageName = (i: number) => t(`Stage ${i + 1}`, `第 ${i + 1} 关`, `Этап ${i + 1}`);
    let cardAt = ''; const refNow = () => run?.ref?.() ?? stage()!.ref, refKey = (r: Ref) => `${r.b}.${r.c}:${r.v}`;
    function playCard() {
        const s = stage()!, r = refNow(), card = el('section', 'f-card'), h = el('h2'); card.setAttribute('aria-label', words(s.title)); cardAt = refKey(r);
        h.append(el('span', 'f-no', String(save.at + 1)), words(s.title)); card.append(h, verseOf(r), refRow(r, true)); return card;
    }
    /** The verse goes on with the story, where a stage has more than one. */
    function turnCard() { const old = ui.querySelector('.f-card'); if (mode !== 'play' || !old || !run || cardAt === refKey(refNow())) return; const card = playCard(); card.classList.add('turned'); old.replaceWith(card); applyStatic(); safe(); }
    function paint() {
        const parts: HTMLElement[] = [header()];
        ui.dataset.mode = mode;
        if (mode === 'title') {
            const c = el('section', 'g-plate g-start'); c.setAttribute('aria-label', words(spec.title));
            c.append(el('div', 'g-eyebrow', words(spec.chapter)), el('h2', '', words(spec.title)), el('p', '', gameIntro(spec.id) || words(spec.intro)));
            const row = el('div', 'g-row'), begun = save.at > 0 || !!save.run;
            const go = gbtn('go', 'next', words(begun && !save.finished ? F.goOn : F.start), () => { if (save.finished) { save.at = 0; save.run = undefined; save.finished = false; } open(save.run !== undefined && save.run !== null); }, '', true); go.dataset.k = 'start'; row.append(go);
            if (begun && !save.finished) { const a = gbtn('', 'again', words(F.afresh), () => { save.at = 0; save.run = undefined; open(false); }); a.dataset.k = 'afresh'; row.append(a); }
            c.append(row); parts.push(c);
        }
        if (mode === 'play') {
            parts.push(playCard());
            const task = el('div', 'f-task'); task.setAttribute('role', 'status'); task.append(el('span', 'f-line'), el('span', 'f-count')); const bar = el('span', 'f-bar'); bar.append(el('i')); task.append(bar);
            const hint = gbtn('gold', 'show', words(F.hint), () => { coach.hide(); audio.play('page'); if (scene.moved) { scene.center(); setTimeout(show, 950); } else show(); }, 'f-hint'); hint.dataset.k = 'hint';
            const mid = ibtn('frame', words(F.recentre), () => scene.center(), 'g-plate f-mid'); mid.hidden = !scene?.moved;
            parts.push(task, hint, mid);
        }
        if (mode === 'between') {
            const at = save.at, s = spec.stages[at]!, c = el('section', 'g-plate g-moment f-between');
            if (at > 0) c.append(el('div', 'g-eyebrow', `${stageName(at - 1)} · ${words(F.done)}`));
            c.append(el('h2', '', `${stageName(at)} · ${words(s.title)}`), el('p', 'f-lead', words(s.lead)));
            const row = el('div', 'g-row'), go = gbtn('go', 'next', words(at ? F.next : F.start), () => open(false, true), '', true); go.dataset.k = 'next'; row.append(go); c.append(row); parts.push(c);
        }
        if (mode === 'finish') {
            const c = el('section', 'g-plate g-moment f-finish'); // on a phone the card starts folded, so that the finished picture is what is seen first; the verse is one tap away (field.css hides the button elsewhere)
            const fold = gbtn('', 'next', refName(spec.finish.ref), () => { c.classList.toggle('folded'); fold.setAttribute('aria-expanded', String(!c.classList.contains('folded'))); }, 'f-fold', true); fold.dataset.k = 'fold'; fold.setAttribute('aria-expanded', 'false'); c.classList.add('folded');
            const more = el('div', 'f-more'); more.append(verseOf(spec.finish.ref), refRow(spec.finish.ref, false), el('p', 'f-lead', words(spec.finish.line)));
            c.append(el('h2', '', words(spec.finish.title)), fold, more);
            const row = el('div', 'g-row'), again = gbtn('', 'again', words(F.again), () => { save.at = 0; save.run = undefined; save.finished = false; store(); between(); }); again.dataset.k = 'again';
            const read = link('', readHref({ ...spec.finish.ref, v: 1 }), 'g-btn g-btn--gold'); read.append(ico('learn'), el('span', '', words(F.readOn))); row.append(read, again); c.append(row); parts.push(c);
        }
        ui.replaceChildren(pins, keys, ...parts); pinned.clear(); pins.replaceChildren(); keys.dataset.sig = '';
        canvas.setAttribute('aria-label', mode === 'play' && stage() ? words(stage()!.title) : words(spec.title));
        line(); safe(); drawPins(); applyStatic();
    }
    /** The picture is composed in what the cards leave free. */
    function safe() {
        if (!scene) return;
        const r = (q: string) => ui.querySelector<HTMLElement>(q)?.getBoundingClientRect(), top = r('.g-top')?.bottom ?? 60, W0 = innerWidth, H0 = innerHeight, g = 8;
        const s = { left: 6, right: 6, top: top + g, bottom: 10 }, card = r('.f-card'), task = r('.f-task'), low = r('.g-start') ?? r('.g-moment');
        if (card) { if (card.width > W0 * .6 || W0 < H0) s.top = card.bottom + g; else s.left = card.right + 14; }
        if (task) s.bottom = H0 - task.top + g;
        if (low) { if (low.width > W0 * .8 || low.left < W0 * .3 || W0 < H0 * 1.3) s.bottom = H0 - low.top + g; else s.right = W0 - low.left + 14; }
        if (H0 - s.top - s.bottom < 120) s.top = top;
        roof = s.top - g; scene.setSafe(s);
    }

    // ── going from stage to stage ────────────────────────────────────────
    const kit = (): Kit => { const mine = serial; return {
        scene, say: (w, k) => { if (mine === serial) say(w, k); }, sound: (id, rate) => audio.play(id, rate), alive: () => mine === serial,
        changed() { if (mine !== serial || !run) return; save.run = run.state(); store(); turnCard(); onward(); line(); drawPins(); if (coaching) { coach.hide(); coaching = false; } idle(); },
        done() { if (mine === serial) finishStage(); }, wait: ms => new Promise(r => setTimeout(r, reduced() || capture ? 0 : ms)),
    }; };
    function leave() { serial++; run?.dispose?.(); run = undefined; chosen = ''; held = undefined; said = undefined; coach.hide(); clearTimeout(idleTimer); clearTimeout(sayTimer); scene.clear(); }
    function open(resume: boolean, quick = false) {
        if (!capture) beganActivity();
        const saved = resume ? save.run : undefined; leave(); mode = 'play';
        run = stage()!.make(kit(), saved ?? undefined); run.begin(); save.run = run.state(); store(); paint(); void scene.frame(run.subject(), !quick);
        coaching = false; if (!capture || query.get('teach')) idleTimer = setTimeout(show, 900);
    }
    function between() { leave(); mode = 'between'; const s = stage()!, r = s.make(kit()); r.begin(); const sub = r.subject(); paint(); void scene.frame(sub, true); }
    function finishStage() {
        const s = stage()!, mine = serial; coach.hide(); clearTimeout(idleTimer); audio.play('chime');
        const seal = el('div', 'g-stamp'); seal.append(ico('check'), el('b', '', words(s.title)), el('small', '', words(F.done))); document.body.append(seal); setTimeout(() => seal.remove(), 1900);
        save.at++; save.run = undefined; if (save.at >= spec.stages.length) { save.finished = true; save.at = spec.stages.length - 1; } store();
        const next = () => { if (mine !== serial) return; if (save.finished) finish(); else between(); };
        if (capture) { next(); return; }
        setTimeout(() => { if (mine === serial) askCheck(`${spec.id}.${s.id}`, next, s.reading?.map(r => ({ ref: refName(r), text: cardOf(r).text }))); }, reduced() ? 400 : 1700);
    }
    function finish() { leave(); mode = 'finish'; const sub = spec.finish.draw(kit()); paint(); void scene.frame(sub, true); }
    function title() { leave(); mode = 'title'; const sub = spec.title_(kit()); paint(); void scene.frame(sub, true); }

    // ── sheets ───────────────────────────────────────────────────────────
    function openNotes() {
        const s = stage()!, c = el('div', 'f-note'); for (const [h, w] of [[F.says, s.says], [F.finds, s.finds], [F.likely, s.likely], [F.ours, s.ours]] as const) if (w) c.append(el('h3', '', words(h)), el('p', '', words(w)));
        sheet.open(words(F.notes), c); audio.play('page');
    }
    function openStages() {
        const c = el('div'); spec.stages.forEach((s, i) => {
            const now = i === save.at && mode !== 'finish', b = el('button', `g-q${i < save.at || save.finished ? ' done' : ''}${now ? ' now' : ''}${i > save.at && !save.finished ? ' later' : ''}`); b.type = 'button'; b.disabled = i > save.at && !save.finished;
            const box = el('span', 'g-box'); box.append(ico('check')); const text = el('span'); text.append(el('b', '', words(s.title)), el('small', '', refName(s.ref))); b.append(box, text);
            b.addEventListener('click', () => { if (now && mode === 'play') { sheet.close(); return; }
                const ask = el('div'); ask.append(el('p', '', words(F.replay))); const row = el('div', 'g-row'); row.append(gbtn('go', 'next', words(s.title), () => { sheet.close(); save.at = i; save.run = undefined; save.finished = false; store(); between(); }, '', true)); ask.append(row); sheet.open(words(s.title), ask); });
            c.append(b);
        });
        sheet.open(words(F.stages), c); audio.play('page');
    }
    function howToPlay(from?: HTMLElement) {
        const p = el('div', 'f-note');
        p.append(el('p', '', words(spec.intro)), el('p', '', words(spec.how)));
        sheet.open(label('how'), p, from);
    }
    function openSettings() {
        const c = el('div'), how = el('button', 'g-set g-set--link'); how.type = 'button'; how.append(el('span', '', label('how')), ico('next'));
        how.addEventListener('click', () => howToPlay()); c.append(how);
        const row = el('div', 'g-set'), sw = el('button', 'g-switch'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-label', label('sound')); sw.setAttribute('aria-checked', String(save.settings.sound));
        sw.addEventListener('click', () => { save.settings.sound = !save.settings.sound; sw.setAttribute('aria-checked', String(save.settings.sound)); audio.setEnabled(save.settings.sound); store(); }); row.append(el('span', '', label('sound')), sw); c.append(row);
        const seg = (text: string, values: [string, string][], value: string, change: (v: string) => void) => {
            const r = el('div', 'g-set g-set--seg'), group = el('div', 'g-seg'); group.setAttribute('role', 'radiogroup'); group.setAttribute('aria-label', text); r.append(el('span', '', text), group);
            const mark = (v: string) => { for (const b of Array.from(group.children) as HTMLButtonElement[]) { const on = b.dataset.v === v; b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on); } };
            for (const [v, name] of values) { const b = el('button', 'g-seg-opt', name); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio'); b.addEventListener('click', () => { change(v); mark(v); }); group.append(b); }
            mark(value); c.append(r);
        };
        seg(label('motion'), (['auto', 'reduced', 'full'] as const).map(k => [k, label(k)]), save.settings.motion, v => { save.settings.motion = v as FieldSave['settings']['motion']; motionAttr(); scene.syncMotion(); store(); });
        seg(label('theme'), (['auto', 'dark', 'light', 'paper'] as const).map(k => [k, label(k === 'auto' ? 'themeAuto' : k)]), readTheme(), v => { setReadTheme(v as ReadTheme); scene.relook(); });
        const LANGS: [string, string][] = [['en', 'English'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'], ['ru', 'Русский']], lang = el('button', 'g-set g-set--link'); lang.type = 'button'; lang.dataset.k = 'language';
        lang.append(el('span', '', label('language')), el('span', 'g-set-value', LANGS.find(([v]) => v === fullLocale())?.[1] ?? ''), ico('next'));
        lang.addEventListener('click', () => { const list = el('div', 'g-lang-list'); for (const [v, name] of LANGS) { const b = el('button', `g-set g-set--link${v === fullLocale() ? ' on' : ''}`, name); b.type = 'button'; b.dataset.lang = v; b.setAttribute('aria-checked', String(v === fullLocale())); b.addEventListener('click', () => { setLocale(v as Parameters<typeof setLocale>[0]); sheet.close(); }); list.append(b); } sheet.open(label('language'), list, lang); });
        c.prepend(lang); const note = link('', '/games/THIRD-PARTY-NOTICES.txt', 'g-link'); note.append(ico('next'), 'pixel-plays · pixelfx · MIT'); c.append(note);
        const tabs = document.querySelector<HTMLTemplateElement>('#game-tabs');
        if (tabs) { c.append(tabs.content.cloneNode(true)); applyStatic(c); }
        sheet.open(label('settings'), c, ui.querySelector<HTMLElement>('[data-k=settings]')); audio.play('page');
    }
    // the showing hand never lies over a sheet
    const openSheet = sheet.open.bind(sheet); sheet.open = (...a: Parameters<typeof openSheet>) => { coach.hide(); openSheet(...a); };
    sheet.onClose = () => idle();

    // ── boot ─────────────────────────────────────────────────────────────
    addEventListener('resize', () => { if (!scene) return; scene.resize(innerWidth, innerHeight); paint(); scene.center(); });
    system.addEventListener('change', () => { motionAttr(); scene?.syncMotion(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) audio.stop(); else scene?.requestRender(); });
    document.addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (sheet.isOpen) sheet.close(); else if (chosen) { chosen = ''; drawPins(); } else home.focus(); });
    onLocale(() => { if (scene) paint(); });
    async function boot() {
        loadingSteps(4); bindSwitch(null); applyStatic(); motionAttr();
        const response = await fetch(`/data/games/${spec.id}-cards.json`); if (!response.ok) throw new Error(`Cards: ${response.status}`);
        cards = await response.json(); loadingStep();
        try {
            storage = (await getPlatform()).storage;
            if (!capture) { const raw = await storage.get(key), old = raw === null ? undefined : decode(raw, spec.stages.length); if (old) save = old; else { const shared = parsed(await storage.get(SAVE_KEY) ?? ''); if (shared) save.settings = { sound: shared.settings.sound, motion: shared.settings.motion }; } }
        } catch { /* no storage: the game is played without being kept */ }
        if (capture) { save.settings = { sound: false, motion: query.get('motion') === 'full' ? 'full' : 'reduced' }; if (query.get('dark')) setReadTheme('dark'); }
        motionAttr(); audio.setEnabled(save.settings.sound); loadingStep();
        scene = new FieldScene(canvas, spec.look, spec.coast, { reduced, dark: () => document.documentElement.dataset.surf === 'dark', onFrame: () => { drawPins(); const m = ui.querySelector<HTMLElement>('.f-mid'); if (m && m.hidden === scene.moved) m.hidden = !scene.moved; } });
        scene.still = capture && query.get('motion') !== 'full';
        scene.resize(innerWidth, innerHeight);
        bindTouch(canvas, { grab, tap, pan: (x, y) => { coach.hide(); scene.pan(x, y); }, pinch: r => { coach.hide(); scene.pinch(r); } });
        new MutationObserver(() => scene.relook()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-surf'] });
        const want = query.get('stage');
        if (capture && want === 'finish') { save.finished = true; save.at = spec.stages.length - 1; finish(); }
        else if (capture && want) { save.at = Math.max(0, spec.stages.findIndex(s => s.id === want)); if (query.get('between')) between(); else { if (query.get('state')) save.run = JSON.parse(query.get('state')!); open(!!save.run); } }
        else title();
        loadingStep(); await document.fonts?.ready; safe(); loadingStep(); pageReady(); document.body.dataset.gameReady = 'true';
        Object.defineProperty(window, '__gameMetrics', { configurable: true, get: () => ({ ...scene.metrics }) });
        Object.assign(window, { __field: { scene, get run() { return run; }, get mode() { return mode; }, get save() { return save; }, press: (id: string) => { const p = run?.pieces().find(x => x.id === id); return p && middle(p.at); },
            /** The hint, as points on the glass: a check plays the game with a finger by doing what the hand shows. */
            next() { const h = run?.hint(); if (!h) return null; if (h.press) return { tap: middle(h.press) }; const o = h.own && run!.own?.(); if (o) return { own: o.kind, id: o.id, way: way(o), tap: middle(o.at) }; const p = run!.pieces().find(x => x.id === h.piece); if (!p) return null; const g = run!.targets(p.id).find(x => x.id === h.target); return p.tap || !g ? { id: p.id, tap: middle(p.at) } : { id: p.id, from: middle(p.at), to: middle(g.at) }; } } });
    }
    void boot().catch(error => { console.error('Game boot failed', error); document.getElementById('loading')?.classList.add('failed'); document.getElementById('loading-retry')?.addEventListener('click', () => location.reload(), { once: true }); });
}
