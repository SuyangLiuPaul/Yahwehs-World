import * as THREE from 'three';

// Masonry that is built, not printed (walks spec §2.7, §4.1 A, §4.2 A) — for the temple, the palace and Nehemiah.
//
// The coursing is generated in the shader from WORLD position, converted back to cubits, so it survives the Measures
// cubit slider and runs continuously round every corner: a course is a band of world height, so it is horizontal by
// construction and meets itself at every return. Vertical joints stagger per course; each block has its own value,
// a little hue, its own boss and spall; the joints are grooves in the normal, not lines in a picture. Two kinds:
//
//   'sawn'   — "costly stones … sawed with saws, inside and outside" (1 Kgs 7:9): fine 4 mm joints, crisp arrises,
//              courses ~1.1 cubits, blocks 2–4 cubits in regular bond, ±4 % value. Optional drafted margins.
//   'mended' — Nehemiah's wall: OLD work below (big, roughly squared, weathered grey-buff, spalled) and NEW work above
//              (smaller coursed fieldstone, paler, pale mortar) with a ragged stepped join between them, burned and
//              reddened stones reused about 1 in 12 (Neh 4:2), soot rising from the base near the gates (1:3; 2:13).
//
// Weathering common to both: a dirt band at the ground, 5 % darker rain streaks running down from the top, dust.
//
// Per-vertex data rides in the uv channel, because batchStatic() keeps only position/normal/uv and these materials
// have no image map: uv.x = height of the vertex above the ground under it (cubits), uv.y = floor(height of the
// whole wall there, cubits) + soot weight (0..0.99). stampMasonryUv() writes it. Without it (uv all 0) a uniform
// ground height is used instead.

export type MasonryKind = 'sawn' | 'mended';

export interface MasonryOptions {
  kind: MasonryKind;
  /** Base albedo (sawn: the stone; mended: the NEW work — old work and soot are fixed in the walk's palette). */
  color?: THREE.ColorRepresentation;
  /** Course height, cubits (sawn default 1.1). */
  course?: number;
  /** Drafted margins round every block (gate jambs, quoins, foundation stones). */
  drafted?: boolean;
  /** Use the uv channel for height-above-ground / wall height / soot (see stampMasonryUv). */
  uvData?: boolean;
  /** When !uvData: world height of the ground, cubits. */
  groundY?: number;
  /** When !uvData: height of the wall, cubits (for the streaks under its top). */
  wallH?: number;
  roughness?: number;
  /** Paving apron bounds in cubits; dust softens its material edge into bare earth. */
  dustyEdge?: [number, number, number, number];
  /** Long blocks: [min, max] length in cubits. */
  len?: [number, number];
}

// Hashes without sin(): a sin-of-a-large-number hash loses its low bits a hundred cubits from the origin, and the court's
// paving came out in horizontally smeared bands where the hash went constant along a row (review 11-23, palace s02).
const GLSL_NOISE = `
  float mh1(float n){ vec3 p = fract(vec3(n) * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float mh2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float mn2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(mh2(i), mh2(i+vec2(1,0)), u.x), mix(mh2(i+vec2(0,1)), mh2(i+vec2(1,1)), u.x), u.y); }
`;

/** Returns per-fragment block data: x = joint mask (1 in mortar), y = block id hash, z = boss height 0..1, w = distance to edge (cubits). */
const GLSL_COURSE = `
  // Courses are not all of one height: quarry beds differ, and a wall of equal courses reads as toy bricks (2026-12-22). A monotone warp of the
  // height (slope 0.58 to 1.42) makes each course its own depth and still runs level round every corner.
  float mBeds(float y, float cH){ float k = y / cH; return y + cH * (0.20 * sin(k * 1.31 + 0.7) + 0.09 * sin(k * 1.77 + 2.1)); }
  vec4 mCourse(float hc, float y, float cH, vec2 lenR, float joint, float seed){
    float ci = floor(y / cH);
    float fy = y - ci * cH;
    float L = mix(lenR.x, lenR.y, mh1(ci * 1.37 + seed));
    float off = mh1(ci * 7.13 + seed * 3.1) * L;
    float u = hc + off;
    float bi = floor(u / L);
    // Lengths vary block to block: shift each joint by up to ±31 % of a block, so a bond runs short, long, short.
    float j0 = (mh2(vec2(bi, ci) + seed) - 0.5) * 0.62 * L;
    float j1 = (mh2(vec2(bi + 1.0, ci) + seed) - 0.5) * 0.62 * L;
    float fu = u - bi * L;
    float left = fu - j0, right = (L + j1) - fu;
    float id = bi;
    if (left < 0.0) { id = bi - 1.0; right = -left; left = L - right; }
    else if (right < 0.0) { id = bi + 1.0; left = -right; right = L; }
    float dx = min(left, right), dy = min(fy, cH - fy);
    float d = min(dx, dy);
    float aa = max(fwidth(hc) + fwidth(y), 1e-4);
    float m = 1.0 - smoothstep(joint * 0.5, joint * 0.5 + aa * 1.2, d);
    float h = mh2(vec2(id, ci) * 1.731 + seed);
    float boss = smoothstep(0.0, joint * 4.0 + 0.06, d);
    return vec4(m, h, boss, d);
  }
`;

export function masonryMaterial(o: MasonryOptions, cubit: () => number): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(o.color ?? (o.kind === 'sawn' ? '#e3d8c0' : '#cdbf9f')),
    roughness: o.roughness ?? (o.kind === 'sawn' ? 0.7 : 0.88),
    metalness: 0,
  });
  const u = {
    uMCubit: { value: cubit() },
    uMGround: { value: o.groundY ?? 0 },
    uMWallH: { value: o.wallH ?? 30 },
  };
  const kind = o.kind;
  const course = o.course ?? (kind === 'sawn' ? 1.1 : 0.62);
  const len = o.len ?? (kind === 'sawn' ? [2.2, 3.6] : [0.7, 1.15]);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMW;\nvarying vec3 vMN;\nvarying vec2 vMData;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 surfacePosition = vec4(transformed, 1.0);
        vec3 surfaceNormal = objectNormal;
        #ifdef USE_INSTANCING
          surfacePosition = instanceMatrix * surfacePosition;
          surfaceNormal = mat3(instanceMatrix) * (objectNormal / max(vec3(
            dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz),
            dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz),
            dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)), vec3(1e-8)));
        #endif
        vMW = (modelMatrix * surfacePosition).xyz;
        vMN = normalize(mat3(modelMatrix) * surfaceNormal);
        vMData = uv;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMW; varying vec3 vMN; varying vec2 vMData;
        uniform float uMCubit; uniform float uMGround; uniform float uMWallH;
        float mBump = 0.0;
        ${GLSL_NOISE}
        ${GLSL_COURSE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 pc = vMW / uMCubit;
          vec3 an = abs(vMN);
          bool top = an.y > 0.7;
          float hc = an.x > an.z ? pc.z : pc.x;
          if (top) hc = pc.x + pc.z * 0.37;
          float yy = top ? pc.z : pc.y;
          ${o.uvData ? `
          float hA = vMData.x;
          float wallH = max(floor(vMData.y), 1.0);
          float soot = fract(vMData.y);` : `
          float hA = pc.y - uMGround;
          float wallH = uMWallH;
          float soot = 0.0;`}
          float dist = length(cameraPosition - vMW);
          vec3 base = diffuseColor.rgb;
          ${kind === 'sawn' ? `
          vec4 b = mCourse(hc, mBeds(yy, ${course.toFixed(3)}), ${course.toFixed(3)}, vec2(${len[0].toFixed(2)}, ${len[1].toFixed(2)}), 0.018, 1.0);
          // Each stone its own: mostly within ±5 %, one in seven a darker or a warmer bed of the same quarry.
          float odd = fract(b.y * 7.31), bed = odd > 0.93 ? 0.87 : odd > 0.86 ? 0.93 : 1.0;
          float v = (0.95 + b.y * 0.10) * bed;
          vec3 col = base * v * mix(vec3(1.0, 1.0 - (b.y - 0.5) * 0.03, 1.0 - (b.y - 0.5) * 0.08), vec3(1.0, 0.955, 0.86), odd > 0.80 && odd < 0.88 ? 1.0 : 0.0);
          // Limestone inside the block: cloudy at a hand's breadth, veined along the bed, pitted close to.
          vec2 bq = vec2(hc, yy) + b.y * 41.0;
          float cloud = mn2(bq * 1.1) * 0.6 + mn2(bq * 3.7) * 0.4, vein = mn2(vec2(bq.x * 0.55, bq.y * 6.0));
          float near = 1.0 - smoothstep(9.0, 26.0, dist), pit = smoothstep(0.74, 0.92, mn2(bq * 26.0)) * near;
          col *= 0.925 + cloud * 0.11 + (vein - 0.5) * 0.045 - pit * 0.10;
          // faint saw-kerf direction per block, and a tooled arris
          // On paving seen at a grazing angle the thin joints and kerfs alias into long smeared streaks (palace s02):
          // fade them there.
          float graze = top ? smoothstep(0.1, 0.35, abs(dot(normalize(cameraPosition - vMW), vMN))) : 1.0;
          float kerf = mn2(vec2(hc * 9.0 + b.y * 30.0, yy * 0.6)) * 0.04 * graze;
          col *= 1.0 - kerf;
          ${o.drafted ? `
          float margin = smoothstep(0.13, 0.16, b.w);
          float pick = mn2(pc.xz * 7.0 + pc.y * 5.0);
          col *= mix(1.04, 0.95 + pick * 0.06, margin);
          mBump = margin * 0.06 * (0.6 + pick * 0.4);` : `mBump = b.z * 0.010 + (cloud * 0.010 - pit * 0.006) * near * graze;`}
          float joint = b.x * graze * (1.0 - smoothstep(30.0, 90.0, dist) * 0.75);
          col = mix(col, base * vec3(0.60, 0.555, 0.48), joint * (0.55 + 0.45 * mh1(floor(hc * 0.7) + floor(yy))));
          mBump -= b.x * 0.014;
          ` : `
          // OLD work below a ragged, stepped join; NEW work above (Neh 3–4).
          float splitFrac = 0.4 + mn2(vec2(hc * 0.025, 1.3)) * 0.2;
          float split = floor(wallH * splitFrac / 0.62 + mh1(floor(hc / 2.6)) * 1.6) * 0.62;
          bool oldW = !top && hA < split;
          vec4 b;
          vec3 col;
          if (top) {
            // the wall-walk and copings: flags, no burned stones
            b = mCourse(hc, yy, 1.5, vec2(1.2, 2.1), 0.05, 9.0);
            col = base * (0.93 + b.y * 0.1);
          } else if (oldW) {
            b = mCourse(hc, yy, 1.0, vec2(1.35, 2.0), 0.08, 3.0);
            col = vec3(0.386, 0.323, 0.235) * (0.88 + b.y * 0.16);
            float spall = mn2(pc.xy * 2.3 + pc.zy * 1.7);
            b.x = max(b.x, (1.0 - smoothstep(0.0, 0.18 + spall * 0.12, b.w)) * 0.7);
            col *= 0.92 + mn2(vec2(hc, yy) * 0.7) * 0.12;
          } else {
            b = mCourse(hc, yy, 0.62, vec2(0.62, 1.12), 0.07, 5.0);
            col = base * (0.93 + b.y * 0.12);
            // reused burned, reddened stones, about one in twelve (Neh 4:2)
            if (fract(b.y * 13.7) < 0.083) col = mix(col, vec3(0.19, 0.08, 0.045), 0.45);
          }
          col *= vec3(1.0, 1.0 - (b.y - 0.5) * 0.03, 1.0 - (b.y - 0.5) * 0.06);
          // new-work mortar #8d806c at 60 % (the review saw white dashes in the joints)
          vec3 mortar = oldW ? vec3(0.25, 0.21, 0.16) : vec3(0.553, 0.502, 0.424) * 0.6 + col * 0.4;
          float joint = b.x * (1.0 - smoothstep(40.0, 120.0, dist) * 0.6);
          col = mix(col, mortar, joint);
          mBump = b.z * (oldW ? 0.07 : 0.05) - b.x * 0.06;
          // soot rising from the base, in patches (the gates were burned with fire)
          float sootH = (7.0 + mn2(vec2(hc * 0.18, 2.0)) * 8.0) * soot;
          // a soft gradient, at most 45 % darker (art review B6: it drew as hard black spikes)
          float sm = (1.0 - smoothstep(0.0, sootH, hA)) * smoothstep(0.1, 0.9, mn2(vec2(hc * 0.2, yy * 0.12)) + soot * 0.3);
          col *= 1.0 - clamp(sm * soot, 0.0, 1.0) * 0.45;
          `}
          // Weathering: rain streaks 5 % darker running down from the top; dirt band at the ground.
          if (!top) {
            float below = wallH - hA;
            float streak = mn2(vec2(hc * 2.8, 0.0)) * mn2(vec2(hc * 0.9, yy * 0.08));
            col *= 1.0 - smoothstep(0.35, 0.8, streak) * 0.07 * (1.0 - smoothstep(2.0, 12.0, below));
            float dirt = 1.0 - smoothstep(0.15, 1.4 + mn2(vec2(hc * 0.4, 0.5)) * 0.8, hA);
            col = mix(col, col * vec3(0.72, 0.66, 0.58), dirt * 0.75);
          } else {
            col *= 0.97;
          }
          ${o.dustyEdge ? `
          vec2 apronLo = vec2(${o.dustyEdge[0].toFixed(3)}, ${o.dustyEdge[1].toFixed(3)});
          vec2 apronHi = vec2(${o.dustyEdge[2].toFixed(3)}, ${o.dustyEdge[3].toFixed(3)});
          vec2 apronD = min(pc.xz - apronLo, apronHi - pc.xz);
          float dustEdge = 1.0 - smoothstep(0.0, 3.0, min(apronD.x, apronD.y) + mn2(pc.xz * 1.7) * 0.9);
          col = mix(col, vec3(0.451, 0.323, 0.188), dustEdge * 0.92);
          mBump *= 1.0 - dustEdge;` : ''}
          diffuseColor.rgb = col;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + mBump * -1.2, 0.3, 0.98);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // Bump from the procedural height: grooves at the joints, a little boss on each block.
          float bh = mBump * uMCubit;
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
          float hx = dFdx(bh), hy = dFdy(bh);
          vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
          float det = dot(dpdx, r1);
          vec3 grad = sign(det) * (hx * r1 + hy * r2);
          normal = normalize(abs(det) * normal - grad * 0.55);
        }`);
  };
  mat.customProgramCacheKey = () => `jm2-${kind}-${course}-${len.join(',')}-${o.drafted ? 1 : 0}-${o.uvData ? 1 : 0}-${o.dustyEdge?.join(',') ?? ''}`;
  mat.userData.setCubit = (c: number) => { u.uMCubit.value = c; };
  mat.userData.masonry = u;
  return mat;
}

/**
 * Writes the per-vertex wall data into a mesh's uv (see the header): for each vertex, the height above
 * `ground(x, z)` (both in the mesh's local units, which must be cubits), the whole wall's height there, and a soot
 * weight. Call after the mesh is positioned, before batching.
 */
export function stampMasonryUv(mesh: THREE.Mesh, ground: (x: number, z: number) => number, top: number, soot: (x: number, z: number) => number): void {
  mesh.updateMatrix();
  const g = mesh.geometry;
  const p = g.attributes.position!;
  let uv = g.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2); g.setAttribute('uv', uv); }
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix);
    const gy = ground(v.x, v.z);
    const wallH = Math.max(1, top - gy);
    uv.setXY(i, v.y - gy, Math.floor(wallH) + Math.min(0.99, Math.max(0, soot(v.x, v.z))));
  }
  uv.needsUpdate = true;
}
