/** Tips by how the player is doing: their numbers read from the screen, the three states, the lines of each kind and how many come out (owner, Dec 28 2026: "3 a 5 tips cada 10 minutos"). */
import { zoneText } from '../src/zone/text';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { png } from '../pipeline/png';
import { planOf, type Plan } from '../src/coach/coach';
import { mainRole, opens, variantsOf } from '../src/pick';
import { seats } from '../src/plan';
import type { Pic } from '../src/scan/see';
import { standOf } from '../src/stand';
import { GOLD, SCORE, settle, STATS, statsIn, unsure } from '../src/tips/figures';
import { EARLY, formOf, FORMS, LEAST, MARKS, NONE, points, usual, type FormData, type Stats } from '../src/tips/form';
import { backCost, left } from '../src/tips/plays';
import { KINDS, SWITCHES, TIPS } from '../src/tips/set';
import { tipText } from '../src/tips/text';
import { fresh, HOLD, MOST, QUICK, step, STRETCH, type Scene, type Tip } from '../src/tips/tips';
import type { Hero, Snapshot, StaticData } from '../src/types';

const HERE = import.meta.dirname, stat: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), notes = readJson('src/data/notes.json'), form: FormData = readJson('src/data/form.json'), parts = notes.parts, items = stat.items, heroes = new Map(stat.heroes.map((h) => [h.id, h])), hero = (k: string) => stat.heroes.find((h) => h.key === k)!;
const S = (x: Partial<Stats>): Stats => ({ ...NONE, ...x });

test('the numbers of real screens are read right or not at all: kills, deaths, assists, last hits, score and gold', () => {
  const p = png(readFileSync(`${HERE}/figures/ten.png`)), cut = (n: number, x: number, w: number, h: number): Pic => { const data = new Uint8ClampedArray(w * h * 4); for (let r = 0; r < h; r++) data.set(p.data.subarray(((n * 48 + r) * p.w + x) * 4, ((n * 48 + r) * p.w + x + w) * 4), r * w * 4); return { w, h, data }; };
  const real = [[8, 0, 3, 240, 7, 12, 27, 2530], [12, 1, 2, 80, 15, 17, 21, 1913], [1, 0, 2, 93, 5, 8, 11, 540], [5, 0, 5, 82, 8, 16, 13, 826], [1, 2, 2, 178, 5, 16, 17, 1939], [5, 0, 2, 66, 15, 14, 9, 64], [0, 0, 0, 5, 1, 1, 1, 92], [0, 0, 0, 0, 0, 0, 0, 59], [5, 0, 1, 67, 13, 4, 17, 879], [8, 2, 0, 115, 9, 23, 14, 704]]; let known = 0;
  for (const [n, r] of real.entries()) { const x = statsIn(cut(n, 0, STATS.w, STATS.h), cut(n, 200, SCORE.w, SCORE.h), cut(n, 400, GOLD.w, GOLD.h), false); for (const [i, k] of (['k', 'd', 'a', 'lh', 'dn', 'us', 'them', 'gold'] as const).entries()) { if (x[k] !== null) { known++; assert.equal(x[k], r[i], `row ${n}, ${k}`); } } const y = statsIn(null, cut(n, 200, SCORE.w, SCORE.h), null, true); if (x.us !== null) assert.deepEqual([y.us, y.them], [x.them, x.us], 'the other team'); }
  assert.ok(known >= 72, `${known} of 80`); const dark = (w: number, h: number): Pic => ({ w, h, data: new Uint8ClampedArray(w * h * 4) }); assert.deepEqual(statsIn(dark(STATS.w, STATS.h), dark(SCORE.w, SCORE.h), dark(GOLD.w, GOLD.h), false), NONE); assert.deepEqual(statsIn(null, null, null, false), NONE);
  // Nobody knows which side they are on: no score.
  assert.equal(statsIn(null, cut(0, 200, SCORE.w, SCORE.h), null, null).us, null);
});
test('a number counts when two looks agree, never goes down for one odd look, and is forgotten when it is not in sight', () => {
  let s = unsure(); const a = S({ k: 1, d: 2, a: 3, lh: 40, dn: 2, us: 5, them: 6, gold: 700 }); s = settle(s, a); assert.deepEqual(s.ok, NONE); s = settle(s, { ...a, gold: 760, lh: 42 }); assert.deepEqual(s.ok, { ...a, gold: 760, lh: 42 });
  s = settle(s, { ...a, d: 9 }); assert.equal(s.ok.d, 2); s = settle(s, a); assert.equal(s.ok.d, 2); for (let i = 0; i < 2; i++) s = settle(s, { ...a, d: 1 }); assert.equal(s.ok.d, 2, 'deaths never go down'); s = settle(s, NONE); assert.deepEqual(s.ok, NONE);
});
test('well, even and badly come from their deaths, last hits and the score, against the usual of the role; without their deaths nothing is said', () => {
  const pos = 1, hits = [28, 62, 104, 150, 200, 250], ask = (x: Partial<Stats>, level: number | null = 1) => ({ stats: S(x), pos, data: form, hits, level }), at = 900;
  assert.equal(formOf(ask({ d: 6, lh: 60, us: 5, them: 14 }), at), 'badly'); assert.equal(formOf(ask({ d: 0, lh: 125, us: 14, them: 5 }), at), 'well'); assert.equal(formOf(ask({ d: 2, lh: 104, us: 8, them: 8 }), at), 'even');
  assert.equal(formOf(ask({ lh: 20, us: 1, them: 20 }), at), null); assert.equal(formOf(ask({ d: 6, lh: 20 }), EARLY - 1), null); assert.equal(formOf({ ...ask({ d: 6 }), data: null }, at), null);
  // A person of a low medal isn't doing badly for having fewer last hits than somebody of 7k, and without a medal they don't count against.
  assert.equal(formOf(ask({ d: 2, lh: 60, us: 8, them: 8 }, 0.55), at), 'even'); assert.equal(formOf(ask({ d: 2, lh: 55, us: 8, them: 8 }, null), at), 'even'); assert.equal(formOf(ask({ d: 2, lh: 55, us: 8, them: 8 }, 1), at), 'badly');
  assert.equal(usual([10, 20, 30, 40, 50, 60], 450), 15); assert.equal(usual([10, 20, 30, 40, 50, 60], 2100), 70); assert.equal(points(3, 3, null, 0), 0);
});
test('what the matches say of each state: enough of them, all of this patch, and whoever does badly wins less than whoever does well', () => {
  assert.equal(form.patch, snap.patch.id); assert.ok(form.n > 10_000); assert.ok((form.to - form.from) / 86400 <= 31); for (const p of [1, 2, 3, 4, 5]) assert.equal(form.dead[p].length, MARKS.length);
  for (let i = 1; i < MARKS.length; i++) { const w = FORMS.map((f) => { const [n, k] = form.won[f][i]; assert.ok(n > 1000); return k / n; }); assert.ok(w[0] < 0.4 && w[1] > 0.4 && w[1] < 0.6 && w[2] > 0.6, w.join()); }
  let n = 0; for (const [k, x] of Object.entries(form.next)) { assert.ok(heroes.has(Number(k.split(':')[0]))); for (const l of [x.badly, x.well]) for (const y of (l ?? []).flat()) { n++; assert.ok(items[y.k], y.k); assert.ok(y.n >= LEAST && y.took <= y.n && y.took > 0, `${k} ${y.k}`); if (y.more) assert.ok(y.took / y.n > y.rest!, `${k} ${y.k}`); } } assert.ok(n > 1000);
});

const plan = (me: Hero, pos: number, foes: number[]): Plan => planOf({ snap, hero: me, pos, us: seats(snap, [me.id], { [me.id]: pos }), them: seats(snap, foes), heroes, items, purposes: stat.purposes, tiers: notes.neutral?.tiers }), words = (w: readonly (string | { es: string; en: string })[], l: 'es' | 'en') => w.map((x) => (typeof x === 'string' ? x : x[l])).join('');
/** Five enemies for each hero, always the same ones, and never the hero itself. */
const five = (h: Hero, i: number) => { const l = stat.heroes.filter((x) => x.id !== h.id); return [0, 1, 2, 3, 4].map((k) => l[(i * 7 + k * 23) % l.length].id).filter((x, j, a) => a.indexOf(x) === j); };
type Out = Tip & { at: number; form: string | null };
/** A whole match of `to` seconds. `how` says the player's numbers of that second. */
function match(me: Hero, pos: number, foes: number[], how: ((t: number, p: Plan) => Stats) | null, to = 2700, x: Partial<Scene> = {}): Out[] {
  const p = plan(me, pos, foes), a = standOf(notes, me, 'es', snap.patch.id), b = standOf(notes, me, 'en', snap.patch.id), stand = a && b ? { kind: a.kind, why: [words(a.words, 'es'), words(b.words, 'en')] as [string, string] } : null, base: Scene = { me, pos, foes: foes.map((f) => heroes.get(f)!), items: [], taps: [], goods: items, parts, data: variantsOf(snap, me.id, opens(snap, me.id), pos), off: TIPS.off, level: 1, plan: p, form, match: { roshan: [], tormentor: [], taps: [] }, stand, ...x };
  let r = fresh(); const out: Out[] = []; for (let t = -60; t < to; t++) { const was = r.last; r = step(r, { ...base, stats: how ? how(t, p) : null }, t); if (r.last !== was && r.now) out.push({ ...r.now, form: r.form }); } return out;
}
const mean = (pos: number, t: number) => usual(form.dead[pos], Math.max(0, t)) ?? 0, hit = (p: Plan, t: number) => (p.hits ? usual(p.hits.at, Math.max(0, t)) ?? 0 : 0);
const WAYS: Record<string, (pos: number) => (t: number, p: Plan) => Stats> = {
  badly: (pos) => (t, p) => S({ k: 0, d: Math.round(mean(pos, t) * 1.7 + t / 500), a: 1, lh: Math.round(hit(p, t) * 0.5), dn: 0, us: Math.floor(t / 150), them: Math.floor(t / 70), gold: 300 }),
  even: (pos) => (t, p) => S({ k: 2, d: Math.round(mean(pos, t)), a: 3, lh: Math.round(hit(p, t)), dn: 0, us: Math.floor(Math.max(0, t) / 100), them: Math.floor(Math.max(0, t) / 100), gold: 700 }),
  well: () => (t, p) => S({ k: 6, d: 0, a: 6, lh: Math.round(hit(p, t) * 1.2), dn: 0, us: Math.floor(Math.max(0, t) / 70), them: Math.floor(Math.max(0, t) / 150), gold: 900 }),
};
const some = stat.heroes.filter((_, i) => i % 6 === 0).flatMap((h, i) => Object.keys(WAYS).map((w) => { const pos = mainRole(snap, h.id, opens(snap, h.id)); return { h, w, pos, l: match(h, pos, five(h, i), WAYS[w](pos)) }; }));

test('3 to 5 tips in every ten minutes, never more than 5 in any stretch of ten, never two within 30 seconds', () => {
  assert.deepEqual([MOST, STRETCH, QUICK], [5, 600, 30]); let n = 0;
  for (const { h, w, l } of some) { for (let a = 0; a + 600 <= 2700; a += 600) { const k = l.filter((x) => x.at >= a && x.at < a + 600).length; n++; assert.ok(k >= 3 && k <= 5, `${h.key} ${w}, from ${a / 60}:00: ${k}`); } for (const [i, x] of l.entries()) { if (i) assert.ok(x.at - l[i - 1].at >= QUICK); assert.ok(l.filter((y) => y.at >= x.at && y.at < x.at + STRETCH).length <= MOST, `${h.key} ${w} from ${x.at}`); } }
  assert.ok(n > 200, String(n));
  // Without their numbers in sight it goes on, with what doesn't need them.
  for (const [i, h] of stat.heroes.filter((_, j) => j % 16 === 0).entries()) { const pos = mainRole(snap, h.id, opens(snap, h.id)), l = match(h, pos, five(h, i), null); for (let a = 0; a + 600 <= 2700; a += 600) { const k = l.filter((x) => x.at >= a && x.at < a + 600).length; assert.ok(k >= 3 && k <= 5, `${h.key} from ${a / 60}:00: ${k}`); } }
});
test('the tip follows how they are doing: recovery only behind, closing only ahead, and the same hero hears other things', () => {
  for (const { h, w, l } of some) { const has = (k: string) => l.some((x) => x.kind === k); assert.equal(has('recover'), w === 'badly', `${h.key} ${w}`); assert.equal(has('close'), w === 'well', `${h.key} ${w}`); }
  for (const h of new Set(some.map((x) => x.h))) { const [a, b, c] = Object.keys(WAYS).map((w) => new Set(some.find((x) => x.h === h && x.w === w)!.l.filter((x) => x.at >= 600).map((x) => x.line[0]))), same = (p: Set<string>, q: Set<string>) => [...p].filter((x) => q.has(x)).length / Math.min(p.size, q.size); assert.ok(same(a, c) <= 0.5 && same(a, b) <= 0.65, `${h.key}: ${same(a, c).toFixed(2)} ${same(a, b).toFixed(2)}`); }
  // One odd look of the screen doesn't change the state: it has to hold.
  const h = hero('sven'), odd = match(h, 1, five(h, 2), (t, p) => (t % 60 < HOLD - 5 && t > 300 ? WAYS.badly(1) : WAYS.even(1))(t, p)); assert.ok(!odd.some((x) => x.kind === 'recover'));
});
test('without their numbers nothing is said about how they are doing, and a player whose numbers go out of sight stops hearing it', () => {
  for (const [i, h] of stat.heroes.filter((_, j) => j % 10 === 0).entries()) { const pos = mainRole(snap, h.id, opens(snap, h.id)); for (const x of match(h, pos, five(h, i), null)) { assert.ok(!['recover', 'close'].includes(x.kind)); assert.doesNotMatch(x.line.join(' '), /Vas |Van |Llevas |Tienes |Te faltan |Cayeron |vas atrás|You're (behind|ahead)|You have |You need |fell:/, x.line[0]); } }
  const h = hero('sven'), l = match(h, 1, five(h, 2), (t, p) => (t < 1200 ? WAYS.badly(1)(t, p) : NONE)); assert.ok(l.some((x) => x.kind === 'recover' && x.at < 1200)); assert.ok(!l.some((x) => x.at > 1270 && ['recover', 'close'].includes(x.kind)));
});
/** The names of the items and of the talents stay as Dota writes them (Sentry Ward): the words of the line are what is looked at. */
const goodsOut = (y0: string, y = y0.replace(/"[^"]*"/g, 'Talento')) => Object.values(items).map((x) => x.en).filter((n) => / /.test(n)).reduce((a, n) => a.replaceAll(n, 'Objeto'), y);
test('every line is short, in both languages with the same numbers, has its reason, and claims nothing nobody can see', () => {
  const names = stat.heroes.flatMap((h) => h.ab).flatMap((a) => [a.es, a.en]).filter((x) => /[!—–]/.test(x)), plain = (x: string) => names.reduce((a, n) => a.replaceAll(n, 'Skill'), x), nums = (x: string) => [...x.matchAll(/\d+(?:[.,:]\d+)*/g)].map((m) => m[0].replace(/[.,](\d{3})\b/g, '$1').replace(',', '.')).sort(), all = new Map(some.flatMap((x) => x.l).map((x) => [x.line[0], x])); let long = 0;
  for (const x of all.values()) for (const [i, y] of x.line.entries()) {
    long = Math.max(long, y.length); assert.ok(y.length <= 100, `${y.length}: ${y}`); assert.ok(x.why[i].length > 15, y); assert.doesNotMatch(plain(`${y} ${x.why[i]}`), /undefined|NaN|null|Infinity|\{|—|–|!|\s{2}|\s[,.:]/, y); assert.deepEqual(nums(x.line[0]), nums(x.line[1]), x.line.join(' / ')); assert.ok(y.length > 20);
    assert.doesNotMatch(y, /está en (el|la) (río|jungla|foso)|viene (hacia|por)|tiene listo|ya tiene|su oro es|en recarga|is (at|in) the (jungle|river|pit)|is coming|has .* ready|\bon cooldown/i, y); if (!i) assert.doesNotMatch(goodsOut(y), /\b(carry|creeps?|wards?|tier|stun|slow|dispelear|MMR|build)\b/i, y);
  }
  // A share always says out of how many games in its reason.
  for (const x of all.values()) if (/\d ?%/.test(x.line[0])) assert.match(x.why[0], /[\d.]+ (de [\d.]+ (partidas|jugadores)|partidas)|\([\d.]+ partidas|De [\d.]+ partidas/, `${x.line[0]} / ${x.why[0]}`);
  assert.ok(all.size > 300, String(all.size));
});
test('buying: what is missing counts the pieces they already have, and the buyback counts what is in sight', () => {
  const k = 'black_king_bar', c = items[k].c; assert.equal(left(k, [], items, parts), c); assert.equal(left(k, ['ogre_axe'], items, parts), c - parts.ogre_axe.c); assert.equal(left(k, [k], items, parts), 0); assert.equal(left('manta', ['yasha'], items, parts), items.manta.c - items.yasha.c); assert.equal(left(k, ['ogre_axe'], items), null, 'a price nobody knows: nothing is said'); for (const x of Object.keys(items)) assert.equal(left(x, [], items, parts), items[x].c, x); assert.equal(backCost([], 0, items), 200); assert.equal(backCost(['radiance'], 1300, items), 200 + Math.floor((1300 + items.radiance.c) / 13));
  // Behind and far from the item, Monkey King hears what 7k and pros in that state do, with how many of them.
  const mk = hero('monkey_king'), foes = ['axe', 'lion', 'sniper', 'viper', 'lich'].map((x) => hero(x).id), l = [1, 2].map((pos) => match(mk, pos, foes, WAYS.badly(pos), 2100).filter((x) => x.kind === 'item')); for (const x of l.flat().filter((y) => /^(swap|stay):/.test(y.id))) assert.match(x.why[0], /[\d.]+ de [\d.]+ jugadores de Monkey King de 7k o más y pro que iban mal/); assert.ok(l.flat().some((x) => /^(swap|stay):/.test(x.id)));
});
test('the seven kinds and the reminders are on from the start, the missing notice is not, and each has its name, note and word in both languages', () => {
  assert.deepEqual(TIPS.off, ['map']); for (const w of [tipText.es, tipText.en]) for (const k of KINDS) assert.ok(w.words[k]); for (const z of [zoneText.es, zoneText.en]) for (const k of SWITCHES) for (const x of z.sw[k]) assert.ok(x); assert.match(zoneText.es.adviceNote, /De 3 a 5 cada 10 minutos/); assert.match(zoneText.en.adviceNote, /3 to 5 every 10 minutes/);
});
