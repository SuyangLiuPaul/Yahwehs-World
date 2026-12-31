#!/usr/bin/env node
// How big a person and an animal really are on a phone screen, quest by quest, and a 1:1 crop of each so the eye can judge them.
// Paul, 27 Dec: "games 里面的小人感觉都看不清 不像，挪亚方舟的动物也是". This is the measure the picture pass has to move.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? '').split('=')[1];
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:5198', out = arg('out') ?? '/tmp/figures'; mkdirSync(out, { recursive: true });
const QUESTS = { ark: ['a1.1', 'a3.1', 'a5.1', 'a6.2'], tabernacle: ['t1.1', 't4.4'], temple: ['s1.1', 's5.2'] };
const rows = [];
await locked('figures', async () => {
  const b = await launch();
  try {
    for (const [game, list] of Object.entries(QUESTS)) for (const quest of list) {
      const { ctx, page, wait } = await phone(b, { width: 393, height: 852, locale: 'zh-Hans' });
      await page.goto(`${base}/game-${game}.html?game=capture&quest=${quest}`); await ready(page); await wait(900);
      const m = await page.evaluate(() => {
        const s = window.__game.scene, zoom = s.rig.zoom, cv = document.querySelector('canvas.game-canvas') ?? document.querySelector('canvas');
        const inner = s.pipeline?.w ?? cv.width, up = cv.getBoundingClientRect().width / inner;
        const figs = (s.world?.figs ?? []).map(f => ({ kind: f.kind, x: f.x, z: f.z, scale: f.scale ?? 1 }));
        const kinds = {}; for (const f of figs) kinds[f.kind] = (kinds[f.kind] ?? 0) + 1;
        const px = (cubits) => cubits * zoom * up;   // cubits → texels of the small picture → points on the screen
        const tall = (kind) => { try { const b = s.figBoxes({ kind, x: 0, z: 0, seed: 1, role: 'stand' }, 0); return Math.max(...b.map(v => v[1] + v[4])); } catch { return kind === 'person' ? 4 : 1.7; } };
        return { zoom: Math.round(zoom * 100) / 100, up: Math.round(up * 100) / 100, figs: figs.length, kinds, personPx: Math.round(px(tall('person'))), oxPx: Math.round(px(tall('ox'))), sheepPx: Math.round(px(tall('sheep'))) };
      }).catch(e => ({ error: e.message.slice(0, 80) }));
      const where = await page.evaluate(() => { const s = window.__game.scene; const f = (s.world?.figs ?? []).find(x => x.kind === 'person') ?? (s.world?.figs ?? [])[0];
        return f && s.screenOf ? s.screenOf(f.x, f.y ?? 0, f.z) : null; }).catch(() => null);
      rows.push({ game, quest, ...m, where });
      console.log(game, quest, JSON.stringify(m), where ? `person at ${Math.round(where.x)},${Math.round(where.y)}` : '');
      await page.screenshot({ path: `${out}/${game}-${quest}.png` });
      await ctx.close();
    }
  } finally { await b.close(); }
});
writeFileSync(`${out}/figures.json`, JSON.stringify(rows, null, 1));
console.log('wrote', `${out}/figures.json`);
