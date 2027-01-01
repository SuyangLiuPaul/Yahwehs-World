import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
// @ts-expect-error a plain script module
import { holder, holding, release, take } from '../../scripts/lib/browser-lock.mjs';

const file = new URL('../../scripts/lib/browser-lock.mjs', import.meta.url).href, place = () => `${mkdtempSync(`${tmpdir()}/lock-`)}/l`;
const dead = () => spawnSync(process.execPath, ['-e', '']).pid;

test('the browser lock names its holder, is held by one, and is given back when the job ends or fails', async () => {
  const lock = place(); await holding('t', async () => { assert.equal(holder(lock), process.pid); assert.equal(take(lock), false); }, { lock }); assert.ok(!existsSync(lock));
  await assert.rejects(holding('t', async () => { throw new Error('x'); }, { lock })); assert.ok(!existsSync(lock));
});
test('a lock whose holder is gone is taken over; one of a living process or without a name is not', () => {
  const gone = place(); mkdirSync(`${gone}/pid-${dead()}`, { recursive: true }); assert.equal(take(gone), true); assert.equal(holder(gone), process.pid); release(gone); assert.ok(!existsSync(gone));
  const held = place(); mkdirSync(`${held}/pid-${process.ppid}`, { recursive: true }); assert.equal(take(held), false); release(held); assert.equal(holder(held), process.ppid);
  const old = place(); mkdirSync(old); assert.equal(take(old), false); release(old); assert.ok(existsSync(old));
});
test('a job stopped by SIGTERM, SIGALRM or SIGINT gives the lock back; one that is killed outright leaves it to the next', async () => {
  for (const [signal, code] of [['SIGTERM', 143], ['SIGALRM', 142], ['SIGINT', 130], ['SIGKILL', null]] as const) {
    const lock = place(), child = spawn(process.execPath, ['--input-type=module', '-e', `import { holding } from ${JSON.stringify(file)}; await holding('c', () => { console.log('in'); return new Promise(r => setTimeout(r, 30000)); }, { lock: ${JSON.stringify(lock)} });`], { stdio: ['ignore', 'pipe', 'inherit'] });
    await once(child.stdout, 'data'); assert.equal(holder(lock), child.pid); const end = once(child, 'exit'); child.kill(signal); assert.equal((await end)[0], code, signal);
    if (signal === 'SIGKILL') { assert.equal(take(lock), true); release(lock); } assert.ok(!existsSync(lock), signal);
  }
});
