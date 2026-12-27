import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MIN } from '../src/config';
import { CARDS } from '../src/learn';
import { strings } from '../src/i18n';
import { AGI_ARMOR, fallsOf, holdOf, HP_STR, KINDS, reachOf, standOf } from '../src/stand';
import { standText } from '../src/standText';
import * as teach from '../pipeline/teach';
import { stands } from '../pipeline/stand';
import type { Notes, Snapshot, StaticData, Status } from '../src/types';

const read = <T>(n: string) => JSON.parse(readFileSync(`src/data/${n}.json`, 'utf8')) as T, facts = read<StaticData>('static'), notes = read<Notes>('notes'), snap = read<Snapshot>('snapshot'), { heroes } = facts, hero = (key: string) => heroes.find((h) => h.key === key)!, patch = notes.stand!.v;

test('where to stand: every hero, in both languages, with its own skills by their name', () => {
  assert.deepEqual(notes.stand, JSON.parse(JSON.stringify(stands(heroes))), 'the notes have what was written'); assert.equal(read<Status>('status').notes, notes.v, 'phones are told there are new notes');
  const kinds = new Set<string>(), seen = new Set<string>();
  for (const h of heroes) {
    const [es, en] = (['es', 'en'] as const).map((l) => standOf(notes, h, l, patch)); assert.ok(es && en, `${h.name}: no place`); assert.equal(es.kind, en.kind); kinds.add(es.kind);
    const said = [es, en].map((x) => [...new Set(x.words.filter((w) => typeof w !== 'string').map((a) => a.code))].sort()); assert.deepEqual(said[0], said[1], `${h.name}: another skill in English`); assert.ok(said[0].length >= 1, `${h.name}: no skill in it`);
    for (const code of said[0]) assert.ok([...h.ab, ...(h.more ?? [])].some((a) => a.code === code), `${h.name} doesn't have ${code}`);
    for (const [x, l] of [[es, 'es'], [en, 'en']] as const) {
      const text = x.words.map((w) => (typeof w === 'string' ? w : w[l])).join(''); assert.ok(text.length >= 90 && text.length <= 420, `${h.name} ${l}: ${text.length}`); assert.doesNotMatch(text, /[{}]|undefined/); assert.ok(!seen.has(text), `${h.name}: the text of another hero`); seen.add(text);
      const ours = x.words.filter((w) => typeof w === 'string').join(' '); assert.doesNotMatch(ours, /[—–!]|\d/, `${h.name} ${l}: a number a patch can change`);
      if (l === 'es') assert.doesNotMatch(ours, /\b(wards?|carry|creeps?|build|dps|tip|mmr|counter|stun|ultimate|teamfight)\b/i, h.name);
    }
  }
  assert.deepEqual([...kinds].sort(), [...KINDS].sort());
});
test('advice of another patch, or with a skill the hero no longer has, is not shown', () => {
  const slark = hero('slark'); assert.ok(standOf(notes, slark, 'es', '7.42b')); assert.equal(standOf(notes, slark, 'es', '7.43'), null); assert.equal(standOf({ ...notes, stand: undefined }, slark, 'es', patch), null);
  assert.equal(standOf(notes, { ...slark, ab: slark.ab.filter((a) => a.code !== 'slark_shadow_dance'), more: [] }, 'es', patch), null);
});
test('how much a hero holds: with the numbers of Valve, against all the others, and it never contradicts the advice', () => {
  assert.deepEqual([HP_STR, AGI_ARMOR], [teach.HP_STR, teach.AGI_ARMOR], 'the same as the page of its numbers');
  const all = heroes.flatMap((h) => { const x = holdOf(notes, h); assert.ok(x, h.name); return x === 'mana' ? [] : [{ h, ...x }]; }), third = all.length / 3;
  assert.deepEqual(heroes.filter((h) => holdOf(notes, h) === 'mana').map((h) => h.key), ['medusa'], 'only her mana is her shield');
  for (const b of ['low', 'mid', 'high'] as const) assert.ok(Math.abs(all.filter((x) => x.band === b).length - third) <= 2, b); assert.deepEqual([Math.min(...all.map((x) => x.at)), Math.max(...all.map((x) => x.at))], [0, all.length - 1]);
  for (const x of all) { const [, es, en] = notes.stand!.h[x.h.id], says = [/frágil/i.test(es), /fragile/i.test(en)]; assert.equal(says[0], says[1], x.h.name); if (says[0]) assert.equal(x.band, 'low', `${x.h.name} is called fragile and isn't among the most fragile`); }
  const s = holdOf(notes, hero('slark')); assert.ok(s && s !== 'mana' && s.band === 'low', 'Slark is fragile'); assert.match(notes.stand!.h[hero('slark').id][1], /frágil/);
});
test('ranged and melee: how far each one attacks, and a tip in Learn for both', () => {
  for (const h of heroes) { const r = reachOf(notes, heroes, h)!; assert.ok(r.range >= 100 && r.at <= r.of, h.name); if (!h.melee) assert.equal(r.of, heroes.filter((x) => !x.melee).length - 1); }
  const cards = CARDS.filter((c) => c.topic === 'place'); for (const id of ['stand', 'ranged', 'melee', 'fragile']) assert.ok(cards.some((c) => c.id === id), id);
  for (const lang of ['es', 'en'] as const) {
    const ctx = { snap, heroes, items: facts.items, lang, pos: strings[lang].posName, notes }, of = (id: string, fav: number[]) => heroes.find((h) => h.id === cards.find((c) => c.id === id)!.example!({ ...ctx, fav })?.hero);
    assert.equal(of('ranged', [hero('slark').id])?.melee, false); assert.equal(of('melee', [hero('drow_ranger').id])?.melee, true); assert.equal(of('fragile', [hero('slark').id])?.key, 'slark'); assert.ok(standText[lang].lead.flank);
  }
});
test('how many times it dies: against everybody in its position, and SIN DATO with few games', () => {
  const h = [hero('slark'), hero('axe'), hero('meepo')], at = (l: [number, [number, number, number, number]][]) => ({ heroes: Object.fromEntries(l.map(([i, fall]) => [h[i].id, { rk: { by: { 1: { fall } } } }])) }) as unknown as Snapshot;
  const s = at([[0, [100, 600, 40, 160]], [1, [300, 1200, 150, 450]], [2, [500, 9000, 250, 4000]]]), x = fallsOf(s, heroes, h[0], 'ranked', 1, 50, 20);
  assert.ok(x && typeof x !== 'number'); assert.deepEqual([x.n, x.mean, x.won, x.games], [100, 6, 4, 400]); assert.equal(x.lost!.toFixed(3), (440 / 60).toFixed(3)); assert.equal(x.all, 1800 / 400, 'without Meepo, whose copies count one by one');
  assert.equal(fallsOf(s, heroes, h[2], 'ranked', 1, 50, 20), null); assert.equal(fallsOf(s, heroes, h[0], 'ranked', 1, 150, 20), 100, 'only that many games'); assert.equal(fallsOf(s, heroes, h[0], 'pro', 1, 50, 20), null, 'never the games of the other side');
  const few = fallsOf(s, heroes, h[0], 'ranked', 1, 50, 45); assert.ok(few && typeof few !== 'number' && few.won === undefined && few.mean === 6);
  // The real ones: nobody dies less in the games it loses, with enough of both.
  for (const y of heroes) for (const pos of [1, 2, 3, 4, 5]) { const r = fallsOf(snap, heroes, y, 'ranked', pos, MIN.norm, MIN.lane); if (r && typeof r !== 'number') { assert.ok(r.mean > 1 && r.mean < 20 && r.all > 1, `${y.name} ${pos}: ${r.mean}`); assert.ok(r.n <= r.games); } }
});

test('the advice is one text, never glued to the names in it, and it says why the others are not 127', () => {
  const page = readFileSync('src/hero/Stand.tsx', 'utf8'); assert.match(page, /stand-words">\{me\.words\.map\(\(p\) => \(typeof p === 'string' \? p : p\[lang\]\)\)\.join\(''\)\}<\/Tx>/);
  for (const h of facts.heroes) for (const l of ['es', 'en'] as const) { const me = standOf(notes, h, l, patch); if (!me) continue; const text = me.words.map((p) => (typeof p === 'string' ? p : p[l])).join(''); for (const p of me.words) if (typeof p !== 'string') { const i = text.indexOf(p[l]); assert.ok(!/[\p{L}\d]/u.test(text[i - 1] ?? ' ') && !/[\p{L}\d]/u.test(text[i + p[l].length] ?? ' '), `${h.name} ${l}: ${p[l]}`); } assert.doesNotMatch(text, /\s{2}|\{|\}/, h.name); }
  for (const h of facts.heroes) { const x = holdOf(notes, h); if (x && x !== 'mana') { assert.equal(x.of + 1 + x.out.length, 128, h.name); assert.equal(x.out.length, 1); } }
  assert.match(standText.es.count('128', '126', 'Medusa'), /126 y no 128.*Medusa/); assert.match(standText.en.count('128', '126', 'Medusa'), /126 and not 128.*Medusa/);
});
