import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { FEATURES } from '../src/features';
import * as growth from '../src/growth';
import { strings } from '../src/i18n';
import { cardOfDay, CARDS, DECK, TOPICS } from '../src/learn';
import { lines } from '../src/news';
import { PRO } from '../src/proNews';
import { alive, broken, checked, coming, PATCH, readClock, roshanBack, THINGS, warnings, type Thing } from '../src/timings';
import type { Entry, Notes, Snapshot, StaticData } from '../src/types';
import { heroOfTheWeek, latestWeek, weekOf } from '../src/weekly';

const now: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json');
const fresh = { roshan: [], tormentor: [] }, M = 60;
const times = (k: Thing, until: number) => { const out: number[] = []; for (let t = 0; ;) { const x = coming(fresh, t, [k])[0]; if (!x || x.at > until) return out; out.push(x.at / M); t = x.at + 0.1; } };

test('runes, camps and the Tormentor come when the rules say', () => {
  assert.deepEqual(times('water', 20 * M), [2, 4]); assert.deepEqual(times('power', 12 * M), [6, 8, 10, 12]); assert.deepEqual(times('bounty', 12 * M), [0, 4, 8, 12]);
  assert.deepEqual(times('wisdom', 21 * M), [7, 14, 21]); /* Only in the first minutes, every other one (owner, Dec 28 2026). */ assert.deepEqual(times('stack', 60 * M), [2, 4, 6, 8]); assert.deepEqual(times('tormentor', 60 * M), [15]);
  assert.deepEqual(coming({ roshan: [], tormentor: [1000] }, 1001, ['tormentor']), [{ k: 'tormentor', at: 1600 }]);
});
test('Roshan comes back one minute sooner after every death, never under five', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map((n) => roshanBack(n).map((x) => x / M)), [[8, 11], [7, 10], [6, 9], [5, 8], [5, 8], [5, 8]]);
  const m = { roshan: [1200], tormentor: [] }; assert.deepEqual(coming(m, 1201, ['roshan']), [{ k: 'roshan', at: 1680, kind: 'may' }, { k: 'roshan', at: 1860, kind: 'sure' }]);
  assert.deepEqual([alive(fresh, 'roshan', 5), alive(m, 'roshan', 1300), alive(m, 'roshan', 1700), alive(m, 'roshan', 1860)], [true, false, null, true]);
  assert.deepEqual([alive(fresh, 'tormentor', 800), alive(fresh, 'tormentor', 900), alive({ roshan: [], tormentor: [900] }, 'tormentor', 1000)], [false, true, false]);
});
test('every warning sounds once, at its moment, and a jump of the clock says nothing old', () => {
  const heard: [string, number][] = []; for (let t = 0; t < 16 * M; t += 0.4) for (const x of warnings(fresh, t, t + 0.4, 15, THINGS)) heard.push([x.k, x.at / M]);
  const of = (k: Thing) => heard.filter((x) => x[0] === k).map((x) => x[1]);
  assert.deepEqual(of('power'), [6, 8, 10, 12, 14, 16]); assert.deepEqual(of('bounty'), [4, 8, 12, 16]); assert.deepEqual(of('water'), [2, 4]); assert.deepEqual(of('wisdom'), [7, 14]); assert.deepEqual(of('tormentor'), [15]); assert.deepEqual(of('stack'), [2, 4, 6, 8]);
  assert.deepEqual(warnings(fresh, 0, 600, 15, THINGS), []); assert.deepEqual(warnings(fresh, 300, 290, 15, THINGS), []); assert.deepEqual(warnings(fresh, 344, 346, 15, ['bounty']), []);
});
test('the game clock is read however people type it', () => {
  assert.deepEqual(['12:30', '12.30', '1230', '12', ' 0:05 ', '105:07', '12:75', 'x', '', '930'].map(readClock), [750, 750, 750, 720, 5, 6307, null, null, null, 570]);
});
test('the daily job notices when real matches break the timings', () => {
  const o = (t: number, k = 'CHAT_MESSAGE_ROSHAN_KILL') => ({ t, k }), good = { obj: [o(1000), o(1000 + 8 * M), o(1000 + 15 * M)] }, bad = { obj: [o(1000), o(1000 + 6 * M)] };
  assert.deepEqual(broken([good, good, { obj: null }, bad, bad]), []); assert.equal(broken([bad, bad, bad]).length, 1); assert.match(broken([bad, bad, bad])[0], /Roshan .* 3 partidas/);
  const early = { obj: [o(880, 'CHAT_MESSAGE_MINIBOSS_KILL'), o(1300, 'CHAT_MESSAGE_MINIBOSS_KILL')] }; assert.equal(broken([early, early, early]).length, 2);
  assert.deepEqual(checked([good, good, { obj: null }, bad]), { roshan: 5, tormentor: 0, odd: 1 }); assert.deepEqual(checked([early, good]), { roshan: 2, tormentor: 1, odd: 1 });
});
test('hero of the week: the biggest proven rise of the last seven days at 7k or more, a new one each week, never repeated on a patch', () => {
  // Wins of a thousand games, a day before and a day now.
  const wins: Record<number, [number, number]> = { 1: [500, 540], 2: [530, 555], 3: [500, 501], 4: [540, 500] }, day = (i: number) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
  const world = (n: number, patch = '9.2') => ({ patch: { id: '9.2' }, heroes: { 1: {}, 2: {}, 3: {}, 4: {} }, history: Array.from({ length: n }, (_, i) => ({ day: day(i), patch, h: Object.fromEntries(Object.entries(wins).map(([id, w]) => [id, [1000, w[i < n - 7 ? 0 : 1]]])) })) }) as unknown as Snapshot, s = world(20);
  const at = Date.UTC(2026, 11, 23) / 1000, a = heroOfTheWeek(s, [], at)!; assert.deepEqual([a.hero, a.a, a.b, a.from, a.cut, a.id], [1, [13000, 6500], [7000, 3780], day(0), day(13), '9.2'], 'the days before and the last seven, never added');
  assert.equal(heroOfTheWeek(s, [a], at + 3 * 86400), null, 'Saturday of the same week'); const b = heroOfTheWeek(s, [a], Date.UTC(2026, 11, 28) / 1000)!; assert.equal(b.hero, 2);
  assert.equal(heroOfTheWeek(s, [b, a], at + 14 * 86400), null, 'the others did not rise enough'); assert.equal(latestWeek([b, a])!.hero, 2);
  assert.equal(heroOfTheWeek(world(13), [], at), null, 'less than two weeks of data say nothing'); assert.equal(heroOfTheWeek(world(20, '9.1'), [], at), null, 'days of another patch never count');
  const { cut: _, ...old } = a; assert.equal(latestWeek([old]), null, 'the ones made before, with games of any medal, are not shown again');
  assert.equal(weekOf(Date.UTC(2026, 11, 27, 23) / 1000) + 1, weekOf(Date.UTC(2026, 11, 28) / 1000), 'weeks start on Monday');
});
test('learning cards: both languages, only this patch, and every example has its games', () => {
  assert.equal(new Set(CARDS.map((x) => x.id)).size, CARDS.length); assert.ok(TOPICS.every((k) => CARDS.filter((x) => x.topic === k).length >= 2)); assert.ok(CARDS.includes(cardOfDay(Date.now())));
  for (const c of CARDS) for (const lang of ['es', 'en'] as const) {
    assert.ok(c[lang][0].length <= 34 && c[lang][1].length >= 60 && c[lang][1].length <= 230, `${c.id} ${lang}: ${c[lang][1].length}`);
    const x = c.example?.({ snap: now, heroes: facts.heroes, items: facts.items, fav: [], lang, pos: strings[lang].posName, tiers: notes.neutral!.tiers, notes }); if (!c.example) continue;
    // Neutral items are read since December 25, 2026: until a position has enough games its card has no example, and says nothing else.
    if (c.id === 'neutral' && !Object.values(now.heroes).some((h) => [h.by, h.rk?.by].some((by) => Object.values(by ?? {}).some((d) => d.neu?.t[0].l)))) { assert.equal(x, null); continue; }
    assert.ok(x, `${c.id} has no example`); assert.match(x!.text, /\d/); assert.ok(x!.text.includes(c.id === 'runes' ? PATCH : now.patch.id) && !/7\.41|NaN|undefined/.test(x!.text), x!.text);
  }
  assert.ok(CARDS.every((c) => c.es[1] !== c.en[1]));
});
test('what is new: only patches, the big changes of the app and professional Dota with its source, newest first', () => {
  const log: Entry[] = [{ at: 1000 + 86400 * 2, k: 'data', id: '9.1', pro: 5, ranked: 1000, checks: 1 }, { at: 500 + 86400, k: 'patch', id: '9.1', first: 0 }, { at: 400 + 86400, k: 'fail', what: 'secret reason' }, { at: 200, k: 'week', id: '9.1', from: '9.0', hero: 3, a: [1, 1], b: [1, 1] }], big = FEATURES.filter((f) => f.big);
  for (const lang of ['es', 'en'] as const) {
    const full = lines(log, strings[lang], lang, true), some = lines(log, strings[lang], lang, false); assert.equal(full.length, 1 + big.length + PRO.length); assert.equal(some.length, 1 + big.filter((f) => !f.server).length + PRO.length);
    assert.ok(full.every((x, i) => !i || full[i - 1].at >= x.at)); assert.ok(!full.some((x) => /1[.,]000|secret/.test(x.text))); assert.ok(full.filter((x) => x.kind === 'pro').every((x) => /^https:\/\//.test(x.link!.url) && x.link!.from));
  }
  assert.ok(big.length >= 4 && big.length < 12); assert.ok(FEATURES.every((f) => /^\d{4}-\d\d-\d\d$/.test(f.day) && f.es !== f.en)); assert.ok(PRO.every((p) => p.es !== p.en && Date.parse(p.day) < Date.now()));
});
test('the new texts exist in both languages', () => {
  const flat = (x: unknown, p = ''): string[] => (typeof x === 'object' && x ? Object.entries(x).flatMap(([k, v]) => flat(v, `${p}.${k}`)) : [p]); assert.deepEqual(flat(growth.es), flat(growth.en));
});
