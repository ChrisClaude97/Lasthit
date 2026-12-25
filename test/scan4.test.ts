/** What the fourth scan from three points of view found, so that it doesn't come back. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { aims } from '../src/build';
import { MIN, THIN } from '../src/config';
import { options, strong, winners } from '../src/draft/options';
import { strings } from '../src/i18n';
import { blocks, firstBig, rolesIn, viewOf, wonAt } from '../src/pick';
import { plain } from '../src/plainText';
import { against, perHero, thin, thinRate, total, why } from '../src/stats';
import type { Snapshot, StaticData } from '../src/types';

const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), { items, heroes } = facts, by = new Map(heroes.map((h) => [h.id, h])), read = (f: string) => readFileSync(f, 'utf8');
const texts = (v: unknown): string[] => (typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v)] : Array.isArray(v) ? v.flatMap(texts) : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : []);

test('a list by role has the numbers of that role: they are its own games, and changing the role changes them', () => {
  const lists = [1, 2, 3, 4, 5].map((pos) => ({ pos, l: strong(snap, pos, []) }));
  for (const { pos, l } of lists) for (const x of l) { const r = snap.heroes[x.id].rk!.pos!.find((p) => p[0] === pos)!; assert.deepEqual([x.n, x.wr], [r[1], r[2] / r[1]], by.get(x.id)!.name); assert.ok(x.n < total(snap.heroes[x.id].br)[0]); }
  lists.forEach((a, i) => lists.slice(i + 1).forEach((b) => { for (const x of a.l) { const y = b.l.find((o) => o.id === x.id); if (y) assert.notDeepEqual([x.n, x.wr], [y.n, y.wr], `${by.get(x.id)!.name} ${a.pos} ${b.pos}`); } assert.notDeepEqual(a.l.map((x) => x.id), b.l.map((x) => x.id)); }));
  for (const pos of [0, 1, 2, 3, 4, 5]) { const l = winners(snap, pos), few = l.findIndex((x) => thinRate(x.n)); assert.ok(l.every((x) => x.n >= MIN.bracket)); if (few >= 0) assert.ok(l.slice(few).every((x) => thinRate(x.n)), 'the small samples go last'); }
  assert.equal(wonAt(snap, heroes[0].id, 9), null);
  // What counts every position says so, in the title and on every card.
  for (const [l, w] of [['es', /en todas sus posiciones/i], ['en', /in all (its|their) positions/i]] as const) { const p = plain[l].pick; for (const x of [p.bestTitle, p.worstTitle, p.strong(''), p.wins('50 %'), p.everywhere('50 %', '1')]) assert.match(x, w); assert.doesNotMatch(p.strong('Medio'), w); }
  for (const f of ['src/screens/Draft.tsx', 'src/panel/Pick.tsx']) { assert.match(read(f), /\.bestTitle/, f); assert.match(read(f), /\.wins\(/, f); }
});
test('the mark of a small sample goes by the number it shows, and both say the same minimum', () => {
  let seen = 0; for (let i = 0; i + 2 < heroes.length; i += 4) for (const foes of [[heroes[i].id], [heroes[i].id, heroes[i + 1].id, heroes[i + 2].id]]) for (const r of options(snap, foes, [], 0).list) { seen++; assert.equal(thin(r), perHero(r) < THIN.draft); }
  assert.ok(seen > 100); for (const n of [999, 1000, 1031]) assert.equal(thinRate(n), n < 1000); assert.equal(THIN.draft, 1000);
});
test('the percentage against a team is a sum that adds up on the screen, for any draft', () => {
  let seen = 0;
  for (let i = 0; i + 5 < heroes.length; i++) for (const n of [1, 2, 5]) { const foes = heroes.slice(i + 1, i + 1 + n).map((h) => h.id), x = why(snap, heroes[i].id, foes), real = against(snap, heroes[i].id, foes); if (!x) { continue; } seen++;
    const t = (v: number) => Math.round(v * 1000); assert.equal(t(x.base) + t(x.foes) + t(x.cross), t(x.wr)); assert.equal(t(x.wr), t(real!.wr)); }
  assert.ok(seen > 60, String(seen));
});
test('the positions of a hero add up to its games read whole, and those are part of all its games', () => {
  for (const h of heroes) { const d = snap.heroes[h.id]; if (!d?.rk?.pos) continue; const sum = d.rk.pos.reduce((a, r) => a + r[1], 0); assert.ok(sum <= d.rk.n && d.rk.n <= total(d.br)[0], h.name); }
  const f = read('src/hero/Source.tsx'); assert.match(f, /count\.versus/); assert.match(f, /count\.line/); assert.match(read('src/hero/Overview.tsx'), /testID="pos-others"/);
});
test('there is one first big item: the summary, the goals, the farm page and the comparison take it from the same place', () => {
  let n = 0;
  for (const h of heroes) for (const { pos } of rolesIn(snap, h.id)) { const b = blocks(h, snap, items, 'ranked', pos), d = viewOf(snap, h.id, 'ranked', pos), x = firstBig(d, pos, items), aim = aims(snap, h, 'ranked', pos, [], by, items).find((a) => a.k === 'big'); if (!x) continue; n++; assert.deepEqual(b.big, x); if (aim) assert.deepEqual([aim.item, aim.at, aim.took, aim.n], [x.k, x.at, x.n, x.of]); assert.ok(x.n <= x.of && x.of >= MIN.proGames); }
  assert.ok(n > 150, String(n)); for (const f of ['src/hero/Overview.tsx', 'src/hero/Farm.tsx', 'src/screens/Compare.tsx']) assert.match(read(f), /\bb\.big|y\.big/, f);
});
test('Spanish screens don\'t say "build": only the file of Dota 2 has that name', () => {
  for (const x of texts(strings.es)) assert.doesNotMatch(x.replace(/\.builds?\b/g, '').replace(/\$\{[^}]*\}/g, ''), /\bbuilds?\b/i, x);
});
test('the live panel has one button to start, and a way out to the rest of the app', () => {
  const p = read('src/screens/Panel.tsx'), g = read('src/panel/Game.tsx'); assert.equal(p.match(/begin\(0\)/g)?.length, 1); assert.doesNotMatch(g, /begin\(0\)|label=\{g\.start\}/); assert.match(p, /testID="panel-nav"/); assert.match(p, /testID="panel-back"/);
});
test('the example guide says its buttons don\'t count, on the screen and when they are pressed, and its report sends nothing', () => {
  const f = read('src/creators/Welcome.tsx'); assert.match(f, /testID="example-note"/); assert.match(f, /example=\{x\.reported\}/); assert.match(read('src/creators/Report.tsx'), /if \(example\) return setDone\(true\);/);
  for (const l of ['es', 'en'] as const) { const x = plain[l].ex; assert.match(x.note, l === 'es' ? /ejemplo.*Nada se guarda ni se cuenta/ : /example.*Nothing is saved or counted/); assert.match(x.needs, l === 'es' ? /piden una cuenta gratis/ : /ask for a free account/); }
});
test('the summary says on top that the goals are in it', () => { for (const l of ['es', 'en'] as const) assert.match(plain[l].jump.note('X'), l === 'es' ? /objetivos de X/ : /goals as X/); assert.match(read('src/hero/Overview.tsx'), /<Jump role=\{role\}/); });
test('a comparison marks small samples in the lane and says what the pick rate is', () => { const f = read('src/screens/Compare.tsx'); assert.equal((f.match(/< SMALL/g) ?? []).length, 3); assert.match(f, /testID="pick-is"/); });
test('a big button has a short name of its own', () => {
  const src = (readdirSync('src', { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx')).map((f) => read(`src/${f}`)).join('\n');
  for (const id of ['panel-card', 'learn-card', 'my-change', 'option']) assert.match(src, new RegExp(`testID="${id}" accessibilityRole="button" (accessibilityLabel=|\\{\\.\\.\\.)`), id);
});
