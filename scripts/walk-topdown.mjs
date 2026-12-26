// Top-down capture of the cover pair (round 6 phase B2, run-list item 9; ROUND6-PHASEB1-REVIEW section 8 item 13).
// Debug only; changes no product code. Loads the stop (capture=1), finds the two cover cherubim by mesh name through the `__stage` hook, and holds
// the camera straight above their centre, just under the roof so the zone (sun, bloom, even room) is the room's own. The frame is the wing coverage
// view: wings between the two figures, head and knee positions, the plate. It also prints the wing-only share of the box between the figures by
// colour is NOT attempted here; the share is the code report's number (125 x 75 grid), this is for the eye.
//   node scripts/walk-topdown.mjs <outDir> [--port 8793] [--engines wk-desk,cr-desk,wk-phone,cr-phone]
// Files: <outDir>/<engine>-topdown-<walk>-<NN>.png   (tabernacle 11, temple 10)
import { webkit, chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const argv = process.argv.slice(2);
const OUT = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i < 0 ? d : argv[i + 1]; };
const PORT = opt('port', '8793');
const engines = opt('engines', 'wk-desk,cr-desk').split(',');
mkdirSync(OUT, { recursive: true });
// [walk, stop, height above the floor in metres, vertical fov degrees]
const JOBS = [['tabernacle', 11, 4.1, 100], ['temple', 10, 8.4, 100]];
for (const eng of engines) {
  const chrome = eng.startsWith('cr'), phone = eng.endsWith('-phone');
  const b = await (chrome ? chromium : webkit).launch(chrome ? { channel: 'chrome', headless: true } : {});
  const p = await b.newPage({ viewport: phone ? { width: 375, height: 812 } : { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  for (const [w, s, h, fov] of JOBS) {
    // The camera moves through capture.ts's own `cam` / `fov` URL fields (x, z, y, atX, atZ, atY in cubits), because the tour holds the pose.
    // The cover pair's centre is read once per walk from the ark's cover cherubim (metres / 0.445).
    const url = (extra) => `http://localhost:${PORT}/${w}.html?capture=1&stop=${s}&zone=${w==='temple'?'oracle':'most-holy'}${phone ? '&tier=phone' : ''}${extra}`;
    const wait = async () => {
      let ok = false;
      for (let a = 0; a < 2 && !ok; a++) ok = await p.waitForSelector('body[data-capture=settled]', { state: 'attached', timeout: a ? 240000 : 90000 }).then(() => true, () => false);
      return ok;
    };
    await p.goto(url(''));
    if (!(await wait())) { console.log(eng, w, s, 'not settled'); continue; }
    await p.waitForTimeout(1500);
    const c = await p.evaluate(() => {
      const g = globalThis.__stage, T = g.THREE, box = new T.Box3(); let n = 0;
      g.stage.scene.traverse((o) => { if (o.userData.cherub === 'kneeling') { box.expandByObject(o); n++; } });
      if (n!==2) throw Error('missing cover pair');
      const c = box.getCenter(new T.Vector3());
      let axis, oracle;
      g.stage.scene.traverse(o=>{
        if(o.userData.cherub==='kneeling') axis=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);
        if(o.userData.cherub==='standing') oracle=o.getWorldPosition(new T.Vector3());
      });
      return {n,x:c.x,z:c.z,lid:box.min.y/.445,dx:axis.x,dz:axis.z,oracle:oracle?.toArray()};
    });
    const cx = +(c.x / 0.445).toFixed(3), cz = +(c.z / 0.445).toFixed(3), hy = +(h / 0.445).toFixed(2);
    await p.goto(url(`&cam=${cx},${cz + 0.4},${hy},${cx},${cz},0&fov=${fov}`));
    if (!(await wait())) { console.log(eng, w, s, 'top-down not settled'); continue; }
    await p.waitForTimeout(2500);
    const info = c;
    await p.screenshot({ path: `${OUT}/${eng}-topdown-${w}-${String(s).padStart(2, '0')}.png` });
    const views=[['cover-side',[cx+c.dx*3,cz+c.dz*3,c.lid+.3,cx,cz,c.lid+.3],phone?94:52]];
    if(c.oracle) {
      const [x,,z]=c.oracle.map(v=>v/.445);
      views.push(['oracle-side',[x,Math.sign(z)*9.7,5,x,z,5],104]);
    }
    for(const [kind,cam,lens] of views) {
      await p.goto(url('&cam='+cam.join(',')+'&fov='+lens));
      if(!(await wait())) throw Error(kind+' did not settle');
      await p.screenshot({path:`${OUT}/${eng}-${kind}-${w}-${String(s).padStart(2,'0')}.png`});
    }
    console.log(eng, w, s, JSON.stringify(info));
  }
  await b.close();
}
