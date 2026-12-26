#!/usr/bin/env node
// Identical people scan against current code or a read-only git baseline.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { quests, correctChoice } from '../src/games/core/state.ts';
const baseline = process.argv.find(a => a.startsWith('--baseline='))?.split('=')[1];
const source = 'src/games/games/tabernacle/world.ts', temp = 'src/games/games/tabernacle/world-p2d-scan.tmp.ts';
let temporary = false;
try {
  if (baseline) {
    writeFileSync(temp, execFileSync('git', ['show', `${baseline}:${source}`]), { flag: 'wx' }); temporary = true;
  }
  const { tabernacleWorld } = await import(new URL(`../${baseline ? temp : source}`, import.meta.url));
  const game = JSON.parse(readFileSync('src/games/data/tabernacle.json', 'utf8')), all = quests(game);
  let scenes = 0, repeatedRowScenes = 0, oneFacingScenes = 0, closePairs = 0;
  for (const quest of all) {
    const prefix = all.slice(0, all.indexOf(quest) + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) }));
    for (const moment of [undefined, { kind: 'colour', t: .7 }, { kind: 'overflow', t: .8 }]) {
      const people = tabernacleWorld(prefix, { quest: quest.id, choice: correctChoice(quest, game) }, moment).figs.filter(f => f.kind === 'person');
      scenes++;
      if (new Set(people.map(f => f.z.toFixed(3))).size < people.length) repeatedRowScenes++;
      if (people.length >= 3 && new Set(people.map(f => f.q ?? 0)).size < 2) oneFacingScenes++;
      for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) if (Math.hypot(people[i].x - people[j].x, people[i].z - people[j].z) < 2.2) closePairs++;
    }
  }
  console.log(JSON.stringify({ source: baseline ?? 'working tree', scenes, repeatedRowScenes, oneFacingScenes, closePairs }));
} finally { if (temporary) unlinkSync(temp); }
