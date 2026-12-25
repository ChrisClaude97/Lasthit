import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { strings } from '../src/i18n';
import { talents } from '../src/stats';
import type { Hero, Snapshot, StaticData } from '../src/types';

const read = (f: string) => readFileSync(f, 'utf8'), json = (f: string) => JSON.parse(read(f)), facts: StaticData = json('src/data/static.json'), snap: Snapshot = json('src/data/snapshot.json');

test('the talent tree is on the first tab of a hero, in Skills, in creator guides and in the editor', () => {
  assert.match(read('src/hero/Overview.tsx'), /<Talents hero=\{hero\} \/>/); assert.match(read('src/hero/Skills.tsx'), /<Talents hero=\{hero\} \/>/);
  for (const f of ['src/hero/Talents.tsx', 'src/creators/BuildView.tsx', 'src/creators/Write.tsx']) assert.match(read(f), /<TalentTree hero=\{hero\} levels=/, f);
  assert.equal(strings.es.talTree, 'Árbol de talentos'); assert.equal(strings.en.talTree, 'Talent tree');
});
test('as in the game: level 25 on top, the second talent of Valve\'s file on the left and the first one on the right', () => {
  const s = read('src/TalentTree.tsx'); assert.match(s, /SIDES = \[1, 0\]/); assert.match(s, /sort\(\(a, b\) => a\.level - b\.level\)/, 'read from 10 to 25'); assert.match(s, /flexDirection: 'column-reverse'/, 'and drawn with 25 on top'); assert.ok(s.indexOf('r.pair[SIDES[0]]') < s.indexOf('r.pair[SIDES[1]]'));
});
test('every hero has its four levels with two talents, and nobody chose more talents than games there are', () => {
  for (const h of facts.heroes as Hero[]) { const t = talents(h, snap.heroes[h.id].rk as any); assert.deepEqual(t.map((x) => [x.level, x.sides.length]), [[10, 2], [15, 2], [20, 2], [25, 2]], h.key); for (const x of t) assert.ok(x.n <= snap.heroes[h.id].rk!.n, `${h.key} ${x.level}`); }
});
