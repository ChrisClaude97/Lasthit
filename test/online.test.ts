import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { hold, isHeld, programOf, writing } from '../src/online';
import { en, es } from '../src/scan/text';

const page = (v: string) => `<!doctype html><link rel="preload" href="/assets/f.ttf"><script src="/_expo/static/js/web/index-${v}.js" defer></script>`;
test('a page of the site says which version it is', () => {
  assert.equal(programOf(page('e622a3da')), '/_expo/static/js/web/index-e622a3da.js'); assert.notEqual(programOf(page('a')), programOf(page('b'))); assert.equal(programOf('https://playlasthit.com/_expo/static/js/web/index-e622a3da.js'), programOf(page('e622a3da'))); assert.equal(programOf('<html>Not ready</html>'), null);
});
test('nothing is lost: with a field written, the editor open or a code on its way, the new version waits', () => {
  const empty = { value: '', code: false }; assert.equal(writing('hero', false, [empty]), false); assert.equal(writing(undefined, false, []), false); for (const k of ['write', 'verify', 'reset']) assert.equal(writing(k, false, []), true, k);
  assert.equal(writing('hero', true, [empty]), true); assert.equal(writing('hero', false, [empty, { value: 'a', code: false }]), true); assert.equal(writing('account', false, [{ value: '', code: true }]), true);
});
test('coming back to the app opens the new version, but never while somebody writes nor twice for the same one', () => {
  const s = readFileSync('src/online.ts', 'utf8'); assert.match(s, /if \(!next \|\| held \|\| busy\(\)\) return/); assert.match(s, /sessionStorage\.getItem\(SEEN\) === next\) return/); assert.match(readFileSync('App.tsx', 'utf8'), /useEffect\(followNew, \[\]\)/);
});
test('a new version never opens while the panel looks at the game, and hero selection is not told as a fault', () => {
  assert.equal(isHeld(), false); hold(true); assert.equal(isHeld(), true); hold(false); assert.equal(isHeld(), false); assert.match(readFileSync('src/scan/scan.tsx', 'utf8'), /hold\(!!eye && !host\); return \(\) => hold\(false\)/);
  for (const k of [es, en]) { assert.match(k.why.bar, /todo va bien|all is well/); assert.match(k.needs, /selección de héroes|hero selection/); assert.match(k.needs, /se llena solo|fills itself in/); assert.match(k.stuck, /otra pantalla|another screen/); }
  assert.match(readFileSync('src/scan/Auto.tsx', 'utf8'), /wait \? k\.waiting : k\.looking/);
});
