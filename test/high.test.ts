import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR } from '../src/config';
import { crawl, forget, habits, line, lock, proof, rate, readPeople, regionOf, savePeople, unlock, watch, type Sample, type World } from '../pipeline/high';
import { useKey } from '../pipeline/opendota';

const NOW = 1_798_000_000, SINCE = NOW - 30 * 86400;
/** What the measure should find: the average of the ten, where place `r` is worth this much. */
const worth = (r: number) => 10_734 - 387 * Math.log(r), sample = (m: number, r: number[], g = 'eu', off = 0): Sample => ({ m, g, r, mmr: Math.round(r.reduce((a, x) => a + worth(x), 0) / 10) + off, t: NOW - 100 });
const live = Array.from({ length: 20 }, (_, i) => sample(i, Array.from({ length: 10 }, (_, k) => 40 + 90 * k + 13 * i)));

test('a part of the world is measured only with enough live matches, and always on the careful side', () => {
  assert.equal(line(live.slice(0, 11), 'eu'), null); assert.equal(line(live, 'sea'), null); const a = line(live, 'eu')!; assert.ok(a < 10_734 && a > 10_600, `${a}`);
  assert.equal(line([...live.slice(0, 11), sample(99, [1, 2, 3, 0, 0, 0, 0, 0, 0, 0])], 'eu'), null, 'with few places known a match measures nothing');
  assert.ok(rate(Array(10).fill(400), a) > 8000); assert.ok(rate(Array(10).fill(5000), a) >= FLOOR); assert.ok(rate(Array(10).fill(0), a) < FLOOR, 'nobody on the leaderboard: out');
  assert.ok(rate([900, 900, 900, 0, 0, 0, 0, 0, 0, 0], a) < FLOOR, 'three of ten are not enough'); assert.ok(rate([900, 900, 900, 900, 900, 900, 0, 0, 0, 0], a) >= FLOOR);
  // A part of the world where the same place is worth much less: only the best ones get there.
  const low = Array.from({ length: 15 }, (_, i) => sample(i, Array.from({ length: 10 }, (_, k) => 40 + 200 * k + i), 'sea', -1900)), b = line(low, 'sea')!; assert.ok(rate(Array(10).fill(40), b) >= FLOOR); assert.ok(rate(Array(10).fill(900), b) < FLOOR);
});
test('the measure is checked against real averages it was not made with', () => {
  const p = proof(live); assert.deepEqual([p.n, p.taken, p.wrong], [20, 20, 0]); assert.ok(p.off.every((x) => x > 0), 'ours is never above the real one');
  assert.equal(proof([...live, { ...sample(50, Array(10).fill(3000)), mmr: 6500 }]).wrong, 1, 'a wrong one is seen');
});
test('servers whose leaderboard is not sure count for no part of the world', () => { assert.deepEqual([regionOf(133), regionOf(443), regionOf(152), regionOf(111), regionOf(undefined)], ['eu', 'eu', 'sea', '', '']); });
test('account numbers are only kept locked with the key', () => {
  assert.equal(lock('hello'), null, 'without the key nothing is written'); useKey('a-key-for-the-test');
  const w: World = { people: new Map([[4242, { id: 4242, rank: 7, at: 1, listed: 2, g: 'eu' }], [4343, { id: 4343, rank: 8, at: 1, listed: 2, g: 'eu', k: 2.35 }]]), high: new Map(), samples: [] }, b = savePeople(w)!; assert.doesNotMatch(b.toString('latin1'), /4242/); assert.deepEqual([...readPeople(b)], [...w.people]);
  useKey('another'); assert.equal(unlock(b), null); assert.equal(readPeople(b).size, 0, 'with another key it starts again'); useKey('');
});

/** A small world: 60 players on the leaderboard who play each other, 200 who are not, and some who played with both. */
const place = (id: number) => (id <= 60 ? id * 40 : 0), heroes = (n: number) => Array.from({ length: 10 }, (_, i) => 1 + ((n + i) % 20));
const games = [...Array.from({ length: 80 }, (_, n) => ({ id: 1000 + n, who: Array.from({ length: 10 }, (_, i) => 1 + ((n * 7 + i * 5) % 60)), t: NOW - 3600 * (n + 1) })),
  ...Array.from({ length: 40 }, (_, n) => ({ id: 2000 + n, who: Array.from({ length: 10 }, (_, i) => (i < 2 ? 1 + ((n + i * 9) % 60) : 100 + ((n * 3 + i) % 200))), t: NOW - 3600 * (n + 1) })),
  { id: 3000, who: Array.from({ length: 10 }, (_, i) => i + 1), t: SINCE - 500 }, { id: 3001, who: Array.from({ length: 10 }, (_, i) => i + 1), t: NOW - 50, d: 400 }, { id: 3002, who: Array.from({ length: 10 }, (_, i) => i + 1), t: NOW - 50, c: 111 }] as { id: number; who: number[]; t: number; d?: number; c?: number }[];
const api = (o: { asked: string[]; broken?: number }) => ({ page: async <T>(p: string) => {
  o.asked.push(p); const one = /^\/players\/(\d+)(\/matches)?/.exec(p); if (!one) throw new Error(p); const id = Number(one[1]); if (id === o.broken) throw new Error('OpenDota: HTTP 500'); if (!one[2]) return { leaderboard_rank: place(id) || null } as T;
  return games.filter((g) => g.who.includes(id)).map((g) => ({ match_id: g.id, start_time: g.t, duration: g.d ?? 2400, radiant_win: g.id % 2 === 0, lobby_type: 7, game_mode: 22, cluster: g.c ?? 133, version: g.id % 9 ? 22 : null, heroes: Object.fromEntries(g.who.map((a, i) => [i < 5 ? i : 123 + i, { account_id: a, hero_id: heroes(g.id)[i] }])) })) as T;
} });
const fresh = (): World => ({ people: new Map([[1, { id: 1, rank: 40, at: NOW, listed: 0, g: 'eu' }]]), high: new Map(), samples: [...live] });
test('from one player on the leaderboard it finds every match of 7k or more, once, and none below', async () => {
  const o = { asked: [] as string[] }, w = fresh(); let saves = 0; await crawl(w, SINCE, NOW, 5000, () => { saves++; }, api(o)); assert.deepEqual([...w.high.keys()].sort((a, b) => a - b), games.slice(0, 80).map((g) => g.id)); assert.ok(saves);
  const h = w.high.get(1001)!; assert.deepEqual([h[1], h[2], h[3], h[5], h[7]], [NOW - 7200, 2400, 0, 'eu', heroes(1001)]); assert.ok(h[4] >= FLOOR); assert.deepEqual([w.high.get(1008)![6], h[6]], [0, 1], 'it says which ones can be read whole'); assert.doesNotMatch(JSON.stringify([...w.high.values()]), /account/);
  assert.equal(new Set(o.asked).size, o.asked.length, 'nothing is asked twice'); const n = o.asked.length; await crawl(w, SINCE, NOW + 3600, 5000, () => {}, api(o)); assert.equal(o.asked.length, n, 'an hour later there is nothing to ask');
  await crawl(w, SINCE, NOW + 11 * 86400, 40, () => {}, api(o)); assert.ok(o.asked.length > n && o.asked.length <= n + 40, 'eleven days later it looks again, within its limit');
});
test('lists that only repeat known matches are left for later, and who plays most goes first', async () => {
  const o = { asked: [] as string[] }, people = Array.from({ length: 400 }, (_, i) => ({ id: 1000 + i, rank: i + 1, at: NOW, listed: 0, g: 'eu', k: i < 60 ? 0.2 : 4 })), w: World = { people: new Map(people.map((p) => [p.id, p])), high: new Map(), samples: [...live] };
  const same = { page: async <T>(p: string) => { o.asked.push(p); return Array.from({ length: 5 }, (_, n) => ({ match_id: 1 + n, start_time: NOW - 9000, duration: 2400, radiant_win: true, cluster: 133, version: 22, heroes: Object.fromEntries(heroes(n).map((h, i) => [i < 5 ? i : 123 + i, { account_id: 1000 + i, hero_id: h }])) })) as T; } };
  const r = await crawl(w, SINCE, NOW, 5000, () => {}, same); assert.equal(r.used, 120, 'two rounds that brought next to nothing, and it stops'); assert.equal(w.high.size, 5); assert.equal(o.asked.filter((x) => Number(/players\/(\d+)/.exec(x)![1]) < 1060).length, 0, 'the ones who hardly play wait');
  assert.ok(w.people.get(1100)!.k! > 0 && w.people.get(1010)!.k === 0.2);
  const x: World = { people: new Map([[1, { id: 1, rank: 9, at: NOW, listed: NOW, g: 'eu' }], [2, { id: 2, rank: 9, at: NOW, listed: NOW, g: 'eu' }], [3, { id: 3, rank: 9, at: NOW, listed: NOW, g: 'eu', k: 1 }]]), high: new Map(), samples: [] };
  habits(x, new Map([[1, 30]]), 0.25); assert.deepEqual([x.people.get(1)!.k, x.people.get(2)!.k, x.people.get(3)!.k], [4, 0.07, 1], '30 of a quarter of a month of matches are 4 a day; nobody is given up');
});
test('it stops at its limit, lives with a failed answer, and forgets what is too old', async () => {
  const o = { asked: [] as string[], broken: 6 }, w = fresh(), r = await crawl(w, SINCE, NOW, 50, () => {}, api(o)); assert.ok(o.asked.length <= 50 && r.used <= 50); await crawl(w, SINCE, NOW, 5000, () => {}, api(o)); assert.ok(w.high.size > 60); assert.equal(w.people.has(6), false);
  const old = [...w.high.values()].filter((h) => h[1] < NOW - 40 * 3600).length; forget(w, NOW - 40 * 3600); assert.ok(old > 0 && [...w.high.values()].every((h) => h[1] >= NOW - 40 * 3600));
});
test('a live match brings its real average, and counts by it wherever it was played', async () => {
  const g = (id: number, mmr: number, over = {}) => ({ match_id: String(id), lobby_type: 7, game_mode: 22, average_mmr: mmr, players: Array.from({ length: 10 }, (_, i) => ({ account_id: i + 1 })), ...over }), clusters: Record<number, number> = { 11: 133, 12: 133, 13: 111, 14: 111 };
  const w: World = { people: new Map(), high: new Map(), samples: [] }, x = await watch(w, NOW, { page: async <T>(p: string) => { if (p === '/live') return [g(11, 7900), g(12, 6200), g(13, 7100), g(14, 6000), g(15, 8000), g(16, 8000, { lobby_type: 0 }), g(17, 0)] as T; const m = /^\/matches\/(\d+)/.exec(p); if (m) { const c = clusters[Number(m[1])]; if (!c) throw new Error('OpenDota: HTTP 404'); return { cluster: c, start_time: NOW - 99, duration: 2000, radiant_win: true, version: 22, players: heroes(1).map((h, i) => ({ hero_id: h, player_slot: i < 5 ? i : 123 + i })) } as T; } return { leaderboard_rank: 5 } as T; } });
  assert.equal(x.live, 5); assert.deepEqual([...w.high.keys()].sort(), [11, 13], 'only the finished ones of 7k or more'); assert.deepEqual(w.high.get(13)!.slice(4, 6), [7100, '']); assert.deepEqual(w.samples.map((s) => [s.m, s.mmr]).sort(), [[11, 7900], [12, 6200]], 'only where the leaderboard is sure');
});
