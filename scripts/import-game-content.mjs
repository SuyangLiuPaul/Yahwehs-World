#!/usr/bin/env node
// One-shot importer: handoff/games/CONTENT.md (final content) + the hand-authored mechanics table below -> src/games/data/*.json.
// Prose is never written here: titles, prompts, takes, interp notes and Learn text all come from CONTENT.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseContent } from './lib/game-content-parse.mjs';
import { verse, resolveTake } from './build-game-cards.mjs';
const ED = ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'];
const BOOK = { 1: 'Gen', 2: 'Exod', 11: '1 Kgs', 14: '2 Chr' };
const refLabel = r => `${BOOK[r.b]} ${r.c}:${r.v[0]}`;
const DIM = /^(length|width|height|girth)\d?$/;
const Q = Math.PI / 4;
const box = (w, d, h, pal) => [[-w / 2, 0, -d / 2, w, h, d, pal]];
const part = (id, w, d, h, pal, o = {}) => ({ id, footprint: [w, d], snap: o.snap ?? 1, rotations: o.rot ?? 0, instanced: !!o.inst, palette: [pal], tri: 5000, boxes: o.boxes ?? box(w, d, h, pal) });
// ---------------------------------------------------------------- hand table: per quest part, take values (in table order), extras, camera
// vals: one per take, in the order of the CONTENT table. Numbers for dims/count, strings for everything else.
const SPEC = {
  ark: {
    world: { origin: [0, 0, 0], bounds: [-172, -44, 172, 65], placements: { hull: [-150, 0, -25], family: [0, 0, 52] } },
    zones: { side: { rect: [-85, 25, 145, 26], y: [0, 20] } /* B4R3 item 12: its middle is x 30, where the paths, the household and the parade expect the door */, hull: { rect: [-150, -25, 150, 25] }, ground: { rect: [-60, 30, 60, 60] } },
    parts: [
      part('timber', 6, 4, 2, 'gopher', { inst: true }), part('hull', 300, 50, 30, 'gopher'), part('decks', 300, 50, 1, 'deck'),
      part('roomwall', 1, 48, 10, 'beam'), part('loads', 4, 4, 3, 'hay', { inst: true }), part('pairs', 3, 2, 3, 'wool', { inst: true }),
      part('door', 6, 1, 8, 'door', { snap: .5 }), part('opening', 300, 50, 1, 'beam'), part('family', 8, 2, 2, 'robeBlue'),
      part('leaf', 1, 1, 1, 'leaf'), part('altar', 4, 4, 3, 'stone', { snap: .5 }),
    ],
    q: {
      'a1.1': { part: 'timber', vals: ['wood'], cam: [0, 35, 2] },
      'a1.2': { part: 'hull', vals: [300, 50], cam: [0, 0, 1] },
      'a1.3': { part: 'hull', vals: [30], cam: [0, 0, 1] },
      'a2.1': { part: 'decks', vals: [3], cam: [0, 0, 1] },
      'a2.2': { part: 'roomwall', vals: ['rooms'], zone: 'hull', cam: [0, 0, 1], rooms: { line: [[0, -24], [0, 24]], count: 1, decks: [0, 1, 2] } },
      'a2.3': { part: 'hull', vals: ['pitch', 'inout'], cam: [0, 0, 1] },
      'a3.1': { part: 'door', vals: ['side'], zone: 'side', cam: [0, 25, 2] },
      'a3.2': { part: 'opening', vals: ['roof', 1], cam: [0, 0, 1] },
      'a4.1': { part: 'loads', vals: ['food'], cam: [0, 0, 1] },
      'a4.2': { part: 'pairs', vals: [2, 'pair'], cam: [0, 20, 2] },
      'a4.3': { part: 'pairs', vals: [7], cam: [0, 20, 2] },
      'a5.1': { part: 'family', vals: ['noah', 'sons', 'wife', 'sonswives'], cam: [0, 20, 2] },
      'a5.2': { part: 'door', watch: { ms: 3000, stills: 1 }, cam: [0, 25, 2] },
      'a6.1': { part: 'hull', watch: { ms: 9000, stills: 4 }, cam: [0, 0, 1] },
      'a6.2': { part: 'leaf', vals: ['leaf'], cam: [0, 0, 1] },
      'a6.3': { part: 'altar', vals: ['altar'], zone: 'ground', cam: [0, 45, 2] },
      'a6.4': { part: 'hull', watch: { ms: 6000, stills: 1 }, cam: [0, 0, 1] },
    },
    final: undefined,
  },
  tabernacle: {
    world: { origin: [0, 0, 0], bounds: [-56, -31, 56, 31], placements: { court: [-50, 0, -25], tent: [-30, 0, -5], door: [0, 0, 0], altar: [20, 0, 0], laver: [10, 0, 0] } },
    zones: {
      holiest: { rect: [-30, -5, -20, 5] }, 'holy-north': { rect: [-20, -5, 0, 0] }, 'holy-south': { rect: [-20, 0, 0, 5] },
      'veil-front': { rect: [-19, -2, -17, 2] }, entrance: { rect: [-1, -5, 1, 5] }, 'altar-site': { rect: [12, -6, 28, 6] }, between: { rect: [4, -3, 16, 3] },
    },
    parts: [
      part('craftsmen', 2, 1, 4, 'robeBlue'), part('gifts', 4, 4, 2, 'hay', { inst: true }), part('board', 1.5, 1, 10, 'gopher', { snap: .5 }), part('frame', 30, 10, 10, 'gopher'),
      part('curtain', 28, 4, .5, 'linen'), part('goatcurtain', 30, 4, .5, 'goatHair'), part('coverings', 30, 10, 11, 'tent'),
      part('ark', 2.5, 1.5, 1.5, 'gold', { snap: .5 }), part('lampstand', 1.5, 1.5, 4, 'gold', { snap: .5 }), part('goldaltar', 1, 1, 2, 'gold', { snap: .5 }),
      part('screen', 1, 10, 10, 'scarlet'), part('altar', 5, 5, 3, 'bronze', { snap: .5 }), part('laver', 3, 3, 3, 'bronze', { snap: .5 }),
      part('court', 100, 50, 5, 'linen'), part('posts', 1, 1, 5, 'silver', { inst: true }),
    ],
    q: {
      't1.1': { part: 'craftsmen', vals: ['bezalel', 'oholiab'], cam: [0, 0, 4] },
      't1.2': { part: 'gifts', vals: ['willing'], cam: [0, 0, 4] },
      't2.1': { part: 'board', vals: [10, 1.5], cam: [-15, 0, 8] },
      't2.2': { part: 'frame', vals: [20, 'south', 20, 6, 2], cam: [-15, 0, 4] },
      't3.1': { part: 'curtain', vals: [28, 4, 10], cam: [-15, 0, 4] },
      't3.2': { part: 'goatcurtain', vals: [30, 4, 11], cam: [-15, 0, 4] },
      't3.3': { part: 'coverings', vals: ['ram', 'outer'], order: ['linen', 'goat', 'ram', 'outer'], cam: [-15, 0, 4] },
      't4.1': { part: 'ark', vals: [2.5, 1.5, 1.5], cam: [-25, 0, 8] },
      't4.2': { part: 'ark', vals: ['holiest', 'veil'], zone: 'holiest', cam: [-20, 0, 6] },
      't4.3': { part: 'lampstand', vals: ['holy-north', 'holy-south', 7], zone: 'holy-south', cam: [-10, 0, 6] },
      't4.4': { part: 'goldaltar', vals: ['veil-front'], zone: 'veil-front', cam: [-12, 0, 6] },
      't4.5': { part: 'screen', vals: ['entrance'], zone: 'entrance', cam: [-5, 0, 6] },
      't5.1': { part: 'altar', vals: [5, 5, 3, 'altar-site'], zone: 'altar-site', cam: [10, 0, 4] },
      't5.2': { part: 'laver', vals: ['between'], zone: 'between', cam: [10, 0, 4] },
      't5.3': { part: 'court', vals: [100, 50, 5], cam: [0, 0, 3] },
      't5.4': { part: 'posts', vals: [20, 10, 4], auto: 26, cam: [0, 0, 3] },
      't5.5': { part: 'court', watch: { ms: 4000, stills: 1 }, cam: [0, 0, 3] },
    },
    final: [{ b: 2, c: 40, v: [34, 34], role: 'card' }],
  },
  temple: {
    world: { origin: [0, 0, 0], bounds: [-56, -46, 76, 46], placements: { house: [-30, 0, -10], porch: [30, 0, -10], sea: [48, 0, 24] } },
    zones: { wings: { rect: [-26, -6, -14, 6] }, 'porch-south': { rect: [32, 1, 40, 9] }, 'porch-north': { rect: [32, -9, 40, -1] } },
    parts: [
      part('timber', 6, 4, 2, 'cedar', { inst: true }), part('stone', 4, 3, 3, 'ashlar', { inst: true }), part('house', 60, 20, 30, 'ashlar'), part('porch', 10, 20, 30, 'ashlar'),
      part('storeys', 10, 60, 15, 'cedar'), part('panel', 40, 20, 30, 'cedar'), part('sanctuary', 20, 20, 20, 'cedar'), part('cherubim', 20, 5, 10, 'cedar'),
      part('gold', 40, 20, 30, 'gold'), part('courses', 60, 20, 4, 'ashlar'), part('pillar', 4, 4, 23, 'bronze', { snap: .5 }), part('pomegranates', 6, 6, 1, 'bronze', { inst: true }),
      part('sea', 10, 10, 5, 'bronze'), part('oxen', 10, 10, 5, 'bronze'), part('lampstands', 6, 2, 5, 'gold', { inst: true }), part('ark', 2.5, 1.5, 1.5, 'gold', { snap: .5 }),
    ],
    q: {
      's1.1': { part: 'timber', vals: ['cedar', 'cypress'], cam: [0, 0, 2] },
      's1.2': { part: 'stone', vals: ['stone'], cam: [0, 0, 2] },
      's2.1': { part: 'house', vals: [60, 20, 30], cam: [0, 0, 3] },
      's2.2': { part: 'porch', vals: [20, 10], cam: [30, 0, 4] },
      's2.3': { part: 'storeys', slots: ['width1', 'width2', 'width3'], vals: [5, 6, 7], cam: [0, 0, 3] },
      's3.1': { part: 'panel', vals: ['cedar', 'cypress'], cam: [-10, 0, 4] },
      's3.2': { part: 'sanctuary', vals: [20, 20, 20], cam: [-20, 0, 4] },
      's3.3': { part: 'cherubim', vals: [2, 'olive', 10, 90], cam: [-20, 0, 6] },
      's3.4': { part: 'gold', vals: ['interior', 'gold'], cam: [-10, 0, 4] },
      's4.1': { part: 'courses', vals: [3, 'cedar'], order: ['stone', 'cedar'], cam: [0, 0, 3] },
      's4.2': { part: 'pillar', vals: [18, 12], cam: [35, 5, 6] },
      's4.3': { part: 'pomegranates', vals: [200], cam: [35, 5, 6] },
      's4.4': { part: 'pillar', vals: ['porch-south', 'jachin', 'porch-north', 'boaz'], zone: 'porch-south', cam: [35, 0, 4] },
      's5.1': { part: 'sea', vals: [10, 5, 30], cam: [48, 24, 4] },
      's5.2': { part: 'oxen', vals: [12, 'n', 'w', 's', 'e'], cam: [48, 24, 4] },
      's6.1': { part: 'lampstands', vals: [5, 5], cam: [-10, 0, 4] },
      's6.2': { part: 'ark', vals: ['wings'], zone: 'wings', cam: [-20, 0, 6] },
      's6.3': { part: 'house', watch: { ms: 4000, stills: 1 }, cam: [0, 0, 3] },
    },
    final: [{ b: 11, c: 8, v: [10, 11], role: 'card' }],
  },
};
const MECH = { Take: null, gather: 'gather', measure: 'measure', place: 'place', count: 'count', order: 'order', orient: 'orient', watch: 'watch' };
const parsed = parseContent();
const root = '.';
for (const id of ['ark', 'tabernacle', 'temple']) {
  const spec = SPEC[id], src = parsed[id], zonesSeen = {};
  const stages = src.stages.map(st => {
    const quests = st.quests.map(pq => {
      const s = spec.q[pq.id]; if (!s) throw new Error('no spec for ' + pq.id);
      const mech = pq.action === 'Take' ? (pq.takes.length > 1 ? 'gather' : 'choose') : MECH[pq.action];
      if (pq.takes.length !== (s.vals?.length ?? 0)) throw new Error(`${pq.id}: ${pq.takes.length} takes vs ${s.vals?.length ?? 0} vals`);
      const slotOf = (t, i) => s.slots?.[i] ?? t.slot;
      const takes = Object.fromEntries(ED.map(ed => [ed, pq.takes.map((t, i) => {
        const b = t.by[ed]; if (!b) throw new Error(`${pq.id} ${ed} take ${i}`);
        const refIndex = pq.refs.findIndex(r => refLabel(r) === t.ref); if (refIndex < 0) throw new Error(`${pq.id}: ref ${t.ref}`);
        const out = { id: String(i), text: b.text, slot: slotOf(t, i), value: s.vals[i], ...(b.occurrence !== undefined ? { occurrence: b.occurrence } : {}), ...(refIndex ? { ref: refIndex } : {}) };
        // Range recorded in CONTENT.md must equal the resolved range (review check, M5.7).
        const r = resolveTake(verse(pq.refs[refIndex], ed, root), out);
        if (r.start !== b.start || r.end !== b.end) throw new Error(`${pq.id} ${ed} "${b.text}": range ${r.start},${r.end} vs ${b.start},${b.end}`);
        return out;
      })]));
      const expect = {};
      const slots = pq.takes.map(slotOf);
      s.vals?.forEach((v, i) => {
        const sl = slots[i];
        if (DIM.test(sl) && typeof v === 'number') (expect.dims ??= {})[sl] = v;
        else if (sl === 'count') expect.count = (expect.count ?? 0) + v;
        else if (mech === 'gather' && typeof v === 'string') (expect.set ??= []).push(v);
        else if (mech === 'orient' && typeof v === 'string' && (sl === 'material' || sl === 'facing')) (expect.set ??= []).push(v);
        else if (mech === 'orient' && sl === 'facing') expect.facing = v;
        else if (mech === 'choose') expect.pick = String(v);
      });
      if (s.auto) expect.count = (expect.count ?? 0) + s.auto, expect.auto = s.auto;
      if (s.zone) expect.zone = s.zone;
      if (s.order) expect.order = s.order;
      // orient: numeric facing arrives as slot 'facing'
      pq.takes.forEach((t, i) => { if (slots[i] === 'facing' && typeof s.vals[i] === 'number') expect.facing = s.vals[i]; });
      pq.takes.forEach((t, i) => { if (spec.zones[s.vals[i]] && !zonesSeen[s.vals[i]]) zonesSeen[s.vals[i]] = { pq, i }; });
      if (s.zone && !zonesSeen[s.zone]) zonesSeen[s.zone] = { pq, i: 0 };
      const [tx, tz, zoom] = s.cam;
      const q = { id: pq.id, mech, part: s.part, title: pq.title, prompt: pq.prompt, refs: pq.refs, takes, expect: mech === 'watch' ? {} : expect, interp: pq.interp, cam: { target: [tx, tz], zoom, yaw: Q } };
      if (s.watch) q.watch = s.watch;
      if (s.rooms) q.rooms = s.rooms;
      return q;
    });
    quests.at(-1).moment = st.moment;
    return { id: st.id, title: st.title, ...(st.learn ? { learn: st.learn } : {}), quests };
  });
  const zones = Object.fromEntries(Object.entries(spec.zones).map(([k, z]) => {
    const seen = zonesSeen[k]; if (!seen) throw new Error('zone unused ' + k);
    const t = seen.pq.takes[seen.i], by = e => t.by[e].text;
    return [k, { rect: z.rect, ...(z.y ? { y: z.y } : {}), label: { en: by('bsb-yhwh'), zh: by('cuvs-yhwh'), ru: by('rst-yhwh') } }];
  }));
  const game = { id, title: src.title, world: spec.world, zones, parts: spec.parts, stages, ...(spec.final ? { final: spec.final } : {}) };
  writeFileSync(`src/games/data/${id}.json`, JSON.stringify(game, null, 2) + '\n');
  console.log(id, stages.map(s => s.quests.length).join('+'));
}
