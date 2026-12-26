import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// GLSL ES reserved words that WebKit's compiler rejects as identifiers ("'patch' : Illegal use of reserved word"),
// though Chrome's ANGLE path may accept some of them. A shader that fails to compile leaves the scene blank on iPhone.
const RESERVED = ['patch', 'sample', 'input', 'output', 'filter', 'active', 'common', 'partition', 'superp', 'resource',
  'buffer', 'shared', 'coherent', 'subroutine', 'namespace', 'using', 'template', 'class', 'union', 'enum', 'typedef',
  'goto', 'inline', 'noinline', 'volatile', 'public', 'static', 'extern', 'external', 'interface', 'long', 'short',
  'double', 'half', 'fixed', 'unsigned', 'cast', 'sizeof', 'asm', 'this', 'packed', 'texture', 'precise'];

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|glsl)$/.test(e.name) ? [join(dir, e.name)] : []);
}

test('game shaders declare no GLSL reserved word as a variable', () => {
  const bad: string[] = [];
  for (const f of files('src/games')) {
    const src = readFileSync(f, 'utf8');
    if (!/gl_FragColor|gl_Position|precision\s+(high|medium)p/.test(src)) continue;
    for (const w of RESERVED) {
      const decl = new RegExp(`\\b(?:float|int|bool|vec[234]|ivec[234]|mat[234])\\s+(?:[\\w]+\\s*(?:=[^,;]*)?,\\s*)*${w}\\b\\s*[=,;)]`);
      if (decl.test(src)) bad.push(`${f}: ${w}`);
    }
  }
  assert.deepEqual(bad, []);
});
