/** The personal summary and the visit to OpenDota that feeds it. Every game here is made up. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { ASKS, Busy, empty, LEAST, openDota, pause, stateOf, visit, whose, whyNot, type Ask, type Kept } from '../src/me/games';
import { en, es } from '../src/tenText';
import { readMine, SURE, TEN, ten, type Mine, type RawMatch } from '../src/ten';
import { fell, howDied, type Fight } from '../src/stats';
import type { Norm, Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), real: Snapshot = readJson('src/data/snapshot.json'), id = (k: string) => facts.heroes.find((h) => h.key === k)!.id, am = id('antimage'), NOW = 1_800_000_000, SINCE = NOW - 60 * 86_400, ME = 7;
/** One whole match: they play `hero`, with the most gold of their team, in the safe lane. */
const raw = (m: number, at: number, more: Record<string, unknown> = {}, match: Record<string, unknown> = {}): RawMatch => ({
  match_id: m, start_time: at, duration: 2400, radiant_win: true, lobby_type: 7, game_mode: 22, ...match,
  players: Array.from({ length: 10 }, (_, i) => ({ account_id: i ? null : ME, player_slot: i < 5 ? i : 123 + i, hero_id: i ? facts.heroes.filter((h) => h.id !== am)[i].id : am, gold_per_min: 700 - 100 * (i % 5), lane_role: [1, 2, 3, 3, 1][i % 5], leaver_status: 0,
    lh_t: Array.from({ length: 41 }, (_, k) => k * 5), deaths_log: [{ time: 300 }, { time: 700 }, { time: 1600 }], purchase_log: [{ key: 'tango', time: -60 }, { key: 'bfury', time: 1000 }, { key: 'recipe_nothing', time: 1 }], ability_upgrades_arr: [], obs_placed: 2, sen_placed: 3, ...(i ? {} : more) })),
} as unknown as RawMatch);
const norm = (x: Partial<Norm> = {}): Norm => ({ n: 500, lh10: [40, 50, 60], gpm: [500, 600, 700], wards: [6, 9], dead: [500, 1, 2, 2], ...x } as Norm);
const snap = (ranked: Record<string, Norm>, heroes: Snapshot['heroes'] = {}): Snapshot => ({ ...real, heroes, norms: { ranked: { 1: ranked } as any, pro: { 1: norm({ lh10: [60, 75, 90], falls: 4 } as any) } as any }, kinds: [[], []] });
const game = (m: number, x: Partial<Mine> = {}): Mine => ({ m, t: NOW - m * 3600, d: 2400, h: am, pos: 1, won: m % 2 === 0, gpm: 600, lh10: 50, dead: [300, 700, 800, 1600, 1700], buy: [], ab: [], obs: 0, sen: 0, foes: [], ...x }), games = (n: number, x: Partial<Mine> = {}) => Array.from({ length: n }, (_, i) => game(i + 1, x));

test('reads one game of theirs, and nothing of the other nine players', () => {
  const g = readMine(raw(1, NOW), ME, facts) as Mine;
  assert.deepEqual([g.h, g.pos, g.won, g.lh10, g.dead, g.foes.length], [am, 1, true, 50, [300, 700, 1600], 5]); assert.deepEqual(g.buy, [['tango', -60], ['bfury', 1000]]);
  assert.ok(!/account|name|slot/.test(JSON.stringify(g)));
  assert.equal(readMine(raw(1, NOW, { purchase_log: null }), ME, facts), 'unread');
  for (const x of [{ lobby_type: 0 }, { game_mode: 23 }, { duration: 600 }]) assert.equal(readMine(raw(1, NOW, {}, x), ME, facts), 'other');
  assert.equal(readMine(raw(1, NOW, { leaver_status: 3 }), ME, facts), 'other'); assert.equal(readMine(raw(1, NOW), 99, facts), 'other');
});
test('each person is compared with their own medal, whoever connects, and never with another one', () => {
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) { const d = ten(games(10), snap({ [k]: norm({ gpm: [550, 650, 750] }), [k === 8 ? 7 : k + 1]: norm() } as any), facts, k)!; assert.equal(d.rows[0].norm!.gpm[1], 650); assert.equal(d.rows[0].pro!.lh10[1], 75); }
  for (const k of [0, 2, 6]) { const d = ten(games(10), snap({ all: norm(), 7: norm() } as any), facts, k)!; assert.equal(d.rows[0].norm, undefined, 'without enough of that medal nothing takes its place'); assert.equal(d.dead.norm, null); assert.ok(!d.tips.some((x) => ['dead', 'lh', 'gpm', 'bkb', 'wards'].includes(x.k))); }
  for (const w of [es, en]) { assert.ok(w.noMedal('X').includes('X') && w.sample('9', 'X').includes('X') && w.bkbNorm('X', '9').includes('X')); assert.match(w.twoBases, /7k\+/); }
});
test('what is far from normal is said first, with their number, the normal one and a goal', () => {
  const d = ten(games(10, { lh10: 30, dead: [700, 710, 720, 730, 740, 750] }), snap({ 7: norm() } as any), facts, 7)!;
  assert.ok(d.tips.length >= 2 && d.tips.length <= 3); assert.ok(d.tips.every((x) => x.z >= SURE)); assert.deepEqual(new Set(d.tips.map((x) => x.k)), new Set(['dead', 'lh']));
  assert.deepEqual(d.dead.mine, [0, 6, 0]); assert.deepEqual(d.dead.norm, [1, 2, 2]);
});
test('ordinary games never become a clear warning: at most two small ones, marked as possible chance', () => {
  const d = ten(games(10, { gpm: 595 }), snap({ 7: norm() } as any), facts, 7)!; assert.ok(d.tips.length <= 2); assert.ok(d.tips.every((x) => x.z < SURE)); assert.ok(es.maybe.includes('casualidad') && en.maybe.includes('chance'));
});
test('a small gap in deaths is not painted as a clear one', () => {
  const small = ten(games(10, { dead: [300, 700, 800, 1600, 1700] }), snap({ 7: norm({ dead: [500, 1, 1.8, 2] }) } as any), facts, 7)!.dead, big = ten(games(10, { dead: [700, 710, 720, 730] }), snap({ 7: norm() } as any), facts, 7)!.dead;
  assert.ok(small.mine[1] > small.norm![1] && small.z[1] > 0 && small.z[1] < SURE); assert.ok(big.z[1] >= SURE); assert.ok(big.z[0] <= -SURE);
});
test('without enough data behind, there is no comparison instead of an invented one', () => {
  const d = ten(games(10), { ...snap({} as any), norms: undefined }, facts, 7)!; assert.equal(d.tips.length, 0); assert.equal(d.dead.norm, null); assert.equal(d.rows[0].norm, undefined); assert.deepEqual([d.keys, d.fits, d.orders, d.picks], [[], [], [], []]);
});
test('the first expensive item is timed against their medal, and the hero of the guide goes apart as a reference', () => {
  const big = (at: number) => ({ 1: { n: 60, l: [['bfury', 40, at - 60, at, at + 60]] } }), hero = { [am]: { rk: { big: big(900) }, big: big(700) } } as any, first = { 1: { n: 900, at: [780, 880, 1000], l: [['bfury', 600, 840, 920, 1010]] } } as any;
  const of = (buy: [string, number][], medal: number, norms: object, heroes = hero) => { const s = snap({ 7: norm(), 8: norm() } as any, heroes); return ten(games(10, { buy }), { ...s, norms: { ...s.norms!, ...norms } }, facts, medal)!; };
  const mine = of([['tango', -60], ['blades_of_attack', 300], ['bfury', 1200], ['black_king_bar', 1500]], 7, { own: { 7: first }, first: { 1: { ...first[1], l: [['bfury', 600, 1, 2, 3]] } } }), x = mine.keys[0];
  assert.deepEqual([mine.keys.length, x.id, x.by, x.usual, x.n, x.guide, x.pro], [10, 'bfury', 'item', [840, 920, 1010], 600, [900, 40], 700]); const late = mine.tips.find((y) => y.k === 'late')!; assert.equal(late.k === 'late' && late.by, 280);
  // Immortal is the guide itself: the hero, when it has enough games.
  assert.deepEqual([8].map((k) => { const y = of([['bfury', 1200]], k, { first }).keys[0]; return [y.by, y.usual![1], y.guide]; }), [['hero', 900, undefined]]);
  // Any item of their medal never says that they are late, and without their medal there is only the reference.
  const any = of([['radiance', 1300], ['bfury', 1700]], 7, { own: { 7: first } }, {}); assert.deepEqual([any.keys[0].id, any.keys[0].by, any.keys[0].usual![1], any.keys[0].n], ['radiance', 'any', 880, 900]); assert.ok(!any.tips.some((y) => y.k === 'late')); assert.ok(any.good?.k !== 'late');
  const none = of([['bfury', 1200]], 7, { own: { 6: first }, first }); assert.deepEqual([none.keys[0].by, none.keys[0].usual, none.keys[0].guide], ['none', undefined, [900, 40]]); assert.ok(!none.tips.some((y) => y.k === 'late'));
  assert.equal(of([['boots', 200], ['relic', 900]], 7, { own: { 7: first } }).keys.length, 0, 'a piece of an item is not an item');
  assert.match(es.keyBy.item('Kez', 'Carry', 'Divino'), /Divino/); assert.match(es.keyGuide('Kez', '15', '40', null), /15 en 7k\+ \(40 partidas\)\.$/); assert.match(en.keyGuide('Kez', null, '', '12'), /at min 12 in pro games\.$/);
});
/** A team fight, and how many times player 0 used Black King Bar in it. */
const fight = (start: number, end: number, used = 0): Fight => ({ start, end, players: [{ item_uses: used ? { black_king_bar: used } : {} as Record<string, number> }] });
test('only the deaths where it is certain count as Black King Bar unused', () => {
  const f = [fight(900, 950), fight(1600, 1650), fight(2000, 2050, 1), fight(2300, 2350)];
  // Before buying it, unused in a fight, used in a fight, right after that one (it may be recharging), in a later fight, alone.
  assert.equal(howDied(0, [500, 920, 1620, 2030, 2100, 2320, 2500], 1500, 1, f), '-fnuOno|0');
  const how = '-fnuOno|0', dead = [500, 920, 1620, 2030, 2100, 2320, 2500]; assert.deepEqual(fell(how, dead), [{ n: 1, out: 1, had: 0, no: 0, used: 0 }, { n: 1, out: 0, had: 0, no: 0, used: 0 }, { n: 5, out: 2, had: 5, no: 3, used: 1 }]);
  // Two uses outside fights can have come before two of three lonely deaths: only one is certain.
  assert.equal(fell(howDied(0, [1700, 1900, 2500], 1500, 2, []), [1700, 1900, 2500])[2].no, 1); assert.equal(fell(howDied(0, [1700, 1900], 1500, 5, []), [1700, 1900])[2].no, 0);
  // A use inside two fights that share seconds is one use: the other one was outside.
  assert.equal(howDied(0, [2500], 1500, 2, [fight(1600, 1700, 1), fight(1690, 1750, 1)]), 'o|1'); assert.equal(howDied(0, [2500], undefined, 0, []), '-|0');
});
test('the summary says in which stretch they died with Black King Bar unused, next to the normal of their medal', () => {
  const how = '-f-no|0', n7 = norm({ bkb: [400, 20] }), d = ten(games(10, { how }), snap({ 6: norm(), 7: n7 } as any), facts, 7)!;
  assert.deepEqual(d.why!.ph.map((x) => [x.n, x.had, x.no]), [[10, 0, 0], [20, 0, 0], [20, 20, 20]]); assert.deepEqual(d.why!.norm, { p: 20, n: 400 }); const tip = d.tips[0]; assert.ok(tip.k === 'bkb' && tip.no === 20 && tip.had === 20);
  const bare = ten(games(10, { how }), snap({ 7: norm() } as any), facts, 7)!; assert.equal(bare.why!.norm, null); assert.ok(!bare.tips.some((x) => x.k === 'bkb'), 'without a normal number it is not called a mistake');
  assert.equal(ten(games(10, { how: null }), snap({ 7: norm() } as any), facts, 7)!.why, null); for (const w of [es, en]) assert.match(w.noTp, /OpenDota/);
  const g = readMine(raw(1, NOW, { item_uses: { black_king_bar: 1 }, purchase_log: [{ key: 'black_king_bar', time: 1500 }] }, { teamfights: [{ start: 1580, end: 1640, players: Array.from({ length: 10 }, () => ({ item_uses: {} })) }] }), ME, facts) as Mine; assert.equal(g.how, '--n|1');
  assert.equal((readMine(raw(1, NOW), ME, facts) as Mine).how, null, 'without the fights nobody knows');
});
test('the weakest hero is the one with the worst result, not the most played', () => {
  const [a, b, x] = ['axe', 'lina', 'zuus'].map(id), l = (rows: [number, boolean, number?][]) => rows.map(([h, won, gpm = 600], i) => game(i + 1, { h, won, gpm })), of = (rows: [number, boolean, number?][]) => ten(l(rows), snap({ 7: norm() } as any), facts, 7)!.weak;
  const w = of([[a, true], [a, false], [a, false], [a, true], [a, false], [b, false], [b, false], [x, true]])!; assert.deepEqual([w.h, w.won, w.n, w.next, w.same], [b, 0, 2, null, []]);
  const one = of([[a, true], [a, false], [a, false], [b, false, 500], [x, false, 550]])!; assert.deepEqual([one.h, one.n, one.same, one.next], [b, 1, [x], { h: a, n: 3, won: 1 }]); assert.deepEqual(one.gpm, [500, 600]);
  assert.equal(of([[a, true], [b, true]]), null, 'nobody is weak without a defeat'); assert.equal(of([[a, false], [a, true]]), null, 'with one hero there is nothing to choose');
});
test('both languages say that ten games are a trend and not the truth', () => { assert.match(es.trend, /tendencia, no la verdad/); assert.match(en.trend, /trend, not the truth/); });

/** An OpenDota of our own: `list` is what it knows, and what was asked is written down. */
const world = (list: { m: number; at: number; read: boolean }[]) => { const asked: string[] = []; const ask: Ask = async (path, method = 'GET') => { asked.push(`${method} ${path.split('?')[0]}`); const m = Number(/\/(?:matches|request)\/(\d+)$/.exec(path)?.[1]); if (path.startsWith('/request')) return {} as any; if (m) { const x = list.find((y) => y.m === m)!; return raw(m, x.at) as any; } if (path.includes('/matches')) return list.map((x) => ({ match_id: x.m, start_time: x.at, duration: 2400, game_mode: 22, version: x.read ? 22 : null })) as any; return { rank_tier: 74, profile: { personaname: 'nobody' } } as any; }; return { ask, asked, list }; };
const go = (k: Kept, w: { ask: Ask }, now = NOW) => visit(k, w.ask, facts, now, SINCE, () => {}), H = 3600;
test('the first visit reads the last ten and makes the summary, without keeping any name', async () => {
  const w = world(Array.from({ length: 14 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: true }))), k = await go(empty(ME), w), st = stateOf(k, NOW, SINCE);
  assert.equal(k.set.length, TEN); assert.equal(st.set.length, TEN); assert.equal(k.medal, 7); assert.equal(w.asked.filter((x) => /\/matches\/\d/.test(x)).length, TEN); assert.ok(!/nobody|persona/.test(JSON.stringify(k)));
});
test('games nobody has read are asked for, a few at a time and not again at once; the summary waits for them', async () => {
  const w = world(Array.from({ length: 10 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: i >= 7 }))); let k = await go(empty(ME), w);
  const posts = () => w.asked.filter((x) => x.startsWith('POST')).length; assert.equal(posts(), 7 > ASKS ? ASKS : 7); assert.equal(k.set.length, 0); assert.ok(stateOf(k, NOW, SINCE).wait > 0);
  k = await go(k, w, NOW + 600); assert.equal(posts(), 7); k = await go(k, w, NOW + 1200); assert.equal(posts(), 7);
  w.list.forEach((x) => { x.read = true; }); k = await go(k, w, NOW + 1800); assert.equal(k.set.length, TEN);
});
test('while their games are being read the page looks again within minutes, and after the summary every three hours', async () => {
  const w = world(Array.from({ length: 10 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: i >= 7 }))); let k = await go(empty(ME), w); assert.ok(pause(k, NOW, SINCE) <= 180);
  w.list.forEach((x) => { x.read = true; }); k = await go(k, w, NOW + 160); assert.equal(k.set.length, TEN); assert.equal(pause(k, NOW + 160, SINCE), 3 * H); assert.equal(pause(empty(ME), NOW, SINCE), H / 4);
});
test('without a summary it says why: which account it is, and how many games it has', async () => {
  const w = world(Array.from({ length: 4 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: true }))), none = stateOf(empty(ME), NOW, SINCE); assert.equal(whyNot(none, false), 'reading', 'nobody has asked yet: that is not zero games');
  const st = stateOf(await go(empty(ME), w), NOW, SINCE); assert.equal(st.have, 4); assert.equal(whyNot(st, false), 'few'); assert.equal(whyNot(st, true), 'reading'); assert.match(es.acc.few(4, 5, '7.42'), /Tiene 4 clasificatorias.*al menos 5/); assert.match(en.acc.few(0, 5, '7.42'), /no ranked games/);
  assert.equal(whyNot(stateOf({ ...empty(ME), at: NOW }, NOW, SINCE), false), 'none');
  assert.deepEqual(await whose(w.ask, ME), { name: 'nobody', medal: 7 }); assert.equal(await whose(async () => ({ rank_tier: null, profile: {} }) as any, ME), null);
});
test('a summary kept by an earlier version gets what is new without waiting for ten more games', async () => {
  const w = world(Array.from({ length: 10 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: true }))); let k = await go(empty(ME), w); k = { ...k, games: k.games.map(({ how: _, ...g }) => g) }; assert.equal(pause(k, NOW + 60, SINCE), 60);
  w.asked.length = 0; k = await go(k, w, NOW + 120); assert.ok(k.games.every((g) => g.how !== undefined)); assert.equal(k.set.length, TEN); assert.equal(w.asked.filter((x) => /\/matches\/\d/.test(x)).length, TEN); assert.equal(pause(k, NOW + 120, SINCE), 3 * H);
  w.asked.length = 0; await go(k, w, NOW + 180); assert.ok(!w.asked.some((x) => /\/matches\/\d/.test(x)), 'once is enough');
});
test('the next summary comes with ten new games, not before', async () => {
  const w = world(Array.from({ length: 10 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: true }))); let k = await go(empty(ME), w); const old = [...k.set];
  for (let i = 0; i < 9; i++) w.list.unshift({ m: 101 + i, at: NOW + (i + 1) * H, read: true });
  k = await go(k, w, NOW + 20 * H); assert.deepEqual(k.set, old); assert.equal(stateOf(k, NOW + 20 * H, SINCE).fresh, 9);
  w.list.unshift({ m: 110, at: NOW + 10 * H, read: true }); k = await go(k, w, NOW + 21 * H); assert.equal(k.set.length, TEN); assert.ok(k.set.every((m) => m > 100)); assert.equal(stateOf(k, NOW + 21 * H, SINCE).fresh, 0); assert.equal(k.games.length, TEN);
});
test('games of an earlier patch never count, and neither do the ones whose replay is gone', async () => {
  const w = world([...Array.from({ length: 4 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: true })), ...Array.from({ length: 10 }, (_, i) => ({ m: 50 + i, at: SINCE - (i + 1) * H, read: true }))]), k = await go(empty(ME), w), st = stateOf(k, NOW, SINCE);
  assert.equal(k.set.length, 0); assert.ok(st.have < LEAST); assert.equal(st.have, 4);
  const gone = world(Array.from({ length: 12 }, (_, i) => ({ m: i + 1, at: NOW - 86_400 * (i < 6 ? 1 : 20), read: i < 6 }))), g = await go(empty(ME), gone); assert.equal(g.set.length, 6); assert.equal(gone.asked.filter((x) => x.startsWith('POST')).length, 0);
  // A new patch: the old summary stops being shown.
  const full = await go(empty(ME), world(Array.from({ length: 10 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: true })))); assert.equal(stateOf(full, NOW, NOW).set.length, 0);
});
test('stopped half way it keeps what it had read, and says when OpenDota is at its limit', async () => {
  const w = world(Array.from({ length: 10 }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: true }))); let n = 0, last = empty(ME); const cut: Ask = async (p, m) => { if (/\/matches\/\d/.test(p) && ++n > 4) throw new Busy('busy'); return w.ask(p, m); };
  await assert.rejects(visit(empty(ME), cut, facts, NOW, SINCE, (k) => { last = k; }), Busy); assert.equal(last.games.length, 4); assert.equal((await go(last, w)).set.length, TEN); assert.equal(w.asked.filter((x) => /\/matches\/\d/.test(x)).length, 10);
  await assert.rejects(openDota((async () => new Response('', { status: 429 })) as typeof fetch)('/players/1'), Busy);
});
