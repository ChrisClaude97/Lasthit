/** The order the owner gave to the front page and to Learn on December 25, 2026, so that nothing moves back. Its first screen is the one of their speed request of that same day. */
import assert from 'node:assert/strict';
import { winners } from '../src/draft/options';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { strings } from '../src/i18n';
import { CARDS, cardOfDay, DECK } from '../src/learn';
import { edges, meta, rising } from '../src/stats';
import type { Notes, Snapshot, StaticData } from '../src/types';
import { guide, ids, start } from './server';

const read = (f: string) => readFileSync(f, 'utf8'), snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), LANGS = ['es', 'en'] as const;
const home = read('src/screens/Home.tsx'), page = home.slice(home.indexOf('export default function Home'));
const inOrder = (text: string, list: string[]) => { let at = -1; for (const k of list) { const next = text.indexOf(k, at + 1); assert.ok(next > at, `${k} is not after the one before`); at = next; } };

test('the front page: the search, my heroes with what changed on them, who wins the most in my position with the hero of the week, the way to Selection, and then the rest', () => {
  const first = read('src/screens/First.tsx'); inOrder(page, ['<SearchBox', 'testID="first"', '<Week open=', '<Top open=', '<HeroOfTheWeek', '<PickButton />', '<Fresh />', 'testID="how"', '<NewGuides list=', '<NoNewGuides />', '<AskCard />', '<Shelf title={t.recent}', '<Footer />']);
  for (const x of ['<LearnCard', 'panel-card', 't.madeOf', '<WrKey']) assert.ok(!page.includes(x), `${x} is said in its own section`);
  // Each of their heroes once: the week and what the patch changed in one list, and the seen ones only if they aren't theirs (owner, Dec 29 2026).
  assert.doesNotMatch(read('src/screens/Mine.tsx') + read('src/screens/Home.tsx'), /MyChanges|my-changes/); assert.match(read('src/screens/Home.tsx'), /ids=\{recent\.filter\(\(x\) => !fav\.includes\(x\)\)\}/); inOrder(first, ['testID="my-hero"', 'testID="my-week"', 'testID="my-change"', 'testID="top-hero"', 'testID="go-draft"']);
  assert.match(first, /strong\(snap, pos, \[\], 3\)/); assert.match(first, /winners\(snap, 0\)\.slice\(0, 3\)/); assert.match(first, /pos = roles\[0\]/); assert.doesNotMatch(home + first, /t\.picked/, 'the most picked are in Heroes');
  assert.doesNotMatch(home, /rising\(|t\.me\.rose/, 'the enemies are inside each hero');
  assert.equal(strings.es.seeAll, 'Ver el meta completo');
});
test('the three on the front page are the first three of Heroes, where the whole meta is with its order in sight', () => {
  const heroes = read('src/screens/Heroes.tsx'), hidden = heroes.slice(heroes.indexOf('{more ? ('), heroes.indexOf('{status.soon')); assert.match(heroes, /winners\(snap, pos\)/); assert.match(heroes, /testID="meta"/); assert.doesNotMatch(hidden, /setSort/, 'the order is not behind the filters');
  assert.deepEqual(winners(snap, 0).slice(0, 3).map((x) => x.id), meta(snap).winners.slice(0, 3).map((x) => x.id)); assert.match(read('App.tsx'), /seeAll=\{\(\) => \{ setFresh\(fresh \+ 1\); setTab\(1\); \}\}/);
});
test('new guides are of creators they follow: the server filters them, and the text says so', async () => {
  const s = await start(), a = await s.join('Creador1'), z = await s.join('Creador2'), b = await s.join('Lector1'), get = async (token: string | null) => (await s.call('GET', '/api/guides?following=1&sort=new', token)).body;
  for (const x of [a, z]) await s.call('POST', '/api/guides', x.token, guide());
  assert.deepEqual([(await get(b.token)).list.length, (await get(b.token)).follows], [0, 0]); assert.deepEqual([(await get(null)).list.length, (await get(null)).follows], [0, 0]);
  await s.call('POST', '/api/users/Creador1/follow', b.token); const one = await get(b.token); assert.deepEqual([one.follows, one.list.map((g: any) => g.by.name)], [1, ['Creador1']]);
  assert.equal((await s.call('GET', `/api/guides?hero=${ids.invoker}`, b.token)).body.list.length, 2, 'the other lists stay as they were'); assert.equal('follows' in (await s.call('GET', '/api/guides', b.token)).body, false);
  await s.call('DELETE', '/api/users/Creador1/follow', b.token); assert.deepEqual([(await get(b.token)).list.length, (await get(b.token)).follows], [0, 0]);
  assert.match(strings.es.me.newGuidesNote, /creadores que sigues/); assert.match(strings.en.me.newGuidesNote, /creators you follow/); assert.match(read('src/screens/Mine.tsx'), /\/api\/guides\?following=1/);
});
test('the enemies that win more this week are in the Counters tab of each hero, with their games', () => {
  assert.match(read('src/hero/Counters.tsx'), /<Rising hero=\{hero\} open=\{open\} \/>/); assert.match(read('src/hero/Rising.tsx'), /<Section title=\{t\.me\.rose\}[^\n]* stamp=/);
  for (const l of LANGS) { const w = strings[l].me; assert.ok(w.roseNote('Puck').includes('Puck') && w.roseNone('Puck').includes('Puck')); assert.match(w.beats('Puck', '59,8 %', '768'), /Puck.*59,8 %.*768/); }
  // One hero at a time gives the same enemies as all of them together, and each one is proven against that hero.
  for (const h of facts.heroes) for (const r of rising(snap, [h.id]) ?? []) { assert.equal(r.on.length, 1); assert.equal(r.on[0].id, h.id); assert.ok(edges(snap, h.id, 'vs').some((e) => e.id === r.id && e.solid && e.lift < 0)); assert.ok(r.tr.delta > 0); }
});
test('Learn: first steps for new players and how to pick, only in its own section', () => {
  const of = (k: string) => CARDS.filter((x) => x.topic === k), pick = of('pick').map((x) => x.id); assert.ok(of('start').length >= 8); for (const k of ['when', 'check', 'mix', 'yourlane']) assert.ok(pick.includes(k), k);
  assert.equal(CARDS.find((x) => x.id === 'check')!.open, 'draft'); assert.equal(CARDS[0].topic, 'start');
  assert.deepEqual([...DECK].map((x) => x.id).sort(), CARDS.map((x) => x.id).sort(), 'every tip has its turn'); for (let i = 1; i < DECK.length; i++) assert.notEqual(DECK[i].topic, DECK[i - 1].topic, `${DECK[i - 1].id}, ${DECK[i].id}`);
  assert.notEqual(cardOfDay(0, 0), cardOfDay(0, 1)); assert.equal(cardOfDay(0, DECK.length), cardOfDay(0)); assert.equal(cardOfDay(86_400_000), cardOfDay(0, 1));
  const f = read('src/screens/Learn.tsx'), all = f + home; assert.doesNotMatch(all, /LearnCard/);
  // With favorite heroes the numbers are of theirs.
  const own = CARDS.find((x) => x.id === 'when')!.example!({ snap, heroes: facts.heroes, items: facts.items, fav: [14], lang: 'es', pos: strings.es.posName, tiers: notes.neutral!.tiers }); if (edges(snap, 14, 'vs').some((e) => e.solid && e.lift < 0)) assert.equal(own!.hero, 14);
});
