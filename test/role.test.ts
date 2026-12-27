/**
 * Hero by hero: a role has its own build out of its own games, and the enemies in front change it. The same build twice is only right when the data says so and
 * the page explains it. This is the test that was missing when the draft showed a support the items of a core.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { aims, changes, goods, learned, sameItems, sameOrder, shape, talentsVs } from '../src/build';
import { MIN } from '../src/config';
import { dataBuild } from '../src/creators/fromData';
import { blocks, gamesAt, gamesOf, mainRole, opens, rolesIn, viewOf } from '../src/pick';
import { strings } from '../src/i18n';
import { heroPlan, seats } from '../src/plan';
import { addressOf, linkOf, pageOf } from '../src/routes';
import type { Hero, Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), { items, purposes, heroes } = facts, by = new Map(heroes.map((h) => [h.id, h])), key = (k: string): Hero => heroes.find((h) => h.key === k)!, SIDES = ['ranked', 'pro'] as const;
const WARDS = ['ward_observer', 'ward_sentry'], HARD = [key('antimage')], PHYS = ['phantom_assassin', 'sniper', 'ursa', 'axe', 'vengefulspirit'].map(key), MAGIC = ['zuus', 'lina', 'storm_spirit', 'lion', 'witch_doctor'].map(key);
const rivals = (l: Hero[]) => seats(snap, l.map((h) => h.id)).map(({ id, pos }) => ({ id, pos }));
/** Everything the draft shows of one hero, as a person reads it. */
const seen = (h: Hero, pos: number, foes: Hero[]) => { const p = heroPlan(snap, h, pos, foes, items, purposes); return { p, goals: JSON.stringify(aims(snap, h, p.side, pos, rivals(foes), by, items)), goods: JSON.stringify(p.goods && [p.goods.start, p.goods.early, p.goods.kit, p.goods.core, p.goods.vs, p.goods.out].map((l) => l.map((x) => [x.k, Math.round(100 * x.now), x.move, x.proofs[0]?.foe]))), skills: JSON.stringify([p.learned?.pick, p.learned?.shifts, p.tal]) }; };

test('two roles of the same hero never copy their items: when their own games buy the same, the page says it, and the same with the skill order', () => {
  let pairs = 0, same = 0, twins = 0;
  for (const h of heroes) for (const side of SIDES) {
    const l = rolesIn(snap, h.id, side).map((r) => ({ pos: r.pos, x: shape(goods(snap, h.id, side, r.pos, [], items, purposes), learned(snap, h, side, r.pos, [])) }));
    l.forEach((a, i) => l.slice(i + 1).forEach((b) => {
      if (!a.x.items || !b.x.items) return; pairs++;
      // Two roles may end with the same items only when each one's own games say so (Legion Commander offlane and support 4, Dec 27). The page says it with the games of each one, from both sides, and every item has its own count.
      if (a.x.items === b.x.items) { twins++; const told = sameItems(snap, h.id, side, a.pos, items, purposes); const who = `${h.name} ${side} ${a.pos} and ${b.pos}`; assert.equal(told.find((o) => o.pos === b.pos)?.n, gamesAt(snap, h.id, side, b.pos), who); assert.equal(sameItems(snap, h.id, side, b.pos, items, purposes).find((o) => o.pos === a.pos)?.n, gamesAt(snap, h.id, side, a.pos), who); for (const p of [a.pos, b.pos]) assert.ok(goods(snap, h.id, side, p, [], items, purposes)!.core.every((y) => y.n <= gamesAt(snap, h.id, side, p)), who); const nums = (p: number) => JSON.stringify(goods(snap, h.id, side, p, [], items, purposes)!.core.map((y) => [y.k, y.n])); assert.notEqual(nums(a.pos), nums(b.pos), who); }
      if (a.x.skills !== b.x.skills || !a.x.skills) return; same++;
      const told = sameOrder(snap, h.id, side, a.pos); assert.ok(told?.others.some((o) => o.pos === b.pos), `${h.name} ${a.pos} and ${b.pos} skill the same and the page doesn't say it`); assert.ok(told!.mine.n >= MIN.build && told!.others.every((o) => o.n >= MIN.build));
    }));
  }
  assert.ok(pairs > 250, String(pairs)); assert.ok(twins < 10, String(twins)); assert.ok(same < pairs * 0.6, `${same} of ${pairs}`);
});
test('every number of a role comes from its own games, and a role without enough of them has nothing', () => {
  let real = 0, none = 0;
  for (const h of heroes) for (const side of SIDES) { const roles = rolesIn(snap, h.id, side); for (const pos of [1, 2, 3, 4, 5]) {
    const n = gamesAt(snap, h.id, side, pos), g = goods(snap, h.id, side, pos, [], items, purposes), on = roles.some((r) => r.pos === pos && r.n >= MIN.role);
    if (on) { real++; const d = viewOf(snap, h.id, side, pos)!; for (const x of [d.items?.n, d.obj?.n, d.sight?.n, d.skills?.[0]?.tot, d.orders?.n, d.var?.n]) assert.ok((x ?? 0) <= n, `${h.name} ${pos}`); if (g) assert.ok(g.n <= n); continue; }
    none++; assert.equal(g, null, `${h.name} ${side} ${pos}: ${n} games`); assert.equal(learned(snap, h, side, pos, []), null); { const d = viewOf(snap, h.id, side, pos); assert.deepEqual([d?.items, d?.skills, d?.tal, d?.obj, d?.sight, d?.dmg, d?.var], Array(7).fill(undefined), `${h.name} ${side} ${pos}`); }
    if (side === opens(snap, h.id)) { const p = heroPlan(snap, h, pos, HARD, items, purposes); assert.deepEqual([p.real, p.goods, p.learned, p.tal], [false, null, null, []]); assert.equal(dataBuild(snap, h, items, pos), null); assert.equal(p.b.plan, null); assert.equal(p.b.builds, null); }
  } }
  assert.ok(real > 300 && none > 300, `${real} ${none}`);
});
test('a support looks like a support: it carries the vision, and places more of it than the same hero as a core', () => {
  // Players in the middle buy one observer too, for their lane: what tells a support apart is how many they place.
  const kit = (h: Hero, pos: number) => goods(snap, h.id, opens(snap, h.id), pos, [], items, purposes)!.kit.filter((x) => WARDS.includes(x.k)), wards = (h: Hero, pos: number) => { const v = viewOf(snap, h.id, opens(snap, h.id), pos)!.sight; return v ? v.obs + v.sen : null; }, odd: string[] = [], few: string[] = []; let n = 0, pairs = 0;
  for (const h of heroes) { const l = rolesIn(snap, h.id).map((r) => r.pos), cores = l.filter((p) => p <= 3); for (const pos of l.filter((p) => p >= 4)) {
    // A count under MIN.role isn't published, wards or not: a support with 30 games can have its observers in 11 of them. With games enough both are there.
    const d = viewOf(snap, h.id, opens(snap, h.id), pos)!.items!, sold = WARDS.filter((k) => (d.list.find((x) => x[0] === k)?.[1] ?? 0) >= MIN.role);
    n++; const own = kit(h, pos); assert.deepEqual(own.map((x) => x.k).sort(), sold, `${h.name} ${pos}: observers and sentries`); if (d.n >= 2 * MIN.proGames) assert.equal(sold.length, 2, `${h.name} ${pos}: observers and sentries in ${d.n} games`); else few.push(`${h.name} ${pos}`); const v = wards(h, pos); assert.ok(v !== null && v > 1, `${h.name} ${pos}: ${v}`);
    for (const c of cores) { pairs++; if (wards(h, c)! >= v) odd.push(`${h.name} ${c} and ${pos}`); }
    const start = dataBuild(snap, h, items, pos)!.build.items; assert.ok(sold.every((k) => [...start.start, ...start.early].includes(k)), `${h.name} ${pos}: a guide starts with its wards`);
  } }
  // A handful of heroes are played in the middle by somebody who wards more than its supports (Enigma, 85 games): that is what the games say.
  assert.ok(n > 100, String(n)); assert.ok(few.length < n * 0.1, few.join(', ')); assert.ok(odd.length <= pairs * 0.03, odd.join(', '));
});
test('against two different teams a hero has two different plans, and when its items do not change the page says so', () => {
  let n = 0, items2 = 0, still = 0;
  for (const h of heroes) for (const { pos } of rolesIn(snap, h.id)) {
    const not = (l: Hero[]) => l.filter((x) => x.id !== h.id), [none, one, a, b] = [[], HARD, PHYS, MAGIC].map((l) => seen(h, pos, not(l))); n++;
    assert.notEqual(a.goals, b.goals, `${h.name} ${pos}: the same goals`); assert.ok(a.goods !== b.goods || a.skills !== b.skills || (!changes(a.p.goods!) && !changes(b.p.goods!)), `${h.name} ${pos}: the same build and nothing said`);
    if (h.id !== HARD[0].id) assert.notEqual(none.goals, one.goals, `${h.name} ${pos}: Anti-Mage changes no goal`);
    if (a.goods !== b.goods) items2++; if (!changes(a.p.goods!)) still++;
    // The sample of the role is the same whoever is in front: what changes is the build.
    for (const x of [none, one, a, b]) assert.equal(x.p.goods!.n, none.p.goods!.n); assert.equal(gamesOf(snap, h.id, a.p.side), none.p.b.all);
  }
  assert.ok(items2 / n > 0.9, `${items2} of ${n} change their items between two teams`); assert.ok(still / n < 0.35, `${still} of ${n} stay the same`);
  const page = readFileSync('src/draft/Build.tsx', 'utf8'); assert.match(page, /names && !changes\(g\)[^\n]*w\.noChange\(names\)/); assert.match(readFileSync('src/draft/Plan.tsx', 'utf8'), /<GoodsList[^\n]*names=\{names\}/);
});
test('the five heroes of the report: each role plays for itself, buys its own items and has its own games', () => {
  for (const [k, core, support] of [['abaddon', 3, 5], ['axe', 3, 4], ['invoker', 2, 4], ['pudge', 2, 4]] as const) {
    const h = key(k), [c, s] = [core, support].map((pos) => seen(h, pos, HARD)); assert.ok(c.p.real && s.p.real, k); assert.notEqual(c.goals, s.goals); assert.notEqual(c.goods, s.goods); assert.notEqual(gamesAt(snap, h.id, 'ranked', core), gamesAt(snap, h.id, 'ranked', support));
    assert.ok(WARDS.every((w) => s.p.goods!.kit.some((x) => x.k === w)), `${k} ${support}`); assert.ok(c.p.b.sight!.obs + c.p.b.sight!.sen < (s.p.b.sight!.obs + s.p.b.sight!.sen) / 2, `${k} ${core}`);
  }
  const ab = goods(snap, key('abaddon').id, 'ranked', 5, [], items, purposes)!; assert.ok(!ab.core.some((x) => x.k === 'octarine_core'), 'no core item of the offlane in the support');
  // Crystal Maiden is a support: the middle has a handful of games and no build.
  const cm = key('crystal_maiden'); assert.deepEqual(rolesIn(snap, cm.id).map((r) => r.pos).sort(), [4, 5]); assert.equal(heroPlan(snap, cm, 2, HARD, items, purposes).real, false);
});
test('nobody is put where they have no games, and a position somebody chose stays', () => {
  for (const h of heroes) { const [s] = seats(snap, [h.id]); assert.equal(s.pos, mainRole(snap, h.id)); }
  const two = ['crystal_maiden', 'lion', 'jakiro'].map((k) => key(k).id), s = seats(snap, two); for (const x of s) assert.ok(rolesIn(snap, x.id).some((r) => r.pos === x.pos), String(x.id)); assert.equal(new Set(s.map((x) => x.spot)).size, 3);
  assert.equal(seats(snap, [key('crystal_maiden').id], { [key('crystal_maiden').id]: 2 })[0].pos, 2);
});
test('the role is in the address of the guide and of its links', () => {
  const page = { k: 'hero', id: key('abaddon').id, pos: 5 } as const, h = heroes; assert.equal(linkOf(page, h), '/h/abaddon?pos=5'); assert.equal(addressOf(page, h), '/h/abaddon'); assert.equal(linkOf({ k: 'hero', id: page.id }, h), '/h/abaddon'); assert.ok(pageOf('/h/abaddon', h));
  assert.equal(blocks(key('abaddon'), snap, items, 'ranked', 5).role, 5); assert.equal(blocks(key('abaddon'), snap, items, 'ranked').role, mainRole(snap, page.id));
});
test('the games of the orders on the page add up, also with two alternatives', () => {
  assert.equal(strings.es.otherOrders('276', ['113', '105', '20'], '38'), 'De 276 partidas: 113 con la principal, 105 y 20 con las alternativas y 38 con otros órdenes que se repiten menos.'); assert.match(strings.en.otherOrders('276', ['113', '105'], '58'), /105 with the alternative and 58/);
});
