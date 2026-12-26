// Close-ups of the ark's animals and their fittings, from the nave, in Chrome: for looking at clipping and floating.
//   node scripts/ark-animals-closeups.mjs http://127.0.0.1:5290 handoff/ark-animals/shots/closeups
// Each target is "mesh name:instance:distance:height" (the camera stands `distance` m toward the nave from the instance).
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const [, , base = 'http://127.0.0.1:5290', dir = 'handoff/ark-animals/shots/closeups'] = process.argv;
await mkdir(dir, { recursive: true });
const TARGETS = (process.argv[4] ? process.argv[4].split(',') : [
  'animals-fitting:crate:0:2.0:0.9', 'animals-fitting:crate:3:2.0:0.9', 'animals-fitting:cage:0:2.0:0.9', 'animals-fitting:cage:2:2.0:0.9',
  'animals-fitting:pen:0:2.6:1.2', 'animals-fitting:pen:5:2.6:1.2', 'animals-fitting:pen:8:2.6:1.2',
  'animals:bison:0:3.4:1.4', 'animals:sheep:0:3.0:1.4', 'animals:ibex:0:3.0:1.4', 'animals:elk:0:3.6:1.5', 'animals:reindeer:3:3.0:1.4',
  'animals:wolf:0:3.0:1.4', 'animals:rabbit:0:2.6:1.2', 'animals:fox:0:2.6:1.2', 'animals:hawk:0:2.6:1.2',
]);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
await page.goto(`${base}/ark.html?capture=1&stop=4`);
await page.waitForFunction(() => document.body.dataset.capture === 'settled', null, { timeout: 180000 });
await page.waitForTimeout(500);
for (const [i, t] of TARGETS.entries()) {
  const [name, kind, idx, dist, h] = t.split(':');
  const data = await page.evaluate(({ name, kind, idx, dist, h }) => {
    const a = globalThis.__ark; const THREE_Cam = a.camera.constructor;
    let target; a.scene.traverse((o) => { if (o.name === `${name === 'animals' ? 'animals:' + kind : 'animals-fitting:' + kind}` && o.isInstancedMesh) target = o; });
    if (!target) return { err: 'no mesh ' + t };
    a.scene.traverse((o) => { if (o.userData?.animalKind || o.userData?.animalFitting) o.visible = true; });
    const m = new a.camera.matrixWorld.constructor(); target.getMatrixAt(Math.min(+idx, target.count - 1), m); m.premultiply(target.matrixWorld);
    const p = { x: m.elements[12], y: m.elements[13], z: m.elements[14] };
    const side = p.z > 0 ? 1 : -1;
    const cam = new THREE_Cam(50, 960 / 600, 0.05, 200);
    cam.position.set(p.x + 0.4, p.y + +h, p.z - side * +dist);
    cam.lookAt(p.x, p.y + 0.3, p.z);
    a.renderer.setSize(960, 600, false);
    a.renderer.render(a.scene, cam);
    return { url: a.renderer.domElement.toDataURL('image/jpeg', 0.85), p, count: target.count };
  }, { name, kind, idx, dist, h });
  if (data.err) { console.log(data.err); continue; }
  const file = `${dir}/close-${String(i + 1).padStart(2, '0')}-${kind}-${idx}.jpg`;
  await (await import('node:fs/promises')).writeFile(file, Buffer.from(data.url.split(',')[1], 'base64'));
  console.log(file, JSON.stringify(data.p), data.count);
}
await browser.close();
