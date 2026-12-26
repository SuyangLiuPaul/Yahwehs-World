import * as THREE from 'three';

// Timber, plaster and mud surfaces for the temple / palace / Nehemiah content (walks spec §2.7), procedural in the
// shader from world position in cubits: grain that runs along the long axis of each piece, checks and end-grain
// darkening on timber; trowel sweep, hairline cracks and stains on plaster; straw flecks on mud plaster. Zero
// bytes. Part A's shared PBR library (KTX2) supersedes these where it has the material; these keep the content
// inside the walk's palette until it does (adapter, see docs/design/walks-b-adapters.md).

// sin-free hash: a sin-of-a-large-number hash streaks a hundred cubits from the origin (see jerusalem-masonry.ts)
const NOISE = `
  float sh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float sn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(sh(i), sh(i+vec2(1,0)), u.x), mix(sh(i+vec2(0,1)), sh(i+vec2(1,1)), u.x), u.y); }
`;

function patch(mat: THREE.MeshStandardMaterial, key: string, cubit: () => number, body: string): THREE.MeshStandardMaterial {
  const u = { uSCubit: { value: cubit() } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSW;\nvarying vec3 vSN;')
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
        vSW = (modelMatrix * surfacePosition).xyz;
        vSN = normalize(mat3(modelMatrix) * surfaceNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSW; varying vec3 vSN; uniform float uSCubit;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 pc = vSW / uSCubit; vec3 an = abs(vSN);\n${body}\n}`);
  };
  mat.customProgramCacheKey = () => key;
  mat.userData.setCubit = (c: number) => { u.uSCubit.value = c; };
  return mat;
}

/** Dressed or weathered timber. Grain runs along world X or Z (whichever the face is not facing) and along Y on posts. */
export function timberMaterial(color: THREE.ColorRepresentation, cubit: () => number, weathered = false, post = false): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: weathered ? 0.82 : 0.6, metalness: 0 });
  // a post (a trunk standing upright): the grain runs up it. The figure is sampled on the trunk's own round (its smooth normal), so it is continuous all the
  // way about and has no seam, and each trunk, told apart by where its middle stands, has its own: long soft bands of heartwood, fine grain, a few checks.
  if (post) return patch(mat, `jtp2-${weathered ? 1 : 0}`, cubit, `
    vec2 rn = normalize(vSN.xz + 1e-5);
    float trunk = sh(floor((pc.xz - rn * 0.69) * 0.5 + 0.37)) * 40.0;
    float fade = 1.0 - smoothstep(0.02, 0.09, length(fwidth(pc)));
    float wander = sn(vec2(trunk, pc.y * 0.13)) * 0.35;
    float figure = sn(rn * 2.3 + vec2(trunk + wander, pc.y * 0.05));
    float grain = mix(0.5, sn(rn * 13.0 + vec2(trunk, pc.y * 0.16 + wander)) * 0.6 + sn(rn * 31.0 + vec2(trunk, pc.y * 0.4)) * 0.4, fade);
    float check = smoothstep(0.90, 0.97, sn(rn * 19.0 + vec2(trunk * 1.7, pc.y * 0.11))) * fade;
    vec3 c = diffuseColor.rgb * (0.86 + 0.26 * grain) * mix(vec3(0.84, 0.80, 0.76), vec3(1.07, 1.05, 1.0), figure) * (0.94 + 0.12 * sh(vec2(trunk, 3.0)));
    c *= 1.0 - check * 0.30;
    diffuseColor.rgb = c;`);
  return patch(mat, `jt-${weathered ? 1 : 0}`, cubit, `
    vec2 g = an.y > 0.6 ? pc.xz : (an.x > an.z ? vec2(pc.z, pc.y) : vec2(pc.x, pc.y));
    // along-grain coordinate: the longer world axis of the piece is not known per fragment, so grain is laid along
    // the horizontal for beams and boards and stretched in y for posts by mixing both.
    float grain = sn(vec2(g.x * 0.35, g.y * 9.0)) * 0.6 + sn(vec2(g.x * 1.3, g.y * 23.0)) * 0.4;
    float check = smoothstep(0.92, 0.97, sn(vec2(g.x * 0.2, g.y * 31.0)));
    float board = sn(vec2(floor(g.y * 3.0), 3.1));
    vec3 c = diffuseColor.rgb * (0.86 + grain * 0.22) * (0.94 + board * 0.1);
    c *= 1.0 - check * ${weathered ? '0.35' : '0.18'};
    ${weathered ? 'c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.02, 0.98, 0.92), 0.25);' : ''}
    diffuseColor.rgb = c;`);
}

/** Lime plaster or mud plaster on walls and flat roofs; stained low down, patched. */
export function plasterMaterial(color: THREE.ColorRepresentation, cubit: () => number, mud = false, groundY = -1e9): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: mud ? 0.93 : 0.86, metalness: 0 });
  return patch(mat, `jp-${mud ? 1 : 0}-${groundY > -1e8 ? 1 : 0}`, cubit, `
    vec2 g = an.y > 0.6 ? pc.xz : (an.x > an.z ? pc.zy : pc.xy);
    float sweep = sn(g * vec2(1.6, 0.7)) * 0.5 + sn(g * 4.0) * 0.3 + sn(g * 0.25) * 0.2;
    float patchy = smoothstep(0.55, 0.75, sn(g * 0.45 + 7.0));
    vec3 c = diffuseColor.rgb * (0.9 + sweep * 0.14) * (1.0 - patchy * 0.06);
    ${mud ? 'float straw = step(0.985, sh(floor(g * 22.0))); c = mix(c, c * vec3(1.18, 1.12, 0.9), straw * 0.6);' : 'float crack = smoothstep(0.985, 1.0, sn(g * vec2(6.0, 0.6))); c *= 1.0 - crack * 0.12;'}
    float low = 1.0 - smoothstep(0.0, 1.8, pc.y - ${groundY > -1e8 ? groundY.toFixed(2) : 'pc.y + 9.0'});
    c *= mix(1.0, 0.8, low * (an.y < 0.6 ? 1.0 : 0.0));
    diffuseColor.rgb = c;`);
}

/** Ivory veneer (1 Kgs 10:18; walks spec §4.2 D): panels and plaques 15–30 cm with visible joints, warm cream, subtle grain,
 *  a faint warm wrap at the plaque edges — not a solid block, and no border pattern that could tile into a cross. */
export function ivoryMaterial(cubit: () => number, color: THREE.ColorRepresentation = '#efe4c8'): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0 });
  return patch(mat, 'jiv', cubit, `
    vec2 g = an.y > 0.6 ? pc.xz : (an.x > an.z ? pc.zy : pc.xy);
    // plaques: 0.5 c (≈ 22 cm) wide, 0.38 c tall, bonded by half a plaque per row
    vec2 pl = vec2(0.5, 0.38);
    float row = floor(g.y / pl.y);
    vec2 q = vec2(g.x + row * 0.25, g.y) / pl;
    vec2 id = floor(q), f = fract(q);
    float edge = min(min(f.x, 1.0 - f.x) * pl.x, min(f.y, 1.0 - f.y) * pl.y);
    float joint = 1.0 - smoothstep(0.0, max(0.002, fwidth(edge)), edge);
    float grain = sn(vec2(g.x * 3.0, g.y * 40.0)) * 0.5 + sn(vec2(g.x * 11.0, g.y * 90.0)) * 0.5;
    float tone = 0.96 + sh(id) * 0.07;
    vec3 c = diffuseColor.rgb * tone * (0.95 + grain * 0.08);
    c *= 1.0 - joint * 0.045;
    diffuseColor.rgb = c;`);
}

/** Rubble, rough stone and rock: clumps with a speckle. */
export function roughStoneMaterial(color: THREE.ColorRepresentation, cubit: () => number): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.93, metalness: 0 });
  return patch(mat, 'jr', cubit, `
    float n = sn(pc.xz * 3.0 + pc.y * 2.0) * 0.6 + sn(pc.xy * 7.0) * 0.4;
    diffuseColor.rgb *= 0.82 + n * 0.3;`);
}

/** Cubit-sized masonry shell. Door and high windows are holes with recessed
 * timber backing, rather than black rectangles pasted onto a solid box. */
export function houseShellParts(w: number, h: number, d: number) {
  type Part = { name: string; x: number; y: number; z: number; w: number; h: number; d: number; finish: 'stone'|'roof'|'timber' };
  const parts: Part[]=[];
  const add=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,finish:Part['finish']='stone')=>parts.push({name,x,y,z,w,h,d,finish});
  const t=.65,front=-d/2+t/2,doorH=Math.min(3.9,h*.6),windowY=h-2.4;
  add('rear masonry',0,0,d/2-t/2,w,h,t);
  for(const side of [-1,1])add('side masonry',side*(w/2-t/2),0,0,t,h,d-t*2);
  const openings=[{x0:-.9,x1:.9,y0:0,y1:doorH},...[-1,1].map(side=>({x0:side*w*.3-.4,x1:side*w*.3+.4,y0:windowY,y1:windowY+.7}))];
  const xs=[-w/2,...openings.flatMap(o=>[o.x0,o.x1]),w/2].sort((a,b)=>a-b);
  const ys=[0,doorH,windowY,windowY+.7,h].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++) {
    const x=(xs[i-1]!+xs[i]!)/2,y=(ys[j-1]!+ys[j]!)/2;
    if(openings.some(o=>x>o.x0&&x<o.x1&&y>o.y0&&y<o.y1))continue;
    add('front masonry',x,ys[j-1]!,front,xs[i]!-xs[i-1]!,ys[j]!-ys[j-1]!,t);
  }
  for(const [i,o]of openings.entries())add(i?'window shutter':'recessed door',(o.x0+o.x1)/2,o.y0,-d/2+t+.1,o.x1-o.x0,o.y1-o.y0,.15,'timber');
  add('flat roof',0,h,0,w+.3,.4,d+.3,'roof');
  for(const [x,z,pw,pd]of [[0,-d/2+.225,w,.45],[0,d/2-.225,w,.45],[-w/2+.225,0,.45,d],[w/2-.225,0,.45,d]] as const)add('roof parapet',x,h+.4,z,pw,1.1,pd);
  return parts;
}

/** A masonry block with a plinth, a cornice, a roof slab with a parapet and a facade of real openings, in cubits, centred on
 * x = z = 0 and standing on y = 0. The long face toward +z (the temple court) is cut into window bays with timber shutters set
 * back in the thickness of the wall, so the openings read as reveals rather than as black rectangles pasted on. */
export function massingParts(w: number, h: number, d: number, bays = Math.max(2, Math.round(w / 9))) {
  type Part = { name: string; x: number; y: number; z: number; w: number; h: number; d: number; finish: 'stone' | 'roof' | 'timber' };
  const parts: Part[] = [];
  const add = (name: string, x: number, y: number, z: number, pw: number, ph: number, pd: number, finish: Part['finish'] = 'stone') => parts.push({ name, x, y, z, w: pw, h: ph, d: pd, finish });
  const t = 1.6, plinth = Math.min(1.4, h * .08), corniceH = Math.min(1.2, h * .06);
  add('plinth', 0, 0, 0, w + 1.2, plinth, d + 1.2);
  add('rear masonry', 0, 0, -d / 2 + t / 2, w, h, t);
  for (const side of [-1, 1]) add('side masonry', side * (w / 2 - t / 2), 0, 0, t, h, d - 2 * t);
  const winW = Math.min(2.2, w / bays * .3), winH = Math.min(5, h * .3), sill = h * .45, door = Math.min(8, h * .45);
  const pitch = w / bays;
  const openings = [] as { x0: number; x1: number; y0: number; y1: number }[];
  for (let i = 0; i < bays; i++) {
    const cx = -w / 2 + pitch * (i + .5);
    if (i === Math.floor(bays / 2)) openings.push({ x0: cx - 1.6, x1: cx + 1.6, y0: plinth, y1: door });
    else openings.push({ x0: cx - winW / 2, x1: cx + winW / 2, y0: sill, y1: sill + winH });
  }
  const xs = [-w / 2, ...openings.flatMap((o) => [o.x0, o.x1]), w / 2].sort((a, b) => a - b);
  const ys = [0, ...openings.flatMap((o) => [o.y0, o.y1]), h].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
  const front = d / 2 - t / 2;
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const x = (xs[i - 1]! + xs[i]!) / 2, y = (ys[j - 1]! + ys[j]!) / 2;
    if (openings.some((o) => x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1)) continue;
    if (xs[i]! - xs[i - 1]! < .02 || ys[j]! - ys[j - 1]! < .02) continue;
    add('front masonry', x, ys[j - 1]!, front, xs[i]! - xs[i - 1]!, ys[j]! - ys[j - 1]!, t);
  }
  for (const o of openings) add('recessed shutter', (o.x0 + o.x1) / 2, o.y0, d / 2 - t + .15, o.x1 - o.x0, o.y1 - o.y0, .2, 'timber');
  add('cornice', 0, h - corniceH, 0, w + .8, corniceH, d + .8);
  add('roof slab', 0, h, 0, w + .4, .5, d + .4, 'roof');
  const pT = .6, pH = 1.3;
  for (const [x, z, pw, pd] of [[0, -d / 2 + pT / 2, w, pT], [0, d / 2 - pT / 2, w, pT], [-w / 2 + pT / 2, 0, pT, d], [w / 2 - pT / 2, 0, pT, d]] as const) add('roof parapet', x, h + .5, z, pw, pH, pd, 'roof');
  return parts;
}
