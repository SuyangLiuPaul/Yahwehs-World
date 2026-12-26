import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import './fixtures/walk-builders.ts';
import { installCherubFiles } from './fixtures/cherub-glbs.ts';

const { loadCherubMesh, loadOracleCherub, plateFillet } = await import('../../src/walk/cherub-mesh.ts');
const { standCherubim, seatCherubim, coverGold } = await import('../../src/walk/cherubim.ts');
const { buildArkChest } = await import('../../src/structures/ark-chest.ts');
const { buildTemple } = await import('../../src/walk/temple.ts');
const C = .445;
const near = (a: number,b: number,tol: number) => assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b} ± ${tol}`);

// Locate features in shipped glTF axes independently of the runtime yaw,
// placement and neck bend. Track these same surface points into each placed mesh.
async function readLandmarks(pose: 'standing'|'kneeling') {
  const bytes = readFileSync(new URL('../../public/models/cherubim/cherub-'+pose+'.glb',import.meta.url));
  const header = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  for (const name of ['KHR_mesh_quantization','EXT_meshopt_compression']) assert.ok(header.extensionsRequired.includes(name));
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'');
  const mesh = gltf.scene.getObjectByProperty('isMesh',true) as THREE.Mesh;
  mesh.updateWorldMatrix(true,false);
  const p = mesh.geometry.getAttribute('position');
  const verts = Array.from({length:p.count},(_,i) => new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));
  const standing = pose==='standing';
  const bounds = new THREE.Box3().setFromPoints(verts);
  const size = bounds.getSize(new THREE.Vector3());
  near(bounds.min.y,0,.001); near(size.y,1,.001);
  near(size.x,standing ? .331 : .5305,.002); near(size.z,standing ? .2365 : .664,.002);
  const tris = mesh.geometry.index!.count/3;
  assert.ok(tris>=40000 && tris<=60000);
  function front(lo: number,hi: number,xMin: number,xMax: number) {
    let best = -1;
    verts.forEach((p,i) => {
      if (p.x>=xMin && p.x<=xMax && p.y>=lo && p.y<=hi && (best<0 || p.z>verts[best]!.z)) best=i;
    });
    assert.ok(best>=0, 'anatomical box contains vertices');
    return best;
  }
  const y = standing ? .891 : .800;
  mesh.material = new THREE.MeshBasicMaterial({side: THREE.DoubleSide});
  function faceSurface(x: number) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x,y,1),new THREE.Vector3(0,0,-1));
    const hit = ray.intersectObject(mesh)[0];
    assert.ok(hit?.face && hit.barycoord,'nose-height ray crosses the sculpt');
    return {z: hit.point.z, triangle: hit.face, weights: hit.barycoord};
  }
  const nose = faceSurface(0), cheeks = [faceSurface(-.027),faceSurface(.027)];
  for (const cheek of cheeks) assert.ok(nose.z-cheek.z>.012,'nose projects beyond cheek');
  const chin = standing ? front(.845,.856,-.014,.014) : front(.747,.759,-.014,.014);
  const band = standing ? front(.94,.963,-.014,.014) : front(.896,.924,-.014,.014);
  return { verts, nose, cheeks, chin, band, knee: front(.115,.145,-.13,.13), hip: front(.36,.40,-.13,.13) };
}

const oracle = await readLandmarks('standing'), cover = await readLandmarks('kneeling');
const point = (m: THREE.Mesh,i: number) => m.localToWorld(new THREE.Vector3().fromBufferAttribute(m.geometry.getAttribute('position'),i));
function assertFacing(mesh: THREE.Mesh, marks: typeof cover, sign: number) {
  function placed({triangle,weights}: typeof marks.nose) {
    return point(mesh,triangle.a).multiplyScalar(weights.x)
      .addScaledVector(point(mesh,triangle.b),weights.y)
      .addScaledVector(point(mesh,triangle.c),weights.z);
  }
  const face = placed(marks.nose).sub(placed(marks.cheeks[0]!).lerp(placed(marks.cheeks[1]!),.5));
  assert.ok(sign*face.x > .01*face.length() && sign*face.x > Math.abs(face.z),'nose faces along the long axis');
  if (marks===cover) assert.ok(sign*(point(mesh,marks.knee).x-point(mesh,marks.hip).x)>.1*C,'knees point inward');
}
function bodyBounds(mesh: THREE.Mesh, from = 0, to = mesh.geometry.userData.bodyCount) {
  const box = new THREE.Box3();
  for (let i=from;i<to;i++) box.expandByPoint(point(mesh,i));
  return box;
}
function assertCoverPlacement(mesh: THREE.Mesh, plateTop: number) {
  const b = bodyBounds(mesh);
  const back = Math.max(Math.abs(b.min.x),Math.abs(b.max.x));
  assert.ok((1.25*C-back)/C >= .04 && (1.25*C-back)/C <= .06,'end bead clearance');
  const hem = bodyBounds(mesh,0,cover.verts.length);
  assert.ok(Math.abs(hem.min.y-plateTop) <= .01*C,'robe touches actual lid');
  const fillet = bodyBounds(mesh,cover.verts.length);
  near(fillet.min.y,plateTop,1e-6*C);
  assert.ok(fillet.max.y >= plateTop+.01*C && fillet.max.y <= plateTop+.021*C,'roll meets cut robe');
  near((b.max.y-plateTop)/C,.60,.001);
  assert.ok((b.max.x-b.min.x)/(.6*C)>=.60 && (b.max.x-b.min.x)/(.6*C)<=.70);
}

test('a failed fetch leaves both original pairs visible; a retry with only man.glb builds both B3 figures', async () => {
  const oldChest = buildArkChest(C), gold = new THREE.MeshStandardMaterial();
  const originalPair = oldChest.children.filter(o => o.userData.shimmer);
  const ghost = gold.clone(), templ = new THREE.Group();
  const spots = [-1,1].map(side=>new THREE.Vector3(0,0,side*5*C));
  assert.equal(await standCherubim(templ,spots,C,gold,ghost),false);
  assert.equal(ghost.visible,true);
  assert.equal(await seatCherubim(oldChest,C,gold),false);
  assert.deepEqual(oldChest.children.filter(o=>o.userData.shimmer),originalPair);
  assert.ok(originalPair.every(o=>o.visible && o.children.length>0));

  installCherubFiles();
  const files = GLTFLoader.prototype.load;
  GLTFLoader.prototype.load = function(url,onLoad,progress,onError) {
    if (url.includes('/cherubim/')) { queueMicrotask(()=>onError?.(new Error('missing packed body'))); return; }
    return files.call(this,url,onLoad,progress,onError);
  };
  try {
    assert.equal(await standCherubim(templ,spots,C,gold,ghost),true);
    assert.equal(await seatCherubim(oldChest,C,gold),true);
    const coded: THREE.Mesh[] = [];
    for (const parent of [templ,oldChest]) parent.traverse(o=>{if(o.userData.cherub) coded.push(o as THREE.Mesh);});
    assert.equal(coded.length,4);
    for (const m of coded) {
      assert.ok(m.geometry.userData.bodyCount>10000 && !m.geometry.userData.modelled);
      assert.equal(m.material,gold);
    }
    assert.equal(ghost.visible,false);
  } finally { GLTFLoader.prototype.load = files; }
});

test('the real oracle holds the carved pair: heads level, facing the house, ten cubits high, outer wing tips on the walls and inner tips meeting (1 Kgs 6:23-27; 2 Chr 3:10-13)', async () => {
  installCherubFiles();
  const bytes = readFileSync(new URL('../../public/models/cherubim/cherub-oracle.glb',import.meta.url));
  const { asset } = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  assert.equal(asset.extras.headBowed,false); assert.equal(asset.extras.wingsIncluded,true);
  const temple = buildTemple(C);
  await temple.ready;
  const figures = temple.group.children.filter(o=>o.userData.cherub==='standing') as THREE.Mesh[];
  assert.equal(figures.length,2);
  const { geometry } = await loadOracleCherub(), raw = geometry.getAttribute('position');
  const boxes = figures.map(m=>{
    assert.equal(m.geometry.userData.carved,true);
    const p = m.geometry.getAttribute('position');
    assert.equal(p.count,raw.count);
    // only scaled: no bow, no added wing, nothing turned
    for (let i=0;i<p.count;i+=97) { near(p.getX(i),raw.getX(i)*C,1e-5); near(p.getY(i),raw.getY(i)*C,1e-5); near(p.getZ(i),raw.getZ(i)*C,1e-5); }
    near(m.rotation.x,0,1e-9); near(m.rotation.y,0,1e-9); near(m.rotation.z,0,1e-9);
    // the face is on the side of the house (+x): the robe's front and the feet reach further forward than the back of the body
    let front=0, back=0;
    for (let i=0;i<m.geometry.userData.bodyCount;i++) { front=Math.max(front,p.getX(i)); back=Math.min(back,p.getX(i)); }
    assert.ok(front>-back);
    const b = new THREE.Box3().setFromObject(m);
    near((b.max.y-b.min.y)/C,10,.002); near(b.min.y/C,.15,.001);
    assert.equal((m.material as THREE.MeshStandardMaterial).emissive.getHex(),0);
    return b;
  }).sort((a,b)=>a.min.z-b.min.z);
  near(boxes[0]!.min.z/C,-10,.002); near(boxes[0]!.max.z/C,0,.002);
  near(boxes[1]!.min.z/C,0,.002); near(boxes[1]!.max.z/C,10,.002);
});

test('both cover noses and knees point inward; the robe and rounded join touch the actual plate at each end', async () => {
  installCherubFiles();
  const chest = buildArkChest(C), gold = coverGold(chest);
  const lid = new THREE.Box3();
  chest.traverse(o=>{if(o.userData.arkPart==='body') lid.union(new THREE.Box3().setFromObject(o));});
  assert.equal(await seatCherubim(chest,C,gold),true);
  const pair = chest.children.filter(o=>o.userData.shimmer);
  assert.equal(pair.length,2);
  assert.ok(pair[0]!.position.x*pair[1]!.position.x<0);
  const inclination = (marks: typeof cover) => {
    const v = marks.verts[marks.band]!.clone().sub(marks.verts[marks.chin]!);
    return THREE.MathUtils.radToDeg(Math.atan2(v.z,v.y));
  };
  // The chin-to-forehead line on the unposed standing sculpt is our upright reference.
  const sourceBow = inclination(cover)-inclination(oracle);
  near(sourceBow,24,2);
  for (const group of pair) {
    const mesh = group.children[0] as THREE.Mesh, sign = -Math.sign(group.position.x);
    assert.equal(mesh.geometry.userData.modelled,true);
    assert.equal(mesh.material,gold);
    assertFacing(mesh,cover,sign);
    assertCoverPlacement(mesh,lid.max.y);
    const axis = point(mesh,cover.band).sub(point(mesh,cover.chin));
    near(THREE.MathUtils.radToDeg(Math.atan2(sign*axis.x,axis.y)),inclination(cover),.01);
    assert.ok(mesh.geometry.index!.count/3<=72000);
    // Exercise the same assertions against three actual scene mutations.
    const wrong = group.clone(), mutant = wrong.children[0] as THREE.Mesh;
    wrong.rotateY(Math.PI);
    assert.throws(()=>assertFacing(mutant,cover,sign),/nose faces/);
    wrong.rotation.copy(group.rotation); wrong.position.x+=sign*.08*C;
    assert.throws(()=>assertCoverPlacement(mutant,lid.max.y),/end bead clearance/);
    wrong.position.copy(group.position); wrong.position.y+=.02*C;
    assert.throws(()=>assertCoverPlacement(mutant,lid.max.y),/robe touches/);
  }
});

test('each actual wing starts in the back surface of its measured shoulder section', async () => {
  installCherubFiles();
  const { standingCherubGeometry,kneelingCherubGeometry } = await import('../../src/walk/cherubim.ts');
  for (const pose of ['standing','kneeling'] as const) {
    const source = await loadCherubMesh(pose), standing = pose==='standing';
    const g = standing ? standingCherubGeometry(source,C) : kneelingCherubGeometry(source,C,1.025*C,.75*C);
    const p = g.getAttribute('position'), height = (standing ? 10 : .6)*C;
    const casting = new THREE.Mesh(g,new THREE.MeshBasicMaterial({side: THREE.DoubleSide}));
    const sculptCount = source.geometry.getAttribute('position').count;
    const rootList = g.userData.wingRoots as THREE.Vector3[];
    assert.equal(rootList.length,2);
    for (const root of rootList) {
      near(root.y/height,standing ? .78 : .74,.004);
      near(Math.abs(root.z)/height,standing ? .075 : .11,.002);
      const ray = new THREE.Raycaster(new THREE.Vector3(g.boundingBox!.min.x-height,root.y,root.z),
        new THREE.Vector3(1,0,0));
      const hits = ray.intersectObject(casting).filter(hit => hit.face!.a < sculptCount);
      assert.ok(hits.length >= 2,'the fore-aft line crosses both shoulder surfaces');
      const rear = hits[0]!.point.x, front = hits[hits.length-1]!.point.x;
      assert.ok(front-rear>.09*height && root.x<(front+rear)/2,'behind the shoulder midline');
      assert.ok(root.x>=rear-.002*height && root.x<=rear+.012*height,'seated in the back');
      near((root.x-rear)/height,.005,.0001);
      let gap=Infinity;
      for (let i=g.userData.bodyCount;i<p.count;i++) {
        const v=new THREE.Vector3().fromBufferAttribute(p,i);
        gap=Math.min(gap,v.distanceTo(root));
      }
      assert.ok(gap<.012*height,'wing geometry reaches the measured root');
    }
  }
});

test('the raised lip of the plate fillet sits inside the cut hem at every sampled angle', async () => {
  installCherubFiles();
  const source = await loadCherubMesh('kneeling'), scale = .6*C;
  const body = source.geometry.clone().scale(scale,scale,scale);
  const robe = new THREE.Mesh(body,new THREE.MeshBasicMaterial({side: THREE.DoubleSide}));
  const p = plateFillet(body,C).getAttribute('position');
  let samples = 0;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) <= .0101*C) continue;
    const lip = new THREE.Vector3().fromBufferAttribute(p,i);
    const outward = new THREE.Vector3(lip.x,0,lip.z).normalize();
    const outside = outward.clone().multiplyScalar(C).setY(lip.y);
    const ray = new THREE.Raycaster(outside,outward.clone().negate());
    const hit = ray.intersectObject(robe)[0];
    assert.ok(hit,'the robe crosses the radial line at lip height');
    near(hit.point.sub(lip).dot(outward)/C,.002,.00001);
    samples++;
  }
  assert.equal(samples,128);
});

// Round 6 B5 item 2 (ROUND6-PHASEB4B-REVIEW 3.2, section 5): mesh-quality rows asserted on the PACKED bodies, whatever TRELLIS gave. Sources come from
// scripts/cherub-mesh-sources/clean-trellis.py; the same definitions are in mesh-metrics.py. Y is up in the packed files, so bands are by y.
async function packedGeometry(pose: 'standing'|'kneeling') {
  const bytes = readFileSync(new URL('../../public/models/cherubim/cherub-'+pose+'.glb',import.meta.url));
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'');
  const mesh = gltf.scene.getObjectByProperty('isMesh',true) as THREE.Mesh;
  mesh.updateWorldMatrix(true,false);
  return mesh;
}
export function meshQuality(mesh: THREE.Mesh) {
  const g = mesh.geometry, pos = g.getAttribute('position'), nor = g.getAttribute('normal'), index = g.index!.array;
  assert.ok(nor && nor.count===pos.count,'NORMAL present');
  const P = pos.count, n = index.length/3, normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const world = Array.from({length:P},(_,i) => new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld));
  const normals = Array.from({length:P},(_,i) => new THREE.Vector3().fromBufferAttribute(nor,i).applyMatrix3(normalMatrix).normalize());
  const edges = new Map<number,number[]>(), zc = new Float64Array(n), fnorm: THREE.Vector3[] = [];
  let flipped = 0, sliver = 0, hair = 0;
  for (let f=0;f<n;f++) {
    const [i,j,k] = [index[3*f]!,index[3*f+1]!,index[3*f+2]!], a = world[i]!, b = world[j]!, c = world[k]!;
    for (const [p,q] of [[i,j],[j,k],[k,i]] as const) { const key = Math.min(p,q)*P+Math.max(p,q); (edges.get(key) ?? edges.set(key,[]).get(key)!).push(f); }
    const cross = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(b,a),new THREE.Vector3().subVectors(c,a)), twice = cross.length();
    fnorm.push(cross.divideScalar(Math.max(twice,1e-30)));
    zc[f] = (a.y+b.y+c.y)/3;
    if (fnorm[f]!.dot(normals[i]!.clone().add(normals[j]!).add(normals[k]!)) < 0) flipped++;   // winding against its own vertex normals
    const longest = Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a));
    if (longest*longest/Math.max(twice,1e-30) > 8 || twice/2 < 1e-14) sliver++;
    if (zc[f]! > .87) hair++;
  }
  let boundary = 0, nonManifold = 0; const dihedral: number[] = [];
  for (const faces of edges.values()) {
    if (faces.length===1) boundary++;
    else if (faces.length>2) nonManifold++;
    else {
      const [f,h] = faces as [number,number], z = (zc[f]!+zc[h]!)/2;
      if (z>.1 && z<.5) dihedral.push(Math.acos(Math.min(1,Math.max(-1,fnorm[f]!.dot(fnorm[h]!))))*180/Math.PI);
    }
  }
  dihedral.sort((x,y)=>x-y);
  return {triangles: n, boundary, nonManifold, flipped: flipped/n, sliver: sliver/n, hair: hair/n, robeDihedralMedian: dihedral[dihedral.length>>1]!};
}
for (const pose of ['standing','kneeling'] as const) test(`${pose} packed body is closed, manifold, consistently wound, smooth and within its triangle budget`, async () => {
  const q = meshQuality(await packedGeometry(pose));
  assert.equal(q.boundary,0,'boundary edges');
  assert.equal(q.nonManifold,0,'non-manifold edges');
  assert.ok(q.flipped < .005,`flipped share ${q.flipped}`);
  assert.ok(q.sliver < .08,`aspect > 8 share ${q.sliver}`);
  assert.ok(q.robeDihedralMedian < 12,`robe-band dihedral median ${q.robeDihedralMedian}`);
  assert.ok(q.hair <= .15,`hair share of triangles ${q.hair}`);
  assert.ok(q.triangles >= 40000 && q.triangles <= 60000);
});
