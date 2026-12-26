import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const notice = readFileSync('src/pwa/privacy.html', 'utf8');
for (const [lang, local] of Object.entries({ en: 'recent chapters', hans: '最近读', hant: '最近讀', ru: 'недавние главы' })) {
  test('privacy covers web, native updates, support and local history in ' + lang, () => {
    const section = notice.split('section class="t ' + lang + '">')[1]?.split('</section>')[0] ?? '';
    for (const term of ['Netlify', 'yahwehs-scenes.netlify.app', 'world.yahwehword.com', 'GitHub', 'Resend', 'UTC', 'IP', 'User-Agent', 'support@yahwehword.com', local]) {
      assert.ok(section.includes(term), term);
    }
  });
}
test('form names the mail service and diagnostics before sending', () => {
  const form = readFileSync('src/gallery/feedback.ts', 'utf8').split("$('.fb-privacy').textContent")[1]!.split(');')[0]!;
  assert.equal(form.match(/Resend/g)?.length, 3); // Traditional Chinese follows locale conversion
  assert.equal(form.match(/UTC/g)?.length, 3);
  assert.doesNotMatch(notice + form, /no third-party requests|kept only in that e-mail|nowhere else|别处没有|別處沒有|только в этом письме/i);
});

test('gallery host audit permits the named disclosure but rejects requests in the same document', async () => {
  const { usesAtlasHost } = await import('../../scripts/lib/gallery-host.mjs');
  assert.equal(usesAtlasHost('/privacy.html', notice), false);
  assert.equal(usesAtlasHost('/privacy.html', notice + '<img src="https://yahwehs-scenes.netlify.app/pic">'), true);
  assert.equal(usesAtlasHost('/assets/app.js', 'fetch("https://yahwehs-scenes.netlify.app")'), true);
});
