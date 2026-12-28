/** What goes below the first screen of a hero: latest games, items with and without, the lane, the sides, the picks and the inventories. Every number of the files is checked against the ones of the same hero's page. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { readJson } from '../pipeline/files';
import { MIN } from '../src/config';
import { BEST, BUYERS, latest, lifts, startOf, STRETCH, type Deep } from '../src/deep';
import { deepText } from '../src/deepText';
import { nameOf } from '../src/goods';
import type { Notes, Snapshot, StaticData } from '../src/types';

const DIR = 'src/data/deep', snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), named = (k: string) => !!nameOf(k, facts.items, notes), read = (f: string) => readFileSync(f, 'utf8'), all: Deep[] = readdirSync(DIR).map((f) => readJson(`${DIR}/${f}`));
const each = (f: (x: Deep['ranked'][string], at: string, d: Deep, side: 'ranked' | 'pro', pos: number) => void) => { for (const d of all) for (const side of ['ranked', 'pro'] as const) for (const [pos, x] of Object.entries(d[side])) f(x, `${d.id} ${side} ${pos}`, d, side, Number(pos)); };

test('one file for each hero, of the same patch as the page', () => {
  assert.deepEqual(all.map((d) => d.id).sort((a, b) => a - b), Object.keys(snap.heroes).map(Number).sort((a, b) => a - b)); for (const d of all) assert.equal(d.patch, snap.patch.id ?? snap.patch.latest.slice(0, 4), String(d.id));
});
test('each position counts the same games as the rest of its page, and its parts add up', () => {
  let n = 0; each((x, at, d, side, pos) => {
    n++; const by = (side === 'ranked' ? snap.heroes[d.id].rk?.by : snap.heroes[d.id].by)?.[pos]; assert.ok(by, at); assert.equal(x.n, by.n, at); assert.ok(x.w <= x.n, at);
    assert.equal(x.side[0][0] + x.side[1][0], x.n, `${at}: sides`); assert.equal(x.side[0][1] + x.side[1][1], x.w, `${at}: wins by side`); assert.ok(x.ends <= x.n, at);
    assert.ok(x.pick.reduce((a, p) => a + p[0], 0) <= x.n, `${at}: picks`); for (const p of x.pick) assert.ok(p[1] <= p[0], at);
    if (x.lane) { const [m, won, even] = x.lane; assert.ok(won + even <= m && m <= x.n, `${at}: lane`); }
    assert.equal(x.bag.length, STRETCH.length, at); assert.ok(x.bag.reduce((a, g) => a + g.n, 0) <= x.ends, at);
    for (const g of x.bag) { assert.ok(g.w <= g.n, at); assert.equal(g.l.length > 0, g.n >= MIN.item, `${at}: ${g.n} games`); assert.ok(g.l.length <= 6, at); for (const [k, m, w] of g.l) assert.ok(facts.items[k] && m <= g.n && w <= m, `${at}: ${k}`); }
    for (const [set, m, w] of x.start.l) { assert.ok(m <= x.start.n && w <= m, at); for (const [k, q] of startOf(set)) assert.ok(named(k) && q >= 1, `${at}: ${k}`); }
    if (x.best) { assert.ok(x.best.n >= BEST && x.builds >= 2, `${at}: best build of ${x.best.n}`); }
  }); assert.ok(n > 200, `only ${n} positions`);
});
test('items with and without: both sides have the minimum, the difference is the one of the screen and all or nothing keeps its luck', () => {
  each((x, at) => { const [N, W] = x.lift.of; assert.ok(N <= x.n && W <= x.w, at); for (const [k, n, w] of x.lift.l) assert.ok(facts.items[k] && n >= BUYERS && n <= N && w <= n && W - w <= N - n, `${at}: ${k}`);
    for (const min of [BUYERS, MIN.item, 100]) { const r = lifts(x.lift, min); assert.equal(r.rows.length + r.always.length + r.few, x.lift.l.length, at); for (const y of r.rows) { assert.ok(y.n >= min && N - y.n >= min, `${at}: ${y.k}`); assert.ok(Math.abs(y.lift - (y.wr - y.without)) < 1e-9 && y.off > 0, `${at}: ${y.k}`); } } });
  const x = { of: [2000, 1000] as [number, number], l: [['a', 20, 20], ['b', 1000, 600], ['c', 1990, 995], ['d', 12, 6]] as [string, number, number][] }, r = lifts(x, 20); assert.deepEqual([r.rows.map((y) => y.k), r.always, r.few], [['a', 'b'], ['c'], 1]);
  assert.ok(r.rows[0].off > .06, '20 wins of 20 still have luck in them'); assert.equal(r.rows[1].lift, .2); assert.ok(r.rows[1].solid); assert.deepEqual(lifts(x, 20, 'n').rows.map((y) => y.k), ['b', 'a']); assert.deepEqual(lifts(x, 10).rows.map((y) => y.k).sort(), ['a', 'b', 'c', 'd']);
});
test('pieces that end inside a bigger item are named apart and never sit in the list (Dec 28: Dragon Lance and Armlet)', () => {
  let left = 0, rows = 0; each((x, at) => { const r = lifts(x.lift, 100, 'lift', facts.items, new Set(['echo_sabre'])); assert.ok(!r.parts.some((y) => y[0] === 'echo_sabre'), `${at}: what the plan names stays`); assert.equal(r.rows.length + r.always.length + r.few + r.parts.length, x.lift.l.length, at); rows += r.rows.length; left += r.parts.length; for (const [k, into] of r.parts) { assert.ok(facts.items[k] && facts.items[into], `${at}: ${k}`); assert.ok(!r.rows.some((y) => y.k === k), `${at}: ${k} twice`); } });
  assert.ok(left > 0 && rows > 1000, `${left} pieces, ${rows} items`); for (const w of Object.values(deepText)) { assert.match(w.minWhy(300), /300/); assert.match(w.parts(w.part('Dragon Lance', 'Hurricane Pike')), /Dragon Lance.*Hurricane Pike/); }
});
test('latest games: newest first, with the filter of side and of result, and nobody can be found from them', () => {
  let n = 0, carried = 0, nameless = 0; each((x, at, d, side, pos) => { const l = latest(d, pos, side, ''); n += l.length; assert.equal(l.length, x.last.length, at); l.forEach((y, i) => { const g = y.g; assert.ok(!i || l[i - 1].g[0] >= g[0], at); assert.ok(g[0] >= snap.patch.since && g[2] > 0 && g[11].length <= 6 && g[11].every((k) => !/^recipe_|^dagon_/.test(k)), at); carried += g[11].length; nameless += g[11].filter((k) => !named(k)).length; assert.equal(g.length, 14, `${at}: nothing else is kept, neither the match nor the player`); });
    const won = latest(d, pos, side, 'won').length, lost = latest(d, pos, side, 'lost').length; assert.equal(won + lost, l.length, at); });
  assert.ok(n > 1000, `only ${n} games`); assert.ok(nameless < carried / 100, `${nameless} of ${carried} items without a name`); const d = all.find((y) => y.ranked[1]?.last.length && y.pro[1]?.last.length)!; assert.equal(latest(d, 1, 'all', '').length, d.ranked[1].last.length + d.pro[1].last.length);
});
test('the page draws every part with its games, or SIN DATO with how many there are and how many it takes', () => {
  const lane = read('src/hero/LaneLook.tsx'), lift = read('src/hero/Lift.tsx'), games = read('src/hero/Matches.tsx'), items = read('src/hero/Items.tsx'), skills = read('src/hero/Skills.tsx');
  for (const x of ['testID="by-side"', 'testID="by-pick"', 'MIN.lane', 'w.low(']) assert.ok(lane.includes(x), x); for (const x of ['MINS = [LOW, 50, OURS, 300]', 'x.lift.of[0] >= MANY ? OURS : LOW', 'testID="lift-min"', 'testID="lift-parts"', 'testID="openings"', 'testID="build-line"', 'w.low(n(g.n), MIN.item)']) assert.ok(lift.includes(x), x);
  for (const x of ["['all', 'ranked', 'pro']", "['', 'won', 'lost']", 'testID="match-more"']) assert.ok(games.includes(x), x); for (const x of ['<Lift hero', '<Bags hero', '<Openings hero', '<BuildLine hero']) assert.ok(items.includes(x), x); assert.ok(skills.includes('testID="best-build"'));
  assert.ok(items.indexOf('<BuildLine') < items.indexOf('<Shortcuts'), 'the items go before the buttons'); for (const w of Object.values(deepText)) { assert.match(w.low('12', 20), /(SIN DATO|NO DATA): 12 (de|of) 20/); assert.match(w.bagNote('480', '2.882', '6'), /480 .*2\.882.* 6 .*20 min/); }
});
