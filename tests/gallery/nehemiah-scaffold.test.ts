import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import './fixtures/walk-builders.ts';
import { walkerModel } from './fixtures/walker-models.ts';

const { nehemiahPlan, NEHEMIAH_DEFAULT_CUBIT: cubit, ringPoint, ringS, wallThick } = await import('../../src/walk/nehemiah.ts');
const { NEHEMIAH_TOUR } = await import('../../src/walk/nehemiah-tour.ts');
const { buildNehemiahWorks } = await import('../../src/walk/nehemiah-works.ts');
const { gltfLoader } = await import('../../src/walk/render/life.ts');
const { splitInstances } = await import('../../src/walk/phone-lod.ts');
const { lightmapTargets } = await import('../../src/walk/render/lightmap.ts');

for (const phone of [false, true]) test(`Nehemiah scaffold soles and timber budget (${phone ? 'phone' : 'desktop'})`, async t => {
  // Use the shipped, posed rigs. The collider fixture normally skips all model I/O.
  t.mock.method(gltfLoader(), 'loadAsync', (url: string) => walkerModel(url.split('/').pop()!.split('.')[0]!));
  const plan = nehemiahPlan();
  const works = buildNehemiahWorks({ plan, phone, cubit: () => cubit, avoid: NEHEMIAH_TOUR.map(s => [s]) });
  const crowd = works.crowds.building;
  await crowd.ready;
  crowd.update(12);
  works.building.scale.setScalar(cubit);
  works.building.updateMatrixWorld(true);
  const bucket = (name: string) => works.building.getObjectByName('building · ' + name) as THREE.InstancedMesh;
  const timber = ['pole', 'plank', 'lash', 'baulk'].map(bucket);
  for (const mesh of timber) mesh.geometry.computeBoundingBox();
  const boards = bucket('plank');
  const origin = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const ray = new THREE.Raycaster();
  const matrix = new THREE.Matrix4(), point = new THREE.Vector3();
  const workers = crowd.specs.filter(s => s.fixed && s.action !== 'guard' && s.action !== 'lever');   // the two guards are on the Broad Wall, the men at the levers on the ground
  assert.equal(workers.length, phone ? 21 : 32, 'after the tour camera exclusions');
  const remaining = new Set(workers);
  for (const body of crowd.children as THREE.InstancedMesh[]) {
    if (!body.userData.contactPerson) continue;
    for (let i = 0; i < body.count; i++) {
      body.getMatrixAt(i, matrix);
      point.setFromMatrixPosition(matrix);
      const worker = workers.find(s => Math.hypot(s.x - point.x, s.y - point.y, s.z - point.z) < 0.001);
      if (!worker) continue;
      remaining.delete(worker);
      // Work in the mason's wall-aligned frame, including on the diagonal west wall.
      const local = new THREE.Matrix4().makeRotationY(-worker.yaw)
        .multiply(new THREE.Matrix4().makeTranslation(-worker.x, -worker.y, -worker.z));
      const pose = matrix.clone().premultiply(local);
      const bounds = body.geometry.boundingBox!.clone().applyMatrix4(pose);
      const s = ringS(worker.x, worker.z), wall = ringPoint(s);
      const clearance = Math.hypot(worker.x - wall.x, worker.z - wall.z) - wallThick(s) / 2;
      assert.ok(clearance + bounds.min.z > 0, `worker ${worker.seed} intersects wall`);
      const deck = new THREE.Box3(), instance = new THREE.Matrix4(), box = new THREE.Box3();
      for (const mesh of timber) for (let j = 0; j < mesh.count; j++) {
        mesh.getMatrixAt(j, instance);
        box.copy(mesh.geometry.boundingBox!).applyMatrix4(instance.premultiply(local));
        if (mesh === boards && Math.abs(box.max.y) < .01 && box.distanceToPoint(origin) < 10) {
          deck.union(box);
        } else {
          assert.ok(!box.intersectsBox(bounds), `worker ${worker.seed} intersects ${mesh.name} ${j}`);
        }
      }
      // Measure both soles from the posed vertices, including the toes and heels.
      const soles = [new THREE.Vector3(0, Infinity, 0), new THREE.Vector3(0, Infinity, 0)];
      const positions = body.geometry.attributes.position!;
      for (let j = 0; j < positions.count; j++) {
        point.fromBufferAttribute(positions, j);
        const sole = soles[point.x < 0 ? 0 : 1]!;
        if (point.y < sole.y) sole.copy(point);
        point.applyMatrix4(pose);
        if (point.y * cubit < .06) {
          const margin = Math.min(point.x - deck.min.x, deck.max.x - point.x, point.z - deck.min.z, deck.max.z - point.z);
          assert.ok(margin * cubit >= .25, `worker ${worker.seed} near edge`);
        }
      }
      matrix.premultiply(body.matrixWorld);
      for (const sole of soles) {
        sole.applyMatrix4(matrix);
        ray.set(point.copy(sole).addScaledVector(down, -.1), down);
        const hit = ray.intersectObject(boards)[0];
        assert.ok(hit && Math.abs(hit.point.y - sole.y) <= .02, `worker ${worker.seed} at ${sole.toArray()}`);
      }
    }
  }
  assert.equal(remaining.size, 0, 'every scaffold worker was found at the authored stance');

  // Even bays hidden by the camera clearance rule have three continuous lifts.
  assert.equal(works.bays.length, 14);
  for (const [i, [a, b]] of works.bays.entries()) {
    const s = (a + b) / 2, w = ringPoint(s), { dx, dz, nx, nz } = w.seg;
    const centre = works.stationCentres[i]!;
    const face = Math.sign((centre.x - w.x) * nx + (centre.z - w.z) * nz);
    for (const lane of [-.8, 0, .8]) {
      const v = face * (wallThick(s) / 2 + 2.3 + lane);
      for (let u = a + 1.25 - s; u < b - 1 - s; u += .25) {
        point.set(w.x + dx * u + nx * v, plan.wallTop(s) + 5, w.z + dz * u + nz * v).multiplyScalar(cubit);
        ray.set(point, down);
        const hits = ray.intersectObject(boards);
        // At a lap the ray can also hit the buried lower tongue.
        const levels = hits.filter((h, j) => !j || hits[j - 1]!.distance < h.distance - .1);
        assert.equal(levels.length, 3, `station ${i}, lane ${lane}, u ${u}`);
      }
    }
  }

  assert.deepEqual(lightmapTargets([works.building]), []);
  // Original four buckets totalled 25,296 triangles and split into eight phone batches.
  const triangles = timber.reduce((n, m) => n + m.count * (m.geometry.index?.count ?? m.geometry.attributes.position!.count) / 3, 0);
  assert.ok(triangles <= 25296 + 6000, `${triangles} timber triangles`);
  if (phone) assert.ok(timber.flatMap(m => splitInstances(m)).length <= 8);
});
