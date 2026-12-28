import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { cost, fits, left, net, opening, outs, priceOf, read, soundStart, type Out } from '../pipeline/opening';
import { goods } from '../src/build';
import { MIN, START_GOLD } from '../src/config';
import { counted } from '../src/creators';
import { dataBuild } from '../src/creators/fromData';
import type { Deep } from '../src/deep';
import { rolesIn, viewOf, type Side } from '../src/pick';
import { startText } from '../src/startText';
import { itemPlan, laneOf, vsRest, within } from '../src/stats';
import { stepText } from '../src/stepText';
import type { Notes, Snapshot, StaticData } from '../src/types';

const live: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), items = facts.items, price = priceOf(items, notes.parts), many = (n: number, set: string, w = 0) => Array.from({ length: n }, (_, i): Out => ({ set, won: i < w }));
const everywhere = facts.heroes.flatMap((h) => (['ranked', 'pro'] as Side[]).flatMap((side) => rolesIn(live, h.id, side).map((r) => ({ h, side, pos: r.pos, where: `${h.name} ${side} ${r.pos}` }))));
/** Drow's four most bought ones together, which the page used to add up as if they were one purchase. */
const DROW = 'branches*2,circlet*2,faerie_fire,tango', LESS = 'branches*2,circlet,quelling_blade,slippers,tango';

test('the starting purchase is the whole one repeated the most, with how many of each', () => {
  const o = opening([...many(29, DROW), ...many(20, LESS)], price)!; assert.deepEqual([o.n, o.same, o.top, o.gold], [49, 29, 1, cost(DROW, price)]); assert.deepEqual(o.l.map((x) => x.slice(0, 2)), read(DROW)); assert.deepEqual(o.l.find((x) => x[0] === 'faerie_fire'), ['faerie_fire', 1, 29]); assert.deepEqual(o.l.find((x) => x[0] === 'branches'), ['branches', 2, 49]);
});
test('one that costs more than the starting gold is never the answer, however many times it is logged', () => {
  const sold = 'boots,branches*2,magic_stick,tango'; assert.ok(cost(sold, price)! > START_GOLD && !fits(sold, price)); const o = opening([...many(60, sold), ...many(15, DROW)], price)!; assert.deepEqual([o.n, o.same, o.top], [75, 15, undefined]); assert.deepEqual(o.l.map((x) => x.slice(0, 2)), read(DROW)); assert.ok(o.gold <= START_GOLD);
  assert.equal(opening(many(60, sold), price), undefined); assert.equal(fits('branches,something_new', price), false, 'without the price of everything it is not used');
});
test('a finished item is not paid twice: its pieces are in the log too', () => {
  assert.equal(net('branches*3,faerie_fire,magic_stick,magic_wand', items), 'branches,faerie_fire,magic_wand'); assert.ok(fits(net('branches*3,faerie_fire,magic_stick,magic_wand', items), price)); assert.equal(net('circlet,slippers,tango,wraith_band', items), 'tango,wraith_band');
  // Two branches next to a wand without its stick were bought apart, and nothing else changes.
  for (const s of ['branches*2,magic_wand', DROW, LESS]) assert.equal(net(s, items), s);
});
test('when none is repeated enough it is the real one most like the rest, and with too few games there is none', () => {
  const o = opening([...many(3, DROW), ...many(3, 'boots,tango'), ...many(4, 'branches*2,circlet*2,tango'), ...many(5, 'branches*2,circlet,faerie_fire,tango')], price)!; assert.equal(o.top, undefined); assert.equal(o.gold, cost(o.l.map(([k, q]) => `${k}*${q}`).join(','), price)); assert.deepEqual(o.l.map((x) => x.slice(0, 2)), read(DROW)); assert.equal(o.same, 3);
  assert.equal(opening(many(MIN.build - 1, DROW), price), undefined);
});
test('the 128 heroes, in every position and on both sides: what they start with fits in the starting gold', () => {
  let whole = 0; assert.ok(everywhere.length > 300);
  for (const { h, side, pos, where } of everywhere) {
    const v = viewOf(live, h.id, side, pos), p = itemPlan(v, items); if (!p) continue;
    const sum = p.start.reduce((a, e) => a + price(e.k)! * e.q, 0); assert.ok(p.start.length && sum > 0 && sum <= START_GOLD, `${where}: ${sum}`); assert.equal(sum, p.opens.gold, where); if (p.opens.how !== 'fit') { whole++; assert.ok(p.opens.same <= p.opens.n && p.opens.n <= (v?.n ?? 0), where); }
    // What isn't in it is told apart, as something to take instead, and nothing is in both.
    assert.ok(p.start.every((e) => e.share > 0 && e.share <= 1 && e.n > 0) && p.instead.every((e) => e.share >= 0.15 && !p.start.some((x) => x.k === e.k)), where); assert.equal(new Set(p.start.map((e) => e.k)).size, p.start.length, where);
  }
  if (Object.values(live.heroes).some((h) => Object.values(h.rk?.by ?? {}).some((d) => d.items?.open))) assert.ok(whole > 200);
});
test('the plan of the draft and the guide an author starts from cost no more than that either', () => {
  for (const { h, side, pos, where } of everywhere) {
    const g = goods(live, h.id, side, pos, [], items, facts.purposes); if (g) { assert.ok(g.gold <= START_GOLD, where); assert.equal(g.start.reduce((a, x) => a + price(x.k)! * (x.q ?? 1), 0), g.gold, where); }
    if (side === 'ranked') { const b = dataBuild(live, h, items, pos); if (b) assert.ok(b.build.items.start.reduce((a, k) => a + items[k].c, 0) <= START_GOLD, where); }
  }
  assert.deepEqual(counted(['branches', 'tango', 'branches']), [['branches', 2], ['tango', 1]]);
});
test('the whole purchases of the Items tab fit too', () => {
  for (const f of readdirSync('src/data/deep')) { const d: Deep = readJson(`src/data/deep/${f}`); for (const side of [d.ranked, d.pro]) for (const [pos, x] of Object.entries(side ?? {})) for (const [set] of x.start.l) assert.ok(fits(set, price), `${f} ${pos}: ${set} costs ${cost(set, price)}`); }
});
test('without whole purchases, the most bought ones go in for as long as the gold lasts', () => {
  const l = ['boots', 'magic_stick', 'tango'].map((k) => ({ k, q: 1 })); assert.deepEqual(within(l, items).map((x) => x.k), ['boots', 'tango']); assert.deepEqual(within([{ k: 'nothing_like_it', q: 1 }], items), []);
});
test('the page says what it costs and where it comes from, in both languages', () => {
  for (const l of ['es', 'en'] as const) { const w = stepText[l]; assert.match(w.gold('575', '600'), /575.*600/); for (const how of ['top', 'like'] as const) assert.match(w[how]('29', '275', false), /29.*275/); assert.match(w.over('655', '600'), /655.*600/); assert.match(w.insteadNote('600'), /600/); }
  assert.match(stepText.es.like('1', '40', true), /1 de 40 partidas salió /); const page = readFileSync('src/hero/Items.tsx', 'utf8'); assert.match(page, /<Start hero/); assert.doesNotMatch(page, /rows=\{plan\.start\}/); assert.match(readFileSync('src/hero/Overview.tsx', 'utf8'), /<Gold gold=\{plan\.opens\.gold\}/);
});

const bring = (o: Partial<Out>, n: number, set: string, w = 0) => many(n, set, w).map((x) => ({ ...x, ...o }));
test('one that wins clearly less than the rest is never the plan, neither copied by most nor put together item by item', () => {
  // Anti-Mage on December 27: 62 games won 23, out of 573 that won 292. It was the most repeated one, and 11 of every 100.
  const spread = Array.from({ length: 453 }, (_, i): Out => ({ set: ['tango', 'branches,tango', 'branches*2,tango', 'circlet,tango', 'faerie_fire,tango', 'branches*3,tango', 'circlet*2,tango', 'quelling_blade,tango', 'branches,circlet,tango', 'gauntlets,tango', 'slippers,tango', 'mantle,tango'][i % 12], won: i < 241 }));
  const o = opening([...many(62, LESS, 23), ...many(58, DROW, 28), ...spread], price)!; assert.deepEqual([o.n, o.top, o.won, o.over], [573, undefined, 292, undefined]); assert.notDeepEqual(o.l.map((x) => x.slice(0, 2)), read(LESS));
  // Copied by half or more, and another one nearly as common that does better: that one first, and the page says why.
  const two = opening([...many(300, LESS, 100), ...many(230, DROW, 130), ...spread.slice(0, 40)], price)!; assert.deepEqual([two.same, two.top, two.over], [230, 1, [300, 100]]); assert.deepEqual(two.l.map((x) => x.slice(0, 2)), read(DROW));
});
test('one start in every twelve is not the plan: it is put together with what is repeated, and every item says how many leave with it', () => {
  // Sven, December 28: 76 of 973 with exactly the same, and Beastmaster 93 of 750.
  const all = [...many(76, DROW, 40), ...many(897, '', 0).map((_, i): Out => ({ set: `branches*2,${['magic_stick', 'circlet', 'gauntlets*2', 'quelling_blade,circlet', 'gauntlets*2,quelling_blade'][i % 5]},tango*${1 + (i % 2)}`, won: i % 2 === 0 }))], o = opening(all, price)!;
  assert.equal(o.top, undefined); assert.ok(o.gold <= START_GOLD && o.same / o.n < 0.5); for (const [k, , m] of o.l) assert.equal(m, all.filter((x) => read(x.set).some((y) => y[0] === k)).length, k);
  assert.ok(o.l.find((x) => x[0] === 'tango')![2] / o.n > 0.9);
  for (const l of ['es', 'en'] as const) assert.match(startText[l].each, /%/);
});

test('what comes right after the horn, the Tango of the lane and who was in front are counted from the games that left with it', () => {
  const bare = 'branches*2,gauntlets*2,magic_stick', all = [...bring({ then: [['tango', 8]], mate: true, lane: 0 }, 9, bare, 4), ...bring({ then: [['tango', 20], ['boots', 90]], lane: 2 }, 6, bare, 2), ...bring({ then: [['boots', 60]], lane: 1 }, 14, DROW, 9)], x = left(bare, all);
  assert.deepEqual(x, { w: 6, then: [['tango', 15, 8], ['boots', 6, 90]], mate: 9, lane: [[9, 9], [14, 0], [6, 6]] }); assert.deepEqual(opening(all, price)!.is, left('branches*2,gauntlets*2,magic_stick', all));
  // Nobody bought it again: what it already carries isn't what comes next.
  assert.deepEqual(left(DROW, bring({ then: [['tango', 30]] }, 15, DROW)).then, []);
  const row = (o: object) => ({ m: 1, s: 0, h: 1, lane: 1, pos: 1, won: true, buy: 'tango:-60,boots:70,magic_stick:400', end: '', ...o }) as never;
  assert.deepEqual(outs([row({})], new Map(), items, new Map()), [], 'without the whole purchase it does not count');
});
test('a kind of lane matters only far beyond luck', () => {
  // Sven, December 27: 12 % against two ranged heroes, 9 % with one of each, 4 % against two melee ones.
  assert.equal(laneOf([[86, 10], [549, 48], [224, 10]]), null); assert.deepEqual(laneOf([[200, 60], [200, 20], [200, 18]]), { at: 0, more: true }); assert.deepEqual(laneOf([[200, 60], [200, 62], [200, 18]]), { at: 2, more: false }); assert.equal(laneOf([[10, 10], [300, 3], [0, 0]]), null, 'too few games of one kind');
  const x = vsRest(62, 23, 573, 292); assert.ok(x.solid && x.lift < 0); assert.equal(vsRest(68, 32, 865, 446).solid, false); assert.equal(vsRest(20, 20, 20, 20).solid, false);
});
test('every start says how common it is, when to copy it and which games it comes from', () => {
  const page = readFileSync('src/hero/Start.tsx', 'utf8'); for (const x of ['<Share same', '<Why hero', 'start-from', '<Over o', 'w.mate(', 'w.luck']) assert.ok(page.includes(x), x); assert.match(readFileSync('src/hero/Lift.tsx', 'utf8'), /<Share same=\{m\}.*\n.*\n.*<Why hero/); assert.match(readFileSync('src/hero/Overview.tsx', 'utf8'), /<Share same.*\n.*<TangoLine.*\n.*startText\[lang\]\.brief/);
  for (const l of ['es', 'en'] as const) { const w = startText[l]; assert.match(w.minor('8'), /8 (de|of) (cada|every) 100/); assert.match(w.since('865', '3.117'), /3\.117.*25.*2026.*865/); assert.match(w.later('67', '68', '0:08'), /67 (de|of) 68.*0:08/); assert.match(w.mate('59', '68'), /59 (de|of) 68.*OpenDota/); assert.equal(w.kinds.length, 3); }
  // The published ones, once they bring it: nothing counts more games than there are.
  let told = 0; for (const { h, side, pos, where } of everywhere) { const o = itemPlan(viewOf(live, h.id, side, pos), items)?.opens; if (!o?.is || o.won === undefined) continue; told++; assert.ok(o.is.w <= o.same && o.won <= o.n && o.is.mate <= o.same && o.is.then.every(([k, n]) => items[k] && n <= o.same) && o.is.lane.length === 3 && o.is.lane.every(([a, b]) => b <= a && a <= o.n), where); if (o.over) assert.ok(o.over[0] >= o.same && o.over[1] <= o.over[0], where); }
  assert.ok(told === 0 || told > 200);
});
test('whatever start is made passes the check before going out, and a wrong one does not (Dec 28: they disagreed and a day of data was lost)', () => {
  const lists = [many(80, LESS), many(30, LESS).concat(many(70, 'tango,branches*2')), many(40, LESS).concat(many(35, 'tango,branches*3'), many(25, 'tango,quelling_blade')), many(3, LESS).concat(many(3, 'tango,branches'), many(3, 'tango,quelling_blade'), many(3, 'tango,circlet'), many(4, 'tango,slippers')), many(60, LESS, 5).concat(many(50, 'tango,branches*2', 45))];
  let like = 0, top = 0; for (const l of lists) { const o = opening(l, price)!; assert.ok(o); if (o.top) top++; else like++; assert.ok(soundStart(o, l.length, price), JSON.stringify(o)); assert.ok(!soundStart({ ...o, gold: START_GOLD + 5 }, l.length, price)); assert.ok(!soundStart({ ...o, same: o.n + 1 }, l.length, price)); if (o.top && !o.over) assert.ok(!soundStart({ ...o, top: undefined }, l.length, price)); }
  assert.ok(like && top, `${like} ${top}`); assert.match(readFileSync('pipeline/validate.ts', 'utf8'), /must\(soundStart\(open/);
});
