// Run even on days with no submissions. Retry stale days on every hourly sweep.
import { blobStore, expireCounters } from './feedback.mjs';
export const config = { schedule: '5 * * * *' };
export default async () => {
  try { await expireCounters(await blobStore(), Date.now()); }
  catch { console.error('counter_cleanup', 0, ''); return new Response(null, { status: 503 }); }
  return new Response(null, { status: 204 });
};
