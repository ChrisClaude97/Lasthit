import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { assemble } from '../pipeline/assemble';
import { readJson } from '../pipeline/files';
import { choose, collect, damageTypes, fair, given, GOAL, look, pack, players, reached, slim, unpack, whole, type Parsed, type Played, type Reach, type Waiting } from '../pipeline/parsed';
import { pile } from '../pipeline/pile';
import { check } from '../pipeline/validate';
import { BAR, every, fromParsed, prune } from '../pipeline/variants';
import { MIN } from '../src/config';
import { strings } from '../src/i18n';
import { cues, power, samples, split, type Side } from '../src/pick';
import { norms, openers, type Row } from '../pipeline/aggregate';
import type { Previous, Snapshot, StaticData, Variants } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), ids: Record<string, string> = readJson('node_modules/dotaconstants/build/ability_ids.json'), snap: Snapshot = readJson('src/data/snapshot.json'), prev: Previous = readJson('src/data/previous.json');
const hero = (key: string) => facts.heroes.find((h) => h.key === key)!, axe = hero('axe'), ogre = hero('ogre_magi'), [Q, W, E, R] = axe.ab.map((a) => a.id);
const names = Object.keys(facts.items).filter((k) => facts.items[k].c > 1000), others = facts.heroes.filter((h) => h.id !== axe.id && h.id !== ogre.id);
/** Axe in the offlane against `rival`. The rest are others, each time different ones. */
function game(m: number, rival: number, first: number, bought: string[], won: boolean): Parsed {
  const rest = Array.from({ length: 8 }, (_, i) => others[(m * 8 + i) % others.length].id), nine = [first, first === W ? E : W, Q, Q, Q, R, Q, E, E], buy = bought.map((k, i) => `${k}:${600 + i * 60}`).join(',');
  const p = (h: number, pos: number, lane: number, ab = [1], b = 'tango:0'): Played => [h, pos, lane, ab.join(','), b, 100, 50, 0];
  return [m, snap.patch.since + m, 2000, won ? 1 : 0, 50, [p(rest[0], 1, 1), p(rest[1], 2, 2), p(axe.id, 3, 3, nine, buy), p(rest[2], 4, 3), p(rest[3], 5, 1), p(rival, 1, 3), p(rest[4], 2, 2), p(rest[5], 3, 1), p(rest[6], 4, 1), p(rest[7], 5, 3)]];
}
/** 400 games: against Ogre Magi (80) they start with E in half of them and buy `x` in three of four; otherwise in one of ten. */
const [x, y, z0] = names, list = Array.from({ length: 400 }, (_, i) => { const o = i % 5 === 0, j = Math.floor(i / 5); return game(i + 1, o ? ogre.id : others[i % others.length].id, (o ? j % 2 : i % 10) === 0 ? E : W, [...((o ? j % 4 > 0 : i % 10 === 1) ? [x] : []), ...(i % 3 ? [y] : []), z0], i % 2 === 0); });
const seen = every(fromParsed(list, facts), facts, ids), v = seen[axe.id];

test('variants: every share is a count of games, and only a real change names an enemy', () => {
  assert.deepEqual([v.n, v.first.n, v.items.n], [400, 400, 400]); assert.deepEqual(v.first.l.map((f) => f.id), [W, E]);
  const e = v.first.l[1], [who, n, k, usual] = e.vs![0]; assert.deepEqual([who, n, k], [ogre.id, 80, 40]);
  assert.equal(e.k, list.filter((g) => g[5][2][3].startsWith(`${E},`)).length); assert.equal(usual, Math.round((e.k / 400) * 1000) / 1000); assert.equal(e.vs!.length, 1);
  const item = v.items.l.find((i) => i.id === x)!; assert.deepEqual(item.vs!.map((w) => w.slice(0, 3)), [[ogre.id, 80, 60]]);
  assert.equal(v.items.l.find((i) => i.id === y)!.vs, undefined, 'bought just as often against everyone: no line');
  assert.equal(v.order.l.reduce((a, o) => a + o.k, 0), 400); for (const o of v.order.l) assert.match(o.at, /^\d{3}$/);
});
test('what is normal: a hero read on purpose more often does not weigh more than it is picked', () => {
  const row = (h: number, lh: number, dead: number[] | undefined, medal: number) => ({ h, pos: 1, gpm: lh * 10, lh: Object.assign([], { 10: lh }), obs: 1, sen: 0, dead, medal, won: true }) as unknown as Row;
  // Hero 1 was read three times as often as hero 2, but is picked a tenth as much.
  const all = [...Array.from({ length: 300 }, () => row(1, 20, [100, 700], 7)), ...Array.from({ length: 100 }, () => row(2, 60, [1600], 7))];
  assert.equal(norms(all)[1].all.lh10[1], 20); const w = norms(all, { 1: 10, 2: 100 })[1]; assert.equal(w.all.lh10[1], 60); assert.equal(w['7'].n, 400); assert.equal(w['6'], undefined);
  assert.deepEqual(w.all.dead, [400, 0.09, 0.09, 0.91]); assert.deepEqual(norms(all.slice(0, 40))[1], {}, 'below the minimum nothing is normal');
});
test('the first expensive item: only the first one counts, only from 20 games, and heroes weigh what they are picked', () => {
  const go = (h: number, buy: string, n: number) => Array.from({ length: n }, () => ({ h, pos: 1, buy })), all = [...go(1, 'boots:200,bfury:900,black_king_bar:1500', 90), ...go(2, 'black_king_bar:1200,bfury:1800', 30), ...go(2, 'radiance:1000', 19), ...go(2, 'relic:700,boots:100', 5)], f = openers(all, facts.items)[1];
  assert.equal(f.n, 139, 'a piece alone is not an item'); assert.deepEqual(f.l, [['bfury', 90, 900, 900, 900], ['black_king_bar', 30, 1200, 1200, 1200]]); assert.equal(f.at[1], 900); assert.equal(openers(all, facts.items, { 1: 1, 2: 1000 })[1].at[1], 1200);
  assert.equal(openers(all.slice(0, 40), facts.items)[1], undefined);
});
test('a match where somebody has more gold by minute 5 than a normal one gives is left out, and it is said', () => {
  const rich = (at: number) => { const m = structuredClone(list[0]); m[0] = 77; m[5][3][4] = `boots:150,claymore:${at},mithril_hammer:${at},desolator:${at}`; return m; }; assert.equal(fair(rich(200)), true, 'some gold early is just a good start'); const odd = rich(200); odd[5][3][4] += ',relic:290'; assert.equal(fair(odd), false); const late = rich(1200); late[5][3][4] += ',relic:1290'; assert.equal(fair(late), true); assert.ok(list.every(fair));
  const a = assemble({ pro: { matches: [], players: [] }, matches: [], facts, abilityIds: ids, patch: snap.patch, history: [], now: snap.patch.since + 9e5, pile: [...list, odd] }); assert.deepEqual([a.sources.parsed!.matches, a.sources.parsed!.odd], [list.length, 1]); assert.deepEqual(check(a, facts).filter((x) => /add up/.test(x)), []);
});
test('below the minimum there is no line, however large the difference looks', () => {
  assert.equal(BAR.games, MIN.against); let left = MIN.against - 1; const few = list.filter((g) => g[5][5][0] !== ogre.id || left-- > 0), w = every(fromParsed(few, facts), facts, ids)[axe.id];
  assert.ok(![...w.first.l, ...w.items.l, ...w.order.l].some((f) => f.vs?.some((z) => z[0] === ogre.id)));
  const thin = every(fromParsed(list.slice(0, MIN.variants - 1), facts), facts, ids); assert.equal(thin[axe.id].n, MIN.variants - 1, 'too few games are still counted, so the page can say how many');
  for (const z of Object.values(thin)) assert.equal([z.first, z.order, z.items, ...z.tal].reduce((a, b) => a + b.n + b.l.length, 0), 0);
});
test('a longer game is not taken for an enemy: items are compared with games just as long', () => {
  // Against Ogre Magi games are long, and in long games everyone buys it.
  const l = list.map((g, i): Parsed => { const long = i % 5 === 0 || i % 4 === 0, b = [...g[5]]; b[2] = [...b[2]] as Played; b[2][4] = long ? `${x}:2400` : `${y}:600`; return [g[0], g[1], long ? 3000 : 1200, g[3], g[4], b]; });
  assert.ok(!every(fromParsed(l, facts), facts, ids)[axe.id].items.l.some((i) => i.vs?.some((z) => z[0] === ogre.id)));
});
test('the ranked sample goes into the snapshot by itself, passes every check, and stays when the pile is not there', () => {
  const pro = { matches: [], players: [] }, o = { pro, matches: [], facts, abilityIds: ids, patch: snap.patch, history: [], now: snap.patch.since + 9e5 }, a = assemble({ ...o, pile: [...list, [9e9, 1, 2000, 1, 50, list[0][5]] as Parsed] });
  assert.equal(a.heroes[axe.id].var!.n, 400, 'a match from before the patch is not counted'); assert.equal(a.sources.parsed!.matches, 400); assert.equal(a.heroes[axe.id].pvar, undefined);
  const b = assemble({ ...o, had: a, pile: null }); assert.deepEqual(b.heroes[axe.id].var, a.heroes[axe.id].var); assert.deepEqual(b.sources.parsed, a.sources.parsed);
  assert.equal(assemble({ ...o, had: a, patch: { ...snap.patch, id: '9.99' } }).heroes[axe.id].var, undefined, 'a new patch starts from zero');
  const gone = { ...facts, items: Object.fromEntries(Object.entries(facts.items).filter(([k]) => k !== x)) }; assert.ok(!assemble({ ...o, facts: gone, had: a }).heroes[axe.id].var!.items.l.some((i) => i.id === x));
});
test('every block of a hero comes from the ranked matches read whole, with exact counts, and stays when the pile is not there', () => {
  const g = Array.from({ length: 34 }, (_, i) => i * 400), whole = Array.from({ length: 130 }, (_, i) => slim(raw(i + 1, { radiant_win: i % 2 === 0 }, { xp_per_min: 610, gold_t: g, lh_t: g.map((_, k) => k * 6), dn_t: g.map((_, k) => k), xp_t: g, gold_reasons: { 12: 900 }, camps_stacked: 2, killed: {}, tower_damage: 800, towers_killed: 1, roshans_killed: 0, teamfight_participation: 0.5, obs_placed: 3, sen_placed: 5, obs_log: [{ time: 60, x: 100, y: 90 }] }) as never, 74, damageTypes(facts))!);
  const o = { pro: { matches: [], players: [] }, matches: [], facts, abilityIds: ids, patch: snap.patch, history: [], now: snap.patch.since + 9e5 }, s = assemble({ ...o, pile: [...whole, ...list.map((m) => [m[0] + 1000, ...m.slice(1)] as unknown as Parsed)] }), h = facts.heroes[0], d = s.heroes[h.id].rk!;
  assert.deepEqual([d.n, d.items!.n, d.obj!.n, s.sources.parsed!.matches, s.sources.parsed!.full], [130, 130, 130, 530, 130]); assert.deepEqual(s.sources.parsed!.rank, { 5: 400, 7: 130 }); assert.equal(d.pos!.reduce((a, r) => a + r[1], 0), 130); assert.equal(s.heroes[h.id].items?.n ?? 0, 0, 'pro stays apart');
  const norm = s.norms!.ranked!; assert.equal(Object.values(norm).reduce((x, r) => x + (r.all?.n ?? 0), 0), 1300, 'ten players a match, each in one position'); assert.deepEqual([norm[d.pos![0][0]].all.lh10, norm[d.pos![0][0]].all.dead], [[60, 60, 60], undefined], 'no deaths known: none said'); assert.deepEqual(s.norms!.pro, {});
  const issues = (z: Snapshot) => check(z, facts).filter((x) => /ranked games|read whole/.test(x)); assert.deepEqual(issues(s), []); const bad = structuredClone(s); bad.heroes[h.id].rk!.n = 500; assert.ok(issues(bad).length);
  const b = assemble({ ...o, had: s, pile: null }); assert.deepEqual(b.heroes[h.id].rk!.items, d.items); assert.deepEqual(b.sources.parsed, s.sources.parsed); assert.equal(assemble({ ...o, had: s, patch: { ...snap.patch, id: '9.99' } }).heroes[h.id].rk, undefined, 'a new patch starts from zero');
  const gone = { ...facts, items: Object.fromEntries(Object.entries(facts.items).filter(([k]) => k !== 'blink')) }; assert.ok(!assemble({ ...o, facts: gone, had: s }).heroes[h.id].rk!.items!.list.some((i) => i[0] === 'blink'));
});
test('the published variants pass the checks, and a wrong one is caught', () => {
  const issues = (s: Snapshot) => check(s, facts); assert.deepEqual(issues(snap), []);
  const bad = (f: (z: Variants) => void) => { const s: Snapshot = structuredClone(snap); s.heroes[axe.id].var = structuredClone(v); f(s.heroes[axe.id].var!); return issues(s).join(); };
  assert.equal(bad(() => {}), ''); assert.match(bad((z) => { z.first.l[0].k = 999; }), /more games than were played/); assert.match(bad((z) => { z.items.l[0].id = 'nothing'; }), /does not exist/); assert.match(bad((z) => { z.first.l[1].vs![0][0] = 9999; }), /unknown hero/);
});
test('a talent Valve replaced loses its numbers, and nothing takes their place', () => {
  const old = prev.heroes[axe.id].var!, i = old.tal.findIndex((t) => t.l.length), t = prune(old, axe, facts, new Set([axe.tal[i][0].id])).tal[i]; assert.deepEqual(t, { n: 0, l: [] });
});
const as = (n: number, z = v): Variants => ({ ...z, n }), some = (ranked: number, pro: number, old: number, side: Side = 'ranked') => {
  const h = { ...snap.heroes[axe.id], var: as(ranked), pvar: pro ? as(pro) : undefined }; return samples({ ...snap, heroes: { ...snap.heroes, [axe.id]: h } }, { ...prev, heroes: { ...prev.heroes, [axe.id]: { ...prev.heroes[axe.id], var: as(old) } } }, axe.id, side);
};
test('samples are never mixed: ranked ones of this patch from 100 games, and pro ones apart, where the patch before is labelled', () => {
  const at = (l: ReturnType<typeof some>) => l.map((s) => [s.who, s.old, s.patch, s.v.n]);
  assert.deepEqual(at(some(MIN.variants, 120, 1181)), [['ranked', false, snap.patch.id, 100]]); assert.deepEqual(at(some(MIN.variants - 1, 120, 1181)), [], 'below 100 nothing takes its place');
  assert.deepEqual(at(some(150, 120, 1181, 'pro')), [['pro', false, snap.patch.id, 120], ['pro', true, prev.patch, 1181]]); assert.deepEqual(at(some(150, 40, 1181, 'pro')), [['pro', true, prev.patch, 1181]]); assert.deepEqual(some(150, 0, MIN.variants - 1, 'pro'), []);
});
test('the short list shows the clearest changes, always upwards and with their games', () => {
  const l = cues(v, facts.items); assert.ok(l.length > 0 && l.length <= 4); for (const c of l) { assert.ok(power(c.w) > 0); assert.ok(c.w[1] >= MIN.against); } assert.deepEqual(l.slice(0, 1).map((c) => [c.kind, c.w[0]]), [['first', ogre.id]]);
  const a = split(prev.heroes[axe.id].var!, facts.items); assert.ok(a.yes.some((i) => i.id === 'soul_ring'), 'Soul Ring on Axe changes with the enemy'); assert.ok(a.no.some((i) => i.id === 'ring_of_protection')); assert.ok(a.yes.every((i) => i.vs?.length) && a.no.every((i) => !i.vs?.length));
});
test('every sentence about variants says its patch and its games, in both languages', () => {
  for (const t of [strings.es.va, strings.en.va]) { const s = t.from('7.42', '321', 'Axe', '4.567', ''); for (const z of ['7.42', '321', '4.567']) assert.ok(s.includes(z)); assert.ok(['321', '600'].every((z) => t.growing('321', '600').includes(z))); assert.ok(['7.42', '7.41'].every((z) => t.prosOld('7.42', '7.41').includes(z))); assert.ok(t.few('5 x', 100).includes('100')); assert.ok(t.method(30, '81', '127').includes('30')); }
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
const fake = (o: { top: number; broken: number; read: number[]; pages?: number }) => ({ left: () => 9999,
  page: async <T>(p: string) => { const one = /^\/matches\/(\d+)/.exec(p); if (one) { if (Number(one[1]) === o.broken) throw new Error('OpenDota: HTTP 500'); o.read.push(Number(one[1])); return raw(Number(one[1])) as T; } o.pages = (o.pages ?? 0) + 1; const below = Number(/less_than_match_id=(\d+)/.exec(p)?.[1] ?? o.top + 1); return Array.from({ length: 10 }, (_, i) => ({ match_id: below - 1 - i })).filter((q) => q.match_id > 0) as T; },
  sql: async <T>(q: string) => /in \(([\d,]+)\)/.exec(q)![1].split(',').map(Number).filter((n) => n % 2 === 0).sort((a, b) => b - a).map((m) => ({ m: String(m), r: 50, t: m < 700 ? 1 : snap.patch.since + 5, a: facts.heroes.slice(0, 5).map((h) => h.id), b: facts.heroes.slice(5, 10).map((h) => h.id) })) as T[] });
const begin = (): Reach => ({ patch: snap.patch.id, since: snap.patch.since, seen: [], n: 0, out: 0, day: '', asked: 0 });
test('looking goes back without passing twice over the same matches, and counts what it asks', async () => {
  const o = { top: 1000, broken: 0, read: [] as number[] }, reach = begin(), wait: Waiting[] = []; const a = await look(reach, wait, 8, fake(o)); assert.equal(a.used, 8); assert.deepEqual([reach.asked, reach.looked], [8, 8]); assert.equal(a.got, wait.length); assert.equal(reach.seen.length, 1);
  o.top = 1050; await look(reach, wait, 500, fake(o)); const ids = wait.map((w) => w[0]).sort((p, q) => q - p); assert.deepEqual(ids, Array.from({ length: 176 }, (_, i) => 1050 - 2 * i), 'every ranked match of the patch once, and none from before'); assert.equal(reach.seen.length, 1); assert.deepEqual(wait[0][3].length, 10);
});
test('the matches with the heroes we know least about are read first', () => {
  const all = facts.heroes.map((h) => h.id), ten = (from: number) => all.slice(from, from + 10), have = Object.fromEntries(all.map((h, i) => [h, i < 10 ? 20 : i < 20 ? 300 : GOAL]));
  const wait: Waiting[] = [[9, 0, 0, ten(30)], [8, 0, 0, ten(10)], [7, 0, 0, ten(0)], [6, 0, 0, [...ten(0).slice(0, 5), ...ten(40).slice(0, 5)]]];
  assert.deepEqual(choose(wait, have, 9, all).map((m) => m[0]), [7, 6, 8], 'the one where no hero needs more is not read'); assert.deepEqual(choose(wait, have, 1, all).length, 1); assert.deepEqual(wait.length, 4, 'choosing takes nothing away');
  assert.deepEqual(choose(wait, Object.fromEntries(all.map((h) => [h, GOAL])), 9, all), [], 'with the goal met by all, nothing more is read');
});
test('reading saves as it goes, stops at its limit, and what failed is asked for again', async () => {
  const o = { top: 1000, broken: 0, read: [] as number[] }, reach = begin(), wait: Waiting[] = [], saved: Parsed[] = []; await look(reach, wait, 40, fake(o)); const all = wait.length, asked = reach.asked, go = (n: number) => collect(reach, wait, facts, n, (l) => { saved.push(...l); }, fake(o));
  const a = await go(30); assert.deepEqual([a.used, a.got, saved.length, wait.length, reach.n, reach.asked], [30, 30, 30, all - 30, 30, asked + 30]); assert.equal(reach.have![facts.heroes[0].id], 30);
  o.broken = wait[0][0]; await assert.rejects(go(500), /500/); assert.ok(wait.some((w) => w[0] === o.broken)); o.broken = 0; await go(500); assert.equal(wait.length, 0); assert.equal(saved.length, all); assert.equal(new Set(o.read).size, all); assert.equal(new Set(saved.map((m) => m[0])).size, all, 'nothing is saved twice'); assert.equal(reach.n, all);
  assert.deepEqual(unpack<Waiting>(pack([[1, 2, 3, [4]]])), [[1, 2, 3, [4]]]);
});
test('matches given by people are read like any other: once, of this patch, with their level known, and saying nothing about who', async () => {
  const known = { lh_t: [0, 5], gold_t: [0, 100], rank_tier: 74 }, asked: number[] = [], api = { ...fake({ top: 1, broken: 0, read: [] }), page: async <T>(p: string) => { const id = Number(p.slice(9)); asked.push(id); if (id === 404 || id === 500) throw new Error(`OpenDota: HTTP ${id}`); return raw(id, id === 3 ? { start_time: 5 } : {}, id === 4 ? { ...known, rank_tier: null } : known) as T; } }, reach = begin();
  const cut = begin(); assert.deepEqual((await given([7, 500, 8], new Set(), cut, facts, snap.patch.since, 9, api)).map((m) => m[0]), [7], 'a failure keeps what was already read'); assert.deepEqual([cut.asked, cut.n], [2, 1]); asked.length = 0;
  const out = await given([1, 1, 2, 3, 4, 404, 5, 6], new Set([2]), reach, facts, snap.patch.since, 5, api); assert.deepEqual(asked, [1, 3, 4, 404, 5], 'not the known one, and no more than it may'); assert.deepEqual(out.map((m) => [m[0], m[4]]), [[1, 74], [5, 74]]); assert.deepEqual([reach.asked, reach.n], [5, 2]); assert.doesNotMatch(JSON.stringify(out), /4242|Somebody/);
});
test('the pile counts each match once, only of its patch, and lives with a damaged file', () => {
  const dir = mkdtempSync(`${tmpdir()}/pile-`); try {
    assert.equal(pile('7.42', 0, dir), null); writeFileSync(`${dir}/7.42-a.gz`, pack(list.slice(0, 10))); writeFileSync(`${dir}/7.42-b.gz`, pack(list.slice(5, 15))); writeFileSync(`${dir}/7.41-a.gz`, pack(list.slice(20, 30))); writeFileSync(`${dir}/7.42-c.gz`, 'broken');
    assert.equal(pile('7.42', 0, dir)!.length, 15); assert.equal(pile('7.43', 0, dir), null); assert.equal(pile('7.42', 0, `${dir}/no`), null);
  } finally { rmSync(dir, { recursive: true }); }
});
