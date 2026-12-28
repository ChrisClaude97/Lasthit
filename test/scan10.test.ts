/** The closed list of December 25, 2026: 49 points, one test for each. Rules are written as they are counted, what a list leaves out is said, and a tap does what its words say. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { spanish } from '../pipeline/words';
import { MIN } from '../src/config';
import { crafters } from '../src/crafters';
import { oneLabel } from '../src/download';
import { options } from '../src/draft/options';
import { findWords, WORDS } from '../src/glossary';
import { findGoods, goods } from '../src/goods';
import { strings } from '../src/i18n';
import { CARDS } from '../src/learn';
import { pinsAt } from '../src/map/places';
import { tiersOf } from '../src/neutral';
import { lines } from '../src/news';
import { lastMark, marksOf, tapped, tooSoon, without } from '../src/panel/live';
import { itemPlan, goldRows, margins, talents, weight } from '../src/stats';
import { gamesAt, pickPos, rolesIn, shareAt, tagged, viewOf } from '../src/pick';
import { COMPARE, heroAt, pageOf, slugOf } from '../src/routes';
import { findParts } from '../src/sections';
import tiles from '../src/data/tiles.json';
import type { Notes, Snapshot, StaticData, Status } from '../src/types';
import { roshanBack, TORMENTOR, type Match } from '../src/timings';

const facts: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), notes: Notes = readJson('src/data/notes.json'), LANGS = ['es', 'en'] as const, HOLE = /undefined|NaN|null|\[object/;
const read = (f: string) => readFileSync(f, 'utf8'), hero = (k: string) => facts.heroes.find((h) => h.key === k)!, POS = [1, 2, 3, 4, 5], all = goods(facts.items, notes), COUNT = facts.heroes.length;

test('1. the rule that puts a hero on the list of a position is the one that is written, and every row says its own numbers', () => {
  for (const pos of POS) for (const h of facts.heroes) {
    const s = shareAt(snap, h.id, pos), on = !!pickPos(snap, h.id)?.v.some((x) => x.pos === pos); if (!s) { assert.ok(!on); continue; }
    if (!s.pro) assert.equal(on, s.n > 0 && (s.share >= 0.1 || (s.share >= 0.05 && s.n >= 30)), `${h.key} ${pos} ${s.n}/${s.all}`);
  }
  for (const l of LANGS) { assert.match(strings[l].au.tagged(5, 'X', '1', '2', '3', 4), /10 ?%.*5 ?%.*30/s); assert.match(strings[l].ls.heroes.share('X', '59', '1.136', '5,2 %', false), /59.*1\.136.*5,2/); }
  assert.match(read('src/heroList.tsx') + read('src/screens/Heroes.tsx'), /shareAt\(/);
});
test('2. the groups of a position make all the heroes: often, hardly ever and never', () => {
  for (const pos of POS) { const x = tagged(snap, pos); assert.equal(x.heroes + x.others + x.never.length, COUNT, String(pos)); for (const id of x.never) assert.equal(gamesAt(snap, id, 'ranked', pos), 0); }
  for (const l of LANGS) assert.ok(strings[l].ls.heroes.never('Puck', true, 57, 70, 1).includes('57 + 70 + 1 = 128'));
});
test('3. with filters, the text says how many of the list are left', () => {
  for (const l of LANGS) for (const [n, of] of [[12, 57], [1, 57], [0, 57]]) for (const typed of [true, false]) { const s = strings[l].ls.heroes.left(n, of, typed, !typed); assert.ok(s.includes(String(of)) && (!n || s.includes(String(n))), s); assert.doesNotMatch(s, HOLE); }
  assert.match(read('src/screens/Heroes.tsx'), /<RoleStamp pos=\{pos\} list left=\{left\} \/>/);
});
test('4. every order explains itself, and only the one of wins talks about wins first', () => {
  for (const l of LANGS) { const o = strings[l].ls.heroes.order, k = [o.wr('1.000', true), o.wr('1.000', false), o.pick(''), o.pick('X'), o.name()]; assert.equal(new Set(k).size, 5); assert.match(o.name(), /A .* Z|A to Z/); }
});
test('5. a search without results has its button to clear it, everywhere', () => {
  assert.match(read('src/heroList.tsx'), /export (function|const) Nothing/); for (const f of ['src/screens/Heroes.tsx', 'src/screens/Home.tsx', 'src/creators/Tab.tsx']) assert.match(read(f), /<Nothing [^>]*clear=/, f);
  for (const l of LANGS) assert.ok(strings[l].ls.clearSearch.length > 4);
});
test('6. sentences that follow each other keep their space, also for whoever copies or listens to them', () => {
  assert.match(read('src/ui.tsx'), /Within/); assert.match(read('src/ui.tsx'), /Apart/);
  for (const l of LANGS) for (const f of strings[l].cl.tab) assert.doesNotMatch(f('1.000', '2.000', '3.000', 'X'), /[a-z)%]\.[A-ZÁÉÍÓÚ]|\d\([a-z]|:[A-Z]/);
});
test('7. the date on top of a hero is one on all its tabs, and Rivals says why its own gets closer to today', () => {
  assert.match(read('src/screens/Hero.tsx'), /\.upTo\(snap\.patch\.latest, moment\(newest\(snap, side\)/); assert.match(read('src/age.ts'), /\(side === 'pro' \? snap\.sources\.pro : snap\.sources\.parsed \?\? snap\.sources\.ranked\)\.to/); assert.match(read('src/hero/Source.tsx'), /t\.cs\.ahead\(/);
  for (const l of LANGS) assert.ok(strings[l].cs.ahead('24 dic').includes('24 dic'));
});
test('8. every item and skill has its small picture in one sheet, so letters are never what stays on screen', () => {
  // An item that Valve adds one night has its sharp picture before its place on the sheet: a few may wait, never a whole tab.
  const items = new Set<string>(tiles.items.names), faces = new Set<string>(tiles.heroes.names); for (const x of [tiles.items, tiles.heroes]) assert.ok(existsSync(`public/pic/tiles/${x.file}`), x.file);
  for (const k of ['kaya', 'black_king_bar', 'phase_boots', 'blink']) assert.ok(items.has(k), k); assert.ok(Object.keys(facts.items).filter((k) => !items.has(k)).length <= 10); assert.ok(facts.heroes.filter((h) => !faces.has(h.key)).length <= 2);
});
test('9. where the first big item has another minute in the plan, the reason is beside it', () => {
  for (const l of LANGS) { const s = strings[l].ls.items.two('10', '1.695', '11'); assert.ok(['10', '1.695', '11'].every((x) => s.includes(x))); } assert.match(read('src/hero/Overview.tsx') + read('src/hero/Items.tsx'), /items\.two\(/);
});
test('10. the main items are all the ones over one written minimum, also the ones that come before minute 12', () => {
  const inv = itemPlan(viewOf(snap, hero('invoker').id, 'ranked', 2), facts.items)!, ld = itemPlan(viewOf(snap, hero('lone_druid').id, 'ranked', 2), facts.items)!;
  const often = (h: string, k: string, p: number) => { const b = viewOf(snap, hero(h).id, 'ranked', p)?.items, e = b?.list.find((x) => x[0] === k); return e && b ? e[1] / b.n : 0; };
  if (often('invoker', 'kaya', 2) >= 0.3) assert.ok(inv.main.some((e) => e.k === 'kaya'), 'Kaya'); if (often('lone_druid', 'phase_boots', 2) >= 0.3) assert.ok(ld.main.some((e) => e.k === 'phase_boots'), 'Phase Boots');
  for (const p of [inv, ld]) { assert.deepEqual(p.main.map((e) => e.at), [...p.main.map((e) => e.at)].sort((a, b) => a - b)); for (const e of p.main) assert.ok(Math.round(100 * e.share) >= 30, `${e.k}: ${e.share}`); /* As it is on the screen: 29.5 % says 30 %. */ }
  for (const l of LANGS) assert.match(strings[l].ls.items.main('X', '30 %', false, '20 %', '1.000', '27'), /30 %.*1\.000.*20 %/s);
});
test('11. what the first minutes leave out is said with its reason', () => {
  let some = 0; for (const h of facts.heroes) for (const r of rolesIn(snap, h.id, 'ranked')) { const p = itemPlan(viewOf(snap, h.id, 'ranked', r.pos), facts.items); if (!p) continue; some += p.skipped.length; for (const e of p.skipped) { assert.ok(!p.early.some((x) => x.k === e.k), `${h.key} ${e.k} twice`); assert.ok(e.share >= 0.2); } }
  assert.ok(some > 100); for (const l of LANGS) assert.ok(strings[l].ls.items.skipped('X').includes('X'));
});
test('12. a hero without one rival over the minimum still shows its games against the most common ones', () => {
  assert.equal(MIN.matchup, 300, 'the minimum is not lowered to fill a page'); const f = read('src/hero/Fewer.tsx') + read('src/hero/Counters.tsx'); assert.match(f, /w = t\.ls\.rivals/); assert.match(f, /w\.none\b/); assert.match(f, /w\.row\(/); assert.match(f, /w\.left\(/);
  for (const l of LANGS) { const w = strings[l].ls.rivals; assert.ok(w.noneWhy(300).includes('300') && w.row('110', '283', '39 %').includes('283') && w.left('17').includes('17')); }
});
test('13. the lanes say their minimum, how many rivals get there and what they add up to', () => {
  for (const l of LANGS) { const s = strings[l].ls.lane.known('Axe', 'X', 12, 29, 127, '802', '941', '139'); for (const x of ['12', '29', '127', '802', '941', '139']) assert.ok(s.includes(x), s); assert.doesNotMatch(s, HOLE); } assert.match(read('src/hero/Lane.tsx'), /lane\.known\(/);
});
test('14. going to Pro keeps the position: without games there it says SIN DATO and offers the ones that have', () => {
  const f = read('src/screens/Hero.tsx') + read('src/hero/shared.tsx'); assert.match(f, /<NoRole/); assert.match(f, /export function Moved/); assert.ok(gamesAt(snap, hero('axe').id, 'pro', 4) < MIN.role || rolesIn(snap, hero('axe').id, 'pro').some((r) => r.pos === 4));
});
test('15. the two minimums of Situational are explained together', () => { for (const l of LANGS) assert.match(strings[l].va.two(100, 30), /100.*30/); assert.match(read('src/hero/Situational.tsx'), /\.two\(/); });
test('16. Pudge has the positions its games give, and the ones left out say why; one skill, one name', () => {
  const roles = rolesIn(snap, hero('pudge').id, 'ranked'); assert.ok(roles.length >= 2 && roles.every((r) => r.share >= 0.1 || (r.share >= 0.05 && r.n >= 30))); for (const l of LANGS) assert.match(strings[l].ls.hero.noGuide('X 125 (3,1 %)', false), /10 ?%.*5 ?%.*30/s);
  for (const h of facts.heroes) { const names = [...h.ab, ...(h.more ?? [])]; for (const a of names) assert.ok(a.es && a.en); }
});
test('17. Invoker: a level nobody could choose on both sides says its counts, and the ninth level is apart', () => {
  const t = talents(hero('invoker') as never, viewOf(snap, hero('invoker').id, 'ranked', 2)); assert.equal(t.length, 4); for (const l of t) assert.ok(l.sides.reduce((a, s) => a + ((s as { n?: number }).n ?? 0), 0) <= l.n);
  assert.match(read('src/hero/Teach.tsx'), /Ninth/); for (const l of LANGS) assert.match(strings[l].ls.hero.trendPro, /7k\+/);
});
test('18. a hero answers to its own name and to the old one, and the address says the name on screen', () => {
  const n = hero('necrolyte'); assert.equal(slugOf(n), 'necrophos'); assert.equal(heroAt('necrophos', facts.heroes)?.id, n.id); assert.equal(heroAt('necrolyte', facts.heroes)?.id, n.id); assert.deepEqual(pageOf('/h/necrophos', facts.heroes), { k: 'hero', id: n.id });
  assert.equal(new Set(facts.heroes.map(slugOf)).size, COUNT); for (const h of facts.heroes) assert.equal(heroAt(slugOf(h), facts.heroes)?.id, h.id, h.key); assert.ok(strings.es.ls.hero.universal('Lone Druid', '+12 de agilidad').includes('Universal'));
  for (const [k, x] of Object.entries(notes.teach ?? {})) assert.doesNotMatch(JSON.stringify(x), /(Alcance|Range)[^"]*","-1"/, k);
});
test('19. English words that slipped into Spanish are gone, also in the texts of Valve', () => {
  assert.equal(spanish('una oleada de supercreeps (o megacreeps)'), 'una oleada de superesbirros (o megaesbirros)'); assert.equal(spanish('Los creeps'), 'Los esbirros'); assert.equal(spanish('DPS'), 'daño por segundo');
  for (const x of facts.heroes) for (const a of [...x.ab, ...(x.more ?? [])]) assert.doesNotMatch(a.es, /\bcreeps?\b|\bDPS\b/i, x.key); const say = CARDS.flatMap((x) => x.es).join(' '); assert.doesNotMatch(say, /\b(creeps?|DPS|pickear|tips?|MMR)\b/i);
});
test('20. one patch label on the whole site, whatever arrives first', () => {
  const s = { live: { id: snap.patch.id, latest: `${snap.patch.id}z` }, log: [] } as unknown as Status; assert.equal(oneLabel(s, snap).live.latest, snap.patch.latest); const other = { live: { id: '9.99', latest: '9.99' }, log: [] } as unknown as Status; assert.equal(oneLabel(other, snap), other, 'a new patch is not hidden');
  assert.match(read('src/store.tsx'), /oneLabel\(data\.status, snap\)/);
});
test('21 and 22. choosing a hero in Draft: nothing found shows no grid, and with a position only its heroes', () => {
  const f = read('src/ChooseHero.tsx'); assert.match(f, /<Nothing/); assert.match(read('src/screens/Draft.tsx') + f, /cs\.draft\.only|w\.only\(/); for (const l of LANGS) { const w = strings[l].cs.draft; assert.ok(w.only('X', 57).includes('57')); assert.ok(w.onlyFind.includes('128')); }
});
test('23. who has data and is not on the lists is named, with the reason', () => {
  const foes = ['axe', 'pudge'].map((k) => hero(k).id), o = options(snap, foes, [], 5), text = strings.es.cs.draft.rest(3, 5, 8); assert.ok(o); assert.match(text, /8 .*5.*3/); assert.match(read('src/draft/Sum.tsx'), /testID="rest"/); assert.match(read('src/screens/Draft.tsx'), /<Rest /);
  for (const l of LANGS) assert.doesNotMatch([strings[l].cs.draft.lose('A', 1), strings[l].cs.draft.late('A', 2, 8)].join(), HOLE);
});
test('24. what your team brings counts your own hero too', () => { assert.match(read('src/screens/Draft.tsx') + read('src/draft/Plan.tsx'), /readTeam|Brings|brings/); assert.match(read('src/screens/Draft.tsx'), /\[(?:\.\.\.\(me \? \[me\] : \[\]\), )?[^\]]*\bme\b/); });
test('25 and 26. the plan says of how many games are its percentages, and that the minute is an average', () => {
  for (const l of LANGS) { const w = strings[l].cs.draft; assert.match(w.goods('3.014', 'X'), l === 'es' ? /3\.014.*media/ : /3\.014.*average/); assert.ok(w.order('2.962', '3.014', '52').includes('52')); assert.ok(w.lane(12, 300).includes('300')); }
  const f = read('src/draft/Build.tsx'); assert.match(f, /testID="goods-of"/); assert.match(f, /testID="order-of"/); assert.match(read('src/draft/Plan.tsx'), /testID="tal-of"/);
});
test('27. the margin of the points can be redone by hand with the numbers on screen', () => {
  const foes = ['axe', 'pudge', 'invoker'].map((k) => hero(k).id); let some = 0;
  for (const r of options(snap, foes, [], 0).all) { const m = margins(snap, r); assert.equal(m.total, Math.round(Math.hypot(m.base, ...m.parts))); r.parts.forEach((p, i) => { if (p.e) assert.equal(m.parts[i], Math.round((m.own[i] * weight(p.e.n)) / 100)); }); some++; }
  assert.ok(some > 3); for (const l of LANGS) assert.ok(strings[l].cs.draft.sum('1,0', ['0,8', '0,9'], '1,6').includes('√(1,0² + 0,8² + 0,9²) = ±1,6'));
});
test('28. a link with heroes that are not, twice or too many says what was left out', () => { const f = read('src/screens/Draft.tsx'); assert.match(f, /testID="link-cut"/); for (const l of LANGS) { const w = strings[l].cs.draft; for (const s of [w.lost('zzz', true), w.twice('Axe', true), w.over('Lina', true)]) assert.doesNotMatch(s, HOLE); } });
test('29. emptying asks first, the one just emptied comes back first, and sharing confirms once', () => { const f = read('src/screens/Draft.tsx'); assert.match(f, /cs\.draft\.ask\(|w\.ask\(/); assert.match(f, /\.just\(/); assert.match(f, /\.older\(/); for (const l of LANGS) assert.ok(strings[l].cs.draft.ask(7).includes('7')); });
test('30. in the panel any mark can be taken back, and an ultimate too soon asks before it counts', () => {
  const m = { roshan: [900], tormentor: [], taps: [{ id: 2, k: 'ult', at: 700 }, { id: 2, k: 'bkb', at: 1000 }], lv: {} } as unknown as Match, l = marksOf(m); assert.deepEqual(l.map((x) => x.at), [1000, 900, 700]); assert.equal(lastMark(m)!.at, 1000); assert.deepEqual(marksOf(without(m, l[2])).map((x) => x.at), [1000, 900]);
  assert.equal(tooSoon(m, 2, 'ult', 60), true); assert.equal(tooSoon(m, 2, 'bkb', 60), true); assert.equal(tooSoon(m, 2, 'bkb', 1200), false); assert.equal(tapped(m.taps!, { id: 2, k: 'ult', at: 701 } as never).length, 2); assert.match(strings.es.pn.foesNote, /BKB, no toques nada/); assert.match(strings.en.pn.foesNote, /BKB yet, tap nothing/); assert.match(read('src/panel/Game.tsx'), /testID="ult-note"/); assert.match(read('src/panel/Game.tsx'), /testID="foes-note"/);
});
test('31. Roshan has its whole window and the Tormentor is not there before its minute', () => {
  assert.deepEqual(roshanBack(1), [480, 660]); assert.equal(TORMENTOR.first, 900); for (const l of LANGS) { assert.ok(strings[l].pn.between('20:00', '23:00').includes('23:00')); assert.ok(strings[l].pn.from('15:00').includes('15:00')); }
});
test('32. where the gold comes from adds up to 100 for every hero and position', () => {
  let some = 0; for (const h of facts.heroes) for (const p of POS) { const f = snap.heroes[h.id]?.rk?.farm?.[p]; if (!f || f.n < MIN.farm) continue; const l = goldRows(f.src), sum = l.reduce((a, [, v]) => a + Math.round(100 * v), 0); assert.ok(sum >= 100 && sum <= 102, `${h.key} ${p}: ${sum}`); some++; } assert.ok(some > 200);
});
test('33. Compare explains why its numbers get smaller before the table, with the minimum', () => {
  const f = read('src/screens/Compare.tsx'); assert.ok(f.indexOf('testID="own-first"') > 0 && f.indexOf('testID="own-first"') < f.indexOf('{FACTS.map('), 'before the first row'); for (const l of LANGS) { assert.ok(strings[l].cs.compare.faceMin(MIN.laneVs).includes(String(MIN.laneVs))); assert.ok(strings[l].cs.compare.noLane(5, '22', 'X', '', 20).includes('20')); }
});
test('34. pins never hide one another nor leave the map, on a phone either', () => {
  for (const size of [288, 328, 358]) for (const list of [[[50, 50], [51, 51], [52, 50], [49, 52]], [[1, 1], [2, 1], [99, 99]], [[20, 80], [21, 81], [22, 80], [60, 61], [60, 62]]]) {
    const d = 28, p = pinsAt(list.map(([x, y]) => ({ x: (size * x) / 100, y: (size * y) / 100, d })), size); for (const a of p) { assert.ok(a); assert.ok(a!.left >= 0 && a!.top >= 0 && a!.left + d <= size && a!.top + d <= size); }
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) assert.ok(Math.hypot(p[i]!.left - p[j]!.left, p[i]!.top - p[j]!.top) >= d * 0.7, `${size} ${i} ${j}`);
  }
});
test('35 and 36. the map says what is outside of its best points, how many lasted, and what each percentage counts', () => {
  const f = read('src/map/text.ts'), v = read('src/map/Vision.tsx') + read('src/map/parts.tsx'); assert.match(f, /están repartidos por el resto de la zona/); assert.match(v, /\.rest\(/); assert.match(v, /\.kept\(/); assert.match(f, /cuenta partidas, de/); assert.match(read('src/screens/MapScreen.tsx'), /testID="tab-sample"/); assert.doesNotMatch(f, /, \$\{days\}/, 'the dates bring their own comma');
});
test('37. on the map the neutral items are explained once, and the river says what it is', () => { assert.doesNotMatch(read('src/map/Farm.tsx'), /<NeutralWay/); assert.match(read('src/map/Farm.tsx'), /toGoals/); assert.match(read('src/map/text.ts'), /franja de agua/); });
test('38. the talent tree is read from 10 to 25, and drawn as in the game', () => { const f = read('src/TalentTree.tsx'); assert.match(f, /a\.level - b\.level/); assert.match(f, /column-reverse/); assert.match(f, /level-\$\{/); });
test('39. the example of a suggestion asks for something that is not there yet', () => { for (const l of LANGS) assert.doesNotMatch(JSON.stringify(strings[l].gr, (_k, v) => (typeof v === 'function' ? undefined : v)), /(Ejemplo|Example)[^"]*(neutral)/i); });
test('40. every tip is one, and its button says and opens what it is about', () => {
  for (const l of LANGS) { assert.equal(new Set(CARDS.map((x) => x[l][0])).size, CARDS.length); assert.equal(new Set(CARDS.map((x) => x[l][1])).size, CARDS.length); }
  const tiers = tiersOf(notes), ctx = (lang: 'es' | 'en') => ({ snap, heroes: facts.heroes, items: facts.items, fav: [], lang, pos: strings[lang].posName as unknown as string[], tiers }); const said = new Set<string>();
  for (const l of LANGS) for (const x of CARDS) { const e = x.example?.(ctx(l) as never); if (!e) continue; assert.doesNotMatch(e.text, HOLE, x.id); assert.doesNotMatch(e.text, /\b1 (unidades|partidas|veces|units|games|times)\b/, x.id); assert.ok(!said.has(l + e.text), x.id); said.add(l + e.text); }
  for (const x of CARDS) if (x.open) assert.match(read('src/screens/Learn.tsx'), new RegExp(`\\b${x.open}:`), x.id); assert.ok(!CARDS.some((x) => (x.open as string) === 'panel'));
});
test('41. the glossary has a search, and its links say where they go', () => {
  assert.ok(findWords('smoke', 'es').some((x) => x.said === 'Smoke')); assert.ok(findWords('egida', 'es').length >= 1); assert.equal(findWords('zzzz', 'es').length, 0); assert.equal(findWords('', 'en').length, WORDS.en.length); const f = read('src/screens/Learn.tsx'); assert.match(f, /<SearchBox id="words-search"/); for (const l of LANGS) assert.ok(strings[l].cs.learn.toItem('X').includes('X'));
  assert.ok(WORDS.es.find((x) => x.said === 'Mid')!.ours!.startsWith(strings.es.posName[2]), 'one name for each position');
});
test('42. the Town Portal Scroll is there, with its price, and the search finds it by what people call it', () => {
  const x = all.find((g) => g.k === 'tpscroll')!; assert.ok(x.c! > 0); assert.equal(x.c, notes.sold!.tpscroll.c); assert.ok(x.d!.es.includes('Teletransporte')); for (const q of ['tp', 'teleport', 'teletransporte', 'Town Portal']) assert.equal(findGoods(q, all).list[0]?.k, 'tpscroll', q); assert.match(read('src/screens/Goods.tsx'), /testID="scope"/); for (const l of LANGS) assert.ok(strings[l].cs.items.scope('X').includes('X'));
});
test('43. the two wards together are not something the shop sells', () => { const x = all.find((g) => g.k === 'ward_dispenser')!; assert.ok(x.joined); assert.notEqual(x.kind, 'up'); assert.equal(all.find((g) => g.k === 'ward_observer')!.c ?? 0, 0); assert.equal(all.find((g) => g.k === 'ward_sentry')!.c, facts.items.ward_sentry.c); });
test('44. the Black King Bar says how long it lasts each time, and neutral items open their own page', () => {
  assert.match(notes.gear!.black_king_bar.r!.es, /Duración: [\d /]+ s/); assert.match(read('src/goodFacts.tsx'), /testID="good-lasts"/); for (const l of LANGS) { const s = strings[l].cs.items.lasts(['9', '8', '7']); for (const x of ['9 s', '8 s', '7 s']) assert.ok(s.includes(x)); } const tiers = tiersOf(notes), one = tiers[0].items[0].k; assert.ok(all.some((g) => g.k === one)); assert.match(read('src/screens/Goods.tsx'), /testID="open-neutral"/);
  let some = 0; for (const t of tiers) for (const i of t.items) some += crafters(snap, facts.heroes, tiers, i.k).length; assert.ok(some > 50);
});
test('45. the search on the home page finds neutral items and sections, and says what it looks at', () => {
  assert.ok(findParts('neutrales', 'es').list.length >= 1); assert.ok(findParts('glosario', 'es').list.length >= 1); assert.ok(findParts('compare', 'en').list.length >= 1); const n = tiersOf(notes)[0].items[0]; assert.ok(findGoods(n.n.es, all).list.some((g) => g.k === n.k)); assert.match(read('src/screens/Home.tsx'), /t\.ls\.find\.scope/);
});
test('46. News explains the day the count changed, on its own line, and only once', () => {
  const e = (at: number, ranked: number, high?: boolean, k = 'data') => ({ k, id: '7.42', at, ranked, pro: 700, ...(high ? { high } : {}) }), D = 86_400, log = [e(5 * D, 64_038, true), e(4 * D, 65_000, true), { k: 'week', at: 4 * D, hero: 1, cut: true }, e(3 * D, 600_000), e(2 * D, 590_000)];
  for (const l of LANGS) { const x = lines(log as never, strings[l] as never, l, false, () => 'Axe', 9 * D), said = x.filter((y) => y.note); assert.equal(said.length, 1); assert.equal(said[0].at, 4 * D); assert.equal(said[0].kind, 'data'); assert.match(said[0].text, /65[.,]000/); assert.match(said[0].note!, /600[.,]000.*65[.,]000/s); assert.ok(x.some((y) => /todos los rangos|every rank/.test(y.text))); }
  assert.match(read('src/creators/Welcome.tsx'), /testID="example-comments"/);
});
test('47. installing: the device is guessed and can be changed; English pages have English letters and no flash of Spanish; a lost page changes language', () => {
  const f = read('src/screens/Install.tsx'); assert.match(f, /testID="which"/); for (const l of LANGS) assert.equal(Object.keys(strings[l].cs.put.kinds).length, 3); for (const p of ['src/goodFacts.tsx', 'src/hero/Neutrals.tsx', 'src/creators/Neutral.tsx']) assert.doesNotMatch(read(p), /name=\{\w+!?\.n\.es\}/, p);
  const html = read('public/index.html'); assert.match(html, /#wait \[data-en\]\{animation:said 0s 2s both\}/); assert.match(html, /html\[data-said\] #wait \[data-en\]\{animation:none\}/); assert.match(read('public/start.js'), /data-said/); assert.match(read('src/screens/Lost.tsx'), /<LangSwitch \/>/);
});
test('48. in the guide form the text of Valve waits for its data instead of saying that there is none', () => {
  const v = snap.patch.latest; for (const h of facts.heroes) { assert.ok(notes.teach!.h[h.id], `${h.key} ${v}`); }
  const f = read('src/hero/Teach.tsx'); assert.match(f, /testID="aghs-wait"/); assert.ok(f.indexOf('testID="aghs-wait"') < f.indexOf('t.fx.none(')); assert.match(read('src/creators/Aghs.tsx'), /t\.cs\.aghs\.valve\(v\)/);
});
test('49. what was left open: Compare in the bar, a real button to the creators, starting over can be undone, and totals that add up', () => {
  assert.equal(COMPARE, 6); const app = read('App.tsx'); assert.match(app, /\[t\.me\.compare, COMPARE\]/); assert.match(read('src/screens/Mine.tsx'), /<Button tone="plain" label=\{t\.me\.seeCreators\}/); assert.match(read('src/screens/Kept.tsx'), /testID="kept-undo"/); assert.match(read('src/store.tsx'), /restore: \(x: Partial<Prefs>\)/);
  assert.doesNotMatch(strings.es.ck.kept.ask('a'), /No se puede deshacer/); assert.doesNotMatch(strings.en.ck.kept.ask('a'), /can't be undone/); for (const l of LANGS) for (const x of ['9.341', '2.480', '6.861']) assert.ok(strings[l].cs.adds('Invoker', '9.341', '2.480', '6.861').includes(x));
});
