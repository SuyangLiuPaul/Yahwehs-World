export type SoundId = 'take' | 'knock' | 'page' | 'chime' | 'saw' | 'cloth' | 'stone' | 'water' | 'sheep' | 'ox' | 'camel' | 'elephant' | 'dove' | 'raven';
export const SOUND_IDS: SoundId[] = ['take', 'knock', 'page', 'chime', 'saw', 'cloth', 'stone', 'water', 'sheep', 'ox', 'camel', 'elephant', 'dove', 'raven'];
/** B4R1 4.2: no synthetic animal voice ships. These three play only if a recording file exists at /games/sound/<id>.m4a; with no file they are silent (no oscillator fallback). */
export const RECORDING_ONLY: SoundId[] = ['ox', 'camel', 'raven'];
type Cue = { f: number; type: OscillatorType; len: number; gain?: number; pair?: number; sweep?: number; noise?: boolean; repeat?: number };
/** Fourteen m4a one-shots in public/games/sound (CC0 / public-domain recordings and original synthesised cues; see SOURCES.json). The oscillator table below is only
 *  the fallback when a file cannot be fetched or decoded. The API stays sound.play(id, rate). */
const CUES: Record<SoundId, Cue> = {
    take: { f: 540, type: 'sine', len: .12 }, knock: { f: 150, type: 'triangle', len: .12 }, page: { f: 260, type: 'sine', len: .16, noise: true, gain: .03 },
    chime: { f: 660, type: 'sine', len: .3, pair: 1.5 }, saw: { f: 190, type: 'sawtooth', len: .1, repeat: 3, gain: .018 }, cloth: { f: 120, type: 'sine', len: .3, noise: true, gain: .03 },
    stone: { f: 95, type: 'square', len: .09, gain: .03 }, water: { f: 420, type: 'sine', len: .4, sweep: 1.6, gain: .03 }, sheep: { f: 400, type: 'sawtooth', len: .3, sweep: .85, gain: .02 },
    ox: { f: 110, type: 'sawtooth', len: .5, sweep: .8, gain: .025 }, camel: { f: 160, type: 'sawtooth', len: .4, sweep: 1.3, gain: .02 }, elephant: { f: 280, type: 'sawtooth', len: .5, sweep: 1.7, gain: .02 },
    dove: { f: 480, type: 'sine', len: .25, sweep: 1.2, repeat: 2 }, raven: { f: 220, type: 'square', len: .18, sweep: .8, repeat: 2, gain: .02 },
};
export function createSound() {
    let context: AudioContext | undefined, enabled = true;
    const buffers = new Map<SoundId, AudioBuffer | null>(), pending = new Set<SoundId>();
    const load = (id: SoundId) => {
        if (buffers.has(id) || pending.has(id) || !context) return;
        pending.add(id);
        const ctx = context;
        void fetch(`/games/sound/${id}.m4a`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).then(b => { buffers.set(id, b); }).catch(() => { buffers.set(id, null); }).finally(() => pending.delete(id));
    };
    return { setEnabled(on: boolean) { enabled = on; if (!on) void context?.suspend(); }, stop() { void context?.suspend(); },
        play(id: SoundId, rate = 1) {
            if (!enabled) return;
            try {
                context ??= new AudioContext();
                void context.resume();
                const buffer = buffers.get(id);
                if (buffer) { const src = context.createBufferSource(), gain = context.createGain(); src.buffer = buffer; src.playbackRate.value = rate; gain.gain.value = .9; src.connect(gain).connect(context.destination); src.start(); return; }
                if (buffer === undefined) { for (const other of SOUND_IDS) load(other); return; }   /* first gesture: fetch all fourteen files; nothing beeps while they load */
                if (RECORDING_ONLY.includes(id)) return;   /* no file: this animal is silent */
                const c = CUES[id]; if (!c) return;   /* buffer === null: the file could not be fetched or decoded, so the oscillator fallback plays */
                const time = context.currentTime, n = (c.pair ? 2 : 1) * (c.repeat ?? 1);
                for (let i = 0; i < n; i++) {
                    const at = time + i * (c.pair ? .14 : c.len * .9), osc = context.createOscillator(), gain = context.createGain(), g = c.gain ?? .045;
                    osc.type = c.type;
                    osc.frequency.setValueAtTime(c.f * (c.pair && i ? c.pair : 1) * rate, at);
                    if (c.sweep) osc.frequency.exponentialRampToValueAtTime(c.f * c.sweep * rate, at + c.len);
                    gain.gain.setValueAtTime(0, at);
                    gain.gain.linearRampToValueAtTime(g, at + .006);
                    gain.gain.exponentialRampToValueAtTime(.0001, at + c.len);
                    osc.connect(gain).connect(context.destination);
                    osc.start(at); osc.stop(at + c.len + .02);
                }
            } catch { /* Sound is optional; a failed audio device never blocks building. */ }
        } };
}
