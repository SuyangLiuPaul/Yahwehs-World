#!/usr/bin/env node
/** The verses of the hands-on games (src/games/data/joseph.json, ruth.json, david.json, jonah.json, nehemiah.json, daniel.json, elijah.json, manna.json, esther.json, voyage.json, sower.json, samaritan.json, gideon.json, lost.json, rebekah.json, loaves.json, passover.json, builder.json), word for word from the reader's editions:
 *  public/data/games/<id>-cards.json = { "1.41.34": { "bsb-yhwh": "...", ... }, ... }. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { EDITIONS, verse } from './build-game-cards.mjs';
import { normalizeDivineNames } from '../src/reader/text.ts';
export const FIELD_GAMES = ['joseph', 'ruth', 'david', 'jonah', 'nehemiah', 'daniel', 'elijah', 'manna', 'esther', 'voyage', 'sower', 'samaritan', 'gideon', 'lost', 'rebekah', 'loaves', 'passover', 'builder'];
/** The name of God as the reader itself prints it: here and there the English file still has "the LORD" (1 Kings 19:11), which the reader turns into Yahweh as it shows the verse. */
const named = v => JSON.parse(normalizeDivineNames(JSON.stringify(v)));
export const fieldCards = (id, root = '.') => Object.fromEntries(JSON.parse(readFileSync(`${root}/src/games/data/${id}.json`, 'utf8')).verses
  .map(({ b, c, v }) => [`${b}.${c}.${v}`, Object.fromEntries(EDITIONS.map((ed) => [ed, named(verse({ b, c, v: [v, v] }, ed, root))]))]));
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  for (const id of FIELD_GAMES) if (existsSync(`src/games/data/${id}.json`)) { writeFileSync(`public/data/games/${id}-cards.json`, JSON.stringify(fieldCards(id)) + '\n'); console.log(`field cards: ${id}`); }
