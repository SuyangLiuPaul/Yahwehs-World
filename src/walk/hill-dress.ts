import * as THREE from 'three';
import { FOOTING, type Tracks } from './terrain/ground.ts';
import { rand } from './jerusalem-terrain.ts';
import { joinLevels } from './phone-lod.ts';

// What stands on the Judean hills round Solomon's court besides trees: dry-stone terrace walls along the contours, limestone boulders on the
// shoulders, and low grey-green scrub (2026-12-22: the hills were smooth and bare, and the house stood in what looked like dunes). Terraced
// slopes are how these hills were farmed in the monarchy; where each wall runs is illustrative. Everything is instanced, unbaked and has no
// collider: three draws. Metres or cubits alike: `u` is local units per metre.

export interface HillDress {
  heightAt: (x: number, z: number) => number;
  /** 0 = keep clear (courts, roads, buildings, cameras). */
  clear: (x: number, z: number) => boolean;
  /** Where to dress: centre and half extents, local units. */
  cx: number; cz: number; hx: number; hz: number;
  u: number; phone: boolean; seed?: number;
  /** shares of the usual number of terrace walls, stone groups and bushes (default 1); 0 = none */
  tracks?: Tracks; gravel?: number;
  walls?: number; boulders?: number; scrub?: number;
}

const lumpy = (detail: number, rough: number, squash: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position!, v = new THREE.Vector3();
  // the icosahedron repeats its corners: displace by the corner's own direction, so faces stay joined
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n = Math.sin(v.x * 5.1 + seed) * Math.sin(v.y * 4.3 + seed * 1.7) * Math.sin(v.z * 5.7 + seed * .6) + .5 * Math.sin(v.x * 11 + seed * 2.1) * Math.sin(v.z * 9.3 + v.y * 7);
    v.multiplyScalar(1 + rough * n); p.setXYZ(i, v.x, v.y * squash, v.z);
  }
  g.computeVertexNormals(); return g;
};

export function buildHillDress(o: HillDress): THREE.Group {
  const g = new THREE.Group(); g.name = 'Terraces, stones and scrub on the hills (illustrative)';
  const u = o.u, R = (n: number) => rand((o.seed ?? 1) * 7919 + n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), T = new THREE.Quaternion(), col = new THREE.Color();
  const e = 1.5 * u, grad = (x: number, z: number) => { const gx = (o.heightAt(x + e, z) - o.heightAt(x - e, z)) / (2 * e), gz = (o.heightAt(x, z + e) - o.heightAt(x, z - e)) / (2 * e); return [gx, gz, Math.hypot(gx, gz)] as const; };
  const inside = (x: number, z: number) => Math.abs(x - o.cx) < o.hx && Math.abs(z - o.cz) < o.hz;
  const make = (geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[], tones: THREE.Color[], name: string) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length; m.name = name;
    list.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, tones[i]!); });
    m.castShadow = true; m.receiveShadow = true; m.userData.dynamic = true; m.userData.bakeIgnore = true; m.userData.noLightmap = true; m.computeBoundingSphere(); g.add(m);
  };
  const stoneMat = new THREE.MeshStandardMaterial({ name: 'Field stone', color: 0xffffff, roughness: .95, metalness: 0, flatShading: true });

  // terrace walls: from a start point on a slope, walk the contour both ways and lay stones until the slope gives out
  const stones: THREE.Matrix4[] = [], stoneTone: THREE.Color[] = [], walls = Math.round((o.phone ? 46 : 120) * (o.walls ?? 1));
  const lay = (x: number, z: number, s: number, yaw: number, k: number, lift = 0) => {
    P.set(x, o.heightAt(x, z) + lift, z); Q.setFromAxisAngle(Y, yaw + (R(k + 3) - .5) * .5); S.set(s * (1.0 + R(k) * .5), s * (.62 + R(k + 1) * .3), s * (.72 + R(k + 2) * .25));
    if (o.tracks && s > .18) {
      o.tracks.dab('edge', x, z, s*1.75, .84);
      // A low tail of sand in the lee, within the same batch of stones.
      o.tracks.dab('wear', x-s*.96, z+s*.24, s*1.95, .56, s*.96);
    }
    stones.push(M.compose(P, Q, S).clone()); const v = .80 + R(k + 4) * .24; stoneTone.push(col.setRGB(.56 * v, .50 * v, .405 * v).clone());
  };
  for (let w = 0; w < walls; w++) {
    const x0 = o.cx + (R(w * 5) * 2 - 1) * o.hx, z0 = o.cz + (R(w * 5 + 1) * 2 - 1) * o.hz, len = (14 + R(w * 5 + 2) * 34) * u;
    const s0 = grad(x0, z0)[2]; if (s0 < .07 || s0 > .55 || !o.clear(x0, z0)) continue;
    for (const dir of [-1, 1]) {
      let x = x0, z = z0; const step = .62 * u;
      for (let d = 0; d < len / 2; d += step) {
        const [gx, gz, s] = grad(x, z); if (s < .045 || s > .6 || !inside(x, z) || !o.clear(x, z)) break;
        x += dir * -gz / s * step; z += dir * gx / s * step;
        const k = 1000 + w * 997 + Math.round(d / step) * 13 + (dir > 0 ? 7 : 0), yaw = Math.atan2(gx, gz) + Math.PI;
        if (R(k + 9) < .05) continue;                                            // a fallen place
        lay(x, z, .34 * u, yaw, k, .10 * u); if (R(k + 8) < .8) lay(x + (R(k + 5) - .5) * .15 * u, z + (R(k + 6) - .5) * .15 * u, .28 * u, yaw, k + 40, .46 * u);
      }
    }
  }
  // boulders and outcrop, in small companies on the steeper ground
  for (let b = 0; b < (o.phone ? 60 : 170) * (o.boulders ?? 1); b++) {
    const x0 = o.cx + (R(b * 3 + 70001) * 2 - 1) * o.hx, z0 = o.cz + (R(b * 3 + 70002) * 2 - 1) * o.hz;
    for (let i = 0; i < 3 + R(b + 71000) * 5; i++) { const k = 72000 + b * 31 + i * 5, x = x0 + (R(k) - .5) * 9 * u, z = z0 + (R(k + 1) - .5) * 9 * u; if (inside(x, z) && o.clear(x, z)) lay(x, z, (.25 + R(k + 2) ** 3 * 1.3) * u, R(k + 3) * 6.28, k + 7); }
  }
  // Deflation patches, windrows beside the lanes and a few pebbles round
  // the sockets. Reuse the field-stone draw. Never lay across the tent floor.
  const tracks = o.tracks;
  if (tracks) {
    for (let i = 0; i < (o.gravel ?? 0); i++) {
      const k = 340000 + i*9, patch = 300000 + Math.floor(i/9)*5;
      let x = (R(patch)-.41)*103, z = (R(patch+1)-.5)*65;
      if (patch % 3 === 0) {
        x = 24 + R(patch)*32;
        z = (R(patch+1) < .5 ? -1 : 1) * (2.1 + R(patch+2)*2.5);
      } else if (patch % 3 === 1) {
        x = (R(patch)-.5)*45;
        z = (R(patch+1) < .5 ? -1 : 1) * (11.4 + R(patch+2)*5);
      }
      x += (R(k)-.5)*4; z += (R(k+1)-.5)*2.4;
      if (tracks.at(x,z) > .41 || (Math.abs(x) < 22.3 && Math.abs(z) < 10.8)) continue;
      const size = .026 + R(k+2)**4 * .115, angle = R(k+3)*6.28;
      const tone = .16 + .26*R(k+4);
      stones.push(M.compose(P.set(x,o.heightAt(x,z),z),Q.setFromAxisAngle(Y,angle),S.set(1.23*size,.7*size,size)).clone());
      stoneTone.push(col.setRGB(tone,tone*.79,tone*.58).clone());
      tracks.dab('edge',x,z,.13+size,.62);
    }
  }
  // on a phone the far ones take fewer faces (phone-lod.ts), a little fuller so they keep their size
  const small = (detail: number, ...a: [number, number, number]) => lumpy(detail, ...a).scale(1.07, 1.07, 1.07);
  make(o.phone ? joinLevels([lumpy(1, .20, .8, 2.3), small(0, .20, .8, 2.3)], [28]) : lumpy(1, .20, .8, 2.3), stoneMat, stones, stoneTone, 'Terrace walls and field stones');

  // scrub: burnet, thyme and sage in cushions, thicker behind the terraces and in the hollows
  const bush: THREE.Matrix4[] = [], bushTone: THREE.Color[] = [];
  for (let b = 0; b < (o.phone ? 900 : 3400) * (o.scrub ?? 1); b++) {
    let x = o.cx + (R(b * 4 + 200001) * 2 - 1) * o.hx, z = o.cz + (R(b * 4 + 200002) * 2 - 1) * o.hz;
    if (tracks && b % 5 === 0) {
      const patch = 440000 + Math.floor(b/25)*3;
      x = (R(patch)-.37)*97 + (R(b+220000)-.5)*8;
      z = (R(patch+1)-.5)*64 + (R(b+221000)-.5)*6;
    }
    if (!o.clear(x, z)) continue;
    const [gx, gz, s] = grad(x, z); if (s > .7) continue;
    const r = (.22 + R(b * 4 + 200003) ** 2 * .62) * u; N.set(-gx, 1, -gz).normalize(); T.setFromUnitVectors(Y, N); Q.setFromAxisAngle(Y, R(b + 210000) * 6.28); Q.premultiply(T);
    tracks?.dab('edge', x, z, r*1.52, .85);
    bush.push(M.compose(P.set(x, o.heightAt(x, z) + r * .18, z), Q, S.set(r * (1 + R(b + 211000) * .5), r * (.62 + R(b + 212000) * .3), r)).clone());
    const dry = R(b + 213000), v = .8 + R(b + 214000) * .4; bushTone.push(col.setRGB((.115 + dry * .115) * v, (.125 + dry * .070) * v, (.060 + dry * .030) * v).clone());
  }
  const leaf = new THREE.MeshStandardMaterial({ name: 'Hill scrub', color: 0xffffff, roughness: 1, metalness: 0 });
  leaf.onBeforeCompile = (sh) => {   // twigs and leaf clumps: tone and normal broken up in the bush's own space
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBu = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBu;
float buH( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float buN( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( buH( i ), buH( i + vec3( 1, 0, 0 ) ), f.x ), mix( buH( i + vec3( 0, 1, 0 ) ), buH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( buH( i + vec3( 0, 0, 1 ) ), buH( i + vec3( 1, 0, 1 ) ), f.x ), mix( buH( i + vec3( 0, 1, 1 ) ), buH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat buL = buN( vBu * 7.0 ) * 0.6 + buN( vBu * 17.0 ) * 0.4;\ndiffuseColor.rgb *= ( 0.45 + 1.05 * buL ) * ( 0.62 + 0.55 * smoothstep( -0.2, 0.7, vBu.y ) );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + 0.9 * ( vec3( buN( vBu * 9.0 + 3.0 ), buN( vBu * 9.0 + 11.0 ), buN( vBu * 9.0 + 23.0 ) ) - 0.5 ) );');
  };
  leaf.customProgramCacheKey = () => 'hill-scrub-1';
  const scrub = tracks
    ? o.phone ? joinLevels([broom(16), broom(10), broom(6)], [9, 34]) : broom(28)
    : o.phone ? joinLevels([lumpy(2, .26, .82, 5.1), lumpy(1, .26, .82, 5.1), small(0, .26, .82, 5.1)], [9, 34]) : lumpy(2, .26, .82, 5.1);
  if (tracks) {
    leaf.side = THREE.DoubleSide;
    leaf.defines = { USE_SWAY: '', SWAY_AMP: String(FOOTING.sway), SWAY_PHASE: 'instanceMatrix[3].x * .48' };
  }
  make(scrub, leaf, bush, bushTone, 'Hill scrub');
  return g;
}

// Forked shoots taper out of a shared crown. The lower ends are buried.
// Stagger the tips so both daylight and shadow can break through the clump.
function broom(shoots: number) {
  const vertices: number[] = [], sway: number[] = [];
  for (let i = 0; i < shoots; i++) {
    const a = i * 2.39996, x = Math.cos(a), z = Math.sin(a);
    const reach = .17 + rand(i+703)*.84, h = 1.56 - reach*.96 + rand(i+800)*.5;
    const point = (s: number, y: number, width: number) => {
      vertices.push(x*reach*s - z*width, y*h, z*reach*s + x*width);
      sway.push(Math.max(0,y));
    };
    point(.12,-.36,0); point(.69,.61,-.092); point(.69,.61,.092);
    point(.69,.61,-.092); point(1,1,.04); point(.69,.61,.092);
    point(.5,.35,0); point(.85,.66,.15); point(.74,.89,.26);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('aSway', new THREE.Float32BufferAttribute(sway,1));
  geo.computeVertexNormals();
  return geo;
}
