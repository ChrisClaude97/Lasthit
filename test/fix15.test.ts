/** The owner's second deep check (December 28, 2026): one test for each point that a file can prove. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ageOf, STALE } from '../src/age';
import { MIN } from '../src/config';
import { lifts, type Deep } from '../src/deep';
import { PARTS, rolesIn, split, variantsOf, viewOf } from '../src/pick';
import { pageOf, PANEL } from '../src/routes';
import { scopeText } from '../src/scopeText';
import { itemPlan, routeAndPlan, situational, timeline } from '../src/stats';
import type { Notes, Snapshot, StaticData } from '../src/types';

const read = (f: string) => readFileSync(f, 'utf8'), json = <T,>(f: string): T => JSON.parse(read(f)), snap = json<Snapshot>('src/data/snapshot.json'), facts = json<StaticData>('src/data/static.json'), notes = json<Notes>('src/data/notes.json'), items = facts.items;
const every = facts.heroes.flatMap((h) => rolesIn(snap, h.id, 'ranked').map((r) => ({ h, pos: r.pos, d: viewOf(snap, h.id, 'ranked', r.pos)! })));

test('1: a guide says how old its numbers are after 30 hours, and at once when an update failed', () => {
  const last = 1_000_000, at = (h: number) => last + h * 3600, made = at(3);
  assert.equal(STALE, 30); assert.equal(ageOf(last, made, undefined, at(29.9)), null); assert.deepEqual(ageOf(last, made, undefined, at(30)), { hours: 30, failed: false });
  assert.deepEqual(ageOf(last, made, { fail: { since: at(7), what: 'x' } }, at(9)), { hours: 9, failed: true });
  assert.equal(ageOf(last, made, { fail: { since: at(1), what: 'x' } }, at(5)), null, 'a failure from before these numbers is over');
  const s = read('src/screens/Hero.tsx'); const old = read('src/Fresh.tsx'); assert.match(s, /<OldData side=\{side\} edge \/>/); /* The header and the warning say the same moment. */ assert.match(s, /\.upTo\(snap\.patch\.latest, moment\(newest\(snap, side\), lang\)\)/); assert.match(old, /last = side \? newest\(snap, side\) : snap\.sources\.ranked\.to, at = moment\(last, lang\)/);
});
test('2: how many games end their list of upgrades before a talent is counted and told', () => {
  assert.match(read('pipeline/aggregate.ts'), /FULL = 25/); assert.match(read('src/hero/Talents.tsx'), /talent-cut-/);
  for (const { h, pos, d } of every) if (d.cut) { assert.ok(d.cut[0] <= d.cut[1] && d.cut[1] <= d.n!, `${h.name} ${pos}`); }
});
test('4: the list of items opens by what is bought the most, and the difference carries its warning', () => {
  const s = read('src/hero/Lift.tsx'); assert.match(s, /useState<LiftBy>\('n'\)/); assert.match(s, /\(\['n', 'wr', 'lift'\] as const\)/); assert.match(s, /lift-beware/);
  for (const f of readdirSync('src/data/deep').slice(0, 40)) { const d = json<Deep>(`src/data/deep/${f}`); for (const x of Object.values(d.ranked ?? {})) if (x?.lift) { const l = lifts(x.lift, 30, 'n', items).rows; for (let i = 1; i < l.length; i++) assert.ok(l[i - 1].n >= l[i].n); } }
});
test('5: whatever the route and the plan don\u2019t share is named, with nothing left out', () => {
  let told = 0; for (const { h, pos, d } of every) {
    const x = routeAndPlan(d, items), top = d.items?.sets?.l[0], rows = timeline(d, items); if (!top || !rows) { assert.equal(x, null); continue; }
    const route = top.k.map((y) => y[0]), into = new Set(top.k.map((y) => y[2])), plan = rows.flatMap((r) => (r.k ? [r] : [])), said = new Set([...(x?.plan ?? []), ...(x?.route ?? [])].map((e) => e.k)); if (x) told++;
    for (const r of plan) if (r.at >= 540 && !route.includes(r.k!) && !into.has(r.k!)) assert.ok(said.has(r.k!), `${h.name} ${pos}: ${r.k}`);
    for (const k of route) if (!plan.some((r) => r.k === k) && itemPlan(d, items)!.by.has(k)) assert.ok(said.has(k), `${h.name} ${pos}: ${k}`);
  }
  assert.ok(told > 100, String(told));
});
test('6, 7 and 8: every number of the summary says which roles it counts, and the trend its verdict', () => {
  const q = read('src/hero/Quick.tsx'); assert.equal((q.match(/testID="tie-scope"/g) ?? []).length, 2); assert.match(q, /winsAs\(n0\(n\)\)/); assert.match(q, /quick-trend/);
  assert.match(read('src/hero/Overview.tsx'), /trend-is/); assert.match(read('src/creators/text.ts'), /todos sus roles: gana el/);
  assert.match(read('src/hero/Farm.tsx'), /<HalfBars min=\{MIN\.length\}/); assert.equal(scopeText.es.fewOf('165', '200'), 'SIN DATO: 165 de 200'); assert.match(scopeText.es.noTier(4, '17', MIN.neutral), /todavía no hay guía de neutrales de nivel 4/);
});
test('9: no loose pieces against a rival, and each item in one place only', () => {
  for (const { h, pos, d } of every) {
    const v = variantsOf(snap, h.id, 'ranked', pos); if (v) for (const y of split(v, items).yes) { assert.ok(!PARTS.has(y.id)); assert.ok(items[y.id].k !== 'b' || items[y.id].c >= 500 || !/^\+/.test(notes.about?.[y.id]?.es ?? ''), `${h.name} ${pos}: ${y.id}`); }
    const all = (situational(d, items, facts.purposes) ?? []).flatMap((g) => g.rows.map((r) => r.k)); assert.equal(new Set(all).size, all.length, `${h.name} ${pos}`);
  }
});
test('10: Pro says how many games it changes for how many, and with fewer than 30 there is no guide', () => {
  assert.equal(scopeText.es.pro('2.017', '2'), 'Pro cambia todos los números de la guía: de 2.017 partidas a 2.'); assert.match(read('src/hero/shared.tsx'), /testID="pro-swap"/);
  assert.match(read('src/screens/Hero.tsx'), /thin = side === 'pro' && !!few && few\.n < MIN\.proGames/); assert.equal(MIN.proGames, 30);
});
test('11 and 12: a guest isn\u2019t told about people they don\u2019t follow, a saved filter says so, and colors have their key', () => {
  assert.match(read('src/screens/Mine.tsx'), /me \? t\.me\.newNone : scopeText\[lang\]\.follow/); assert.match(read('src/screens/Heroes.tsx'), /testID="saved-pos"/); assert.ok(scopeText.es.follow.length <= 36);
  assert.equal((read('src/screens/Compare.tsx').match(/testID="compare-key"/g) ?? []).length, 2); assert.match(read('src/screens/Heroes.tsx'), /<WrKey \/>/); assert.match(read('src/screens/Data.tsx'), /<WrKey \/>/);
});
test('the live panel also opens from /creators/panel, and the summary names the Tango', () => {
  assert.deepEqual(pageOf('https://playlasthit.com/creators/panel', facts.heroes), { k: 'panel' });
  for (const [k, x] of Object.entries(PANEL)) if (x) assert.deepEqual(pageOf(`/creators/panel/${x}`, facts.heroes), { k: 'panel', tab: k });
  assert.equal(pageOf('/creators/panel/nothing', facts.heroes), null); assert.equal(pageOf('/creators/invoker', facts.heroes)?.k, 'guides'); assert.match(read('src/hero/Overview.tsx'), /<TangoLine/);
});
test('the texts of this check are plain in both languages', () => {
  const s = read('src/scopeText.ts'), strings = [...s.matchAll(/'((?:[^'\\]|\\.)*)'|`([^`]*)`/g)].map((x) => (x[1] ?? x[2]).replace(/\$\{[^}]*\}/g, '')).join('\n');
  assert.doesNotMatch(strings, /[—–!¡]/); assert.deepEqual(Object.keys(scopeText.es), Object.keys(scopeText.en));
});
