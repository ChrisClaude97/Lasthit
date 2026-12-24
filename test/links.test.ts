/** Links open however they are pressed, and nothing is drawn again in the middle of a tap. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { addressOf, pageOf } from '../src/nav';
import type { StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : []));
const src = [...files('src'), 'App.tsx'].map((f) => [f, readFileSync(f, 'utf8')] as const), read = (end: string) => src.find(([f]) => f.endsWith(end))![1];

test('every link has an address behind it, so Enter and screen readers open it too', () => {
  for (const [f, x] of src) if (!f.endsWith('src/link.ts')) assert.doesNotMatch(x, /accessibilityRole="link"|role="link"/, `${f}: use linkTo or linkOut`);
  assert.match(read('src/link.ts'), /href: withLang\(addressOf\(page, heroes\)\)/); assert.match(read('src/link.ts'), /href: url/);
});
test('from the patch page to the guide of each of the 128 heroes', () => {
  assert.equal(facts.heroes.length, 128);
  for (const h of facts.heroes) assert.deepEqual(pageOf(addressOf({ k: 'hero', id: h.id }, facts.heroes), facts.heroes), { k: 'hero', id: h.id }, h.key);
  // The link is under every hero that opens, whatever Valve changed on it, and not only under the new ones.
  assert.match(read('screens/Patch.tsx'), /\{on \? <View[^>]*>\{n \? <Changes hero=\{h\} \/> : fresh \? <Newcomer hero=\{h\} \/> : null\}<ToGuide hero=\{h\} \/><\/View> : null\}/);
});
test('the lines of the patch page are not made again each time the page is drawn, and the keyboard never draws the pages', () => {
  assert.match(read('screens/Patch.tsx'), /^function Line\(/m); assert.doesNotMatch(read('screens/Patch.tsx'), /^\s+const [A-Z]\w* = \(\{/m);
  const app = read('App.tsx'), shell = app.slice(app.indexOf('function Shell()')); assert.doesNotMatch(shell, /useRoom\(/); assert.match(shell, /<Above>/);
  // Taking `flex` apart left the page without its height once the keyboard closed.
  assert.doesNotMatch(app.slice(app.indexOf('function Above('), app.indexOf('const NoKeyboard')).replace(/\/\/.*/g, ''), /flex: 1/);
  // The keyboard changes the window's height: only the map, which never has one under it, may ask for it.
  for (const [f, x] of src) if (!f.endsWith('map/RealMap.tsx')) assert.doesNotMatch(x, /useWindowDimensions/, f);
});
