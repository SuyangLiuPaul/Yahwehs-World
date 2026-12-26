// B4R3 close-ups with no UI over them (dev lab page), enlarged 3x by scripts/crops3x-b4r3.py.
//   OUT=<dir> GAMES_URL=... node scripts/crops-games-b4r3.mjs   -> <OUT>/crops/<browser>-closeup-<subject>-turn<n>.png
import { chromium, webkit } from 'playwright';
import { mkdirSync, appendFileSync, writeFileSync } from 'node:fs';
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:8794', out = process.env.OUT + '/crops'; mkdirSync(out, { recursive: true });
const log = `${process.env.OUT}/_log-closeups.jsonl`; writeFileSync(log, ''); const note = o => appendFileSync(log, JSON.stringify(o) + '\n');
const W = 900, H = 700;
for (const [bn, type] of [['webkit', webkit], ['chromium', chromium]]) {
  const br = bn === 'chromium' ? await type.launch({ channel: 'chrome' }) : await type.launch();
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const open = async url => { const page = await ctx.newPage(); page.on('pageerror', e => note({ kind: 'pageerror', bn, url, text: e.message.slice(0, 200) })); page.on('console', m => m.type() === 'error' && note({ kind: 'console', bn, url, text: m.text().slice(0, 200) })); await page.goto(base + url); await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 120000 }); await page.waitForTimeout(900); return page; };
  const shoot = async (page, tag, at, zoom, w, h, turns = [0, 1, 2, 3]) => {
    let done = 0;
    for (const turn of turns) {
      while (done < turn) { await page.evaluate(() => window.scene.rotate(1)); done++; await page.waitForTimeout(700); }
      const q = await page.evaluate(([x, y, z, zoom]) => { const s = window.scene; s.rig.zoom = zoom; const k = y * 1.732; s.rig.target.set(x - Math.sin(s.rig.yaw) * k, 0, z - Math.cos(s.rig.yaw) * k); s.requestRender?.(); return new Promise(r => setTimeout(() => r(s.project(x, y, z)), 900)); }, [at[0], at[1], at[2], zoom]);
      const x = Math.max(0, Math.min(W - w, Math.round(q.x - w / 2))), y = Math.max(0, Math.min(H - h, Math.round(q.y - h / 2)));
      await page.screenshot({ path: `${out}/${bn}-closeup-${tag}-turn${turn}.png`, clip: { x, y, width: w, height: h } });
    }
  };
  { const p = await open('/game-lab.html?game=temple&at=s3.4&draft=0'); await shoot(p, 'cherubim', [-20, 5, 0], 6, 420, 340); await p.close(); }
  { const p = await open('/game-lab.html?game=temple&at=s5.2'); await shoot(p, 'oxen', [48, 3.5, 24], 8, 440, 360, [0, 1, 3]); await p.close(); }
  { const p = await open('/game-lab.html?game=temple&at=s4.3'); await shoot(p, 'capital-shaft', [36, 12, 5], 12, 300, 300); await p.close(); }
  { const p = await open('/game-lab.html?game=tabernacle&at=finish'); await shoot(p, 'lampstand', [-4, 2, 0], 12, 300, 300); await p.close(); }
  for (const [kind, at, z] of [['ox', [112, 1.5, 49], 8], ['raven', [70, 30.5, -8], 10], ['bird', [118, 30.5, 12], 10], ['elephant', [105, 1.5, 48], 8]]) { const p = await open('/game-lab.html?game=ark&at=a4.2&moment=parade&t=.12'); await shoot(p, `a4.2-${kind}`, at, z, 220, 190, [0, 1, 3]); await p.close(); }
  /* B4R4 (REVIEW-B4R3 section 7): the six close-ups that showed something other than their name, each aimed from the lab's own projection at a
     point taken from the scene itself; and the tabernacle lampstand from the t4.5 cutaway. */
  { const p = await open('/game-lab.html?game=ark&at=a6.1&moment=flood&t=.43'); const w = await p.evaluate(() => [window.scene.world.flood, window.scene.world.width]); await shoot(p, 'hull-waterline', [0, w[0], w[1] / 2], 8, 360, 260, [0]); await p.close(); }
  { const p = await open('/game-lab.html?game=ark&at=a4.2'); const f = await p.evaluate(() => { const o = window.scene.world.figs.find(f => f.kind === 'elephant' && f.role === 'graze'); return [o.x, (o.y ?? 0) + 2, o.z]; }); await shoot(p, 'edges-elephant', f, 8, 240, 200, [0]); await p.close(); }
  { const p = await open('/game-lab.html?game=temple&at=s4.3'); const c = await p.evaluate(() => { const bs = window.scene.world.structure.concat(window.scene.world.near).filter(b => /^bronze@f/.test(b[6])); const b = bs[0]; return b ? [b[0] + b[3] / 2, b[1] + b[4] * .8, b[2] + b[5] / 2] : [36, 12, 5]; }); await shoot(p, 'edges-capital-shaft', c, 12, 300, 300, [0]); await p.close(); }
  { const p = await open('/game-lab.html?game=temple&at=finish'); await shoot(p, 'long-wall', [0, 22, 11.1], 8, 420, 320, [0]); await shoot(p, 'long-wall-shadow', [0, 22, -9.9], 8, 420, 320, [1]); await p.close(); }
  { const p = await open('/game-lab.html?game=temple&at=s2.3'); await shoot(p, 'long-wall-s2.3', [0, 12, 10.5], 8, 420, 320, [0]); await p.close(); }
  { const p = await open('/game-lab.html?game=temple&at=finish'); await shoot(p, 'court-paving', [10, 0, 28], 8, 420, 320, [0]); await p.close(); }
  { const p = await open('/game-lab.html?game=tabernacle&at=t4.5&cut=1'); const l = await p.evaluate(() => { const o = window.scene.tabernacle.pieces.find(v => v.kind === 'lampstand'); return [o.x, 1.5, o.z]; }); await shoot(p, 'tab-lampstand-t4.5-cut', l, 14, 300, 300, [0, 1, 3]); await p.close(); }
  await ctx.close(); await br.close(); console.log('closeups done', bn);
}
