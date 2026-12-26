import './game.css';
import './games/temple/temple.css';
import { applyStatic, bindSwitch, fullLocale, onLocale, setLocale, t } from '../locale.ts';
import { loadingSteps, loadingStep, pageReady } from '../site-shell.ts';
import { getPlatform } from '../platform/index.ts';
import { readTheme, setReadTheme, type ReadTheme } from '../gallery/chrome.ts';
import type { Card, Cards, Choice, Edition, GameDef, GameId, Intent, Quest, ResolvedTake, Save, Stage, State } from './core/contracts.ts';
import { validateGame } from './core/validate.ts';
import { layoutHandles } from './engine/handle-layout.ts';
import { initial, quests, reduce, replay, correctChoice, handleSlots } from './core/state.ts';
import { freshSave, load, writer } from './core/save.ts';
import { createSound, type SoundId } from './engine/audio.ts';
import { GameScene, type Safe } from './scene.ts';
import { label, UI } from './ui/strings.ts';
import { button, el, gbtn, ibtn, ico, link } from './ui/dom.ts';
import { refRow, refLabel, takeKey, verse } from './ui/card.ts';
import { briefOf } from '../gallery/editions.ts';
import { Sheet } from './ui/sheet.ts';
import { refText } from '../gallery/data.ts';
import { collectionShelf, collectionTitle } from './ui/collection.ts';
import { soundCredits, type SoundRow } from './ui/credits.ts';
import { collection } from './core/collection.ts';
const id = (document.documentElement.dataset.game ?? 'ark') as GameId;
const query = new URLSearchParams(location.search), capture = import.meta.env.DEV && query.get('game') === 'capture';
const definitions = { ark: () => import('./data/ark.json'), tabernacle: () => import('./data/tabernacle.json'), temple: () => import('./data/temple.json') };
const audio = createSound();
const sound = { ...audio, play(sid: SoundId, rate?: number) { if (id !== 'temple' || !['knock', 'saw'].includes(sid)) audio.play(sid, rate); } };
let game: GameDef, cards: Cards = {}, state: State, record: Save = freshSave(), persist: (s: Save) => Promise<void> = async () => { }, scene: GameScene;
let slot = '', rolled = false, lookAround = false, momentOn = false, stillAt = -1, stillMoment = '', timelapse = false, cameraOpen = false, finalShown = false;
let promptFor = '', promptUntil = 0, promptTimer: ReturnType<typeof setTimeout> | undefined;
let savedStatus = '', lastTick = performance.now(), watchAt = '', watchFrame = 0, holdScene = false, pulseUndo = false;
let watchTimer: ReturnType<typeof setTimeout> | undefined;
let finalHolding = false, finalReady = false, lapseStill = -1, lapseEnd: (() => void) | undefined;
let finaleTimer: ReturnType<typeof setTimeout> | undefined;
let watchMode = false, demoTimer: ReturnType<typeof setTimeout> | undefined;
let momentVerse: Card | undefined;
let finishShelf: ReturnType<typeof collectionShelf> | undefined;
let nudgeNext = false;
let taken = new Set<string>(), takenHistory: Set<string>[] = [], pending = new Set<string>(), landedSlot = '';
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => record.settings.motion === 'reduced' || record.settings.motion === 'auto' && systemMotion.matches;
/** The quest in which the bow is set in the cloud (Gen 9:13): the bow and the ark are one subject (scene.ts bowPlaced). */
const BOW_QUEST = 'a6.4';
const phoneMQ = matchMedia('(max-width:767px) and (orientation:portrait)'), landMQ = matchMedia('(max-height:540px) and (orientation:landscape)');
const home = document.getElementById('game-home') as HTMLAnchorElement | null ?? link(label('home'), '/');
home.id = 'game-home';
const canvas = el('canvas', 'game-canvas');
const labelCanvas = () => canvas.setAttribute('aria-label', t('Build scene', '建造场景', 'Строительная сцена'));
labelCanvas();
onLocale(labelCanvas);
canvas.setAttribute('role', 'img');
const ui = el('div', 'g-ui'), handlesLayer = el('div', 'g-handles');
const sheet = new Sheet();
document.body.prepend(ui);
document.body.append(canvas);
const edition = (): Edition => fullLocale() === 'zh-Hans' ? 'cuvs-yhwh' : fullLocale() === 'zh-Hant' ? 'cuvs-yhwh-tr' : fullLocale() === 'ru' ? 'rst-yhwh' : 'bsb-yhwh';
const words = (w: { en: string; zh: string; ru: string }) => t(w.en, w.zh, w.ru);
const q = () => quests(game)[state.at];
const stageOf = (quest: Quest | undefined): Stage | undefined => game.stages.find(s => s.quests.some(v => v.id === quest?.id));
const slotName = (s: string) => { const m = s.match(/^(length|width|height|girth)(\d)?$/); return m ? `${label(m[1] as keyof typeof UI)}${m[2] ? ` ${m[2]}` : ''}` : label(({ opening: 'opening', material: 'material', count: 'count', zone: 'zone', pick: 'pick' } as Record<string, keyof typeof UI>)[s] ?? 'pick'); };
const cardsOf = (quest: Quest | undefined): Card[] => quest ? cards[quest.id]?.[edition()] ?? [] : [];
const motionAttr = () => { document.documentElement.dataset.motion = reduced() ? 'reduced' : 'full'; document.dispatchEvent(new Event('games-motion-change')); };
// Exact prompt from CONTENT.md a6.1; shared here as the watch entry label.
const watchLabel = () => t('Watch it built', '观看建造', 'Смотреть постройку');
/** "Genesis 6–9 · 17 quests", derived from the quests' own card references (B4 P2-2), never typed in. */
function referenceLine(): string {
    const spans = new Map<number, [number, number]>();
    for (const quest of quests(game)) for (const r of quest.refs) if (r.role === 'card') { const s = spans.get(r.b) ?? [r.c, r.c]; spans.set(r.b, [Math.min(s[0], r.c), Math.max(s[1], r.c)]); }
    const parts = [...spans].map(([b, [c0, c1]]) => `${refText({ b, s: b * 1000000 + c0 * 1000 + 1, e: b * 1000000 + c0 * 1000 + 1 }).replace(/\s*\d+\s*[:：.]\s*\d+.*$/, '')} ${c0 === c1 ? c0 : `${c0}–${c1}`}`);
    return `${parts.join('; ')} · ${quests(game).length} ${t('quests', '项任务', 'заданий')}`;
}

/** Watch uses the same takes and reducer as touch play. Any direct manipulation hands control back. */
function scheduleWatch() {
    clearTimeout(demoTimer);
    if (!watchMode || !state || state.phase === 'title' || state.phase === 'finished' && !timelapse) return;
    demoTimer = setTimeout(() => {
        if (document.hidden || sheet.isOpen) { scheduleWatch(); return; }
        if (state.phase === 'playing') {
            if (q()?.mech === 'watch') return; // Native watch timer (or Next still under reduced motion).
            const token = ui.querySelector<HTMLButtonElement>('.take[aria-pressed=false]');
            if (token) token.click(); else send({ type: 'check' });
        } else if (!momentOn && !finalHolding && !timelapse && !finalShown) send({ type: 'next' });
        else if (finalShown && finalReady && !timelapse) startTimelapse();
    }, 2200);
}
document.addEventListener('pointerdown', event => {
    if ((event.target as HTMLElement).closest('.take, [data-k=build], [data-k=undo], .g-handle, .game-canvas')) { watchMode = false; clearTimeout(demoTimer); }
}, { capture: true });

/* ───────────────────────────── scene glue ───────────────────────────── */
function syncScene() {
    if (!scene || !game) return;
    const current = q();
    scene.setBuild(state.progress.replay, current && state.phase === 'playing' ? { quest: current.id, choice: state.choice } : undefined, { cutaway: scene.cutaway, grid: record.settings.grid, stageId: stageOf(current ?? quests(game).at(-1))?.id });
}
/** B4R4 item 11 (R3-P2-5): when one of these quests is done the camera holds its frame this long (ms) before the next quest's frame opens. s3.3:
 *  the cherubim have just been set, and the frame of s3.4 opened the same instant and left them. No hold under reduced motion: a straight cut. */
const HOLD_AFTER: Record<string, number> = { 's3.3': 1200 };
let holdTimer: ReturnType<typeof setTimeout> | undefined;
function frame(instant = false) {
    if (!scene) return;
    clearTimeout(holdTimer);
    const current = q();
    if (state.phase === 'title' && quests(game)[0]) { scene.setFinished(false); scene.frame({ quest: quests(game)[0]!.id, instant, title: true }); }  /* the stage-1 subject above the card, the horizon in the frame (B4 P2-2, B4R2) */
    else if (state.phase === 'finished' || !current) { scene.setFinished(true); scene.frame({ box: 'island', instant }); }
    else { scene.setFinished(false); scene.frame({ quest: current.id, instant }); }
}
function frameEnd(instant = false) {
    const stage = stageOf(quests(game)[Math.max(0, state.at - 1)]), wide = stage === game.stages[0] || stage === game.stages.at(-1);
    if (id === 'temple' && stillMoment && stillMoment !== 'stage') { scene.applyLab(stillMoment, .999); return; }   /* 'stage' is no moment: it framed the whole house under the stage-5 card (R2-P2-6) */
    if (id === 'tabernacle' || id === 'temple') { scene.frame({ quest: stage?.quests.at(-1)?.id, instant, fill: true }); return; }  /* B4 P2-12: fill the safe rectangle above the card */
    scene.setFinished(false); scene.frame({ box: wide ? 'island' : 'hull', instant, fill: true });
}
const layout = () => phoneMQ.matches ? 'phone' : landMQ.matches ? 'land' : 'wide';
function computeSafe(): Safe {
    const W = innerWidth, H = innerHeight, rect = (sel: string) => ui.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
    if (momentOn && !momentVerse) return { left: 0, right: 0, top: 64, bottom: 12 };
    const docked = rect('.g-moment, .g-finish, .g-start, .g-final');
    /* a card docked right on a landscape phone (finish, and since B4R3 item 2 the stage-end card): the scene frames into the rectangle to its left.
       The old test (left > 45 % of the width) missed a 667 px phone, where a 360 px card starts at 295 px: the scene then framed under the top bar (R2-P2-10). */
    if (docked && docked.height > 0 && H < 481 && W > H && docked.right > W - 40 && docked.left > W * .3 && docked.width < W * .6 && ui.querySelector('.g-finish, .g-moment')) return { left: 0, right: Math.max(0, W - docked.left + 12), top: 56, bottom: 12 };
    /* B4R2: on a landscape phone the title card takes the right and the bottom; the scene's clear space is the column to its left, not the 80 px strip above it */
    if (docked && docked.height > 0 && H < 481 && W > H && ui.querySelector('.g-start') && docked.left > 240) return { left: 0, right: Math.max(0, W - docked.left + 12), top: 56, bottom: 12 };
    if (docked && docked.height > 0) return { left: 0, right: 0, top: 64, bottom: Math.max(0, H - docked.top + 12) };
    const card = rect('.g-card'), act = rect('.g-actions'), actTop = act && act.height > 0 ? act.top : H - 90;
    const mode = layout();
    if (mode === 'land') return { left: 324, right: 0, top: 56, bottom: Math.max(0, H - actTop + 8) };
    if (mode === 'phone') return { left: 0, right: 0, top: card ? card.bottom + 34 : 66, bottom: Math.max(0, H - actTop + 12) };
    /* B4R1 P1-10 a: the subject is centred between the card and the quest panel, not under the panel */
    const qp = rect('.g-quests'), panel = qp && qp.width > 0 && qp.left > W * .5 ? Math.max(0, W - qp.left + 20) : 0;
    return { left: card ? Math.min(W / 2, card.right + 20) : 0, right: panel, top: 76, bottom: Math.max(0, H - actTop + 12) };
}
let safeKey = '';
function updateSafe() {
    if (!scene) return;
    const s = computeSafe(), key = JSON.stringify(s);
    if (key === safeKey) return;
    safeKey = key;
    scene.setSafe(s);
}
function placeHandles() {
    const current = q();
    if (!scene || !current || state.phase !== 'playing') return;
    const points = scene.handlePoints(current.id, state.choice);
    // B4R1 N-P2-4: the temple's handles are the same pill as the ark's and the tabernacle's, anchored at the measured edge and separated by layoutHandles.
    const handles = Array.from(handlesLayer.querySelectorAll<HTMLElement>('.g-handle'));
    for (const b of handles) {
        const p = points[b.dataset.slot ?? ''];
        b.style.display = p ? '' : 'none';
        if (p) { b.style.left = `${p.x}px`; b.style.top = `${p.y}px`; }
    }
    keepHandlesClear();
}
/** A handle belongs to a spot in the scene, but it must never sit under a control: slide it to the nearest free place. */
function keepHandlesClear() {
    const obstacles = Array.from(ui.querySelectorAll<HTMLElement>('.g-top > *, .g-card, .g-roll, .g-actions, .g-cam:not(.closed), .g-cam-fab, .g-quests, .g-toast, .g-skip')).map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    const handles = Array.from(handlesLayer.querySelectorAll<HTMLElement>('.g-handle')).filter(b => b.style.display !== 'none');
    const spots = layoutHandles(handles.map(b => ({ x: parseFloat(b.style.left), y: parseFloat(b.style.top), w: b.offsetWidth + 8, h: b.offsetHeight + 8 })), obstacles, { width: innerWidth, height: innerHeight });
    handles.forEach((b, i) => { b.style.left = `${spots[i]!.x}px`; b.style.top = `${spots[i]!.y}px`; });
}

/* ───────────────────────────── state flow ───────────────────────────── */
function saveNow() {
    if (capture) return;
    const now = performance.now();
    if (!document.hidden) state.progress.playMs += Math.min(60000, Math.max(0, now - lastTick));
    lastTick = now;
    record.games[id] = structuredClone(state.progress);
    if (state.phase === 'finished') {
        record.achievements[`${id}.finished`] = Date.now();
        if (state.progress.hints === 0) record.achievements[`${id}.cubit`] = Date.now();
    }
    void persist(record).catch(() => { savedStatus = label('saveFailed'); paint(); });
}
function send(intent: Intent) {
    if (intent.type === 'next' && state.phase === 'reveal' && state.at >= quests(game).length) {
        if (game.final?.length && !finalShown) beginFinalCard(); else startTimelapse();
        return;
    }
    const prev = state, result = reduce(game, state, intent);
    state = result.state;
    // The cloud verses appear only in the text-only final card. Complete the empty watch
    // before painting it, and run Procession over the preceding placement instead.
    if (id === 'temple' && state.phase === 'playing' && q()?.id === 's6.3') { send({ type: 'check' }); return; }
    if (state.at !== prev.at) { slot = ''; taken = new Set(); takenHistory = []; pending = new Set(); watchAt = ''; watchFrame = 0; clearTimeout(watchTimer); rolled = false; }
    if (intent.type === 'undo' && takenHistory.length) taken = takenHistory.pop()!;
    let moment = '';
    for (const e of result.effects) {
        if (e.type === 'sound' && e.id !== 'take' && e.id !== 'knock') sound.play(e.id as SoundId);
        if (e.type === 'sound' && e.id === 'take') sound.play('take');
        if (e.type === 'save') saveNow();
        if (e.type === 'reveal') moment = e.id ?? 'stage';
        if (e.type === 'camera' && state.phase !== 'reveal') {
            const held = state.at !== prev.at && !reduced() ? HOLD_AFTER[quests(game)[prev.at]?.id ?? ''] ?? 0 : 0;
            if (held) { clearTimeout(holdTimer); holdTimer = setTimeout(() => frame(), held); } else frame();
        }
    }
    if (intent.type === 'undo') sound.play('page', .85);
    if (intent.type === 'check' && state.misses > prev.misses) {
        const wrong = Object.entries(prev.choice.dims ? q()!.expect.dims ?? {} : {}).find(([key, n]) => prev.choice.dims?.[key] !== n)?.[0];
        savedStatus = `${wrong ? `${slotName(wrong)} · ` : ''}${label('checkAgain')}`;
        pulseUndo = true;
        nudgeNext = true;
    } else if (intent.type !== 'read') savedStatus = '';
    if (!holdScene) syncScene();
    paint();
    if (nudgeNext) { nudgeNext = false; const next = ui.querySelector<HTMLElement>('.take[aria-pressed=false]'); if (next) { next.classList.add('nudge'); } }
    if (result.effects.some(e => e.type === 'settle')) { sound.play('knock'); if (!reduced()) scene.settle(); }
    if (moment) enterMoment(moment);
    if (intent.type === 'next') { finalShown = false; if (state.phase === 'reveal' || state.phase === 'finished') afterLastMoment(); else { frame(); saveNow(); } }
}
/** After the last stage card: the text-only final card (S4), then the time-lapse of the save, then the finish screen. */
function afterLastMoment() {
    if (state.phase === 'finished') { enterFinished(); return; }
    startTimelapse();
}
function enterMoment(m: string) {
    momentOn = true; momentVerse = undefined; stillAt = -1; stillMoment = m; paint();
    updateSafe();
    const done = () => { if (!momentOn) return; momentOn = false; sound.play('chime'); paint(); updateSafe(); frameEnd(); };
    if (m === 'stage' || capture) { momentOn = false; momentDone(); return; }
    const stills = scene.momentStills(m as never);
    if (reduced() && stills > 1) { stillAt = 0; scene.showMomentStill(m as never, 0); paint(); return; }
    scene.playMoment(m as never, done);
    if (reduced()) done();
    function momentDone() { sound.play('chime'); paint(); updateSafe(); frameEnd(true); }
}
function skipMoment() { scene.skipMoment(); }
function replayMoment() { enterMoment(stillMoment); }
function enterFinished() {
    timelapse = false;
    lapseStill = -1; finalShown = false; finalHolding = false; scene.freeze(false);
    if (!(state.phase === 'finished')) state = { ...state, phase: 'finished', progress: { ...state.progress, finishedAt: Date.now() } };
    syncScene(); frame(); paint(); updateSafe(); saveNow();
    sound.play('chime');
}
function startTimelapse() {
    scene.freeze(false);
    timelapse = true; momentOn = true; paint(); updateSafe();
    const end = () => { if (!timelapse) return; timelapse = false; momentOn = false; state = { ...state, phase: 'finished', progress: { ...state.progress, finishedAt: Date.now() } }; enterFinished(); };
    lapseEnd = end;
    if (reduced()) { lapseStill = 0; scene.showTimelapseStill(state.progress.replay, 0); paint(); updateSafe(); return; }
    scene.playTimelapse(state.progress.replay, end);
}
function beginFinalCard() {
    finalHolding = true; finalReady = false; momentOn = false;
    sound.stop(); scene.setCutaway(false); frameEnd(true); scene.freeze(true); paint(); updateSafe();
    finaleTimer = setTimeout(() => {
        finalHolding = false; finalShown = true; paint(); updateSafe();
        finaleTimer = setTimeout(() => { finalReady = true; paint(); updateSafe(); }, 3000);
    }, 3000);
}
function skipTimelapse() {
    if (lapseStill >= 0) { lapseStill = -1; lapseEnd?.(); }
    else scene.skipTimelapse();
}
function replayTimelapse() {
    timelapse = true; momentOn = true; lookAround = false; paint(); updateSafe();
    const end = () => { if (!timelapse) return; timelapse = false; lapseStill = -1; momentOn = false; syncScene(); frame(); paint(); updateSafe(); };
    lapseEnd = end;
    if (reduced()) { lapseStill = 0; scene.showTimelapseStill(state.progress.replay, 0); paint(); updateSafe(); return; }
    scene.playTimelapse(state.progress.replay, end);
}

/* ──────────────────────────────── takes ──────────────────────────────── */
function socketFor(s: string) { return ui.querySelector<HTMLElement>(`.g-socket[data-slot="${s}"]`); }
function take(value: ResolvedTake, cardIndex: number, from: DOMRect | undefined) {
    const current = q();
    if (!current || state.phase !== 'playing') return;
    const slots = handleSlots(current), aimed = typeof value.value === 'number' && slots.includes(value.slot);
    const target = aimed ? slot || slots[0]! : value.slot;
    const before = structuredClone(state.choice);
    takenHistory.push(new Set(taken));
    taken.add(takeKey(cardIndex, value));
    holdScene = true;
    send({ type: 'take', take: value, slot: target });
    holdScene = false;
    const after = structuredClone(state.choice);
    savedStatus = '';
    if (aimed && value.value === current.expect.dims![target]) slot = slots.find(s => state.choice.dims?.[s] !== current.expect.dims![s]) ?? target;
    else if (aimed) slot = target;
    const land = () => {
        pending.delete(target);
        landedSlot = target;
        if (state.at !== quests(game).indexOf(current)) return;
        sound.play('knock');
        paint();
        scene.grow(current.id, before, after);
        landedSlot = '';
    };
    if (reduced() || !from) { land(); return; }
    pending.add(target);
    paint();
    fly(from, value.text, target, land);
}
/** §6.2: lift 90 ms, then 420 ms along an arc to the scene handle (or the socket), three gold squares behind it, then land. */
function fly(from: DOMRect, text: string, target: string, done: () => void) {
    const handle = handlesLayer.querySelector<HTMLElement>(`.g-handle[data-slot="${target}"]`), socketBox = socketFor(target);
    const box = (handle && handle.style.display !== 'none' ? handle : socketBox)?.getBoundingClientRect();
    const end = box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: innerWidth / 2, y: innerHeight * .6 };
    const copy = el('span', 'g-fly', text);
    copy.style.left = `${from.left}px`; copy.style.top = `${from.top}px`; copy.style.fontSize = getComputedStyle(ui.querySelector('.g-verse') ?? ui).fontSize;
    copy.style.transform = 'none';
    document.body.append(copy);
    const dx = end.x - (from.left + from.width / 2), dy = end.y - (from.top + from.height / 2);
    const lift = 90, flight = 420, total = lift + flight, ease = 'cubic-bezier(.3,0,.2,1)';
    const a = copy.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(1)', offset: 0, easing: 'ease-out' },
        { transform: 'translate(0,-6px) rotate(-4deg) scale(1.08)', offset: lift / total, easing: ease },
        { transform: `translate(${dx / 2}px,${dy / 2 - 60}px) rotate(-4deg) scale(.95)`, offset: (lift + flight * .55) / total, easing: ease },
        { transform: `translate(${dx}px,${dy}px) rotate(-4deg) scale(.8)`, offset: 1 }], { duration: total, fill: 'forwards' });
    const cx = from.left + from.width / 2, cy = from.top + from.height / 2, bz = (u: number) => ({ x: (1 - u) ** 2 * cx + 2 * u * (1 - u) * (cx + dx / 2) + u * u * end.x, y: (1 - u) ** 2 * cy + 2 * u * (1 - u) * (cy + dy / 2 - 90) + u * u * end.y });
    /* B4R2 test-only hold (dev capture route): ?game=capture&motion=full&holdFlight=.4 freezes the take at that share of its 420 ms flight,
       with the trail squares at the opacity they have at that instant, so the frame can be shot. Never reachable in a production build. */
    const hold = capture && query.get('holdFlight') ? Math.max(0, Math.min(1, Number(query.get('holdFlight')))) : NaN;
    if (!Number.isNaN(hold)) {
        a.pause(); a.currentTime = lift + flight * hold;
        for (const u of [.3, .5, .7]) { const age = flight * (hold - u); if (age < 0 || age >= 180) continue; const p = bz(u), s = el('span', 'g-trail'); s.style.left = `${p.x - 3}px`; s.style.top = `${p.y - 3}px`; s.style.opacity = String(.8 * (1 - age / 180)); document.body.append(s); }
        document.body.dataset.flightHeld = String(hold);
        return;
    }
    for (const u of [.3, .5, .7]) setTimeout(() => {
        const p = bz(u), s = el('span', 'g-trail');
        s.style.left = `${p.x - 3}px`; s.style.top = `${p.y - 3}px`;
        document.body.append(s);
        s.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).onfinish = () => s.remove();
    }, lift + flight * u);
    a.onfinish = () => { copy.remove(); done(); };
    a.oncancel = () => { copy.remove(); done(); };
}
function clearSlot(s: string) {
    const current = q();
    if (!current || !state.choice.dims || state.choice.dims[s] === undefined) return;
    const dims = { ...state.choice.dims }; delete dims[s];
    const wordKeys = [...taken].filter(k => (cardsOf(current).flatMap((c, i) => c.takes.map(tk => ({ k: takeKey(i, tk), tk }))).find(v => v.k === k)?.tk.value) === state.choice.dims![s]);
    takenHistory.push(new Set(taken));
    for (const k of wordKeys.slice(0, 1)) taken.delete(k);
    slot = s;
    send({ type: 'choose', choice: { ...state.choice, dims } });
}
/** A socket's value is the verse's own words, found among the card's takes. */
function wordsFor(current: Quest, s: string): string {
    const v = state.choice.dims?.[s];
    if (v === undefined) return '';
    const used = new Set<string>(), all = cardsOf(current).flatMap(c => c.takes);
    for (const other of Object.keys(state.choice.dims ?? {})) { if (other === s) break; const hit = all.find(tk => tk.value === state.choice.dims![other] && !used.has(tk.text)); if (hit) used.add(hit.text); }
    return all.find(tk => tk.value === v && typeof tk.value === 'number' && !used.has(tk.text))?.text ?? String(v);
}

/* ───────────────────────────────── UI ───────────────────────────────── */
function progress() {
    const all = quests(game), stages = game.stages.map(s => { const done = s.quests.filter(v => all.indexOf(v) < state.at).length; return { state: done === s.quests.length ? 'done' : s.quests.some(v => all.indexOf(v) === state.at) ? 'now' : 'later', p: Math.round(100 * done / s.quests.length) }; });
    return stages;
}
function pips() { const w = el('span', 'g-pips'); for (const s of progress()) { const i = el('i', s.state === 'later' ? '' : s.state); i.style.setProperty('--p', `${s.p}%`); w.append(i); } return w; }
function top() {
    const bar = el('header', 'g-top');
    home.className = 'game-home g-sign';
    home.setAttribute('aria-label', label('home'));
    home.replaceChildren(ico('home'), el('b', '', words(game.title)));
    const chip = el('button', 'g-plate g-prog');
    chip.type = 'button';
    chip.dataset.k = 'quests';
    chip.setAttribute('aria-label', `${label('quests')} ${state.at}/${quests(game).length}`);
    const ring = el('i', 'g-ring'); ring.style.setProperty('--f', `${Math.round(100 * state.at / Math.max(1, quests(game).length))}%`);
    chip.append(ring, pips(), `${state.at}/${quests(game).length}`);
    chip.addEventListener('click', () => openQuests());
    const set = ibtn('settings', label('settings'), () => openSettings(), 'g-plate g-settings');
    set.dataset.k = 'settings';
    const spacer = el('span', 'sp');
    bar.append(home, spacer, chip, set);
    return bar;
}
function counter(quest: Quest, done: boolean, now: boolean): string {
    const e = quest.expect;
    if (quest.mech === 'measure') { const n = Object.keys(e.dims ?? {}).length; return `${done ? n : now ? Object.keys(state.choice.dims ?? {}).length : 0}/${n}`; }
    if (quest.mech === 'gather') { const n = e.set?.length ?? 0; return `${done ? n : now ? state.choice.set?.length ?? 0 : 0}/${n}`; }
    if (quest.mech === 'count') { const n = e.count ?? 0; return `${done ? n : now ? state.choice.count ?? 0 : 0}/${n}`; }   /* N-P3-3: one form, n/n, or nothing */
    return '';
}
function questRow(quest: Quest, tag: 'li' | 'button' = 'button', openable = true) {
    const all = quests(game), i = all.indexOf(quest), done = i < state.at, now = i === state.at && state.phase !== 'finished';
    const row = tag === 'button' ? el('button', 'g-q') : el('div', 'g-q');
    row.classList.add(done ? 'done' : now ? 'now' : 'later');
    if (row instanceof HTMLButtonElement) { row.type = 'button'; row.disabled = !done && !now || !openable; }
    const box = el('span', 'g-box'); box.append(ico('check'));
    const body = el('span'); body.append(el('b', '', words(quest.title)));
    if (now) body.append(el('small', '', words(quest.prompt)));
    if (now) row.setAttribute('aria-current', 'step');
    row.append(box, body, el('em', '', counter(quest, done, now)));
    if (done && row instanceof HTMLButtonElement && openable) row.addEventListener('click', () => openVerse(quest));
    return row;
}
function questPanel() {
    const stage = stageOf(q() ?? quests(game).at(-1))!, panel = el('aside', 'g-plate g-quests');
    const head = el('div', 'g-q-head');
    head.append(ico('quests'), words({ en: label('quests'), zh: label('quests'), ru: label('quests') }), el('span', '', `${stage.quests.filter(v => quests(game).indexOf(v) < state.at).length}/${stage.quests.length}`));
    panel.append(head);
    for (const quest of stage.quests) panel.append(questRow(quest));
    const all = button('', () => openQuests(), 'g-q-all');
    all.append(label('allQuests'), ico('next'));
    all.dataset.k = 'allq';
    panel.append(all);
    return panel;
}
function openVerse(quest: Quest) {
    const content = el('div'), list = cardsOf(quest).filter(c => c.ref.role !== 'chip');
    for (const [i, c] of list.entries()) content.append(refRow(c, edition()), verse(c, edition(), i, new Set(), () => { }, false, true));
    sheet.open(words(quest.title), content);
}
function openQuests() {
    const content = el('div');
    for (const [n, stage] of game.stages.entries()) {
        content.append(el('div', 'g-stage-h', `${label('stage')} ${n + 1} · ${words(stage.title)}`));
        for (const quest of stage.quests) content.append(questRow(quest));
    }
    sheet.open(label('quests'), content, ui.querySelector<HTMLElement>('[data-k=quests]'));
    sound.play('page');
}
async function openLearn() {
    const content = el('div'), current = q(), stage = stageOf(current) ?? game.stages.at(-1)!;
    const ref = current?.refs[0], book = ref ? ({ 1: 'Genesis', 2: 'Exodus', 11: '1 Kings', 14: '2 Chronicles' } as Record<number, string>)[ref.b] : '';
    if (stage.learn) content.append(el('p', '', words(stage.learn)));
    for (const note of current?.interp ?? []) content.append(el('p', 'g-note', words(note)));
    const row = (icon: string, text: string, href: string) => { const a = link('', href, 'g-link'); a.append(ico(icon), text); return a; };
    // B4 P2-6 order: summary, note, the parallel readings under their own heading, then Walk / Read / Measures. Credits live in Settings.
    const readings = el('div', 'g-readings-slot');
    content.append(readings);
    content.append(row('walk', label('walk'), `/${id}.html`), row('learn', label('read'), ref && book ? `/bible.html#ref=${encodeURIComponent(`${book} ${ref.c}:${ref.v[0]}`)}` : '/bible.html'), row('rod', label('measures'), `/${id}.html#measures=${id}`));
    // The sheet opens on the tap itself; the temple's readings are a lazy chunk, added to the open sheet when they arrive.
    sheet.open(label('learn'), content);
    sound.play('page');
    if (id === 'temple') { const { addReadings } = await import('./games/temple/readings.ts'); readings.append(el('h3', 'g-readings-h', label('reading'))); addReadings(readings, edition(), words); }
}
function openSettings() {
    const content = el('div');
    for (const key of ['sound', 'assist', 'grid'] as const) {
        const row = el('div', 'g-set'), name = el('span', '', label(key)), sw = el('button', 'g-switch');
        sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(record.settings[key])); sw.setAttribute('aria-label', label(key));
        sw.addEventListener('click', () => { record.settings[key] = !record.settings[key]; sw.setAttribute('aria-checked', String(record.settings[key])); sound.setEnabled(record.settings.sound); saveNow(); syncScene(); paint(); });
        row.append(name, sw); content.append(row);
    }
    // B4 P3-4: Motion and Theme are segmented controls in the plate style (the same in every browser); Language is a plain list row that opens the language sheet.
    const segmented = (text: string, values: [string, string][], value: string, change: (v: string) => void) => {
        const row = el('div', 'g-set g-set--seg'), group = el('div', 'g-seg');
        group.setAttribute('role', 'radiogroup'); group.setAttribute('aria-label', text);
        row.append(el('span', '', text), group);
        const paintSeg = (current: string) => { for (const b of Array.from(group.children) as HTMLButtonElement[]) { const on = b.dataset.v === current; b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on); } };
        for (const [v, name] of values) {
            const b = el('button', 'g-seg-opt', name); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio');
            b.addEventListener('click', () => { change(v); paintSeg(v); }); group.append(b);
        }
        paintSeg(value); content.append(row);
    };
    segmented(label('motion'), (['auto', 'reduced', 'full'] as const).map(k => [k, label(k)]), record.settings.motion, v => { record.settings.motion = v as Save['settings']['motion']; motionAttr(); clock(); saveNow(); scene.requestRender(); });
    segmented(label('theme'), (['auto', 'dark', 'light', 'paper'] as const).map(k => [k, label(k === 'auto' ? 'themeAuto' : k)]), readTheme(), v => { setReadTheme(v as ReadTheme); scene.requestRender(); });
    const LANGS: [string, string][] = [['en', 'English'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'], ['ru', 'Русский']];
    const lang = el('button', 'g-set g-set--link'); lang.type = 'button';
    lang.append(el('span', '', label('language')), el('span', 'g-set-value', LANGS.find(([v]) => v === fullLocale())?.[1] ?? ''), ico('next'));
    lang.addEventListener('click', () => {
        const list = el('div', 'g-lang-list');
        for (const [v, name] of LANGS) { const b = el('button', `g-set g-set--link${v === fullLocale() ? ' on' : ''}`, name); b.type = 'button'; b.setAttribute('aria-checked', String(v === fullLocale())); b.addEventListener('click', () => { setLocale(v as Parameters<typeof setLocale>[0]); sheet.close(); openSettings(); }); list.append(b); }
        sheet.open(label('language'), list, lang);
    });
    content.append(lang);
    const credits = el('div', 'g-credits'); credits.append(el('h3', 'g-readings-h', label('credits')));
    { const a = link('', '/games/THIRD-PARTY-NOTICES.txt', 'g-link'); a.append(ico('next'), 'pixel-plays · pixelfx · MIT'); credits.append(a); }
    /* B4R4 item 16 (R3-P3-4): the credits list what ships, in the screen's language. The line is built from SOURCES.json: every recording whose row
       is shipped (author and licence as recorded there), then the count of the original cues. No row, no credit; nothing is named that has no file. */
    const soundNote = el('p', 'g-credit-note'); credits.append(soundNote);
    void fetch('/games/sound/SOURCES.json').then(r => r.json()).then((d: { sounds: SoundRow[] }) => { soundNote.textContent = soundCredits(d.sounds, t); }).catch(() => {});
    content.append(credits);
    sheet.open(label('settings'), content, ui.querySelector<HTMLElement>('[data-k=settings]'));
    sound.play('page');
}
function openRestart() {
    const content = el('div', 'g-confirm');
    content.append(gbtn('go', 'again', label('confirm'), () => { state = initial(game); record.games[id] = state.progress; lookAround = false; finalShown = false; sheet.close(); taken = new Set(); takenHistory = []; send({ type: 'start' }); saveNow(); syncScene(); frame(); }), gbtn('', '', label('cancel'), () => sheet.close()));
    sheet.open(label('again'), content);
}

function socketRow(current: Quest) {
    const slots = handleSlots(current);
    if (current.mech !== 'measure' || !slots.length) return null;
    const row = el('div', 'g-sockets');
    for (const s of slots) {
        const v = state.choice.dims?.[s], full = v !== undefined && !pending.has(s), name = slotName(s);
        const b = el('button', `g-socket${full ? ' full' : ''}`);
        b.type = 'button'; b.dataset.slot = s; b.dataset.k = `socket-${s}`;
        b.setAttribute('aria-pressed', String(s === slot && !full));
        b.setAttribute('aria-label', full ? `${name}, ${wordsFor(current, s)}` : `${name}, ${label('take')}`);
        b.append(el('small', '', name), el('span', '', full ? wordsFor(current, s) : '—'));
        b.addEventListener('click', () => { if (full) clearSlot(s); else { slot = s; paint(); } });
        if (record.settings.assist) {
            const wrap = el('div', 'g-socket-row'), step = (d: number) => { const part = game.parts.find(p => p.id === current.part), n = Math.max(.5, Math.min(400, (v ?? 1) + d * (part?.snap ?? 1))); send({ type: 'choose', choice: { ...state.choice, dims: { ...state.choice.dims, [s]: n } } }); };
            wrap.append(ibtn('minus', `${name}: ${label('less')}`, () => step(-1)), b, ibtn('plus', `${name}: ${label('more')}`, () => step(1)));
            row.append(wrap);
        } else row.append(b);
    }
    return row;
}
/** B4R3 item 6 (R2-P2-11): a quest that turns groups in the scene (s5.2, the oxen) gives each group a pill, placed like the measuring handles.
 *  Tapping a pill selects its group; the card's Turn turns the selected group to face its own way, and back. */
const SIDE_LABEL: Record<string, 'north' | 'west' | 'south' | 'east'> = { n: 'north', w: 'west', s: 'south', e: 'east' };
const groupSides = (current: Quest | undefined) => current && current.mech === 'orient' && current.expect.set && current.expect.facing === undefined && scene ? scene.groupSides(current.id).filter(s => current.expect.set!.includes(s)) : [];
function turnGroup(current: Quest) {
    const sides = groupSides(current), set = state.choice.set ?? [], side = sides.includes(slot) ? slot : sides.find(s => !set.includes(s)) ?? sides[0];
    if (!side) return;
    const next = set.includes(side) ? set.filter(s => s !== side) : [...set, side];
    slot = sides.find(s => !next.includes(s)) ?? side;   // the next group still facing east
    sound.play('stone');
    send({ type: 'choose', choice: { ...state.choice, set: next } });
}
function handlePills(current: Quest | undefined) {
    handlesLayer.replaceChildren();
    if (current && state.phase === 'playing') for (const side of groupSides(current)) {
        const done = !!state.choice.set?.includes(side), name = label(SIDE_LABEL[side]!);
        const b = el('button', `g-handle g-handle--group${done ? ' full' : ''}${side === slot ? ' aim' : ''}`);
        b.type = 'button'; b.dataset.slot = side; b.dataset.k = `handle-${side}`;
        b.append(ico('rotr'), el('span', '', name));
        b.setAttribute('aria-label', `${name}: ${label(done ? 'turned' : 'notTurned')}`);
        b.setAttribute('aria-pressed', String(side === slot));
        b.addEventListener('click', () => { slot = side; paint(); });
        handlesLayer.append(b);
    }
    if (!current || state.phase !== 'playing' || current.mech !== 'measure') return;
    for (const s of handleSlots(current)) {
        const v = state.choice.dims?.[s], full = v !== undefined && !pending.has(s);
        const b = el('button', `g-handle${full ? ' full' : ''}${s === slot && !full ? ' aim' : ''}${landedSlot === s ? ' land' : ''}`);
        b.type = 'button'; b.dataset.slot = s; b.dataset.k = `handle-${s}`;
        b.textContent = `${slotName(s)} ${full ? v : '—'}`;
        b.setAttribute('aria-label', full ? `${slotName(s)}, ${wordsFor(current, s)}` : `${slotName(s)}, ${label('take')}`);
        b.addEventListener('click', () => { if (full) clearSlot(s); else { slot = s; paint(); } });
        handlesLayer.append(b);
    }
}
function actionBar(current: Quest | undefined) {
    const bar = el('div', 'g-actions');
    if (state.phase === 'playing' && current) {
        if (current.mech === 'watch') {
            bar.append(gbtn('quiet', '', label('skip'), () => send({ type: 'check' })));
            if (reduced()) bar.prepend(gbtn('go', '', `${label('next')} ${watchFrame + 1}/${current.watch!.stills}`, () => { watchFrame++; if (watchFrame >= current.watch!.stills) send({ type: 'check' }); else { scene.setWatch(current.id, watchFrame / Math.max(1, current.watch!.stills - 1)); paint(); } }, '', true));
            else if (watchAt !== current.id) { watchAt = current.id; watchTimer = setTimeout(() => { if (q()?.id === current.id) send({ type: 'check' }); }, current.watch!.ms); }
            bar.classList.add('n2');
            return bar;
        }
        const undo = gbtn('', 'undo', label('undo'), () => send({ type: 'undo' }), pulseUndo ? 'g-pulse' : '');
        undo.disabled = !state.undo.length; undo.dataset.k = 'undo';
        const items = [undo];
        if (state.misses >= 2 && !state.hinted) items.push(gbtn('gold', 'show', label('show'), () => send({ type: 'hint' })));
        const build = gbtn('go', 'build', label('build'), () => send({ type: 'check' })); build.dataset.k = 'build';
        const learn = gbtn('wood', 'learn', label('learn'), openLearn); learn.dataset.k = 'learn';
        bar.append(...items, build, learn);
        bar.classList.add(items.length > 1 ? 'n4' : 'n3');
    }
    return bar;
}
function camera() {
    const wrap = document.createDocumentFragment(), fab = ibtn('camera', label('camera'), () => { cameraOpen = !cameraOpen; paint(); }, 'g-plate g-cam-fab');
    fab.setAttribute('aria-expanded', String(cameraOpen)); fab.dataset.k = 'camfab';
    const nav = el('nav', `g-plate g-cam${cameraOpen ? '' : ' closed'}${state.phase === 'finished' || momentCardShown() ? ' top' : ''}`);
    nav.setAttribute('aria-label', label('camera'));
    const run = (f: () => void) => () => { f(); scene.requestRender(); };
    nav.append(ibtn('rotl', label('rotateLeft'), run(() => scene.rotate(-1))), ibtn('rotr', label('rotateRight'), run(() => scene.rotate(1))), ibtn('frame', label('frame'), () => frame()), ibtn('minus', label('zoomOut'), run(() => scene.zoomStep(-1))), ibtn('plus', label('zoomIn'), run(() => scene.zoomStep(1))));
    const cut = ibtn('cutaway', label('cutaway'), () => { scene.setCutaway(!scene.cutaway); syncScene(); paint(); });
    cut.setAttribute('aria-pressed', String(scene.cutaway)); cut.dataset.k = 'cut';
    nav.append(cut);
    wrap.append(fab, nav);
    return wrap;
}
const momentCardShown = () => state.phase === 'reveal' && !momentOn && stillAt < 0 && !timelapse;
function scrollCard(current: Quest) {
    const stage = stageOf(current)!, n = game.stages.indexOf(stage) + 1, list = cardsOf(current), shown = list.filter(c => c.ref.role !== 'chip'), chips = list.filter(c => c.ref.role === 'chip');
    const tapCards = shown.filter(c => c.takes.length), activeCard = tapCards.find(c => c.takes.some(tk => !taken.has(takeKey(list.indexOf(c), tk)) )) ?? tapCards.at(-1);
    /* B4R4 item 7: in the bow's quest the card opens short on a portrait phone, so the bow has 300 px of scene to stand in (game.css .g-card--short) */
    const card = el('section', `g-card${rolled ? ' rolled' : ''}${shown.some(c => c.takes.length) ? ' g-card--taps' : ''}${current.id === BOW_QUEST ? ' g-card--short' : ''}`);
    card.append(el('span', 'g-stage', `${label('stage')} ${n} · ${words(stage.title)}`), el('h2', '', words(current.title)));
    const inner = el('div'), body = el('div', 'g-body');
    inner.append(el('p', 'g-prompt', words(current.prompt)));
    for (const [i, c] of shown.entries()) {
        const prev = shown.slice(0, i);
        if (id === 'tabernacle' && c.ref.role === 'next' && prev.some(p => p.takes.some(tk => !taken.has(takeKey(list.indexOf(p), tk))))) break;
        // Keep the complete active verse at reader type size. The reading button below
        // retains every quest verse; completed cards cannot crowd out the next take.
        if (phoneMQ.matches && activeCard && c !== activeCard) continue;
        inner.append(refRow(c, edition())); inner.append(verse(c, edition(), list.indexOf(c), taken, (tk, rect) => take(tk, list.indexOf(c), rect), state.hinted));
    }
    if (phoneMQ.matches && activeCard && shown.length > 1) inner.append(button(label('reading'), () => openVerse(current), 'g-reading-all'));
    if (chips.length) { const more = el('details', 'g-more'); more.append(el('summary', '', label('also'))); for (const c of chips) more.append(refRow(c, edition()), verse(c, edition(), list.indexOf(c), new Set(), () => { }, false, true)); inner.append(more); }
    const sockets = socketRow(current);
    if (sockets) inner.append(sockets);
    inner.append(...controls(current));
    for (const note of current.interp) inner.append(el('p', 'g-note', words(note)));
    const status = el('p', 'g-status', savedStatus); status.setAttribute('role', 'status');
    inner.append(status);
    body.append(inner);
    card.append(body);
    const roll = el('button', 'g-roll'); roll.type = 'button'; roll.dataset.k = 'roll'; roll.setAttribute('aria-label', label(rolled ? 'expand' : 'collapse')); roll.title = label(rolled ? 'expand' : 'collapse'); roll.setAttribute('aria-expanded', String(!rolled));
    roll.append(ico('roll'));
    roll.addEventListener('click', () => { rolled = !rolled; card.classList.toggle('rolled', rolled); roll.setAttribute('aria-expanded', String(!rolled)); roll.setAttribute('aria-label', label(rolled ? 'expand' : 'collapse')); sound.play('page'); send({ type: 'read' }); setTimeout(updateSafe, 260); updateSafe(); });
    card.append(roll);
    return card;
}
/** Place, orient, order and count have a keyboard and touch path beside the take: icon buttons, never text glyphs. */
function controls(current: Quest): HTMLElement[] {
    const out: HTMLElement[] = [], c = state.choice, part = game.parts.find(p => p.id === current.part);
    if (current.mech === 'count' && record.settings.assist) { const pad = el('div', 'g-pad'); for (const d of [-1, 1]) pad.append(ibtn(d < 0 ? 'minus' : 'plus', label(d < 0 ? 'less' : 'more'), () => send({ type: 'choose', choice: { ...c, count: Math.max(1, Math.min(1000, (c.count ?? 1) + d)) } }))); out.push(pad); }
    if (current.mech === 'orient') { const pad = el('div', 'g-pad'), groups = groupSides(current).length > 0; pad.append(gbtn('', 'rotr', label('turn'), () => groups ? turnGroup(current) : send({ type: 'choose', choice: { ...c, facing: ((c.facing ?? 0) + 90) % 360 } }))); out.push(pad); }
    if (current.mech === 'place' && part?.rotations) { const pad = el('div', 'g-pad'); pad.append(gbtn('', 'rotr', label('turn'), () => send({ type: 'choose', choice: { ...c, rot: ((c.rot ?? 0) + 1) % part.rotations } }))); out.push(pad); }
    if (current.mech === 'order' && c.order?.length) {
        const list = el('div', 'g-items');
        for (const [i, item] of c.order.entries()) {
            const title = id === 'tabernacle' ? item === 'linen' ? words(quests(game).find(q => q.id === 't3.1')!.title) : item === 'goat' ? words(quests(game).find(q => q.id === 't3.2')!.title) : cardsOf(current).flatMap(c => c.takes).find(t => t.value === item)!.text : item;
            const chip = el('span', 'g-item', title); chip.append(ibtn('roll', `${title}: ${label('earlier')}`, () => { if (!i) return; const order = [...c.order!]; [order[i - 1], order[i]] = [order[i]!, order[i - 1]!]; send({ type: 'choose', choice: { ...c, order } }); })); list.append(chip);
        }
        out.push(list);
    }
    if (current.mech === 'place' && current.expect.zone) {
        const zone = game.zones[current.expect.zone]!, pad = el('div', 'g-pad'), wide = zone.rect[3] - zone.rect[1] > 1, tall = !!zone.y;
        const move = (axis: 'x' | 'y' | 'z', d: number) => { const n: Choice = { ...c, x: c.x ?? (zone.rect[0] + zone.rect[2]) / 2, z: c.z ?? (zone.rect[1] + zone.rect[3]) / 2, y: c.y ?? 0, rot: c.rot ?? 0 }; n[axis] = (n[axis] ?? 0) + d; send({ type: 'choose', choice: n }); };
        pad.append(ibtn('back', label('moveLeft'), () => move('x', -1)), ibtn('next', label('moveRight'), () => move('x', 1)));
        if (wide) pad.append(ibtn('up', label('moveUp'), () => move('z', -1)), ibtn('down', label('moveDown'), () => move('z', 1)));
        if (tall) pad.append(ibtn('plus', label('raise'), () => move('y', 1)), ibtn('minus', label('lower'), () => move('y', -1)));
        out.push(pad);
    }
    return out;
}
function momentCard() {
    const stage = stageOf(quests(game)[state.at - 1])!, n = game.stages.indexOf(stage) + 1, last = state.at >= quests(game).length;
    const card = el('section', 'g-plate g-moment');
    const eye = el('div', 'g-eyebrow'), p = el('span', 'g-pips');
    for (let i = 0; i < game.stages.length; i++) p.append(el('i', i < n ? 'done' : ''));
    eye.append(p, `${label('stage')} ${n}/${game.stages.length} · ${label('complete')}`);
    card.append(eye, el('h2', '', words(stage.title)));
    /* B4R3 item 2 (R2-P1-4): the quest rows and the piece row are one list; on a landscape phone the list scrolls inside the card and the button row stays whole under it */
    const list = el('div', 'g-moment-list');
    for (const quest of stage.quests) { const row = el('div', 'g-q done'), box = el('span', 'g-box'); box.append(ico('check')); const b = el('span'); b.append(el('b', '', words(quest.title))); row.append(box, b, el('em')); list.append(row); }
    finishShelf = collectionShelf(game, state.progress, { reduced, cards, quest: stage.quests.at(-1)!.id });
    list.append(finishShelf.root);
    card.append(list);
    const row = el('div', 'g-row');
    row.append(gbtn('', 'replay', label('replay'), replayMoment), gbtn('go', 'next', label('next'), () => { sound.play('page'); send({ type: 'next' }); }, '', true));
    void last;
    card.append(row);
    return card;
}
/** B4R3 item 3 (R2-P1-5): the final card is text only, centred on the screen above Next. It grows to its text; when the text is taller than the
 *  room it scrolls inside itself and a fade marks that more follows (class "more"). No footnote marker, no control inside the verse. */
function finalCard(ready: boolean) {
    const list = cards.final?.[edition()] ?? [], wrap = el('div', 'g-final-wrap'), card = el('section', 'g-card g-final'), scroll = el('div', 'g-final-scroll');
    for (const [i, c] of list.entries()) scroll.append(el('div', 'g-ref', `${refLabel(c)} · ${briefOf(edition())!.label}`), verse(c, edition(), i, new Set(), () => { }, false, true, true));
    scroll.tabIndex = 0; scroll.setAttribute('role', 'group'); scroll.setAttribute('aria-label', label('reading'));
    card.append(scroll);
    const more = () => card.classList.toggle('more', scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight > 2);
    scroll.addEventListener('scroll', more, { passive: true });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(more).observe(scroll);
    requestAnimationFrame(more);
    const next = el('div', ready ? 'g-final-next' : 'g-final-next wait'), go = gbtn('go', 'next', label('next'), () => startTimelapse(), '', true);
    go.dataset.k = 'final-next'; go.disabled = !ready;
    next.append(go); wrap.append(card, next);
    return wrap;
}
/** The final screen keeps Home, top left, and nothing else of the bar. */
function finalTop() {
    const bar = el('header', 'g-top');
    home.className = 'game-home g-sign';
    home.setAttribute('aria-label', label('home'));
    home.replaceChildren(ico('home'), el('b', '', words(game.title)));
    bar.append(home);
    return bar;
}
function finishCard() {
    const card = el('section', 'g-plate g-finish');
    const eye = el('div', 'g-eyebrow'), p = el('span', 'g-pips');
    for (let i = 0; i < game.stages.length; i++) p.append(el('i', 'done'));
    eye.append(p, label('finished'));
    const stats = el('div', 'g-stats'), mins = Math.max(1, Math.round(state.progress.playMs / 60000));
    const stat = (cls: string, icon: string, text: string) => { const s = el('span', `g-stat${cls}`); s.append(ico(icon), text); return s; };
    stats.append(stat('', 'quests', `${quests(game).length}/${quests(game).length}`), stat('', 'time', `${mins} ${label('minutes')}`));
    if (state.progress.hints === 0) stats.append(stat(' gold', 'rod', label('cubit')));
    const row = el('div', 'g-row'), walk = link('', `/${id}.html`, 'g-btn g-btn--gold');
    walk.append(ico('walk'), el('span', '', label('walk')));
    row.append(walk, gbtn('', 'replay', label('replay'), replayTimelapse), gbtn('', 'look', label('look'), () => { lookAround = true; paint(); updateSafe(); frame(); }));
    const shelf = gbtn('', 'next', `${collectionTitle()} · ${collection(game, state.progress).filter(i => i.built).length} / ${collection(game, state.progress).length}`, openShelf, 'g-collection-open', true);
    shelf.dataset.k = 'collection';
    row.append(shelf);
    card.append(eye, el('h2', '', words(game.title)), stats, row, gbtn('quiet', '', label('again'), openRestart, 'g-again'));
    return card;
}
/** B4 P1-7: the shelf is its own sheet (LOOK-SPEC 5.11), never a scroll area inside the finish card. */
let sheetShelf: ReturnType<typeof collectionShelf> | undefined;
function openShelf() {
    sheetShelf?.dispose();
    sheetShelf = collectionShelf(game, state.progress, { reduced, cards });
    const content = el('div', 'g-shelf-sheet'); content.append(sheetShelf.root);
    sheet.onClose = () => { sheetShelf?.dispose(); sheetShelf = undefined; sheet.onClose = undefined; };
    sheet.open(collectionTitle(), content, ui.querySelector<HTMLElement>('[data-k=collection]'));
}
function startCard() {
    const card = el('section', 'g-plate g-start');
    card.append(el('h2', '', words(game.title)));
    if (quests(game).length) card.append(el('p', 'g-startref', referenceLine()));
    if (!quests(game).length) { card.append(el('p', '', label('pending')), link(label('home'), '/')); return card; }
    const row = el('div', 'g-row');
    row.append(gbtn('go', 'next', label(state.at ? 'continue' : 'start'), () => { send({ type: 'start' }); frame(); }, '', true));
    row.append(gbtn('quiet', 'look', watchLabel(), () => { watchMode = true; send({ type: 'start' }); frame(); }));
    if (state.at) row.append(gbtn('quiet', '', label('again'), openRestart));
    card.append(row);
    return card;
}

/** B4 P1-5: on a portrait phone the card keeps its stage label, title and prompt whenever the whole card fits in 42% of the
 *  viewport. Only a card that would otherwise be taller drops them (class tight), and then the prompt shows as the toast for
 *  6 s at quest start and again with every miss. */
const FITS = .42;
function fitCard(current: Quest | undefined) {
    const card = ui.querySelector<HTMLElement>('.g-card--taps:not(.rolled)'), toast = ui.querySelector<HTMLElement>('.g-toast');
    if (!card || !current || !phoneMQ.matches || state.phase !== 'playing') return;
    if (promptFor !== current.id) { promptFor = current.id; promptUntil = performance.now() + 6000; }
    const tight = card.getBoundingClientRect().height > innerHeight * FITS;
    card.classList.toggle('tight', tight);
    card.dataset.fits = tight ? 'no' : 'yes';
    if (!toast || !tight) return;
    const now = performance.now(), showPrompt = now < promptUntil || !!savedStatus;
    if (showPrompt) toast.textContent = [savedStatus, words(current.prompt)].filter(Boolean).join(' · ');
    clearTimeout(promptTimer);
    if (now < promptUntil) promptTimer = setTimeout(() => { if (!savedStatus) { toast.textContent = ''; updateSafe(); } }, promptUntil - now + 20);
}
function paint() {
    if (!game || !state) return;
    finishShelf?.dispose(); finishShelf = undefined;
    const active = document.activeElement as HTMLElement | null, key = active?.dataset?.k ?? '';
    const scroll = ui.querySelector<HTMLElement>('.g-verse')?.scrollTop ?? 0;
    document.title = words(game.title);
    const finalOnly = finalShown && !timelapse, current = q(), parts: Node[] = finalOnly ? [finalTop()] : [top()];
    ui.classList.toggle('final-on', finalOnly);
    canvas.hidden = finalOnly;
    const finished = state.phase === 'finished', revealing = state.phase === 'reveal';
    ui.classList.toggle('moment-on', momentOn);
    ui.classList.toggle('look', lookAround);
    let showCamera = true;
    if (!quests(game).length || state.phase === 'title') { parts.push(startCard()); showCamera = false; }
    else if (finished && !timelapse) {
        if (lookAround) parts.push(gbtn('go', 'back', label('back'), () => { lookAround = false; paint(); updateSafe(); frame(); }, 'g-back'));
        else parts.push(finishCard());
    } else if (revealing || timelapse) {
        if (finalOnly) { showCamera = false; parts.push(finalCard(finalReady)); }
        else if (finalHolding) { showCamera = false; }
        else if (timelapse && lapseStill >= 0) { const a = el('div', 'g-actions n2'); a.append(gbtn('go', 'next', `${label('next')} ${lapseStill + 1}/4`, () => { lapseStill++; if (lapseStill >= 4) { lapseStill = -1; lapseEnd?.(); } else { scene.showTimelapseStill(state.progress.replay, lapseStill); paint(); updateSafe(); } }, '', true), gbtn('quiet', '', label('skip'), skipTimelapse)); parts.push(a); showCamera = false; }
        else if (momentOn || timelapse) {
            const s = gbtn('quiet', '', label('skip'), () => timelapse ? skipTimelapse() : skipMoment(), 'g-skip'); parts.push(s);
            if (momentVerse && !timelapse) { const c = el('section', 'g-card'), body = el('div', 'g-body'), inner = el('div'); inner.append(refRow(momentVerse, edition()), verse(momentVerse, edition(), 0, new Set(), () => {}, false, true)); body.append(inner); c.append(body); parts.push(c); }
        }
        else if (stillAt >= 0) {
            const a = el('div', 'g-actions n2'), stills = scene.momentStills(stillMoment as never);
            a.append(gbtn('go', 'next', `${label('next')} ${stillAt + 1}/${stills}`, () => { stillAt++; if (stillAt >= stills) { stillAt = -1; momentOn = false; sound.play('chime'); frameEnd(true); } else scene.showMomentStill(stillMoment as never, stillAt); paint(); updateSafe(); }, '', true));
            parts.push(a);
        } else parts.push(momentCard());
    } else if (current) {
        parts.push(scrollCard(current), questPanel());
        const toast = el('div', 'g-toast', savedStatus); toast.setAttribute('role', 'status'); parts.push(toast);
        parts.push(actionBar(current));
    }
    if (showCamera && !momentOn) parts.push(camera());
    parts.push(handlesLayer);
    ui.replaceChildren(...parts);
    fitCard(current);
    handlePills(current && state.phase === 'playing' ? current : undefined);
    const restored = key ? ui.querySelector<HTMLElement>(`[data-k="${key}"]`) : null;
    if (restored && !restored.hasAttribute('disabled') && key !== 'quests' && key !== 'settings') restored.focus({ preventScroll: true });
    const verseEl = ui.querySelector<HTMLElement>('.g-verse');
    if (verseEl) verseEl.scrollTop = scroll;
    if (pulseUndo) { pulseUndo = false; }
    placeHandles();
    requestAnimationFrame(updateSafe);
    setTimeout(updateSafe, 80);
    scheduleWatch();
}
function clock() {
    motionAttr(); scene?.syncMotion();
    if (!state || !scene) return;
    if (reduced()) {
        clearTimeout(watchTimer); watchAt = '';
        if (momentOn && !timelapse) scene.skipMoment();
        else if (timelapse && lapseStill < 0) skipTimelapse();
    }
    paint();
}
systemMotion.addEventListener('change', clock);
onLocale(() => { applyStatic(); paint(); updateSafe(); });
document.addEventListener('visibilitychange', () => { if (state) saveNow(); if (document.hidden) sound.stop(); else scene?.requestRender(); });
window.addEventListener('pagehide', () => { clearTimeout(finaleTimer); if (state) saveNow(); });
/* B4R1 N-P2-6: a change of root text size (html style) re-fits the card like a resize does */
new MutationObserver(() => { safeKey = ''; paint(); updateSafe(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
window.addEventListener('resize', () => { scene?.resize(innerWidth, innerHeight); safeKey = ''; paint(); updateSafe(); });
for (const m of [phoneMQ, landMQ]) m.addEventListener('change', () => { safeKey = ''; paint(); updateSafe(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.querySelector('dialog[open]')) return; if (sheet.isOpen) sheet.close(); else home.focus(); } });

async function boot() {
    loadingSteps(5);
    bindSwitch(null);
    applyStatic();
    motionAttr();
    const module = await definitions[id]();
    validateGame(module.default);
    game = module.default;
    loadingStep();
    const response = await fetch(`/data/games/${id}-cards.json`);
    if (!response.ok) throw new Error(`Cards: ${response.status}`);
    cards = await response.json() as Cards;
    loadingStep();
    try {
        const platform = await getPlatform();
        record = capture ? freshSave() : await load(platform.storage);
        persist = writer(platform.storage);
    } catch { savedStatus = label('saveFailed'); }
    if (capture) record.settings = { sound: false, assist: false, motion: query.get('motion') === 'full' ? 'full' : 'reduced', grid: false };
    motionAttr();
    state = record.games[id] ? replay(game, record.games[id]!) : initial(game);
    // A save taken after the last quest still owes the final card and time-lapse.
    if (game.final?.length && state.at === quests(game).length && !state.progress.finishedAt) { state.phase = 'reveal'; stillMoment = game.stages.at(-1)!.quests.at(-1)!.moment ?? 'stage'; }
    if (capture) {
        const all = quests(game), atFinal = query.get('at') === 'final' && !!game.final?.length, noFinal = query.get('at') === 'final' && !game.final?.length, target = query.get('quest') === 'finish' || query.get('at') === 'final' ? all.length : all.findIndex(quest => quest.id === query.get('quest')) + (query.get('end') ? 1 : 0);
        state = initial(game);
        state.phase = 'playing';
        for (let i = 0; i < target; i++) {
            const quest = all[state.at]!;
            state = reduce(game, state, { type: 'choose', choice: correctChoice(quest, game) }).state;
            state = reduce(game, state, { type: 'check' }).state;
            if (state.phase === 'reveal' && i < target - 1) state = reduce(game, state, { type: 'next' }).state;
        }
        if (query.get('quest') === 'finish' || noFinal) state = { ...state, phase: 'finished' };  /* the ark has no text-only final card: at=final shows its finish card */
        if (query.get('quest') !== 'finish' && !query.get('end') && !atFinal) state.phase = 'playing';
        /* B4R1 4.5: ?game=capture&at=final opens the text-only final card directly (the finish seed one step earlier) */
        if (atFinal) { state = { ...state, phase: 'reveal' }; finalShown = true; finalReady = true; }
        if (query.get('dark')) setReadTheme('dark');
    }
    loadingStep();
    scene = new GameScene(canvas, game, {
        reduced, dark: () => document.documentElement.dataset.surf === 'dark',
        sound: (sid, rate) => audio.play(sid as SoundId, rate),
        onFrame: () => {
            placeHandles();
            if (id === 'tabernacle' && momentOn && stillMoment === 'overflow' && !momentVerse && scene.momentProgress >= .5) {
                momentVerse = cards['t1.2']![edition()].find(c => c.ref.c === 36 && c.ref.v[0] === 6);
                paint(); updateSafe();
            }
        },
        onKey: key => {
            if (key === 'enter') send({ type: 'check' });
            if (key === 'z') send({ type: 'undo' });
            if (key === 'h') send({ type: 'hint' });
            if (key === 'home') frame();
            if (key === 'r') { const cur = q(), part = game.parts.find(p => p.id === cur?.part); if (part?.rotations) send({ type: 'choose', choice: { ...state.choice, rot: ((state.choice.rot ?? 0) + 1) % part.rotations } }); }
            if (/^[1-9]$/.test(key)) ui.querySelectorAll<HTMLButtonElement>('.take')[Number(key) - 1]?.click();
        },
    });
    scene.resize(innerWidth, innerHeight);
    sound.setEnabled(record.settings.sound);
    syncScene();
    paint();
    updateSafe();
    if (state.phase === 'finished') scene.setFinished(true);
    frame(true);
    /* B4R3 item 6 (R2-P2-6): a captured stage end is framed as the game frames it, on the stage's own moment (the Sea for stage 5), not on a nameless 'stage' */
    if (capture && state.phase === 'reveal') enterMoment(quests(game)[state.at - 1]?.moment ?? 'stage');
    /* B4R1 N-P2-15 / 4.5: ?game=capture&quest=a4.3&moment=parade&t=.5 shows a moment frame in the real game (parade, flood, scale, ...) */
    if (capture && query.get('moment')) scene.applyLab(query.get('moment')!, Number(query.get('t') ?? .5));
    loadingStep();
    pageReady();
    document.body.dataset.gameReady = 'true';
    Object.defineProperty(window, '__gameMetrics', { configurable: true, get: () => ({ ...scene.metrics, quest: q()?.id ?? 'finished', phase: state.phase }) });
    Object.assign(window, { __game: { scene, send: (i: Intent) => send(i), get state() { return state; }, ui } });
}
void boot().catch(error => { console.error('Game boot failed', error); document.getElementById('loading')?.classList.add('failed'); document.getElementById('loading-retry')?.addEventListener('click', () => location.reload(), { once: true }); });
