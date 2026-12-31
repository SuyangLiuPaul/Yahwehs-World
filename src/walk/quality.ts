// Rendering caps by device class, shared by the walks (2026-11-22; tiers per the walks spec §2.11).
//
// The class is read once, at load: a walk's render targets and shadow maps are sized when it starts. A phone is a touch
// screen whose short side is under 768 CSS px; a tablet is any other coarse-pointer screen; everything else is desktop.
// `?tier=phone|tablet|desktop` forces it (the review captures, spec §6, force the phone tier on a desktop browser).
//
// Walks that have not moved to the shared stage (src/walk/render/stage.ts) read the old three fields — pixelRatio,
// composerRatio, shadow — which keep their old values.
export type Tier = 'phone' | 'tablet' | 'desktop';

const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
const shortSide = typeof screen !== 'undefined' ? Math.min(screen.width, screen.height) : 1024;
const forced = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('tier') : null;
export const TIER: Tier = forced === 'phone' || forced === 'tablet' || forced === 'desktop'
  ? forced : coarse && shortSide < 768 ? 'phone' : coarse ? 'tablet' : 'desktop';
export const PHONE = TIER === 'phone';

const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
export const QUALITY = {
  /** the canvas's pixel ratio (walks not on the stage) */
  pixelRatio: Math.min(dpr, PHONE ? 1.5 : 2),
  /** the effect passes' pixel ratio (EffectComposer; walks not on the stage) */
  composerRatio: Math.min(dpr, PHONE ? 1.25 : 1.5),
  /** the sun's shadow map, px square (walks not on the stage) */
  shadow: PHONE ? 2048 : 4096,

  // ── the shared stage (spec §2.11) ──
  tier: TIER,
  /** shadow cascades and their size; far split of each cascade in metres */
  cascades: PHONE ? [16, 90] : [18, 75, 320],
  /** the split set inside a room (zones with fog:false): the same count, far closer, so patches have crisp edges */
  cascadesInterior: PHONE ? [9, 48] : [8, 30, 120],
  shadowSize: PHONE ? 1024 : 2048,
  /** contact AO pass on top of the bake */
  gtao: !PHONE,
  /** bloom target scale relative to the canvas */
  bloomScale: PHONE ? 0.25 : 0.5,
  /** canvas pixel ratio: fixed on desktop/tablet, dynamic on phone */
  dpr: PHONE ? { min: 1.25, max: Math.min(2, Math.max(1.25, dpr)), start: Math.min(1.75, Math.max(1.25, dpr)) }
    : TIER === 'tablet' ? { min: Math.min(1.5, dpr), max: Math.min(dpr, 2), start: Math.min(dpr, 2) }
    : { min: Math.min(dpr, 2), max: Math.min(dpr, 2), start: Math.min(dpr, 2) },
  maxPointLights: PHONE ? 2 : 4,
  groundCoverRadius: PHONE ? 20 : 35,
  /** the phone loads each bake atlas at half its edge (the bake ships both) */
  lightmapHalf: PHONE,
  /** particle caps for the shared mote system */
  motes: PHONE ? 400 : 1200,
  /** sky cube used for the lighting copy, px per face */
  envSize: PHONE ? 64 : 128,
};

// Walk contact tuning in metres, except for the near sun filter (shadow texels).
// Keep all five walks on the same settings during a capture sweep.
export const CONTACT = {
  screen: !PHONE,
  radius: 0.26, thickness: 0.085, exponent: 2, samples: 6, far: 24,
  baked: 0.32, unbaked: 0.52, filterStep: 0.065,
  // One draw after grading. Opacity here is in display space.
  // At the settled portrait ark-09 camera the far family stands 18.2 m away.
  feet: true, capacity: 768, reach: 22, animalReach: PHONE ? 15 : 18, height: 0.14,
  sole: 0.30, body: 0.095, stretch: 0.24, soleWidth: 0.105, hoofWidth: 0.10,
  self: 0.23,
  nearRadius: PHONE ? 1.5 : 1.8,
};
