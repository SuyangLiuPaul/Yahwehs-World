import * as THREE from 'three';
import { applyStatic } from '../locale.ts';
import type { Walker } from './controls.ts';

// A headset walk of the tabernacle: SPIKE (duet/webxr-spike), not a release.
//
// Loaded only where `navigator.xr` exists (see main.ts), and it changes the
// page only where the browser also says an immersive VR session is possible.
// Everywhere else — every phone, tablet and desktop browser without a headset
// runtime — this file is never fetched and the page is exactly what it was.
//
// Scale: the tabernacle is built in metres (CUBIT = 0.445 m, the court is
// 100 × 50 cubits = 44.5 × 22.25 m), and a WebXR 'local-floor' space is in
// metres with y = 0 on the real floor. So the scene needs no scale factor:
// the rig stands on the walker's feet and the headset supplies the eye height
// of the person wearing it, instead of the 2D walk's assumed 1.65 m.
//
// Locomotion: left thumbstick walks in the direction the head faces, through
// the Walker's own collision, steps and gravity (Walker.drive), so walls and
// the court hangings stop a headset exactly as they stop a keyboard. Right
// thumbstick snap-turns 30°; snap rather than smooth, because smooth yaw is
// the motion people get sick from first. Squeezing the left grip runs.
//
// The 2D page renders through an EffectComposer (GTAO). Post-processing does
// not run inside an XR frame in three.js, so in the headset the scene is
// drawn with renderer.render directly: no ambient occlusion, everything else
// (sun shadows baked once, fog, environment light, interior probe) the same.

const SNAP = Math.PI / 6;
const DEAD = 0.2;

export interface XRWalk {
  /** True while the headset owns the frame. */
  readonly presenting: boolean;
  /** One headset frame: input and movement. The caller renders. */
  update(dt: number): void;
}

export async function installXR(opts: {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  scene: THREE.Scene;
  walker: Walker;
  /** Called on entering the headset: stop the tour, take the gate down. */
  onEnter(): void;
  /** Called after leaving it: restore the 2D view at the walker's place. */
  onExit(): void;
}): Promise<XRWalk | null> {
  const found = navigator.xr;
  if (!found) return null;
  const xr: XRSystem = found;
  let ok = false;
  try { ok = await xr.isSessionSupported('immersive-vr'); } catch { ok = false; }
  if (!ok) return null;

  const { renderer, camera, scene, walker } = opts;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  // The 2D canvas runs at up to 2× device pixels; a headset's own default
  // framebuffer is already sized to its panels. 1.0 is the runtime's
  // recommended resolution; raise it only when the frame budget allows.
  renderer.xr.setFramebufferScaleFactor(1.0);

  // The player rig: on the floor, under the walker's feet. The headset pose is
  // applied to the camera relative to this parent.
  const rig = new THREE.Group();
  rig.name = 'xr-rig';
  scene.add(rig);

  let session: XRSession | null = null;
  let turned = false;            // right stick must return to centre between snaps
  const head = new THREE.Vector3();
  const headQ = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  function placeRig() {
    rig.position.set(walker.position.x, walker.feetY, walker.position.z);
  }

  async function enter() {
    if (session) return;
    try {
      session = await xr.requestSession('immersive-vr', {
        requiredFeatures: ['local-floor'],
        optionalFeatures: ['bounded-floor', 'hand-tracking'],
      });
    } catch (e) {
      console.warn('[xr] session refused', e);
      session = null;
      return;
    }
    opts.onEnter();
    // Take the camera off the walker's eye (which is 1.65 m up) and stand it
    // on the floor rig: the headset adds the wearer's real eye height.
    rig.rotation.set(0, walker.yaw.rotation.y, 0);
    placeRig();
    walker.pitch.remove(camera);
    rig.add(camera);
    camera.position.set(0, 0, 0);
    camera.quaternion.identity();
    session.addEventListener('end', leave);
    await renderer.xr.setSession(session);
  }

  function leave() {
    if (!session) return;
    session = null;
    // Face the 2D view the way the head was facing, standing where the body is.
    camera.getWorldQuaternion(headQ);
    euler.setFromQuaternion(headQ);
    rig.remove(camera);
    walker.pitch.add(camera);
    camera.position.set(0, 0, 0);
    camera.quaternion.identity();
    walker.moveTo(walker.position.x, walker.position.z, euler.y);
    opts.onExit();
  }

  // The button. Same look as the gate's own buttons (style.css), created only
  // here so a browser without a headset never has it in its DOM.
  const go = document.querySelector('.gate-go');
  const enterBtn = document.getElementById('enter');
  if (go) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'enter-vr';
    b.innerHTML = '<span data-en="Walk it in VR" data-zh="戴上头显走">Walk it in VR</span>';
    b.addEventListener('click', () => { void enter(); });
    if (enterBtn && enterBtn.parentNode === go) enterBtn.after(b); else go.append(b);
    applyStatic(b);
  }

  function axes(source: XRInputSource): readonly number[] {
    // xr-standard mapping: thumbstick is axes 2 (x) and 3 (y).
    const a = source.gamepad?.axes ?? [];
    return a.length >= 4 ? [a[2] ?? 0, a[3] ?? 0] : [a[0] ?? 0, a[1] ?? 0];
  }
  const dz = (v: number) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

  return {
    get presenting() { return renderer.xr.isPresenting; },
    update(dt: number) {
      const s = renderer.xr.getSession();
      if (!s) return;
      let fwd = 0, side = 0, turn = 0, run = false;
      for (const src of s.inputSources) {
        if (!src.gamepad) continue;
        const [x, y] = axes(src).map(dz) as [number, number];
        if (src.handedness === 'right') turn = x;
        else { side = x; fwd = -y; run = src.gamepad.buttons[1]?.pressed ?? false; }
      }
      // Snap turn about the head, not the rig origin, so the world turns
      // around the wearer rather than swinging them sideways.
      if (Math.abs(turn) > 0.6 && !turned) {
        turned = true;
        const xrCam = renderer.xr.getCamera();
        xrCam.getWorldPosition(head);
        const angle = -Math.sign(turn) * SNAP;
        rig.rotation.y += angle;
        const off = head.clone().sub(rig.position).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
        const shift = head.clone().sub(rig.position.clone().add(off));
        walker.position.x += shift.x;
        walker.position.z += shift.z;
      } else if (Math.abs(turn) < 0.3) turned = false;

      // Walk the way the head faces.
      renderer.xr.getCamera().getWorldQuaternion(headQ);
      euler.setFromQuaternion(headQ);
      walker.drive(dt, fwd, side, euler.y, run);
      placeRig();
    },
  };
}
