import { mkdirSync, readdirSync, renameSync, rmdirSync } from 'node:fs';
import { homedir } from 'node:os';
/** The one lock for browser jobs on this machine: a folder, and in it an empty folder named for the process that holds it (pid-123).
 *  A lock whose holder no longer exists is taken over. One without a name was made by an older script: nobody can tell who holds it, so it is left alone. */
export const LOCK = process.env.GPU_LOCK ?? `${homedir()}/offload-internal/world/.gpu-lock`;
const mine = `pid-${process.pid}`;
const lives = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code !== 'ESRCH'; } };
export const holder = (lock = LOCK) => { try { const n = readdirSync(lock).find(x => /^pid-\d+$/.test(x)); return n ? Number(n.slice(4)) : undefined; } catch { return undefined; } };
/** One try. Of two that find the same dead holder only one can rename its folder, so only one gets the lock. */
export function take(lock = LOCK) {
  try { mkdirSync(lock); } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    const pid = holder(lock); if (pid === undefined || lives(pid)) return false;
    try { renameSync(`${lock}/pid-${pid}`, `${lock}/${mine}`); return true; } catch { return false; }
  }
  mkdirSync(`${lock}/${mine}`); return true;
}
/** Gives back our own lock, and never another's. */
export function release(lock = LOCK) { try { rmdirSync(`${lock}/${mine}`); } catch { return; } try { rmdirSync(lock); } catch {} }
const SIGNALS = { SIGINT: 130, SIGTERM: 143, SIGALRM: 142 };
/** Waits for the lock, runs the job, and gives the lock back however the job ends. */
export async function holding(name, job, { lock = LOCK, every = 10000 } = {}) {
  for (let i = 0; !take(lock); i++) { if (i % 6 === 0) console.log(`${name}: another browser job holds the lock (${holder(lock) ?? 'unnamed'}), waiting`); await new Promise(r => setTimeout(r, every)); }
  const ends = Object.entries(SIGNALS).map(([s, code]) => [s, () => { release(lock); process.exit(code); }]); for (const [s, f] of ends) process.once(s, f);
  try { return await job(); } finally { for (const [s, f] of ends) process.off(s, f); release(lock); }
}
