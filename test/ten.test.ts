/** The two personal summaries and the visit to OpenDota that feeds them. Every game here is made up. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { norms, type Row } from '../pipeline/aggregate';
import { goods } from '../src/build';
import { ASKS, Busy, empty, held, kept, openDota, pause, stateOf, visit, whose, whyNot, type Ask, type Kept } from '../src/me/games';
import { blockOf, corrected, endOf, join, markOf, often, savedFrom, savedOf, settle, weakest, type Mark } from '../src/me/general';
import { lately } from '../src/me/latest';
import { badly, judge, well, type Code, type Judged } from '../src/me/match';
import { meText } from '../src/me/text';
import { viewOf } from '../src/pick';
import { en, es } from '../src/tenText';
import { big, readMine, TEN, type Mine, type RawMatch } from '../src/ten';
import { fell, howDied, type Fight } from '../src/stats';
import type { Norm, Snapshot, StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), real: Snapshot = readJson('src/data/snapshot.json'), id = (k: string) => facts.heroes.find((h) => h.key === k)!.id, am = id('antimage'), NOW = 1_800_000_000, SINCE = NOW - 60 * 86_400, ME = 7, H = 3600;
/** One whole match: they play `hero`, with the most gold of their team, in the safe lane. */
const raw = (m: number, at: number, more: Record<string, unknown> = {}, match: Record<string, unknown> = {}): RawMatch => ({
  match_id: m, start_time: at, duration: 2400, radiant_win: true, lobby_type: 7, game_mode: 22, ...match,
  players: Array.from({ length: 10 }, (_, i) => ({ account_id: i ? null : ME, player_slot: i < 5 ? i : 123 + i, hero_id: i ? facts.heroes.filter((h) => h.id !== am)[i].id : am, gold_per_min: 700 - 100 * (i % 5), lane_role: [1, 2, 3, 3, 1][i % 5], leaver_status: 0,
    lh_t: Array.from({ length: 41 }, (_, k) => k * 5), deaths_log: [{ time: 300 }, { time: 700 }, { time: 1600 }], purchase_log: [{ key: 'tango', time: -60 }, { key: 'bfury', time: 1000 }, { key: 'recipe_nothing', time: 1 }], ability_upgrades_arr: [], obs_placed: 2, sen_placed: 3, ...(i ? {} : more) })),
} as unknown as RawMatch);
const norm = (x: Partial<Norm> = {}): Norm => ({ n: 500, lh10: [40, 50, 60], gpm: [500, 600, 700], wards: [6, 9], dead: [500, 1, 2, 2], out: 2, farm: [[50, 60, 70], [40, 50, 60]], bkb: [400, 20], ...x } as Norm);
const snap = (ranked: Record<string, Norm>, more: object = {}, heroes: Snapshot['heroes'] = {}): Snapshot => ({ ...real, heroes, norms: { ranked: { 1: ranked, 5: ranked } as any, pro: {}, ...more }, kinds: [[], []] });
const game = (m: number, x: Partial<Mine> = {}): Mine => ({ m, t: NOW - m * H, d: 2400, h: am, pos: 1, won: m % 2 === 0, gpm: 600, lh10: 50, dead: [300, 700, 800, 1600, 1700], buy: [], ab: [], obs: 0, sen: 0, foes: [], how: '-f-f-|0', lh: [110, 160], fights: [], ...x });
const at = (j: Judged, k: Code) => j.points.find((p) => p.k === k), one = (x: Partial<Mine>, s = snap({ 7: norm() }), medal = 7) => judge(game(1, x), s, facts, medal);

test('reads one game of theirs, with its fights and its last hits by stretch, and nothing of the other nine players', () => {
  const g = readMine(raw(1, NOW), ME, facts) as Mine;
  assert.deepEqual([g.h, g.pos, g.won, g.lh10, g.lh, g.dead, g.foes.length, g.how, g.fights], [am, 1, true, 50, [100, 150], [300, 700, 1600], 5, null, null]); assert.deepEqual(g.buy, [['tango', -60], ['bfury', 1000]]); assert.ok(!/account|name|slot/.test(JSON.stringify(g)));
  const f = readMine(raw(1, NOW, {}, { teamfights: [{ start: 600, end: 640, players: Array.from({ length: 10 }, (_, i) => ({ deaths: i === 0 || i === 1 ? 1 : i === 7 ? 1 : 0, damage: i === 9 ? 0 : 5, healing: 0 })) }] }), ME, facts) as Mine; assert.deepEqual(f.fights, [[600, 640, 2, 1, 1, 1]]);
  assert.equal(readMine(raw(1, NOW, { purchase_log: null }), ME, facts), 'unread'); for (const x of [{ lobby_type: 0 }, { game_mode: 23 }, { duration: 600 }]) assert.equal(readMine(raw(1, NOW, {}, x), ME, facts), 'other');
  assert.equal(readMine(raw(1, NOW, { leaver_status: 3 }), ME, facts), 'other'); assert.equal(readMine(raw(1, NOW), 99, facts), 'other');
});
test('each person is compared with their own medal and never with another one: without it, NO DATA', () => {
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) { const j = judge(game(1), snap({ [k]: norm({ gpm: [550, 650, 750] }), [k === 8 ? 7 : k + 1]: norm() }), facts, k); assert.equal(at(j, 'gpm')!.usual, 650); }
  for (const k of [0, 2, 6]) { const j = judge(game(1), snap({ all: norm(), 7: norm() }), facts, k); assert.ok(j.points.filter((p) => !['bkb', 'fight', 'order', 'build'].includes(p.k)).every((p) => p.v === null && p.no === 'medal' && p.usual === undefined)); assert.deepEqual([well(j), badly(j)], [[], []]); }
});
test('farm goes by stretch: bad under 3 of every 4 of their medal, good in the upper half, nothing in between', () => {
  const j = one({ lh10: 40, lh: [100, 145], gpm: 720 }); assert.deepEqual((['lh0', 'lh1', 'lh2', 'gpm'] as Code[]).map((k) => [at(j, k)!.mine, at(j, k)!.v]), [[40, -1], [60, 1], [45, 0], [720, 1]]);
  const short = one({ d: 1500, lh: [100, null] }); assert.deepEqual([at(short, 'lh2')!.v, at(short, 'lh2')!.no], [null, 'short']); const old = one({}, snap({ 7: norm({ farm: undefined }) })); assert.deepEqual([at(old, 'lh1')!.v, at(old, 'lh1')!.no, at(old, 'lh0')!.v], [null, 'medal', 1]);
  const sup = one({ pos: 5, obs: 2, sen: 3 }); assert.equal(at(sup, 'lh0'), undefined, 'a support is not told off for last hits'); assert.equal(at(sup, 'wards')!.v, -1); assert.equal(at(one({}), 'wards'), undefined);
});
test('deaths go by stretch with why, and few deaths in a stretch that was not played whole are not a merit', () => {
  const j = one({ dead: [700, 710, 720, 730, 740, 750], how: '---fff|0' }); assert.deepEqual([at(j, 'dead0')!.v, at(j, 'dead1')!.v, at(j, 'dead2')!.v], [1, -1, 1]); assert.deepEqual(j.dead, [{ n: 0, out: 0 }, { n: 6, out: 3 }, { n: 0, out: 0 }]); assert.equal(at(j, 'alone')!.mine, 3); assert.equal(badly(j)[0].k, 'dead1');
  const cut = one({ d: 1600, dead: [], how: '|0' }); assert.equal(at(cut, 'dead2')!.v, 0); assert.equal(at(one({ d: 1200, dead: [], how: '|0' }), 'dead2')!.no, 'short');
  const dark = one({ how: null, fights: null }); assert.deepEqual([at(dark, 'alone')!.no, at(dark, 'fight')!.no, dark.fights, dark.dead[1].out], ['record', 'record', null, null], 'without the record of the fights nobody knows');
});
test('Black King Bar unused before dying is a mistake only when it is certain', () => {
  const buy: [string, number][] = [['black_king_bar', 1500]], bad = one({ buy, dead: [500, 1620, 1900], how: '-nu|0' }); assert.deepEqual([at(bad, 'bkb')!.v, at(bad, 'bkb')!.mine, at(bad, 'bkb')!.n, at(bad, 'bkb')!.usual], [-1, 1, 2, 20]);
  assert.equal(at(one({ buy, dead: [500, 1900], how: '-u|0' }), 'bkb')!.v, 1); assert.equal(at(one({ buy, dead: [1900], how: 'N|0' }), 'bkb')!.v, 1, 'it may have been recharging: nobody is blamed'); assert.equal(at(one({}), 'bkb'), undefined);
});
test('a fight at a bad time is a lost one where they died right before an item; what they wanted is not guessed', () => {
  const buy: [string, number][] = [['bfury', 900], ['manta', 1500]], j = one({ buy, fights: [[1380, 1420, 4, 1, 1, 1], [1000, 1040, 1, 4, 0, 1], [2000, 2040, 5, 0, 1, 1], [1390, 1410, 4, 1, 0, 0]] });
  assert.deepEqual(j.timings.map((x) => [x.id, x.gap, x.good]), [['manta', 80, false], ['bfury', 100, true]]); assert.equal(at(j, 'fight')!.v, -1); assert.deepEqual(j.fights, { n: 4, there: 3, won: 1, dead: 2 });
  assert.equal(at(one({ buy, fights: [[1000, 1040, 1, 4, 0, 1]] }), 'fight')!.v, 1); assert.equal(at(one({ buy, fights: [[1380, 1420, 4, 1, 0, 1]] }), 'fight')!.v, 0, 'without dying it is not theirs');
});
test('the first expensive item is late or on time against their medal, never against 7k+ or another item', () => {
  const first = { 1: { n: 900, at: [780, 880, 1000], l: [['bfury', 600, 840, 920, 1010]] } }, s = snap({ 7: norm(), 8: norm() }, { own: { 7: first }, first: { 1: { n: 9, at: [1, 2, 3], l: [['bfury', 600, 1, 2, 3]] } } }), of = (at_: number, k = 'bfury', medal = 7) => at(judge(game(1, { buy: [['blades_of_attack', 300], [k, at_], ['black_king_bar', 2000]] }), s, facts, medal), 'key')!;
  assert.deepEqual([of(1200).v, of(1200).usual, of(900).v, of(960).v], [-1, 920, 1, 0]); assert.deepEqual([of(1300, 'radiance').v, of(1300, 'radiance').no], [null, 'medal']); assert.equal(of(1200, 'bfury', 6).v, null);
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

/** Anti-Mage of the real guide against five enemies, with what LastHit suggests for that match. */
const foes = ['bristleback', 'lina', 'lion', 'earthshaker', 'tidehunter'].map((k, i): [number, number] => [id(k), i + 1]), plan = goods(real, am, 'ranked', 1, foes.map(([h]) => facts.heroes.find((x) => x.id === h)!), facts.items, facts.purposes)!;
const told = [...plan.early, ...plan.core].filter((x) => big(x.k, facts.items)).slice(0, 3).map((x): [string, number] => [x.k, x.at]), off = (viewOf(real, am, 'ranked', 1)!.items!.list.length, ['dagon', 'holy_locket', 'meteor_hammer'] as const).map((k, i): [string, number] => [k, 900 + 400 * i]);
const own = (l: [string, number][]) => ({ 1: { n: 900, at: [1, 2, 3], l: l.map(([k, t]) => [k, 100, t - 60, t, t + 60]) } }), whole = (x: Partial<Mine>, late = 0) => judge(game(1, { foes, gpm: 650, dead: [], how: '|0', ...x }), { ...real, norms: { ranked: { 1: { 7: norm() } }, pro: {}, own: { 7: own([...told.map(([k, t]): [string, number] => [k, t - late]), ...off]) } } as any }, facts, 7);
test("LastHit's own suggestion is never held against them: played well and lost, the mistake is LastHit's and it is written down", () => {
  assert.ok(told.length >= 2); const lost = whole({ buy: told, won: false }); assert.equal(lost.build!.v, 'app'); assert.ok(lost.build!.rows.every((r) => r.is === 'yes')); assert.ok(!badly(lost).some((p) => p.k === 'build')); assert.equal(at(lost, 'build')!.v, 0); if (lost.build!.other) assert.ok(!told.some(([k]) => k === lost.build!.other!.id) && lost.build!.other!.n >= 30);
  const m = markOf(lost); assert.equal(m.s, -1); assert.equal(m.f.build, 0); assert.deepEqual(blockOf([m], 7, 'x').app, [1, 1]);
  const won = whole({ buy: told, won: true }); assert.equal(won.build!.v, 'good'); assert.ok(well(won).some((p) => p.k === 'build'));
  const late = whole({ buy: told, won: false }, 400); assert.deepEqual([late.build!.v, late.build!.cause], ['play', 'key'], 'the items were right, and they came late'); assert.ok(!badly(late).some((p) => p.k === 'build')); assert.ok(badly(late).some((p) => p.k === 'key')); assert.equal(markOf(late).s, 1);
  assert.match(meText.es.one.v.app, /LastHit, no tuyo/); assert.match(readFileSync('src/me/LastGame.tsx', 'utf8'), /badly\(j\)\.length \? w\.appAlso/, 'never says that nothing of theirs explains it next to something to fix'); assert.match(meText.es.all.app(2, 10), /no cuentan contra ti/);
});
test('only who left the suggestion and lost hears about the purchases, and a win is never a mistake', () => {
  const lost = whole({ buy: off, won: false }); assert.equal(lost.build!.v, 'you'); assert.ok(badly(lost).some((p) => p.k === 'build')); assert.equal(markOf(lost).s, undefined); assert.equal(whole({ buy: off, won: true }).build!.v, 'free'); assert.equal(whole({ buy: [], won: false }).build!.v, 'none');
  assert.ok(!lost.build!.miss.some((r) => r.id === 'yasha'), 'a piece is not named next to what it makes');
  for (const r of lost.build!.miss) assert.ok([...plan.core, ...plan.vs].some((x) => x.k === r.id), 'only what LastHit suggests for that match');
  assert.equal(one({ buy: off, won: false }).build, null, 'without games of the hero there is no suggestion and no verdict');
});
test('each expensive item goes next to when the guide has it, 7k+ and pro apart', () => {
  const j = whole({ buy: told }), l = viewOf(real, am, 'ranked', 1)!.items!.list; for (const r of j.build!.rows) assert.deepEqual(r.high, (([, n, , t]) => [t, n])(l.find((x) => x[0] === r.id)!));
});

const mark = (m: number, f: Mark['f'], x: Partial<Mark> = {}): Mark => ({ m, t: NOW - (100 - m) * H, h: am, p: 1, w: 1, f, ...x });
test('the general summary says the most repeated first, with its count, and compares with the ten before', () => {
  const l = Array.from({ length: 10 }, (_, i) => mark(i, { bkb: i < 7 ? -1 : 0, gpm: i < 3 ? -1 : 1, dead0: i < 9 ? 1 : 0, ...(i < 4 ? { key: -1 as const } : {}), fight: i === 0 ? -1 : 0, order: i % 2 ? 1 : -1 }, { h: i < 4 ? am : id('axe'), w: i < 4 ? 0 : 1, ...(i < 2 ? { s: -1 as const } : i < 5 ? { s: 1 as const } : {}) })), b = blockOf(l, 7, '7.42a');
  const bad = often(b, -1), good = often(b, 1); assert.deepEqual(bad.map((x) => [x.k, x.x, x.of]), [['bkb', 7, 10], ['key', 4, 4]], 'once is not a habit, and what goes well as often as badly is neither'); assert.deepEqual(good.map((x) => [x.k, x.x]), [['dead0', 9], ['gpm', 7]]);
  assert.deepEqual([b.n, b.won, b.app, weakest(b)], [10, 6, [2, 5], [am, 4, 0]]); assert.deepEqual(often(b, -1, { ...b, c: { bkb: [0, 4, 9] } })[0].was, [4, 9]);
  assert.equal(meText.es.all.count(7, 10), '7 de 10'); assert.equal(meText.es.bad.bkb, 'Black King Bar sin usar antes de morir'); assert.ok(JSON.stringify(b).length < 600);
});
const count = (k: Kept, now = NOW, patch = '7.42a') => settle(k, (g) => markOf(judge(g, snap({ 7: norm() }), facts, 7)), SINCE, patch, held(k, now, SINCE));
test('a new game replaces the one before: only the last stays whole, the others are a line of numbers, and the general one stays', () => {
  let k: Kept = { ...empty(ME), medal: 7, games: Array.from({ length: 10 }, (_, i) => game(i + 1)) }; k = count(k); assert.deepEqual([k.games.map((g) => g.m), k.marks.length, k.blocks.length, k.done.length], [[1], 0, 1, 10]); const first = k.blocks[0];
  k = count({ ...k, games: [...k.games, game(0, { t: NOW, h: id('axe') })] }); assert.deepEqual([k.games.map((g) => g.m), k.marks.length, k.blocks], [[0], 1, [first]]); assert.ok(!JSON.stringify(k.marks).includes('buy')); assert.ok(JSON.stringify(k.marks[0]).length < 260); assert.equal(count(k), k, 'nothing new, nothing written');
  for (let i = 1; i <= 9; i++) k = count({ ...k, games: [...k.games, game(200 + i, { t: NOW + i * H })] }, NOW + 20 * H); assert.deepEqual([k.blocks.length, k.marks.length, k.games.length, k.games[0].m], [2, 0, 1, 209]); assert.deepEqual(k.blocks[0], first); assert.equal(k.blocks[1].n, 10);
  const next = settle({ ...k, marks: [mark(1, {})] }, () => mark(2, {}), NOW + 30 * H, '7.43', () => false); assert.deepEqual([next.marks, next.blocks.length], [[], 2], 'two patches are never mixed, and the general ones stay');
});
test("LastHit's mistakes are counted once by hero and position", () => {
  const s = (g: Mine): Mark => ({ ...mark(g.m, {}), t: g.t, h: g.h, p: 1, s: g.m === 3 ? 1 : -1 }); let k: Kept = { ...empty(ME), games: [game(1), game(2), game(3)] }; k = settle(k, s, SINCE, 'x', () => false); assert.deepEqual(k.slips, { [`${am}:1`]: [2, 3] }); k = settle({ ...k, games: [...k.games, game(0)] }, s, SINCE, 'x', () => false); assert.deepEqual(k.slips, { [`${am}:1`]: [3, 4] });
});

/** An OpenDota of our own: `list` is what it knows, and what was asked is written down. */
const world = (list: { m: number; at: number; read: boolean }[]) => { const asked: string[] = []; const ask: Ask = async (path, method = 'GET') => { asked.push(`${method} ${path.split('?')[0]}`); const m = Number(/\/(?:matches|request)\/(\d+)$/.exec(path)?.[1]); if (path.startsWith('/request')) return {} as any; if (m) { const x = list.find((y) => y.m === m)!; return raw(m, x.at) as any; } if (path.includes('/matches')) return list.map((x) => ({ match_id: x.m, start_time: x.at, duration: 2400, game_mode: 22, version: x.read ? 22 : null })) as any; return { rank_tier: 74, profile: { personaname: 'nobody' } } as any; }; return { ask, asked, list }; };
const go = async (k: Kept, w: { ask: Ask }, now = NOW) => count(await visit(k, w.ask, facts, now, SINCE, () => {}), now), ten = (read: (i: number) => boolean = () => true, n = 10) => world(Array.from({ length: n }, (_, i) => ({ m: i + 1, at: NOW - (i + 1) * H, read: read(i) })));
test('the first visit reads the last ten: the summary of the last one, and the first general one, without keeping any name', async () => {
  const w = ten(() => true, 14), k = await go(empty(ME), w), st = stateOf(k, NOW, SINCE); assert.deepEqual([st.last!.m, st.late, st.have, st.wait, k.blocks.length, k.blocks[0].n, k.medal], [1, false, 0, 0, 1, TEN, 7]); assert.equal(w.asked.filter((x) => /\/matches\/\d/.test(x)).length, TEN); assert.ok(!/nobody|persona/.test(JSON.stringify(k)));
});
test('from there on every single game brings its own summary, and the ten next ones the general one', async () => {
  const w = ten(); let k = await go(empty(ME), w); for (let i = 1; i <= 10; i++) { w.list.unshift({ m: 100 + i, at: NOW + i * H, read: true }); w.asked.length = 0; k = await go(k, w, NOW + i * H + 3000); assert.deepEqual([k.games.map((g) => g.m), w.asked.filter((x) => /\/matches\/\d/.test(x)).length, k.marks.length, k.blocks.length], [[100 + i], 1, i % 10, i < 10 ? 1 : 2]); }
  assert.equal(k.blocks[1].a, NOW + H);
});
test('a game nobody has read is asked for once, the page says it is on its way, and the block waits for it two days', async () => {
  const w = ten((i) => i >= 7); let k = await go(empty(ME), w); const posts = () => w.asked.filter((x) => x.startsWith('POST')).length; assert.equal(posts(), ASKS > 7 ? 7 : ASKS); const st = stateOf(k, NOW, SINCE); assert.deepEqual([st.last!.m, st.late, st.wait, st.have], [8, true, 7, 3]); assert.equal(pause(k, NOW, SINCE), 150);
  k = await go(k, w, NOW + 600); assert.equal(posts(), 7); k = await go(k, w, NOW + 1200); assert.equal(posts(), 7); w.list.forEach((x) => { x.read = true; }); k = await go(k, w, NOW + 1800); assert.deepEqual([k.blocks.length, k.games[0].m, pause(k, NOW + 1800, SINCE)], [1, 1, H / 2]);
  const v = ten((i) => i !== 5, 11), y = await go(empty(ME), v); assert.equal(y.blocks.length, 0); v.list.unshift({ m: 50, at: NOW + H, read: true }); const z = await go(y, v, NOW + 2 * H); assert.deepEqual([z.blocks.length, z.marks.length], [0, 10]); assert.equal((await go(z, v, NOW + 60 * H)).blocks.length, 1);
});
test('on a new phone the general summaries come back from the account, and it goes on where the other one was', async () => {
  const w = ten(), a = await go(empty(ME), w), up = savedOf(a), down = savedFrom(JSON.parse(JSON.stringify(up)))!; assert.deepEqual(down, up); assert.ok(!/"m"|"games"|"list"|buy/.test(JSON.stringify(up)), 'never which matches'); assert.ok(JSON.stringify(up).length < 900);
  const read = () => w.asked.filter((x) => /\/matches\/\d/.test(x)).length; w.asked.length = 0; let b = await go(join(empty(ME), down), w); assert.deepEqual([b.blocks, b.games.map((g) => g.m), b.marks, b.slips, read()], [a.blocks, [1], [], a.slips, 1], 'one match is read, only to show the last one'); assert.equal(await go(b, w).then((k) => k.blocks.length + read()), 2);
  let c = a; for (let i = 1; i <= 10; i++) { w.list.unshift({ m: 100 + i, at: NOW + i * H, read: true }); if (i === 4) assert.deepEqual(savedOf(c), up, 'half a block does not go up'); c = await go(c, w, NOW + i * H + 3000); } b = await go(b, w, NOW + 11 * H); assert.deepEqual([b.blocks, b.slips, b.games[0].m], [c.blocks, c.slips, 110], 'both devices count the same');
  w.asked.length = 0; const old = await go(join(a, savedFrom(savedOf(c))), w, NOW + 11 * H); assert.deepEqual([old.blocks.length, old.games.map((g) => g.m), old.marks, old.slips, read()], [2, [110], [], c.slips, 1], 'the phone left behind shows the last game too, not its own old one');
  assert.equal(join(b, savedOf(b)), b, 'the same copy changes nothing'); assert.equal(join(b, null), b); const other = { ...down, blocks: [{ ...down.blocks[0], a: down.blocks[0].a - 5, won: 1 }] }, j = join(a, other); assert.deepEqual([j.blocks, j.games.map((g) => g.m), j.marks, j.from], [other.blocks, [1], [], endOf(other.blocks) + 1], 'the copy of the account wins');
  const back = (o: object) => { const x = JSON.parse(JSON.stringify(down)); return savedFrom({ ...x, blocks: [{ ...x.blocks[0], ...o }] }); }; assert.ok(back({})); for (const o of [{ n: 11 }, { won: 11 }, { a: 'x' }, { patch: '<b>' }, { c: { name: [1, 1, 2] } }, { c: { gpm: [9, 9, 10] } }, { app: [1] }, { h: [[1, 2, 3]] }, { medal: 9 }]) assert.equal(back(o), null, JSON.stringify(o)); assert.equal(savedFrom(null), null); assert.equal(savedFrom({ ...down, slips: { me: [1, 1] } }), null); assert.equal(savedFrom({ ...down, blocks: [down.blocks[0], down.blocks[0]] }), null);
});
test('with one game there is a summary, and without any it says why', async () => {
  const w = ten(() => true, 1), k = await go(empty(ME), w); assert.deepEqual([stateOf(k, NOW, SINCE).last!.m, k.blocks.length, k.marks.length], [1, 0, 1]); assert.equal(whyNot(stateOf(empty(ME), NOW, SINCE), false), 'reading', 'nobody has asked yet: that is not zero games');
  const old = await go(empty(ME), world([{ m: 1, at: SINCE - H, read: true }])), st = stateOf(old, NOW, SINCE); assert.equal(st.last, null); assert.equal(whyNot(st, false), 'few'); assert.equal(whyNot(st, true), 'reading'); assert.match(es.acc.few('7.42'), /ninguna clasificatoria del Parche 7\.42/); assert.match(en.acc.few('7.42'), /no ranked game/);
  assert.equal(whyNot(stateOf({ ...empty(ME), at: NOW }, NOW, SINCE), false), 'none'); assert.equal(pause(empty(ME), NOW, SINCE), H / 4); assert.deepEqual(await whose(w.ask, ME), { name: 'nobody', medal: 7 }); assert.equal(await whose(async () => ({ rank_tier: null, profile: {} }) as any, ME), null);
});
test('games of an earlier patch never count, and neither do the ones whose replay is gone', async () => {
  const gone = world(Array.from({ length: 12 }, (_, i) => ({ m: i + 1, at: NOW - 86_400 * (i < 6 ? 1 : 20) - i, read: i < 6 }))), g = await go(empty(ME), gone); assert.deepEqual([g.marks.length, g.blocks.length], [6, 0]); assert.equal(gone.asked.filter((x) => x.startsWith('POST')).length, 0);
  const full = await go(empty(ME), ten()); assert.equal(stateOf(full, NOW, NOW).last, null, 'a new patch: the last game of the old one is no longer compared'); assert.equal(full.blocks.length, 1);
});
test('what an earlier LastHit kept is read again in the new way, and another account starts empty', async () => {
  const was: any = { id: ME, medal: 5, at: NOW, list: [], games: [game(1)], bad: [], asked: {}, set: [1], given: [1] }, k = kept(was, ME); assert.deepEqual([k.v, k.medal, k.at, k.games, k.done, k.given], [2, 5, 0, [], [], [1]]); assert.deepEqual(kept(was, 99), empty(99)); assert.deepEqual(kept({ ...empty(ME), medal: 3 }, ME).medal, 3); assert.equal((await go(k, ten())).blocks.length, 1);
});
test('stopped half way it keeps what it had read, and says when OpenDota is at its limit', async () => {
  const w = ten(); let n = 0, last = empty(ME); const cut: Ask = async (p, m) => { if (/\/matches\/\d/.test(p) && ++n > 4) throw new Busy('busy'); return w.ask(p, m); };
  await assert.rejects(visit(empty(ME), cut, facts, NOW, SINCE, (k) => { last = k; }), Busy); assert.equal(last.games.length, 4); assert.equal((await go(last, w)).blocks.length, 1); assert.equal(w.asked.filter((x) => /\/matches\/\d/.test(x)).length, 10); await assert.rejects(openDota((async () => new Response('', { status: 429 })) as typeof fetch)('/players/1'), Busy);
});
test('the reader works out the farm of each stretch and the deaths outside fights of each medal', () => {
  const r = (i: number, x: Partial<Row> = {}) => ({ m: i, s: 0, h: am, pos: 1, won: true, gpm: 500, obs: 0, sen: 0, lh: Object.assign([], { 10: 40, 20: 100 + (i % 3) * 10, ...(i < 40 ? { 30: 150 } : {}) }), dead: [300, 700], how: '-f|0', ...x }) as unknown as Row, n = norms(Array.from({ length: 60 }, (_, i) => r(i)))[1]; assert.deepEqual(n.farm, [[60, 70, 80], null], 'fewer than 50 games got to minute 30'); assert.equal(n.out, 1);
});
test('its words: the same in both languages, short, without a score, and no text of a game is ever kept', () => {
  const keys = (o: any): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])); assert.deepEqual(keys(meText.es), keys(meText.en));
  const all = [...readFileSync('src/me/text.ts', 'utf8').matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"|`([^`]*)`/g)].map((x) => (x[1] ?? x[2] ?? x[3]).replace(/\$\{[^}]*\}/g, '')).join('\n'); assert.doesNotMatch(all, /[—–!]|MMR|\bcarry\b|\bwards?\b|\bbuild\b|1 a 100|puntuación|\bscore\b/i); for (const l of [meText.es, meText.en]) for (const x of Object.values(l.fix)) assert.ok(x.length <= 90, x);
  assert.match(meText.es.one.fightNote, /Ni tu posición ni lo que buscabas se ven/); assert.match(meText.es.one.noMedal, /SIN DATO/); assert.match(meText.en.one.noMedal, /NO DATA/);
});

const all = (n: number, d: [number, number], cs: [number, number] = [200, 60]) => ({ n, d, ka: [18, 6], cs, hd: [20000, 6000], td: [2000, 1500] }) as unknown as NonNullable<Norm['all']>;
const listed = (m: number, e: [number, number, number, number, number, number], x: object = {}) => ({ match_id: m, start_time: NOW - m * H, duration: 2400, game_mode: 22, version: 22, h: am, w: m % 2 === 0, e, ...x });
test('the last ten go next to their medal in the same positions, and a mean of a few games is not told off', () => {
  const k: Kept = { ...empty(ME), medal: 7, at: NOW, list: Array.from({ length: 12 }, (_, i) => listed(i + 1, [5, 10, 13, 200, 20000, 2000])), pos: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, i < 7 ? 1 : 5])) }, s = snap({ 7: norm({ all: all(400, [6, 3]) }) }), x = lately(k, s, SINCE), get = (c: string) => x.means.find((m) => m.k === c)!;
  assert.deepEqual([x.rows.length, x.won, x.most, x.base], [10, 5, [1, 7], 800]); assert.deepEqual([get('d').v, get('d').mine, get('d').usual, get('ka').v, x.first!.k], [-1, 10, 6, 0, 'd'], 'more deaths than usual is worse'); assert.equal(get('cs').n, 7, 'the games as support do not count for last hits');
  const few = lately({ ...k, list: k.list.slice(0, 2) }, s, SINCE); assert.deepEqual(few.means.map((m) => m.v), [null, null, null, null, null]); assert.equal(few.first, null);
  const none = lately(k, snap({ 6: norm({ all: all(400, [6, 3]) }), 7: norm() }), SINCE); assert.ok(none.means.every((m) => m.v === null && m.usual === undefined && m.mine !== undefined), 'without numbers of their medal, NO DATA and never those of another'); assert.equal(none.base, 0);
  const good = lately({ ...k, list: k.list.map((y) => ({ ...y, e: [5, 6, 13, 320, 20000, 2000] as any })) }, s, SINCE); assert.deepEqual([good.first!.k, good.first!.v], ['cs', 1], 'nothing to fix: what goes best'); assert.equal(lately({ ...k, list: [] }, s, SINCE).rows.length, 0);
});
test('a position corrected by hand is counted again, the last game from what is here and the mistake of LastHit with it', () => {
  const s = (g: Mine): Mark => ({ ...mark(g.m, {}), t: g.t, h: g.h, p: g.pos, s: -1 }), k = settle({ ...empty(ME), games: [game(1), game(2)] } as Kept, s, SINCE, 'x', () => false), x = corrected(k, 1, 3);
  assert.deepEqual([x.games[0].pos, x.fix, x.slips[`${am}:1`], x.done.includes(1), x.marks.map((m) => m.m)], [3, { 1: 3 }, [1, 1], false, [2]]); const y = settle(x, s, SINCE, 'x', () => false); assert.deepEqual([y.slips[`${am}:3`], y.marks.length, y.games[0].pos], [[1, 1], 2, 3]);
  const z = corrected(k, 2, 4); assert.deepEqual([z.fix, z.done.includes(2), z.marks.length], [{ 2: 4 }, false, 1], 'an older one is read once more'); assert.deepEqual(corrected(k, 77, 2).fix, { 77: 2 });
});
test('on another device the positions of the ten are read, once each, and a corrected one wins over the one read', async () => {
  const w = ten(), ask: Ask = async (path, method) => { const r = await w.ask(path, method) as any; return path.includes('/matches?') ? r.map((y: any) => ({ ...y, hero_id: am, player_slot: 0, radiant_win: true, kills: 1, deaths: 2, assists: 3, last_hits: 4, hero_damage: 5, tower_damage: 6 })) : r; };
  let k = await go({ ...empty(ME), done: Array.from({ length: 10 }, (_, i) => i + 1), fix: { 3: 5 } }, { ask }); const x = lately(k, snap({ 7: norm() }), SINCE); assert.deepEqual(x.rows.map((r) => r.pos), [1, 1, 5, 1, 1, 1, 1, 1, 1, 1]); assert.deepEqual(x.rows[0].e, [1, 2, 3, 4, 5, 6]);
  w.asked.length = 0; k = await go(k, { ask }, NOW + 7200); assert.equal(w.asked.filter((q) => /\/matches\/\d/.test(q)).length, 0, 'each one is read once');
});
test('what a whole game of a medal has: the mean and how much it moves, only with 50 games that say how they ended', () => {
  const row = (d: number, end = true) => ({ h: am, pos: 1, gpm: 500, lh: Object.assign([], { 10: 50 }), g: [], td: 1000, dmg: { a: 500, null: 1500 }, won: true, obs: 0, sen: 0, dead: [], medal: 7, how: '|0', ...(end ? { end: `4|${d}|6|200|15000|-1||0|` } : {}) }) as unknown as Row;
  const l = Array.from({ length: 60 }, (_, i) => row(i % 2 ? 4 : 8)), n = norms(l)[1]!; assert.deepEqual(n.all, { n: 60, d: [6, 2], ka: [10, 0], cs: [200, 0], hd: [2000, 0], td: [1000, 0] }); assert.equal(norms(l.map((_, i) => row(4, i < 49)))[1]!.all, undefined);
});
