import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { answers, controls, edge, pair, readTeam, situational, suggest, timeline, worth } from '../src/stats';
import type { HeroView, Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json');
const s: Snapshot = readJson('data/2026-12-22-proof.json');
const hero = (key: string) => facts.heroes.find((h) => h.key === key)!;
const WR = 21, AM = 1;

test('an edge is what is left after both usual win rates', () => {
  const e = edge([1000, 550], [1000, 500], [1000, 600], 'vs')!;
  assert.ok(Math.abs(e.lift - 0.05) < 1e-9 && e.solid);
  assert.equal(edge([1000, 550], [1000, 500], [299, 200], 'vs'), null, 'small samples stay silent');
});
test('a pair read from the other side is the mirror image', () => {
  const a = pair(s, WR, AM, 'vs')!, b = pair(s, AM, WR, 'vs')!;
  assert.equal(a.n, b.n);
  assert.ok(Math.abs(a.wr + b.wr - 1) < 1e-9 && Math.abs(a.lift + b.lift) < 1e-9);
});
test('draft: ranks every free hero, adds up its parts and never suggests a taken hero', () => {
  const rows = suggest(s, [WR, 16], [], 0);
  assert.equal(rows.length, 126);
  assert.ok(rows.every((r) => r.id !== WR && r.id !== 16));
  const r = rows[0];
  assert.equal(r.known, 2);
  assert.ok(Math.abs(r.score - (r.base + r.parts.reduce((a, p) => a + worth(p.e!) / 1000, 0))) < 1e-9);
});
test('draft: says nothing when no pairing has data', () => {
  const bare: Snapshot = { ...s, heroes: Object.fromEntries(Object.entries(s.heroes).map(([id, h]) => [id, { br: h.br }])) };
  assert.deepEqual(suggest(bare, [1], [], 0), []);
  assert.deepEqual(suggest(s, [], [], 0), []);
});
test('enemy reading: counts and answers follow Valve facts', () => {
  const r = readTeam([hero('windrunner'), hero('riki')]);
  assert.ok(r.inv.some((x) => x.h.key === 'riki') && r.eva.some((x) => x.h.key === 'windrunner'));
  const a = answers([hero('riki')]);
  assert.ok(a.some((x) => x.purpose === 'sight'));
  assert.ok(!answers([hero('sven')]).some((x) => x.purpose === 'sight'));
});
test('situational items are only ones pros bought on that hero', () => {
  const bought = new Set((s.heroes[WR] as HeroView).items!.list.map((e) => e[0]));
  const g = situational(s.heroes[WR], facts.items, facts.purposes)!;
  assert.ok(g.length && g.every((x) => x.rows.every((row) => bought.has(row.k) && row.n >= 20)));
  assert.equal(situational(s.heroes[1], facts.items, facts.purposes), null);
});
test('the minute plan is in order, and absent without data', () => {
  const rows = timeline(s.heroes[WR] as HeroView, facts.items)!;
  assert.deepEqual(rows.map((r) => r.at), rows.map((r) => r.at).sort((a, b) => a - b));
  assert.equal(timeline(s.heroes[1] as HeroView, facts.items), null);
});
test('passive procs are not offered as a combo opener', () => assert.ok(controls(hero('spirit_breaker')).every((x) => x.a.t !== 'passive')));
