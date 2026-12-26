import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function verifyContent(pin, expected, bytes) {
  for (const key of ['revision', 'version', 'channel']) {
    if (!expected[key] || pin[key] !== expected[key]) throw Error('Wrong shell ' + key);
  }
  if (digest(bytes) !== pin.sha256) throw Error('Unapproved shell archive');
}

export function verifySigner(output, expected) {
  const all = [...output.matchAll(/^Signer #\d+ certificate SHA-256 digest: (.+)$/gm)];
  const normalize = value => value?.replaceAll(':', '').toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(normalize(expected)) || all.length !== 1 ||
      normalize(all[0][1]) !== normalize(expected)) throw Error('Missing or unexpected APK signer');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [, , command, channel, zip] = process.argv;
  if (command === 'signer') {
    verifySigner(readFileSync(0, 'utf8'), process.env.DIRECT_APK_CERT_SHA256);
  } else {
    if (!['direct', 'store'].includes(channel)) throw Error('Choose direct or store');
    const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
    const version = JSON.parse(readFileSync('src-tauri/tauri.conf.json')).version;
    if (version !== JSON.parse(readFileSync('package.json')).version) throw Error('Version mismatch');
    const path = 'packaging/shell-' + channel + '.json';
    const bytes = readFileSync(zip);
    if (command === 'pin') {
      const revision = process.argv[5];
      if (git('rev-parse', 'HEAD') !== revision) throw Error('Source changed while packaging');
      const pin = { revision, version, channel, sha256: digest(bytes) };
      writeFileSync(path, JSON.stringify(pin, null, 2) + '\n');
    } else if (command === 'verify') {
      const pin = JSON.parse(git('show', 'HEAD:' + path));
      if (!/^[a-f0-9]{40}$/.test(pin.revision)) throw Error('Missing source revision');
      git('merge-base', '--is-ancestor', pin.revision, 'HEAD');
      // The tag may add the two approvals to the source tree, nothing else.
      git('diff', '--exit-code', '--quiet', pin.revision, 'HEAD', '--', '.', ':!packaging/shell-store.json', ':!packaging/shell-direct.json');
      verifyContent(pin, { revision: git('rev-parse', pin.revision), version, channel }, bytes);
    } else throw Error('Unknown release command');
  }
}
