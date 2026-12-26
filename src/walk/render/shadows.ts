// Cascaded, cached sun shadows (walks spec §2.2).
//
// The sun is cascade 0: the one DirectionalLight that carries the light. Cascades 1… are shadow-only lights of
// intensity 0; the shader (chunks.ts) takes each fragment's shadow from the first cascade whose box contains it.
//
// Each cascade's box is a square of half-size = its far split, centred on the CAMERA (not on the frustum slice), so it
// does not change when the camera turns: turning is free, and a cascade re-renders only when the camera has walked
// far enough from where it was last drawn (near 0.5 m, then 3 m, far 6 m) or a moving caster is inside the near one.
// Box origins snap to the texel grid in light space, so edges do not crawl as the camera moves. Most frames draw no
// shadow pass at all.
//
// Depth range and bias are in METRES (tech roadmap §1.3): each cascade's near/far is fitted to the scene's bounds
// inside its footprint (60–150 m instead of ~1 000 m), and the bias is half a texel plus 4 mm of that range, so the
// contact edge is kept (the old normalised bias was 0.1–0.5 m of real offset: peter-panning, lit lines at wall feet).
// Interiors swap to a tighter split set (setSplits) so a room's sun patches get 1.6–6 cm texels on a phone.
import * as THREE from 'three';

export class Cascades {
  readonly lights: THREE.DirectionalLight[] = [];
  readonly group = new THREE.Group();
  private centres: (THREE.Vector3 | null)[] = [];
  private thresholds: number[] = [];
  /** world bounds of everything that casts or receives (set once the scene is built) */
  bounds: THREE.Box3 | null = null;
  splits: number[];
  private readonly dir = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private readonly inv = new THREE.Matrix4();
  dynamicNear = false;
  /** rendered shadow passes since the last read (for the perf counters) */
  passes = 0;

  constructor(splits: number[], readonly size: number, sunDir: THREE.Vector3, readonly margin = 400) {
    this.splits = [...splits];
    this.group.name = 'Sun and shadow cascades';
    this.thresholds = splits.map((_, i) => (i === 0 ? 0.5 : i === splits.length - 1 ? 6 : 3));
    splits.forEach((far, i) => {
      const l = new THREE.DirectionalLight(0xffffff, 0);
      l.name = i === 0 ? 'Sun' : `Sun shadow cascade ${i}`;
      l.castShadow = true;
      l.shadow.mapSize.setScalar(size);
      l.shadow.autoUpdate = false;
      l.shadow.needsUpdate = true;
      l.shadow.radius = i === 0 ? 1.5 : 1.0;
      const cam = l.shadow.camera as THREE.OrthographicCamera;
      cam.near = 0.5; cam.far = far * 2 + margin * 2;
      this.group.add(l, l.target);
      this.lights.push(l);
      this.fit(i, far, cam.far - cam.near);
      this.centres.push(null);
    });
    this.setSun(sunDir);
  }

  get sun() { return this.lights[0]!; }

  /** ortho box, bias (metres → normalised over `range`) and normal bias for cascade i */
  private fit(i: number, far: number, range: number) {
    const l = this.lights[i]!;
    const cam = l.shadow.camera as THREE.OrthographicCamera;
    cam.left = -far; cam.right = far; cam.top = far; cam.bottom = -far;
    cam.updateProjectionMatrix();
    const texel = (2 * far) / this.size;
    l.shadow.bias = -(0.5 * texel + 0.004) / Math.max(range, 1);
    l.shadow.normalBias = Math.min(texel * 1.25, [0.05, 0.12, 0.25][i] ?? 0.25);
  }

  /** Swap the split set (interiors use a tighter one); keeps the cascade count. */
  setSplits(splits: number[]) {
    if (splits.length !== this.lights.length || splits.every((v, i) => v === this.splits[i])) return;
    this.splits = [...splits];
    this.thresholds = splits.map((_, i) => (i === 0 ? 0.5 : i === splits.length - 1 ? 6 : 3));
    this.invalidate();
  }

  setSun(dir: THREE.Vector3) {
    this.dir.copy(dir).normalize();
    // light-space basis: z along the light, x/y across it
    const z = this.dir.clone();
    const x = new THREE.Vector3(0, 1, 0).cross(z);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    const y = z.clone().cross(x).normalize();
    this.basis.makeBasis(x, y, z);
    this.inv.copy(this.basis).invert();
    this.invalidate();
  }

  invalidate() { this.centres.fill(null); }

  /** `maxPerFrame`: after an invalidate, redraw at most this many cascades in one frame, far first (tech roadmap §7.4:
   *  a state switch re-rendered every cascade in one frame). Review shots pass a large number. */
  update(camera: THREE.Camera, maxPerFrame = 99) {
    const p = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    let budget = maxPerFrame;
    for (let i = this.splits.length - 1; i >= 0; i--) {
      const far = this.splits[i]!;
      if (budget <= 0) break;
      const l = this.lights[i]!;
      const texel = (2 * far) / this.size;
      // snap in light space
      const q = p.clone().applyMatrix4(this.inv);
      q.x = Math.round(q.x / texel) * texel;
      q.y = Math.round(q.y / texel) * texel;
      const c = q.applyMatrix4(this.basis);
      const prev = this.centres[i];
      const due = !prev || prev.distanceTo(c) > this.thresholds[i]! || (i === 0 && this.dynamicNear);
      if (!due) continue;
      this.centres[i] = c.clone();
      l.target.position.copy(c);
      // fit the depth range to what is actually there inside this footprint (± 2 m)
      let tMax = far + this.margin, tMin = -(far + this.margin);
      if (this.bounds && !this.bounds.isEmpty()) {
        const b = this.bounds, m = far * 1.5 + 10;
        const x0 = Math.max(b.min.x, c.x - m), x1 = Math.min(b.max.x, c.x + m), z0 = Math.max(b.min.z, c.z - m), z1 = Math.min(b.max.z, c.z + m);
        if (x0 < x1 && z0 < z1) {
          tMax = -Infinity; tMin = Infinity;
          for (let k = 0; k < 8; k++) {
            const t = (((k & 1) ? x1 : x0) - c.x) * this.dir.x + (((k & 2) ? b.max.y : b.min.y) - c.y) * this.dir.y + (((k & 4) ? z1 : z0) - c.z) * this.dir.z;
            tMax = Math.max(tMax, t); tMin = Math.min(tMin, t);
          }
          tMax += 2; tMin -= 2;
        }
      }
      l.position.copy(c).addScaledVector(this.dir, tMax);
      const cam = l.shadow.camera as THREE.OrthographicCamera;
      cam.near = 0.05; cam.far = tMax - tMin + 0.05;
      this.fit(i, far, cam.far - cam.near);
      l.target.updateMatrixWorld();
      l.updateMatrixWorld();
      l.shadow.needsUpdate = true;
      this.passes++;
      budget--;
    }
  }
}
