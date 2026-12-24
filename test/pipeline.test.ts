import assert from 'node:assert/strict';
import { test } from 'node:test';
import { position } from '../src/stats';
import { objectives, pros, ranked, rows, SAME_SKILL, spots, usable } from '../pipeline/aggregate';
import type { ProMatch, ProPlayer, RankedMatch } from '../pipeline/fetch';
import { readJson } from '../pipeline/files';
import { check } from '../pipeline/validate';
import { strings } from '../src/i18n';
import { roleBlocks } from './roles';
import type { Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), ids: Record<string, string> = readJson('node_modules/dotaconstants/build/ability_ids.json');
const now: Snapshot = readJson('src/data/snapshot.json');

test('ranked: one match gives ten picks, five wins and mirrored pairs', () => {
  const m: RankedMatch = { t: 1797900000, rw: true, rank: 54, d: 2400, r: [1, 2, 3, 4, 5], e: [6, 7, 8, 9, 10] };
  const { heroes, days } = ranked([m], facts.heroes.map((h) => h.id));
  assert.deepEqual(heroes[1].br, { 5: [1, 1] });
  assert.deepEqual(heroes[6].br, { 5: [1, 0] });
  assert.deepEqual(heroes[1].vs![6], [1, 1]);
  assert.deepEqual(heroes[6].vs![1], [1, 0]);
  assert.deepEqual(heroes[1].al![2], [1, 1]);
  assert.equal(heroes[1].al![6], undefined);
  assert.deepEqual(heroes[1].len!.find((x) => x[1]), [35, 1, 1]);
  assert.equal(Object.keys(days['2026-12-21'] ?? days['2026-12-22']).length, 10);
});
test('ranked: broken matches are not counted', () => {
  const known = new Set(facts.heroes.map((h) => h.id)), ok = { t: 1, rw: true, rank: 0, d: 1, r: [1, 2, 3, 4, 5], e: [6, 7, 8, 9, 10] };
  assert.ok(usable(ok, known));
  assert.ok(!usable({ ...ok, r: [1, 2, 3, 4] }, known));
  assert.ok(!usable({ ...ok, r: [0, 2, 3, 4, 5] }, known));
  assert.ok(!usable({ ...ok, r: [6, 2, 3, 4, 5] }, known));
});

const player = (over: Partial<ProPlayer>): ProPlayer => ({
  m: 1, s: 0, h: 1, lane: 1, role: 1, gpm: 600, xpm: 600, nw: 0, g: Array.from({ length: 31 }, (_, i) => i * 600), lh: Array.from({ length: 31 }, (_, i) => i * 8), dn: Array(11).fill(1),
  xp: Array.from({ length: 11 }, (_, i) => i * 500), gr: { 0: 600, 12: 3000, 13: 9000 }, stacks: 0, neutrals: 0, td: 0, tk: 0, rk: 0, tp: 0.5, obs: 0, sen: 0, dmg: { null: 100 }, ab: null, buy: null, wards: null, ...over,
});
/** Radiant: carry, mid, offlane, two supports. Dire the same with less gold. */
const team = (dire: boolean) => [[1, 1, 600], [2, 2, 550], [3, 3, 500], [3, 3, 300], [1, 1, 250]].map(([lane, role, gpm], i) =>
  player({ s: (dire ? 128 : 0) + i, h: (dire ? 6 : 1) + i, lane: dire ? 4 - lane : lane, role, gpm: gpm - (dire ? 100 : 0), g: Array.from({ length: 31 }, (_, x) => x * (gpm - (dire ? 100 : 0))) }));
const match = { m: 1, rw: true, t: 1797900000, d: 1800, tower: null, bans: [20], obj: [
  { t: 600, k: 'npc_dota_badguys_tower1_mid', team: null }, { t: 700, k: 'npc_dota_goodguys_tower1_top', team: null }, { t: 1300, k: 'CHAT_MESSAGE_ROSHAN_KILL', team: 3 },
] } satisfies ProMatch;

test('positions: three highest earners are cores, the rest supports', () => {
  assert.deepEqual(team(false).map((p, _, t) => position(t, p)), [1, 2, 3, 4, 5]);
  assert.deepEqual(rows({ matches: [match], players: [...team(false), ...team(true)] }).map((r) => r.pos), [1, 2, 3, 4, 5, 1, 2, 3, 4, 5]);
});
test('objectives: a falling tower counts for the other team, Roshan for the killer', () => {
  const f = objectives([match, match]);
  assert.deepEqual(f.tower, [2, 600, 600, 600, 2]);
  assert.deepEqual(f.roshan, [2, 1300, 1300, 1300, 0]);
  assert.equal(f.roshan2, undefined, 'a second Roshan nobody killed is left out, not shown as zero');
});
test('lanes meet the right rival, and gold sources add up', () => {
  const many = Array.from({ length: 6 }, (_, i) => i + 1), pro = { matches: many.map((m) => ({ ...match, m })), players: many.flatMap((m) => [...team(false), ...team(true)].map((p) => ({ ...p, m }))) };
  const { heroes } = pros(pro, facts, ids), carry = heroes[1];
  assert.deepEqual(Object.keys(carry.lane!), ['1']);
  // Radiant carry (600 a minute) against the Dire offlaner (400 a minute): 2,000 gold ahead at minute 10.
  assert.deepEqual(carry.lane![1].vs, { 8: [6, 6, 2000, 0] });
  assert.deepEqual(carry.farm![1].lh, [40, 80, 120, 160, 200, 240]);
  // 18,000 gold in 30 minutes: 3,000 from heroes, 9,000 from creeps, the rest passive.
  assert.deepEqual(carry.farm![1].src, { hero: 0.1667, lane: 0.5, passive: 0.3333 });
  assert.deepEqual(heroes[20].ban, [6, 0]);
});
test('ward map: Radiant corner is bottom left, the middle is the middle', () => {
  assert.deepEqual(spots([{ t: 0, x: 128, y: 128 }]), [[0, 50, 50, 1]]);
  const [low] = spots([{ t: 700, x: 72, y: 72 }]);
  assert.ok(low[0] === 1 && low[1] === 10 && low[2] === 10);
});

test('skills logged under a second form point to a main ability', () => {
  const main = new Set(facts.heroes.flatMap((h) => h.ab.map((a) => ids[a.id])));
  for (const [from, to] of Object.entries(SAME_SKILL)) { assert.ok(main.has(to), to); assert.ok(!main.has(from), from); }
});
test('Spanish and English say the same things, each in its own language', () => {
  const walk = (es: any, en: any, path: string): string[] => typeof es === 'object'
    ? Object.keys({ ...es, ...en }).flatMap((k) => (k in es && k in en ? walk(es[k], en[k], `${path}.${k}`) : [`${path}.${k} exists in one language only`]))
    : typeof es !== typeof en || (typeof es === 'string' && !!es.trim() !== !!en.trim()) ? [path] : [];
  assert.deepEqual(walk(strings.es, strings.en, 't'), []);
  const spanish = /[áéíóúñ¿¡«»]/i, text = (v: any): string[] => typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v)] : Object.values(v).flatMap(text);
  assert.deepEqual(text(strings.en).filter((x) => spanish.test(x)), []);
});
test('damaged data is refused, so the last good snapshot stays', () => {
  const broken = (change: (s: Snapshot) => void) => { const s = structuredClone(now); change(s); return check(s, facts).length; };
  assert.equal(broken(() => {}), 0);
  assert.ok(broken((s) => { Object.values(s.heroes[1].br)[0][0] += 1; }));
  assert.ok(broken((s) => { Object.values(s.heroes[1].vs!)[0][1] += 1; }));
  assert.ok(broken((s) => { delete s.heroes[1]; }));
  const items = (s: Snapshot) => Object.values(s.heroes).flatMap((h) => [...Object.values(h.by ?? {}), ...Object.values(h.rk?.by ?? {})]).map((d) => d.items).find((x) => x?.list.length)!;
  assert.ok(broken((s) => { items(s).list[0][1] = 1e6; }));
  assert.ok(broken((s) => { s.game!.first.tower[1] = 1e6; }));
});

test('skill orders: talents cost no point, Invoker has two points at 6, 12 and 18, and the talents of Lone Druid\'s bear cost him nothing', () => {
  const by = (k: string) => facts.heroes.find((h) => h.key === k)!, code = (h: string, k: string) => { const x = by(h); return k === 'T' ? 0 : x.ab.find((a) => a.key === k)!.id; };
  const ids: Record<string, string> = { 1690: 'special_bonus_unique_lone_druid_spirit_bear_return_cd', 5917: 'special_bonus_movement_speed_15' };
  const play = (hero: string, letters: string, extra: (ab: number[]) => number[] = (x) => x) => Array.from({ length: 20 }, (_, i) => {
    let n = 0; const h = by(hero), ab = [...letters].map((k) => (k === 'T' ? h.tal[n++][0].id : code(hero, k)));
    return { m: i + 1, s: 0, h: h.id, lane: 2, role: 2, gpm: 500, xpm: 500, nw: 9000, g: null, lh: null, dn: null, xp: null, gr: null, stacks: 0, neutrals: 0, td: 0, tk: 0, rk: 0, tp: 0.5, obs: 0, sen: 0, dmg: null, ab: extra(ab), buy: null, wards: null };
  });
  const all = (players: any[]) => pros({ matches: players.map((p) => ({ m: p.m, rw: true, t: 1, d: 2400, tower: null, bans: null, obj: null })), players }, facts, ids).heroes[players[0].h], run = (players: any[]) => Object.values(all(players).by!)[0].skills!;
  const inv = run(play('invoker', 'EQEQEQWEQEWTEWWEWWTEWWQ'))[0]; assert.equal(inv.order.length, 21); for (const l of [6, 12, 18]) assert.equal(inv.order.filter((o) => o[0] === l).length, 2, String(l)); assert.equal(inv.order.at(-1)![0], 18);
  const bear = run(play('lone_druid', 'QWQWQERWQTWEREETRT', (ab) => [...ab.slice(0, 9), 5917, ...ab.slice(9), 1690]))[0]; assert.equal(bear.n, 20); assert.deepEqual(bear.order.map((o) => o[0]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 18]); assert.ok(bear.order.every((o) => o[1] !== 5917 && o[1] !== 1690));
});
test('of each pair of talents only the first one taken counts: the other comes by itself in a long game', () => {
  const h = facts.heroes.find((x) => x.key === 'axe')!, [a, b] = h.tal[0], [c, d] = h.tal[3], games = Array.from({ length: 5 }, () => [[a.id, c.id], [b.id, d.id, a.id], [a.id, c.id, b.id, d.id], [b.id]]).flat();
  const base = { s: 0, h: h.id, lane: 3, role: 3, gpm: 400, xpm: 400, nw: 9000, g: null, lh: null, dn: null, xp: null, gr: null, stacks: 0, neutrals: 0, td: 0, tk: 0, rk: 0, tp: 0.5, obs: 0, sen: 0, dmg: null, buy: null, wards: null };
  const tal = (pros({ matches: games.map((_, i) => ({ m: i + 1, rw: i % 2 === 0, t: 1, d: 2400, tower: null, bans: null, obj: null })), players: games.map((ab, i) => ({ ...base, m: i + 1, ab })) } as any, facts, {}).heroes[h.id] as any).by[3].tal;
  assert.deepEqual([a, b, c, d].map((x) => tal[x.id]?.[0]), [10, 10, 10, 5]); assert.deepEqual(tal[a.id], [10, 10]);
});
test('no hero shows an empty skill order', () => {
  for (const id of Object.keys(now.heroes)) for (const b of roleBlocks(now, Number(id)).flatMap((x) => x.d.skills ?? [])) assert.ok(b.order.length >= 9, `${id}: ${b.order.length} points`);
});
