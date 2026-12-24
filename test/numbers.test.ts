/** One number for one thing, on every screen. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { strings } from '../src/i18n';
import { CARDS } from '../src/learn';
import { against, total } from '../src/stats';
import type { Snapshot, StaticData } from '../src/types';

const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : []));
const src = files('src').map((f) => [f, readFileSync(f, 'utf8')] as const);

test("a hero's win rate against somebody never stands without the general one beside it", () => {
  const uses = src.filter(([f, x]) => f.endsWith('.tsx') && /\b(against\(snap|EdgeRow|EdgeList)\b/.test(x) && !f.endsWith('shared.tsx')).map(([f]) => f);
  assert.ok(uses.length >= 5, uses.join()); for (const [f, x] of src) if (uses.includes(f)) assert.match(x, /<General id=/, f);
  // Beastmaster, December 24: 55.9% in all his games and another number against five heroes. Both are right, and each says what it is.
  const all = total(snap.heroes[38].br), vs = against(snap, 38, [5, 1, 14, 74, 8])!; assert.ok(vs.n < all[0]);
  for (const l of ['es', 'en'] as const) { const t = strings[l]; assert.match(t.me.usual('55,9 %', '11.182'), l === 'es' ? /^En general/ : /^Overall/); assert.match(t.pn.mine('57,7 %', '2.854', 4, 5), l === 'es' ? /^Contra estos rivales/ : /^Against these enemies/); assert.match(t.pn.wins('58 %', '2.854'), l === 'es' ? /^Contra ellos/ : /^Against them/); }
});
test('the number of pro matches is always the one of the data in use', () => {
  for (const [f, x] of src) assert.doesNotMatch(x, /\b702\b/, f);
  const ctx = { lang: 'es' as const, snap, heroes: facts.heroes, items: facts.items, fav: [], pos: strings.es.posName } as any, n = String(snap.sources.pro.matches);
  const said = CARDS.flatMap((x) => (x.example ? [x.example(ctx)?.text ?? ''] : [])).filter((x) => x.startsWith('Comprobado en')); assert.ok(said.length); for (const x of said) assert.ok(x.replace('.', '').includes(n), x);
  for (const l of ['es', 'en'] as const) assert.doesNotMatch(strings[l].pn.how('482'), /\d+ (partidas profesionales|pro matches)/, 'the buyback check says how many buybacks, not a second count of matches');
  if (snap.game?.rules) assert.ok(snap.game.rules.roshan > 0 && snap.game.rules.odd < 3);
});
test('the patch page lists all the heroes, also the ones Valve did not touch and the new ones', () => {
  const page = src.find(([f]) => f.endsWith('screens/Patch.tsx'))![1]; assert.match(page, /rows = known \? heroes : \[\]/); assert.match(page, /t\.freshHero : t\.noChanges/);
});
test('choosing a spot on the map never cuts the map: only its own button brings it closer', () => {
  const map = src.find(([f]) => f.endsWith('map/RealMap.tsx'))![1]; assert.match(map, /zoom = at && near \? CLOSE : 1/); assert.match(map, /\[near, setNear\] = useState\(false\)/); assert.equal(map.match(/setNear\(!near\)/g)?.length, 1);
});
