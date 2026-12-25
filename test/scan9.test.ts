/** Ninth look at the site (December 25, 2026): nothing is called more than its games prove, and what this device keeps has a way out. One test per point of the list. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { MIN } from '../src/config';
import { strings } from '../src/i18n';
import { MARKS, pinAt } from '../src/map/places';
import { gamesAt, gamesOf, rolesIn } from '../src/pick';
import { COMPARE, litOf, type Page } from '../src/routes';
import { bestLength, EVEN, goldOff, higher, laneIs } from '../src/stats';
import type { Snapshot, StaticData, Tally } from '../src/types';
import { moment, when, zone } from '../src/ui-text';

const facts: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), LANGS = ['es', 'en'] as const, HOLE = /undefined|NaN|null|\[object/;
const read = (f: string) => readFileSync(f, 'utf8');

test('1. the button to the creators says its whole name, and it is the text that gives way', () => {
  const f = read('src/screens/Mine.tsx'); assert.doesNotMatch(f, /t\.me\.see\b/); assert.match(f, /const Link = [^\n]*flexShrink: 0/);
  // On a phone 320 wide there are 288 for the two: about 100 are the button, and a letter takes some 6.5.
  for (const l of LANGS) assert.ok(strings[l].me.newNone.length * 6.5 / 2 < 288 - 100 - 12, strings[l].me.newNone);
});
test('2. no pin of the map is cut by an edge, at any size and zoom, and it never uncovers its place', () => {
  const near = MARKS.filter(([, d]) => d[0] < 4 || d[1] < 4 || d[0] > 96 || d[1] > 96); assert.ok(near.length >= 2, 'the gates are at the edges');
  for (const size of [288, 328, 358, 560]) for (const d of [28, 40]) for (const [, at] of MARKS) {
    const x = (size * at[0]) / 100, y = (size * at[1]) / 100, p = pinAt(x, y, d, size)!; assert.ok(p.left >= 1 && p.top >= 1 && p.left + d <= size - 1 && p.top + d <= size - 1, `${at} ${size}`);
    assert.ok(Math.abs(p.left + d / 2 - x) <= d / 2 + 1 && Math.abs(p.top + d / 2 - y) <= d / 2 + 1, 'over its place');
  }
  assert.deepEqual(pinAt(150, 150, 28, 300), { left: 136, top: 136 }); assert.equal(pinAt(-20, 40, 28, 300), null, 'out of the part on screen'); assert.match(read('src/map/RealMap.tsx'), /pinsAt\(/);
});
test('3. a lane is even only when its whole margin stays inside: Undying against Pudge is not known yet', () => {
  assert.equal(goldOff(22, 4), 238); assert.equal(laneIs(-127, 22, 4), 'maybe'); assert.equal(laneIs(0, 22, 4), 'maybe'); assert.equal(laneIs(-7, 54, 4), 'maybe'); assert.equal(laneIs(10, 400, 4), 'even'); assert.equal(laneIs(-192, 38, 4), 'bad');
  for (let n = 5; n < 4000; n += 37) for (let g = -600; g <= 600; g += 25) for (const p of [1, 2, 4]) { const is = laneIs(g, n, p), off = goldOff(n, p); if (is === 'even') assert.ok(g - off >= -EVEN && g + off <= EVEN); if (is === 'maybe' && n >= 30) assert.ok(Math.abs(g) <= off || Math.abs(g) < EVEN); }
  for (const l of LANGS) for (const x of [strings[l].ex.lane.evenNote('150'), strings[l].ex.lane.maybeNote, strings[l].ex.lane.maybeWhy]) { assert.doesNotMatch(x, HOLE); assert.match(x, l === 'es' ? /margen/ : /margin/); }
});
test('4. the best stretch of a hero takes the same games as a head to head', () => {
  const big: Tally[] = [[1200, 560], [1200, 560], [299, 200]], ok: Tally[] = [[1200, 560], [1200, 560], [300, 200]]; assert.equal(MIN.matchup, 300);
  const a = bestLength(big)!, b = bestLength(ok)!; assert.deepEqual([a.i, a.sure, a.few, a.n], [2, false, true, 299]); assert.deepEqual([b.i, b.sure, b.few], [2, true, false]);
  let named = 0, few = 0; for (const h of facts.heroes) { const l = snap.heroes[h.id]?.len, x = l && bestLength(l.map((r) => [r[1], r[2]] as Tally)); if (!x) continue; if (x.sure) { named++; assert.ok(x.n >= MIN.matchup, h.name); } if (x.few) { few++; assert.ok(x.n < MIN.matchup, h.name); } } assert.ok(named > 5, `${named} ${few}`);
  const f = read('src/screens/Compare.tsx'); assert.match(f, /Math\.min\(p\[0\], q\[0\]\) >= MIN\.matchup \? real\(p, q\) : null/); assert.match(f, /t\.ck\.compare\.min\(MIN\.length, MIN\.matchup\)/);
  for (const l of LANGS) { const w = strings[l].ck.compare; assert.match(w.min(MIN.length, MIN.matchup), /200.*300/); assert.match(w.few('Spectre', '50+', '55 %', '253', 300), /Spectre.*55 %.*253.*300/); }
});
test('5. every date that says how fresh the numbers are has its time zone, and the page says what is live and what is not', () => {
  const at = snap.sources.ranked.to; assert.match(zone(at), /^GMT(?:[+\u2212]\d{1,2}(?::\d\d)?)?$/); for (const l of LANGS) assert.equal(when(at, l), `${moment(at, l)} ${zone(at)}`);
  for (const f of ['src/Stamp.tsx', 'src/hero/Source.tsx', 'src/screens/Patch.tsx']) assert.doesNotMatch(read(f), /[^.\w]moment\(/, f);
  const home = read('src/screens/Home.tsx'); assert.match(home, /t\.ck\.data\(snap\.patch\.latest\)/); assert.match(home, /testID="not-live"[^>]*>\{t\.ck\.panel\(last\)\}/);
  assert.match(strings.es.ck.data('7.42a'), /7\.42a, no en vivo/); assert.match(strings.en.ck.data('7.42a'), /7\.42a data, not live/); for (const l of LANGS) assert.match(strings[l].ck.panel('Última partida: hoy'), /Última partida: hoy\.$/);
});
test('6. a comparison lights Compare in the menu, wherever it was opened from, and its list of heroes says who leaves, why a hero is gray and how to close it', () => {
  const cmp = { k: 'compare', a: 1 } as Page, hero = { k: 'hero', id: 1 } as Page; for (const tab of [0, 1, 5]) assert.equal(litOf([cmp], tab), COMPARE); assert.equal(litOf([hero, cmp], 0), COMPARE); assert.equal(litOf([cmp, hero], 0), 1); assert.equal(litOf([], 3), 3); assert.equal(litOf([cmp, { k: 'patch' }] as Page[], 1), -1, 'the patch is in no section'); assert.match(read('App.tsx'), /lit = litOf\(stack, tab\)/);
  const f = read('src/screens/Compare.tsx'); assert.match(f, /useEscape\(true, close\)/); assert.match(f, /w\.replace\(out\.name\)/); assert.match(f, /testID="why-gray"/); assert.match(f, /label=\{w\.close\} onPress=\{close\}/); assert.match(read('src/ChooseHero.tsx'), /t\.ck\.takenSay\(h\.name\)/);
  for (const l of LANGS) { const w = strings[l].ck.compare; assert.notEqual(w.replace('Axe'), w.add('Axe')); for (const x of [w.replace('Axe'), w.add('Axe'), w.gray('Axe', true), w.gray('Axe', false)]) assert.match(x, /Axe/); }
});
test('7. what this device remembers is said and deleted in one place, and a clean draft address starts empty', () => {
  const kept = read('src/screens/Kept.tsx'), store = read('src/store.tsx'), draft = read('src/screens/Draft.tsx'); assert.match(kept, /testID="kept-ask"/); assert.match(kept, /forget\(!me\)/, 'the heroes of an account are not of this device');
  assert.match(store, /\.\.\.NOBODY, was: undefined, recent: \[\], \.\.\.\(all \? \{ fav: \[\], roles: \[\] \} : \{\}\)/); assert.match(draft, /!draftIsNew\(\) && inDraft\(saved\) \? \{ was: saved \} : \{\}/); assert.match(draft, /setDraft\(\{ \.\.\.NOBODY, \.\.\.old \}\)/); assert.match(draft, /testID="was"/);
  for (const l of LANGS) { const w = strings[l].ck.kept; for (const x of [w.fav(1), w.fav(3), w.seen(1), w.draft(2), w.ask('a'), w.has('a')]) assert.doesNotMatch(x, HOLE); assert.notEqual(w.fav(1).replace('1', '2'), w.fav(2)); }
});
test('8. the other side opens a position it does play: Pro of Lone Druid never lands on an empty page', () => {
  const f = read('src/screens/Hero.tsx'); assert.match(f, /there\.length && !there\.some\(\(r\) => r\.pos === role\) \? there\[0\]\.pos : role/); assert.match(f, /<Moved hero=\{hero\}/);
  let moves = 0; for (const h of facts.heroes) for (const [a, b] of [['ranked', 'pro'], ['pro', 'ranked']] as const) { const there = rolesIn(snap, h.id, b); if (!there.length) continue; for (const { pos } of rolesIn(snap, h.id, a)) { if (there.some((r) => r.pos === pos)) continue; moves++; const to = there[0].pos; assert.ok(gamesAt(snap, h.id, b, pos) < gamesAt(snap, h.id, b, to), h.name); } } assert.ok(moves > 0);
  for (const l of LANGS) { const x = strings[l].ck.hero.moved(true, 'Lone Druid', 'P2', '0', String(gamesOf(snap, 80, 'pro')), 'P1', '39'); assert.doesNotMatch(x, HOLE); assert.match(x, /Lone Druid.*\b0\b.*P2.*P1.*39/); }
});
test('9. the list with a big sample does not call itself the best, and names who has more points below', () => {
  const r = (id: number, score: number) => ({ id, score }); assert.deepEqual(higher([r(1, 0.023)], [r(2, 0.052), r(3, 0.058), r(4, 0.02), r(5, 0.0232)]).map((x) => x.id), [3, 2], 'by points, and only the ones that show more'); assert.deepEqual(higher([], [r(2, 0.05)]), []);
  for (const l of LANGS) { assert.doesNotMatch(strings[l].pl.pick.bestTitle, /mejor|best/i); const w = strings[l].ck.draft; assert.doesNotMatch(w.higher('A +5,8 y B +5,2', false), HOLE); assert.notEqual(w.higher('A', true), w.higher('A', false)); }
  for (const f of ['src/screens/Draft.tsx', 'src/panel/Pick.tsx']) assert.match(read(f), /<Higher big=\{big\}/, f);
});
