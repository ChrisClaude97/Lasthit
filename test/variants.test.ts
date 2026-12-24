import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { assemble } from '../pipeline/assemble';
import { readJson } from '../pipeline/files';
import { EACH, lacks, medals, rates, type Asked } from '../pipeline/medals';
import { choose, collect, damageTypes, fair, given, GOAL, pack, players, slim, unpack, whole, type Parsed, type Played, type Reach, type Waiting } from '../pipeline/parsed';
import { pile } from '../pipeline/pile';
import { check } from '../pipeline/validate';
import { BAR, every, fromParsed } from '../pipeline/variants';
import { FLOOR, MIN } from '../src/config';
import { strings } from '../src/i18n';
import { cues, power, split, variantsOf, type Side } from '../src/pick';
import { norms, openers, type Row } from '../pipeline/aggregate';
import type { Snapshot, StaticData, Variants } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), ids: Record<string, string> = readJson('node_modules/dotaconstants/build/ability_ids.json'), snap: Snapshot = readJson('src/data/snapshot.json');
const hero = (key: string) => facts.heroes.find((h) => h.key === key)!, axe = hero('axe'), ogre = hero('ogre_magi'), [Q, W, E, R] = axe.ab.map((a) => a.id);
const names = Object.keys(facts.items).filter((k) => facts.items[k].c > 1000), others = facts.heroes.filter((h) => h.id !== axe.id && h.id !== ogre.id);
/** Axe in the offlane against `rival`. The rest are others, each time different ones. */
function game(m: number, rival: number, first: number, bought: string[], won: boolean): Parsed {
  const rest = Array.from({ length: 8 }, (_, i) => others[(m * 8 + i) % others.length].id), nine = [first, first === W ? E : W, Q, Q, Q, R, Q, E, E], buy = bought.map((k, i) => `${k}:${600 + i * 60}`).join(',');
  const p = (h: number, pos: number, lane: number, ab = [1], b = 'tango:0'): Played => [h, pos, lane, ab.join(','), b, 100, 50, 0];
  return [m, snap.patch.since + m, 2000, won ? 1 : 0, 50, [p(rest[0], 1, 1), p(rest[1], 2, 2), p(axe.id, 3, 3, nine, buy), p(rest[2], 4, 3), p(rest[3], 5, 1), p(rival, 1, 3), p(rest[4], 2, 2), p(rest[5], 3, 1), p(rest[6], 4, 1), p(rest[7], 5, 3)]];
}
/** As many matches in the list as were read whole. */
const known = (l: Parsed[]) => l.map((m) => ({ t: m[1], rw: m[3] === 1, rank: m[4], d: m[2], r: facts.heroes.slice(0, 5).map((h) => h.id), e: facts.heroes.slice(5, 10).map((h) => h.id) }));
/** 400 games: against Ogre Magi (80) they start with E in half of them and buy `x` in three of four; otherwise in one of ten. */
const [x, y, z0] = names, list = Array.from({ length: 400 }, (_, i) => { const o = i % 5 === 0, j = Math.floor(i / 5); return game(i + 1, o ? ogre.id : others[i % others.length].id, (o ? j % 2 : i % 10) === 0 ? E : W, [...((o ? j % 4 > 0 : i % 10 === 1) ? [x] : []), ...(i % 3 ? [y] : []), z0], i % 2 === 0); });
const seen = every(fromParsed(list, facts), facts, ids), v = seen[axe.id][3];

test('variants: every share is a count of games, and only a real change names an enemy', () => {
  assert.deepEqual([v.n, v.first.n, v.items.n], [400, 400, 400]); assert.deepEqual(v.first.l.map((f) => f.id), [W, E]);
  const e = v.first.l[1], [who, n, k, usual] = e.vs![0]; assert.deepEqual([who, n, k], [ogre.id, 80, 40]);
  assert.equal(e.k, list.filter((g) => g[5][2][3].startsWith(`${E},`)).length); assert.equal(usual, Math.round((e.k / 400) * 1000) / 1000); assert.equal(e.vs!.length, 1);
  const item = v.items.l.find((i) => i.id === x)!; assert.deepEqual(item.vs!.map((w) => w.slice(0, 3)), [[ogre.id, 80, 60]]);
  assert.equal(v.items.l.find((i) => i.id === y), undefined, 'bought just as often against everyone: no line');
  assert.equal(v.order.l.reduce((a, o) => a + o.k, 0), 400); for (const o of v.order.l) assert.match(o.at, /^\d{3}$/);
});
test('what is normal: a hero read on purpose more often does not weigh more than it is picked', () => {
  const row = (h: number, lh: number, dead: number[] | undefined, medal: number) => ({ h, pos: 1, gpm: lh * 10, lh: Object.assign([], { 10: lh }), obs: 1, sen: 0, dead, medal, won: true }) as unknown as Row;
  // Hero 1 was read three times as often as hero 2, but is picked a tenth as much.
  const all = [...Array.from({ length: 300 }, () => row(1, 20, [100, 700], 7)), ...Array.from({ length: 100 }, () => row(2, 60, [1600], 7))];
  assert.equal(norms(all)[1].lh10[1], 20); const w = norms(all, { 1: 10, 2: 100 })[1]; assert.equal(w.lh10[1], 60); assert.equal(w.n, 400);
  const how = all.map((p) => ({ ...p, dead: [1600, 1700], how: p.h === 1 ? 'nu|0' : 'uu|0' })), used = norms(how)[1].bkb!; assert.equal(used[0], 800); assert.ok(used[1] > 0 && used[1] < 50); assert.equal(w.bkb, undefined, 'read before we kept it');
  assert.deepEqual(w.dead, [400, 0.09, 0.09, 0.91]); assert.equal(norms(all.slice(0, 40))[1], undefined, 'below the minimum nothing is normal');
});
test('the first expensive item: only the first one counts, only from 20 games, and heroes weigh what they are picked', () => {
  const go = (h: number, buy: string, n: number) => Array.from({ length: n }, () => ({ h, pos: 1, buy })), all = [...go(1, 'boots:200,bfury:900,black_king_bar:1500', 90), ...go(2, 'black_king_bar:1200,bfury:1800', 30), ...go(2, 'radiance:1000', 19), ...go(2, 'relic:700,boots:100', 5)], f = openers(all, facts.items)[1];
  assert.equal(f.n, 139, 'a piece alone is not an item'); assert.deepEqual(f.l, [['bfury', 90, 900, 900, 900], ['black_king_bar', 30, 1200, 1200, 1200]]); assert.equal(f.at[1], 900); assert.equal(openers(all, facts.items, { 1: 1, 2: 1000 })[1].at[1], 1200);
  assert.equal(openers(all.slice(0, 40), facts.items)[1], undefined);
});
test('a match where somebody has more gold by minute 5 than a normal one gives is left out, and it is said', () => {
  const rich = (at: number) => { const m = structuredClone(list[0]); m[0] = 77; m[5][3][4] = `boots:150,claymore:${at},mithril_hammer:${at},desolator:${at}`; return m; }; assert.equal(fair(rich(200)), true, 'some gold early is just a good start'); const odd = rich(200); odd[5][3][4] += ',relic:290'; assert.equal(fair(odd), false); const late = rich(1200); late[5][3][4] += ',relic:1290'; assert.equal(fair(late), true); assert.ok(list.every(fair));
  const a = assemble({ pro: { matches: [], players: [] }, matches: known(list), facts, abilityIds: ids, patch: snap.patch, now: snap.patch.since + 9e5, pile: [...list, odd] }); assert.deepEqual([a.sources.parsed!.matches, a.sources.parsed!.odd], [list.length, 1]); assert.deepEqual(check(a, facts).filter((x) => /add up/.test(x)), []);
});
test('below the minimum there is no line, however large the difference looks', () => {
  assert.equal(BAR.games, MIN.against); let left = MIN.against - 1; const few = list.filter((g) => g[5][5][0] !== ogre.id || left-- > 0), w = every(fromParsed(few, facts), facts, ids)[axe.id][3];
  assert.ok(![...w.first.l, ...w.items.l, ...w.order.l].some((f) => f.vs?.some((z) => z[0] === ogre.id)));
  const thin = every(fromParsed(list.slice(0, MIN.variants - 1), facts), facts, ids); assert.equal(thin[axe.id][3].n, MIN.variants - 1, 'too few games are still counted, so the page can say how many');
  for (const z of Object.values(thin).flatMap((r) => Object.values(r))) assert.equal([z.first, z.order, z.items, ...z.tal].reduce((a, b) => a + b.n + b.l.length, 0), 0);
});
test('a longer game is not taken for an enemy: items are compared with games just as long', () => {
  // Against Ogre Magi games are long, and in long games everyone buys it.
  const l = list.map((g, i): Parsed => { const long = i % 5 === 0 || i % 4 === 0, b = [...g[5]]; b[2] = [...b[2]] as Played; b[2][4] = long ? `${x}:2400` : `${y}:600`; return [g[0], g[1], long ? 3000 : 1200, g[3], g[4], b]; });
  assert.ok(!every(fromParsed(l, facts), facts, ids)[axe.id][3].items.l.some((i) => i.vs?.some((z) => z[0] === ogre.id)));
});
test('matches that were not read whole bring no page to any hero, and nothing takes its place when there is none', () => {
  const o = { pro: { matches: [], players: [] }, matches: [], facts, abilityIds: ids, patch: snap.patch, now: snap.patch.since + 9e5 }, a = assemble({ ...o, pile: list });
  assert.deepEqual([a.base, a.heroes[axe.id].rk, a.sources.parsed, a.heroes[axe.id].by], [FLOOR, undefined, { ...a.sources.parsed!, matches: 400, full: 0 }, undefined]);
  const b = assemble({ ...o, pile: [] }); assert.deepEqual([b.heroes[axe.id].by, b.heroes[axe.id].rk, b.sources.parsed], [undefined, undefined, { matches: 0, from: 0, to: 0, full: 0 }]);
});
test('every block of a hero comes from the 7k matches read whole, with exact counts, and lower medals only say what is normal at each one', () => {
  const g = Array.from({ length: 34 }, (_, i) => i * 400), make = (n: number, from: number, lh: number, tier: number) => Array.from({ length: n }, (_, i) => slim(raw(from + i, { radiant_win: i % 2 === 0 }, { xp_per_min: 610, gold_t: g, lh_t: g.map((_, k) => k * lh), dn_t: g.map((_, k) => k), xp_t: g, gold_reasons: { 12: 900 }, camps_stacked: 2, killed: {}, tower_damage: 800, towers_killed: 1, roshans_killed: 0, teamfight_participation: 0.5, obs_placed: 3, sen_placed: 5, obs_log: [{ time: 60, x: 100, y: 90 }], deaths_log: [{ time: 95 }], rank_tier: tier }) as never, tier, damageTypes(facts))!), whole = make(130, 1, 6, 80), low = make(60, 5000, 3, 54);
  const o = { pro: { matches: [], players: [] }, matches: known([...whole, ...list]), facts, abilityIds: ids, patch: snap.patch, now: snap.patch.since + 9e5, pile: [...whole, ...list.map((m) => [m[0] + 1000, ...m.slice(1)] as unknown as Parsed)] }, s = assemble({ ...o, normal: low }), h = facts.heroes[0], d = s.heroes[h.id].rk!, own = Object.values(d.by!);
  const add = (f: (x: (typeof own)[number]) => number) => own.reduce((a, x) => a + f(x), 0); assert.deepEqual([d.n, add((x) => x.items!.n), add((x) => x.obj!.n), s.sources.parsed!.matches, s.sources.parsed!.full, s.sources.normal!.matches], [130, 130, 130, 530, 130, 60]); assert.equal(d.pos!.reduce((a, r) => a + r[1], 0), 130); assert.equal(s.heroes[h.id].by, undefined, 'pro stays apart'); assert.ok(own.some((x) => x.n === 130 && x.var!.n === 130), 'what changes with the enemy goes with its position');
  const { normal: _, ...src } = s.sources, alone = assemble(o); assert.deepEqual([alone.heroes, alone.sources], [s.heroes, src], 'the matches of lower medals change no hero');
  const norm = s.norms!.ranked![d.pos![0][0]]; assert.deepEqual(Object.keys(norm), ['5', '8'], 'each medal has only its own players'); assert.deepEqual([norm['5'].lh10, norm['8'].lh10, norm['5'].dead!.slice(1)], [[30, 30, 30], [60, 60, 60], [1, 0, 0]], 'the eighth medal is the guide itself'); assert.deepEqual(s.norms!.pro, {});
  const issues = (z: Snapshot) => check(z, facts).filter((x) => /ranked games|read whole/.test(x)); assert.deepEqual(issues(s), []); const bad = structuredClone(s); bad.heroes[h.id].rk!.n = 500; assert.ok(issues(bad).length);
});
test('the published variants pass the checks, and a wrong one is caught', () => {
  const issues = (s: Snapshot) => check(s, facts); assert.deepEqual(issues(snap), []);
  const bad = (f: (z: Variants) => void) => { const s: Snapshot = structuredClone(snap); const d = s.heroes[axe.id].rk!.by![3]; d.var = structuredClone(v); f(d.var); return issues(s).join(); };
  assert.equal(bad(() => {}), ''); assert.match(bad((z) => { z.first.l[0].k = 999; }), /more games than were played/); assert.match(bad((z) => { z.items.l[0].id = 'nothing'; }), /does not exist/); assert.match(bad((z) => { z.first.l[1].vs![0][0] = 9999; }), /unknown hero/);
});
test('ranked and pro games are never added, and below 100 nothing takes their place', () => {
  const as = (n: number): Variants => ({ ...v, n }), some = (ranked: number, pro: number, side: Side) => { const h = snap.heroes[axe.id], d = h.rk!.by![3]; return variantsOf({ ...snap, heroes: { ...snap.heroes, [axe.id]: { ...h, by: pro ? { 3: { ...d, var: as(pro) } } : {}, rk: { ...h.rk!, by: { 3: { ...d, var: as(ranked) } } } } } }, axe.id, side, 3)?.n; };
  assert.deepEqual([some(MIN.variants, 120, 'ranked'), some(MIN.variants - 1, 120, 'ranked'), some(150, 120, 'pro'), some(150, 40, 'pro'), some(150, 0, 'pro')], [100, undefined, 120, undefined, undefined]);
});
test('the short list shows the clearest changes, always upwards and with their games', () => {
  const l = cues(v, facts.items); assert.ok(l.length > 0 && l.length <= 4); for (const c of l) { assert.ok(power(c.w) > 0); assert.ok(c.w[1] >= MIN.against); } assert.deepEqual(l.slice(0, 1).map((c) => [c.kind, c.w[0]]), [['first', ogre.id]]);
  const a = split(v, facts.items); assert.deepEqual(a.yes.map((i) => i.id), [x]); assert.ok(a.yes.every((i) => i.vs?.length) && a.no.every((i) => !i.vs?.length));
});
test('every sentence about variants says its patch and its games, in both languages', () => {
  for (const t of [strings.es.va, strings.en.va]) { const s = t.from('7.42', '321', 'Axe', '4.567', ''); for (const z of ['7.42', '321', '4.567']) assert.ok(s.includes(z)); assert.ok(['321', '600'].every((z) => t.growing('321', '600').includes(z))); assert.ok(['42', 'Axe', '7.42'].every((z) => t.lowRanked('42', 'Axe', '7.42').includes(z) && t.lowPro('42', 'Axe', '7.42').includes(z))); assert.ok(t.lowWhy(30).includes('30')); assert.ok(t.method(30, '81', '127').includes('30')); }
});

const raw = (id: number, over: object = {}, who: object = {}) => ({ match_id: id, start_time: snap.patch.since + 10, duration: 2000, radiant_win: true, lobby_type: 7, game_mode: 22, players: Array.from({ length: 10 }, (_, i) => ({ player_slot: i < 5 ? i : 123 + i, hero_id: facts.heroes[i].id, account_id: 4242, personaname: 'Somebody', lane: 1, lane_role: 1, gold_per_min: 500 - i, ability_upgrades_arr: [1, 2], purchase_log: [{ key: 'tango', time: -80 }, { key: 'recipe_x', time: 5 }, { key: 'blink', time: 700 }, { key: 'blink', time: 900 }], damage_inflictor: { null: 100 }, ...who })), ...over });
test('a ranked match is kept without anything about the people in it, and only if it can be used', () => {
  const types = damageTypes(facts), m = slim(raw(7) as never, 55, types)!; assert.equal(m[5].length, 10); assert.equal(m[5][0][4], 'tango:-80,blink:700'); assert.equal(m[5][0][5], 100); assert.doesNotMatch(JSON.stringify(m), /4242|Somebody/);
  for (const bad of [raw(7, { lobby_type: 0 }), raw(7, { game_mode: 23 }), raw(7, { duration: 500 }), raw(7, {}, { purchase_log: null }), raw(7, {}, { ability_upgrades_arr: [] }), raw(7, {}, { leaver_status: 3 }), raw(7, { players: [] })]) assert.equal(slim(bad as never, 55, types), null);
  assert.deepEqual(unpack(pack([m, m])), [m, m]);
});
test('everything the pages need of a ranked match is kept, in the same shape as a pro one', () => {
  const g = Array.from({ length: 34 }, (_, i) => i * 400), m = slim(raw(7, {}, { xp_per_min: 610, gold_t: g, lh_t: g.map((_, i) => i * 6), dn_t: g.map((_, i) => i), xp_t: g, gold_reasons: { 12: 900 }, camps_stacked: 2, killed: { npc_dota_neutral_kobold: 4, npc_dota_creep_goodguys_melee: 30 }, tower_damage: 800, towers_killed: 1, roshans_killed: 0, teamfight_participation: 0.51234, obs_placed: 3, sen_placed: 5, obs_log: [{ time: 60, x: 100.04, y: 90 }] }) as never, 55, damageTypes(facts))!;
  const [p, q] = [players(m)[0], players(m)[9]]; assert.equal(whole(m), true); assert.equal(players(m).length, 10); assert.deepEqual([p.s, q.s, p.won, q.won], [0, 132, true, false]);
  assert.deepEqual([p.g![10], p.g![30], p.g![11], p.lh![5], p.dn![10], p.xp![10], p.xpm, p.neutrals, p.tp, p.wards], [4000, 12000, undefined, 30, 10, 4000, 610, 4, 0.512, '60:100:90']); assert.equal(p.buy, 'tango:-80,blink:700'); assert.equal(p.pos, m[5][0][1]);
  const fell = players(slim(raw(9, {}, { deaths_log: [{ time: 95 }, { time: 1600 }], rank_tier: 74 }) as never, 55, damageTypes(facts))!)[3]; assert.deepEqual([fell.dead, fell.medal, p.dead, p.medal], [[95, 1600], 7, undefined, undefined], 'the second of each death and the medal, when known');
  const short = slim(raw(8, {}, { gold_t: g.slice(0, 20) }) as never, 55, damageTypes(facts))!; assert.equal(players(short)[0].g![20], undefined, 'a minute the match never got to stays empty');
  const old = list[0]; assert.equal(whole(old), false); assert.deepEqual(players(old), [], 'the matches read before this keep out of these numbers');
});
const fake = (o: { broken: number; read: number[] }) => ({ left: () => 9999, sql: async <T>() => [] as T[],
  page: async <T>(p: string) => { const id = Number(/^\/matches\/(\d+)/.exec(p)![1]); if (id === o.broken) throw new Error('OpenDota: HTTP 500'); o.read.push(id); return raw(id) as T; } });
const begin = (): Reach => ({ patch: snap.patch.id, since: snap.patch.since, n: 0, out: 0, day: '', asked: 0 });
test('the matches with the heroes we know least about are read first', () => {
  const all = facts.heroes.map((h) => h.id), ten = (from: number) => all.slice(from, from + 10), have = Object.fromEntries(all.map((h, i) => [h, i < 10 ? 20 : i < 20 ? 300 : GOAL]));
  const wait: Waiting[] = [[9, 0, 0, ten(30)], [8, 0, 0, ten(10)], [7, 0, 0, ten(0)], [6, 0, 0, [...ten(0).slice(0, 5), ...ten(40).slice(0, 5)]]];
  assert.deepEqual(choose(wait, have, 9, all).map((m) => m[0]), [7, 6, 8], 'the one where no hero needs more is not read'); assert.deepEqual(choose(wait, have, 1, all).length, 1); assert.deepEqual(wait.length, 4, 'choosing takes nothing away');
  assert.deepEqual(choose(wait, Object.fromEntries(all.map((h) => [h, GOAL])), 9, all), [], 'with the goal met by all, nothing more is read');
});
test('reading saves as it goes, stops at its limit, and what failed is asked for again', async () => {
  const o = { broken: 0, read: [] as number[] }, reach = begin(), wait = Array.from({ length: 120 }, (_, i): Waiting => [i + 1, snap.patch.since + 5, 80, facts.heroes.slice(0, 10).map((h) => h.id)]), saved: Parsed[] = [], all = wait.length, asked = reach.asked, go = (n: number) => collect(reach, wait, facts, n, (l) => { saved.push(...l); }, fake(o));
  const a = await go(30); assert.deepEqual([a.used, a.got, saved.length, wait.length, reach.n, reach.asked], [30, 30, 30, all - 30, 30, asked + 30]); assert.equal(reach.have![facts.heroes[0].id], 30);
  o.broken = wait[0][0]; await assert.rejects(go(500), /500/); assert.ok(wait.some((w) => w[0] === o.broken)); o.broken = 0; await go(500); assert.equal(wait.length, 0); assert.equal(saved.length, all); assert.equal(new Set(o.read).size, all); assert.equal(new Set(saved.map((m) => m[0])).size, all, 'nothing is saved twice'); assert.equal(reach.n, all);
  assert.deepEqual(unpack<Waiting>(pack([[1, 2, 3, [4]]])), [[1, 2, 3, [4]]]);
});
test('matches given by people are read like any other: once, of this patch, with their level known, and saying nothing about who', async () => {
  const known = { lh_t: [0, 5], gold_t: [0, 100], rank_tier: 74 }, asked: number[] = [], api = { ...fake({ broken: 0, read: [] }), page: async <T>(p: string) => { const id = Number(p.slice(9)); asked.push(id); if (id === 404 || id === 500) throw new Error(`OpenDota: HTTP ${id}`); return raw(id, id === 3 ? { start_time: 5 } : {}, id === 4 ? { ...known, rank_tier: null } : known) as T; } }, reach = begin();
  const cut = begin(); assert.deepEqual((await given([7, 500, 8], new Set(), cut, facts, snap.patch.since, 9, api)).map((m) => m[0]), [7], 'a failure keeps what was already read'); assert.deepEqual([cut.asked, cut.n], [2, 1]); asked.length = 0;
  const out = await given([1, 1, 2, 3, 4, 404, 5, 6], new Set([2]), reach, facts, snap.patch.since, 5, api); assert.deepEqual(asked, [1, 3, 4, 404, 5], 'not the known one, and no more than it may'); assert.deepEqual(out.map((m) => [m[0], m[4]]), [[1, 74], [5, 74]]); assert.deepEqual([reach.asked, reach.n], [5, 2]); assert.doesNotMatch(JSON.stringify(out), /4242|Somebody/);
});
test('the pile counts each match once, only of its patch, and lives with a damaged file', () => {
  const dir = mkdtempSync(`${tmpdir()}/pile-`); try {
    assert.equal(pile('7.42', 0, dir), null); writeFileSync(`${dir}/7.42-a.gz`, pack(list.slice(0, 10))); writeFileSync(`${dir}/7.42-b.gz`, pack(list.slice(5, 15))); writeFileSync(`${dir}/7.41-a.gz`, pack(list.slice(20, 30))); writeFileSync(`${dir}/7.42-c.gz`, 'broken');
    assert.equal(pile('7.42', 0, dir)!.length, 15); assert.equal(pile('7.43', 0, dir), null); assert.equal(pile('7.42', 0, `${dir}/no`), null);
  } finally { rmSync(dir, { recursive: true }); }
});
/** An OpenDota where nobody has asked to read anything: it reads what it is asked for, a nap later. */
const world = () => { const o = { clock: 1_800_000_000_000, sent: [] as number[], read: new Set<number>(), naps: 0, bad: 0 }, line = Array.from({ length: 34 }, (_, i) => i * 400); return { o, api: { left: () => 9999, now: () => o.clock, nap: async (ms: number) => { o.clock += ms; if (ms > 1000) { o.naps++; o.sent.forEach((x) => o.read.add(x)); } }, read: async (id: number) => { o.sent.push(id); return {}; },
  sql: async <T>(q: string) => (/max\(match_id\)/.test(q) ? [{ m: '9000000' }] : /unnest/.test(q) ? [{ k: 1, h: 1, n: '7' }, { k: 7, h: 1, n: '9' }] : [1, 2, 3, 4, 5, 6, 7].flatMap((k) => Array.from({ length: Number(/i <= (\d+)/.exec(q)![1]) }, (_, i) => ({ k, m: String(k * 100_000 + i), r: k * 10 + 3 })))) as T[],
  page: async <T>(p: string) => { const id = Number(p.slice(9)); return (id === o.bad ? raw(id, { duration: 300 }) : raw(id, {}, o.read.has(id) ? { gold_t: line, lh_t: line } : { purchase_log: null })) as T; } } }; };
test('what is normal at each medal: the same number of matches of each, picked at random, asked for once and read when they are ready', async () => {
  const had = (k: number, n: number) => Array.from({ length: n }, (_, i) => slim(raw(k * 1000 + i, {}, { gold_t: [0, 1], lh_t: [0, 1] }) as never, k * 10 + 4, damageTypes(facts))!), some = [...had(7, 150), ...had(3, 3)];
  assert.deepEqual(lacks(some, [[1, 12, 0]], 14), { 1: 2, 2: 3, 3: 0, 4: 3, 5: 3, 6: 3, 7: 0 }, 'the medal with the fewest goes first'); assert.deepEqual(lacks([], [], 9999), { 1: EACH, 2: EACH, 3: EACH, 4: EACH, 5: EACH, 6: EACH, 7: EACH });
  assert.equal(lacks([...had(7, 2), ...had(8, 5)], [], 9999)[7], EACH - 2, 'Immortal is in the guide');
  const { o, api } = world(); let kept: Asked[] = [], got: Parsed[] = []; o.bad = 100_000; const run = (minutes: number, most: number, asked = kept) => medals({ had: got, asked, facts, most, until: o.clock + minutes * 60_000, save: (l, w) => { got.push(...l); kept = w; } }, api);
  const a = await run(1, 14); assert.deepEqual([a.sent, a.got, a.wait, kept.length], [14, 0, 14, 14], 'without time to wait they stay for the next run'); assert.equal(new Set(o.sent).size, 14);
  o.sent.forEach((x) => o.read.add(x)); const b = await run(1, 0); assert.deepEqual([b.sent, b.got, b.out, b.wait], [0, 13, 1, 0], 'read later; the one cut short is left out'); assert.deepEqual([...new Set(got.map((m) => Math.floor(m[4] / 10)))].sort(), [1, 2, 3, 4, 5, 6, 7]);
  const c = await run(20, 7); assert.deepEqual([c.sent, c.got + c.out, c.wait, o.naps], [7, 7, 0, 1]); const good = o.sent.filter((x) => x !== 100_000); assert.equal(new Set(good).size, good.length, 'none is asked for twice');
  assert.equal((await run(1, 0, [[5, 12, o.clock / 1000 - 3 * 86_400]])).wait, 0, 'after two days it is given up'); assert.deepEqual(await rates(api), { 1: { 1: 7 }, 7: { 1: 9 } });
});
