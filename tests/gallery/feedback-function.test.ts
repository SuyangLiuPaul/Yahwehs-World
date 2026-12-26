// The feedback function (netlify/functions/feedback.mjs): validation, the honeypot, both rate limits, the origin rule, the mail it
// builds and what it never says. The mailer, the counter store and the clock are mocks: no network, no real mail, no secret.
import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error plain ES module without types
import { expireCounters, compose, handle, LIMITS, REASONS, validate } from '../../netlify/functions/feedback.mjs';

const ENV = { RESEND_API_KEY: 're_test_not_a_key', FEEDBACK_TO: 'owner@example.test', FEEDBACK_FROM: 'Test <from@example.test>', FEEDBACK_IP_SECRET: 'salt' };
const GOOD = {
  pictureId: 'genesis-15-1', reasons: ['picture', 'bible'], message: 'The stars look wrong.', email: 'reader@example.test',
  context: { ref: 'Genesis 15:1–21', url: 'https://world.yahwehword.com/scenes.html#p=genesis-15-1', lang: 'zh-Hans', edition: 'cuvs-yhwh', theme: 'paper (auto)', userAgent: 'Mozilla/5.0 (Test)', time: '2026-11-03T20:00:00+11:00', viewport: '375x812' },
};
const req = (body: unknown, o: { method?: string; headers?: Record<string, string> } = {}) =>
  new Request('https://world.yahwehword.com/api/feedback', { method: o.method ?? 'POST', headers: { 'content-type': 'application/json', 'x-nf-client-connection-ip': '203.0.113.9', ...(o.headers ?? {}) }, body: o.method === 'GET' || o.method === 'OPTIONS' ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
function kit() {
  const sent: { apiKey: string; body: Record<string, unknown> }[] = [];
  const counts = new Map<string, { total: number; recent: number[] }>();
  return {
    sent,
    deps: {
      env: ENV,
      send: async (apiKey: string, body: Record<string, unknown>) => { sent.push({ apiKey, body }); return new Response('{}', { status: 200 }); },
      store: {
        list: async () => ({ blobs: [...counts.keys()].map(key => ({ key })) }),
        delete: async (key: string) => counts.delete(key),
        getWithMetadata: async (key: string) => counts.has(key) ? { data: counts.get(key), etag: String(counts.get(key)!.total) } : null,
        setJSON: async (key: string, data: any, condition: any) => {
          const modified = condition.onlyIfNew ? !counts.has(key) : condition.onlyIfMatch === String(counts.get(key)?.total);
          if (modified) counts.set(key, data);
          return { modified };
        },
      },
      recent: new Map(),
      now: () => Date.UTC(2026, 10, 3, 9, 0, 0),
    } as Record<string, unknown>,
    counts,
  };
}
const json = async (r: Response) => r.json() as Promise<Record<string, unknown>>;

test('a good report is mailed once, to FEEDBACK_TO, from FEEDBACK_FROM, with the reader’s address as reply-to', async () => {
  const k = kit();
  const r = await handle(req(GOOD), k.deps);
  assert.equal(r.status, 200);
  assert.deepEqual(await json(r), { ok: true });
  assert.equal(k.sent.length, 1);
  const m = k.sent[0]!;
  assert.equal(m.apiKey, ENV.RESEND_API_KEY);
  assert.deepEqual(m.body.to, ['owner@example.test']);
  assert.equal(m.body.from, 'Test <from@example.test>');
  assert.equal(m.body.reply_to, 'reader@example.test');
  assert.match(String(m.body.subject), /genesis-15-1/);
  assert.ok(!/[\r\n]/.test(String(m.body.subject)));
});

test('the payload shape: the mail carries the picture, the reference, the page, the language, the edition, the theme, the user agent, the time, the text and the reasons', async () => {
  const k = kit();
  await handle(req(GOOD), k.deps);
  const text = String(k.sent[0]!.body.text);
  for (const want of ['The stars look wrong.', 'Picture id  : genesis-15-1', 'Genesis 15:1–21', 'https://world.yahwehword.com/scenes.html#p=genesis-15-1',
    'Language    : zh-Hans', 'Edition     : cuvs-yhwh', 'Theme       : paper (auto)', 'User-Agent  : Mozilla/5.0 (Test)', 'Received    : 2026-11-03 09:00:00 UTC',
    REASONS.picture, REASONS.bible, 'Reply-to    : reader@example.test', 'Reader local: 2026-11-03T20:00:00+11:00']) assert.ok(text.includes(want), `missing: ${want}`);
  assert.ok(!text.includes(ENV.RESEND_API_KEY), 'the mail never carries the key');
});

test('blank and unrecognized reports never use a slot or reach the mailer', async () => {
  const k = kit();
  for (const message of ['', '   ', {}]) {
    assert.equal((await handle(req({ pictureId: 'site', reasons: ['constructor', 'bogus'], message }), k.deps)).status, 400);
  }
  assert.equal(k.sent.length + k.counts.size, 0);
});

test('declared and streamed byte limits apply before JSON parsing', async () => {
  const k = kit();
  for (const length of ['13000', '2', '']) {
    const body = length === '13000' ? GOOD : { ...GOOD, message: '文'.repeat(4200) };
    assert.equal((await handle(req(body, { headers: length ? { 'content-length': length } : {} }), k.deps)).status, 413);
  }
  assert.equal(k.sent.length + k.counts.size, 0);
});

test('concurrent function instances share three minute slots', async () => {
  const k = kit();
  const res = await Promise.all(Array.from({ length: 12 }, () => handle(req(GOOD), { ...k.deps, recent: new Map() })));
  assert.equal(res.filter(r => r.status === 429).length, 9);
  assert.equal(k.sent.length, 3);
});

test('validation: bad JSON, a non-object, an unknown picture id, a bad address, an over-long message', async () => {
  const k = kit();
  const h = (b: unknown) => { (k.deps.recent as Map<string, number[]>).clear(); return handle(req(b), k.deps); };
  assert.equal((await h('{nope')).status, 400);
  assert.equal((await h([1, 2])).status, 400);
  assert.equal((await json(await h({ ...GOOD, pictureId: '../etc/passwd' }))).error, 'bad_picture');
  assert.equal((await json(await h({ ...GOOD, pictureId: '' }))).error, 'bad_picture');
  assert.equal((await json(await h({ ...GOOD, email: 'a b@c' }))).error, 'bad_email');
  assert.equal((await json(await h({ ...GOOD, email: 'x@y.zz\nBcc: evil@example.test' }))).error, 'bad_email');
  assert.equal((await json(await h({ ...GOOD, message: 'x'.repeat(LIMITS.message + 1) }))).error, 'message_too_long');
  assert.equal(k.sent.length, 0);
});

test('size cap: a body over 12 KB is 413 and is never parsed or mailed', async () => {
  const k = kit();
  const r = await handle(req(JSON.stringify({ ...GOOD, message: 'x'.repeat(13000) }), {}), k.deps);
  assert.equal(r.status, 413);
  assert.equal(k.sent.length, 0);
});

test('fields are cut to size and cleaned: unknown reasons dropped, at most four, line breaks stripped from anything that reaches a header', () => {
  const v = validate({ ...GOOD, reasons: ['picture', 'picture', 'caption', 'bible', 'other', 'nonsense', '<b>'], context: { ref: 'Gen\r\nBcc: x', url: 'u'.repeat(900), userAgent: 'a\nb', lang: 'xx', edition: 'Bad Id', theme: 'neon' } });
  assert.ok(v.ok);
  assert.deepEqual(v.value.reasons, ['picture', 'caption', 'bible', 'other']);
  assert.equal(v.value.ref, 'Gen Bcc: x');
  assert.equal(v.value.pageUrl.length, 500);
  assert.equal(v.value.userAgent, 'a b');
  assert.equal(v.value.lang, '');
  assert.equal(v.value.edition, '');
  assert.equal(v.value.theme, '');
  const { subject } = compose(v.value);
  assert.ok(!/[\r\n]/.test(subject));
});

test('the honeypot: a filled `website` field is answered ok and sends nothing', async () => {
  const k = kit();
  const r = await handle(req({ ...GOOD, website: 'http://spam.example' }), k.deps);
  assert.equal(r.status, 200);
  assert.deepEqual(await json(r), { ok: true });
  assert.equal(k.sent.length, 0);
  assert.equal(k.counts.size, 0, 'a bot does not even use a counter');
  assert.equal((await handle(req({ ...GOOD, website: '   ' }), k.deps)).status, 200);
  assert.equal(k.sent.length, 1, 'a blank honeypot is a real reader');
});

test('rate limit, per minute: the fourth report from one address inside a minute is 429', async () => {
  const k = kit();
  const out = [];
  for (let i = 0; i < 4; i++) out.push((await handle(req(GOOD), k.deps)).status);
  assert.deepEqual(out, [200, 200, 200, 429]);
  assert.equal(k.sent.length, 3);
  // another address is not held back
  assert.equal((await handle(req(GOOD, { headers: { 'x-nf-client-connection-ip': '198.51.100.4' } }), k.deps)).status, 200);

});

test('rate limit, per day: the eleventh report from one address today is 429; the counter holds a salted hash, never the address', async () => {
  const k = kit();
  let now = Date.UTC(2026, 10, 3, 9);
  k.deps.now = () => now;
  for (let i = 0; i < LIMITS.perDay; i++) {
    assert.equal((await handle(req(GOOD), k.deps)).status, 200);
    now += 61_000;
  }
  assert.equal((await handle(req(GOOD), k.deps)).status, 429);
  assert.equal(k.sent.length, LIMITS.perDay);
  for (const key of k.counts.keys()) assert.ok(!key.includes('203.0.113.9') && /^cap\/picture-feedback\/2026-11-03\/[0-9a-f]{32}$/.test(key), key);
});

test('a counter outage fails closed and leaves the email fallback available', async t => {
  const k = kit();
  k.deps.store = { getWithMetadata: async () => { throw Error('offline'); } };
  t.mock.method(console, 'warn', () => {});
  assert.equal((await handle(req(GOOD), k.deps)).status, 503);
  assert.equal(k.sent.length, 0);
});

test('the origin rule: this site may post, another site’s page may not, a script with no Origin may (as in Words)', async () => {
  const k = kit();
  assert.equal((await handle(req(GOOD, { headers: { origin: 'https://world.yahwehword.com' } }), k.deps)).status, 200);
  const bad = await handle(req(GOOD, { headers: { origin: 'https://evil.example' } }), k.deps);
  assert.equal(bad.status, 403);
  assert.notEqual(bad.headers.get('access-control-allow-origin'), 'https://evil.example');
  assert.equal(k.sent.length, 1);
  assert.equal((await handle(req(GOOD), k.deps)).status, 200);
});

test('methods: OPTIONS is 204 with CORS, GET is 405', async () => {
  const k = kit();
  const o = await handle(req(null, { method: 'OPTIONS', headers: { origin: 'https://world.yahwehword.com' } }), k.deps);
  assert.equal(o.status, 204);
  assert.equal(o.headers.get('access-control-allow-origin'), 'https://world.yahwehword.com');
  assert.equal((await handle(req(null, { method: 'GET' }), k.deps)).status, 405);
});

test('not configured: without RESEND_API_KEY or FEEDBACK_TO the answer is 503 not_configured (the page then offers mailto:)', async () => {
  for (const env of [{ ...ENV, RESEND_API_KEY: '' }, { ...ENV, FEEDBACK_TO: undefined }, {}]) {
    const k = kit(); k.deps.env = env;
    const r = await handle(req(GOOD), k.deps);
    assert.equal(r.status, 503);
    assert.deepEqual(await json(r), { error: 'not_configured' });
    assert.equal(k.sent.length, 0);
  }
});

test('the mail service failing is 502 with a generic message: the upstream’s own words and the key never reach the reader', async () => {
  const k = kit();
  k.deps.send = async () => new Response('account quota exceeded for re_test_not_a_key', { status: 429 });
  const err = console.error; console.error = () => {};
  let r: Response;
  try { r = await handle(req(GOOD), k.deps); } finally { console.error = err; }
  assert.equal(r.status, 502);
  const body = JSON.stringify(await json(r));
  assert.ok(!/quota|re_test|account/.test(body), body);
  k.deps.send = async () => { throw new Error('ECONNRESET re_test_not_a_key'); };
  console.error = () => {};
  try { r = await handle(req(GOOD), k.deps); } finally { console.error = err; }
  assert.equal(r.status, 502);
  assert.ok(!/ECONNRESET|re_test/.test(JSON.stringify(await json(r))));
});

test('the environment variables are the ones Words names: RESEND_API_KEY, FEEDBACK_TO, FEEDBACK_FROM, FEEDBACK_IP_SECRET', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../../netlify/functions/feedback.mjs', import.meta.url), 'utf8');
  const names = [...new Set([...src.matchAll(/env\.([A-Z_]+)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(names, ['FEEDBACK_FROM', 'FEEDBACK_IP_SECRET', 'FEEDBACK_TO', 'RESEND_API_KEY']);
  assert.ok(!/re_[A-Za-z0-9]{20,}/.test(src), 'no key in the source');
});

test('the native shells may post from their own origins; a local web page may not', async () => {
  for (const origin of ['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost', 'capacitor://localhost']) {
    const k = kit();
    assert.equal((await handle(req(GOOD, { headers: { origin } }), k.deps)).status, 200, origin);
    const o = await handle(req(null, { method: 'OPTIONS', headers: { origin } }), k.deps);
    assert.equal(o.headers.get('access-control-allow-origin'), origin, `${origin} preflight`);
  }
  const local = await handle(req(GOOD, { headers: { origin: 'http://localhost:5175' } }), kit().deps);
  assert.equal(local.status, 403);
  const local2 = await handle(req(GOOD, { headers: { origin: 'http://localhost' } }), kit().deps);
  assert.equal(local2.status, 403);
});

test('counter keys rotate daily, cleanup deletes expired entries, unconfigured sites share one anonymous limit', async () => {
  const k = kit();
  k.deps.env = { ...ENV, FEEDBACK_IP_SECRET: 'fixture-only' };
  await handle(req(GOOD), k.deps);
  const first = [...k.counts.keys()][0]!;
  k.deps.now = () => Date.UTC(2026, 10, 4);
  await handle(req(GOOD), k.deps);
  await expireCounters(k.deps.store, Date.UTC(2026, 10, 4));
  assert.ok(!k.counts.has(first));
  assert.notEqual(first.split('/').pop(), [...k.counts.keys()][0]!.split('/').pop());
  k.deps.env = { ...ENV, FEEDBACK_IP_SECRET: '' };
  for (let i = 0; i < 4; i++) {
    const r = await handle(req(GOOD, { headers: { 'x-nf-client-connection-ip': '192.0.2.' + i } }), k.deps);
    assert.equal(r.status, i < 3 ? 200 : 429);
  }
  assert.ok([...k.counts.keys()].some(key => key.endsWith('/anonymous')));
});

test('mail logs contain only category, status and safe request ID', async t => {
  const logs: unknown[][] = [];
  t.mock.method(console, 'error', (...args: unknown[]) => logs.push(args));
  const k = kit();
  k.deps.send = async () => new Response('personal@example.test', { status: 429, headers: { 'x-request-id': 'req-12' } });
  await handle(req(GOOD), k.deps);
  k.deps.send = async () => { throw Error('personal@example.test'); };
  await handle(req(GOOD), k.deps);
  assert.deepEqual(logs, [['mail', 429, 'req-12'], ['mail_transport', 0, '']]);
});

test('Home and picture reports deliver once each and preserve a maximum length note', async () => {
  const k = kit();
  const message = '文'.repeat(3999) + '!';
  for (const pictureId of ['site', GOOD.pictureId]) {
    const res = await handle(req({ pictureId, message }), k.deps);
    assert.equal(res.status, 200);
    assert.ok(String(k.sent.at(-1)!.body.text).startsWith(message));
  }
  assert.equal(k.sent.length, 2);
  assert.match(String(k.sent[0]!.body.text), /About the site/);
  assert.match(String(k.sent[1]!.body.text), /Picture id  : genesis-15-1/);
  const form = (await import('node:fs')).readFileSync('src/gallery/feedback.ts', 'utf8');
  assert.match(form, /pictureId: sc \? sc.id : 'site'/);
  assert.doesNotMatch(form, /message\.slice/);
});

test('one failed deletion cannot strand the remaining expired feedback counters', async () => {
  const prefix = 'cap/picture-feedback/';
  const keys = [prefix + '2026-11-01/legacy', prefix + '2026-11-02/anonymous', prefix + '2026-11-03/current', 'other/2026-11-01/keep'];
  const attempted: string[] = [];
  await assert.rejects(expireCounters({
    list: async () => ({ blobs: keys.map(key => ({ key })) }),
    delete: async (key: string) => {
      attempted.push(key);
      if (key === keys[0]) throw Error('unavailable');
    },
  }, Date.UTC(2026, 10, 3)));
  assert.deepEqual(attempted, keys.slice(0, 2));
});
