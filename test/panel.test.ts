import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { strings } from '../src/i18n';
import { pageOf, PANEL_AT, sectionOf } from '../src/nav';
import { bigOf, BOUGHT, bought, BUYBACK, lastMark, levels, returned, route, sooner, span, stateOf, tapOf, tapped, useful, type Tap } from '../src/panel/live';
import type { Match } from '../src/timings';
import { viewOf } from '../src/pick';
import { roleBlocks } from './roles';
import type { Hero, Snapshot, StaticData, Variants } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), items = facts.items, h = (name: string) => facts.heroes.find((x) => x.name === name)!;

test('the skills the owner asked for have their button, with the recharge of Valve\'s own files', () => {
  const of = (name: string) => { const a = bigOf(h(name))!; return [a.en, ...span(h(name), 'ult', items)!]; }, cd = (name: string) => [bigOf(h(name))!.cd].flat().map(Number);
  for (const [name, skill] of [['Faceless Void', 'Chronosphere'], ['Magnus', 'Reverse Polarity'], ['Enigma', 'Black Hole']]) { assert.equal(of(name)[0], skill); assert.deepEqual(of(name).slice(1), [Math.min(...cd(name)), Math.max(...cd(name))]); }
  assert.deepEqual(span(h('Magnus'), 'bkb', items), [items.black_king_bar.cd, items.black_king_bar.cd]); assert.deepEqual(span(h('Magnus'), 'back', items), [BUYBACK, BUYBACK]);
  // The level leaves one time, and a skill that always takes the same doesn't ask for it.
  const l = cd('Enigma'); assert.deepEqual([1, 2, 3].map((n) => span(h('Enigma'), 'ult', items, n)![0]), l); assert.ok(levels(h('Enigma')) > 1); assert.equal(levels(h('Magnus')), new Set(cd('Magnus')).size);
});
test('no hero gets a button for something that is passive or always ready, and every time is a real number', () => {
  let without = 0;
  for (const x of facts.heroes) { const a = bigOf(x), s = span(x, 'ult', items); if (!a) { without++; assert.equal(s, null, x.name); continue; } assert.notEqual(a.t, 'passive', x.name); assert.ok(s![0] > 0 && s![1] >= 30 && s![1] < 600, `${x.name} ${s}`); assert.ok(sooner(x, a) < s![1], x.name); }
  assert.ok(without < 30, String(without)); assert.equal(bigOf(h('Tiny')), null); assert.equal(bigOf(h('Phantom Lancer')), null); assert.equal(sooner(h('Magnus'), bigOf(h('Magnus'))!), 0); assert.ok(sooner(h('Tidehunter'), bigOf(h('Tidehunter'))!) > 0);
});
test('buybacks: eight minutes, and the pro matches they were checked with say so', () => { assert.equal(BUYBACK, 480); assert.ok(BOUGHT.least >= BUYBACK && BOUGHT.pairs > 400); });
test('a tap counts down, says when it may be back and when it surely is', () => {
  const t: Tap = { id: 1, k: 'ult', at: 1000 }, s: [number, number] = [160, 180], at = (n: number) => stateOf(t, s, n)!;
  assert.deepEqual([at(1000), at(1159), at(1160), at(1179), at(1180), at(5000)].map((x) => [x.is, x.left]), [['away', 160], ['away', 1], ['may', 20], ['may', 1], ['back', 0], ['back', 0]]); assert.equal(stateOf(undefined, s, 5), null); assert.equal(stateOf(t, null, 5), null);
});
test('each return sounds once, with the newest use, and a jump of the clock says nothing old', () => {
  const taps: Tap[] = [{ id: 1, k: 'bkb', at: 100 }, { id: 2, k: 'ult', at: 100 }, { id: 1, k: 'bkb', at: 150 }], of = (t: Tap): [number, number] | null => (t.k === 'bkb' ? [95, 95] : [160, 180]), heard: [number, string, boolean][] = [];
  for (let t = 90; t < 400; t += 0.4) for (const x of returned(taps, of, t, t + 0.4)) heard.push([Math.round(x.tap.at + of(x.tap)![0]), x.tap.k, x.sure]);
  assert.deepEqual(heard, [[245, 'bkb', true], [260, 'ult', false]]); assert.deepEqual(returned(taps, of, 200, 300), []); assert.deepEqual(returned(taps, of, 246, 240), []);
});
test('two taps of the same finger are one use, and the last mark can be taken back, whatever it was', () => {
  const one = tapped([], { id: 1, k: 'ult', at: 50 }); assert.equal(tapped(one, { id: 1, k: 'ult', at: 51 }), one); assert.equal(tapped(one, { id: 1, k: 'ult', at: 60 }).length, 2); assert.equal(tapped(one, { id: 1, k: 'bkb', at: 51 }).length, 2);
  assert.equal(tapOf(tapped(one, { id: 1, k: 'ult', at: 60 }), 1, 'ult')!.at, 60);
  const m = (x: Partial<Match>): Match => ({ zero: 0, held: null, roshan: [], tormentor: [], ...x }); assert.equal(lastMark(m({})), null); assert.equal(lastMark(m({ taps: one, roshan: [70] }))!.k, 'roshan'); assert.equal(lastMark(m({ taps: one, roshan: [20] }))!.k, 'tap');
});
const main = (id: number) => { const f = snap.heroes[id]?.rk?.farm ?? {}; return Object.entries(f).sort((a, b) => b[1].n - a[1].n)[0]; };
test('the farm route says the same numbers as the guide, five minutes at a time', () => {
  const am = h('Anti-Mage').id, [at, f] = main(am), d = viewOf(snap, am, 'ranked', Number(at))!, legs = route(f, d, items); assert.equal(legs.length, f.lh.filter((x) => x != null).length);
  assert.deepEqual(legs.map((x) => x.lh), f.lh); assert.equal(legs.reduce((a, x) => a + x.more, 0), legs[legs.length - 1].lh); assert.deepEqual(legs.map((x) => x.gold), f.gold);
  for (const x of legs) { for (const e of x.items) { assert.ok(e.at >= x.from * 60 && e.at < x.to * 60); assert.ok(items[e.k].c >= 1000); } for (const g of x.map) for (const s of g.at) assert.ok(s >= x.from * 60 && s < x.to * 60); }
  const gives = (i: number, k: string) => legs[i].map.find((x) => x.k === k)?.at.map((x) => x / 60); assert.deepEqual(gives(1, 'wisdom'), [7]); assert.deepEqual(gives(1, 'power'), [6, 8]); assert.deepEqual(gives(3, 'tormentor'), [15]); assert.equal(gives(2, 'tormentor'), undefined);
  // Without the number of a stretch nothing is made up for it.
  assert.deepEqual(route({ ...f, lh: [23, 54, null, null, null, null] }, d, items).map((x) => x.to), [5, 10]);
});
test('situational items: only against the enemies of this match, only what is bought more, and with at least 30 games', () => {
  const v = { items: { n: 500, l: [{ id: 'bfury', k: 400, w: 200, at: 850 }, { id: 'manta', k: 200, w: 100, at: 1247, vs: [[7, 100, 70, 0.4], [8, 100, 20, 0.4]] }, { id: 'yasha', k: 210, w: 100, at: 1046, vs: [[7, 100, 72, 0.42]] }, { id: 'black_king_bar', k: 90, w: 40, at: 2000, vs: [[9, 60, 40, 0.2]] }] } } as unknown as Variants;
  assert.deepEqual(bought(v, [7], items).map((x) => [x.k, x.at, x.w[0]]), [['manta', 1247, 7]], 'a piece isn\'t told twice'); assert.deepEqual(bought(v, [8], items), [], 'bought less: no advice'); assert.deepEqual(bought(v, [7, 9], items).map((x) => x.k), ['black_king_bar', 'manta']); assert.deepEqual(bought(null, [7], items), []);
  let seen = 0; for (const x of facts.heroes) for (const r of roleBlocks(snap, x.id)) for (const e of bought(r.d.var?.n && r.d.var.n >= 100 ? r.d.var : null, facts.heroes.map((y) => y.id), items)) { seen++; assert.ok(e.w[1] >= 30 && e.w[2] / e.w[1] > e.w[3] && e.at > -100, `${x.name} ${e.k}`); } assert.ok(seen > 50, String(seen));
});
test('items against what enemies do: each one names the skill, and this hero really buys it', () => {
  const foes = ['Faceless Void', 'Magnus', 'Enigma', 'Riki', 'Pudge'].map(h) as Hero[], l = useful(foes, viewOf(snap, h('Anti-Mage').id, 'ranked', 1)!, items, facts.purposes); assert.ok(l.length > 1);
  for (const g of l) { assert.ok(g.why.length && g.why.every((w) => foes.includes(w.h))); assert.ok(g.rows.length <= 2 && g.rows.every((x) => facts.purposes[g.purpose].includes(x.k) && x.n >= 20 && x.at > 0)); } assert.deepEqual(useful(foes, undefined, items, facts.purposes), []);
});
test('the panel has its address, the old one of the clock still works, and both languages say the same things', () => {
  assert.deepEqual(pageOf('/panel'), { k: 'panel' }); assert.deepEqual(pageOf('/timers'), { k: 'panel' }); assert.equal(sectionOf({ k: 'panel' }), PANEL_AT);
  const shape = (x: unknown): unknown => (x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x); assert.deepEqual(shape(strings.es.pn), shape(strings.en.pn));
});
