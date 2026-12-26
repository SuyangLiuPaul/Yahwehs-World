// Yahweh's World feedback: one tap on a picture, one e-mail to the owner. Netlify Function.
//
//   POST /api/feedback     JSON  ->  { ok: true } | { error: '<code>', message?: '...' }
//
// Built the way Words' submitFeedback.mjs is (same mail service, same environment variable names, same anti-abuse layers),
// minus what a picture site has no use for (the Firebase inbox copy). The page never needs this to work: when it answers
// anything but ok, the sheet offers a prefilled mailto: link to support@yahwehword.com instead.
//
// Environment variables on the Netlify site (names only; values are set by the owner in the Netlify UI, never in the repo):
//   RESEND_API_KEY   the Resend key Words uses for its feedback and error mail          (required: without it the function answers 503)
//   FEEDBACK_TO      where the mail goes                                                  (required: no address is built in)
//   FEEDBACK_FROM    the sender, e.g. "Yahweh's World <feedback@your-verified-domain>"  (optional; Words' default sandbox sender)
//   FEEDBACK_IP_SECRET  private deployment secret. Without it everyone shares one anonymous limit.
import { createHmac } from 'node:crypto';

export const config = { path: '/api/feedback' };

export const LIMITS = {
  body: 12 * 1024,
  message: 4000,
  email: 320,
  reasons: 4,
  perDay: 10,
  perMinute: 3,
};
/** What a reader may tick. The page and the mail use these keys; the mail also spells them out. */
export const REASONS = { picture: 'The picture looks wrong', caption: 'Caption or reference wrong', bible: 'Bible text problem', other: 'Other' };
const LANGS = new Set(['en', 'zh-Hans', 'zh-Hant', 'ru']);
const THEMES = new Set(['auto', 'dark', 'light', 'paper']);
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[a-zA-Z]{2,}$/;
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const FROM_DEFAULT = 'Yahweh’s World Feedback <onboarding@resend.dev>';

/** Browsers may POST from these sites only; a request with no Origin (a script) passes, as it does in Words. */
// The native shells post from their own origins: Tauri on macOS and iOS is tauri://localhost, on Windows and Android http://tauri.localhost
// (https:// when useHttpsScheme is on); Capacitor on iOS (the documented fallback shell) is capacitor://localhost. http://localhost is
// deliberately NOT listed: it is every developer's page, and no shell uses it.
const ORIGINS = new Set(['https://world.yahwehword.com', 'https://yahwehsworld.netlify.app', 'https://yahwehsworld-dev.netlify.app',
  'tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost', 'capacitor://localhost']);
const originOk = (req) => { const o = req.headers.get('origin') || ''; return o === '' || ORIGINS.has(o); };

function cors(req) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': o && ORIGINS.has(o) ? o : o ? 'https://world.yahwehword.com' : '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}
const reply = (req, status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req) } });

const SEP = new RegExp('[\\r\\n' + String.fromCharCode(0x2028, 0x2029) + ']+', 'g');
const oneLine = (v, n) => String(v ?? '').replace(SEP, ' ').trim().slice(0, n);
const dayOf = now => new Date(now).toISOString().slice(0, 10);
const counterId = (ip, secret, day) => secret?.trim() && ip
  ? createHmac('sha256', secret).update(day + '|' + ip).digest('hex').slice(0, 32)
  : 'anonymous';

export async function expireCounters(store, now) {
  const prefix = 'cap/picture-feedback/';
  const today = dayOf(now);
  let failed = false;
  for (const { key } of (await store.list({ prefix })).blobs) {
    const day = key.slice(prefix.length).split('/')[0];
    if (key.startsWith(prefix) && /^\d{4}-\d{2}-\d{2}$/.test(day) && day < today) {
      try { await store.delete(key); } catch { failed = true; }
    }
  }
  if (failed) throw Error('Incomplete counter cleanup');
}

// ── rate limits ────────────────────────────────────────────────────────────
// One conditional write reserves both limits across instances. Never mail on an
// ambiguous write or when strong reads / compare-and-swap are unavailable.
async function reserve(store, ip, secret, now) {
  const day = dayOf(now);
  const key = `cap/picture-feedback/${day}/${counterId(ip, secret, day)}`;
  for (let i = 0; i <= LIMITS.perDay; i++) {
    const prior = await store.getWithMetadata(key, { type: 'json' });
    if (prior && !prior.etag) throw Error('Missing counter version');
    const { total, recent } = prior?.data ?? { total: 0, recent: [] };
    const active = recent.filter(t => now - t < 60_000);
    if (total >= LIMITS.perDay || active.length >= LIMITS.perMinute) return false;
    const condition = prior ? { onlyIfMatch: prior.etag } : { onlyIfNew: true };
    const result = await store.setJSON(key, { total: total + 1, recent: [...active, now] }, condition);
    if (result.modified === true) return true;
  }
  return false;
}
export async function blobStore() {
  const { getStore } = await import('@netlify/blobs');
  return getStore({ name: 'abuse-caps', consistency: 'strong' });
}

async function readBody(req) {
  if (Number(req.headers.get('content-length')) > LIMITS.body) {
    void req.body?.cancel().catch(() => {});
    return null;
  }
  if (!req.body) return '';
  const reader = req.body.getReader();
  const bytes = new Uint8Array(LIMITS.body);
  let used = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, used));
      if (value.length > bytes.length - used) {
        void reader.cancel().catch(() => {});
        return null;
      }
      bytes.set(value, used);
      used += value.length;
    }
  } finally { reader.releaseLock(); }
}

// ── the payload ────────────────────────────────────────────────────────────
/** A reader's submission, checked and cut to size. Returns { ok: true, value } or { ok: false, error }. */
export function validate(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, error: 'bad_payload' };
  const message = typeof p.message === 'string' ? p.message.trim() : '';
  if (message.length > LIMITS.message) return { ok: false, error: 'message_too_long' };
  const email = String(p.email ?? '').trim();
  if (email && (email.length > LIMITS.email || !EMAIL.test(email))) return { ok: false, error: 'bad_email' };
  const pictureId = String(p.pictureId ?? '').trim();
  if (!ID.test(pictureId)) return { ok: false, error: 'bad_picture' };
  const reasons = [...new Set((Array.isArray(p.reasons) ? p.reasons : []))].filter((r) => typeof r === 'string' && Object.hasOwn(REASONS, r)).slice(0, LIMITS.reasons);
  if (!message && !reasons.length) return { ok: false, error: 'empty' };
  const ctx = p.context && typeof p.context === 'object' ? p.context : {};
  const lang = String(ctx.lang ?? '');
  const theme = String(ctx.theme ?? '');
  const edition = String(ctx.edition ?? '');
  return {
    ok: true,
    value: {
      message, email, reasons, pictureId,
      ref: oneLine(ctx.ref, 120),
      pageUrl: oneLine(ctx.url, 500),
      lang: LANGS.has(lang) ? lang : '',
      edition: ID.test(edition) ? edition : '',
      theme: oneLine(ctx.theme, 24) && THEMES.has(theme.split(' ')[0]) ? oneLine(theme, 24) : '',
      userAgent: oneLine(ctx.userAgent, 600),
      clientTime: oneLine(ctx.time, 40),
      viewport: oneLine(ctx.viewport, 24),
    },
  };
}

const utc = (d) => { const z = (n) => String(n).padStart(2, '0'); return `${d.getUTCFullYear()}-${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}:${z(d.getUTCSeconds())} UTC`; };

/** The mail: subject (one line) and plain text. */
export function compose(v, now = new Date()) {
  const why = v.reasons.map((r) => REASONS[r]).join('; ');
  const subject = `Yahweh\u2019s World feedback [${v.pictureId}]${why ? ` \u2014 ${why}` : ''}`.slice(0, 200);
  const opt = (value, line) => (value ? line : null);
  const rule = (t) => `--- ${t} ${'-'.repeat(Math.max(3, 40 - t.length))}`;
  const lines = [
    v.message || '(no text: the picture and the reasons are the report)', '',
    rule(v.pictureId === 'site' ? 'About the site' : 'The picture'),
    opt(v.pictureId !== 'site', `Picture id  : ${v.pictureId}`),
    opt(v.ref, `Reference   : ${v.ref}`),
    opt(v.pageUrl, `Page        : ${v.pageUrl}`),
    `Reasons     : ${why || '(none ticked)'}`,
    opt(v.email, `Reply-to    : ${v.email}`),
    '', rule('Reading context'),
    opt(v.lang, `Language    : ${v.lang}`),
    opt(v.edition, `Edition     : ${v.edition}`),
    opt(v.theme, `Theme       : ${v.theme}`),
    opt(v.viewport, `Viewport    : ${v.viewport}`),
    opt(v.userAgent, `User-Agent  : ${v.userAgent}`),
    '', rule('Time'),
    `Received    : ${utc(now)}`,
    opt(v.clientTime, `Reader local: ${v.clientTime}`),
  ].filter((l) => l !== null);
  return { subject, text: lines.join('\n') };
}

async function sendViaResend(apiKey, body) {
  return fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

/** The whole function, with its dependencies handed in so a test can mock the mailer, the counters and the clock. */
export async function handle(req, deps = {}) {
  const env = deps.env ?? process.env;
  const send = deps.send ?? sendViaResend;
  const now = deps.now ?? (() => Date.now());
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return reply(req, 405, { error: 'method_not_allowed' });
  if (!originOk(req)) return reply(req, 403, { error: 'forbidden' });

  const raw = await readBody(req).catch(() => '');
  if (raw === null) return reply(req, 413, { error: 'too_large' });
  let payload;
  try { payload = JSON.parse(raw); } catch { return reply(req, 400, { error: 'bad_json' }); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return reply(req, 400, { error: 'bad_payload' });

  // a bot fills the honeypot: answer as if accepted, send nothing
  if (typeof payload.website === 'string' && payload.website.trim() !== '') return reply(req, 200, { ok: true });

  const v = validate(payload);
  if (!v.ok) return reply(req, 400, { error: v.error });

  const apiKey = String(env.RESEND_API_KEY || '').trim();
  const to = String(env.FEEDBACK_TO || '').trim();
  if (!apiKey || !to) return reply(req, 503, { error: 'not_configured' });
  const from = String(env.FEEDBACK_FROM || '').trim() || FROM_DEFAULT;

  try {
    const store = deps.store ?? await blobStore();
    if (!await reserve(store, req.headers.get('x-nf-client-connection-ip'), env.FEEDBACK_IP_SECRET, now())) {
      return reply(req, 429, { error: 'rate_limited' });
    }
  } catch {
    console.warn('counter_store', 0, '');
    return reply(req, 503, { error: 'counter_unavailable' });
  }

  const { subject, text } = compose(v.value, new Date(now()));
  const body = { from, to: [to], subject, text };
  if (v.value.email) body.reply_to = v.value.email;
  let resp;
  try { resp = await send(apiKey, body); } catch (e) {
    console.error('mail_transport', 0, '');
    return reply(req, 502, { error: 'mail_unavailable' });
  }
  if (!resp.ok) {
    const id = resp.headers.get('x-request-id') ?? '';
    console.error('mail', resp.status, /^[a-zA-Z0-9_-]{1,100}$/.test(id) ? id : '');
    return reply(req, 502, { error: 'mail_unavailable' });
  }
  return reply(req, 200, { ok: true });
}

export default (req) => handle(req);
