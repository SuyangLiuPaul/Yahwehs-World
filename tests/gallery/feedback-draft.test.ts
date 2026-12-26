import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

test('Home and picture email drafts preserve the complete encoded note', () => {
  const source = readFileSync(new URL('../../src/gallery/feedback.ts', import.meta.url), 'utf8');
  const helper = source.slice(source.indexOf('export function mailtoFor'), source.indexOf('type Outcome')).replace('export ', '');
  const draft = runInNewContext(stripTypeScriptTypes(helper) + '\nmailtoFor', {
    SUPPORT: 'support@example.test', REASONS: [], contextOf: () => ({ userAgent: 'fixture' }),
  });
  const message = '文'.repeat(3995) + '&%#?末';
  for (const scene of [null, { id: 'genesis-1-1' }]) {
    const params = new URL(draft(scene, message, [], '')).searchParams;
    assert.ok(params.get('subject')!.includes(scene?.id ?? 'site'));
    assert.equal(params.get('body')!.split('\n')[0]!.length, 4000);
    assert.equal(params.get('body')!.split('\n')[0], message);
  }
});
