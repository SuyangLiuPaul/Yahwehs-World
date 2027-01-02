import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

// Next, Back or the stop list while a cut's fade was running left the screen 93 % black (found on the live site, 2026-12-29):
// goTo pauses the tour, and a page that writes #view-transition only while the tour runs never wrote it again.

const source = (name: string) => readFileSync(`src/walk/${name}.ts`, 'utf8');
const inspectStop = (s: string) => {
  const from = s.indexOf('function inspectStop');
  assert.ok(from >= 0, 'inspectStop');
  return s.slice(from, s.indexOf('\n}', from));
};

// Each page's own inspectStop, run against a stub page that is half-way through a cut.
const any: any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : any), apply: () => any, set: () => true });
function veilAfterJump(name: string): string {
  const veil = { style: { opacity: '0.933' } };
  const scope = new Proxy({ veilFadeEl: veil, Math } as Record<PropertyKey, unknown>, {
    has: (_, k) => k !== 'inspectStop',
    get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : any),
  });
  new Function('scope', `with (scope) { ${stripTypeScriptTypes(`${inspectStop(source(name))}\n}`)}\ninspectStop(2); }`)(scope);
  return veil.style.opacity;
}

for (const name of ['palace-main', 'nehemiah-main', 'jericho-main', 'sinai-main', 'crossing-main', 'babylon-main', 'capernaum-main', 'bethlehem-main', 'egypt-main', 'voyage-main', 'herod-main', 'ezekiel-main', 'new-jerusalem-main']) {
  test(`${name}: jumping to a stop clears the veil`, () => assert.equal(veilAfterJump(name), '0'));
}

// These three need no line in inspectStop: their frame loop writes the veil whether or not the tour is running.
for (const [name, everyFrame] of [['main', /else \{ veilFade\.style\.opacity = String\(tour\.fade\)/], ['temple-main', /else \{ veilFade\.style\.opacity = String\(fade\)/],
  ['ark-main', /ark\.update\(dt, eyeAt\);\s*veilFade\.style\.opacity = String\(tour\.fade\);/]] as const) {
  test(`${name}: the veil follows the tour on every frame`, () => assert.match(source(name), everyFrame));
}
