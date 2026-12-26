#!/usr/bin/env node
// Every real quest, take, quest end, stage moment, final card and finish, through the existing touch playthrough.
// Start Vite first. GAMES_URL=http://localhost:5190 node scripts/shots-p2b.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const out = 'handoff/games/shots-p2b';
for (const locale of ['en', 'zh-Hans']) for (const size of ['phone', 'tablet', 'desk']) {
    const dir = `${out}/${locale}-${size}`;
    mkdirSync(dir, { recursive: true });
    execFileSync(process.execPath, ['scripts/play-ark.mjs', '--game=tabernacle', `--locale=${locale}`, `--shots=${dir}`, ...(size === 'desk' ? ['--desktop'] : size === 'tablet' ? ['--tablet'] : []), '--natural'], { stdio: 'inherit' });
}
// Exercise the reduced-motion watch and all four time-lapse stills, plus skipping on both engines.
for (const desktop of [false, true]) {
    const dir = `${out}/en-${desktop ? 'desk' : 'phone'}-reduced`;
    mkdirSync(dir, { recursive: true });
    execFileSync(process.execPath, ['scripts/play-ark.mjs', '--game=tabernacle', '--reduced', `--shots=${dir}`, ...(desktop ? ['--desktop'] : [])], { stdio: 'inherit' });
}
for (const desktop of [false, true]) {
    const dir = `${out}/en-${desktop ? 'desk' : 'phone'}-watch`;
    mkdirSync(dir, { recursive: true });
    execFileSync(process.execPath, ['scripts/play-ark.mjs', '--game=tabernacle', '--demo', `--shots=${dir}`, ...(desktop ? ['--desktop'] : [])], { stdio: 'inherit' });
}
