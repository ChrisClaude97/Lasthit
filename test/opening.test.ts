import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { cost, fits, net, opening, priceOf, read } from '../pipeline/opening';
import { goods } from '../src/build';
import { MIN, START_GOLD } from '../src/config';
import { counted } from '../src/creators';
import { dataBuild } from '../src/creators/fromData';
import type { Deep } from '../src/deep';
import { rolesIn, viewOf, type Side } from '../src/pick';
import { itemPlan, within } from '../src/stats';
import { stepText } from '../src/stepText';
import type { Notes, Snapshot, StaticData } from '../src/types';

const live: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), items = facts.items, price = priceOf(items, notes.parts), many = (n: number, s: string) => Array.from({ length: n }, () => s);
const everywhere = facts.heroes.flatMap((h) => (['ranked', 'pro'] as Side[]).flatMap((side) => rolesIn(live, h.id, side).map((r) => ({ h, side, pos: r.pos, where: `${h.name} ${side} ${r.pos}` }))));
/** Drow's four most bought ones together, which the page used to add up as if they were one purchase. */
const DROW = 'branches*2,circlet*2,faerie_fire,tango', LESS = 'branches*2,circlet,quelling_blade,slippers,tango';

test('the starting purchase is the whole one repeated the most, with how many of each', () => {
  const o = opening([...many(29, DROW), ...many(20, LESS)], price)!; assert.deepEqual([o.n, o.same, o.top, o.gold], [49, 29, 1, cost(DROW, price)]); assert.deepEqual(o.l.map((x) => x.slice(0, 2)), read(DROW)); assert.deepEqual(o.l.find((x) => x[0] === 'faerie_fire'), ['faerie_fire', 1, 29]); assert.deepEqual(o.l.find((x) => x[0] === 'branches'), ['branches', 2, 49]);
});
test('one that costs more than the starting gold is never the answer, however many times it is logged', () => {
  const sold = 'boots,branches*2,magic_stick,tango'; assert.ok(cost(sold, price)! > START_GOLD && !fits(sold, price)); const o = opening([...many(60, sold), ...many(15, DROW)], price)!; assert.deepEqual([o.n, o.same, o.top], [75, 15, 1]); assert.ok(o.gold <= START_GOLD);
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
