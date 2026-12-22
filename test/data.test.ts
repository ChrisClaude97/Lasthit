import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTROL } from '../pipeline/control';
import { readJson } from '../pipeline/files';
import { check } from '../pipeline/validate';
import { itemPlan, positions, total } from '../src/stats';
import type { Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json');
const live: Snapshot = readJson('src/data/snapshot.json');
const proof: Snapshot = readJson('data/2026-12-22-proof.json');
const PROOF = [16, 21, 30, 114, 126];

test('the Dec 22 proof data is kept exactly: 300,000 matches, 3,000,000 picks, 1,500,000 wins', () => {
  const [n, w] = Object.values(proof.heroes).map((h) => total(h.br)).reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  assert.deepEqual([proof.sources.ranked.matches, n, w], [300000, 3000000, 1500000]);
  assert.equal(proof.sources.pro.matches, 702);
  assert.deepEqual(proof.patch, { id: '7.42', latest: '7.42a', since: 1795037287 });
  for (const id of PROOF) for (const k of ['items', 'skills', 'tal', 'vs', 'al'] as const) assert.ok(proof.heroes[id][k], `${id} ${k}`);
});
test('the bundled snapshot passes every check the daily refresh uses', () => assert.deepEqual(check(live, facts), []));
test('each proof pair agrees from both sides', () => {
  for (const a of PROOF) for (const b of PROOF) if (a < b) {
    const x = proof.heroes[a].vs![b], y = proof.heroes[b].vs![a];
    assert.deepEqual(x, [y[0], y[0] - y[1]]);
  }
});
test('game facts are from the same patch as the statistics', () => assert.equal(facts.patch, live.patch.latest));
test('every hero has four abilities, four talent tiers and names in both languages', () => {
  assert.equal(facts.heroes.length, 128);
  for (const h of facts.heroes) {
    assert.deepEqual(h.ab.map((a) => a.key), ['Q', 'W', 'E', 'R'], h.key);
    assert.deepEqual(h.tal.map((t) => t.length), [2, 2, 2, 2], h.key);
    for (const x of [...h.ab, ...h.tal.flat()]) assert.ok(x.es && x.en, `${h.key} ${x.id}`);
  }
});
test('control durations come from Valve: spot checks against the game files', () => {
  const ab = readJson('node_modules/dotaconstants/build/abilities.json');
  const of = (key: string, k: string) => facts.heroes.find((h) => h.key === key)!.ab.find((a) => a.key === k)!;
  assert.deepEqual(of('windrunner', 'Q').ctl, { e: 'stun', s: [1.75, 2.25, 2.75, 3.25] });
  assert.equal(of('windrunner', 'Q').bkb, false);
  assert.equal(facts.heroes.flatMap((h) => h.ab).filter((a) => a.ctl).length, Object.keys(CONTROL).length);
  for (const [code, [, field]] of Object.entries(CONTROL)) assert.ok(ab[code].attrib.some((t: any) => t.key === field), code);
});
test('proof heroes keep a legal build: no skipped levels, ultimate not before 6', () => {
  for (const id of PROOF) {
    const h = facts.heroes.find((x) => x.id === id)!, order = proof.heroes[id].skills![0].order;
    assert.ok(order.find((o) => o[1] === h.ab[3].id)![0] >= 6, h.name);
    assert.deepEqual(order.slice(0, 10).map((o) => o[0]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], h.name);
    assert.ok(itemPlan(proof.heroes[id], facts.items)!.start.length > 2);
    assert.ok(positions(proof.heroes[id]));
  }
});
