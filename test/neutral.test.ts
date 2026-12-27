/** Neutral items: what the files say of each tier, what the matches say of each hero and position, and that every page and guide that names them says the truth. */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { MIN } from '../src/config';
import { readJson } from '../pipeline/files';
import { chosen, neutralsIn, packed, unlisted, tierOf } from '../pipeline/neutral';
import { pack, crafted, type More, type Parsed } from '../pipeline/parsed';
import { pile } from '../pipeline/pile';
import { emptyBuild, readNeu } from '../src/creators';
import { guideText } from '../src/creators/copy';
import { readDraft, sameDraft, type Draft } from '../src/creators/draft';
import { dataBuild } from '../src/creators/fromData';
import { WORDS } from '../src/glossary';
import { strings } from '../src/i18n';
import { CARDS } from '../src/learn';
import { craftedBy } from '../src/neutral';
import { neutralText } from '../src/neutralText';
import { blocks, rolesIn } from '../src/pick';
import type { Notes, Snapshot, StaticData } from '../src/types';
import { start } from './server';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, PLACES = readFileSync('src/hero/Jump.tsx', 'utf8').match(/PLACES = \[([^\]]*)/)?.[1].replace(/'/g, '').split(', ') ?? [];

const notes: Notes = readJson('src/data/notes.json'), snap: Snapshot = readJson('src/data/snapshot.json'), tiers = notes.neutral!.tiers, key = (t: number, i = 0) => tiers[t].items[i].k;

test('what a player crafts is read by tier: the last one of each, and the ones who kept the item from before', () => {
  assert.equal(packed(undefined), undefined); assert.equal(packed(null), ''); assert.equal(packed([{ time: 533, item_neutral: 'brick', item_neutral_enhancement: 'enhancement_brawny' }, { time: 1900, item_neutral_enhancement: 'enhancement_vital' }]), '533:brick:brawny,1900::vital');
  const [a, a2, b, c] = [key(0), key(0, 1), key(1), key(2)];
  assert.deepEqual(chosen(`500:${a}:brawny,1000:${b}:vital,2000:${c}:quickened`, tiers), [[a, 'brawny'], [b, 'vital'], [c, 'quickened'], undefined]);
  assert.deepEqual(chosen(`500:${a}:brawny,700:${a2}:vital`, tiers), [[a2, 'vital'], undefined, undefined, undefined], 'the last one of a tier counts');
  assert.deepEqual(chosen(`500:${a}:brawny,1000::vital,1900:${c}:quickened`, tiers), [[a, 'brawny'], ['', 'vital'], [c, 'quickened'], undefined], 'without an item, the one from before was kept');
  assert.deepEqual(chosen(`500:${a}:brawny,600::vital`, tiers), [[a, 'vital'], undefined, undefined, undefined], 'before the minute of the next tier it is still this one');
  assert.deepEqual(chosen('', tiers), [undefined, undefined, undefined, undefined]);
  // The log's other name for one of them, and what is left of a broken one.
  assert.deepEqual(chosen('1000:guardian_shell:vital,3100:divine_regalia:manic,3300:divine_regalia_broken:manic', tiers).map((x) => x?.[0]), [undefined, 'defiant_shell', undefined, 'divine_regalia']);
  assert.deepEqual(unlisted('1000:guardian_shell:vital,3300:divine_regalia_broken:manic,5:made_up:vital,6::vital', tierOf(tiers)), ['made_up']);
});
test('a hero in one position: every tier with its games, and no list below the minimum', () => {
  const [a, b, c] = [key(0), key(0, 1), key(1)], game = (neu: string | null, won = true) => ({ neu, won });
  const list = [...Array.from({ length: 20 }, () => game(`500:${a}:brawny,1000:${c}:vital`)), ...Array.from({ length: 11 }, (_, i) => game(`500:${b}:vital`, i < 4)), game(null)], x = neutralsIn(list, tiers, 30)!;
  assert.equal(x.n, 31, 'the game without the log is not counted'); assert.deepEqual(x.t[0], { n: 31, l: [[a, 20, 20], [b, 11, 4]], e: [['enhancement_brawny', 20], ['enhancement_vital', 11]] });
  assert.deepEqual(x.t.slice(1), [{ n: 20 }, { n: 0 }, { n: 0 }]); assert.equal(neutralsIn([game(null)], tiers, 30), undefined, 'without the log nothing is said');
  const kept = neutralsIn(Array.from({ length: 30 }, (_, i) => game(i < 10 ? `500:${a}:brawny,1000::vital` : `500:${a}:brawny,1000:${c}:vital`)), tiers, 30)!; assert.deepEqual([kept.t[1].n, kept.t[1].kept, kept.t[1].l], [30, 10, [[c, 20, 20]]]);
});
test('a match read twice counts once, and the one with the neutral items stays', () => {
  const dir = mkdtempSync(`${tmpdir()}/pile-`), more = (neu?: string) => [1, 1, 1, [], [], [], 0, {}, 0, 0, 0, 0, 0, 0, 0, 0, {}, '', ...(neu === undefined ? [] : [null, null, null, neu])] as unknown as More, match = (neu?: string): Parsed => [7, 1000, 2000, 1, 80, Array.from({ length: 10 }, (_, i) => [i + 1, 1, 1, '', '', 0, 0, 0, more(neu)] as Parsed[5][number])];
  assert.deepEqual([crafted(match()), crafted(match('')), crafted(match('500:brick:vital'))], [false, true, true]);
  for (const [first, second] of [[match('5:brick:vital'), match()], [match(), match('5:brick:vital')]]) { writeFileSync(`${dir}/7.42-2026-12-24-00.gz`, pack([first])); writeFileSync(`${dir}/7.42-2026-12-25-00.gz`, pack([second])); const got = pile('7.42', 0, dir)!; assert.equal(got.length, 1); assert.ok(crafted(got[0])); }
});
test('neutral items of every hero and position: each one of its own tier, and nothing said below the minimum', () => {
  let told = 0; const all = tiers.map((t) => new Set(t.items.map((x) => x.k))), extras = tiers.map((t) => new Set(t.extra.map((x) => x.k)));
  for (const [id, h] of Object.entries(snap.heroes)) for (const [side, by] of [['ranked', h.rk?.by], ['pro', h.by]] as const) for (const [pos, d] of Object.entries(by ?? {})) {
    const at = `${id} ${side} ${pos}`; if (!d.neu) continue; assert.equal(d.neu.t.length, tiers.length, at); assert.ok(d.neu.n <= d.n, at);
    d.neu.t.forEach((t, i) => {
      assert.equal(!!t.l, t.n >= MIN.neutral, `${at}: tier ${i + 1} with ${t.n} games`); if (!t.l) return; told++;
      assert.ok(t.l.length > 0 && t.l.every(([k, n, w]) => all[i].has(k) && n > 0 && w <= n), `${at}: tier ${i + 1}`); assert.ok(t.e!.every(([k, n]) => extras[i].has(k) && n <= t.n), `${at}: tier ${i + 1}`);
      assert.ok((t.kept ?? 0) + t.l.reduce((a, x) => a + x[1], 0) <= t.n, at);
    });
  }
  if (snap.generatedAt > Date.UTC(2026, 11, 26) / 1000) assert.ok(told > 100, String(told));
});
const facts: StaticData = readJson('src/data/static.json'), status = readJson('src/data/status.json'), screen = (p: string) => readFileSync(`src/${p}`, 'utf8');
/** A snapshot where one position has been counted, so this doesn't wait for the matches. */
const counted = (): Snapshot => { const s: Snapshot = structuredClone(snap); for (const h of Object.values(s.heroes)) for (const by of [h.by, h.rk?.by]) for (const d of Object.values(by ?? {})) d.neu = neutralsIn(Array.from({ length: 40 }, (_, i) => ({ neu: `500:${key(0, i % 4 ? 0 : 1)}:brawny,1000:${key(1)}:vital`, won: i % 2 === 0 })), tiers, MIN.neutral); return s; };

test('no tier is empty: four of them, on this patch, each item with its text in both languages', () => {
  assert.deepEqual(tiers.map((t) => [t.at / 60, t.items.length > 0, t.extra.length > 0, t.cost > 0]), [0, 15, 30, 50].map((m) => [m, true, true, true]));
  assert.equal(notes.teach!.v, status.live.latest, 'the texts are of the newest patch'); const seen = new Set<string>();
  for (const [i, t] of tiers.entries()) {
    assert.ok(t.items.length >= t.pick[0], `tier ${i + 1} has fewer items than the game offers`);
    for (const g of [...t.items, ...t.extra]) { assert.ok(g.n.es.trim() && g.n.en.trim(), g.k); assert.ok(g.d?.es.trim() && g.d.en.trim(), `${g.k} says nothing`); assert.doesNotMatch(`${g.n.es}${g.n.en}${g.d!.es}${g.d!.en}`, /undefined|NaN|%[a-z_]+%|\{[a-z:]|<[a-z/]|7\.\d\d/, g.k); }
    for (const g of t.items) { assert.ok(!seen.has(g.k), `${g.k} is in two tiers`); seen.add(g.k); }
  }
});
test('the words around them: both languages, no other patch, and the page says when a number is missing', () => {
  const flatten = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'function' ? [String((x as (...a: unknown[]) => unknown)('9', '9', '9'))] : Object.values(x as object).flatMap(flatten)), old = /7\.(?!42a?\b)\d\d|guantelete|token/i;
  const [es, en] = [flatten(neutralText.es), flatten(neutralText.en)]; assert.equal(es.length, en.length); for (const x of [...es, ...en]) assert.doesNotMatch(x, old, x);
  assert.match(neutralText.es.few('4', 30), /SIN DATO.*4 partidas.*30/); assert.match(neutralText.en.few('1', 30), /NO DATA.*1 match and 30/); assert.match(neutralText.es.soon('partidas de 7k+'), /SIN DATO/);
  for (const c of [CARDS.find((x) => x.id === 'neutral')!]) for (const lang of ['es', 'en'] as const) for (const t of tiers) assert.ok(c[lang][1].includes(mmss(t.at)), `the card doesn't have ${mmss(t.at)}`);
});
test('every hero shows them in every position, with its games or with how many are missing', () => {
  const s = counted(); let n = 0;
  for (const h of facts.heroes) for (const side of ['ranked', 'pro'] as const) for (const r of rolesIn(s, h.id, side)) {
    const b = blocks(h, s, facts.items, side, r.pos), x = craftedBy(b, tiers)!; if (!b.now?.neu) { assert.ok(b.n < MIN.neutral, `${h.name} ${side} ${r.pos}: ${b.n} games and nothing said`); continue; } n++; assert.equal(x.t.length, tiers.length); assert.deepEqual(x.t.map((t) => [t.n, !!t.l]), [[40, true], [40, true], [0, false], [0, false]]); assert.deepEqual(x.t[0].l!.map((g) => [g.k, g.n]), [[key(0), 30], [key(0, 1), 10]]);
    const mine = dataBuild(s, h, facts.items, r.pos, tiers); if (mine && mine.side === side) assert.deepEqual(mine.build.neu, [{ l: [key(0), key(0, 1)], why: '' }, { l: [key(1)], why: '' }], h.name);
  }
  assert.ok(n > 300, String(n)); assert.equal(craftedBy({ now: undefined }, tiers), null);
  const card = CARDS.find((x) => x.id === 'neutral')!; for (const lang of ['es', 'en'] as const) assert.match(card.example!({ snap: s, heroes: facts.heroes, items: facts.items, fav: [], lang, pos: strings[lang].posName, tiers })!.text, /75\s?%.*30 .*40/);
});
test('the ways to them: hero page, summary, farm, map, Learn, glossary and a creator guide', () => {
  assert.match(screen('hero/Items.tsx'), /<Neutrals hero/); assert.match(screen('hero/Overview.tsx'), /<NeutralBrief hero/); /* A position without games still says what each one does. */ assert.match(screen('hero/Teach.tsx'), /const Always = .*<NeutralBrief hero.*tab === 2 \? <><LateGame hero=\{hero\} \/><Neutrals hero/); assert.ok(PLACES.includes('neutral')); for (const p of ['hero/Farm.tsx', 'map/Goals.tsx']) assert.match(screen(p), /<NeutralWay/, p); /* On the map they are explained once, in Objectives. */ assert.doesNotMatch(screen('map/Farm.tsx'), /<NeutralWay/); assert.match(screen('map/Farm.tsx'), /onPress=\{toGoals\}/);
  for (const lang of ['es', 'en'] as const) assert.ok(WORDS[lang].some((x) => x.open === 'neutral'), lang); assert.ok(CARDS.some((x) => x.open === 'neutral'));
  assert.match(screen('creators/Write.tsx'), /<NeutralEditor/); for (const p of ['GuidePage', 'Preview', 'Welcome']) assert.match(screen(`creators/${p}.tsx`), /<NeutralView/, p);
});
test('a creator recommends them: the server keeps the order and the reason, and refuses one of another tier', async () => {
  const s = await start({ neutral: () => tiers }), a = await s.join('Creador1'), h = facts.heroes.find((x) => x.key === 'axe')!, post = (neu: unknown) => s.call('POST', '/api/guides', a.token, { hero: h.id, pos: 3, title: 'Axe y sus neutrales', body: 'Una explicación larga de verdad para que el servidor la acepte sin problemas.', build: { ...emptyBuild(), neu }, lang: 'es' });
  for (const bad of [[{ l: [key(1)], why: '' }], [{ l: ['blink'], why: '' }], [{ l: [] }, { l: [key(0)] }]]) { const r = await post(bad); assert.deepEqual([r.status, r.body.error ?? r.body.code], [422, 'neu'], JSON.stringify(r.body)); }
  const neu = [{ l: [key(0, 1), key(0)], why: 'Si vas ganando la línea' }, { l: [], why: '' }, { l: [key(2)], why: '' }], g = await post(neu); assert.equal(g.status, 200, JSON.stringify(g.body));
  const b = (await s.call('GET', `/api/guides/${g.body.id}`)).body.build; assert.deepEqual(b.neu, neu); assert.equal(b.names.neu[key(0)].es, tiers[0].items[0].n.es);
  for (const lang of ['es', 'en'] as const) { const out = guideText({ title: 'x', body: 'y', pos: 3, patch: '7.42a', videos: [], build: b }, h, strings[lang], lang, facts.items, facts.heroes, 'u', 'w'); for (const w of [neutralText[lang].mine.shown, tiers[0].items[1].n[lang], tiers[2].items[0].n[lang], 'Si vas ganando la línea']) assert.ok(out.includes(w), w); }
});
test('a draft keeps them, and one that left the patch is dropped', () => {
  const neu = [{ l: [key(0)], why: 'Porque sí ' }], d: Draft = { hero: facts.heroes[0].id, pos: 1, title: '', body: '', videos: [''], build: { ...emptyBuild(), neu }, lang: 'es', at: 5 }, all = { heroes: facts.heroes, items: facts.items, tiers };
  assert.deepEqual(readDraft(JSON.stringify(d), all), d, 'a draft with only this is kept too'); assert.ok(!sameDraft(d, { ...d, build: emptyBuild() }));
  assert.equal(readDraft(JSON.stringify({ ...d, title: 'x', build: { ...d.build, neu: [{ l: ['old_item'], why: 'x' }] } }), all)!.build.neu, undefined);
  assert.equal(readNeu('no'), undefined); assert.equal(readNeu([{ l: 5 }, null]), undefined); assert.deepEqual(readNeu([{ l: ['a_b', 'a_b', 'c_d', 'e_f', 'g_h'], why: 7 }]), [{ l: ['a_b', 'c_d', 'e_f'], why: '' }]);
});
