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
//
// Lean casters (the phone tier; lean()). A shadow pass draws depth only, so what casts need not be what is seen: a mesh
// may name a simpler shape to cast with (castWith), a shape may exist for the shadow passes alone (castOnly), and in
// each cascade a caster under SMALL texels across is left out, since a filtered shadow map cannot hold it.
import * as THREE from 'three';
import { CONTACT } from '../quality.ts';

/** a caster narrower than this many texels of a cascade is not drawn into that cascade */
export const SMALL = 2.5;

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

  readonly size: number;
  readonly margin: number;

  constructor(splits: number[], size: number, sunDir: THREE.Vector3, margin = 400) {
    this.size = size; this.margin = margin;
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
      l.shadow.radius = i === 0 ? CONTACT.nearRadius : 1.0;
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

  private readonly stands = new Map<THREE.Mesh, THREE.BufferGeometry>();
  private readonly only = new Map<THREE.Object3D, { cascade: number; fit: (inside: THREE.Frustum, least: number) => void } | null>();
  /** `mesh` casts with `shape` (same local space; an InstancedMesh keeps its instances, a SkinnedMesh its skin attributes). */
  castWith(mesh: THREE.Mesh, shape: THREE.BufferGeometry) { this.stands.set(mesh, shape); }
  /** `o` is drawn into the shadow maps and never into the picture; with `cascade`, into that one alone, after `fit` has set it
   *  to what is inside and no narrower than `least` metres (nothing else tests it for size). */
  castOnly(o: THREE.Object3D, cascade?: number, fit: (inside: THREE.Frustum, least: number) => void = () => {}) { o.visible = false; this.only.set(o, cascade === undefined ? null : { cascade, fit }); }

  /** The stage's warm-up shows and hides objects itself: while this is set, what is hidden stays hidden. */
  asShown = false;

  /** Lean casters from now on. Everything set for the shadow passes is put back before three draws the picture, so nothing
   *  else (probes, warm-up, captures) sees it. */
  lean(renderer: THREE.WebGLRenderer) {
    const map = renderer.shadowMap as unknown as { render: (l: THREE.DirectionalLight[], s: THREE.Scene, c: THREE.Camera) => void };
    const draw = map.render, sphere = new THREE.Sphere();
    let casters: { mesh: THREE.Mesh; size: number }[] = [];
    this.lights.forEach((l, i) => {
      const own = l.shadow.updateMatrices;
      // three calls this once per light, just before it draws that light's casters
      l.shadow.updateMatrices = (light) => {
        own.call(l.shadow, light);
        const cam = l.shadow.camera as THREE.OrthographicCamera, least = SMALL * (cam.right - cam.left) / this.size;
        for (const c of casters) c.mesh.castShadow = c.size >= least;
        for (const [o, one] of this.only) if (one && o.parent && !this.asShown) { o.visible = one.cascade === i; if (o.visible) one.fit(l.shadow.getFrustum(), least); }
      };
    });
    map.render = (lights, scene, camera) => {
      if (!lights.some((l) => l.shadow && (l.shadow.autoUpdate || l.shadow.needsUpdate))) return draw.call(map, lights, scene, camera);
      const shapes: [THREE.Mesh, THREE.BufferGeometry][] = [], shown: THREE.Object3D[] = [];
      if (!this.asShown) for (const [o] of this.only) if (o.parent && !o.visible) { o.visible = true; shown.push(o); }
      for (const [mesh, shape] of this.stands) if (mesh.parent) { shapes.push([mesh, mesh.geometry]); mesh.geometry = shape; }
      casters = [];
      scene.traverseVisible((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !mesh.castShadow || this.only.get(mesh)) return;
        const g = mesh.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        // one instance's own size; a skinned figure's bind sphere is in bone units, so it always casts
        const skinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh;
        casters.push({ mesh, size: skinned ? Infinity : 2 * sphere.copy(g.boundingSphere!).applyMatrix4(mesh.matrixWorld).radius * instanceScale(mesh) });
      });
      try { draw.call(map, lights, scene, camera); } finally {
        for (const c of casters) c.mesh.castShadow = true;
        for (const [mesh, own] of shapes) mesh.geometry = own;
        for (const o of shown) o.visible = false;
        casters = [];
      }
    };
  }

  private readonly waited: number[] = [];
  /** People of a crowd walk `near` to `far` metres from the eye: the bands they are in are drawn again as they go, the far ones less often (their squares are
   *  wider than a step). Without it a band is redrawn only when the camera moves, and a walker leaves his shadow standing. `lean`: a phone, which draws them less often still. */
  follow(dt: number, near: number, far: number, lean = false) {
    this.lights.forEach((l, i) => {
      const w = this.waited[i] = (this.waited[i] ?? 0) + dt, wait = [0.03, 0.10, 0.5][Math.min(i, 2)]! * (lean ? [2.5, 6, 6][Math.min(i, 2)]! : 1);
      if (w < wait || l.shadow.needsUpdate || near > this.splits[i]! || far < (this.splits[i - 1] ?? 0)) return;
      l.shadow.needsUpdate = true; this.waited[i] = 0; this.passes++;
    });
  }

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

const scales = new WeakMap<THREE.InstancedMesh, number>();
/** the largest instance's scale (1 for a plain mesh); instances that move keep their size */
function instanceScale(mesh: THREE.Mesh) {
  const inst = mesh as THREE.InstancedMesh;
  // a mesh that holds nobody yet (the crowd's levels while the warm-up shows them) has no size to remember
  if (!inst.isInstancedMesh || !inst.count) return 1;
  let k = scales.get(inst);
  if (k === undefined) {
    const m = new THREE.Matrix4(); k = 0;
    for (let i = 0; i < inst.count; i++) { inst.getMatrixAt(i, m); k = Math.max(k, m.getMaxScaleOnAxis()); }
    scales.set(inst, k);
  }
  return k;
}

// Find soles in the actual rest mesh. The lite figures face along X, the
// snapshot rigs along Z. A camel's front feet can straddle local z=0, so
// split at the midpoint of the *low* vertices, not the mesh origin.
interface Footprint {
  feet: THREE.Vector3[];
  alongX: boolean;
  height: number;
}
const soles = new WeakMap<THREE.BufferGeometry, Footprint>();
// Toe length alone misclassifies the long-toed birds and the giraffe.
const twoFeet = new Set(('eagle ostrich emu hornbill pigeon turtledove quail partridge hen rooster duck goose pheasant '
  + 'hornedowl toucan macaw crane barnowl flamingo hawk stork osprey heron pelican vulture kangaroo jerboa chimpanzee').split(' '));
function footprint(g: THREE.BufferGeometry, person: boolean, kind: string): Footprint {
  const cached = soles.get(g);
  if (cached) return cached;
  if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!, height = b.max.y - b.min.y;
  const alongX = person && b.max.z - b.min.z > b.max.x - b.min.x;
  const low = new THREE.Box3(), p = g.getAttribute('position'), v = new THREE.Vector3();
  const limit = b.min.y + height * 0.055;
  for (let i=0; i<p.count; i++) if (p.getY(i) <= limit) low.expandByPoint(v.fromBufferAttribute(p, i));
  const split = low.getCenter(new THREE.Vector3());
  const four = !person && !twoFeet.has(kind) && kind !== 'cobra' && kind !== 'anaconda';
  const boxes = Array.from({ length: four ? 4 : 2 }, () => new THREE.Box3());
  for (let i=0; i<p.count; i++) {
    if (p.getY(i) > limit) continue;
    v.fromBufferAttribute(p, i);
    const side = alongX ? +(v.z > split.z) : +(v.x > split.x);
    boxes[side + (four && v.z > split.z ? 2 : 0)]!.expandByPoint(v);
  }
  const feet = boxes.filter(x => !x.isEmpty()).map(x => x.getCenter(new THREE.Vector3()).setY(b.min.y));
  const result = { feet, alongX, height };
  soles.set(g, result);
  return result;
}

interface ContactSource {
  root: THREE.Object3D;
  instances?: THREE.InstancedMesh;
  person: boolean;
  shape?: Footprint;
  bones?: THREE.Bone[];
}

// A tiny screen rectangle per ellipse. Reconstruct the *visible* receiver
// from resolved depth: no floating planes, z-fighting, per-foot raycasts,
// or separate meshes for sloping paths, ramp cleats and raised bedding.
export class FootContacts {
  private readonly sources: ContactSource[] = [];
  private readonly centres = new THREE.InstancedBufferAttribute(new Float32Array(4 * CONTACT.capacity), 4).setUsage(THREE.DynamicDrawUsage);
  private readonly axes = new THREE.InstancedBufferAttribute(new Float32Array(4 * CONTACT.capacity), 4).setUsage(THREE.DynamicDrawUsage);
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly matrix = new THREE.Matrix4();
  private readonly clip = new THREE.Frustum();
  private readonly sphere = new THREE.Sphere();
  private readonly eye = new THREE.Vector3();
  private readonly points = Array.from({ length: 4 }, () => new THREE.Vector3());
  private readonly middle = new THREE.Vector3();
  private readonly dye = new THREE.Color();
  private count = 0;
  private readonly seen = new Set<THREE.Bone>();
  enabled = true;

  constructor(depth: THREE.DepthTexture, camera: THREE.PerspectiveCamera) {
    const g = this.geometry;
    g.instanceCount = 0;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
    g.setIndex([0,1,2, 0,2,3]);
    g.setAttribute('centre', this.centres);
    g.setAttribute('axes', this.axes);
    const material = new THREE.ShaderMaterial({
      name: 'Walk foot contacts', transparent: true, depthTest: false, depthWrite: false,
      uniforms: { sceneDepth: { value: depth }, inverseProjection: { value: camera.projectionMatrixInverse },
        eyeToWorld: { value: camera.matrixWorld }, away: { value: new THREE.Vector2() } },
      vertexShader: /* glsl */`
        attribute vec4 centre, axes;
        uniform vec2 away;
        varying vec4 vCentre, vAxes;
        void main() {
          vCentre = centre;
          vAxes = axes;
          vec2 u = axes.xy * axes.z, v = vec2(-axes.y, axes.x) * axes.w;
          // Stretch along the ground projection of the sun, keeping the core under the foot.
          vec2 push = away * max(axes.z, axes.w);
          vCentre.xz += push * .28;
          vec4 eye = viewMatrix * vec4(vCentre.xyz, 1.);
          mat3 rot = mat3(viewMatrix);
          vec3 span = abs(rot * vec3(u.x,0.,u.y)) + abs(rot * vec3(v.x,0.,v.y))
                    + abs(rot * vec3(push.x,.0,push.y)) + abs(rot[1]) * ${CONTACT.height.toFixed(3)};
          vec4 clip = projectionMatrix * eye;
          if (clip.w + span.z <= 0.) { gl_Position = vec4(2.,2.,2.,1.); return; }
          vec2 radius = (vec2(projectionMatrix[0][0],projectionMatrix[1][1]) * span.xy
                        + abs(clip.xy) * span.z / max(clip.w,.01)) / max(clip.w-span.z,.01);
          gl_Position = vec4(clip.xy/max(clip.w,.01) + position.xy * radius, 0., 1.);
        }`,
      fragmentShader: /* glsl */`
        uniform highp sampler2D sceneDepth;
        uniform mat4 inverseProjection, eyeToWorld;
        uniform vec2 away;
        varying vec4 vCentre, vAxes;
        void main() {
          vec2 uv = gl_FragCoord.xy / vec2(textureSize(sceneDepth, 0));
          float depth = texelFetch(sceneDepth, ivec2(gl_FragCoord.xy), 0).r;
          vec4 eye = inverseProjection * vec4(uv*2.-1., depth*2.-1., 1.);
          vec3 p = (eyeToWorld * vec4(eye.xyz/eye.w,1.)).xyz;
          vec3 n = normalize(cross(dFdx(p),dFdy(p)));
          vec3 d = p - vCentre.xyz;
          if (!(n.y > .65) || abs(d.y) > ${CONTACT.height.toFixed(3)}) discard;
          // Offset along the receiver normal. The tangent projection follows a ramp.
          float gap = abs(dot(d,n));
          vec2 q = (d - n * dot(d,n)).xz;
          q -= away * dot(away,q) / max(length(away)*(1.+length(away)),.001);
          vec2 r = vec2(dot(q,vAxes.xy),dot(q,vec2(-vAxes.y,vAxes.x))) / vAxes.zw;
          float f = max(0., 1.-dot(r,r));
          float contact = f*f * (1.-smoothstep(.055,${CONTACT.height.toFixed(3)},gap));
          gl_FragColor = vec4(vec3(0.), vCentre.w * contact);
        }`,
    });
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }

  /** Piggyback on the existing warm-up traversal, after all GLBs have arrived. */
  collect(o: THREE.Object3D) {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const person = !!m.userData.contactPerson;
    const skin = (m as THREE.SkinnedMesh).isSkinnedMesh;
    if (person || m.userData.contactAnimal || m.userData.animalKind) {
      const instances = (m as THREE.InstancedMesh).isInstancedMesh ? m as THREE.InstancedMesh : undefined;
      const feet = m.userData.contactFeet as THREE.Vector3[] | undefined;
      const shape = feet ? { feet, alongX: false, height: 1.7 } : footprint(m.geometry, person, m.userData.animalKind);
      if (shape.feet.length) this.sources.push({ root: m, instances, person, shape });
    } else if (skin) {
      const bones = (m as THREE.SkinnedMesh).skeleton.bones;
      if (!bones.length || this.seen.has(bones[0]!)) return;
      this.seen.add(bones[0]!);
      const toes = bones.filter(b => /^mixamorig(Left|Right)ToeBase$/.test(b.name));
      if (toes.length === 2) {
        let root: THREE.Object3D = m;
        while (root.parent && root.userData.moving === undefined) root = root.parent;
        if (root.userData.moving !== undefined) this.sources.push({ root, bones: toes, person: true });
      } else {
        const hooves = bones.filter(b => /^(FrontFoot|BackFoot|FFB?)[LR]$/.test(b.name));
        // One skeleton can drive several hide, eye and hair primitives.
        if (hooves.length === 4) {
          // addAnimals places the GLTF scene at ground height. Its mesh
          // can have a centimetre scale and a Z-up rotation below that.
          let root: THREE.Object3D = m;
          while (root.parent && root.parent.userData.radius === undefined
            && !(root.parent as THREE.Scene).isScene) root = root.parent;
          this.sources.push({ root, bones: hooves, person: false });
        }
      }
    }
  }

  private spot(p: THREE.Vector3, dx: number, dz: number, length: number, width: number, strength: number) {
    if (this.count >= CONTACT.capacity || strength <= 0) return;
    this.centres.setXYZW(this.count, p.x, p.y, p.z, strength);
    this.axes.setXYZW(this.count++, dx, dz, length, width);
  }

  update(camera: THREE.Camera, sun: THREE.Vector3, sunlit: boolean) {
    this.count = 0;
    if (!this.enabled || !this.sources.length) return 0;
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.clip.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const away = this.mesh.material.uniforms.away!.value as THREE.Vector2;
    away.set(-sun.x,-sun.z).multiplyScalar(sunlit ? CONTACT.stretch : 0);
    for (const {root, instances, shape, bones, person} of this.sources) {
      let a: THREE.Object3D | null = root;
      while (a && a.visible) a = a.parent;
      if (a) continue;
      for (let i=0; i<(instances?.count ?? 1); i++) {
        let matrix = root.matrixWorld;
        if (instances) {
          instances.getMatrixAt(i, this.matrix);
          matrix = this.matrix.premultiply(matrix);
        }
        const e = matrix.elements;
        const at = this.sphere.center.setFromMatrixPosition(matrix);
        const distance = at.distanceTo(this.eye);
        const reach = person ? CONTACT.reach : CONTACT.animalReach;
        if (distance >= reach) continue;
        this.sphere.radius = person ? 1.15 : 1.9;
        if (!this.clip.intersectsSphere(this.sphere)) continue;
        const fade = Math.min(1, (reach-distance)/3);
        const axis = shape?.alongX ? 0 : 8;
        const norm = Math.hypot(e[axis]!,e[axis+2]!) || 1;
        const dx = e[axis]!/norm, dz = e[axis+2]!/norm;
        const scale = person && shape ? shape.height * norm / 1.7 : 1;
        const size = shape ? shape.height * norm : 1;
        const r = person ? CONTACT.soleWidth*scale : THREE.MathUtils.clamp(size*CONTACT.hoofWidth,.025,.16);
        const mid = this.middle.set(0,0,0);
        const feet = bones ?? shape!.feet;
        // a crowd's walker is moved by the graphics chip (figure-motion.ts): his soles are where his step puts them
        const step = root.userData.contactStep as ((dye: THREE.Color, side: number, scale: number) => [number, number]) | undefined; if (step && instances?.instanceColor) instances.getColorAt(i, this.dye);
        for (let j = 0; j < feet.length; j++) {
          const p = this.points[j]!, foot = feet[j]!;
          if (foot instanceof THREE.Vector3) { p.copy(foot); if (step) { const [ahead, up] = step(this.dye, Math.sign(foot.x), norm); p.z += ahead; p.y += up; } p.applyMatrix4(matrix); }
          else p.setFromMatrixPosition(foot.matrixWorld);
          mid.add(p);
        }
        mid.multiplyScalar(1 / feet.length);
        if (bones || root.userData.contactFeet) mid.y = at.y;
        let extent = 0;
        for (let j = 0; j < feet.length; j++) {
          const p = this.points[j]!;
          const lift = bones || root.userData.contactFeet ? Math.max(0,p.y-mid.y-(person ? .045 : .035)) : 0;
          if (bones || root.userData.contactFeet) p.y = mid.y;
          extent = Math.max(extent,p.distanceTo(mid));
          this.spot(p,dx,dz,r*(person ? 1.85 : 1.18),r,CONTACT.sole*fade*Math.max(0,1-lift/.16));
        }
        const pad = Math.min(1, size) * .16;
        this.spot(mid,dx,dz,person ? .38*scale : extent+pad,person ? .46*scale : pad+extent*.36,CONTACT.body*fade);
      }
    }
    this.geometry.instanceCount = this.count;
    if (!this.count) return 0;
    for (const attr of [this.centres,this.axes]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,4*this.count);
      attr.needsUpdate = true;
    }
    return this.count;
  }

  // An empty instanced draw during warm-up compiles this same shader
  // even when the opening camera is high above all the people.
  draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
    if (!this.enabled || !this.sources.length) return;
    const clear = renderer.autoClear;
    try { renderer.autoClear = false; renderer.render(this.mesh,camera); }
    finally { renderer.autoClear = clear; }
  }

  reset() {
    this.sources.length = this.count = this.geometry.instanceCount = 0;
    this.seen.clear();
  }

  dispose() { this.reset(); this.geometry.dispose(); this.mesh.material.dispose(); }
}
