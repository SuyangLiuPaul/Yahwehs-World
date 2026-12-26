import { createHash } from 'node:crypto';

export function inlineScriptHashes(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
    .filter((m) => !/\bsrc\s*=/i.test(m[1]))
    .map((m) => `'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`);
}

export function pageCsp(policy, html) {
  return Object.entries(policy).map(([key, value]) => {
    if (key === 'script-src') return `${key} ${value.replace(/'unsafe-inline'/g, '')} ${inlineScriptHashes(html).join(' ')}`;
    return `${key} ${value}`;
  }).join('; ');
}

export function inlineEventAttributes(html) {
  // Exclude script bodies and comments before scanning tags, so JS strings and prose cannot look like attributes.
  const markup = html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  return [...markup.matchAll(/<[a-z][^>]*>/gi)].flatMap((tag) => [...tag[0].matchAll(/\s(on[a-z]+)\s*=/gi)].map((m) => m[1]));
}

export function ignoredViolation(directive, blockedURI) {
  // Only this remote image exception is allowed; a script/connection at the same host must still fail.
  return directive === 'img-src' && /^https:\/\/world\.yahwehword\.com(?:\/|$)/.test(blockedURI);
}
