import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { against, edges, pair, rising, shared, total, trend } from '../src/stats';
import * as personal from '../src/personal';
import type { Snapshot, StaticData } from '../src/types';

const now: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json');
const made = (days: [string, string, [number, number]][], vs: [number, number]): Snapshot => ({
  schema: 2, patch: { id: '9.1', latest: '9.1', since: 0 }, generatedAt: 0, sources: { ranked: { matches: 1, from: 0, to: 0 }, pro: { matches: 1, from: 0, to: 0 } },
  history: days.map(([day, patch, t]) => ({ day, patch, h: { 2: t } })), heroes: { 1: { br: { 1: [20000, 10000] }, vs: { 2: vs } }, 2: { br: { 1: [20000, 10000] }, vs: { 1: [vs[0], vs[0] - vs[1]] } } },
});
test('the win rate against a team is exactly the games against each of them, added up', () => {
  const foes = [44, 26, 32], me = 1, x = against(now, me, foes)!, each = foes.map((f) => pair(now, me, f, 'vs')!);
  assert.equal(x.known, 3); assert.equal(x.n, each.reduce((a, e) => a + e.n, 0));
  assert.ok(Math.abs(x.wr * x.n - each.reduce((a, e) => a + e.wr * e.n, 0)) < 1e-6); assert.equal(against(now, me, []), null);
  assert.ok(Math.abs(pair(now, me, 44, 'vs')!.wr + pair(now, 44, me, 'vs')!.wr - 1) < 1e-9, 'both sides of a pairing tell the same story');
});
test('a counter rises only with a proven edge, a proven rise in the last seven days and two weeks of the same patch', () => {
  const days = (was: number, now: number, n = 14, old = '9.1'): [string, string, [number, number]][] => Array.from({ length: n }, (_, i) => [`2026-01-${String(i + 1).padStart(2, '0')}`, i < n - 7 ? old : '9.1', [2000, i < n - 7 ? was : now]]), lose: [number, number] = [5000, 2200];
  const r = rising(made(days(980, 1040), lose), [1])!; assert.equal(r.length, 1); assert.equal(r[0].id, 2); assert.equal(r[0].on[0].id, 1); assert.equal(r[0].on[0].n, 5000); assert.deepEqual([r[0].tr.a, r[0].tr.b, r[0].tr.from, r[0].tr.cut], [[14000, 6860], [14000, 7280], '2026-01-01', '2026-01-08']);
  assert.equal(rising(made(days(980, 1040, 13), lose), [1]), null, 'less than two weeks say nothing');
  assert.equal(rising(made(days(900, 1040, 14, '9.0'), lose), [1]), null, 'days of the older patch never count');
  assert.deepEqual(rising(made(days(980, 1040), [5000, 2490]), [1]), [], 'no edge, no counter');
  assert.deepEqual(rising(made(days(980, 985), lose), [1]), [], 'noise is not a rise');
});
test('real data: every rising counter really beats one of mine more than expected, and its days are of this patch', () => {
  const mine = facts.heroes.slice(0, 40).map((h) => h.id), r = rising(now, mine) ?? [];
  for (const x of r) { assert.ok(x.tr.solid && x.tr.delta > 0); for (const e of x.on) assert.ok(mine.includes(e.id) && e.solid && e.lift > 0 && e.n >= 300); assert.deepEqual(trend(now, x.id), x.tr); }
});
test('comparing two heroes: the counters of both are counters of each, and nobody is in two lists', () => {
  for (const [a, b] of [[16, 14], [2, 74], [1, 5]]) {
    const x = shared(now, a, b), bad = (id: number) => new Set(edges(now, id, 'vs').filter((e) => e.solid && e.lift < 0).map((e) => e.id));
    for (const r of x.both) assert.ok(bad(a).has(r.id) && bad(b).has(r.id)); for (const e of x.onlyA) assert.ok(bad(a).has(e.id) && !bad(b).has(e.id) && e.id !== b); for (const e of x.onlyB) assert.ok(bad(b).has(e.id) && !bad(a).has(e.id) && e.id !== a);
  }
  assert.ok(total(now.heroes[16].br)[0] > 1000);
});
test('the new texts exist in both languages and are not the same', () => {
  const same = Object.keys(personal.es).filter((k) => { const a = (personal.es as Record<string, unknown>)[k], b = (personal.en as Record<string, unknown>)[k]; return typeof a !== typeof b || (typeof a === 'string' && a === b); }); assert.deepEqual(same, []);
  assert.deepEqual(Object.keys(personal.es), Object.keys(personal.en));
});
