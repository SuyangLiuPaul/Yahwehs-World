// Two surfaces only this walk needs: whitewashed field stones for the altar (Exodus 20:25: no hewn stone), and olive trees that hold
// together as a crown from the far side of the valley. Made in code; pattern from the world position, so it does not stretch.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rand } from './jerusalem-terrain.ts';

const NOISE = /* glsl */`
  varying vec3 vHW; varying vec3 vHN;
  float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 hh2(vec2 p){ return vec2(hh(p), hh(p + 19.7)); }
  float hn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), u.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), u.x), u.y); }`;

export function worldPattern(mat: THREE.MeshStandardMaterial, key: string, code: string): THREE.MeshStandardMaterial {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHW; varying vec3 vHN;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        { vec4 hp = vec4(transformed, 1.0); vec3 hq = objectNormal;
        #ifdef USE_INSTANCING
          hp = instanceMatrix * hp; hq = mat3(instanceMatrix) * hq;
        #endif
        vHW = (modelMatrix * hp).xyz; vHN = normalize(mat3(modelMatrix) * hq); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 an = abs(vHN); vec2 g = an.y > 0.6 ? vHW.xz : (an.x > an.z ? vHW.zy : vHW.xy); float away = length(cameraPosition - vHW); ${code} }`);
  };
  mat.customProgramCacheKey = () => key; return mat;
}

/** Field stones a hand to a forearm across, laid as found and whitened twice a year (Middot 3:4): the wash rounds the joints and hides most of the stone. */
export const altarMaterial = (): THREE.MeshStandardMaterial => worldPattern(new THREE.MeshStandardMaterial({ color: '#ebe3d2', roughness: 0.94, metalness: 0, name: 'Whitewashed stones' }), 'herod-altar-1', `
  vec2 p = g / vec2(0.52, 0.36) + (hn(g * 1.3) - 0.5) * 0.9, c = floor(p); float a = 9.0, b = 9.0; vec2 id = c;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 q = c + vec2(float(i), float(j)); float d = length(q + 0.18 + 0.64 * hh2(q) - p); if (d < a) { b = a; a = d; id = q; } else if (d < b) b = d; }
  float joint = 1.0 - smoothstep(0.02, 0.26, b - a), fade = 1.0 - smoothstep(18.0, 60.0, away);
  float grain = hn(g * 9.0) * 0.6 + hn(g * 31.0) * 0.4;
  diffuseColor.rgb *= (0.93 + hh(id) * 0.09 * fade) * (1.0 - joint * 0.2 * fade) * (0.94 + grain * 0.1) * (0.95 + hn(g * 0.35) * 0.09);`);

/** An olive: a short leaning trunk under a broad broken crown of a few rounded masses, silver-green above and dark below. Metres, foot at 0. */
export function oliveGeometry(near: boolean, seed: number): { crown: THREE.BufferGeometry; trunk: THREE.BufferGeometry } {
  const r = (n: number) => rand(seed * 31.7 + n * 5.3), lobes: THREE.BufferGeometry[] = [], n = near ? 24 : 5, P = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    const a = k * 2.399 + r(1), out = k === 0 ? 0 : (near ? 0.7 : 0.9) + r(k + 2) * (near ? 1.8 : 1.1), size = (near ? 0.46 : 1.25) + r(k + 20) * (near ? 0.5 : 0.55);
    const g = new THREE.IcosahedronGeometry(size, near ? 2 : 1), at = g.getAttribute('position');
    const cx = Math.cos(a) * out, cz = Math.sin(a) * out, cy = 2.75 + (r(k + 40) - (near ? 0.3 : 0)) * (near ? 1.5 : 0.8) - out * (near ? 0.12 : 0.22);
    const colour = new Float32Array(at.count * 3), normal = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      P.fromBufferAttribute(at, i); const w = Math.sin(P.x * 5.1 + k) * Math.sin(P.y * 4.3 + k * 2) * Math.sin(P.z * 4.7 + k * 3), l = 1 + w * 0.26; P.multiplyScalar(l); P.y *= 0.78;
      at.setXYZ(i, P.x + cx, P.y + cy, P.z + cz); const v = P.set(at.getX(i), (at.getY(i) - 2.5) * 1.5, at.getZ(i)).normalize(); v.toArray(normal, i * 3);
      const lift = THREE.MathUtils.clamp((at.getY(i) - 1.9) / 2.1, 0, 1), t = 0.42 + lift * 0.62 + w * 0.3; colour[i * 3] = t; colour[i * 3 + 1] = t; colour[i * 3 + 2] = t;
    }
    g.deleteAttribute('uv'); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(colour, 3)); lobes.push(g);
  }
  const trunk = new THREE.CylinderGeometry(0.2, 0.34, 2.6, near ? 9 : 5, 3); const t = trunk.getAttribute('position');
  for (let i = 0; i < t.count; i++) { const y = t.getY(i) + 1.3; t.setXYZ(i, t.getX(i) * (1 + Math.sin(y * 4 + i) * 0.12) + Math.sin(y * 1.1 + seed) * 0.16, y - 0.2, t.getZ(i) + Math.cos(y * 0.9 + seed) * 0.12); }
  trunk.computeVertexNormals();
  return { crown: mergeGeometries(lobes)!, trunk };
}
export const oliveMaterial = (): THREE.MeshStandardMaterial => worldPattern(new THREE.MeshStandardMaterial({ color: '#7f8a62', vertexColors: true, roughness: 0.9, metalness: 0, name: 'Olive leaves', side: THREE.DoubleSide }), 'herod-olive-2', `
  float leaf = hn(g * 7.0) * 0.5 + hn(g * 19.0) * 0.5, soft = 1.0 - smoothstep(60.0, 190.0, away);
  if (away < 90.0) { vec3 fn = normalize(cross(dFdx(vHW), dFdy(vHW))); float rim = 1.0 - abs(dot(fn, normalize(cameraPosition - vHW))); if (leaf < 0.24 + rim * rim * 0.5) discard; }
  diffuseColor.rgb *= mix(1.0, 0.5 + leaf, soft); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.16, 1.2), step(0.62, leaf) * soft);`);
