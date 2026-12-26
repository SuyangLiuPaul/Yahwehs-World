import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(p, 'utf8');

test('release tools and functions have exact pins, locked installs and no cross-project CLI', () => {
  for (const dir of ['netlify/functions', 'tools/deploy']) {
    const pkg = JSON.parse(read(dir + '/package.json'));
    const lock = JSON.parse(read(dir + '/package-lock.json'));
    assert.deepEqual(lock.packages[''].dependencies, pkg.dependencies);
    for (const [name, version] of Object.entries(pkg.dependencies)) {
      assert.match(String(version), /^\d+\.\d+\.\d+$/);
      assert.equal(lock.packages['node_modules/' + name].version, version);
    }
    for (const [name, meta] of Object.entries<any>(lock.packages)) if (name && !meta.inBundle) {
      assert.match(meta.resolved, /^https:\/\/registry\.npmjs\.org\//);
      assert.match(meta.integrity, /^sha512-/);
    }
  }
  const web = read('tools/release_web.sh');
  assert.doesNotMatch(web, /SmartHome/);
  assert.match(web, /npm ci --prefix netlify\/functions/);
  assert.match(web, /npm ci --prefix tools\/deploy/);
  for (const os of ['macos', 'android', 'windows']) {
    const workflow = read('.github/workflows/shell-' + os + '.yml');
    assert.doesNotMatch(workflow, /npx /);
    assert.match(workflow, /cargo install tauri-cli --version '=2\.11\.4' --locked/);
  }
});

test('the release runbook uses the locked tools, current secret, cleanup and header checks', () => {
  const runbook = read('docs/gallery-release-runbook.md');
  assert.doesNotMatch(runbook, /SmartHome|ERROR_IP_SALT|per-minute brake only/);
  for (const item of ['npm ci --prefix netlify/functions', 'npm ci --prefix tools/deploy', 'FEEDBACK_IP_SECRET', 'expire-feedback', 'verify-release-headers.mjs']) {
    assert.ok(runbook.includes(item), item);
  }
});
