import * as THREE from 'three';

// Metres from the hearth floor. On the grate the ash banks up only under the wood.
export function altarHearth(width: number, depth: number, logScale: number, seed: number, rise = .24) {
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const s = Math.min(logScale, Math.min(width, depth) / 2.8);
  const positions: number[] = [], colours: number[] = [], heat: number[] = [], indices: number[] = [];
  function vertex(x: number, y: number, z: number, colour: THREE.Color, ember = 0) {
    positions.push(x, y, z);
    colours.push(colour.r, colour.g, colour.b);
    return heat.push(ember) - 1;
  }

  // Crowd the samples round the fire. The outermost row meets the bronze on all four sides.
  const axis = (i: number, span: number) => {
    const t = i === 0 || i === 32 ? i - 16 : i - 16 + (rand() - .5) * .65;
    const inner = Math.min(1.24 * s, span * .32), d = Math.abs(t) / 8;
    return Math.sign(t) * (d <= 1 ? d * inner : inner + (span / 2 - inner) * (d - 1));
  };
  const ash = new THREE.Color(0x938b7e), char = new THREE.Color(0x292526);
  const smooth = THREE.MathUtils.smoothstep;
  for (let j = 0; j <= 32; j++) for (let i = 0; i <= 32; i++) {
    const x = axis(i, width), z = axis(j, depth), r = Math.hypot(x, z) / s;
    const ripple = Math.sin(x * 4 + z * 2) * Math.cos(z * 5 - x);
    const bank = 1 - smooth(r + .06 * ripple, .52, Math.min(width, depth) * .4 / s);
    const y = rise * bank + (.028 + .013 * ripple + .047 * rand()) * s;
    const grey = smooth(r + .5 * rand() + .18 * ripple, .76, 2.25);
    const tint = char.clone().lerp(ash, grey).multiplyScalar(.24 + .55 * THREE.MathUtils.lerp(rand(), .5, .55 * smooth(r, 1.6, 4)) + .17 * ripple);   // the wide bed's long facets streaked
    vertex(x, y, z, tint, (1 - smooth(r, .71, 1.04)) * (.12 + .88 * rand() ** .6));
  }

  // Each clinker rises out of a shared trough. Only the very bottom of a hot seam emits.
  // 2048 bed triangles + 10 per lump (256 central, 64 scattered) + 7 × 104 for wood.
  let fragments = 0;
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
    const a = j * 33 + i, corners = [a, a + 33, a + 34, a + 1];
    const centre = new THREE.Vector3();
    for (const k of corners) centre.add(new THREE.Vector3().fromArray(positions, 3 * k));
    centre.multiplyScalar(.25);
    const r = Math.hypot(centre.x, centre.z) / s;
    const inner = i >= 8 && i < 24 && j >= 8 && j < 24;
    const coal = inner ? r < 1.1 + rand() * .52 : rand() < .085 && fragments < 64;
    if (!coal) {
      if (rand() < .5) indices.push(a, a + 33, a + 34, a, a + 34, a + 1);
      else indices.push(a, a + 33, a + 1, a + 1, a + 33, a + 34);
      continue;
    }
    if (!inner) fragments++;
    const h = (.04 + rand() * .085) * s * (inner ? 1 : .65);
    const tint = char.clone().lerp(ash, rand() ** 3 * (.36 + .48 * smooth(r, .48, 1.5)));
    const peak = vertex(centre.x, centre.y + h, centre.z, tint);
    for (const k of corners) {
      const p = new THREE.Vector3().fromArray(positions, 3 * k).lerp(centre, (inner ? .14 : .52) + rand() * .32);
      vertex(p.x, p.y + h * (.3 + rand() * .6), p.z, tint.clone().multiplyScalar(.4 + rand() * .65));
    }
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4, b = peak + 1 + k, c = peak + 1 + n;
      indices.push(corners[k]!, corners[n]!, b, b, corners[n]!, c, b, c, peak);
    }
  }

  // Split billets, flat underneath, with a ridge of exposed grain and burnt ends. Lev 1:7–8.
  // Cross section: across, up, fraction of clean wood.
  const profile = [[-.3,0,0], [-.48,.18,0], [-.4,.82,.44], [-.16,1,1], [-.08,.89,.06], [.02,.96,.86],
    [.4,.8,.67], [.51,.34,0], [.27,0,0]] as const;
  const skew = (rand() - .5) * .45, n = profile.length;
  for (let course = 0; course < 2; course++) for (let i = 0; i < 4 - course; i++) {
    const angle = skew + course * Math.PI / 2 + (rand() - .5) * .1 + (i % 2) * Math.PI;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const offset = ((i - (3 - course) / 2) * .24 + (rand() - .5) * .035) * (i % 2 ? -1 : 1);
    const length = 1.18 + rand() * .38, thick = .155 + rand() * .035, shift = (rand() - .5) * .16;
    const wood = new THREE.Color(0xbf814e).multiplyScalar(.55 + rand() * .55);
    const start = heat.length;
    for (const t of [-.5, -.41, -.2, .14, .39, .5]) {
      const ring = heat.length;
      for (const [u, v, grain] of profile) {
        const x = shift + length * t + (rand() - .5) * .04, z = offset + u * thick * (.94 + rand() * .18);
        const y = .078 + .145 * course + v * thick + (rand() - .5) * .012;
        const tint = char.clone().multiplyScalar(.52 + rand());
        if (Math.abs(t) < .5) tint.lerp(wood, grain * (.22 + .78 * rand()));
        vertex((x * cos - z * sin) * s, rise + y * s, (x * sin + z * cos) * s, tint);
      }
      if (ring !== start) for (let k = 0; k < n; k++) {
        const b = ring + k, c = ring + (k + 1) % n;
        indices.push(b - n, c - n, b, b, c - n, c);
      }
    }
    const last = heat.length - n;
    for (let k = 1; k < n - 1; k++) indices.push(start, start + k + 1, start + k, last, last + k, last + k + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('heat', new THREE.Float32BufferAttribute(heat, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float heat; varying float vHeat;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeat = heat;');
    shader.fragmentShader = 'varying float vHeat;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance += vec3(.85, .13, .015) * vHeat * vHeat;');
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Altar hearth';
  mesh.userData.dynamic = mesh.userData.noCast = true;
  mesh.userData.fireY = rise + .29 * s;   // root the tongues inside the upper course
  return mesh;
}
