/** What the Shard and the Scepter do on each hero, what every skill does, and the items, neutral items, runes and prizes: Valve's words for today's patch, in both languages, for the 128 heroes. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AGHS, emptyBuild, readAghs } from '../src/creators';
import { guideText } from '../src/creators/copy';
import { EXAMPLE, exampleGuide } from '../src/creators/example';
import { MIN } from '../src/config';
import notesJson from '../src/data/notes.json';
import snapJson from '../src/data/snapshot.json';
import factsJson from '../src/data/static.json';
import { WORDS } from '../src/glossary';
import { BUYBACK_COST, goalText } from '../src/goals';
import { findGoods, goods, made } from '../src/goods';
import { adds } from '../src/addText';
import { facts as fact } from '../src/factText';
import { strings } from '../src/i18n';
import { rolesIn, viewOf } from '../src/pick';
import { skillsOf } from '../src/stats';
import { aghsVs, bought, skillOf, teachOf, UPS } from '../src/teach';
import type { Notes, NumberRow, Say, Snapshot, StaticData, Upgrade } from '../src/types';
import { guide, ids, start } from './server';

const facts = factsJson as unknown as StaticData, notes = notesJson as unknown as Notes, snap = snapJson as unknown as Snapshot, { heroes, items } = facts, hero = (n: string) => heroes.find((h) => h.name === n)!, T = notes.teach!;
/** A text ready to read: nothing left of the file's own marks, and not empty. */
const clean = (d: Say | undefined, id: string, least = 12) => { assert.ok(d, `${id}: no text`); for (const l of ['es', 'en'] as const) { assert.ok(d[l].trim().length >= least, `${id} ${l}: "${d[l]}"`); assert.doesNotMatch(d[l], /%\w+%|<\/?\w+|\{[a-z]:|undefined|NaN|DOTA_|\\n/, `${id} ${l}: ${d[l]}`); } };
const rows = (x: NumberRow[] | undefined, id: string) => { for (const r of x ?? []) { assert.ok(r[0] && r[1] && /\d/.test(r[2]), `${id}: ${r}`); assert.doesNotMatch(r.join(' '), /undefined|NaN|_/, id); } };

test('the 128 heroes say what their Shard and their Scepter do, in the patch of today and in both languages', () => {
  assert.equal(heroes.length, 128); assert.equal(T.v, facts.patch, 'the text is of another letter of the patch'); assert.equal(T.v.replace(/[a-z]+$/, ''), snap.patch.latest.replace(/[a-z]+$/, ''));
  const whole = { shard: 0, scepter: 0 };
  for (const h of heroes) {
    const x = teachOf(notes, h, snap.patch.latest); assert.ok(x, `${h.name}: no text at all`);
    for (const [up] of UPS) {
      const l: Upgrade[] = x.up[up]; if (l.length) whole[up]++;
      for (const u of l) { const id = `${h.name} ${up} ${u.c}`; clean(u.d, id); rows(u.x, id); const s = skillOf(h, u.c); assert.ok(s || (u.n?.es && u.n.en), `${id}: which skill?`); assert.notEqual(u.d.es, u.d.en, `${id}: the Spanish is in English`); }
    }
  }
  // Every hero has both today. If Valve leaves one without, the page says so ("no mejora"), the build tells the owner, and this number is the one to change.
  assert.deepEqual(whole, { shard: 128, scepter: 128 });
  const page = readFileSync('src/hero/Teach.tsx', 'utf8'); assert.match(page, /!list\.length \? <Tx>\{w\.noUp\(/); assert.match(readFileSync('pipeline/teach.ts', 'utf8'), /Valve no tiene texto de su/);
  for (const l of ['es', 'en'] as const) assert.match(fact[l].noUp('X', 'Y'), /X[^]*Y|Y[^]*X/);
  // Text of another patch is never shown as today's.
  assert.equal(teachOf({ ...notes, teach: { ...T, v: '7.41e' } }, hero('Axe'), snap.patch.latest), null);
});
test('Axe, Abaddon and Invoker: the upgrade of today, not the one of a patch before', () => {
  const up = (n: string, k: 'shard' | 'scepter') => T.h[hero(n).id].up[k], text = (n: string, k: 'shard' | 'scepter') => JSON.stringify(up(n, k));
  assert.match(text('Axe', 'shard'), /Berserker's Call applies Battle Hunger/); assert.match(text('Axe', 'scepter'), /Counter Helix no longer has a cooldown/); assert.deepEqual(up('Axe', 'scepter')[0].x!.find((r) => r[0] === 'Cooldown')!.slice(2), ['0 s', '0.3 s'], 'what it was and what it is');
  assert.match(text('Abaddon', 'shard'), /abaddon_aphotic_shield.*75% of absorbed damage is dealt/); assert.match(text('Abaddon', 'scepter'), /Mist Coil/);
  for (const k of ['shard', 'scepter'] as const) assert.deepEqual([...new Set(up('Invoker', k).map((u) => u.pick))], [1, 2, 3], 'Invoker chooses one of three');
});
test('each upgrade carries the games of its position: how many buy it, when and how many win, never mixed', () => {
  let yes = 0, differ = 0;
  for (const h of heroes) {
    const seen: number[] = [];
    for (const { pos, n } of rolesIn(snap, h.id)) for (const [up, key] of UPS) {
      const b = bought({ now: viewOf(snap, h.id, 'ranked', pos) }, key), id = `${h.name} ${pos} ${up}`; if (b.kind !== 'yes') continue; yes++;
      assert.ok(b.n <= n && b.k <= b.n && b.w <= b.k && b.at > 300, `${id}: ${JSON.stringify(b)}`); if (up === 'shard') seen.push(b.k / b.n);
      const v = aghsVs(snap, h.id, 'ranked', pos, up); assert.ok(['same', 'rare', 'few', 'soon'].includes(v.why), id); for (const x of v.l) assert.ok(x.w[1] >= MIN.item && x.w[2] <= x.w[1], id);
    }
    if (seen.length > 1 && Math.max(...seen) - Math.min(...seen) > 0.1) differ++;
  }
  assert.ok(yes > 250, String(yes)); assert.ok(differ > 40, `${differ} heroes buy the Shard clearly more in one position than in another`);
  const ax = [3, 4].map((p) => bought({ now: viewOf(snap, hero('Axe').id, 'ranked', p) }, 'aghanims_shard')); assert.equal(ax[0].kind, 'yes'); assert.notEqual(...(ax.map((x) => ('n' in x ? x.n : 0)) as [number, number]));
});
test('every skill of the 128 says what it does with its numbers, Invoker with his ten spells, and each hero its innate and its level 1', () => {
  let words = 0;
  for (const h of heroes) {
    const x = T.h[h.id]; for (const a of skillsOf(h)) { const s = x.s[a.code]; clean(s?.d, `${h.name}: ${a.en}`); rows(s.x, a.code); words++; }
    const own = x.innate.filter((c) => x.s[c]?.d); assert.ok(own.length, `${h.name}: no innate`); for (const c of own) clean(x.s[c].d, `${h.name} innate ${c}`);
    const b = x.base; for (const v of [b.hp, b.mana, ...b.dmg, b.armor, b.magic, b.move, b.range, b.rate, b.day, b.night]) assert.ok(Number.isFinite(v), `${h.name}: ${JSON.stringify(b)}`); assert.ok(b.hp >= 200 && b.hp < 900 && b.mana >= 0 && b.move > 250 && b.move < 350 && b.dmg[1] >= b.dmg[0], `${h.name}: ${JSON.stringify(b)}`);
  }
  assert.ok(words > 510, String(words)); assert.equal(skillsOf(hero('Invoker')).length, 14); const a = T.h[hero('Axe').id].base; assert.deepEqual([a.hp, a.mana, a.move], [700, 291, 315]);
});
test('every item says its price, what it does and its pieces, and the pieces add up to the price', () => {
  const all = goods(items, notes), by = new Map(all.map((x) => [x.k, x])); assert.equal(by.size, all.length, 'two items with the same key'); assert.ok(all.length > 230, String(all.length)); let whole = 0;
  for (const x of all) {
    assert.ok(x.n.es && x.n.en, x.k); assert.ok(x.d || x.g || x.kind === 'part', `${x.k}: no text`); if (x.d) clean(x.d, x.k, 6); if (x.g) clean(x.g, x.k, 4);
    if (x.kind === 'up') { whole++; const m = made(x, by, notes); assert.ok(m.recipe >= 0, `${x.k}: its pieces cost more than it`); assert.ok(m.l.every((p) => (p.c > 0 || p.k === 'ward_observer') && p.n.es !== p.k), `${x.k}: ${JSON.stringify(m.l)}`); }
  }
  assert.ok(whole > 90, String(whole)); assert.deepEqual(notes.neutral!.tiers.map((t) => t.at / 60), [0, 15, 30, 50], 'Valve has four tiers in this patch'); for (const t of notes.neutral!.tiers) assert.ok(t.items.length > 3 && t.extra.length > 3 && t.cost > 0);
  const find = (q: string) => findGoods(q, all); assert.equal(find('blink').list[0].k, 'blink'); assert.equal(find('bkb').list[0].k, 'black_king_bar'); assert.equal(find('traslacion').list[0].k, 'blink');
});
test('objectives: what each one gives, when it comes back, and what a buyback costs', () => {
  assert.deepEqual(Object.keys(notes.world!.runes).length, 10); for (const [k, x] of [...Object.entries(notes.world!.runes), ...Object.entries(notes.world!.drops)]) clean(x.d, k, 6);
  assert.equal(BUYBACK_COST(0), 200); assert.equal(BUYBACK_COST(13000), 1200);
  for (const l of ['es', 'en'] as const) { const s = JSON.stringify(goalText[l], (_, v) => (typeof v === 'function' ? String(v) : v)); for (const w of ['Roshan', '125', l === 'es' ? '8 minutos' : '8 minutes', l === 'es' ? '25 segundos' : '25 seconds']) assert.ok(s.includes(w), `${l}: ${w}`); }
  for (const l of ['es', 'en'] as const) { const said = WORDS[l].map((w) => `${w.said} ${w.ours}`).join(' ').toLowerCase(); for (const w of ['roshan', 'aegis', 'facet', 'innate', 'neutral', 'aghanim', 'shard', 'scepter', 'buyback', 'glyph', 'bkb']) assert.ok(said.includes(w), `${l}: ${w} is not in the glossary`); }
  assert.deepEqual(WORDS.es.length, WORDS.en.length);
});
test('a creator can say when to buy each upgrade and why: it is checked, kept and shown again', async () => {
  const s = await start(), a = await s.join('Creador1'), aghs = { shard: { buy: 'yes', why: 'Con él la entrada pega más.' }, scepter: { buy: 'no', why: '' } } as const, post = (x: unknown) => s.call('POST', '/api/guides', a.token, guide({ build: { ...emptyBuild(), aghs: x } }));
  const g = await post(aghs); assert.equal(g.status, 200, JSON.stringify(g.body)); assert.deepEqual((await s.call('GET', `/api/guides/${g.body.id}`)).body.build.aghs, aghs);
  const bad = await post({ shard: { buy: 'yes', why: 'mira algo.com' } }); assert.equal(bad.status, 422); assert.equal((await post({ shard: { buy: 'yes', why: 'x'.repeat(60) } })).status, 422);
  assert.equal(readAghs({ shard: { buy: 'maybe', why: 'x' } }), undefined); assert.equal(readAghs('no'), undefined); assert.deepEqual(readAghs({ scepter: { buy: 'some' } }), { scepter: { buy: 'some', why: '' } }); assert.deepEqual([...AGHS], ['shard', 'scepter']);
  assert.match(readFileSync('src/creators/Write.tsx', 'utf8'), /<Aghs/); assert.match(readFileSync('src/creators/GuidePage.tsx', 'utf8') + readFileSync('src/creators/Preview.tsx', 'utf8'), /AghsView/); assert.ok(ids.invoker);
});
test('the example is a whole guide, says it is one, and any guide can be taken away as text', () => {
  for (const lang of ['es', 'en'] as const) {
    const h = heroes.find((x) => x.id === EXAMPLE.hero)!, x = exampleGuide(snap, notes, h, items, lang)!; assert.ok(x.words > 150 && x.body.length <= 6000 && x.build.aghs?.shard && x.build.swaps?.length === 2 && x.build.order, lang); assert.doesNotMatch(x.body + x.title, /undefined|NaN/);
    const t = strings[lang], out = guideText({ title: x.title, body: x.body, pos: EXAMPLE.pos, patch: '7.42', videos: [], build: x.build }, h, t as never, lang, items, heroes, 'https://playlasthit.com/g/1', 'x'); assert.doesNotMatch(out, /undefined|NaN|\[object/);
    for (const w of [x.title, x.body, items.blink[lang], items.aghanims_shard[lang], items.ultimate_scepter[lang], x.build.aghs!.shard!.why, x.build.swaps![0].why!, h.name]) assert.ok(out.includes(w), `${lang}: ${w}`);
    assert.match(adds[lang].maker.needs, lang === 'es' ? /cuenta gratis/ : /free account/);
  }
  for (const f of ['HeroGuides', 'Tab', 'Write']) assert.match(readFileSync(`src/creators/${f}.tsx`, 'utf8'), /testID="needs-account"/, f);
});
test('a role has games: Shard and Scepter in every position with enough of them, or it says there is no data', () => { for (const h of heroes) for (const { pos, n } of rolesIn(snap, h.id)) for (const [, key] of UPS) assert.equal(bought({ now: viewOf(snap, h.id, 'ranked', pos) }, key).kind === 'none', n < MIN.proGames, `${h.name} ${pos}: ${n}`); });
