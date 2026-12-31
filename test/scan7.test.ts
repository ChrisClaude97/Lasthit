/** Seventh look at the site from three sides (December 25, 2026): dates that are the ones of the matches, numbers anybody can add up again, and one label for missing data. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { MIN, WINDOW } from '../src/config';
import { options } from '../src/draft/options';
import { usualOf } from '../src/draft/usual';
import { strings } from '../src/i18n';
import { pickPos, tagged, wonAt } from '../src/pick';
import { linkOf, pageOf } from '../src/routes';
import { beyond, edges, LATELY, margin, rising, total, trend, weight, worth } from '../src/stats';
import type { Entry, Snapshot, StaticData, Status } from '../src/types';
import { lasts, moment, pct, pts, shortDay } from '../src/ui-text';
import { latestWeek, weekNow } from '../src/weekly';

const read = (f: string) => readFileSync(f, 'utf8'), snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), status: Status = readJson('src/data/status.json'), LANGS = ['es', 'en'] as const, t10 = (v: number) => Math.round(1000 * v) + 0;
const screens = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, read(`src/${f}`)] as const);

test('1. how fresh the numbers are is the newest match in them, never when the sums were made, and the sample says how long it really is', () => {
  const stamp = read('src/Stamp.tsx'); assert.match(stamp, /t\.ct\.last\(when\(snap\.sources\.ranked\.to, lang\)\)/); assert.doesNotMatch(stamp, /generatedAt/);
  // The hour of the sums is only on the data page, next to the match it comes after.
  for (const [f, s] of screens) if (f.endsWith('.tsx') && /(day|moment|when)\(snap\.generatedAt/.test(s)) assert.equal(f, 'screens/Data.tsx');
  assert.match(read('src/screens/Data.tsx'), /testID="last"[\s\S]*testID="made"[\s\S]*testID="window"/); assert.match(read('src/screens/Home.tsx'), /<Fresh \/>/); assert.match(read('src/Fresh.tsx'), /useHours\(\) \{[^}]*\}[^}]*sources\.ranked\.to/); assert.doesNotMatch(read('src/Fresh.tsx').slice(0, read('src/Fresh.tsx').indexOf('export function OldData')), /generatedAt/);
  const h = 3600; assert.deepEqual(lasts(0, 30 * 24 * h), [30, 0, 0]); assert.deepEqual(lasts(0, 29 * 24 * h + 15 * h + 37 * 60), [29, 15, 37], 'never rounded up'); assert.deepEqual(lasts(0, 24 * h - 1), [0, 23, 59]);
  assert.match(strings.es.au.window(29, 15, 37, 'a', 'b', 30), /^Son 29 días, 15 h y 37 min,/); assert.match(strings.en.au.window(30, 0, 0, 'a', 'b', 30), /^That is 30 days,/); assert.match(strings.es.au.window(1, 1, 0, 'a', 'b', 30), /^Son 1 día, 1 h y 0 min,/);
  const { from, to } = snap.sources.ranked; assert.ok(to <= snap.generatedAt && to - from <= (WINDOW + 1) * 86400); for (const l of LANGS) assert.ok(strings[l].ct.last(moment(to, l)).includes(moment(to, l)));
});
test('2. the hero of the week has the numbers of today: the last seven days of the data against the days before in the same sample', () => {
  const day = (i: number) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10), wins: Record<number, [number, number]> = { 1: [500, 540], 2: [530, 575], 3: [500, 501] };
  const world = (w = wins, n = 20) => ({ patch: { id: '9.2' }, heroes: { 1: {}, 2: {}, 3: {} }, history: Array.from({ length: n }, (_, i) => ({ day: day(i), patch: '9.2', h: Object.fromEntries(Object.entries(w).map(([id, x]) => [id, [1000, x[i < n - 7 ? 0 : 1]]])) })) }) as unknown as Snapshot;
  const chosen = (hero: number, id = '9.2'): Entry[] => [{ at: 1, k: 'week', id, hero, from: '2026-11-01', cut: '2026-11-20', a: [10, 1], b: [10, 9] }];
  const x = weekNow(world(), chosen(1))!; assert.equal(x.hero, 1, 'the one chosen on Monday stays while it goes up'); assert.deepEqual([x.tr.from, x.tr.cut, x.tr.to, x.tr.b], [day(0), day(13), day(19), [7000, 3780]], 'with the days of today, not the ones of the log');
  assert.equal(weekNow(world(), chosen(3))!.hero, 2, 'one that no longer rises gives its place to the clearest rise'); assert.equal(weekNow(world(), chosen(1, '9.1'))!.hero, 2, 'a week of another patch says nothing'); assert.equal(weekNow(world(), [])!.hero, 2);
  assert.equal(weekNow(world({ 1: [500, 500], 2: [500, 490], 3: [500, 501] }), chosen(1)), null, 'nobody rises clearly: nobody is shown'); assert.equal(weekNow(world(wins, 13), chosen(1)), null, 'less than two weeks of data say nothing');
  const now = weekNow(snap, status.log), last = snap.history.filter((d) => d.patch === snap.patch.id).map((d) => d.day); if (now) { assert.equal(now.tr.to, last[last.length - 1]); assert.equal(now.tr.cut, last[last.length - LATELY]); assert.equal(now.tr.from, last[0]); assert.ok(now.tr.solid && beyond(now.tr.delta, now.tr.off)); }
  const w = read('src/screens/Week.tsx'); assert.match(w, /weekNow\(snap, status\.log\)/); assert.doesNotMatch(w, /w\.(at|a|b|cut|from)\b/); assert.ok(latestWeek(status.log) === null || status.log.length);
});
test('3. "Clear" is decided with the numbers on the screen: the same two numbers never get two answers, and a tie is not clear', () => {
  assert.equal(beyond(0.0294, 0.0288), false); assert.equal(beyond(-0.0294, 0.0288), false); assert.equal(beyond(0.0301, 0.029), true); assert.equal(beyond(0.0376, 0.0384), false);
  const said = new Map<string, boolean>(); for (const h of facts.heroes) for (const k of ['vs', 'al'] as const) for (const e of edges(snap, h.id, k)) { const shown = `${pts(Math.abs(e.lift), 'es')} ±${pts(margin(e.n), 'es')}`, was = said.get(shown); assert.ok(was === undefined || was === e.solid, shown); said.set(shown, e.solid); assert.equal(e.solid, Math.abs(t10(e.lift)) > t10(margin(e.n))); }
  assert.ok(said.size > 200); assert.match(strings.es.ct.edge.legend, /igual o más grande/); assert.match(strings.en.ct.edge.legend, /the same as the number or bigger/);
});
test('4. every number of a pick can be made again from what is written next to it', () => {
  const ids = facts.heroes.map((h) => h.id), read10 = (s: string) => Math.round(10 * Number(s.replace('−', '-').replace('+', '').replace(',', '.'))); let n = 0, both = 0;
  for (let i = 0; i + 1 < ids.length; i += 3) for (const foes of [[ids[i]], [ids[i], ids[i + 1]]]) for (const r of options(snap, foes, [], 0).list.slice(0, 40)) {
    let sum = read10(pts(r.base, 'es')); for (const { e } of r.parts) { if (!e) continue; n++;
      const line = strings.es.ct.sum.steps(pct(usualOf(e), 'es'), pts(e.lift, 'es'), weight(e.n), pts(worth(e) / 1000, 'es')), m = /^Lo normal era el ([\d,]+) %: ([+−-]?[\d,]+)\. Por sus partidas cuenta el (\d+) %: ([+−-]?[\d,]+) × (\d+) % = ([+−-]?[\d,]+)$/.exec(line.replace(/\u00a0/g, ' ')); assert.ok(m, line);
      assert.equal(read10(m![1]) + read10(m![2]), read10(pct(e.wr, 'es').replace(/[^\d,]/g, '')), 'what is normal and the difference make the win rate on the screen');
      assert.ok(Math.abs((read10(m![4]) * Number(m![5])) / 100 - read10(m![6])) <= 0.5, line); assert.ok(Math.abs(read10(m![6])) <= Math.abs(read10(m![2])), 'the adjustment never makes a pairing bigger'); sum += read10(m![6]); }
    assert.equal(sum, read10(pts(r.score, 'es'))); if (r.parts.filter((p) => p.e).length > 1) both++;
  }
  assert.ok(n > 300 && both > 50, `${n} ${both}`); assert.equal(strings.es.pl.pick.cross(2), 'por los cruces, sumados'); assert.equal(strings.es.pl.pick.cross(1), 'por el cruce'); assert.match(strings.es.pl.pick.apiece('+1,3', ['+1,2', '+0,6'], '+1,8'), /es la media.*\+1,2 y \+0,6 = \+1,8/);
  for (const l of LANGS) assert.equal(strings[l].ct.sumHow.length, 5);
});
test('5. the dangerous enemies say which days they compare, and their games add up to the total of that hero', () => {
  assert.doesNotMatch(read('src/hero/Rising.tsx'), /<Stamp/); assert.match(read('src/hero/Rising.tsx'), /testID="rose-days"/); let n = 0;
  for (const r of rising(snap, facts.heroes.map((h) => h.id)) ?? []) { n++; const all = total(snap.heroes[r.id].br)[0], used = r.tr.a[0] + r.tr.b[0]; assert.ok(used <= all, String(r.id)); assert.ok(all - used < 0.05 * all, 'the rest is only the day that is not over'); assert.ok(r.tr.from <= r.tr.end && r.tr.end < r.tr.cut && r.tr.cut <= r.tr.to); }
  for (const l of LANGS) { const line = strings[l].me.roseLine('50 %', '6.758', 'A', '53 %', '1.617', 'B'); for (const x of ['6.758', '1.617', 'A', 'B']) assert.ok(line.includes(x), line); } assert.equal(shortDay('2026-12-18', 'es'), '18 dic'); assert.ok(n >= 0);
});
test('6. the heroes of a position: the total, whose games they are and whose are not on the list', () => {
  for (let pos = 1; pos <= 5; pos++) {
    const x = tagged(snap, pos), on = facts.heroes.filter((h) => pickPos(snap, h.id)?.v.some((p) => p.pos === pos)); assert.equal(x.heroes, on.length); assert.equal(x.theirs, on.reduce((a, h) => a + (wonAt(snap, h.id, pos)?.[0] ?? 0), 0)); assert.ok(x.theirs <= x.all && (x.others > 0) === (x.all > x.theirs));
    for (const l of LANGS) { const s = strings[l].au.tagged(x.heroes, 'X', '1', '2', '1', x.others); assert.ok(s.includes(String(x.heroes)) && (!x.others || s.includes(String(x.others))), s); }
  }
  assert.match(read('src/screens/Heroes.tsx'), /<RoleStamp pos=\{pos\} list left=\{left\} \/>/);
});
test('7. Compare starts with the list it was opened from, keeps its position in the address and says where every suggestion comes from', () => {
  const heroes = facts.heroes, id = (k: string) => heroes.find((h) => h.key === k)!.id; assert.equal(linkOf({ k: 'draft', a: id('invoker'), b: id('pudge'), pos: 4, list: [1, 2] }, heroes), '/draft?compare=invoker,pudge&pos=4'); assert.equal(linkOf({ k: 'draft', a: id('invoker') }, heroes), '/draft?compare=invoker');
  assert.deepEqual(pageOf('/compare/invoker/pudge?pos=4', heroes), { k: 'draft', a: id('invoker'), b: id('pudge') });
  const l = read('src/screens/Heroes.tsx'), c = read('src/screens/Compare.tsx'); assert.match(l, /active \|\| q\.trim\(\) \? list\.slice\(0, 7\)/); assert.match(l, /k: 'draft', a: l\[0\]/); assert.doesNotMatch(c, /export default/);
  for (const k of ['ofList', 'ofMine', 'ofRecent'] as const) { assert.ok(c.includes(`t.au.${k}`)); assert.equal(new Set(LANGS.map((x) => strings[x].au[k])).size, 2); } assert.match(c, /blocks\(h, snap, items, side, plays\(h\) \? pos : undefined\)/);
});
test('8. without new guides the best place of the front page is not for saying so', () => {
  const home = read('src/screens/Home.tsx'), at = (k: string) => { const i = home.indexOf(k); assert.ok(i > 0, k); return i; }; assert.ok(at('<PickButton />') < at('{guides.length ? <NewGuides list={guides} /> : null}')); assert.ok(at('!guides.length ? <NoNewGuides />') > at('<PickButton />'));
  for (const l of LANGS) assert.ok(strings[l].me.newNone.length < 70);
});
test('9. missing data has one name everywhere: SIN DATO, NO DATA', () => {
  assert.deepEqual(LANGS.map((l) => strings[l].noData), ['SIN DATO', 'NO DATA']); const flat = (x: unknown, p = ''): [string, string][] => (typeof x === 'object' && x ? Object.entries(x).flatMap(([k, v]) => flat(v, `${p}.${k}`)) : [[p, typeof x === 'function' ? String(x) : String(x)]]);
  const files = screens.filter(([f]) => !f.startsWith('data/') && f !== 'legal.ts' && f !== 'features.ts'), bad = /[Nn]o hay datos suficientes|[Nn]ot enough data|Sin dato\b|sin datos?\b|SIN DATO claro|NO clear DATA|[Mm]uestra insuficiente|[Ss]ample too small|\bNo data\b/;
  for (const [f, s] of files) assert.doesNotMatch(s.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''), bad, f);
  for (const [l, is] of [['es', /SIN DATO/], ['en', /NO DATA/]] as const) { const t = strings[l], w = t.me; for (const x of [t.draftNone, t.newHeroes('X'), t.thresholdsText, t.partsWhy, t.hiddenRole(2), w.mineNone, w.duelNone, w.laneNone('x'), w.roseWait, t.va.noUse, t.va.lowRanked('3', 'X', '1'), t.va.lowPro('0', 'X', '1'), t.ct.sum.none, t.ct.talFew(10, 3, '100', 20), t.ro.draft.off, t.pn.farmNone, t.pn.laneFew('X', 12), t.tc.draft.laneNone(12)]) assert.match(x, is, x); for (const [, x] of flat(t)) assert.ok(!(l === 'es' ? /NO DATA/ : /SIN DATO/).test(x), x); }
});
