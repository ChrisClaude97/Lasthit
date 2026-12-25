/** What the fifth scan from three points of view found, so that it doesn't come back. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { MIN } from '../src/config';
import { options, shown } from '../src/draft/options';
import { strings } from '../src/i18n';
import { everyPicture, light } from '../src/images';
import { gamesAt, gamesOf, mainRole, pickPos, rolesIn } from '../src/pick';
import { bestLength, met, thin } from '../src/stats';
import { clockFault, readClock } from '../src/timings';
import { pts } from '../src/ui-text';
import type { Notes, Snapshot, StaticData, Tally } from '../src/types';

const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), { heroes } = facts, read = (f: string) => readFileSync(f, 'utf8'), LANGS = ['es', 'en'] as const, SIDES = ['ranked', 'pro'] as const, name = (id: number) => heroes.find((h) => h.id === id)!.name;
/** A sentence with a hole where a name should be. */
const HOLE = / ,|\( ?\)|\b(de|del|as|of) [,.:]| {2,}|undefined|null|NaN/;

test('1. no hero page has an empty name: the 128 heroes have a position to name on both sides, and the sentence stands without one too', () => {
  assert.equal(heroes.length, 128);
  for (const l of LANGS) { const t = strings[l]; assert.doesNotMatch(t.pl.jump.note(''), HOLE); for (const h of heroes) for (const side of SIDES) { const p = mainRole(snap, h.id, side); assert.ok(p >= 1 && p <= 5, `${h.name} ${side}`); const x = t.pl.jump.note(t.posName[p]); assert.ok(x.includes(t.posName[p])); assert.doesNotMatch(x, HOLE, `${h.name} ${side}`); } }
});
test('2. a side without data says how many games there are, in which positions, and that another one does not help', () => {
  let none = 0;
  for (const h of heroes) {
    const real = rolesIn(snap, h.id, 'pro'), all = gamesOf(snap, h.id, 'pro'), rows = [1, 2, 3, 4, 5].map((p) => gamesAt(snap, h.id, 'pro', p)); if (real.length) { assert.equal(mainRole(snap, h.id, 'pro'), real[0].pos); continue; } none++;
    assert.ok(rows.reduce((a, n) => a + n, 0) < MIN.position, h.name); assert.ok(rows.every((n) => n < MIN.position)); assert.equal(mainRole(snap, h.id, 'pro'), mainRole(snap, h.id, 'ranked'), h.name);
    for (const l of LANGS) { const w = strings[l].pv.noSide; for (const x of [w.title(h.name, String(all)), w.why(String(all), 'X 1', MIN.position)]) assert.doesNotMatch(x, HOLE); assert.match(w.title(h.name, String(all)), l === 'es' ? /^SIN DATO/ : /^NO DATA/); }
  }
  assert.ok(none > 0, 'some hero still lacks pro games: with none left this test can go');
  // The switch keeps the position while that side plays it (the ninth scan has the rest), and the numbers on it say what they count.
  const f = read('src/screens/Hero.tsx'); assert.match(f, /const turn = \(s: Side\) => \{[\s\S]*there\.some\(\(r\) => r\.pos === role\) \? there\[0\]\.pos : role/); assert.doesNotMatch(f.split('const turn')[1], /set=\{setSide\}|setSide=\{setSide\}/); assert.match(read('src/hero/shared.tsx'), /testID="side-count"/);
  assert.match(strings.es.ex.counted('Necrophos', 'Medio', '1.791'), /sus partidas de Medio.*cualquier posición.*con resultado hay 1\.791 de Necrophos/); assert.match(strings.es.ex.pros('15', 'Medio 14, Línea difícil 1'), /^Sus 15 profesionales: Medio 14, Línea difícil 1\.$/); assert.match(strings.es.pv.proRate('40,7 %', '1.791'), /todas sus posiciones \(1\.791 partidas con resultado\)/);
});
test('3. matchups say out loud that Pro does not change them, and the reason is true', () => {
  // No two heroes can reach the least sample in pro games while the rarer of the two has been in fewer than that.
  const top = Math.max(...heroes.map((h) => gamesOf(snap, h.id, 'pro'))), pro = snap.sources.pro.matches; assert.ok(top <= pro);
  assert.match(read('src/screens/Hero.tsx'), /side === 'pro' \? <OneSide guides=\{tab > BOTH\}/); for (const l of LANGS) { const w = strings[l].pv.only; assert.match(w.why(MIN.matchup, String(pro)), l === 'es' ? /300 partidas.*SIN DATO/ : /300 games.*NO DATA/); assert.match(w.title, /7k\+/); }
});
test('4. the draft starts from the 128 heroes and says how many it takes out', () => {
  for (const l of LANGS) for (let i = 0; i + 1 < heroes.length; i += 9) for (const pos of [0, 2, 5]) {
    const foes = [heroes[i].id, heroes[i + 1].id], b = options(snap, foes, [], pos); if (!b.all.length) continue;
    for (const r of b.all) assert.equal(foes.filter((f) => met(snap, r.id, f, 'vs') >= MIN.matchup).length, b.all[0].known);
    const x = strings[l].pv.draft.out(heroes.length, 2, b.all.length, b.list.length, MIN.matchup, pos ? strings[l].posName[pos] : '', b.all[0].known, b.list.some((r) => r.score <= 0)); assert.match(x, /\b128\b.*\b2\b.*\b126\b/); assert.doesNotMatch(x, HOLE);
  }
  assert.match(read('src/screens/Draft.tsx'), /draft\.out\(heroes\.length, taken\.length,/);
});
test('5. "best" is only over the list that goes by points; the small samples have their own title and go by name', () => {
  let big = 0, small = 0;
  for (let i = 0; i < heroes.length; i += 3) { const l = shown(options(snap, [heroes[i].id], [], 0).list, name), a = l.filter((r) => !thin(r)), z = l.filter(thin); a.forEach((r, k) => { big++; if (k) assert.ok(a[k - 1].score >= r.score); }); assert.deepEqual(z.map((r) => name(r.id)), z.map((r) => name(r.id)).sort((x, y) => x.localeCompare(y))); small += z.length; }
  assert.ok(big && small);
  for (const f of ['src/screens/Draft.tsx', 'src/panel/Pick.tsx']) { const x = read(f); assert.match(x, /big = [\w.]+\.filter\(\(r\) => !thin\(r\)\)/, f); assert.match(x, /pv\.draft\.small\b/, f); assert.doesNotMatch(x, /Math\.round\(100 \* r\.score\)/, `${f} rounds what the eye sees and not what the ear hears`); assert.match(x, /name\.points\(h\.name, pts\(r\.score, lang\), [^)]/, f); }
  for (const l of LANGS) { const t = strings[l]; assert.doesNotMatch(t.pv.draft.small, /mejor|best/i); assert.match(t.pl.name.points('Axe', pts(0.0431, l), pts(0.018, l).slice(1)), l === 'es' ? /\+4,3 puntos, margen ±1,8/ : /\+4\.3 points, margin ±1\.8/); }
});
test('6. a hero only has a best length when it is more than chance, and it is against its own other games', () => {
  const real: Tally[] = [[878, 380], [3768, 1827], [3173, 1673], [1207, 595], [455, 234]], same: Tally[] = [[1415, 669], [5668, 2636], [4642, 2241], [1667, 786], [529, 252]];
  const a = bestLength(real)!, b = bestLength(same)!; assert.deepEqual([a.i, a.sure], [2, true]); assert.ok(Math.abs(a.rest - (380 + 1827 + 595 + 234) / (878 + 3768 + 1207 + 455)) < 1e-9); assert.equal(b.sure, false, 'from 46.5 to 48.3 is chance'); assert.equal(bestLength([[10, 9]]), null); assert.equal(bestLength([[5000, 2500], [10, 9]]), null);
  const f = read('src/screens/Compare.tsx'); for (const k of ['generalNote', 'laneNote', 'powerNote']) assert.match(f, new RegExp(`note=\\{(?:\`\\$\\{)?w\\.${k}`)); assert.match(f, /testID="from-where"/);
  for (const l of LANGS) { const w = strings[l].pv.compare; assert.match(w.generalNote, l === 'es' ? /con resultado, en cualquier posición/ : /with a result, in any position/); assert.match(w.laneNote('x'), l === 'es' ? /leídas enteras, por eso son menos/ : /read whole, that is why they are fewer/); }
});
test('7. where items are searched too, "nothing found" talks about both', () => {
  assert.match(strings.es.pv.nothing('zzzzqq'), /Ningún héroe ni objeto coincide con «zzzzqq»/); assert.match(strings.en.pv.nothing('zzzzqq'), /No hero or item matches/); assert.match(read('src/screens/Home.tsx'), /<Nothing text=\{t\.pv\.nothing\(q\.trim\(\)\)\} clear=\{clear\}/);
});
test('8. a clock written right with a number out of range is told which number, not how to write it', () => {
  assert.deepEqual(['99:99', '12:75', '1275', '400:00', 'x', '', '12:3x'].map(clockFault), [{ k: 'secs', n: 99 }, { k: 'secs', n: 75 }, { k: 'secs', n: 75 }, { k: 'mins', n: 400 }, { k: 'shape' }, { k: 'shape' }, { k: 'shape' }]); for (const x of ['99:59', '0:00', '12:30', '105:07']) { assert.notEqual(readClock(x), null, x); assert.equal(clockFault(x), null, x); }
  for (const l of LANGS) assert.match(strings[l].pv.clock.secs(99), /59.*99/); assert.match(read('src/panel/Game.tsx'), /clockFault\(text\)/);
});
test('9. the website shows light copies of the pictures from its own address, and Valve\'s original when a copy is missing', () => {
  const all = everyPicture(facts, notes), at = (p: string) => join('public', light(p)), have = all.filter((p) => existsSync(at(p))); assert.ok(have.length >= 0.95 * all.length, `${all.length - have.length} without a light copy: npm run pics`);
  const size = have.reduce((a, p) => a + statSync(at(p)).size, 0); assert.ok(size < 9e6, String(size)); for (const p of have) if (p.startsWith('items/') || p.startsWith('abilities/')) assert.ok(statSync(at(p)).size < 16_000, p);
  const files = (readdirSync('public/pic', { recursive: true }) as string[]).filter((f) => f.endsWith('.webp')); for (const f of files) assert.equal(readFileSync(join('public/pic', f)).toString('latin1', 8, 12), 'WEBP', f);
  assert.match(read('src/pictures.ts'), /tries \? CDN \+ path : light\(path\)/); assert.match(read('server/web.ts'), /startsWith\('\/pic\/'\) \? 'public, max-age=2592000'/); assert.match(read('public/sw.js'), /startsWith\('\/pic\/'\)/); const slow = Number(/SLOW = (\d+)/.exec(read('src/art.tsx'))![1]); assert.ok(slow <= 500, 'an empty box says nothing: the letters come soon');
});
test('10. every list of heroes shows the positions of the 128, or says there is no data', () => {
  for (const h of heroes) assert.ok(pickPos(snap, h.id)?.v.length, `${h.name} has no position`);
  assert.match(read('src/screens/Home.tsx'), /<Positions list=.*testID="no-role"/); assert.match(read('src/heroList.tsx'), /<Positions list=.*testID="no-role"/); assert.match(read('src/screens/Draft.tsx'), /<Positions list=.*t\.me\.noRole/);
  for (const [l, w] of [['es', /^SIN DATO/], ['en', /^NO DATA/]] as const) { const t = strings[l]; for (const x of [t.roleFew(0), t.roleFew(3), t.me.noRole, t.pv.noPos]) assert.match(x, w); assert.match(t.pl.name.hero('Chen', '', '55 %', '900', t.pv.plays('A, B')), /A, B/); }
});
test('11. the patch page shows ten heroes and the rest on demand, and the one a link asks for goes first', () => {
  const f = read('src/screens/Patch.tsx'); assert.match(f, /export const FIRST = 10;/); assert.match(f, /shown = whole \? rest : rest\.slice\(0, FIRST\)/); assert.match(f, /shown\.map\(line\)/); assert.doesNotMatch(f, /rest\.map\(line\)/); assert.match(f, /testID="patch-more"/); assert.match(f, /Number\(b\.id === hero\)/);
  assert.equal(strings.es.pv.list.more(117), '+ Ver más (117)'); assert.match(strings.es.pv.list.first(10, 127), /10 primeros de 127/); assert.match(strings.en.pv.list.first(10, 127), /first 10 of 127/);
});
test('12. the neutral items of a summary say what they do on the same card, and nothing sends the reader away', () => {
  const f = read('src/hero/Neutrals.tsx'), brief = f.slice(f.indexOf('export function NeutralBrief'), f.indexOf('export function NeutralWay')); assert.match(brief, /testID="brief-does"[^>]*>\{flat\(g!\.d\[lang\]\)\}/); assert.doesNotMatch(brief, /onSee|onPress|<Chip/);
  for (const t of notes.neutral!.tiers) for (const x of t.items) for (const l of LANGS) assert.ok(x.d![l].trim().length > 8, `${x.k} ${l}`);
});
