import test from 'node:test';
import assert from 'node:assert/strict';
import { realpathSync, readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('signing configuration carries no local account, team or profile defaults', () => {
  for (const path of ['src-tauri/tauri.macos-appstore.conf.json', 'src-tauri/ios/ExportOptions.appstore-manual.plist',
    'src-tauri/Entitlements.appstore.plist', 'tools/shell/build_store.sh', 'docs/signing-setup.md', 'handoff/10-operations.md']) {
    const src = readFileSync(path,'utf8');
    assert.ok(!/\/Users\/|^TEAM=[A-Z0-9]{10}|^NAME="[A-Za-z ]+"|ASC_(KEY|ISSUER)_ID:-[A-Za-z0-9]|<string>[A-Z0-9]{10}[.<]|CodingProject-secrets-local|leaked.*PAT|revoked.*PAT/m.test(src), path);
  }
});

test('store config fails without a profile, resolves a fixture path with spaces and replaces team placeholders', () => {
  const dir = mkdtempSync(join(tmpdir(), 'world-config-'));
  const profile = join(dir, 'example profile');
  const generate = () => spawnSync('python3', ['-I', 'tools/shell/store_config.py', 'mac', dir], {
    env: { PATH: process.env.PATH, APPLE_DEVELOPMENT_TEAM: 'TESTTEAM01', MAC_APPSTORE_PROFILE: profile }, encoding: 'utf8',
  });
  assert.notEqual(generate().status, 0);
  writeFileSync(profile, 'fixture');
  assert.equal(generate().status, 0);
  const config = JSON.parse(readFileSync(join(dir,'store.json'),'utf8')).bundle.macOS;
  assert.equal(config.files['embedded.provisionprofile'], realpathSync(profile));
  assert.match(readFileSync(config.entitlements,'utf8'), /TESTTEAM01\.com\.yahwehword\.world/);
});

test('direct Android signing has no embedded local alias, keystore or backup location', () => {
  const script = readFileSync('tools/build_apk.sh', 'utf8');
  assert.ok(!/KEYSTORE:-|KEY_ALIAS:-|PasswordManager|~\/keys/.test(script));
  for (const key of ['KEY_ALIAS', 'KEYSTORE']) assert.ok(script.includes('${' + key + ':?'));
});

test('public release notes omit local signing paths and backup locations', () => {
  const notes = ['docs/gallery-shells.md', 'docs/review/open-items-inventory-2026-11-04.md', 'handoff/14-native-builds.md'];
  const exposed = notes.filter(path => /(?:~|\$HOME)\/keys\/|PasswordManager|globe-release\.jks/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(exposed, []);
});
