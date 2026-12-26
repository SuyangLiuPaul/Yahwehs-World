import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = (path: string) => readFileSync(path, 'utf8');

test('only the approved archive for this revision, channel and version is usable', async () => {
  const { verifyContent } = await import('../../tools/shell/release.mjs');
  const bytes = Buffer.from('fixture');
  const pin = { revision: '1'.repeat(40), version: '1.0.0', channel: 'store', sha256: createHash('sha256').update(bytes).digest('hex') };
  assert.doesNotThrow(() => verifyContent(pin, pin, bytes));
  for (const change of [{ revision: '2'.repeat(40) }, { channel: 'direct' }, { version: '1.1.0' }]) {
    assert.throws(() => verifyContent(pin, { ...pin, ...change }, bytes));
  }
  assert.throws(() => verifyContent(pin, pin, Buffer.from('replacement')));
  const action = read('.github/actions/shell-content/action.yml');
  assert.doesNotMatch(action, /zip\.sha256|head -1/);
  assert.ok(action.indexOf('release.mjs verify') >= 0 && action.indexOf('release.mjs verify') < action.indexOf('unzip'));
  assert.match(read('tools/pack_shell_content.sh'), /npm run app:dist/);
});

test('direct APK requires exactly one approved signer and uses no password file', async () => {
  const { verifySigner } = await import('../../tools/shell/release.mjs');
  const expected = 'ab'.repeat(32);
  const line = 'Signer #1 certificate SHA-256 digest: ' + expected;
  verifySigner(line, expected.toUpperCase());
  for (const bad of [undefined, '', 'ab', 'cd'.repeat(32)]) assert.throws(() => verifySigner(line, bad));
  assert.throws(() => verifySigner(line + '\n' + line.replace('#1', '#2'), expected));
  assert.doesNotMatch(read('tools/build_apk.sh') + read('tools/shell/android_patch.py'), /key\.properties|ywLegacyKeys|KEYSTORE_PW_FILE/);
  assert.match(read('tools/build_apk.sh'), /release.mjs signer/);
});

test('unsigned Windows outputs are test only, native actions pinned', () => {
  assert.match(read('.github/workflows/shell-windows.yml'), /unsigned-test-only/);
  for (const os of ['android','windows','macos']) {
    const workflow = read('.github/workflows/shell-' + os + '.yml');
    for (const m of workflow.matchAll(/uses: [^@\s]+@(\S+)/g)) assert.match(m[1]!, /^[a-f0-9]{40}$/);
  }
});

test('generated pages cannot dirty or replace the revision being pinned', () => {
  const pack = read('tools/pack_shell_content.sh');
  assert.match(pack, /git archive "\$revision"/);
  assert.match(pack, /cd "\$stage".*npm run app:dist/);
  assert.match(pack, /git rev-parse HEAD.*revision/);
  assert.doesNotMatch(read('tools/shell/release.mjs'), /if \(import\.meta\.main\)/);
});

test('the superseded desktop workflow cannot produce unverified unsigned installers', () => {
  const legacy = read('.github/workflows/desktop-build.yml');
  assert.doesNotMatch(legacy, /uses:|upload-artifact|GITHUB_TOKEN/);
  assert.match(legacy, /exit 1/);
});

test('release instructions build and commit separate channel approvals before tagging', () => {
  const docs = read('docs/gallery-shells.md');
  for (const channel of ['store', 'direct']) {
    assert.ok(docs.includes('tools/pack_shell_content.sh ' + channel));
    assert.ok(docs.includes('packaging/shell-' + channel + '.json'));
  }
  assert.doesNotMatch(docs, /\.zip\.sha256|Actions are pinned by major tag/);
});
