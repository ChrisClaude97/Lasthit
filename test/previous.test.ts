import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changes } from '../pipeline/previous';
import { readJson } from '../pipeline/files';
import { checkPrevious } from '../pipeline/validate';
import { MIN } from '../src/config';
import { strings } from '../src/i18n';
import { blocks, level, oldTabs, pickPos, type Blocks } from '../src/pick';
import { itemPlan, positions, talents } from '../src/stats';
import type { HeroData, Previous, Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), now: Snapshot = readJson('src/data/snapshot.json'), prev: Previous = readJson('src/data/previous.json');
const ids: Record<string, string> = readJson('node_modules/dotaconstants/build/ability_ids.json');
const top = (r?: Record<string, { n: number }>) => Math.max(0, ...Object.values(r ?? {}).map((x) => x.n));
/** For each block: does this patch alone have enough games? Written out again here, apart from the code under test. */
const enough = (h: Partial<HeroData> | undefined): Partial<Record<keyof Blocks, boolean>> => ({
  plan: (h?.items?.n ?? 0) >= 30, builds: (h?.skills ?? []).some((b) => b.n >= 15), pos: (h?.pos ?? []).reduce((a, r) => a + r[1], 0) >= 20,
  lane: top(h?.lane) >= 20, farm: top(h?.farm) >= 20, obj: (h?.obj?.n ?? 0) >= 20, sight: (h?.sight?.n ?? 0) >= 20, dmg: (h?.dmg?.n ?? 0) >= 20,
});
const KEYS = ['plan', 'builds', 'pos', 'lane', 'farm', 'obj', 'sight', 'dmg'] as const;

test('the older file passes every check and belongs to the patch right before this one', () => {
  assert.deepEqual(checkPrevious(prev, facts), []);
  assert.equal(prev.fills, now.patch.id);
  assert.ok(prev.source.matches > 1000 && prev.source.to < now.sources.pro.from + 86400 * 2);
});
test('the current patch always wins when it has enough games, for every hero and every block', () => {
  let current = 0, older = 0, none = 0;
  for (const hero of facts.heroes) {
    const d = now.heroes[hero.id], b = blocks(hero, now, prev, facts.items, 'pro'), a = enough(d), z = enough(prev.heroes[hero.id]);
    for (const k of KEYS) {
      const got = b[k] as { old: boolean } | null;
      if (a[k]) { assert.equal(got?.old, false, `${hero.name} ${k}`); current++; }
      else if (z[k]) { assert.equal(got?.old, true, `${hero.name} ${k}`); older++; }
      else { assert.equal(got, null, `${hero.name} ${k}`); none++; }
    }
  }
  assert.equal(current + older + none, facts.heroes.length * KEYS.length);
});
test('nothing is mixed: every block is exactly what one patch alone gives', () => {
  const alone = { ...now, heroes: Object.fromEntries(Object.entries(now.heroes).map(([id, h]) => [id, { br: h.br }])) } as Snapshot;
  for (const hero of facts.heroes) {
    const b = blocks(hero, now, prev, facts.items, 'pro'), only = [blocks(hero, now, null, facts.items, 'pro'), blocks(hero, alone, prev, facts.items, 'pro')];
    for (const k of KEYS) { const x = b[k] as { v: unknown; old: boolean } | null; if (x) assert.deepEqual(x.v, (only[x.old ? 1 : 0][k] as { v: unknown }).v, `${hero.name} ${k}`); }
    b.tal.forEach((t, i) => assert.deepEqual(t.v, talents(hero, t.old ? (prev.heroes[hero.id] as unknown as HeroData) : now.heroes[hero.id])[i]));
    b.wards.forEach((w, i) => assert.deepEqual(w.v, only[w.old ? 1 : 0].wards[i].v));
    if (b.plan) assert.equal(b.plan.old, b.steps!.old);
  }
});
test('it switches back on its own the moment the current patch reaches the minimum', () => {
  const hero = facts.heroes.find((h) => { const d = prev.heroes[h.id]; return d?.skills?.some((b) => b.n >= MIN.build) && (d.pos ?? []).reduce((a, r) => a + r[1], 0) >= MIN.position; })!, was = prev.heroes[hero.id];
  const grow = (n: number): Snapshot => ({ ...now, heroes: { ...now.heroes, [hero.id]: { ...now.heroes[hero.id], pos: [[2, n, 1]], skills: [{ ...was.skills![0], n, tot: n, w: 1 }] } } });
  for (const [k, min] of [['builds', MIN.build], ['pos', MIN.position]] as const) {
    assert.equal(blocks(hero, grow(min - 1), prev, facts.items, 'pro')[k]!.old, true, `${k} one game short`);
    assert.equal(blocks(hero, grow(min), prev, facts.items, 'pro')[k]!.old, false, `${k} just enough`);
  }
});
test('once a newer patch is out, the older file is ignored', () => {
  const next = { ...now, patch: { ...now.patch, id: '99.9' } };
  for (const hero of facts.heroes) assert.ok(!oldTabs(blocks(hero, next, prev, facts.items, 'pro')).some(Boolean));
});
test('lane rivals: the older list only holds rivals the current one lacks', () => {
  for (const hero of facts.heroes) for (const pos of ['1', '2', '3', '4', '5']) {
    const f = blocks(hero, now, prev, facts.items, 'pro').foes(pos), seen = new Set(f.now.map((x) => x.id));
    assert.ok(f.old.every((x) => !seen.has(x.id) && x.n >= MIN.laneVs));
  }
});
test('Valve\'s notes are read right: skills, talents, base values and items', () => {
  const [a, b] = facts.heroes, code = (k: number) => ids[a.ab[k].id], item = Object.keys(facts.items)[0], told = {
    '1_0': { heroes: { [a.key]: { [code(0)]: ['old'] } }, items: {} },
    '1_1': { heroes: { [a.key]: { [code(1)]: ['x'], talents: ['Level 10 Talent +5 Damage replaced with +10 Damage', 'Level 15 Talent X increased from 1 to 2'] }, [b.key]: { general: ['Base Armor increased by 1'] } }, items: { [item]: ['x'] } },
    '1_1a': { heroes: { [a.key]: { [`${code(3)}_info`]: ['x'], talents: ['Level 10 Talent Y increased from 1 to 2'] }, [b.key]: { innate: ['New innate'] } }, items: {} },
  };
  const c = changes(facts, told as any, ids, '1.1');
  assert.deepEqual(c.heroes[a.id], { ab: ['W', 'R'], tal: { 10: 'r', 15: 'c' } }); assert.deepEqual(c.heroes[b.id], { ab: [], tal: {}, base: true, other: true }); assert.deepEqual(c.items, [item]);
});
test('a talent level Valve replaced never shows older picks', () => {
  for (const hero of facts.heroes) blocks(hero, now, prev, facts.items, 'pro').tal.forEach((t) => {
    if (prev.heroes[hero.id]?.chg.tal[t.v.level] === 'r') { assert.equal(t.old, false, `${hero.name} ${t.v.level}`); }
  });
});
test('both patches together never pass for one sample', () => {
  for (const hero of facts.heroes) {
    const b = blocks(hero, now, prev, facts.items, 'pro'), d = now.heroes[hero.id], was = prev.heroes[hero.id];
    if (b.builds) assert.equal(b.builds.v[0].tot, (b.builds.old ? was.skills : d.skills)![0].tot);
    if (b.plan) assert.equal(b.plan.v.n, (b.plan.old ? was.items : d.items)!.n);
    assert.ok(!positions(d) || !b.pos!.old);
    assert.ok(!itemPlan(d, facts.items) || !b.plan!.old);
  }
});
test('every label names the patch, in both languages', () => {
  assert.equal(strings.es.sampleOf('214', prev.patch, strings.es.who.pro), `Parche ${prev.patch}. Muestra: 214 partidas profesionales`);
  assert.equal(strings.en.sampleOf('214', prev.patch, strings.en.who.pro), `Patch ${prev.patch}. Sample: 214 pro games`);
  assert.ok(strings.es.oldBar(prev.patch).includes(`Parche ${prev.patch}`) && strings.en.oldBar(prev.patch).includes(`Patch ${prev.patch}`));
});
test('a hero opens with ranked games of this patch, and the patch before never comes in there', () => {
  const hero = facts.heroes[0], was = prev.heroes[hero.id], own = { n: 60, pos: [[1, 60, 33]] as [number, number, number][], items: { ...was.items!, n: 60 } }, x = { ...now, heroes: { ...now.heroes, [hero.id]: { ...now.heroes[hero.id], rk: own } } } as Snapshot;
  const b = blocks(hero, x, prev, facts.items); assert.equal(b.n, 60); assert.equal(b.was, undefined); assert.deepEqual([b.plan!.old, b.plan!.v.n, b.pos!.old, b.pos!.v[0].n], [false, 60, false, 60]); assert.equal(b.farm, null, 'nothing is borrowed from pro games or from the patch before'); assert.ok(!oldTabs(b).some(Boolean));
  const bare = { ...now, heroes: Object.fromEntries(Object.entries(now.heroes).map(([id, { rk, ...h }]) => [id, h])) } as Snapshot; for (const h of facts.heroes) { const e = blocks(h, bare, prev, facts.items); for (const k of KEYS) assert.equal(e[k], null, `${h.name} ${k}`); }
  assert.equal(pickPos(x, hero.id)!.side, 'ranked'); const other = facts.heroes.find((h) => positions(now.heroes[h.id]))!; assert.equal(pickPos(bare, other.id)!.side, 'pro');
  assert.deepEqual(level({ matches: 10, from: 0, to: 0, rank: { 7: 7, 5: 2, 0: 1 } }), { of10: 7, medal: 7 }); assert.equal(level({ matches: 10, from: 0, to: 0 }), null);
});
