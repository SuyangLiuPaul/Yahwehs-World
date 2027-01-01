import { compass } from '../compass.ts';
import { guardContext, showLost } from './lost.ts';
import { fetchPart } from '../late.ts';
import { OPENING } from '../tour-framing.ts';
import { SCATTER_D0, LAMP_MAX, CONTACT_MAX, type LampTerm } from './lamp-term.ts';
import type { ArkTerm } from './ark-term.ts';
import { prepareIllumination, roomDust, sanctuaryBloom, EVEN_SANCTUARY_IRRADIANCE } from './illumination.ts';
// The shared stage for the walks: renderer, physical sky + IBL, one sun with cascaded cached shadows, height fog, the
// post pipeline, exposure zones, quality tier, dynamic resolution, and the review-capture hooks (walks spec §2;
// docs/design/walks-systems-api.md is the contract part B adopts).
import * as THREE from 'three';
import { walkProgress } from '../loading-progress.ts';
import { slicer, yieldToUI } from '../yield.ts';

// Texture/GLTF loaders report actual completed resources, including embedded model textures.
const previousProgress = THREE.DefaultLoadingManager.onProgress;
THREE.DefaultLoadingManager.onProgress = (url, completed, total) => {
  previousProgress?.(url, completed, total);
  // Loaders can discover nested textures after a 1/1 result. Only precompile knows all dressing jobs settled.
  walkProgress('assets', completed, total, 0.95);
};
import { installChunks, WALK_ENV } from './chunks.ts';
import { ROOM_GOLD_DEFAULT } from './room-gold.ts';
import { type Look, type WalkId, resolveLook, sunVector } from './looks.ts';
import { buildSky, type SkyResult } from './sky.ts';
import { Cascades } from './shadows.ts';
import { buildPost, type Post } from './post.ts';
import { QUALITY, TIER, type Tier } from '../quality.ts';
import { applyLightmap, preloadBake, setLightmapRenderer } from './lightmap.ts';
import { loadFarData, NO_FAR } from './far-data.ts';
import { dropRetired, marking } from '../craft.ts';
import { slimStatics } from './slim.ts';
import { captureProbes, type Probe, type ProbeSpec } from './probes.ts';
import { warmGlyphs } from './warm-glyphs.ts';

export interface Zone {
  name: string;
  /** exposure offset in stops from the look's base */
  ev: number;
  /** a closed room lit by its lamps alone: the sun's direct light is off while the camera is in it (the tabernacle's rooms) */
  sunless?: boolean;
  /** false = interior: height fog off, interior vignette and FOV */
  fog?: boolean;
  /** IBL multiplier while in this zone (only matters where no bake covers a surface) */
  env?: number;
  /** gain on the baked light while in this zone, at most 16. The 1.0 bake has no light portals and six bounces, so a
   *  room lit through small openings (the cedar hall's clerestories, the Most Holy Place's veil) comes out several
   *  stops darker than it is; zone EV stays clamped to +2.5 (roadmap §3.5), and this lifts only the bounce, never the
   *  sun patches or the lamps. Bake v2 (portals, eight bounces) is the 1.1 cure. */
  bake?: number;
  test?: (p: THREE.Vector3) => boolean;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  walk: WalkId;
  look?: Partial<Look>;
  variant?: string | null;
  /** ground height the fog and wear measure from */
  baseY?: number;
}

type FrameFn = (dt: number, t: number) => void;

/** the interior split set: phone 1.6 / 5.9 cm texels at 1024², desktop 0.8 / 2.9 / 12 cm at 2048² */
const INTERIOR_SPLITS = TIER === 'phone' ? [8, 30] : [8, 30, 120];

const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();

/** Mulberry32 — seeded, so a review shot is repeatable. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashString(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly tier: Tier = TIER;
  readonly walk: WalkId;
  readonly shot = params.get('shot') === '1';
  readonly bakeExport = params.get('bake') === 'export';
  look: Look;
  variant: string | null;
  sky!: SkyResult;
  readonly cascades: Cascades;
  readonly post: Post;
  readonly fog: THREE.FogExp2;
  readonly statics: THREE.Object3D[] = [];
  readonly dynamics: THREE.Object3D[] = [];
  zones: Zone[] = [{ name: 'default', ev: 0 }];
  private forcedZone: string | null = null;
  zone: Zone = this.zones[0]!;
  private ev = 0;
  private evTarget = 0;
  private envScale = 1;
  private fogOn = 1;
  private frameFns: FrameFn[] = [];
  private shotFns: ((t: number) => void)[] = [];
  private variantFns: ((v: string | null) => void)[] = [];
  private resizeFns: ((w: number, h: number) => void)[] = [];
  private readyJobs: Promise<unknown>[] = [];
  private painted!: () => void;
  readonly firstPicture = new Promise<void>(resolve => { this.painted = resolve; });
  // Called only at handover, never on an offscreen compile/probe draw.
  pictureDrawn() { requestAnimationFrame(this.painted); }
  /** Bake export only: the walk module's top level yields to the UI between its builders (yieldToUI), and `__stage` is
   *  published by createStage, so the bake script could call exportBake() before the zones and statics existed (zones
   *  default → no interior test → "interior set 0 meshes"). Every walk calls waitFor() once its set-up is registered;
   *  until then `ready` stays pending. */
  private setupDone: (() => void) | null = null;
  private t = 0;
  private frozenAt: number | null = null;
  private dpr: number;
  private frameTimes: number[] = [];
  private fastFrames = 0;
  private lastFrame = performance.now();
  private baseEnvIntensity = 1;
  /** counters per frame for the perf report */
  stats = { triangles: 0, calls: 0, shadowPasses: 0, dpr: 1 };

  constructor(opts: StageOptions) {
    walkProgress('assets', 0, 1);
    installChunks();
    this.walk = opts.walk;
    compass.set(opts.walk);
    this.variant = opts.variant ?? null;
    this.look = resolveLook(opts.walk, this.variant, opts.look);
    // The bake's atlases start downloading now, beside the models, not after them: they are needed before anyone can walk,
    // and waiting for the last model before asking for them left the link idle for seconds (the ark, 2026-12-27).
    if (!this.bakeExport) void preloadBake(this.walk, this.variant);
    // and so are the hills' own numbers (far-data.ts), which waited until the walk asked for them at four seconds
    if (!this.bakeExport && !NO_FAR.includes(this.walk)) void loadFarData(this.walk, this.tier !== 'phone');
    guardContext(opts.canvas, !this.shot && !this.bakeExport && !import.meta.env.DEV);
    let r: THREE.WebGLRenderer;
    try { r = new THREE.WebGLRenderer({ canvas: opts.canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: this.shot }); } catch (error) { showLost(); throw error; }
    r.info.autoReset = false;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = true;
    this.renderer = r;
    setLightmapRenderer(r);
    this.dpr = this.shot && TIER === 'phone' ? 1.75 : QUALITY.dpr.start;
    r.setPixelRatio(this.dpr);

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.04, this.look.far);
    WALK_ENV.baseY = opts.baseY ?? 0;

    this.cascades = new Cascades(QUALITY.cascades, QUALITY.shadowSize, sunVector(this.look));
    if (TIER === 'phone') { this.cascades.lean(r); marking.on = !this.bakeExport; }
    this.scene.add(this.cascades.group);
    this.fog = new THREE.FogExp2(0xcccccc, this.look.fog.density);
    this.scene.fog = this.fog;
    this.applyLook();

    this.post = buildPost(r, this.scene, this.camera, { gtao: QUALITY.gtao && !this.bakeExport, bloomScale: QUALITY.bloomScale, bakeExport: this.bakeExport });
    this.post.final.setLook(this.look, false);
    this.warmJobs.push(this.post.ready);

    addEventListener('resize', () => this.fit());
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(document.body);
    this.fit();

    if (this.bakeExport) this.readyJobs.push(new Promise<void>((res) => { this.setupDone = res; }));
    const self = this;
    if (this.shot || params.has('bake') || import.meta.env.DEV) {
      (globalThis as unknown as Record<string, unknown>).__stage = {
        stage: this,
        get ready() { return self.ready; },
        shotAt: (t: number) => this.shotAt(t),
        exportBake: () => this.exportBake(),
        settle: () => this.settle(),
        // Publishing the namespace keeps every three.js export alive, even on a normal visit.
        // Production shot/bake scripts use these for projection, ray casts and readback.
        THREE: import.meta.env.DEV ? THREE : {
          Box3: THREE.Box3, DoubleSide: THREE.DoubleSide, Frustum: THREE.Frustum, Matrix4: THREE.Matrix4,
          Object3D: THREE.Object3D, PerspectiveCamera: THREE.PerspectiveCamera, Raycaster: THREE.Raycaster,
          Vector2: THREE.Vector2, Vector3: THREE.Vector3, WebGLRenderTarget: THREE.WebGLRenderTarget,
        },
        WALK_ENV,
      };
    }
  }

  /** real openings the sun comes through, for the sun-patch test (tech roadmap §1.5): name → four corners, metres */
  readonly openings: { name: string; corners: THREE.Vector3[] }[] = [];
  registerOpening(name: string, corners: THREE.Vector3[]) { this.openings.push({ name, corners: corners.map((c) => c.clone()) }); }

  /** skies per variant, kept (tech roadmap §7.4: Nehemiah's switch rebuilt the sky, PMREM and all, every time) */
  private skies = new Map<string, SkyResult>();
  private warmVariants = new Set<string | null>();
  private skyFor(variant: string | null, look: Look): SkyResult {
    const key = variant ?? '';
    let sky = this.skies.get(key);
    if (!sky) { sky = buildSky(this.renderer, look, QUALITY.envSize); this.skies.set(key, sky); }
    return sky;
  }
  /** Build a variant's sky now (at load), so switching to it later costs nothing. */
  prewarmVariant(variant: string | null) {
    const look = resolveLook(this.walk, variant);
    const sky = this.skyFor(variant, look);
    for (const fn of this.prewarmFns) fn(variant, look, sky);
    this.warmVariants.add(variant);
  }
  /** things built per variant (the far cards) build it here at load too, and keep it */
  onPrewarm(fn: (variant: string | null, look: Look, sky: SkyResult) => void) { this.prewarmFns.push(fn); }
  private prewarmFns: ((variant: string | null, look: Look, sky: SkyResult) => void)[] = [];

  /** Re-derive sky, sun, fog and grade from `this.look`. */
  private applyLook() {
    const look = this.look;
    if (this.sky) this.scene.remove(this.sky.dome);
    this.sky = this.skyFor(this.variant, look);
    this.scene.add(this.sky.dome);
    this.scene.environment = this.activeProbe ? this.activeProbe.env : this.sky.env;
    this.baseEnvIntensity = 1;
    WALK_ENV.lmTint.setRGB(...(look.bakeTint ?? [1, 1, 1]));
    WALK_ENV.lmDesatInt = look.bakeDesatInt ?? 0;
    const sun = this.cascades.sun;
    const dir = sunVector(look);
    this.cascades.setSun(dir);
    sun.color.set(look.sun.color);
    sun.intensity = look.sun.on === false ? 0 : look.sun.intensity;
    for (const l of this.cascades.lights) l.castShadow = look.sun.on !== false;
    this.fog.color.copy(this.sky.horizonCool);
    WALK_ENV.enabled = 1;
    WALK_ENV.sunDir.copy(dir);
    WALK_ENV.warm.copy(this.sky.horizonWarm);
    WALK_ENV.halfHeight = look.fog.halfHeight;
    WALK_ENV.dust = look.fog.dust ?? 0;
    WALK_ENV.dustTop = look.fog.dustTop ?? 8;
    WALK_ENV.wet = look.wet ?? 0;
    this.post?.final.setLook(look, this.zone.fog === false);
  }

  setVariant(variant: string | null) {
    if (variant === this.variant) return;
    this.variant = variant;
    this.look = resolveLook(this.walk, variant);
    this.applyLook();
    this.cascades.invalidate();
    for (const fn of this.variantFns) fn(variant);
  }
  onVariant(fn: (v: string | null) => void) { this.variantFns.push(fn); }

  // ── content ──
  addStatic(root: THREE.Object3D, opts: { wear?: boolean } = {}) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.receiveShadow = !m.userData.noReceiveShadow;
      m.castShadow = m.userData.noCast !== true;
      // closed casters: a one-sided roof or ceiling must still block the sun (tech roadmap §1.3 item 3)
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) if (mat && !(mat as THREE.Material).transparent) (mat as THREE.Material).shadowSide = THREE.DoubleSide;
      if (opts.wear === false || m.userData.noWear || m.userData.dynamic) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (!(mat instanceof THREE.MeshStandardMaterial) || mat.userData.noWear) continue;
        if (!mat.defines) mat.defines = {};
        if (!('USE_WEAR' in mat.defines)) { mat.defines.USE_WEAR = ''; mat.needsUpdate = true; }
      }
    });
    this.statics.push(root);
  }

  addDynamic(root: THREE.Object3D) {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.userData.noCast !== true;
      m.receiveShadow = !m.userData.noReceiveShadow;
    });
    this.dynamics.push(root);
  }

  /** a promise the stage's `ready` also waits for */
  /** what the warm-up must find in place (the far cards, whose numbers are fetched) */
  beforeWarm(p: Promise<unknown>) { this.warmJobs.push(p); this.readyJobs.push(p); }
  private warmJobs: Promise<unknown>[] = [];
  waitFor(p: Promise<unknown>) { this.readyJobs.push(p); this.setupDone?.(); this.setupDone = null; }


  /** Resolves when every job handed to waitFor() — including ones added while waiting — has settled. */
  get ready(): Promise<void> {
    const jobs = this.readyJobs;
    const all = async () => {
      let n; do { n = jobs.length; await Promise.all(jobs); } while (n !== jobs.length);
      // the shadow depth range is fitted to these bounds (shadows.ts)
      const box = new THREE.Box3();
      for (const r of this.statics) box.union(new THREE.Box3().setFromObject(r));
      for (const r of this.dynamics) box.union(new THREE.Box3().setFromObject(r));
      this.cascades.bounds = box;
      this.cascades.invalidate();
    };
    return all();
  }

  /** Apply the walk's Cycles bake (public/walks/bake/<walk>/) once the static scene is final. */
  async useBake(variant: string | null = this.variant): Promise<boolean> {
    prepareIllumination(this.statics, this.walk);
    if (this.bakeExport) return false;
    const ok = await applyLightmap(this.walk, this.statics, variant, this.interiorTest());
    dropRetired(this.statics);
    if (TIER === 'phone') {
      const slim = await slimStatics(this.statics, (o) => this.cascades.castOnly(o), (m, shape) => this.cascades.castWith(m, shape)), eye = new THREE.Vector3();
      if (slim.runs.length || slim.smalls.length) this.onFrame(() => slim.update(this.camera.getWorldPosition(eye)));
    }
    this.lightmapped = ok;
    this.post.setContact(ok, WALK_ENV.evenRoom > 0);
    document.body.dataset.lightmap ??= ok ? 'ready' : 'none';
    return ok;
  }
  lightmapped = false;
  private warmPrograms: Set<unknown> | null = null;
  private warming = false;
  private figuresReady = false;

  /** Temporarily show the entire scene, including descendants of hidden variant groups. */
  private withWarmScene(fn: () => void) {
    const saved: { object: THREE.Object3D; visible: boolean; frustumCulled: boolean }[] = [];
    this.scene.traverse((object) => {
      saved.push({ object, visible: object.visible, frustumCulled: object.frustumCulled });
      object.visible = true;
      object.frustumCulled = false;
    });
    this.cascades.asShown = true;
    try { fn(); } finally {
      this.cascades.asShown = false;
      for (const { object, visible, frustumCulled } of saved) { object.visible = visible; object.frustumCulled = frustumCulled; }
    }
  }

  /** Change variants only for the synchronous compile/draw; no temporary state survives an await or a frame. */
  private withWarmVariant(variant: string | null, fn: () => void) {
    if (variant === this.variant) { fn(); return; }
    const original = this.variant, look = this.look, dust = WALK_ENV.dust;
    try { this.setVariant(variant); fn(); } finally {
      this.variant = original;
      this.look = look;
      this.applyLook();
      this.cascades.invalidate();
      for (const callback of this.variantFns) callback(original);
      WALK_ENV.dust = dust;
    }
  }

  /**
   * Compile and link the programs `camera` needs for the scene as it stands, object by object, giving the main thread
   * back between pieces of about 12 ms. For WebKit, which has no KHR_parallel_shader_compile: three links a program at
   * its first use (getUniforms), so it is called here, inside the piece. `wrap` sets temporary scene state around each
   * piece; `target` is the render target the real draw uses (it shapes the program: tone mapping, colour space).
   */
  async compileInPieces(camera: THREE.Camera, target: THREE.WebGLRenderTarget | null, wrap: (fn: () => void) => void = (fn) => fn(),
    meshes: THREE.Object3D[] = this.compileUnits(), onPiece?: () => void) {
    const renderer = this.renderer;
    for (let i = 0; i < meshes.length;) {
      wrap(() => {
        const previousTarget = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
        try {
          renderer.setRenderTarget(target);
          const start = performance.now();
          do {
            for (const material of renderer.compile(meshes[i]!, camera, this.scene)) {
              (renderer.properties.get(material) as { currentProgram?: { getUniforms(): unknown } }).currentProgram?.getUniforms();
            }
            i++;
          } while (i < meshes.length && performance.now() - start < 12);
        } finally { renderer.setRenderTarget(previousTarget, face, mip); }
      });
      onPiece?.();
      await yieldToUI();
    }
  }
  /** Objects with a material whose subtree holds no light (a per-object compile would count that light twice). */
  compileUnits(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    this.scene.traverse((object) => {
      if (!(object as THREE.Mesh).material) return;
      let lit = false;
      object.traverse((o) => { if ((o as THREE.Light).isLight) lit = true; });
      if (!lit) out.push(object);
    });
    return out;
  }

  /**
   * Run after the bake, probes and asynchronous scene dressing have arrived, before the loading screen comes off.
   *
   * The work is cut into short synchronous pieces with the main thread given back between them (yield.ts). On WebKit
   * there is no KHR_parallel_shader_compile, so every program links synchronously at its first use, and images decode
   * when they are uploaded: done in one go (as this was), the warm-up held the thread for seconds on a phone and the
   * loading screen's Cancel and Home only answered a second or third tap. Each piece sets and restores its own renderer
   * state, so nothing temporary survives an await.
   */
  async precompile() {
    if (this.bakeExport) return;
    await Promise.all(this.warmJobs);
    walkProgress('assets', 1, 1); // Every caller has awaited materials, models and dressing before warm-up.
    await warmGlyphs();
    this.warming = true;
    const target = new THREE.WebGLRenderTarget(4, 4);
    try {
      const renderer = this.renderer;
      const before = renderer.info.programs?.length ?? 0;
      const variants = [this.variant, ...[...this.warmVariants].filter((v) => v !== this.variant)];
      const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
      // On a tiny target, with the scene's real render target, cube face and mip restored afterwards.
      const onTarget = (fn: () => void) => {
        const previousTarget = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
        try { renderer.setRenderTarget(target); fn(); } finally { renderer.setRenderTarget(previousTarget, face, mip); }
      };
      this.post?.feet?.reset();
      const textures = new Set<THREE.Texture>();
      const meshes: THREE.Object3D[] = [];
      this.scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.material) return;
        this.post?.collectFigure?.(mesh);
        let lit = false;
        object.traverse((o) => { if ((o as THREE.Light).isLight) lit = true; });
        // A subtree carrying its own light would count that light twice in a per-object compile (another program).
        if (!lit) meshes.push(object);
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          const values: unknown[] = Object.values(material);
          const uniforms = (material as THREE.ShaderMaterial).uniforms;
          if (uniforms) for (const u of Object.values(uniforms)) values.push(u?.value);
          for (const v of values) {
            const t = v as THREE.Texture | null;
            if (t?.isTexture && !t.isRenderTargetTexture && !(t as THREE.VideoTexture).isVideoTexture) textures.add(t);
          }
        }
      });
      const steps = textures.size + variants.length * (parallel ? 1 : meshes.length) + variants.length + 1;
      let done = 0;
      walkProgress('shaders', 0, steps);
      let ok = true;
      const slice = slicer(12);

      // 1. Upload every texture the scene samples, one by one (an image decodes on upload in WebKit).
      for (const t of textures) {
        try { renderer.initTexture(t); } catch (error) { console.warn('walk-warmup texture failed', error); }
        walkProgress('shaders', ++done, steps);
        await slice();
      }

      // Use the same short pieces even on WebKit. Only the first variant
      // has any work, and parallel drivers can link while it runs.
      const prepareFigures = async () => {
        while (this.post?.prepareFigures?.(8) === false) await yieldToUI();
      };

      // 2. Programs, per variant.
      for (const variant of variants) {
        try {
          if (parallel) {
            // compileAsync starts compiling synchronously, then waits for KHR_parallel_shader_compile off the thread.
            let compile!: Promise<unknown>;
            this.withWarmVariant(variant, () => this.withWarmScene(() => onTarget(() => { compile = renderer.compileAsync(this.scene, this.camera); })));
            await Promise.all([compile, prepareFigures()]);
            walkProgress('shaders', ++done, steps);
          } else {
            await prepareFigures();
            // Object by object, forcing each new program's link check now (getUniforms, which three otherwise does at the
            // first draw) so the stall of a synchronous link falls inside one short piece, not one long draw.
            await this.compileInPieces(this.camera, target, (fn) => this.withWarmVariant(variant, () => this.withWarmScene(fn)), meshes, () => {
              done = Math.min(steps, done + 1);
              walkProgress('shaders', done, steps);
            });
            // Whatever the per-object pass skipped (lit subtrees); already-built programs come from the cache.
            this.withWarmVariant(variant, () => this.withWarmScene(() => onTarget(() => { renderer.compile(this.scene, this.camera); })));
          }
        } catch (error) { ok = false; console.warn('walk-warmup compile failed', error); }
        await yieldToUI();
      }

      // 3. Compilation alone neither uploads every buffer nor compiles the shadow depth pass. Draw all objects, even
      // those outside the camera, into a tiny target with the real camera and shadow maps enabled: one variant per piece.
      const auto = renderer.shadowMap.autoUpdate;
      const drawStep = (fn: () => void) => {
        try { renderer.shadowMap.autoUpdate = true; onTarget(fn); } finally { renderer.shadowMap.autoUpdate = auto; }
      };
      try {
        for (const variant of variants) {
          // WebKit: the shadow-depth programs, too, link at their first draw. Draw a few objects at a time first (the
          // rest hidden inside the piece and shown again in it), sized to stay near 12 ms, yielding in between.
          if (!parallel) {
            let piece = 8;
            for (let i = 0; i < meshes.length;) {
              const keep = new Set(meshes.slice(i, i + piece));
              const start = performance.now();
              drawStep(() => this.withWarmVariant(variant, () => this.withWarmScene(() => {
                const hidden = meshes.filter((m) => !keep.has(m) && m.visible);
                for (const m of hidden) m.visible = false;
                try {
                  for (const light of this.cascades.lights) light.shadow.needsUpdate = true;
                  renderer.render(this.scene, this.camera);
                } finally { for (const m of hidden) m.visible = true; } // this variant's sky dome is out of the scene while another warms
              })));
              i += keep.size;
              const took = performance.now() - start;
              piece = took < 6 ? Math.min(256, piece * 2) : took > 24 ? Math.max(1, piece >> 1) : piece;
              await yieldToUI();
            }
          }
          drawStep(() => this.withWarmVariant(variant, () => this.withWarmScene(() => {
            for (const light of this.cascades.lights) light.shadow.needsUpdate = true;
            renderer.render(this.scene, this.camera);
          })));
          walkProgress('shaders', ++done, steps);
          await yieldToUI();
        }
        // Warm the enabled post passes as well, and replace the shadow maps containing temporarily visible props with
        // the real scene while the loading screen still covers the canvas. Use the real final output so its shader
        // matches the first visible frame, and keep the composer's ping-pong buffers and screen setting intact.
        drawStep(() => {
          const composer = this.post.composer;
          const screen = composer.renderToScreen, read = composer.readBuffer, write = composer.writeBuffer;
          const passScreens = composer.passes.map((pass) => pass.renderToScreen);
          try {
            this.cascades.invalidate();
            this.cascades.update(this.camera, 99);
            composer.render(0);
            this.post.feet?.draw(renderer, this.camera);
          } finally {
            composer.renderToScreen = screen; composer.readBuffer = read; composer.writeBuffer = write;
            composer.passes.forEach((pass, i) => { pass.renderToScreen = passScreens[i]!; });
          }
        });
      } catch (error) { ok = false; console.warn('walk-warmup draw failed', error); } finally {
        // Redraw all cascades with the real scene next frame, including if the warm draw failed.
        this.cascades.invalidate();
        for (const light of this.cascades.lights) light.shadow.needsUpdate = true;
      }
      this.figuresReady = true;
      if (ok) walkProgress('shaders', steps, steps);
      this.reportGlUnits();
      if (import.meta.env.DEV) {
        const programs = renderer.info.programs ?? [];
        if (ok) this.warmPrograms = new Set(programs);
        console.info(`walk-warmup programs=${programs.length} before=${before}${ok ? '' : ' failed'}`);
      }
    } finally { target.dispose(); this.warming = false; }
  }
  /** Opt-in linked-program sampler audit. Arrays consume one unit per element, not one per uniform name.
   * Linked active uniforms can include vertex-only samplers; counting those too is a conservative upper bound. */
  reportGlUnits() {
    if (typeof location === 'undefined' || new URLSearchParams(location.search).get('gl') !== 'report') return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext; // Three r185 renders with WebGL2.
    const samplerTypes = new Set<number>([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D, gl.SAMPLER_2D_SHADOW,
      gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW, gl.SAMPLER_CUBE_SHADOW,
      gl.INT_SAMPLER_2D, gl.INT_SAMPLER_3D, gl.INT_SAMPLER_CUBE, gl.INT_SAMPLER_2D_ARRAY,
      gl.UNSIGNED_INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_3D, gl.UNSIGNED_INT_SAMPLER_CUBE, gl.UNSIGNED_INT_SAMPLER_2D_ARRAY]);
    let max = 0;
    for (const program of this.renderer.info.programs ?? []) {
      const linked = program.program as WebGLProgram;
      const count = gl.getProgramParameter(linked, gl.ACTIVE_UNIFORMS) as number;
      let units = 0;
      for (let i = 0; i < count; i++) {
        const uniform = gl.getActiveUniform(linked, i);
        if (uniform && samplerTypes.has(uniform.type)) units += uniform.size;
      }
      max = Math.max(max, units);
    }
    document.body.dataset.glUnits = `${max}/${gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)}`;
  }
  /** lightmap atlas edge for this walk's bake (more surface → 4096; the phone loads the half-size file) */
  bakeAtlas = 2048;
  /** the interior set's atlas (bake v2): rooms are packed on their own, denser (spec: ~32 texels/m indoors) */
  bakeAtlasInt = 4096;
  /** Room probes (render/probes.ts): capture after useBake(); the stage swaps each in as its zone becomes current. */
  probes: Probe[] = [];
  private activeProbe: Probe | null = null;
  /** materials that always reflect a room probe (the active one, else the walk's first) instead of the sky */
  readonly probeMaterials = new Set<THREE.MeshStandardMaterial>();
  async addProbes(specs: ProbeSpec[]) {
    if (this.bakeExport) return;
    this.probes.push(...await captureProbes(this, specs));
    this.applyProbe(true);
  }
  private applyProbe(force = false) {
    const probe = this.probes.find((p) => p.zone === this.zone.name) ?? null;
    if (probe === this.activeProbe && !force) return;
    this.activeProbe = probe;
    this.scene.environment = probe ? probe.env : this.sky.env;
    WALK_ENV.probeOn = probe ? 1 : 0;
    if (probe) { WALK_ENV.probeMin.copy(probe.box.min); WALK_ENV.probeMax.copy(probe.box.max); WALK_ENV.probePos.copy(probe.position); WALK_ENV.probeDesat = probe.neutral ?? 0.85; const g = { ...ROOM_GOLD_DEFAULT, ...probe.gold }; WALK_ENV.goldRoom.set(g.floor, g.ceiling, g.west, g.east); WALK_ENV.goldJoint = g.joint; }
    // materials that belong to a room (its gold) reflect a room probe from wherever they are seen: the temple's open
    // door leaves, seen from the court, mirrored the blue sky and went green
    const env = (probe ?? this.probes[0])?.env ?? null;
    for (const m of this.probeMaterials) if (!m.userData.authoredEnv && m.envMap !== env) { m.envMap = env; m.needsUpdate = true; }
  }

  /** inside one of the walk's interior zones (fog:false)? — the bake's set split and the probes use it */
  interiorTest(): ((p: THREE.Vector3) => boolean) | undefined {
    const rooms = this.zones.filter((z) => z.fog === false && z.test);
    if (!rooms.length) return undefined;
    // a room's own wall, floor and ceiling faces lie ON its zone's bounds (the temple's walls at exactly ±10 cubits, the
    // tent's boards at ±5): 15 cm of margin puts them in the interior set with the room they light
    const M = 0.15, q = new THREE.Vector3();
    const offs: [number, number, number][] = [[0, 0, 0], [M, 0, 0], [-M, 0, 0], [0, M, 0], [0, -M, 0], [0, 0, M], [0, 0, -M]];
    return (p) => offs.some(([x, y, z]) => rooms.some((r) => r.test!(q.set(p.x + x, p.y + y, p.z + z))));
  }
  /** static lamps whose light the bake carries (positions in metres; three.js candela with decay 2) */
  bakeLamps: { position: THREE.Vector3; intensity: number; color: THREE.Color }[] = [];
  /** The Holy Place lamp term (lamp-term.ts): ten warm sources in the shader, zero in the even rooms by construction. */
  private wisps?: THREE.Group;
  setLampTerm(term: LampTerm) {
    this.wisps = term.wisps;
    const n = Math.min(term.lamps.length, LAMP_MAX);
    for (let i = 0; i < LAMP_MAX; i++) { const l = term.lamps[i]; WALK_ENV.lamps[i]!.set(l?.x ?? 0, l?.y ?? 0, l?.z ?? 0, i < n ? term.intensity : 0); }
    WALK_ENV.lampMin.copy(term.zone.min); WALK_ENV.lampMax.copy(term.zone.max);
    WALK_ENV.keepMin.copy(term.keepOut.min); WALK_ENV.keepMax.copy(term.keepOut.max);
    WALK_ENV.lampN = n;
    WALK_ENV.poolRadiusSq = (term.poolRadius ?? SCATTER_D0)**2;
    WALK_ENV.incense.set(0,0,0);
    if (term.incense) WALK_ENV.incense.copy(term.incense);
    WALK_ENV.hasWicks = term.flameOffsets?.length === 7 ? 1 : 0;
    WALK_ENV.flameOffsets.forEach((offset,i) => {
      const next = term.flameOffsets?.[i];
      if (next) offset.copy(next);
      else offset.set(0,0,0);
    });
    const nc = Math.min(term.contacts.length, CONTACT_MAX - 2);
    for (let i = 0; i < CONTACT_MAX; i++) {
      if (i >= CONTACT_MAX - 2) WALK_ENV.contacts[i] = term.figureFeet?.[i - CONTACT_MAX + 2] ?? new THREE.Vector4();
      else if (i < nc) WALK_ENV.contacts[i]!.copy(term.contacts[i]!);
      else WALK_ENV.contacts[i]!.set(0, 0, 0, 0);
    }
    // The last two slots hold only the oracle feet, outside the lamp contact loop.
    WALK_ENV.figureReach = term.figureReach ?? 0;
    WALK_ENV.contactN = nc; WALK_ENV.contactY = term.floorTop;
  }

  /** The chest in the inner room (ark-term.ts): its contact on the floor and the cavity band of its panels. Darkening only. */
  setArkTerm(term: ArkTerm | null) {
    if (term) { WALK_ENV.arkFoot.copy(term.foot); WALK_ENV.arkPanel.copy(term.panel); } else WALK_ENV.arkFoot.set(0, 0, 0, 0);
  }

  /** For scripts/bake-walk.mjs: the static scene, the sky and the sun, as files for Blender (base64). */
  async exportBake() {
    await this.ready;
    const load = (n: number) => fetchPart('bake-export', () => import('./bake-export.ts'), n);
    const { exportStage } = await load(0).catch(() => load(1));
    return exportStage(this);
  }

  rng(name: string) { return seeded(hashString(this.walk + ':' + name)); }

  /** A room's reflection probe (tech roadmap §3.3, §4.2): a cube captured at `pos` with the sky dome, fog and moving
   *  things hidden, so gold inside reflects the (baked, lamplit) room and never blue sky through the door — yellow F0
   *  times a blue environment is what turned the gold green. Returns the PMREM texture for `envMap`. */
  captureRoomProbe(pos: THREE.Vector3, far = 80): THREE.Texture {
    const target = new THREE.WebGLCubeRenderTarget(TIER === 'phone' ? 64 : 128, { type: THREE.HalfFloatType });
    const cam = new THREE.CubeCamera(0.08, far, target);
    cam.position.copy(pos);
    const hidden: THREE.Object3D[] = [this.sky.dome, ...this.dynamics];
    this.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.Material)?.transparent) hidden.push(o); });
    const vis = hidden.map((o) => o.visible);
    hidden.forEach((o) => { o.visible = false; });
    // fog off by density, not by removing it (that recompiles every material without fog, and patches that read the fog
    // varying then fail to compile)
    const density = this.fog.density, dust = WALK_ENV.dust, bg = this.scene.background, gain = WALK_ENV.lmGain;
    this.fog.density = 0; WALK_ENV.dust = 0; this.scene.background = new THREE.Color(0x0b0a09);
    // the room as the eye there sees it: its zone's baked-light gain
    WALK_ENV.lmGain = Math.min(64, this.pickZone(pos).bake ?? 1);
    // metals seen in the probe as their own diffuse colour under the bake, not as mirrors of the previous environment:
    // gold walls mirroring the open sky made the probe olive, and gold reflecting that probe read green (tabernacle s11)
    const metals: [THREE.MeshStandardMaterial, number][] = [];
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if ((o as THREE.Mesh).isMesh && m && !Array.isArray(m) && m.isMeshStandardMaterial && m.metalness > 0.5 && !metals.some(([x]) => x === m)) metals.push([m, m.metalness]);
    });
    metals.forEach(([m]) => { m.metalness = 0; });
    cam.update(this.renderer, this.scene);
    metals.forEach(([m, v]) => { m.metalness = v; });
    this.fog.density = density; WALK_ENV.dust = dust; this.scene.background = bg; WALK_ENV.lmGain = gain;
    hidden.forEach((o, i) => { o.visible = vis[i]!; });
    const pm = new THREE.PMREMGenerator(this.renderer);
    const tex = pm.fromCubemap(target.texture).texture;
    pm.dispose(); target.dispose();
    return tex;
  }

  // ── zones and exposure ──
  setZones(zones: Zone[]) { this.zones = zones; this.zone = zones.find((z) => !z.test) ?? zones[0]!; }
  setZone(name: string | null) { this.forcedZone = name; }

  private pickZone(p: THREE.Vector3): Zone {
    if (this.forcedZone) return this.zones.find((z) => z.name === this.forcedZone) ?? this.zone;
    return this.zones.find((z) => z.test?.(p)) ?? this.zones.find((z) => !z.test) ?? this.zone;
  }

  // ── per frame ──
  onFrame(fn: FrameFn) { this.frameFns.push(fn); }
  onResize(fn: (w: number, h: number) => void) { this.resizeFns.push(fn); fn(this.width, this.height); }
  markShadowsDirty() {
    this.cascades.invalidate();
    // Changing the ark cubit replaces its populated root after warm-up.
    // Recollect only at that explicit invalidation, never per frame.
    if (this.figuresReady && this.walk === 'ark') {
      this.post.feet?.reset();
      this.scene.traverse(o => this.post.collectFigure(o as THREE.Mesh));
      this.post.prepareFigures();
    }
  }

  /** frame delta: real time capped at 0.1 s, or a fixed 1/60 while a review shot holds time */
  clock(): number {
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    this.measure(dt);
    return this.frozenAt !== null ? 0 : dt;
  }

  shotAt(t: number) { this.frozenAt = t; this.t = t; this.settle(); for (const fn of this.shotFns) fn(t); }
  onShot(fn: (t: number) => void) { this.shotFns.push(fn); }
  /** exposure and anything easing jumps to its target */
  settle() { this.ev = this.evTarget; this.cascades.invalidate(); }

  get time() { return this.t; }

  render(dt: number) {
    if (this.warming) return;
    this.t += dt;
    WALK_ENV.time = this.t;
    const cam = this.camera, leaveOpening = this.enterOpening();
    cam.updateMatrixWorld();
    const p = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    const zone = this.pickZone(p);
    WALK_ENV.evenRoom = zone.name === 'oracle' || zone.name === 'most-holy' ? EVEN_SANCTUARY_IRRADIANCE : 0;
    this.post.bloom.strength = sanctuaryBloom(zone.name);
    if (this.post.gtao || this.post.feet) this.post.setContact(this.lightmapped, WALK_ENV.evenRoom > 0);
    WALK_ENV.sunOff = zone.sunless ? 1 : 0;
    if (zone !== this.zone) {
      this.zone = zone;
      this.post.final.setLook(this.look, zone.fog === false);
      if (!leaveOpening) this.fitFov();
      // interiors: tighter cascades, so a room's sun patches are sharp (tech roadmap §1.3 item 4)
      this.cascades.setSplits(zone.fog === false ? INTERIOR_SPLITS : QUALITY.cascades);
      this.applyProbe();
    }
    // zone EV clamped to +2.5 (tech roadmap §3.5): the eye adapts, but a dark room is never lifted to daylight
    this.evTarget = this.look.ev + Math.min(zone.ev, 2.5);
    const k = this.evTarget > this.ev ? 1 / 0.8 : 1 / 1.2;     // brighter = eye opening (out of a room) is quicker
    this.ev += (this.evTarget - this.ev) * (1 - Math.exp(-dt * k * 2.5));
    if (this.frozenAt !== null) this.ev = this.evTarget;
    this.post.final.material.uniforms.exposure!.value = 2 ** this.ev;
    const fogTarget = zone.fog === false ? 0 : 1;
    this.fogOn += (fogTarget - this.fogOn) * (this.frozenAt !== null ? 1 : 1 - Math.exp(-dt * 3));
    this.fog.density = this.look.fog.density * this.fogOn;
    const dust = roomDust(this.walk, zone.name);
    WALK_ENV.roomHaze = dust ? 1 : 0;
    if (this.wisps) this.wisps.visible = WALK_ENV.roomHaze > 0 && WALK_ENV.hazeScale > 0;
    WALK_ENV.dust = dust ?? (this.look.fog.dust ?? 0) * this.fogOn;   // the low mist/dust layer is outdoor air too: off indoors
    // with the room's own probe as the environment, its light is already the room's: no zone attenuation
    const envTarget = this.activeProbe ? 1 : zone.env ?? 1;
    this.envScale += (envTarget - this.envScale) * (this.frozenAt !== null ? 1 : 1 - Math.exp(-dt * 3));
    this.scene.environmentIntensity = this.baseEnvIntensity * this.envScale;
    const gainTarget = Math.min(64, zone.bake ?? 1);
    WALK_ENV.lmGain += (gainTarget - WALK_ENV.lmGain) * (this.frozenAt !== null ? 1 : 1 - Math.exp(-dt * k * 2.5));
    this.sky.dome.position.copy(p);

    for (const fn of this.frameFns) fn(dt, this.t);

    // the near cascade redraws every frame only while something moving casts inside it
    const near = this.cascades.splits[0]!;
    this.cascades.dynamicNear = this.dynamics.some((o) => o.visible && o.userData.moving !== false
      && o.getWorldPosition(new THREE.Vector3()).distanceTo(p) < near + (o.userData.radius ?? 3));
    const before = this.cascades.passes;
    this.cascades.update(cam, this.shot || this.frozenAt !== null ? 99 : 1);
    let from = Infinity, to = 0;
    for (const o of this.dynamics) { const w = o.userData.walking as { near: number; far: number } | undefined; if (w && o.visible) { from = Math.min(from, w.near); to = Math.max(to, w.far); } }
    if (to > 0) this.cascades.follow(dt, from, to, TIER === 'phone');

    this.renderer.info.reset();
    this.post.final.material.uniforms.frame!.value = this.shot ? 0 : (this.t * 60) % 64;
    this.post.composer.render(dt);
    // Read this frame's bones and resolved scene depth after the final
    // draw, while the shot or opening camera is still in place.
    const feet = this.post.feet;
    if (feet?.update(cam, WALK_ENV.sunDir, !zone.sunless && this.look.sun.on !== false))
      feet.draw(this.renderer, cam);
    leaveOpening?.();
    if (import.meta.env.DEV && this.warmPrograms) {
      for (const program of this.renderer.info.programs ?? []) if (!this.warmPrograms.has(program)) {
        this.warmPrograms.add(program);
        const p = program as unknown as { id?: number; name?: string; cacheKey?: string; diagnostics?: { material?: THREE.Material } };
        const name = p.name || p.diagnostics?.material?.name || p.cacheKey?.split(',')[0] || 'unknown';
        console.info(`walk-late-program ${name} id=${p.id ?? 'unknown'}`);
      }
    }
    this.stats.triangles = this.renderer.info.render.triangles;
    this.stats.calls = this.renderer.info.render.calls;
    this.stats.shadowPasses = this.cascades.passes - before;
    this.stats.dpr = this.dpr;
  }

  // ── the opening screen on a phone ──
  private openTick = 0;
  private opening: { key: string; shot: THREE.PerspectiveCamera; w: number; h: number; top: number } | null = null;
  /** While the opening panel covers the lower part of a phone's screen, draw the walk's first stop framed in the band above it.
   *  Returns the way back to the walker's own camera, which is untouched outside this one frame. */
  private enterOpening(): (() => void) | null {
    if (this.shot || this.frozenAt !== null || !OPENING.frame) return null;
    if (this.openTick++ % 12 === 0) {
      const gate = document.getElementById('gate'), panel = gate?.classList.contains('hidden') || this.width >= 768 ? null : gate?.querySelector('.gate-inner');
      const top = Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--walk-nav')) || 61), bottom = Math.round(panel?.getBoundingClientRect().top ?? 0);
      const h = bottom - top;
      if (!panel || h < 80 || h > this.height * .8) this.opening = null;
      else {
        const key = `${this.width}:${top}:${h}`;
        if (this.opening?.key !== key) this.opening = { key, shot: OPENING.frame(this.width / h), w: this.width, h, top };
      }
    }
    const o = this.opening; if (!o || document.getElementById('gate')!.classList.contains('hidden')) return null;
    const cam = this.camera, position = cam.position.clone(), quaternion = cam.quaternion.clone();
    // the walker carries the camera on a rig: the shot's pose is in the world
    cam.parent?.updateWorldMatrix(true, false);
    const local = new THREE.Matrix4().compose(o.shot.position, o.shot.quaternion, new THREE.Vector3(1, 1, 1));
    if (cam.parent) local.premultiply(cam.parent.matrixWorld.clone().invert());
    local.decompose(cam.position, cam.quaternion, new THREE.Vector3());
    cam.fov = o.shot.fov; cam.aspect = o.w / o.h;
    cam.setViewOffset(o.w, o.h, 0, -o.top, this.width, this.height);
    return () => { cam.position.copy(position); cam.quaternion.copy(quaternion); cam.clearViewOffset(); this.fitFov(); cam.updateMatrixWorld(); };
  }

  // ── size, field of view, dynamic resolution ──
  width = 1; height = 1;
  private sized = '';
  fit() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    this.width = w; this.height = h;
    // Only when the picture's size or ratio has changed. The body is observed, so the tour's controls appearing calls
    // this with the same size; setting it again cleared the canvas and threw away the bloom's targets (bloom is given its
    // own size after the composer's), which were then made afresh in the tour's first frame.
    const size = `${w}x${h}@${this.dpr}`;
    // The canvas is looked at too: a page that borrows the renderer for a still sets it back by its own numbers.
    const canvas = this.renderer.domElement;
    if (size !== this.sized || canvas.width !== Math.floor(w * this.dpr) || canvas.height !== Math.floor(h * this.dpr)) {
      this.sized = size;
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(w, h, false);
      this.post.setSize(w, h, this.dpr);
    }
    this.fitFov();
    for (const fn of this.resizeFns) fn(w, h);
  }

  /** spec §2.10: 50° vertical outdoors / 56° indoors in landscape; in portrait hold the horizontal angle near 44°. */
  fitFov() {
    const cam = this.camera;
    cam.aspect = this.width / this.height;
    const interior = this.zone.fog === false;
    if (cam.aspect >= 1) cam.fov = interior ? 56 : 50;
    else {
      const hfov = THREE.MathUtils.degToRad(interior ? 46 : 44);
      cam.fov = Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / cam.aspect)));
    }
    cam.updateProjectionMatrix();
  }

  private measure(dt: number) {
    if (this.shot || TIER !== 'phone' || dt <= 0) return;
    const f = this.frameTimes;
    f.push(dt * 1000);
    if (f.length > 30) f.shift();
    const mean = f.reduce((a, b) => a + b, 0) / f.length;
    const { min, max } = QUALITY.dpr;
    if (f.length === 30 && mean > 15 && this.dpr > min) {
      this.dpr = Math.max(min, this.dpr - 0.125); f.length = 0; this.fastFrames = 0; this.fit();
    } else if (dt * 1000 < 11) {
      if (++this.fastFrames >= 120 && this.dpr < max) { this.dpr = Math.min(max, this.dpr + 0.125); this.fastFrames = 0; this.fit(); }
    } else this.fastFrames = 0;
  }
}

export function createStage(opts: StageOptions) { return new Stage(opts); }
