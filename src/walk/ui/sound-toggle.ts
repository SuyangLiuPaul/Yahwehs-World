import type { SoundOptions, WalkSound } from './sound.ts';

// AudioContext must be opened in the real gesture, even when the mixer
// hasn't arrived yet. Remember layer changes made by the weather/state UI.
export function soundToggle(opts: SoundOptions) {
  let on = false;
  try { on = localStorage.getItem('walk.sound') === '1'; } catch { /* private mode */ }
  let ctx: AudioContext | undefined, Mixer: typeof WalkSound | undefined, mixer: WalkSound | undefined;
  const layers = new Map<string, boolean>();
  function attach() {
    if (!ctx || !Mixer || mixer) return;
    mixer = new Mixer(opts, ctx, on);
    layers.forEach((active, name) => mixer!.setLayer(name, active));
  }
  function start() {
    removeEventListener('pointerdown', start, true);
    removeEventListener('keydown', start, true);
    if (!on || ctx) return;
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    try { if (nav.audioSession) nav.audioSession.type = 'ambient'; } catch { /* unsupported */ }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    try { ctx = new Ctx(); } catch { return; }
    void ctx.resume().catch(() => undefined);
    attach();
  }
  if (on) {
    addEventListener('pointerdown', start, true);
    addEventListener('keydown', start, true);
  }
  return {
    get on() { return on; },
    connect(ctor: typeof WalkSound) { Mixer = ctor; attach(); },
    toggle() {
      on = !on;
      try { localStorage.setItem('walk.sound', on ? '1' : '0'); } catch { /* private mode */ }
      start();
      mixer?.set(on);
    },
    setLayer(name: string, active: boolean) { layers.set(name, active); mixer?.setLayer(name, active); },
    update() { mixer?.update(); },
  };
}
