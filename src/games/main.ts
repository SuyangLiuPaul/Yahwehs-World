import './game.css';
import './games/temple/temple.css';
import { beganActivity } from '../gallery/last-activity.ts';
import { applyStatic, bindSwitch, fullLocale, onLocale, setLocale, t } from '../locale.ts';
import { loadingSteps, loadingStep, pageReady } from '../site-shell.ts';
import { getPlatform } from '../platform/index.ts';
import { readTheme, setReadTheme, type ReadTheme } from '../gallery/chrome.ts';
import type { Card, Cards, Choice, Edition, GameDef, GameId, Intent, Progress, Quest, ResolvedTake, Save, Stage, State } from './core/contracts.ts';
import { validateGame } from './core/validate.ts';
import { arrangeLabels } from './engine/handle-layout.ts';
import { STACKED } from './engine/handle-anchors.ts';
import { emptyProgress, initial, quests, reduce, replay, correctChoice, handleSlots } from './core/state.ts';
import { slotFor, wrongSlots, remaining, wordsOf, placeOf, stepOf, fixedThings, DROP } from './core/guide.ts';
import { bindWordDrag, LIFT } from './ui/drag.ts';
import { steady } from './ui/steady.ts';
import { gameHelp, gameIntro } from './ui/help.ts';
import { Coach } from './ui/coach.ts';
import { answer } from './core/validate.ts';
import { ahead, freshSave, load, merge, parsed, writer, SAVE_KEY } from './core/save.ts';
import { createSound, SOUND_IDS, type SoundId } from './engine/audio.ts';
import { GameScene, type Safe } from './scene.ts';
import type { Grab } from './engine/input.ts';
import { label, cubits, storey, mend, missing, taskLine, beastName, UI, THINK } from './ui/strings.ts';
import { button, el, gbtn, ibtn, ico, link } from './ui/dom.ts';
import { refRow, refLabel, takeKey, verse } from './ui/card.ts';
import { briefOf } from '../gallery/editions.ts';
import { Sheet } from './ui/sheet.ts';
import { refText } from '../gallery/data.ts';
import { collectionShelf, collectionTitle } from './ui/collection.ts';
import { soundCredits, type SoundRow } from './ui/credits.ts';
import { collection } from './core/collection.ts';
/** The bundler may put this file's code in one chunk with the engine that Home's little pictures use: only a game's own page starts a game. */
if (document.documentElement.dataset.game) start();
function start() {
const id = (document.documentElement.dataset.game ?? 'ark') as GameId;
const query = new URLSearchParams(location.search), capture = import.meta.env.DEV && query.get('game') === 'capture';
const definitions = { ark: () => import('./data/ark.json'), tabernacle: () => import('./data/tabernacle.json'), temple: () => import('./data/temple.json') };
const audio = createSound();
const sound = { ...audio, play(sid: SoundId, rate?: number) { if (id !== 'temple' || !['knock', 'saw'].includes(sid)) audio.play(sid, rate); } };
let game: GameDef, cards: Cards = {}, state: State, record: Save = freshSave(), persist: ReturnType<typeof writer> = async () => record, reread = async () => record, scene: GameScene;
/** Settings changed on this page and not yet written; whether anything was done here at all (a page only looked at never writes). */
let chosen: Partial<Save['settings']> = {}, touched = false;
let slot = '', rolled = false, autoRolled = '', lookAround = false, momentOn = false, stillAt = -1, stillMoment = '', timelapse = false, cameraOpen = false, finalShown = false;
/** The hand that teaches: on in the first quest of a game, and again whenever it is asked for. */
let teaching = false, idleTimer: ReturnType<typeof setTimeout> | undefined, readyFor = '', scrollFor = '';
const demoKey = () => `${id}.demo`;
let savedStatus = '', lastTick = performance.now(), watchAt = '', watchFrame = 0, holdScene = false, pulseUndo = false;
let watchTimer: ReturnType<typeof setTimeout> | undefined;
let finalHolding = false, finalReady = false, lapseStill = -1, lapseEnd: (() => void) | undefined;
let finaleTimer: ReturnType<typeof setTimeout> | undefined;
let watchMode = false, demoTimer: ReturnType<typeof setTimeout> | undefined;
let momentVerse: Card | undefined;
let finishShelf: ReturnType<typeof collectionShelf> | undefined;
let nudgeNext = false;
/** The labels a refusal points at, until the player changes something. */
let wrong = new Set<string>();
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
const ui = el('div', 'g-ui'), handlesLayer = el('div', 'g-handles'), spotsLayer = el('div', 'g-spots');
const sheet = new Sheet();
document.body.prepend(ui);
document.body.append(canvas);
const edition = (): Edition => fullLocale() === 'zh-Hans' ? 'cuvs-yhwh' : fullLocale() === 'zh-Hant' ? 'cuvs-yhwh-tr' : fullLocale() === 'ru' ? 'rst-yhwh' : 'bsb-yhwh';
const words = (w: { en: string; zh: string; ru: string }) => t(w.en, w.zh, w.ru);
const q = () => quests(game)[state.at];
const stageOf = (quest: Quest | undefined): Stage | undefined => game.stages.find(s => s.quests.some(v => v.id === quest?.id));
const slotName = (s: string) => { const level = s.match(/^width([123])$/); if (level) return storey(Number(level[1])); const m = s.match(/^(length|width|height|girth)(\d)?$/); return m ? `${label(m[1] as keyof typeof UI)}${m[2] ? ` ${m[2]}` : ''}` : label(({ opening: 'opening', material: 'material', count: 'count', zone: 'zone', pick: 'pick' } as Record<string, keyof typeof UI>)[s] ?? 'pick'); };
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
    const task = rect('.g-task'), taskTop = task && task.height > 0 ? Math.min(actTop, task.top) : actTop;
    const mode = layout();
    if (mode === 'land') return { left: 324, right: 0, top: 56, bottom: Math.max(0, H - taskTop + 8) };
    if (mode === 'phone') return { left: 0, right: 0, top: card ? card.bottom + 34 : 66, bottom: Math.max(0, H - taskTop + 12) };
    /* B4R1 P1-10 a: the subject is centred between the card and the quest panel, not under the panel */
    const qp = rect('.g-quests'), panel = qp && qp.width > 0 && qp.left > W * .5 ? Math.max(0, W - qp.left + 20) : 0;
    return { left: card ? Math.min(W / 2, card.right + 20) : 0, right: panel, top: 76, bottom: Math.max(0, H - taskTop + 12) };
}
/* 2026-12-27, Paul: "everything I have to press must be framed, or I have to try them one by one". In the quests where the thing itself can be
   tapped in the picture — the timber, the food, the cedar, the stone — a ring stands on each one whose word is still out, so the player can see
   that it is a thing to press and not scenery. The ring takes no taps itself: the picture under it does. */
function placeSpots() {
    const current = q();
    if (!scene || !current || state.phase !== 'playing' || momentOn || drag.active) { spotsLayer.replaceChildren(); return; }
    const left = remaining(cardsOf(current), taken);
    const want = fixedThings(current.id, state.choice).filter(th => left.some(v => v.take.value === th.value));
    while (spotsLayer.childElementCount > want.length) spotsLayer.lastElementChild!.remove();
    while (spotsLayer.childElementCount < want.length) spotsLayer.append(el('i', 'g-spot'));
    const box = scene.canvasRect();
    want.forEach((th, i) => {
        const p = scene.project(th.at[0], th.at[1], th.at[2]), node = spotsLayer.children[i] as HTMLElement;
        const r = Math.round(Math.max(24, Math.min(56, th.reach * scene.perCubit() * .55)));   // a mark on the thing, not a hoop around half the picture
        /* The mark must be where a finger can reach it: a thing whose centre is off the screen, or under the card or the buttons, is not shown
           as something to press (2026-12-27 — a4.1's ring stood 18 px past the right edge of the phone). */
        const safe = scene.safeRect();
        const on = p.x > safe.left && p.x < safe.right && p.y > safe.top && p.y < safe.bottom
            && p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom;
        node.style.display = on ? '' : 'none';
        node.style.width = node.style.height = `${r * 2}px`;
        node.style.left = `${Math.round(p.x)}px`; node.style.top = `${Math.round(p.y)}px`;
    });
}
let safeKey = '';
function updateSafe() {
    if (!scene) return;
    const s = computeSafe(), key = JSON.stringify(s);
    if (key === safeKey) return;
    safeKey = key;
    scene.setSafe(s);
}
const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
lines.setAttribute('class', 'g-lines'); lines.setAttribute('aria-hidden', 'true');
/** Every label stands by its own part and is joined to it by a line; no label sits under a control or on another label. */
function placeHandles() {
    const current = q();
    if (!scene || !current || state.phase !== 'playing') { lines.replaceChildren(); return; }
    const points = scene.handlePoints(current.id, state.choice);
    const handles = Array.from(handlesLayer.querySelectorAll<HTMLElement>('.g-handle')).filter(b => { const p = points[b.dataset.slot ?? '']; b.style.display = p ? '' : 'none'; return !!p; });
    const obstacles = Array.from(ui.querySelectorAll<HTMLElement>('.g-top > *, .g-card, .g-roll, .g-actions, .g-cam:not(.closed), .g-cam-fab, .g-quests, .g-toast, .g-skip')).map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    const labels = handles.map(b => ({ ...points[b.dataset.slot!]!, w: b.offsetWidth + 8, h: b.offsetHeight + 8 }));
    const spots = arrangeLabels(labels, obstacles, { width: innerWidth, height: innerHeight }, STACKED.has(current.id));
    let path = '', dots = '';
    handles.forEach((b, i) => {
        const at = spots[i]!, l = labels[i]!, hw = l.w / 2 - 4, hh = l.h / 2 - 4;
        b.style.left = `${at.x}px`; b.style.top = `${at.y}px`;
        const ex = Math.max(at.x - hw, Math.min(at.x + hw, l.ax)), ey = Math.max(at.y - hh, Math.min(at.y + hh, l.ay));
        if (Math.hypot(ex - l.ax, ey - l.ay) < 5) return;
        path += `M${ex.toFixed(1)} ${ey.toFixed(1)}L${l.ax.toFixed(1)} ${l.ay.toFixed(1)}`; dots += `M${l.ax.toFixed(1)} ${l.ay.toFixed(1)}h.01`;
    });
    const key = path + dots;
    if (lines.dataset.key !== key || !lines.childNodes.length) {
        lines.dataset.key = key;
        lines.innerHTML = path ? `<path class="halo" d="${path}"/><path class="line" d="${path}"/><path class="dot" d="${dots}"/>` : '';
    }
    if (lines.parentNode !== handlesLayer) handlesLayer.prepend(lines);
    if (teaching) coachNow();   // the hand points at the label where it now stands, not where it stood a frame ago
}

/* ───────────────────────────── state flow ───────────────────────────── */
function saveNow() {
    if (capture) return;
    const now = performance.now();
    if (!document.hidden) state.progress.playMs += Math.min(60000, Math.max(0, now - lastTick));
    lastTick = now;
    touched = true;
    if (state.phase === 'finished') {
        record.achievements[`${id}.finished`] ??= Date.now();
        if (state.progress.hints === 0) record.achievements[`${id}.cubit`] ??= Date.now();
    }
    const page = structuredClone({ id, progress: state.progress, achievements: record.achievements, settings: chosen });
    void persist(stored => merge(stored, page)).then(saved => {
        for (const key of Object.keys(page.settings) as (keyof Save['settings'])[]) if (chosen[key] === page.settings[key]) delete chosen[key];
        adopt(saved);
    }, () => { savedStatus = label('saveFailed'); paint(); });
}
function choose<K extends keyof Save['settings']>(key: K, value: Save['settings'][K]) { record.settings[key] = chosen[key] = value; }
/** Take in what the store holds: after a write, or when another tab has written. Settings at once; this game when that copy is further on. In a
 *  reveal, a moment or the finish the page keeps what it shows; merge() still keeps its next write from setting the store back. */
function adopt(saved: Save) {
    const old = record.settings, was = state.phase, theirs = saved.games[id];
    record = { ...saved, settings: { ...saved.settings, ...chosen } };
    if ((Object.keys(old) as (keyof Save['settings'])[]).some(key => old[key] !== record.settings[key])) { sound.setEnabled(record.settings.sound); syncScene(); clock(); }
    if (!theirs || was !== 'title' && was !== 'playing' || ahead(theirs, state.progress) <= 0) return;
    restore(theirs);
    if (state.phase === 'title') state.phase = was;
    clearQuest(); syncScene(); paint(); updateSafe(); frame(true);
}
function restore(p: Progress | undefined) {
    state = p ? replay(game, p) : initial(game);
    // A save taken after the last quest still owes the final card and time-lapse.
    if (game.final?.length && state.at === quests(game).length && !state.progress.finishedAt) { state.phase = 'reveal'; stillMoment = game.stages.at(-1)!.quests.at(-1)!.moment ?? 'stage'; }
}
/** What belongs to the quest on the screen goes with it. */
function clearQuest() { slot = ''; taken = new Set(); takenHistory = []; pending = new Set(); watchAt = ''; watchFrame = 0; clearTimeout(watchTimer); rolled = false; autoRolled = ''; }
/** The stage question already put for this place in the game (-1: none). */
let checkedAt = -1, asking = false;
/* The question card is fetched after the game is standing, not with it (first-load size). */
const questionCard = () => import('../checks/card.ts');
setTimeout(() => void questionCard().catch(() => {}), 3000);
function send(intent: Intent) {
    if (intent.type === 'start' && !capture && !watchMode) beganActivity();
    // the end of a stage: its one question first, then on as before. Never in the watched demo or the capture route.
    if (asking && intent.type === 'next') return;
    if (intent.type === 'next' && state.phase === 'reveal' && !watchMode && !capture && checkedAt !== state.at) {
        const done = quests(game)[state.at - 1], stage = stageOf(done);
        if (stage && stage.quests.at(-1)!.id === done!.id) { checkedAt = state.at; const on = () => { asking = false; send(intent); checkedAt = -1; };
            asking = true;   // a second Next while the card is on its way must not go past the question
            questionCard().then((card) => card.askCheck(`${id}.${stage.id}`, on), on); return; }
    }
    if (intent.type === 'next' && state.phase === 'reveal' && state.at >= quests(game).length) {
        if (game.final?.length && !finalShown) beginFinalCard(); else startTimelapse();
        return;
    }
    touched = true;
    const prev = state, result = reduce(game, state, intent);
    state = result.state;
    // The cloud verses appear only in the text-only final card. Complete the empty watch
    // before painting it, and run Procession over the preceding placement instead.
    if (id === 'temple' && state.phase === 'playing' && q()?.id === 's6.3') { send({ type: 'check' }); return; }
    if (state.at !== prev.at) clearQuest();
    if (intent.type === 'undo') { slot = ''; if (takenHistory.length) taken = takenHistory.pop()!; }   // the aim goes back to the first open place too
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
    if (intent.type === 'check' && state.at > prev.at) { stamp(quests(game)[prev.at]!); if (teaching && quests(game)[prev.at]!.mech !== 'watch') endLesson(); }
    if (intent.type === 'undo') sound.play('page', .85);
    if (intent.type === 'check' && state.misses > prev.misses) {
        const current = q()!;
        wrong = new Set(wrongSlots(current, prev.choice));
        savedStatus = mend(current, prev.choice, [...wrong].map(slotName));
        sound.play('stone', .7);
        pulseUndo = true;
        nudgeNext = true;
    } else if (intent.type !== 'read') {
        // what is put right loses its red; what is still wrong keeps it, and the line names the next one
        const current = q(), left = state.at === prev.at && current && state.phase === 'playing' ? new Set(wrongSlots(current, state.choice)) : new Set<string>();
        wrong = new Set([...wrong].filter(k => left.has(k)));
        savedStatus = wrong.size ? mend(current!, state.choice, [...wrong].map(slotName)) : '';
    }
    if (!holdScene) syncScene();
    paint();
    if (nudgeNext) { nudgeNext = false; nudge(); }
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
    // the verse itself says which measure a word is: it goes there, in whatever order the words are taken
    const target = slotFor(value);
    const before = structuredClone(state.choice);
    takenHistory.push(new Set(taken));
    taken.add(takeKey(cardIndex, value));
    holdScene = true;
    send({ type: 'take', take: value, slot: target });
    holdScene = false;
    const after = structuredClone(state.choice);
    slot = '';
    idle();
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
    const end = box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : scene.dropPoint(q()?.id ?? '');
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
    const wordKeys = [...taken].filter(k => cardsOf(current).some((c, i) => c.takes.some(tk => takeKey(i, tk) === k && tk.slot === s)));
    takenHistory.push(new Set(taken));
    for (const k of wordKeys.slice(0, 1)) taken.delete(k);
    slot = s;
    send({ type: 'choose', choice: { ...state.choice, dims } });
}
const nextWord = () => { const c = q(); return c && state.phase === 'playing' ? remaining(cardsOf(c), taken)[0] : undefined; };
const wordButton = (key?: string) => key ? ui.querySelector<HTMLButtonElement>(`.take[data-take="${key}"]`) : null;
/** The next word to take moves a little. */
function nudge(only?: string) {
    const list = remaining(q() ? cardsOf(q()!) : [], taken), w = only ? list.find(v => v.take.slot === only) : list[0], b = wordButton(w?.key);
    if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); b.scrollIntoView({ block: 'nearest' }); setTimeout(() => b.classList.remove('nudge'), 1600); return; }
    const go = ui.querySelector<HTMLElement>('[data-k=build]'); if (go && !list.length) { go.classList.remove('g-ready'); void go.offsetWidth; go.classList.add('g-ready'); }
}
/** Nothing done for 8 s: a small sign, again every 8 s, never a voice. */
function idle() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (state?.phase === 'playing' && !document.hidden && !document.querySelector('.g-scrim:not([hidden])') && !drag.active) nudge(); idle(); }, 8000); }
/** Build was touched too early: it answers with the word that is missing. */
function notYet() { nudge(); const line = ui.querySelector<HTMLElement>('.g-task'); if (line) { line.classList.remove('g-look'); void line.offsetWidth; line.classList.add('g-look'); } sound.play('stone', .7); }
function startLesson() { watchMode = false; clearTimeout(demoTimer); teaching = true; lookAround = false; if (state.phase === 'title') { send({ type: 'start' }); frame(); } paint(); }
function endLesson() { teaching = false; coach.hide(); if (!capture) { record.achievements[demoKey()] ||= Date.now(); saveNow(); } }
/** The hand's place for this moment: from the next word to where it belongs, then to Build. */
function coachNow() {
    const current = q();
    if (!teaching || !current || state.phase !== 'playing' || momentOn || current.mech === 'watch' || drag.active || pending.size || document.querySelector('.g-scrim:not([hidden])')) { coach.hide(); return; }
    coach.say(ui.querySelector('.g-task > span')?.textContent ?? '');
    const w = solved(current) ? undefined : nextWord();
    if (!w) { const r = ui.querySelector('[data-k=build]')?.getBoundingClientRect(); if (r) coach.press({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, reduced()); return; }
    const from = wordButton(w.key)?.querySelector('.g-chip')?.getBoundingClientRect(); if (!from) { coach.hide(); return; }
    const to = target(placeOf(current, w.take));
    coach.pull(w.take.text, { x: from.left + from.width / 2, y: from.top + from.height / 2 }, to, reduced());
}
function target(place: string) {
    const h = place === DROP ? null : handlesLayer.querySelector<HTMLElement>(`.g-handle[data-slot="${place}"]`), r = h?.getBoundingClientRect();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : scene.dropPoint(q()!.id);
}
/** The place a word belongs to lights up while the word is in the air. */
function lightUp(place: string | undefined, over = false) {
    for (const h of Array.from(handlesLayer.querySelectorAll<HTMLElement>('.g-handle'))) { h.classList.toggle('want', !!place && h.dataset.slot === place); h.classList.toggle('over', over && h.dataset.slot === place); }
    dropRing.hidden = place !== DROP; dropRing.classList.toggle('over', over);
    if (place === DROP) { const at = scene.dropPoint(q()!.id); dropRing.style.left = `${at.x}px`; dropRing.style.top = `${at.y}px`; dropRing.textContent = label('here'); if (!dropRing.isConnected) document.body.append(dropRing); const half = dropRing.offsetWidth / 2 + 8; dropRing.style.left = `${Math.max(half, Math.min(innerWidth - half, at.x))}px`; }
}
const wordOf = (b: HTMLElement) => q() ? wordsOf(cardsOf(q()!)).find(w => w.key === b.dataset.take) : undefined;
let held = '';
const dropRing = el('span', 'g-drop'); dropRing.hidden = true; dropRing.setAttribute('aria-hidden', 'true');
const coach = new Coach();
const finger = steady(ui, window, () => paint());
const drag = bindWordDrag(ui, {
    start: b => { const w = wordOf(b); if (!w || state.phase !== 'playing') return false; held = placeOf(q()!, w.take); coach.hide(); lightUp(held); document.documentElement.classList.add('g-dragging'); sound.play('take'); return true; },
    move: over => lightUp(held, over),
    drop: (b, from) => { const w = wordOf(b); if (w) take(w.take, w.card, from); },
    end: () => { finger.up(); held = ''; lightUp(undefined); document.documentElement.classList.remove('g-dragging'); idle(); },
    reduced: () => reduced(),
});
for (const kind of ['pointerdown', 'keydown'] as const) addEventListener(kind, () => idle(), { passive: true });
/** A quest done: a seal with its name, a chime, and on. */
function stamp(done: Quest) {
    if (capture && !query.get('stamp')) return;
    const s = el('div', 'g-stamp'), b = el('b', '', words(done.title)); s.setAttribute('role', 'status');
    const n = quests(game).indexOf(done) + 1; s.append(ico('check'), b, el('small', '', `${label('done')} ${n}/${quests(game).length}`));
    document.querySelector('.g-stamp')?.remove(); document.body.append(s); setTimeout(() => s.remove(), 1900); if (done.mech !== 'watch') sound.play('chime');
}
/** A tap in the picture on the very thing the quest names counts as taking its word. */
function tapScene(x: number, y: number) {
    const current = q(); if (!current || state.phase !== 'playing') return;
    const thing = scene.thingAt(x, y, current.id, state.choice);
    const w = thing && remaining(cardsOf(current), taken).find(v => v.take.value === thing.value);
    if (w) { take(w.take, w.card, new DOMRect(x - 30, y - 16, 60, 32)); return; }
    nameBeast(x, y);
}
/* Step B, 2026-12-27: the things in the picture can be carried, not only tapped. A finger set down on a pile of timber, of stone, of food or
   of cedar lifts the word that names it, carries it under the finger — held high enough that the finger never covers it — and lets it down at
   the place the quest wants, which lights up while it is held. Let go anywhere else and it goes back to the pile, and nothing is taken. The
   same reducer intent as a tap or a key press does the work, so the keyboard way, the screen reader way and every check still hold. */
function grabThing(x: number, y: number): Grab | undefined {
    const current = q();
    if (!current || state.phase !== 'playing' || teaching) return undefined;
    const thing = scene.thingAt(x, y, current.id, state.choice);
    const w = thing && remaining(cardsOf(current), taken).find(v => v.take.value === thing.value);
    if (!w || !thing) return grabPart(current, x, y);
    const chip = el('span', 'g-fly g-held', wordButton(w.key)?.querySelector('.g-chip')?.textContent ?? String(w.take.value));
    let on = false, shown = false;
    const place = placeOf(current, w.take);
    const at = (px: number, py: number) => {
        const r = chip.getBoundingClientRect();
        chip.style.transform = `translate(${px - r.width / 2}px,${py - r.height / 2 - LIFT}px)`;
    };
    const home = () => { const p = scene.project(...thing.at); at(p.x, p.y); };
    const start = () => {
        if (shown) return; shown = true;
        document.body.append(chip); document.documentElement.classList.add('g-dragging');
        coach.hide(); lightUp(place); sound.play('take', 1.15);
    };
    const near = (px: number, py: number) => {
        if (place !== DROP) return !!document.elementFromPoint(px, py)?.closest(`.g-handle[data-slot="${place}"]`);
        const d = scene.dropPoint(current.id);
        return Math.hypot(d.x - px, d.y - py) < 90;   // a generous reach: the site is a place, not a pin
    };
    const stop = () => { document.documentElement.classList.remove('g-dragging'); lightUp(undefined); chip.remove(); };
    return {
        move(px: number, py: number) { start(); at(px, py); on = near(px, py); chip.classList.toggle('over', on); lightUp(place, on); },
        drop(px: number, py: number) {
            if (!shown) { stop(); return; }
            if (on || near(px, py)) { const r = chip.getBoundingClientRect(); stop(); take(w.take, w.card, r);
                const g = scene.groundAt(px, py); if (g) scene.dustAt(g.x, 0, g.z);   // a little dust where it is set down
                return; }
            // the wrong place: it glides back to the pile it came from, and nothing is taken
            chip.classList.remove('over'); chip.style.transition = 'transform .22s ease-out'; home();
            setTimeout(stop, reduced() ? 0 : 240);
        },
        cancel() { if (!shown) { stop(); return; } chip.style.transition = 'transform .18s ease-out'; home(); setTimeout(stop, reduced() ? 0 : 200); },
    };
}
/* Step B: what is being set in its place can be pushed about with a finger, and a group that must be turned can be turned by sweeping a hand
   across it. Both do exactly what the buttons beside the verse do — the same choose intent, a whole cubit at a time, inside the same zone — so
   the arrows, the keyboard and the screen reader stay the whole way of playing and the finger is only another way. Nothing here takes a word:
   the words are tapped, as they always were. */
/** Where a thing stands before the player has moved it: the quest's own starting place, else the middle of its zone. The picture draws it there
 *  too, so a hand finds it where it is seen (Step B, 2026-12-27: the altar was drawn 56 cubits east of where the arrows thought it was). */
function startPlace(current: Quest, zone: { rect: [number, number, number, number] }) {
    const c = state.choice;
    return { x: c.x ?? current.start?.x ?? (zone.rect[0] + zone.rect[2]) / 2, z: c.z ?? current.start?.z ?? (zone.rect[1] + zone.rect[3]) / 2, y: c.y ?? current.start?.y ?? 0 };
}
function grabPart(current: Quest, x: number, y: number): Grab | undefined {
    const zone = current.expect.zone ? game.zones[current.expect.zone] : undefined;
    if (current.mech === 'place' && zone) {
        const c = state.choice, home: Choice = { ...c, ...startPlace(current, zone), rot: c.rot ?? 0 };
        const at = scene.project(home.x!, home.y ?? 0, home.z!);
        if (Math.hypot(at.x - x, at.y - y) > Math.max(54, 3 * scene.perCubit())) return undefined;
        let moved = false;
        const put = (px: number, py: number) => {
            const g = scene.groundAt(px, py, home.y ?? 0); if (!g) return;
            const nx = Math.round(Math.min(Math.max(g.x, zone.rect[0]), zone.rect[2])), nz = Math.round(Math.min(Math.max(g.z, zone.rect[1]), zone.rect[3]));
            if (nx === state.choice.x && nz === state.choice.z) return;
            moved = true; send({ type: 'choose', choice: { ...state.choice, ...home, x: nx, z: nz } });
        };
        return {
            move: (px, py) => { document.documentElement.classList.add('g-dragging'); put(px, py); },
            drop: (px, py) => { put(px, py); document.documentElement.classList.remove('g-dragging');
                if (moved) { sound.play('knock'); const g = scene.groundAt(px, py, home.y ?? 0); if (g) scene.dustAt(g.x, home.y ?? 0, g.z); }
                idle(); },
            cancel: () => { document.documentElement.classList.remove('g-dragging'); if (moved) send({ type: 'choose', choice: home }); },
        };
    }
    if (current.mech !== 'orient') return undefined;
    const sides = groupSides(current);
    if (!sides.length) {
        // the two cherubim stand as one: a hand swept across them turns them a quarter, exactly as the turn button does
        const sub = scene.subjectPoint(current.id);
        if (!sub || Math.hypot(sub.x - x, sub.y - y) > 140) return undefined;
        let done = false;
        return {
            move: (px, py) => { if (done || Math.hypot(px - x, py - y) < 50) return; done = true; sound.play('stone'); send({ type: 'choose', choice: { ...state.choice, facing: ((state.choice.facing ?? 0) + 90) % 360 } }); paint(); },
            drop: () => idle(), cancel: () => { },
        };
    }
    // a group of twelve oxen, or a pair of cherubim: the one the hand is laid on, turned by sweeping across it, exactly as its own button turns it
    const points = scene.handlePoints(current.id, state.choice);
    let side = '', least = Infinity;
    for (const sd of sides) { const p = points[sd]; if (!p) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < least && d < 110) { least = d; side = sd; } }
    if (!side) return undefined;
    let turned = false;
    return {
        move: (px, py) => { if (turned || Math.hypot(px - x, py - y) < 50) return; turned = true; slot = side; turnGroup(current); paint(); },
        drop: () => { if (!turned) { slot = side; paint(); } idle(); },
        cancel: () => { },
    };
}
/** A tap on a creature says what it is, where it stands, for a breath (Paul, 2026-12-27: one cannot tell what the animals are). */
function nameBeast(x: number, y: number) {
    const f = scene.figureAt(x, y); if (!f) return;
    const name = beastName(f.kind); if (!name) return;
    ui.querySelector('.g-name')?.remove();
    const tag = el('div', 'g-name', name);
    tag.style.left = `${Math.round(x)}px`; tag.style.top = `${Math.round(y - 34)}px`;
    ui.append(tag); sound.play((SOUND_IDS as string[]).includes(f.kind) ? f.kind as SoundId : 'take', 1.1);   // its own voice where a recording exists, else the small tap
    setTimeout(() => tag.remove(), 1800);
}
/** One step done for the player: a wrong measure put right, else the next word taken, else the whole answer set. */
function helpStep() {
    const current = q(); if (!current || state.phase !== 'playing') return;
    const set = wrongSlots(current, state.choice), bad = set.find(k => state.choice.dims?.[k] !== undefined) ?? set[0];
    if (bad) { putRight(bad); return; }
    const next = remaining(cardsOf(current), taken)[0];
    if (next && !solved(current)) { take(next.take, next.card, ui.querySelector<HTMLElement>(`[data-take="${next.key}"]`)?.getBoundingClientRect()); return; }
    if (!solved(current)) send({ type: 'choose', choice: correctChoice(current, game) });
}
const solved = (current: Quest) => answer(current, state.choice, game);
/** One tap on a label that is wrong puts it right: the verse's own words for that place fly to it. */
function putRight(s: string) {
    const current = q(); if (!current) return;
    for (const [i, c] of cardsOf(current).entries()) for (const tk of c.takes) if (tk.slot === s && tk.value === current.expect.dims?.[s]) {
        take(tk, i, ui.querySelector<HTMLElement>(`[data-take="${takeKey(i, tk)}"]`)?.getBoundingClientRect()); return;
    }
}
/** A socket's value is the verse's own words, found among the card's takes. */
function wordsFor(current: Quest, s: string): string {
    const v = state.choice.dims?.[s];
    if (v === undefined) return '';
    return cardsOf(current).flatMap(c => c.takes).find(tk => tk.slot === s && tk.value === v)?.text ?? cubits(v);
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
    bar.append(home, spacer, chip, set, gameHelp(replayHelp));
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
    if (quests(game).length && state.phase !== 'finished') { const how = el('button', 'g-set g-set--link'); how.type = 'button'; how.dataset.k = 'how'; how.append(el('span', '', label('how')), ico('next')); how.addEventListener('click', () => { sheet.close(); startLesson(); }); content.append(how); }
    for (const key of ['sound', 'assist', 'grid'] as const) {
        const row = el('div', 'g-set'), name = el('span', '', label(key)), sw = el('button', 'g-switch');
        sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(record.settings[key])); sw.setAttribute('aria-label', label(key));
        sw.addEventListener('click', () => { choose(key, !record.settings[key]); sw.setAttribute('aria-checked', String(record.settings[key])); sound.setEnabled(record.settings.sound); saveNow(); syncScene(); paint(); });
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
    segmented(label('motion'), (['auto', 'reduced', 'full'] as const).map(k => [k, label(k)]), record.settings.motion, v => { choose('motion', v as Save['settings']['motion']); motionAttr(); clock(); saveNow(); scene.requestRender(); });
    segmented(label('theme'), (['auto', 'dark', 'light', 'paper'] as const).map(k => [k, label(k === 'auto' ? 'themeAuto' : k)]), readTheme(), v => { setReadTheme(v as ReadTheme); scene.requestRender(); });
    const LANGS: [string, string][] = [['en', 'English'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'], ['ru', 'Русский']];
    const lang = el('button', 'g-set g-set--link'); lang.type = 'button';
    lang.append(el('span', '', label('language')), el('span', 'g-set-value', LANGS.find(([v]) => v === fullLocale())?.[1] ?? ''), ico('next'));
    lang.addEventListener('click', () => {
        const list = el('div', 'g-lang-list');
        for (const [v, name] of LANGS) { const b = el('button', `g-set g-set--link${v === fullLocale() ? ' on' : ''}`, name); b.type = 'button'; b.setAttribute('aria-checked', String(v === fullLocale())); b.addEventListener('click', () => { setLocale(v as Parameters<typeof setLocale>[0]); sheet.close(); openSettings(); }); list.append(b); }
        sheet.open(label('language'), list, lang);
    });
    content.prepend(lang);
    const collectionButton = gbtn('', 'next', collectionTitle(), () => { sheet.close(); openShelf(); }, 'g-collection-open');
    collectionButton.dataset.k = 'collection';
    content.append(collectionButton);
    const credits = el('div', 'g-credits'); credits.append(el('h3', 'g-readings-h', label('credits')));
    { const a = link('', '/games/THIRD-PARTY-NOTICES.txt', 'g-link'); a.append(ico('next'), 'pixel-plays · pixelfx · MIT'); credits.append(a); }
    /* B4R4 item 16 (R3-P3-4): the credits list what ships, in the screen's language. The line is built from SOURCES.json: every recording whose row
       is shipped (author and licence as recorded there), then the count of the original cues. No row, no credit; nothing is named that has no file. */
    const soundNote = el('p', 'g-credit-note'); credits.append(soundNote);
    void fetch('/games/sound/SOURCES.json').then(r => r.json()).then((d: { sounds: SoundRow[] }) => { soundNote.textContent = soundCredits(d.sounds, t); }).catch(() => {});
    content.append(credits);
    const tabs = document.querySelector<HTMLTemplateElement>('#game-tabs');
    if (tabs) { content.append(tabs.content.cloneNode(true)); applyStatic(content); }
    sheet.open(label('settings'), content, ui.querySelector<HTMLElement>('[data-k=settings]'));
    sound.play('page');
}
function openRestart() {
    const content = el('div', 'g-confirm');
    content.append(gbtn('go', 'again', label('confirm'), () => { state = initial(game, { ...emptyProgress(), run: Math.max(Date.now(), (state.progress.run ?? 0) + 1) }); lookAround = false; finalShown = false; sheet.close(); taken = new Set(); takenHistory = []; send({ type: 'start' }); saveNow(); syncScene(); frame(); }), gbtn('', '', label('cancel'), () => sheet.close()));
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
        b.setAttribute('aria-pressed', 'false');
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
    const aimed = nextWord()?.take.slot;
    for (const s of handleSlots(current)) {
        const v = state.choice.dims?.[s], full = v !== undefined && !pending.has(s);
        const bad = wrong.has(s), b = el('button', `g-handle${full ? ' full' : ''}${bad ? ' wrong' : ''}${!full && s === aimed ? ' aim' : ''}${landedSlot === s ? ' land' : ''}`);
        b.type = 'button'; b.dataset.slot = s; b.dataset.k = `handle-${s}`;
        b.append(el('span', '', slotName(s)), el('b', '', full ? cubits(v!) : '—'));
        b.setAttribute('aria-label', full ? `${slotName(s)}, ${wordsFor(current, s)}` : `${slotName(s)}, ${label('take')}`);
        b.addEventListener('click', () => { if (bad) putRight(s); else if (full) clearSlot(s); else nudge(s); });
        handlesLayer.append(b);
    }
}
/** The line that never goes away: where we are, what to do now, how much is done. */
function taskStrip(current: Quest) {
    const all = wordsOf(cardsOf(current)), left = remaining(cardsOf(current), taken), step = stepOf(current, left, solved(current));
    const line = el('div', `g-toast g-task${savedStatus && state.misses ? ' refused' : ''}`), text = el('span', '', savedStatus || taskLine(step, current, left[0]?.take.text ?? '', left.length, teaching));
    text.setAttribute('role', 'status'); line.append(text);
    if (all.length) { const n = el('b', step === 'build' ? 'full' : '', `${all.length - left.length}/${all.length}`); line.append(n); }
    if (teaching && current.mech !== 'watch') { const skip = button(label('gotIt'), () => { endLesson(); paint(); }, 'g-got'); skip.dataset.k = 'gotit'; line.append(skip); }
    return line;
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
        const left = remaining(cardsOf(current), taken).length, ready = !left || solved(current);
        // the first press marks the words, every further press does one step, so nobody stays stuck
        if (!ready || state.misses) { const hint = gbtn('gold', 'show', label(state.hinted ? 'step' : 'show'), () => state.hinted ? helpStep() : (send({ type: 'hint' }), nudge())); hint.dataset.k = 'hint'; items.push(hint); }
        // grey until every word is there, with what is missing written on it; then green, and it swells once
        const build = gbtn('go', 'build', label('build'), () => ready ? send({ type: 'check' }) : notYet(), ready && readyFor !== current.id ? 'g-ready' : ready ? '' : 'g-wait'); build.dataset.k = 'build';
        if (ready) readyFor = current.id; else { if (readyFor === current.id) readyFor = ''; build.setAttribute('aria-disabled', 'true'); build.querySelector('span')!.append(el('small', '', missing(left))); }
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
    /* 2026-12-27: the verse card took half the phone and the picture had the rest, so what was being built stayed small whatever the camera did.
       When every word of the quest is in, the card rolls itself up once, leaving the picture the screen; the player can open it again.
       Two things it must never do, found in review before anyone played it: it does not roll over a card that also holds the quest's own
       buttons (the arrows, the plus and minus, the ordering list), and it opens again the moment a word goes back to being untaken — after an
       Undo, after a measure is cleared — or the line would ask for a word that is shut inside a closed card. */
    const allIn = tapCards.length > 0 && !tapCards.some(c => c.takes.some(tk => !taken.has(takeKey(list.indexOf(c), tk))));
    if (!allIn && autoRolled === current.id) { autoRolled = ''; rolled = false; }
    const ownControls = controls(current);   // built once: the card below takes these very nodes
    if (allIn && !ownControls.length && autoRolled !== current.id) { autoRolled = current.id; rolled = true; }
    /* B4R4 item 7: in the bow's quest the card opens short on a portrait phone, so the bow has 300 px of scene to stand in (game.css .g-card--short) */
    const card = el('section', `g-card${rolled ? ' rolled' : ''}${shown.some(c => c.takes.length) ? ' g-card--taps' : ''}${current.id === BOW_QUEST ? ' g-card--short' : ''}`);
    const title = el('h2'); title.append(el('i', 'g-no', String(quests(game).indexOf(current) + 1)), words(current.title));
    card.append(el('span', 'g-stage', `${label('stage')} ${n} · ${words(stage.title)}`), title);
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
    inner.append(...ownControls);
    for (const note of current.interp) inner.append(el('p', 'g-note', words(note)));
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
    if (current.mech === 'orient') { const pad = el('div', 'g-pad'), groups = groupSides(current).length > 0;
        const turn = gbtn('', 'rotr', label('turn'), () => groups ? turnGroup(current) : send({ type: 'choose', choice: { ...c, facing: ((c.facing ?? 0) + 90) % 360 } }));
        turn.dataset.k = 'turn'; pad.append(turn); out.push(pad); }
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
        const move = (axis: 'x' | 'y' | 'z', d: number) => { const n: Choice = { ...c, ...startPlace(current, zone), rot: c.rot ?? 0 }; n[axis] = (n[axis] ?? 0) + d; send({ type: 'choose', choice: n }); };
        const arrow = (icon: string, text: string, axis: 'x' | 'y' | 'z', d: number, k: string) => { const b = ibtn(icon, text, () => move(axis, d)); b.dataset.k = k; return b; };
        /* W17: each arrow says in a word under it what it does; the full name ("Move left") stays its accessible name */
        const worded = (b: HTMLButtonElement, word: keyof typeof UI) => { b.classList.add('g-step-btn'); b.append(el('small', '', label(word))); return b; };
        pad.append(worded(arrow('back', label('moveLeft'), 'x', -1, 'west'), 'toLeft'), worded(arrow('next', label('moveRight'), 'x', 1, 'east'), 'toRight'));
        if (wide) pad.append(worded(arrow('up', label('moveUp'), 'z', -1, 'north'), 'toBack'), worded(arrow('down', label('moveDown'), 'z', 1, 'south'), 'toFront'));
        if (tall) pad.append(worded(arrow('plus', label('raise'), 'y', 1, 'raise'), 'raise'), worded(arrow('minus', label('lower'), 'y', -1, 'lower'), 'lower'));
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
function replayHelp() {
    if (!momentOn && !timelapse && (state.phase === 'title' || state.phase === 'playing')) {
        coach.hide();
        startLesson();
        coach.replay(ui.querySelector('.g-task > span')?.textContent || gameIntro(id));
        return;
    }
    sheet.open(label('how'), el('p', '', gameIntro(id)), ui.querySelector<HTMLElement>('[data-k=help]'));
}
/** On the final screen keep Home and Help. */
function finalTop() {
    const bar = el('header', 'g-top');
    home.className = 'game-home g-sign';
    home.setAttribute('aria-label', label('home'));
    home.replaceChildren(ico('home'), el('b', '', words(game.title)));
    bar.append(home, el('span', 'sp'), gameHelp(replayHelp));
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
    if (quests(game).length) card.append(el('p', 'g-startref', referenceLine()), el('p', 'g-intro', gameIntro(id)));
    if (!quests(game).length) { card.append(el('p', '', label('pending')), link(label('home'), '/')); return card; }
    const row = el('div', 'g-row');
    row.append(gbtn('go', 'next', label(state.at ? 'continue' : 'start'), () => { if (!record.achievements[demoKey()]) teaching = true; send({ type: 'start' }); frame(); }, '', true));
    row.append(gbtn('quiet', 'look', watchLabel(), () => { watchMode = true; send({ type: 'start' }); frame(); }));
    const how = gbtn('quiet', '', label('how'), startLesson); how.dataset.k = 'how'; row.append(how);
    if (state.at) row.append(gbtn('quiet', '', label('again'), openRestart));
    card.append(row);
    return card;
}

/** On a portrait phone a card taller than 42 % of the screen drops its stage label and the long prompt (class tight). The number and the title
 *  stay, and the line above the buttons always says what to do (2026-12-26). */
const FITS = .42;
function fitCard(current: Quest | undefined) {
    const card = ui.querySelector<HTMLElement>('.g-card--taps:not(.rolled)');
    if (!card || !current || !phoneMQ.matches || state.phase !== 'playing') return;
    // an order quest shows its chips when a word is taken: its card is small from the start, or the other word would jump up 61 px at that moment
    const tight = current.mech === 'order' || card.getBoundingClientRect().height > innerHeight * FITS;
    card.classList.toggle('tight', tight);
    card.dataset.fits = tight ? 'no' : 'yes';
}
function paint() {
    if (!game || !state || finger.wait()) return;
    finishShelf?.dispose(); finishShelf = undefined;
    const active = document.activeElement as HTMLElement | null, key = active?.dataset?.k ?? '';
    const SCROLLERS = ['.g-verse', '.g-body', '.g-body>div'], shownCard = () => `${state.at}|${state.phase}|${ui.querySelector<HTMLElement>('.g-card .take')?.dataset.card ?? ''}`;
    const scrolls = SCROLLERS.map(sel => ui.querySelector<HTMLElement>(sel)?.scrollTop ?? 0);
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
        parts.push(taskStrip(current));
        parts.push(actionBar(current));
    }
    if (showCamera && !momentOn) parts.push(camera());
    parts.push(handlesLayer, spotsLayer);
    ui.replaceChildren(...parts);
    const sign = ui.querySelector('.g-sign b'); sign?.classList.toggle('two', sign.scrollWidth > sign.clientWidth);
    fitCard(current);
    handlePills(current && state.phase === 'playing' ? current : undefined);
    const restored = key ? ui.querySelector<HTMLElement>(`[data-k="${key}"]`) : null;
    if (restored && !restored.hasAttribute('disabled') && key !== 'quests' && key !== 'settings') restored.focus({ preventScroll: true });
    // the same verse stays exactly where it was; a new one begins at its first word to take
    if (shownCard() === scrollFor) SCROLLERS.forEach((sel, i) => { const n = ui.querySelector<HTMLElement>(sel); if (n) n.scrollTop = scrolls[i]!; });
    else { scrollFor = shownCard(); wordButton(nextWord()?.key)?.scrollIntoView({ block: 'nearest' }); }
    /* 2026-12-27, Paul: what he must press has to be marked, not guessed. The word that is next breathes quietly all the while, so a player who
       looks up after a moment finds it again without reading anything. (The quick double wink stays for a nudge, a refusal or the idle sign.)
       Not in the quests that ask him to think which one: there every candidate stands in gold and none is pointed at, which is his own rule. */
    for (const b of Array.from(ui.querySelectorAll('.take.now'))) b.classList.remove('now');
    if (state.phase === 'playing' && !teaching && current && !THINK.has(current.id)) wordButton(nextWord()?.key)?.classList.add('now');
    if (pulseUndo) { pulseUndo = false; }
    placeHandles();
    placeSpots();
    if (held) lightUp(held);
    requestAnimationFrame(updateSafe);
    setTimeout(updateSafe, 80);
    setTimeout(coachNow, 460);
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
document.addEventListener('visibilitychange', () => { if (state && touched) saveNow(); else if (state && scene && !document.hidden && !capture) void reread().then(adopt); if (document.hidden) sound.stop(); else scene?.requestRender(); });
window.addEventListener('pagehide', () => { clearTimeout(finaleTimer); if (state && touched) saveNow(); });
window.addEventListener('storage', e => { if (e.key !== SAVE_KEY || !e.newValue || !state || !scene || capture) return; const saved = parsed(e.newValue); if (saved) adopt(saved); });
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
        persist = writer(platform.storage); reread = () => load(platform.storage);
    } catch { savedStatus = label('saveFailed'); }
    if (capture) record.settings = { sound: false, assist: false, motion: query.get('motion') === 'full' ? 'full' : 'reduced', grid: false };
    motionAttr();
    restore(record.games[id]);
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
            placeSpots();
            coachNow();
            if (id === 'tabernacle' && momentOn && stillMoment === 'overflow' && !momentVerse && scene.momentProgress >= .5) {
                momentVerse = cards['t1.2']![edition()].find(c => c.ref.c === 36 && c.ref.v[0] === 6);
                paint(); updateSafe();
            }
        },
        onKey: key => {
            if (key === 'enter') { const c = q(); if (c && c.mech !== 'watch' && state.phase === 'playing' && remaining(cardsOf(c), taken).length && !solved(c)) notYet(); else send({ type: 'check' }); }
            if (key === 'z') send({ type: 'undo' });
            if (key === 'h') send({ type: 'hint' });
            if (key === 'home') frame();
            if (key === 'r') { const cur = q(), part = game.parts.find(p => p.id === cur?.part); if (part?.rotations) send({ type: 'choose', choice: { ...state.choice, rot: ((state.choice.rot ?? 0) + 1) % part.rotations } }); }
            if (/^[1-9]$/.test(key)) ui.querySelectorAll<HTMLButtonElement>('.take')[Number(key) - 1]?.click();
        },
        onTap: tapScene,
        onGrab: grabThing,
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
    if (capture && query.get('teach')) { teaching = true; paint(); }
    idle();
    pageReady();
    document.body.dataset.gameReady = 'true';
    Object.defineProperty(window, '__gameMetrics', { configurable: true, get: () => ({ ...scene.metrics, quest: q()?.id ?? 'finished', phase: state.phase }) });
    /* The checks read the quest and its zone to put a finger on the very thing the quest is about; `quest` and `zone` are added for them. */
    Object.assign(window, { __game: { scene, send: (i: Intent) => send(i), get state() { return state; }, ui,
        get quest() { return q(); }, get zone() { const z = q()?.expect.zone; return z ? game.zones[z] : undefined; }, get think() { return !!q() && THINK.has(q()!.id); } } });
}
void boot().catch(error => { console.error('Game boot failed', error); document.getElementById('loading')?.classList.add('failed'); document.getElementById('loading-retry')?.addEventListener('click', () => location.reload(), { once: true }); });
}
