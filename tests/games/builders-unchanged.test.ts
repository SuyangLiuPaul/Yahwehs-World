import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { flat } from '../../src/games/engine/flat.ts';
import { buildMenorah } from '../../src/structures/menorah.ts';
// Re-pinned 2026-12-22 to the merge c6a4023 (was the RC base e21955f). Checked before moving it: in these paths the merge equals the walks branch
// ce72307 except for four files: the capture-stop validation of the red-team pass (src/walk/capture.ts) and Chinese label text (所罗门的圣殿) in
// src/structures/specs.ts, specs-lite.ts and visions-and-temples.ts. The games branch itself touched none of them. Move it again only after the same check.
const PIN = 'c6a4023';
test(`M4 protected paths are byte-unchanged against the pinned merge ${PIN}`, () => { execFileSync('git', ['diff', '--exit-code', PIN, '--', 'src/structures', 'src/walk', 'public/walks', 'scripts/bake-walk.mjs']); });
test('all three shipped bake manifests match the pinned merge byte for byte', () => { for (const id of ['ark', 'tabernacle', 'temple']) {
    const path = `public/walks/bake/${id}/manifest.json`;
    assert.ok(execFileSync('git', ['show', `${PIN}:${path}`], { maxBuffer: 4 * 1024 * 1024 }).equals(readFileSync(path)));
    const m = JSON.parse(readFileSync(path, 'utf8'));
    assert.ok(m.meshes.length > 0);
    assert.ok(m.meshes.every((v: any) => v.hash && v.vertices > 0));
} });
test('unchanged measured builder is adapted to one opaque MRT material under its cap', () => { const root = buildMenorah(.445); const result = flat(root.group, 150000); assert.ok(result.geometry.getAttribute('position').count / 3 <= 150000); assert.equal(result.material.transparent, false); assert.match(result.material.fragmentShader, /layout\(location=1\)/); });
test('S8 manualChunks function is unchanged; games cannot change the walk chunk naming policy', () => { const base = execFileSync('git', ['show', 'e21955f:vite.config.ts'], { encoding: 'utf8' }), now = readFileSync('vite.config.ts', 'utf8'); const policy = (s: string) => s.slice(s.indexOf('manualChunks:'), s.indexOf('chunkFileNames:')); assert.equal(policy(now), policy(base)); });

test('shared reader normalization code is byte-unchanged; the extracted text chunk exception is code only',()=>{execFileSync('git',['diff','--exit-code','e21955f','--','src/reader/text.ts']);});
