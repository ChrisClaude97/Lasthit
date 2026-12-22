import assert from 'node:assert/strict';
import { test } from 'node:test';
import { objectives, position, pros, ranked, rows, SAME_SKILL, spots, usable } from '../pipeline/aggregate';
import type { ProMatch, ProPlayer, RankedMatch } from '../pipeline/fetch';
import { readJson } from '../pipeline/files';
import { check } from '../pipeline/validate';
import { strings } from '../src/i18n';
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
  assert.equal(f.roshan2[0], 0);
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
test('no build spends more points than a skill has', () => {
  // Winter Wyvern's innate item (Eldwurm's Edda) raises one basic skill to level 5; Valve lets Invoker's orbs reach 8.
  const most: Record<string, number> = { invoker: 8, winter_wyvern: 5 };
  for (const h of facts.heroes) for (const b of now.heroes[h.id].skills ?? []) h.ab.forEach((a) => {
    const n = b.order.filter((o) => o[1] === a.id).length;
    assert.ok(n <= (most[h.key] ?? 4), `${h.name} ${a.en} ${n}`);
  });
});

test('Spanish and English say the same things, each in its own language', () => {
  const walk = (es: any, en: any, path: string): string[] => typeof es === 'object'
    ? Object.keys({ ...es, ...en }).flatMap((k) => (k in es && k in en ? walk(es[k], en[k], `${path}.${k}`) : [`${path}.${k} exists in one language only`]))
    : typeof es !== typeof en || (typeof es === 'string' && !!es.trim() !== !!en.trim()) ? [path] : [];
  assert.deepEqual(walk(strings.es, strings.en, 't'), []);
  const spanish = /[áéíóúñ¿¡«»]/i, text = (v: any): string[] => typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v)] : Object.values(v).flatMap(text);
  assert.deepEqual(text(strings.en).filter((x) => spanish.test(x)), []);
});
test('every talent and item has a Spanish name from Valve', () => {
  for (const h of facts.heroes) for (const x of h.tal.flat()) assert.ok(x.es && x.es !== x.en, `${h.name}: ${x.en}`);
  for (const [k, i] of Object.entries(facts.items)) assert.ok(i.es && i.en, k);
});
test('damaged data is refused, so the last good snapshot stays', () => {
  const broken = (change: (s: Snapshot) => void) => { const s = structuredClone(now); change(s); return check(s, facts).length; };
  assert.equal(broken(() => {}), 0);
  assert.ok(broken((s) => { s.heroes[1].br[5][0] += 1; }));
  assert.ok(broken((s) => { s.heroes[1].vs![2][1] += 1; }));
  assert.ok(broken((s) => { delete s.heroes[1]; }));
  assert.ok(broken((s) => { s.heroes[16].items!.list[0][1] = 1e6; }));
  assert.ok(broken((s) => { s.game!.first.tower[1] = 1e6; }));
});
