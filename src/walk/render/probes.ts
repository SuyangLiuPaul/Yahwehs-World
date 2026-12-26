import { EVEN_SANCTUARY_IRRADIANCE } from './illumination.ts';
// Room probes (roadmap 2026-11-23 §3.3; spec §2.1 "interior reflections"): one small HDR cube per enclosed room,
// captured once at load after the bake is on, prefiltered, and used as the scene's environment while the camera is in
// that room. Reflections are box-projected to the room's bounds (chunks.ts), so gold in the cedar hall reflects cedar
// and the window light where they really are, not the open sky; everything the bake does not cover — the 500 shields,
// the lions, the figures — takes the room's own diffuse light through the same map. Captured twice (capture, apply,
// capture again) so gold sees lit gold.
import * as THREE from 'three';
import { yieldToUI } from '../yield.ts';
import type { Stage } from './stage.ts';
import { WALK_ENV } from './chunks.ts';
import type { RoomGold } from './room-gold.ts';

export interface ProbeSpec {
  name: string;
  /** zone this probe serves (the stage swaps it in when that zone is current) */
  zone: string;
  /** capture point, world metres */
  position: THREE.Vector3;
  /** the room's bounds, world metres (box projection) */
  box: THREE.Box3;
  /** how far the room's reflected and unbaked light is taken to a warm white (the eye's adaptation to the room's own
   *  colour): 0.85 in a red cedar hall, less in a lamplit gold room whose warmth is the point. Default 0.85. */
  neutral?: number;
  /** what the room's surfaces give back to its gold (room-gold.ts); unset fields take ROOM_GOLD_DEFAULT */
  gold?: Partial<RoomGold>;
}

export interface Probe extends ProbeSpec { env: THREE.Texture }

export async function captureProbes(stage: Stage, specs: ProbeSpec[], size = stage.tier === 'phone' ? 64 : 128): Promise<Probe[]> {
  const { renderer, scene } = stage;
  const loading = typeof document !== 'undefined' && !!document.getElementById('loading') && !document.getElementById('loading')!.classList.contains('done');
  const hidden: THREE.Object3D[] = [];
  for (const d of stage.dynamics) if (d.visible) { d.visible = false; hidden.push(d); }
  const prevEnv = scene.environment, prevInt = scene.environmentIntensity;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const out: Probe[] = [];
  const gain = WALK_ENV.lmGain, evenRoom = WALK_ENV.evenRoom, sunOff = WALK_ENV.sunOff;
  const probeState = { on: WALK_ENV.probeOn, min: WALK_ENV.probeMin.clone(), max: WALK_ENV.probeMax.clone(), pos: WALK_ENV.probePos.clone(), neutral: WALK_ENV.probeDesat };
  // metals are seen in a probe as their own colour under the bake, not as mirrors of the previous environment: gold
  // walls mirroring the open sky made the probe olive, and gold reflecting that probe read green (tabernacle s11)
  const metals: [THREE.MeshStandardMaterial, number][] = [];
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if ((o as THREE.Mesh).isMesh && m && !Array.isArray(m) && m.isMeshStandardMaterial && m.metalness > 0.5 && !metals.some(([x]) => x === m)) metals.push([m, m.metalness]);
  });
  metals.forEach(([m]) => { m.metalness = 0; });
  // the live lamp points (no shadows: they exist for the moving highlights) are off for the capture; the bake carries
  // the lamps' light, and a point that shines through the veil lit streaks in the Most Holy Place's probe
  const points: [THREE.PointLight, number][] = [];
  scene.traverse((o) => { const l = o as THREE.PointLight; if (l.isPointLight && l.intensity > 0) points.push([l, l.intensity]); });
  points.forEach(([l]) => { l.intensity = 0; });
  const allocated = new Set<THREE.WebGLRenderTarget>();
  try {
    for (const spec of specs) {
      let filtered: THREE.WebGLRenderTarget | null = null;
      // the room as the eye there sees it: its zone's baked-light gain (the stage eases WALK_ENV.lmGain to it per frame)
      WALK_ENV.probeOn = 1; WALK_ENV.probeMin.copy(spec.box.min); WALK_ENV.probeMax.copy(spec.box.max); WALK_ENV.probePos.copy(spec.position);
      WALK_ENV.evenRoom = spec.zone === 'oracle' || spec.zone === 'most-holy' ? EVEN_SANCTUARY_IRRADIANCE : 0;
      WALK_ENV.sunOff = stage.zones.find(z=>z.name===spec.zone)?.sunless ? 1 : 0;
      WALK_ENV.probeDesat = spec.neutral ?? .85;
      WALK_ENV.lmGain = Math.min(64, stage.zones.find((z) => z.name === spec.zone)?.bake ?? 1);
      for (let pass = 0; pass < 2; pass++) {
        const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
        const cam = new THREE.CubeCamera(0.1, 400, target);
        cam.position.copy(spec.position);
        scene.add(cam);
        try {
          // WebKit links each program at its first draw: link this capture's programs in pieces first (stage.ts).
          if (loading && !renderer.extensions.has('KHR_parallel_shader_compile')) {
            cam.updateMatrixWorld(true);
            await stage.compileInPieces(cam.children[0] as THREE.Camera, target);
          }
          cam.update(renderer, scene);
          if (loading) await yieldToUI(); // six faces drawn; the PMREM filter is the next piece
          const next = pmrem.fromCubemap(target.texture);
          allocated.add(next);
          if (filtered) { allocated.delete(filtered); filtered.dispose(); }
          filtered = next;
        } finally {
          scene.remove(cam);
          target.dispose();
        }
        // the second pass sees the room lit by its own first capture
        scene.environment = filtered.texture; scene.environmentIntensity = 1;
        // Behind the loading screen no frame is drawn (the walks' loops wait for the handover), so the capture's temporary
        // state can stand across a yield; after it, a frame could show it, and the capture runs in one piece.
        if (loading) await yieldToUI();
      }
      out.push({ ...spec, env: filtered!.texture });
      scene.environment = prevEnv; scene.environmentIntensity = prevInt;
    }
    return out;
  } catch (error) {
    for (const target of allocated) target.dispose();
    throw error;
  } finally {
    scene.environment = prevEnv; scene.environmentIntensity = prevInt;
    WALK_ENV.lmGain = gain; WALK_ENV.evenRoom = evenRoom; WALK_ENV.sunOff = sunOff;
    WALK_ENV.probeOn = probeState.on; WALK_ENV.probeMin.copy(probeState.min); WALK_ENV.probeMax.copy(probeState.max); WALK_ENV.probePos.copy(probeState.pos); WALK_ENV.probeDesat = probeState.neutral;
    metals.forEach(([m, v]) => { m.metalness = v; });
    points.forEach(([l, v]) => { l.intensity = v; });
    pmrem.dispose();
    for (const d of hidden) d.visible = true;
  }
}
