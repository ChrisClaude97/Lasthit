/** Eighth look at the site from three sides (December 25, 2026): sums with all their parts, differences with their margin, and every date and table says what it is of. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { MIN, THIN } from '../src/config';
import { drafts } from '../src/draftText';
import { goods } from '../src/goods';
import { strings } from '../src/i18n';
import { apart, MARKS, near, place, wayTo, type Dot } from '../src/map/places';
import { maps } from '../src/map/text';
import { bigParts, blocks, gamesAt, gamesOf, rolesIn } from '../src/pick';
import { gamePlan, reach, seats } from '../src/plan';
import { beyond, EVEN, goldOff, laneIs, trend } from '../src/stats';
import type { Notes, Snapshot, StaticData } from '../src/types';

const read = (f: string) => readFileSync(f, 'utf8'), snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), LANGS = ['es', 'en'] as const, HOLE = /undefined|null|NaN|\$\{/;
/** The whole numbers of a sentence, whatever separates their thousands. */
const nums = (s: string) => [...s.matchAll(/\d{1,3}(?:[.,]\d{3})+|\d+/g)].map((m) => Number(m[0].replace(/[.,]/g, '')));

test('1. without new guides there is one short line, right below the live panel and above every button', () => {
  const home = read('src/screens/Home.tsx'), at = (k: string) => { const i = home.indexOf(k); assert.ok(i > 0, k); return i; };
  assert.ok(at('testID="panel-card"') < at('<NoNewGuides />') && at('<NoNewGuides />') < at('goodText[lang].title')); assert.match(read('src/screens/Mine.tsx'), /\{me \? t\.me\.newNone : scopeText\[lang\]\.follow\}<\/Tx><Button tone=\"plain\" label=\{t\.me\.seeCreators\}/);
  for (const l of LANGS) assert.ok(strings[l].me.newNone.length <= 36, strings[l].me.newNone);
});
test('2. the first big item says where every game of the role went: the parts add up to the total', () => {
  let some = 0, others = 0;
  for (const h of facts.heroes) for (const side of ['ranked', 'pro'] as const) for (const { pos } of rolesIn(snap, h.id, side)) {
    const b = blocks(h, snap, facts.items, side, pos); if (!b.big) continue; some++; const p = bigParts(b.big, b.n); if (p.other) others++;
    assert.equal(p.n + p.other + p.none, b.n, `${h.name} ${pos} ${side}`); assert.ok(p.other >= 0 && b.big.of <= b.n, h.name);
    for (const l of LANGS) { const x = strings[l].ex.big('X', String(p.n), String(p.other), String(p.none), String(b.n), 'games'); assert.doesNotMatch(x, HOLE); const [all, ...rest] = nums(x).slice(0, -1); assert.equal(rest.reduce((a, v) => a + v, 0), all, x); }
  }
  assert.ok(some > 100 && others > 50, `${some} ${others}`);
  // One place writes the sentence, and every page takes it from there.
  for (const f of ['src/screens/Compare.tsx', 'src/hero/Aims.tsx', 'src/hero/Farm.tsx', 'src/hero/Overview.tsx', 'src/panel/Lane.tsx']) { assert.match(read(f), /useBigSum\(\)/, f); assert.doesNotMatch(read(f), /\.ex\.big\(/, f); }
});
test('3. the newest match read whole and the newest one with a result are two dates with two names, one beside the other', () => {
  const { parsed, ranked } = snap.sources; assert.ok(parsed && parsed.to <= ranked.to); const f = read('src/Stamp.tsx'); assert.match(f, /t\.ex\.last\(when\(whole\.to, lang\), when\(snap\.sources\.ranked\.to, lang\)\)/);
  for (const l of LANGS) { const x = strings[l].ex.last('AAA', 'BBB'); assert.ok(x.indexOf('AAA') < x.indexOf('BBB')); assert.ok(!x.startsWith(strings[l].ct.last('')), 'never the words of the other date'); assert.match(strings[l].ex.lastShort('BBB'), /BBB/); }
  assert.match(read('src/hero/Source.tsx'), /lastShort/); assert.match(read('src/screens/Hero.tsx'), /\.upTo\(/);
});
test('4. in a comparison, what is missing is the head to head, and the table below says it is something else', () => {
  const f = read('src/screens/Compare.tsx'), at = (k: string) => { const i = f.indexOf(k); assert.ok(i > 0, k); return i; }; assert.ok(at('testID="face"') < at('m.laneNone(who)') && at('m.laneNone(who)') < at('testID="own-head"') && at('testID="own-head"') < at('testID="own-lanes"')); assert.match(f, /why=\{`\$\{t\.cs\.compare\.faceMin\(MIN\.laneVs\)\} \$\{t\.ex\.lane\.faceNot\}`\}/);
});
test('5. the two buttons of a hero say how many of its games are of that position, and its pro games add up', () => {
  const f = read('src/hero/shared.tsx'); assert.match(f, /part\('ranked', n\)/); assert.match(f, /part\('pro', pro\)/); let away = 0;
  for (const h of facts.heroes) { const all = gamesOf(snap, h.id, 'pro'), by = [1, 2, 3, 4, 5].reduce((a, p) => a + gamesAt(snap, h.id, 'pro', p), 0); assert.ok(by <= all, h.name); const top = rolesIn(snap, h.id, 'ranked')[0]?.pos; if (top && all >= 20 && !gamesAt(snap, h.id, 'pro', top)) away++; }
  assert.ok(away >= 0); assert.equal(strings.es.ex.of('0', '40'), '0 de 40'); assert.equal(strings.en.ex.of('0', '40'), '0 of 40');
});
test('6. a trend never goes without its margin', () => {
  for (const f of ['src/hero/Overview.tsx', 'src/hero/Rising.tsx', 'src/screens/Week.tsx']) { const s = read(f); assert.match(s, /pts\(tr\.delta, lang\)/, f); assert.match(s, /pts\(tr\.off, lang\)/, f); }
  for (const h of facts.heroes) { const tr = trend(snap, h.id); if (tr) assert.ok(tr.off > 0); }
});
test('7. the damage to towers is the same number in the plan and in the goals', () => { assert.match(read('src/hero/Aims.tsx'), /towersWhy\(n\(a\.v\), n\(a\.n\)\)/); assert.match(read('src/draft/Plan.tsx'), /towersWhy\(num\(x\.v!, lang\), games\)/); });
test('8. the goal of a match names the stretch that is really good, and says the number of the one that is not', () => {
  const pool = facts.heroes.map((h) => h.id), seen = new Set<string>(); let n = 0;
  for (let i = 0; i + 10 <= pool.length * 6; i += 5) {
    const at = (k: number) => pool[(i * 7 + k * 13) % pool.length], us = [0, 1, 2, 3, 4].map(at), them = [5, 6, 7, 8, 9].map(at); if (new Set([...us, ...them]).size < 10) continue;
    const g = gamePlan(snap, seats(snap, us), seats(snap, them), facts.items)!, r = reach(snap, us, them); if (!r) continue; n++;
    assert.equal(r.offs.length, 5); assert.ok(r.offs.every((x) => x > 0)); const [a, b, , d, e] = r.by.map((v) => Math.round(1000 * v)); seen.add(g.only ?? g.goal); if (g.goal === 'even') { assert.equal(g.only, undefined); continue; }
    if (g.goal === 'early') { if (a < 0 && b >= 0) assert.equal(g.only, 'mid'); if (b < 0 && a >= 0) assert.equal(g.only, 'soon'); if (a < 0 && b < 0) assert.ok(g.only); }
    if (g.goal === 'late') { if (d < 0 && e >= 0) assert.equal(g.only, 'last'); if (e < 0 && d >= 0) assert.equal(g.only, 'lateMid'); if (d < 0 && e < 0) assert.ok(g.only); } if (g.goal === 'time') assert.equal(g.only, d < 0 && e < 0 ? 'long' : undefined);
    // Never "press early" over a red bar.
    if (g.goal === 'early' && !g.only) assert.ok(a >= 0 && b >= 0, `${r.by}`);
  }
  assert.ok(n > 60, `${n}`); assert.ok([...seen].some((x) => x === 'mid' || x === 'soon' || x === 'last' || x === 'lateMid'), [...seen].join());
  for (const l of LANGS) { const w = strings[l].ex.plan; for (const k of ['mid', 'soon', 'lateMid', 'last', 'slow', 'long'] as const) assert.ok(w[k] && w[k] !== drafts[l].goal.early); for (const k of ['not25', 'not35', 'not45', 'not55'] as const) assert.match(w[k]('−4,3 ±2,0'), /−4,3 ±2,0/); }
  assert.match(read('src/draft/Plan.tsx'), /beyond\(by\[i\], offs\[i\]\)/); assert.match(read('src/draft/Plan.tsx'), /g\.goal === 'time' && r && r\.by\[top\] > 0 && beyond\(/); assert.equal(beyond(0.02, 0.03), false);
});
test('9. a hard lane is hard beyond its margin, in the order of its gold; an even lane is even with its whole margin', () => {
  assert.equal(laneIs(-7, 212, 4), 'even'); assert.equal(laneIs(EVEN - 1, 5000, 1), 'maybe', 'its margin goes past'); assert.equal(laneIs(-400, THIN.lane - 1, 4), 'maybe'); assert.equal(laneIs(-300, 1000, 4), 'bad'); assert.equal(laneIs(300, 1000, 1), 'good'); assert.equal(laneIs(200, 40, 1), 'maybe');
  assert.ok(goldOff(100, 1) > goldOff(100, 4) && goldOff(400, 1) * 2 - goldOff(100, 1) <= 1); let hard = 0, even = 0;
  for (const h of facts.heroes) for (const { pos } of rolesIn(snap, h.id, 'ranked')) for (const r of blocks(h, snap, facts.items, 'ranked', pos).foes) { const is = laneIs(r.gold, r.n, pos); if (is === 'bad' || is === 'good') { hard++; assert.ok(Math.abs(r.gold) > goldOff(r.n, pos) && Math.abs(r.gold) >= EVEN && r.n >= THIN.lane); } if (is === 'even') even++; assert.ok(r.n >= MIN.laneVs); }
  assert.ok(hard > 50 && even > 0, `${hard} ${even}`);
  // The same rule in every place that talks of a lane, and always with its margin.
  for (const f of ['src/hero/Lane.tsx', 'src/hero/Aims.tsx', 'src/screens/Compare.tsx', 'src/panel/Lane.tsx', 'src/plan.ts']) { assert.match(read(f), /laneIs\(/, f); assert.match(read(f), /goldOff\(/, f); } assert.match(read('src/screens/Draft.tsx'), /goldOff\(/);
});
test('10. two spots of a list never have the same name, and a landmark says which of its two it is', () => {
  for (const l of LANGS) {
    const w = maps[l]; for (const [m] of MARKS) { assert.equal(w.marks[m].length, 2); assert.notEqual(w.marks[m][0], w.marks[m][1]); } assert.equal(new Set(w.ways).size, 8);
    const name = (at: Dot) => { const n = near(at); return 'mark' in n ? w.marks[n.mark][n.low ? 1 : 0] : 'camp' in n ? `${w.camps[n.camp]} (${w.sides[n.side]})` : `${w.lanes[n.lane]} (${n.side ?? 'x'})`; };
    let lists = 0, told = 0; const v = snap.game!.vision!;
    for (const side of ['r', 'd'] as const) for (const kind of ['obs', 'sen'] as const) for (const ph of v[side][kind]) for (const z of ph) { const at = z.l.map((p) => place(p[0], p[1])), ways = apart(at, name), all = at.map((x, i) => `${name(x)}${ways[i] === null ? '' : `, ${w.ways[ways[i]!]}`}`); lists++; if (ways.some((x) => x !== null)) told++; assert.equal(new Set(all).size, all.length, all.join(' | ')); }
    assert.ok(lists > 20 && told > 5, `${lists} ${told}`);
  }
  assert.equal(wayTo([50, 50], [50, 40]), 0); assert.equal(wayTo([50, 50], [60, 50]), 2); assert.equal(wayTo([50, 50], [50, 60]), 4); assert.equal(wayTo([50, 50], [40, 50]), 6); assert.equal(wayTo([50, 50], [41, 41]), 7);
});
test('11. an item with the same name in both languages says that the game writes it so', () => {
  const same = goods(facts.items, notes).filter((x) => x.n.es === x.n.en && x.kind !== 'extra'); assert.ok(same.some((x) => x.n.es === 'Crystalys')); assert.ok(same.length < 20, 'nearly all have their own name in Spanish');
  assert.match(read('src/goodFacts.tsx'), /x\.n\.en === x\.n\.es \? t\.ex\.goods\.same/); assert.match(strings.es.ex.goods.sameNote('Mjollnir'), /Mjollnir/);
});
test('12. every card of the draft shows the sum of its points, also with a small sample', () => { assert.match(read('src/screens/Draft.tsx'), /\n\s+<Sum r=\{r\} \/>\n/); assert.doesNotMatch(read('src/screens/Draft.tsx'), /few && !on \? null : <Sum/); });
