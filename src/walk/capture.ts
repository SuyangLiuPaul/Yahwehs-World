// Capture mode for the five walks: a full-bleed render of one stop, for the App Store screenshots
// (scripts/store-shots.mjs; owner's ruling 2026-11-25, Fable's review §4.1).
//
//   /temple.html?capture=1&stop=6                     the stop's own settled view
//   /temple.html?capture=1&stop=6&cam=-2,-12,1.4,-3,-7.2,3&fov=60
//                                                     the same stop, camera moved for a device's aspect
//
// `stop` is the stop's index (0-based, as #tour-stop's values). `cam` is x,z,y,atX,atZ,atY in cubits, the fields of a
// Stop (src/walk/tour.ts); an empty field keeps the stop's own. `fov` is the vertical field of view in degrees.
//
// What it does: hides every piece of chrome (the control panel and caption, the drag / WASD hint, the on-picture title
// card, the intro card, the site's bars), shows the stop as inspectStop does, and holds it there: the tour stays paused
// and every key, pointer, wheel and touch is swallowed, so nothing moves the camera. When the view has had 30 frames
// to settle, <body data-capture="settled">.
//
// It is never on by default and nothing in the interface links to it: only a URL carrying capture=1 turns it on.
import { acrossScreen } from './compass.ts';
import * as THREE from 'three';
import type { Stop, Tour } from './tour.ts';

const params = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(); } })();
export const CAPTURE = params.get('capture') === '1';

export function incensePhase(elapsed: number, query=CAPTURE ? params : undefined) {
  const phase=query?.get('wisp');
  if (phase == null || phase.trim()==='') return elapsed;
  const t=Number(phase);
  if (!Number.isFinite(t)) throw Error('capture: invalid incense phase');
  return t;
}

const CSS = `
html.walk-capture #hud, html.walk-capture #tour-bar, html.walk-capture #walk-card, html.walk-capture #walk-prompt,
html.walk-capture #walk-sound, html.walk-capture #stick, html.walk-capture #gate, html.walk-capture #tally,
html.walk-capture #plan, html.walk-capture #measures-panel, html.walk-capture #assumptions, html.walk-capture .sitenav,
html.walk-capture .tabbar, html.walk-capture .gx-toast, html.walk-capture .yr-toast { display: none !important; }
html.walk-capture #stage { cursor: default; }
`;

function activateCaptureMode() {
  document.documentElement.classList.add('walk-capture');
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  // Swallow input before the walk's own listeners (capture phase, on window) so the held view cannot be moved.
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'mousedown', 'mousemove', 'wheel', 'touchstart', 'touchmove', 'click', 'dblclick', 'contextmenu']) {
    addEventListener(type, (e) => { if (e.isTrusted) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true, passive: false });
  }
}

/** Debug ID pass (round 6 B5 K5): every modelled cherub flat white (the left one in the frame 200, the right one 255) and everything
 *  else black and unlit, so a capture's figure mask can be checked against what the page really drew (scripts/walk-mask-iou.py).
 *  The scene cannot be restored: it is for one extra screenshot beside the capture, then the page is closed. Returns the figure count. */
export function idPass(scene: THREE.Object3D, camera: THREE.Camera): number {
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const figures: THREE.Mesh[] = [];
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  const ids = [200, 255].map(v => new THREE.MeshBasicMaterial({ color: new THREE.Color(v / 255, v / 255, v / 255), toneMapped: false }));
  scene.traverse(o => { if ((o as THREE.Mesh).isMesh && o.userData.cherub) figures.push(o as THREE.Mesh); });
  const x = (o: THREE.Object3D) => acrossScreen(o.getWorldPosition(new THREE.Vector3()).project(camera as THREE.PerspectiveCamera).x);
  figures.sort((a, b) => x(a) - x(b));
  scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      const i = figures.indexOf(m);
      const side = (Array.isArray(m.material) ? m.material[0] : m.material)?.side ?? THREE.FrontSide;
      const base = i < 0 ? black : ids[Math.min(i, 1)]!;
      m.material = side === base.side ? base : Object.assign(base.clone(), { side });
    } else if ((o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite || (o as THREE.Line).isLine) o.visible = false;
  });
  (scene as THREE.Scene).background = null;
  (scene as THREE.Scene).fog = null;
  return figures.length;
}

const num = (s: string | undefined) => (s === undefined || s.trim() === '' ? undefined : Number(s));

/** The stop as the URL asks for it: the tour's own, with any `cam` field replaced. */
export function captureStop(stop: Stop, cam: string | null): Stop {
  if (!cam) return stop;
  const [x, z, y, atX, atZ, atY] = cam.split(',').map(num);
  if ([x, z, y, atX, atZ, atY].some((v) => v !== undefined && !Number.isFinite(v))) throw new Error(`capture: bad cam ${cam}`);
  return {
    ...stop, x: x ?? stop.x, z: z ?? stop.z, y: y ?? stop.y,
    at: { x: atX ?? stop.at.x, z: atZ ?? stop.at.z }, atY: atY ?? stop.atY,
  };
}

/** Called once by each walk's page with its own tour, camera, walker and stop handler. Does nothing without capture=1. */
export function installCapture(o: {
  tour: Tour; stops: readonly Stop[]; camera: THREE.PerspectiveCamera;
  walker: { setPose(p: { x: number; z: number; y?: number; yaw: number; pitch: number }): void };
  inspectStop(index: number): void;
  setZone?(zone: string): void;
  scene?: THREE.Object3D;
}): void {
  if (!CAPTURE) return;
  const index = Number(params.get('stop'));
  if (!Number.isInteger(index) || index < 0 || index >= o.stops.length) { document.body.dataset.capture = 'bad-stop'; return; }
  let stop: Stop;
  try { stop = captureStop(o.stops[index]!, params.get('cam')); }
  catch { document.body.dataset.capture = 'bad-camera'; return; }
  const fov = num(params.get('fov') ?? undefined);
  if (fov !== undefined && !(fov > 0 && fov < 180)) { document.body.dataset.capture = 'bad-fov'; return; }
  const yaw = num(params.get('yaw') ?? undefined) ?? 0;
  if (!Number.isFinite(yaw)) { document.body.dataset.capture = 'bad-yaw'; return; }
  activateCaptureMode();
  const loading = document.getElementById('loading');
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    o.inspectStop(index);
    o.tour.handheld = false;
    o.tour.drift = 0;
    const zone=params.get('zone');
    if (zone) o.setZone?.(zone);
    const settled=o.tour.poseOf(stop), angle=fov ?? o.camera.fov;
    const pose=params.get('midpoint')==='1' ? o.tour.pathMidpoint(index) : {...settled};
    pose.yaw+=yaw*Math.PI/180;
    o.tour.hold(stop,pose);
    const hold = () => {
      o.walker.setPose(pose);
      if (Number.isFinite(angle) && o.camera.fov !== angle) { o.camera.fov = angle; o.camera.updateProjectionMatrix(); }
    };
    hold();
    // Re-assert the pose every frame for as long as the page lives. It used to stop after 30 frames, and on the phone tier the
    // frame-time governor (stage.ts, `measure`, which a capture without shot=1 does not switch off) then called fit() mid-shot:
    // fitFov() put the generic portrait field of view (78 degrees) over the stop's own (96 at temple 10), so the page drew about 0.73 of the
    // scale the mask script computed (round 6 B5 K5; tan 39 / tan 48 = 0.729).
    const tick = () => { hold(); if (++n === 30) document.body.dataset.capture = 'settled'; requestAnimationFrame(tick); };
    let n = 0;
    requestAnimationFrame(tick);
    if (params.get('idpass') === '1' && o.scene) (window as unknown as Record<string, unknown>).__idPass = () => idPass(o.scene!, o.camera);
  };
  if (!loading || loading.classList.contains('done')) show();
  else new MutationObserver((_, mo) => { if (loading.classList.contains('done')) { mo.disconnect(); show(); } }).observe(loading, { attributes: true, attributeFilter: ['class'] });
}
