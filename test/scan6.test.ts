/** What the sixth scan found, one test per point, so that it doesn't come back. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { firstPictures } from '../server/share';
import { exampleGuide, EXAMPLE } from '../src/creators/example';
import { strings } from '../src/i18n';
import { CARDS } from '../src/learn';
import { pct, shown } from '../src/ui-text';
import type { Notes, Snapshot, StaticData } from '../src/types';

const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), LANGS = ['es', 'en'] as const, read = (f: string) => readFileSync(f, 'utf8');
const files = (d: string): string[] => readdirSync(d).flatMap((x) => { const f = join(d, x); return statSync(f).isDirectory() ? files(f) : /\.tsx?$/.test(f) ? [f] : []; });
/** Every whole number of a text, as a number. */
const whole = (s: string) => (s.match(/\d[\d.,]*/g) ?? []).map((x) => Number(x.replace(/[.,]/g, ''))).filter((x) => Number.isInteger(x));

test('1. a word that finds nobody in Creators says so, and the rest of the page stays', () => {
  const f = read('src/creators/Tab.tsx'); assert.match(f, /testID="creators-found"/); assert.match(f, /testID="no-match"/);
  for (const l of LANGS) { const t = strings[l].pv.find; assert.ok(t.none('zzzzz').includes('zzzzz')); assert.match(t.none('zzzzz'), l === 'es' ? /coincide/ : /matches/); assert.ok(t.title('zzzzz').includes('zzzzz')); }
  // The example, the steps and the rules are drawn whatever is typed: none of them is inside a condition on the search.
  const body = f.slice(f.indexOf('<Full>')); assert.ok(body.length > 100); for (const k of ['<Example', '<Rules']) { const at = f.indexOf(k); if (at > 0) assert.doesNotMatch(f.slice(Math.max(0, at - 160), at), /find \?|q \?/, k); }
});
test('2. Compare says how many of the games of the role the lane table counts, and why the others are out', () => {
  assert.match(read('src/screens/Compare.tsx'), /t\.pv\.less\.own\(/); assert.match(read('src/screens/Compare.tsx'), /testID="own-clear"/);
  for (const l of LANGS) { const n = whole(strings[l].pv.less.own('Pudge', shownNum(4044, l), shownNum(4044, l), shownNum(1904, l), 'X', shownNum(1458, l), shownNum(446, l))); assert.ok(n.includes(1904) && n.includes(1458) && n.includes(446), n.join()); }
});
const shownNum = (n: number, l: 'es' | 'en') => n.toLocaleString(l === 'es' ? 'es-ES' : 'en-US', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
test('2. Learn never gives a lane count without the games of the role when they are not the same', () => {
  let seen = 0;
  for (const l of LANGS) for (const c of CARDS.filter((x) => ['lasthit', 'deny', 'lanewin'].includes(x.id))) { const s = c.example?.({ snap, heroes: facts.heroes, items: facts.items, fav: [], lang: l, pos: strings[l].posName, tiers: notes.neutral!.tiers })?.text ?? ''; assert.ok(s, c.id); seen++; const m = s.match(l === 'es' ? /([\d.]+) de sus ([\d.]+) partidas de 7k\+/ : /([\d,]+) of its ([\d,]+) 7k\+ games/); if (m) { const [a, b] = [whole(m[1])[0], whole(m[2])[0]]; assert.ok(a < b, s); assert.match(s, l === 'es' ? /rival claro/ : /clear rival/); } }
  assert.equal(seen, 6);
});
test('3. the live panel has the same ways as the rest: the menu on a computer; the bar, the account, the language and the other pages on a phone', () => {
  const app = read('App.tsx'), p = read('src/screens/Panel.tsx'), m = read('src/Menu.tsx');
  assert.doesNotMatch(app, /!panel \? <Menu/); assert.doesNotMatch(app, /panel \|\| wide \? null : <NoKeyboard>/);
  assert.match(p, /<Who small \/><LangSwitch \/>/); assert.match(p, /useMore\(\)/); assert.match(m, /const more = useMore\(\)|more = useMore\(\)/);
  for (const k of ['panel', 'compare', 'items', 'learn', 'news', 'settings']) assert.match(m, new RegExp(`\\['${k}', `), k);
  // The language and the account don't move with the list: on a low screen they were below the edge.
  const scroll = m.slice(m.indexOf('<ScrollView'), m.indexOf('</ScrollView>')); assert.doesNotMatch(scroll, /LangSwitch|menu-account/); assert.match(m, /<LangSwitch \/>/);
});
test('4. a picture that is on its way is never an empty box, and the page asks for the first ones at once', () => {
  const a = read('src/art.tsx'); assert.match(a, /: <Soft>\{children\}<\/Soft>\}/); assert.doesNotMatch(a, /children : <Waiting/); assert.match(read('App.tsx'), /<LateNote \/>/);
  for (const l of LANGS) assert.ok(strings[l].pv.loading.length > 5);
  for (const h of facts.heroes) { const l = firstPictures(`/h/${h.key}`, facts, notes, 'es'); assert.ok(l.length >= 6, h.key); for (const p of l) assert.ok(existsSync(join('public', p)), p); }
  for (const p of ['/items', '/panel', '/h/puck/skills']) { const l = firstPictures(p, facts, notes, 'es'); assert.ok(l.length > 1, p); assert.equal(new Set(l).size, l.length); for (const x of l) assert.ok(existsSync(join('public', x)), x); }
  for (const p of ['/', '/heroes', '/h/nobody', '/data']) assert.deepEqual(firstPictures(p, facts, notes, 'es'), []);
});
test('5. the example guide counts its letters, what the rule of a guide counts too', () => {
  const h = facts.heroes.find((x) => x.id === EXAMPLE.hero)!;
  for (const l of LANGS) { const x = exampleGuide(snap, notes, h, facts.items, l)!; assert.equal(x.letters, x.body.length); assert.ok(x.letters >= 40 && x.letters <= 6000); const s = strings[l].au.maker.long(shownNum(x.letters, l), String(x.words)), n = whole(s); assert.ok(n.includes(x.letters) && n.includes(40) && n.includes(6000), s); assert.match(s, l === 'es' ? /letras/ : /letters/); }
});
test('6. a share that isn\'t zero never reads 0 %, and one that isn\'t whole never reads 100 %', () => {
  assert.equal(pct(4 / 969, 'es', 0).replace(/\s/g, ' '), '0,4 %'); assert.equal(pct(965 / 969, 'es', 0).replace(/\s/g, ' '), '99,6 %'); assert.equal(pct(4 / 969, 'en', 0), '0.4%');
  assert.match(pct(1 / 9000, 'en', 0), /^<0\.1%$/); assert.match(pct(0, 'en', 0), /^0%$/); assert.match(pct(1, 'en', 0), /^100%$/); assert.equal(shown(0.5, 0), 50);
  for (const [id, s] of Object.entries(snap.heroes)) for (const side of ['ranked', 'pro'] as const) for (const x of (s as unknown as Record<string, { talents?: { l: { n: number }[] }[] }>)[side]?.talents ?? []) for (const y of x.l ?? []) if (y.n) assert.doesNotMatch(pct(y.n / 1e5, 'en', 0), /^0%$/, id);
});
test('6. where a block counts fewer games than the role, it says how many and why', () => {
  for (const f of ['src/hero/Overview.tsx', 'src/hero/Farm.tsx', 'src/hero/Aims.tsx', 'src/screens/Compare.tsx']) assert.match(read(f), /less\.big\(/, f);
  assert.match(read('src/hero/Overview.tsx'), /noNine\(/); assert.match(read('src/hero/Aims.tsx'), /less\.lane\(/);
  for (const l of LANGS) { const t = strings[l].pv.less; assert.ok(whole(t.big('7')).includes(7), t.big('7')); assert.doesNotMatch(t.big('1'), /otras|other 1/); assert.match(t.big('7'), /2[.,]000/); }
});
test('7. the search of Heroes, Draft and Creators is empty again after leaving the page', () => {
  const f = read('src/heroList.tsx'); assert.match(f, /export (const|function) useQuery/); assert.match(f, /useShown\(\)/); assert.match(read('src/screens/Heroes.tsx'), /useQuery\(\)/);
});
test('8. no English text says "It decides the build"', () => {
  for (const f of files('src')) assert.doesNotMatch(read(f), /It decides the build/, f);
  assert.match(JSON.stringify(strings.en), /This decides what we recommend/);
});
