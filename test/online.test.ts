import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { programOf, writing } from '../src/online';

const page = (v: string) => `<!doctype html><link rel="preload" href="/assets/f.ttf"><script src="/_expo/static/js/web/index-${v}.js" defer></script>`;
test('a page of the site says which version it is', () => {
  assert.equal(programOf(page('e622a3da')), '/_expo/static/js/web/index-e622a3da.js'); assert.notEqual(programOf(page('a')), programOf(page('b'))); assert.equal(programOf('https://playlasthit.com/_expo/static/js/web/index-e622a3da.js'), programOf(page('e622a3da'))); assert.equal(programOf('<html>Not ready</html>'), null);
});
test('nothing is lost: with a field written, the editor open or a code on its way, the new version waits', () => {
  const empty = { value: '', code: false }; assert.equal(writing('hero', false, [empty]), false); assert.equal(writing(undefined, false, []), false); for (const k of ['write', 'verify', 'reset']) assert.equal(writing(k, false, []), true, k);
  assert.equal(writing('hero', true, [empty]), true); assert.equal(writing('hero', false, [empty, { value: 'a', code: false }]), true); assert.equal(writing('account', false, [{ value: '', code: true }]), true);
});
test('coming back to the app opens the new version, but never while somebody writes nor twice for the same one', () => {
  const s = readFileSync('src/online.ts', 'utf8'); assert.match(s, /if \(!next \|\| busy\(\)\) return/); assert.match(s, /sessionStorage\.getItem\(SEEN\) === next\) return/); assert.match(readFileSync('App.tsx', 'utf8'), /useEffect\(followNew, \[\]\)/);
});
