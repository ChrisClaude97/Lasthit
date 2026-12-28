/** The answer first: what each first screen says, that it is the same as the rest of the page and that no long text goes before it (the owner's request of December 25, 2026). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readJson } from '../pipeline/files';
import { MIN } from '../src/config';
import { fastText } from '../src/fastText';
import { firstBig } from '../src/pick';
import { bigOf, pairsOf, quick, quickOf, SHOWN, withPairs } from '../src/quick';
import { edges, met, suggest } from '../src/stats';
import type { Snapshot, StaticData } from '../src/types';
import { lighten } from '../src/whole';

const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), read = (f: string) => readFileSync(f, 'utf8'), ids = Object.keys(snap.heroes).map(Number);
const inOrder = (text: string, list: string[]) => { let at = -1; for (const k of list) { const next = text.indexOf(k, at + 1); assert.ok(next > at, `${k} is not after the one before`); at = next; } };
const light = (JSON.parse(JSON.stringify(lighten({ snapshot: snap, static: facts, notes: readJson('src/data/notes.json'), status: readJson('src/data/status.json') } as unknown as Parameters<typeof lighten>[0]))) as { snapshot: Snapshot }).snapshot;

test('the first screen of a hero says the same with the first part of the data as with all of it', () => {
  for (const id of ids) {
    const q = quickOf(snap, id, facts.items); assert.deepEqual(JSON.parse(JSON.stringify(quick(light, id, facts.items))), JSON.parse(JSON.stringify(q)), String(id));
    for (const p of [1, 2, 3, 4, 5]) { const b = firstBig(snap.heroes[id].rk, p, facts.items), x = bigOf(q, 'ranked', p); assert.deepEqual(x && [x.k, x.n, x.of, x.at], b && [b.k, b.n, b.of, b.at], `${id} ${p}`); }
    for (const [k, l] of [['vs', q.vs], ['al', q.al]] as const) { assert.ok(l.length <= SHOWN); const e = edges(snap, id, k); for (const [other, n, wr, lift] of l) { const y = e.find((z) => z.id === other)!; assert.ok(n >= MIN.matchup, `${id} ${k} ${other}: ${n}`); assert.ok(Math.abs(y.wr - wr) < 1e-4 && Math.abs(y.lift - lift) < 1e-4 && y.n === n, `${id} ${k} ${other}`); assert.ok(k === 'vs' ? lift < 0 : lift > 0, `${id} ${k} ${other}`); } }
  }
});
test('the pairs that come first are the ones of the whole data, seen from both heroes, and never of another day', () => {
  const s = withPairs(light, JSON.parse(JSON.stringify(pairsOf(snap)))); assert.ok(s.pairs); let n = 0;
  for (const a of ids) for (const b of ids) if (a !== b) for (const k of ['vs', 'al'] as const) { n++; assert.equal(met(s, a, b, k), met(snap, a, b, k), `${a} ${b} ${k}`); assert.deepEqual(s.heroes[a][k]?.[b], snap.heroes[a][k]?.[b], `${a} ${b} ${k}`); } assert.ok(n > 30000);
  assert.equal(withPairs(light, { ...pairsOf(snap), at: 1 }).pairs, undefined);
  for (const foes of [[2, 14], [18], [1, 5, 8]]) for (const pos of [0, 2, 5]) assert.deepEqual(suggest(s, foes, [], pos).slice(0, 3).map((x) => x.id), suggest(snap, foes, [], pos).slice(0, 3).map((x) => x.id), `${foes} ${pos}`);
});
test('each first screen starts with its answer, and what explains it goes after', () => {
  const hero = read('src/screens/Hero.tsx'), draft = read('src/screens/Draft.tsx'), heroes = read('src/screens/Heroes.tsx');
  inOrder(read('src/hero/Quick.tsx').slice(read('src/hero/Quick.tsx').indexOf('testID="quick"')), ['quick-role', 'quick-wr', 'quick-big', 'quick-vs', 'quick-al']); inOrder(hero, ['<Quick ', 'testID="sources"']);
  inOrder(draft.slice(draft.indexOf('return (')), ['<TopPick', 'testID="taken"'].filter((x) => draft.includes(x))); assert.match(heroes, /roles\[0\]/, 'the position of their profile comes picked'); assert.match(heroes, /testID="how-list"/);
  const app = read('App.tsx'); assert.match(app, /ready \|\| failed \|\| late \?/, 'the answer never waits for our letters'); assert.match(read('src/ui.tsx'), /system-ui, sans-serif/); assert.match(app, /NUMBERS: Page\['k'\]\[\] = \['hero', 'compare', 'patch', 'items', 'map', 'summary', 'tiers'\]/); assert.match(app, /<AnswerFirst\.Provider value=\{i !== 2\}>/, 'in Creators the note says what to do, so it stays on top'); assert.match(read('src/ui.tsx'), /testID="note-after"/);
});
test('the short texts of the first screens are short in both languages', () => { for (const w of Object.values(fastText)) for (const [k, v] of Object.entries(w)) if (typeof v === 'string') assert.ok(v.length <= 160, `${k}: ${v.length}`); });
