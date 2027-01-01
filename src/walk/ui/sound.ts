// Ambient sound for the walks (spec §2.13): one quiet bed per walk plus at most three positional loops on real sources.
// OFF by default and remembered; it never autoplays (the context is created by the reader's own tap on SOUND); it
// follows the hardware mute switch where the platform allows it (navigator.audioSession 'ambient'); it goes silent when
// the app is hidden. Files: public/walks/sound/*.m4a, all CC0 (public/walks/sound/SOURCES.json, credits sheet).
import * as THREE from 'three';
import { compass } from '../compass.ts';

export interface SoundSource { url: string; position: THREE.Vector3; radius: number; gain?: number }
export interface SoundOptions {
  bed: string;
  /** optional extra layers switched on/off by name (the ark's rain over a lowered dawn bed) */
  layers?: Record<string, { url: string; gain?: number; duckBed?: number }>;
  sources?: SoundSource[];
  camera: THREE.Camera;
}

export class WalkSound {
  private master: GainNode | null = null;
  private bedGain: GainNode | null = null;
  private layerGains = new Map<string, GainNode>();
  private activeLayers = new Set<string>();
  private panners: PannerNode[] = [];
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  constructor(private opts: SoundOptions, private ctx: AudioContext, private on: boolean) {
    document.addEventListener('visibilitychange', () => this.applyLevel());
    void this.start();
  }

  set(on: boolean) {
    this.on = on;
    this.applyLevel();
  }

  setLayer(name: string, active: boolean) {
    if (active) this.activeLayers.add(name); else this.activeLayers.delete(name);
    this.applyLevel();
  }

  private load(url: string): Promise<AudioBuffer | null> {
    if (!this.buffers.has(url)) {
      this.buffers.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((b) => this.ctx!.decodeAudioData(b)).catch(() => null));
    }
    return this.buffers.get(url)!;
  }

  private loop(buffer: AudioBuffer, dest: AudioNode, offset = 0) {
    const src = this.ctx!.createBufferSource();
    src.buffer = buffer; src.loop = true;
    src.connect(dest);
    src.start(0, offset % buffer.duration);
  }

  private async start() {
    const ctx = this.ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
    this.bedGain = ctx.createGain(); this.bedGain.connect(this.master);
    const bed = await this.load(this.opts.bed);
    if (bed) this.loop(bed, this.bedGain);
    for (const [name, l] of Object.entries(this.opts.layers ?? {})) {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(this.master);
      this.layerGains.set(name, g);
      const b = await this.load(l.url);
      if (b) this.loop(b, g);
    }
    for (const s of this.opts.sources ?? []) {
      const p = ctx.createPanner();
      p.panningModel = 'equalpower'; p.distanceModel = 'inverse';
      p.refDistance = Math.max(1, s.radius * 0.25); p.maxDistance = s.radius * 4; p.rolloffFactor = 1.4;
      p.positionX.value = s.position.x; p.positionY.value = s.position.y; p.positionZ.value = s.position.z * compass.side;   // the two ears hear the picture's own right and left (compass.ts)
      const g = ctx.createGain(); g.gain.value = s.gain ?? 1;
      g.connect(p).connect(this.master);
      this.panners.push(p);
      const b = await this.load(s.url);
      if (b) this.loop(b, g, Math.random() * 10);
    }
    if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
    this.applyLevel();
  }

  private applyLevel() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const audible = this.on && !document.hidden;
    if (audible && this.ctx.state === 'suspended') void this.ctx.resume();
    this.master.gain.setTargetAtTime(audible ? 0.85 : 0, t, 0.25);
    let duck = 1;
    for (const [name, l] of Object.entries(this.opts.layers ?? {})) {
      const on = this.activeLayers.has(name);
      this.layerGains.get(name)?.gain.setTargetAtTime(on ? l.gain ?? 1 : 0, t, 0.6);
      if (on) duck = Math.min(duck, l.duckBed ?? 1);
    }
    this.bedGain?.gain.setTargetAtTime(duck, t, 0.6);
  }

  /** listener follows the camera */
  update() {
    if (!this.ctx || !this.on) return;
    const L = this.ctx.listener;
    const m = this.opts.camera.matrixWorld;
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    const f = new THREE.Vector3(0, 0, -1).transformDirection(m);
    const u = new THREE.Vector3(0, 1, 0).transformDirection(m);
    if (L.positionX) {
      L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z * compass.side;
      L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z * compass.side;
      L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z * compass.side;
    } else {
      (L as unknown as { setPosition(x: number, y: number, z: number): void }).setPosition(p.x, p.y, p.z * compass.side);
    }
  }
}
