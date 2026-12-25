/** Third look at the site from three sides: one cut, sums that add up, the language in the address, nothing on without asking, and a page with one title. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { counts } from '../src/countText';
import { buildProblem, hasBuild } from '../src/creators';
import { dataBuild } from '../src/creators/fromData';
import { fewFrom, options } from '../src/draft/options';
import { askedIn, noLang, withLang } from '../src/language';
import { KINDS, START, started, UNASKED } from '../src/notify';
import { addUp, edges, margin, shrink, thin } from '../src/stats';
import { pts } from '../src/ui-text';
import { gamesAt, rolesIn } from '../src/pick';
import { roleBlocks } from './roles';
import type { Snapshot, StaticData, Status } from '../src/types';

const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), status: Status = readJson('src/data/status.json');
const src = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, readFileSync(`src/${f}`, 'utf8')] as const);

test('the cut on screen is the one of the numbers, and every earlier cut keeps its own count', () => {
  const now = status.log.flatMap((e) => (e.k === 'data' && e.at === snap.generatedAt ? [e] : []));
  assert.equal(now.length, 1); assert.equal(now[0].ranked, snap.sources.ranked.matches); assert.equal(now[0].pro, snap.sources.pro.matches);
  // Lists of the days before the 7,000 MMR rule counted every rank: they are never shown next to these.
  for (const e of status.log) if (e.k === 'data' && e.high) assert.ok(e.ranked < 600_000);
  // Nobody writes a number of matches by hand.
  for (const [p, s] of src) assert.ok(!/6[345][.,]\d{3}(?!\d)/.test(s.replace(/\/\*[\s\S]*?\*\//g, '')), p);
});

test('the points of a pick are a sum that adds up to what is on the screen', () => {
  const ids = facts.heroes.map((h) => h.id); let seen = 0;
  for (let i = 0; i + 4 < ids.length; i += 7) for (const [foes, mates] of [[[ids[i]], []], [[ids[i], ids[i + 1]], [ids[i + 2]]], [ids.slice(i, i + 5), []]] as [number[], number[]][]) for (const r of options(snap, foes, mates, 0).list) {
    const x = addUp(r.score, r.base, r.parts.map((p) => (p.e ? shrink(p.e) : 0))); seen++;
    assert.equal(x.base + x.parts.reduce((a, b) => a + b, 0), x.total);
    assert.equal(pts(x.total / 1000, 'es'), pts(r.score, 'es')); assert.equal(pts(x.base / 1000, 'es'), pts(r.base, 'es'));
    r.parts.forEach((p, k) => { if (!p.e) assert.equal(x.parts[k], 0); else assert.ok(Math.abs(x.parts[k] - 1000 * shrink(p.e)) < 1.51); });
  }
  assert.ok(seen > 100, String(seen));
  assert.deepEqual(addUp(0.048, 0.058, [-0.0104]), { total: 48, base: 58, parts: [-10] });
  // Any numbers, not only the ones of today: the data changes every day.
  let r = 7; const next = () => (r = (r * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 20_000; i++) {
    const base = (next() - 0.5) * 0.2, parts = Array.from({ length: 1 + Math.floor(next() * (i % 2 ? 9 : 2)) }, () => (next() < 0.2 ? 0 : (next() - 0.5) * 0.1)); if (!parts.some((p) => p !== 0)) continue;
    const total = base + parts.reduce((a, b) => a + b, 0), x = addUp(total, base, parts); assert.equal(x.base + x.parts.reduce((a, b) => a + b, 0), x.total); assert.equal(x.total + 0, Math.round(1000 * total) + 0); assert.equal(x.base + 0, Math.round(1000 * base) + 0);
    parts.forEach((p, k) => { if (p === 0) assert.equal(x.parts[k], 0); else assert.ok(Math.abs(x.parts[k] - 1000 * p) < 2.01, `${x.parts[k]} ${1000 * p}`); });
  }
  // Just under zero is zero, not minus zero.
  assert.ok(Object.is(addUp(-0.0002, 0.001, [-0.0012]).total, 0));
});

test('the games with a skill order are never more than the games read whole', () => {
  for (const h of facts.heroes) for (const { side, pos, d } of roleBlocks(snap, h.id)) if (d.skills?.length) assert.ok(d.skills[0].tot <= gamesAt(snap, h.id, side, pos), `${h.name} ${pos}: ${d.skills[0].tot}`);
});
test('a matchup is clear only outside its margin, and the minimum is still 300 games', () => {
  for (const h of facts.heroes) for (const k of ['vs', 'al'] as const) for (const e of edges(snap, h.id, k)) { assert.ok(e.n >= 300); assert.equal(e.solid, Math.abs(e.lift) > margin(e.n)); }
});

test('the language travels in the address and in nothing else of it', () => {
  assert.equal(askedIn('/h/axe?lang=en'), 'en'); assert.equal(askedIn('/draft?foes=2,3&lang=es#x'), 'es'); assert.equal(askedIn('/draft?foes=2'), null); assert.equal(askedIn('/?lang=fr'), null); assert.equal(askedIn('/?slang=en'), null);
  assert.equal(noLang('/draft?foes=2,3&lang=es&pos=1#x'), '/draft?foes=2,3&pos=1#x'); assert.equal(noLang('/h/axe?lang=en'), '/h/axe'); assert.equal(noLang('/h/axe'), '/h/axe');
  assert.equal(withLang('/h/axe', 'es'), '/h/axe?lang=es'); assert.equal(withLang('/draft?foes=2&lang=en', 'es'), '/draft?foes=2&lang=es'); assert.equal(withLang('https://playlasthit.com', 'en'), 'https://playlasthit.com?lang=en');
  for (const u of ['/', '/map?ward=1', '/h/axe/items#a']) for (const l of ['es', 'en'] as const) { assert.equal(askedIn(withLang(u, l)), l); assert.equal(noLang(withLang(u, l)), u); }
});

test('no notification is on until the person turns it on', () => {
  assert.ok(KINDS.every((k) => START[k] === false));
  // Whoever never touched them had them on without having said yes: they go off. What somebody chose stays.
  assert.deepEqual(started({ on: false, choice: UNASKED }).choice, START); assert.deepEqual(started({}).choice, START);
  assert.deepEqual(started({ on: true, choice: UNASKED }).choice, UNASKED); assert.deepEqual(started({ on: false, choice: { ...START, patch: true } }).choice, { ...START, patch: true });
});

test('every hero with numbers can fill a guide that can be published, and it is marked as data', () => {
  let n = 0;
  for (const h of facts.heroes) {
    for (const r of [0, ...rolesIn(snap, h.id).map((y) => y.pos)]) { const x = dataBuild(snap, h, facts.items, r); if (!x) continue; n++;
    assert.equal(x.build.base, true, h.name); assert.ok(hasBuild(x.build), h.name); assert.ok(x.n >= 15, h.name);
    assert.equal(buildProblem(h, x.build, facts.items), null, h.name); if (r) assert.equal(x.pos, r); }
    // A position nobody plays brings nothing, and never the build of another one.
    for (const r of [1, 2, 3, 4, 5]) if (!rolesIn(snap, h.id).some((y) => y.pos === r)) assert.equal(dataBuild(snap, h, facts.items, r), null, `${h.name} ${r}`);
  }
  assert.ok(n > 300, String(n));
});

test('texts say the same things in both languages, without a word left in English', () => {
  const walk = (a: any, b: any, at: string) => { assert.equal(typeof a, typeof b, at); if (a && typeof a === 'object') { assert.deepEqual(Object.keys(a), Object.keys(b), at); for (const k of Object.keys(a)) walk(a[k], b[k], `${at}.${k}`); } };
  walk(counts.es, counts.en, 'counts');
  // In Spanish the game calls it Torturador.
  for (const [p, s] of src) if (!/glossary/.test(p)) for (const l of s.split('\n')) for (const m of l.matchAll(/'[^']*(?:\bel|\bEl|\bdel|\bal) Tormentor[^']*'/g)) assert.fail(`${p}: ${m[0]}`);
});
test('a lower number above a higher one is explained: the small samples start under a line', () => {
  let seen = 0; const ids = facts.heroes.map((h) => h.id);
  for (let i = 0; i < ids.length; i += 5) { const { list, small } = options(snap, [ids[i]], [], 0), at = fewFrom(list); if (at < 0) { assert.ok(small || list.every((r) => !thin(r)) || !list.length || list.slice(list.findIndex(thin)).some((r) => !thin(r))); continue; } seen++; assert.ok(list.slice(0, at).every((r) => !thin(r)) && list.slice(at).every(thin)); }
  for (const f of ['src/screens/Draft.tsx', 'src/panel/Pick.tsx']) assert.match(readFileSync(f, 'utf8'), /testID=("few-from"|\{i \? 'few-from')/, f); assert.ok(seen > 0);
});
test('a page has one main title: components never make another one, and a hero card is not a title', () => {
  for (const f of ['src/art.tsx', 'src/hero/Overview.tsx', 'src/creators/BuildView.tsx']) assert.doesNotMatch(readFileSync(f, 'utf8'), /h=\{1\}/, f);
  assert.match(readFileSync('src/ui.tsx', 'utf8'), /h && \(shown \|\| h > 1\)/);
});
test('every copied link of a page says its language; the .build file for Dota 2 has none', () => {
  for (const f of ['src/creators/People.tsx', 'src/creators/GuidePage.tsx', 'src/screens/Install.tsx', 'src/screens/Invite.tsx']) for (const [, text] of readFileSync(f, 'utf8').matchAll(/<CopyButton label=\{[^}]*\} text=\{(.*?)\} \/>/g))
    assert.ok(/^withLang\(/.test(text) || /\.build`$/.test(text) || (f.endsWith('Invite.tsx') && text === 'url') || (f.endsWith('GuidePage.tsx') && text === 'text' && /<Keep g=\{g\} url=\{withLang\(url\)\}/.test(readFileSync(f, 'utf8'))), `${f}: ${text}`);
});
