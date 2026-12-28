/** What comes before a match (five heroes, what the team lacks, the most dangerous enemy, the tier list) and right after it (that game next to their own medal). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MIN, THIN } from '../src/config';
import { readJson } from '../pipeline/files';
import { covers, dangerOf, five, ownOf, OWN, teamHas, TIERS, tiersOf, type Line } from '../src/draft/five';
import { lastOf } from '../src/me/last';
import { pickPos, wonAt } from '../src/pick';
import { pickText } from '../src/pickText';
import { against, margin, suggest, thinRate } from '../src/stats';
import type { Mine } from '../src/ten';
import type { Norm, Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), hero = (k: string) => facts.heroes.find((h) => h.key === k)!, id = (k: string) => hero(k).id, NOW = 1_800_000_000, SINCE = NOW - 30 * 86_400;
const line = (h: number, w: boolean, x: Partial<Line> = {}): Line => ({ start_time: NOW - 3600, duration: 2000, game_mode: 22, h, w, ...x });

test('their own record: only ranked games of this patch, whole ones, the most played first', () => {
  const am = id('antimage'), axe = id('axe'), l = [line(am, true), line(am, false), line(axe, true), line(am, true, { start_time: SINCE - 1 }), line(am, true, { game_mode: 23 }), line(am, true, { duration: 600 }), { start_time: NOW, duration: 2000, game_mode: 22 }];
  assert.deepEqual(ownOf(l, SINCE), [{ id: am, n: 2, won: 1 }, { id: axe, n: 1, won: 1 }]);
});
test('five to pick: three of theirs that they win with, two that win the most, nobody twice, and nobody already in the draft', () => {
  for (const pos of [1, 2, 3, 4, 5]) {
    const at = facts.heroes.filter((h) => pickPos(snap, h.id)?.v.some((p) => p.pos === pos)).map((h) => h.id), [a, b, d, e, bad, few] = at, own = [{ id: a, n: 20, won: 14 }, { id: b, n: OWN, won: 3 }, { id: d, n: 30, won: 15 }, { id: e, n: 10, won: 9 }, { id: bad, n: 40, won: 10 }, { id: few, n: 2, won: 2 }];
    const x = five(snap, { foes: [], mates: [], pos, own, fav: [] }), ids = [...x.mine, ...x.patch].map((y) => y.id);
    assert.equal(x.mine.length, 3); assert.equal(x.patch.length, 2); assert.equal(new Set(ids).size, 5); assert.ok(!ids.slice(0, 3).includes(bad), 'one they lose with is never theirs to pick'); assert.ok(!ids.slice(0, 3).includes(few), 'two games are not a record'); assert.equal(x.mine[0].id, e, 'nine of ten goes first');
    for (const y of x.patch) { assert.equal(y.from, 'patch'); const w = wonAt(snap, y.id, pos)!; assert.equal(y.won!.n, w[0]); assert.ok(y.won!.n >= MIN.bracket); }
    const foes = [ids[0], ids[3]], z = five(snap, { foes, mates: [ids[1]], pos, own, fav: [] }), points = new Map(suggest(snap, foes, [ids[1]], 0).map((r) => [r.id, r.score]));
    for (const y of [...z.mine, ...z.patch]) { assert.ok(![...foes, ids[1]].includes(y.id)); if (y.r) assert.equal(y.r.score, points.get(y.id)); } for (const y of z.patch) assert.ok(points.get(y.id)! > 0);
  }
  const none = five(snap, { foes: [], mates: [], pos: 0, own: [], fav: [] }); assert.deepEqual(none.mine, []); assert.equal(none.patch.length, 2);
  assert.equal(five(snap, { foes: [], mates: [], pos: 0, own: [{ id: id('axe'), n: 9, won: 1 }], fav: [id('axe')] }).mine.length, 0, 'marked, but their own games say no');
});
test('what the team lacks, by the roles of the game, and who covers it', () => {
  const x = teamHas(snap, [hero('antimage'), hero('sniper')]); assert.equal(x.needs[0].who.length, 0); assert.ok(x.needs.find((n) => n.k === 'stop' && !n.who.length));
  const y = teamHas(snap, [hero('axe'), hero('crystal_maiden')]); assert.deepEqual(y.needs.find((n) => n.k === 'start')!.who, [id('axe')]); assert.ok(y.needs.find((n) => n.k === 'stop')!.who.length); assert.equal(y.dmg, null, 'two heroes are not a team');
  const phys = snap.kinds![0].slice(0, 3).map((i) => facts.heroes.find((h) => h.id === i)!); assert.equal(teamHas(snap, phys).dmg, 'phys');
  const c = covers('stop', facts.heroes, [id('crystal_maiden')], suggest(snap, [id('axe')], [], 0)); assert.equal(c[0], id('crystal_maiden')); assert.ok(c.length <= 2);
});
test('the most dangerous enemy comes from its games against these heroes, or says there are none', () => {
  let seen = 0; for (let i = 0; i + 10 <= facts.heroes.length; i += 10) {
    const g = facts.heroes.slice(i, i + 10), us = g.slice(5).map((h) => h.id), x = dangerOf(snap, g.slice(0, 5), us), all = g.slice(0, 5).flatMap((h) => against(snap, h.id, us) ?? []);
    if (!x) { assert.equal(all.length, 0); continue; } seen++; assert.equal(x.wr, Math.max(...all.map((y) => y.wr))); assert.equal(x.clear, x.wr - margin(x.n) > 0.5); assert.ok(x.known >= 1 && x.known <= 5); if (x.prey) assert.ok(us.includes(x.prey.id) && x.prey.wr > 0.5 && x.prey.n >= MIN.matchup);
  }
  assert.ok(seen > 5); assert.equal(dangerOf(snap, [hero('axe'), hero('lina')], [])!.by, 'all');
});
test('the tier list puts a hero in a group only when its games allow it', () => {
  for (const pos of [1, 2, 3, 4, 5]) {
    const x = tiersOf(snap, pos), all = TIERS.flatMap((k) => x[k]); assert.equal(new Set(all.map((y) => y.id)).size, all.length);
    for (const y of x.up) assert.ok(y.n >= THIN.draft && y.wr - margin(y.n) > 0.5); for (const y of x.down) assert.ok(y.n >= THIN.draft && y.wr + margin(y.n) < 0.5); for (const y of x.few) assert.ok(thinRate(y.n));
  }
});
test('the last game next to their medal: each number on its side, how many games the middle comes from, and no score', () => {
  const n = { n: 500, lh10: [40, 50, 60], gpm: [500, 600, 700], wards: [6, 9], dead: [500, 1, 2, 2] } as unknown as Norm, s = { ...snap, heroes: {}, norms: { ranked: { 1: { 3: n }, 5: { 3: n } }, pro: {} } } as unknown as Snapshot;
  const g = (x: Partial<Mine> = {}): Mine => ({ m: 1, t: NOW, d: 2400, h: id('antimage'), pos: 1, won: true, gpm: 720, lh10: 35, dead: [300, 700, 800, 1600, 1700], buy: [], ab: [], obs: 0, sen: 0, foes: [], ...x }), at = (x: Partial<Mine> = {}, medal = 3) => Object.fromEntries(lastOf(g(x), s, facts, medal)!.gaps.map((y) => [y.k, y]));
  assert.deepEqual([at().lh.place, at().gpm.place, at().dead.place, at().lh.n], ['low', 'top', 'same', 500]); assert.equal(at({ lh10: 50 }).lh.place, 'same'); assert.equal(at({ dead: [] }).dead.place, 'over'); assert.equal(at({ dead: Array(12).fill(300) }).dead.place, 'under');
  assert.equal(at().wards, undefined, 'a carry is not asked for vision'); const sup = at({ pos: 5, obs: 9, sen: 14 }); assert.equal(sup.lh, undefined); assert.equal(sup.wards.place, 'over');
  const l = lastOf(g(), s, facts, 3)!; assert.equal(l.best!.k, 'gpm'); assert.equal(l.worst!.k, 'lh'); assert.deepEqual(lastOf(g(), s, facts, 6)!.gaps, [], 'without numbers of their medal nothing is compared');
});
test('its words: the same in both languages, no score, and where everything comes from', () => {
  const keys = (o: any): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])); assert.deepEqual(keys(pickText.es), keys(pickText.en));
  const all = [...readFileSync('src/pickText.ts', 'utf8').matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"|`([^`]*)`/g)].map((x) => (x[1] ?? x[2] ?? x[3]).replace(/\$\{[^}]*\}/g, '')).join('\n'); assert.doesNotMatch(all, /[—–]|MMR|\bcarry\b|\bwards?\b|1 a 100|1 to 100/); assert.match(all, /Sin notas ni opiniones/); assert.match(all, /OpenDota/);
  const news = readFileSync('src/features.ts', 'utf8'); assert.match(news, /Tier list por posición/); assert.match(news, /3 a 5 cada 10 minutos/);
});
