/** The row of timers over the game: only what the clock, Valve's times and the person's own keys say. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { OVER_OPEN, WINDOWS_V } from '../src/config';
import { cells, following, FREE, heard, MOST, NEAR, settle, SHOWS, START, tidy, TOP, type Cell, type Overlay, type World } from '../src/overlay/cells';
import { freshShown, HELLO, need, older, once, SIGN, waiting } from '../src/overlay/ready';
import { en, es, words } from '../src/overlay/text';
import { bigOf, levels, markBehind, moved, sooner, span, step, tapped, undone, without } from '../src/panel/live';
import { mind, watchClock, type Found } from '../src/scan/match';
import { clean, EMPTY, HANDS, KINDS, MORE, PAD, PAD_OVER, sameKey, usedByDota, withOver, type Keys } from '../src/scan/keys';
import { FIXED, type Match } from '../src/timings';
import type { StaticData } from '../src/types';

const facts: StaticData = readJson('src/data/static.json'), h = (n: string) => facts.heroes.find((x) => x.name === n)!, w: World = { hero: (id) => facts.heroes.find((x) => x.id === id), items: facts.items };
const match = (x: Partial<Match> = {}): Match => ({ zero: 0, held: null, roshan: [], tormentor: [], ...x }), at = (m: Match, t: number, o: Overlay = START) => cells(m, t, o, w), all: Overlay = { ...START, all: true }, one = (l: { list: Cell[] }, id: string) => l.list.find((x) => x.id === id);

test("the owner's own picture: at 15:26 the power rune and the bounty are both 34 seconds away", () => {
  const l = at(match({ tormentor: [905] }), 926).list; assert.deepEqual(l.map((x) => [x.id, x.left, x.tone]), [['power', 34, 'calm'], ['bounty', 34, 'calm']]);
  assert.deepEqual(words(es, l[0], '0:34'), { time: '0:34', label: 'RUNA DE PODER' }); assert.equal(words(es, l[1], '0:34').label, 'RECOMPENSA');
});
test('runes: power every 2 minutes from 6:00, bounty every 4, water at 2:00 and 4:00, wisdom at 7:00 and every 7', () => {
  assert.deepEqual([FIXED.power, FIXED.bounty, FIXED.water, FIXED.wisdom], [[360, 120, 0], [0, 240, 0], [120, 120, 2], [420, 420, 0]]);
  const left = (t: number, id: string) => one(at(match(), t, all), id)?.left; assert.equal(left(1, 'power'), 359); assert.equal(left(361, 'power'), 119); assert.equal(left(1, 'bounty'), 239); assert.equal(left(1, 'water'), 119); assert.equal(left(125, 'water'), 115); assert.equal(left(250, 'water'), undefined); assert.equal(left(421, 'wisdom'), 419);
  // Before the horn the clock runs too.
  assert.equal(left(-20, 'bounty'), 20);
});
test('a square changes at 30 seconds and at 10, and whatever comes within 30 seconds is always there', () => {
  const tone = (t: number) => one(at(match(), t), 'power')!.tone; assert.deepEqual([449, 450, 469, 470, 479].map(tone), ['calm', 'soon', 'soon', 'now', 'now']);
  // 6:35: wisdom at 7:00 and bounty and power at 8:00.
  assert.deepEqual(at(match(), 395).list.map((x) => x.id), ['wisdom', 'power', 'bounty']); for (let t = 0; t < 3600; t += 7) assert.ok(at(match(), t).list.length <= 4, String(t));
  for (let t = 0; t < 3600; t += 7) { const a = at(match(), t, all).list.filter((x) => x.left !== null && x.left <= 30).map((x) => x.id), b = at(match(), t).list.map((x) => x.id); assert.ok(a.every((x) => b.includes(x)), String(t)); }
});
test('only in the last 2 minutes: runes, Roshan, the Tormentor and buybacks. Ultimates and Black King Bars show all the time', () => {
  assert.equal(NEAR, 120); const sven = h('Sven').id, tide = h('Tidehunter').id, m = match({ roshan: [1000], tormentor: [1000], taps: [{ id: sven, k: 'back', at: 1000 }, { id: sven, k: 'bkb', at: 1000 }, { id: tide, k: 'ult', at: 1000 }], lv: { [tide]: 1 } });
  for (let t = 0; t < 4000; t++) for (const x of at(m, t).list) assert.ok(x.kind === 'ult' || x.kind === 'bkb' || x.left === null || x.tone === 'may' || x.left <= 120, `${t} ${x.id} ${x.left}`);
  // The very second each one comes in, and nothing before it.
  const first = (id: string, from: number, mm = m) => { for (let t = from; t < 5000; t++) { const x = one(at(mm, t), id); if (x) return [t, x.left]; } return null; };
  assert.deepEqual(first('wisdom', 0, match()), [300, 120]); assert.deepEqual(first('power', 0, match()), [240, 120]); assert.deepEqual(first('bounty', 1, match()), [120, 120]); assert.deepEqual(first('water', 0, match()), [0, 120]); assert.deepEqual(first('tormentor', 0, match()), [780, 120]);
  assert.deepEqual(first('roshan', 1000), [1360, 120]); assert.deepEqual(first('tormentor', 1000), [1480, 120]); assert.deepEqual(first(`${sven}back`, 1000), [1360, 120]);
  assert.equal(first(`${sven}bkb`, 1000)![0], 1000); assert.equal(first(`${tide}ult`, 1000)![0], 1000);
  // Whoever wants everything in sight has it, as before.
  assert.equal(one(at(m, 1001, all), `${sven}back`)!.left, 479); assert.equal(one(at(m, 1001, all), 'roshan')!.left, 479); assert.equal(one(at(match(), 10, all), 'tormentor')!.left, 890);
});
test('a mark that is still far is said for a moment, so that the player knows the key worked', () => {
  const id = h('Sven').id, a = match(), b = step(a, { ...a, taps: tapped([], { id, k: 'back', at: 1000 }) }), say = (x: Match, y: Match, t: number, o = START) => { const r = heard(x, y, t, o, w); return r && [r.on, r.cell.id]; };
  assert.deepEqual(say(a, b, 1000), [true, `${id}back`]); assert.deepEqual(say(b, undone(b), 1010), [false, `${id}back`]); assert.deepEqual(say(a, { ...a, roshan: [1000] }, 1000), [true, 'roshan']); assert.deepEqual(say(a, { ...a, tormentor: [1000] }, 1000), [true, 'tormentor']);
  // What the row already shows needs no words, nor what they don't want to see, nor another match, nor nothing new.
  assert.equal(say(a, { ...a, taps: tapped([], { id, k: 'bkb', at: 1000 }) }, 1000), null); assert.equal(say(b, undone(b), 1400), null); assert.equal(say(a, b, 1000, all), null); assert.equal(say(a, b, 1000, { ...START, show: ['ult'] }), null); assert.equal(say(b, match({ zero: 1e6 }), 1010), null); assert.equal(say(b, { ...b }, 1010), null);
  assert.equal(es.kept('RECOMPRA Sven'), 'Anotado: RECOMPRA Sven'); assert.match(es.late, /2 minutos/); assert.match(en.late, /2 minutes/); assert.match(readFileSync('src/overlay/Over.tsx', 'utf8'), /heard\(was, match/);
});
test('Roshan only counts from a death that was marked: 8 to 11 minutes after the first one, shorter after the next', () => {
  assert.equal(one(at(match(), 1200, all), 'roshan'), undefined); const m = match({ roshan: [1000] }), r = (t: number) => { const x = one(at(m, t, all), 'roshan'); return x && [x.left, x.tone]; };
  assert.deepEqual([1000, 1450, 1475, 1480, 1500, 1660, 1670, 1680].map(r), [[480, 'calm'], [30, 'soon'], [5, 'now'], [180, 'may'], [160, 'may'], [null, 'back'], [null, 'back'], undefined]);
  assert.equal(words(es, one(at(m, 1500), 'roshan')!, '2:40').label, 'ROSHAN QUIZÁ'); assert.equal(words(es, one(at(m, 1665), 'roshan')!, '').time, 'VIVO'); assert.equal(one(at(match({ roshan: [1000, 1600] }), 1600, all), 'roshan')!.left, 420);
});
test('the Tormentor: at 15:00 by the clock, then 10 minutes after a fall that was marked', () => {
  const l = (m: Match, t: number) => one(at(m, t, t === 1001 ? all : START), 'tormentor')?.left; assert.equal(l(match(), 700), undefined); assert.equal(l(match(), 850), 50); assert.equal(l(match(), 905), null); assert.equal(l(match(), 916), undefined); assert.equal(l(match({ tormentor: [1000] }), 1001), 599); assert.equal(l(match({ tormentor: [1000] }), 1605), null);
});
test('an ultimate counts with the level and the talent that were marked, and says what nobody marked', () => {
  const tide = h('Tidehunter'), big = bigOf(tide)!, cd = [big.cd].flat().map(Number), less = sooner(tide, big), m = match({ taps: [{ id: tide.id, k: 'ult', at: 1000 }] }), id = `${tide.id}ult`; assert.ok(less > 0 && levels(tide) > 1);
  const x = one(at(m, 1000), id)!; assert.equal(x.left, Math.min(...cd)); assert.equal(x.lv, 0); assert.equal(words(es, x, '').label, 'ULTI NIVEL ?'); assert.equal(words(en, x, '').label, 'ULTIMATE LEVEL ?');
  assert.equal(one(at(m, 1000 + Math.min(...cd)), id)!.tone, 'may'); assert.equal(one(at({ ...m, lv: { [tide.id]: 1 } }, 1000), id)!.left, cd[0]); assert.equal(words(es, one(at({ ...m, lv: { [tide.id]: 2 } }, 1000), id)!, '').label, 'ULTI NIVEL 2');
  assert.equal(one(at({ ...m, lv: { [tide.id]: 1 }, tal: [tide.id] }, 1000), id)!.left, cd[0] - less); assert.deepEqual(span(tide, 'ult', facts.items, 1, true), [cd[0] - less, cd[0] - less]);
  // A talent of somebody without one changes nothing, and nothing shows without a mark.
  assert.deepEqual(span(h('Magnus'), 'ult', facts.items, 1, true), span(h('Magnus'), 'ult', facts.items, 1)); assert.deepEqual(at(match(), 1100).list.filter((y) => y.hero), []);
  const b = at(match({ taps: [{ id: tide.id, k: 'bkb', at: 1000 }, { id: tide.id, k: 'back', at: 1000 }] }), 1001, all).list.filter((y) => y.hero); assert.deepEqual(b.map((y) => [y.kind, y.left, y.lv]), [['bkb', Number(facts.items.black_king_bar.cd) - 1, undefined], ['back', 479, undefined]]);
});
test('a small row: eight squares at most, the ones that end first, and it says how many are left out', () => {
  const taps = facts.heroes.slice(0, 5).flatMap((x) => [{ id: x.id, k: 'bkb' as const, at: 1190 }, { id: x.id, k: 'back' as const, at: 1190 }]), l = at(match({ taps, roshan: [1100] }), 1200, all); assert.equal(l.list.length, MOST); assert.ok(l.more > 0); assert.ok(l.list.filter((x) => x.kind === 'back').length < 5);
  assert.deepEqual(at(match({ taps }), 1200, { ...all, show: ['back'] }).list.map((x) => x.kind), Array(5).fill('back')); assert.deepEqual(at(match({ off: ['power'] }), 1200, { ...START, show: ['power'] }).list, []);
});
test('every mark can be corrected, taken away and undone, and undoing goes back one step at a time', () => {
  const id = h('Sven').id; let m = match(); const go = (next: Match) => { m = step(m, next); };
  go({ ...m, taps: tapped([], { id, k: 'bkb', at: 1000 }) }); go({ ...m, roshan: [1010] }); go(moved(m, markBehind(m, `${id}bkb`)!, -5, 1020)); assert.equal(m.taps![0].at, 995); assert.equal(one(at(m, 1020), `${id}bkb`)!.left, Number(facts.items.black_king_bar.cd) - 25);
  go(without(m, markBehind(m, 'roshan')!)); assert.deepEqual(m.roshan, []); m = undone(m); assert.deepEqual(m.roshan, [1010]); m = undone(m); assert.equal(m.taps![0].at, 1000); m = undone(m); assert.deepEqual(m.roshan, []); m = undone(m); assert.equal(m.taps, undefined); assert.equal(undone(m), m);
  // Never later than now, and nothing changed is nothing to undo.
  go({ ...m, roshan: [1010] }); assert.deepEqual(moved(m, markBehind(m, 'roshan')!, 60, 1020).roshan, [1020]); const n = m.past!.length; go(moved(m, markBehind(m, 'roshan')!, 0, 1020)); assert.equal(m.past!.length, n);
  for (let i = 0; i < 60; i++) go({ ...m, roshan: [i] }); assert.equal(m.past!.length, 20); assert.ok(m.past!.every((x) => !('past' in x)));
});
test('the key that chooses goes through what was marked first, then the runes, then none', () => {
  const l = at(match({ roshan: [500], tormentor: [400] }), 926).list, seen: (string | null)[] = []; let on: string | null = null; do { on = following(l, on); seen.push(on); } while (on); assert.deepEqual(seen, ['roshan', 'tormentor', 'power', 'bounty', null]); assert.equal(following([], null), null);
});
test('the row never covers the bar where the clock is read, nor the middle of the screen, on any screen', () => {
  for (const [W, name] of [[1920, '16:9'], [2580, '21:9'], [1440, '4:3'], [3840, '32:9']] as const) for (const w2 of [340, 600, 860]) for (const h2 of [118, 148, 222]) for (let x = -W; x <= W; x += 97) for (let y = -50; y <= 1200; y += 41) {
    const p = settle(x, y, w2, h2, W), at2 = `${name} ${w2}x${h2} ${x},${y}`; assert.ok(p.y >= TOP && p.y + h2 <= 1080, at2); assert.ok(Math.abs(p.x) + w2 / 2 <= W / 2 + 1, at2); assert.ok(Math.abs(p.x) - w2 / 2 >= FREE.x - 1 || p.y + h2 <= FREE.from || p.y >= FREE.to, at2);
  }
  assert.deepEqual(settle(START.x, START.y, 600, 148, 1920), { x: 0, y: 96 });
});
test('a clock that is lost says so within seconds with the last time that was read, and a flash does not count', () => {
  const f = { ...({ match: 1, ids: Array(10).fill(1), side: 0, me: 1, clock: { sec: 900, at: 0, still: false } } as unknown as Found) }, k = watchClock(), s = 1000; assert.ok(mind());
  assert.equal(k.take({ at: 5 * s, clock: 905 }, f, true), null); assert.equal(k.take({ at: 10 * s, clock: null }, f, true), null); assert.equal(k.missed, 1); assert.equal(k.take({ at: 11.5 * s, clock: 911 }, f, true), null); assert.equal(k.missed, 0);
  assert.equal(k.take({ at: 16.5 * s, clock: null }, f, true), null); assert.equal(k.take({ at: 18 * s, clock: null }, f, true), null); const l = k.take({ at: 20 * s, clock: null }, f, false)!; assert.ok(l && Math.abs(l.sec - 911.5) < 0.01 && l.off);
  // On a small screen it can't always be read, but it is still seen that it is the same one.
  assert.equal(k.take({ at: 22 * s, clock: null }, f, true, (v) => v === 922), null); assert.equal(k.missed, 0); assert.equal(k.take({ at: 23 * s, clock: null }, f, true, () => false), null); assert.equal(k.missed, 1);
  assert.equal(k.take({ at: 25 * s, clock: 925 }, f, true), null); assert.equal(k.take({ at: 26 * s, clock: null }, null, true), null);
});
test('what each person chooses is kept in their account with their keys, and nothing strange gets in', () => {
  assert.deepEqual(tidy(null), START); assert.deepEqual(tidy({ on: false, size: 125, x: -300.4, y: 200, show: ['ult', 'hack', 'bounty'], all: true, evil: 1 }), { on: false, size: 125, x: -300, y: 200, show: ['bounty', 'aegis', 'glyph', 'ult'], till: {}, own: true, all: true }); assert.deepEqual(tidy({ size: 999, x: 1e9, y: 'x', show: 5 }), { ...START, x: 1920 });
  const k: Keys = clean({ b: {}, over: { size: 150, show: [] } }); assert.deepEqual(k.over, { ...START, size: 150, show: ['aegis', 'glyph'], till: {}, own: true }); assert.equal(clean({ b: {} }).over, undefined); assert.deepEqual(clean(JSON.parse(JSON.stringify(k))), k); assert.equal(new Set(SHOWS).size, 13);
});
test('the number pad for the row takes no key from the rest, and Dota uses none of them', () => {
  const used = Object.values(PAD), list = Object.values(PAD_OVER); assert.equal(list.length, HANDS.length); for (const x of list) { assert.ok(!used.some((y) => sameKey(x!, y!)), x!.code); assert.ok(!usedByDota(x!), x!.code); }
  const mine = withOver({ ...EMPTY, b: { '1ult': { code: 'Numpad9' } } }); assert.deepEqual(mine.b['1ult'], { code: 'Numpad9' }); assert.equal(mine.b.pick, undefined); assert.ok(mine.b.hide); assert.ok(KINDS.length === 3 && MORE.length === 4);
});
test("the notice is clear in both languages: timers the person marks, and nothing promised that Valve doesn't give", () => {
  assert.match(es.noticeText, /no detecta ultis, BKB ni recompras/); assert.match(en.noticeText, /doesn't detect ultimates, BKBs or buybacks/); assert.match(readFileSync('src/overlay/OverPage.tsx', 'utf8'), /over-notice/); assert.deepEqual(Object.keys(es), Object.keys(en)); assert.deepEqual(Object.keys(es.names), Object.keys(en.names));
});
test('the program for Windows only draws: nothing of it reads or touches the game', () => {
  for (const f of ['Over', 'Eye', 'Program']) assert.doesNotMatch(readFileSync(`windows/${f}.cs`, 'utf8'), /ReadProcessMemory|OpenProcess|WriteProcessMemory|CreateRemoteThread|SetWindowsHook|gamestate_integration/i, f); assert.match(readFileSync('windows/Over.cs', 'utf8'), /Native\.Through/);
});

test('the row and the program are for every account, not only the owner, and nothing says it is being tested', () => {
  assert.equal(OVER_OPEN, false); const src = (f: string) => readFileSync(`${import.meta.dirname}/../${f}`, 'utf8');
  // Its countdowns need an account; without one the program shows the tab and says why the row is off.
  assert.match(src('src/overlay/Over.tsx'), /inside = OVER_OPEN \|\| \(\(!!me \|\| \(door === 'in' && state !== 'ok'\)\) && mayOver\(plan, Date\.now\(\)\)\)/); assert.match(src('src/overlay/Over.tsx'), /if \(!mine\) \{ none\(\); return; \}/); assert.match(src('src/zone/Home.tsx'), /testID="zone-links"/);
  for (const f of ['src/overlay/Over.tsx', 'src/overlay/OverPage.tsx', 'src/overlay/text.ts', 'src/scan/Auto.tsx', 'src/screens/Panel.tsx', 'src/zone/Home.tsx', 'src/zone/Cards.tsx', 'src/zone/Spot.tsx', 'src/zone/text.ts']) assert.doesNotMatch(src(f), /me\?*\.owner|solo lo ves tú|only you see|En prueba|Being tested/, f);
  // Reading the match from the screen does say it, until the owner tries it in a real one (December 28, 2026). It isn't for the owner only either.
  assert.doesNotMatch(src('src/scan/text.ts'), /solo lo ves tú|only you see/);
  // Without an account the way to get one is there, and with one the button to download.
  // One button in the whole panel (owner, Dec 28 2026): the others are gone.
  for (const f of ['src/scan/Auto.tsx', 'src/scan/KeysPage.tsx', 'src/tips/TipsCard.tsx']) assert.doesNotMatch(src(f), /winGet|WINDOWS\b/, f); assert.match(src('src/overlay/OverPage.tsx'), /WINDOWS && me \? <><Button label=\{t\.ky\.winGet\}/);
  // The owner's sentence about Valve is on the page, before anything can be downloaded.
  assert.ok(src('src/overlay/text.ts').includes("valve: 'Valve no ha revisado ni aprobado este programa.'")); const page = src('src/overlay/OverPage.tsx'); assert.ok(page.includes('{w.valve}') && page.indexOf('{w.valve}') < page.indexOf('t.ky.winGet'));
  // Nothing that is published opens it without an account.
  for (const f of ['package.json', 'Dockerfile', 'render.yaml', 'app.json']) if (existsSync(`${import.meta.dirname}/../${f}`)) assert.ok(!src(f).includes('EXPO_PUBLIC_OVER'), f);
});

test('the program says what is missing for the row, one thing at a time and in the order it is solved', () => {
  const all = { inside: true, on: true, hid: false, game: true, black: false, match: true }; assert.equal(need(all), null);
  assert.equal(need({ ...all, inside: false, on: false, game: false, match: false }), 'account'); assert.equal(need({ ...all, on: false, game: false }), 'off'); assert.equal(need({ ...all, hid: true, match: false }), 'hidden');
  assert.equal(need({ ...all, game: false, match: false }), 'game'); assert.equal(need({ ...all, black: true, match: false }), 'black'); assert.equal(need({ ...all, match: false }), 'match'); assert.ok(waiting('match') && !waiting('account') && !waiting(null));
  for (const w of [es, en]) for (const k of ['account', 'off', 'hidden', 'game', 'black', 'match'] as const) { assert.ok(w.ready.t[k] && w.ready.why[k], k); }
  assert.match(es.ready.why.account, /Entra con tu cuenta en esta ventana/); assert.match(es.ready.why.black, /Ventana sin bordes/); assert.match(en.ready.why.black, /Borderless window/);
});
test('the words that are not a countdown are said once, for their time, and only while the game is in front', () => {
  const f = once(); let n = 0; for (let i = 0; i < 200; i++) if (f('hello', HELLO, 200, true)) n++; assert.equal(n, HELLO / 200); assert.equal(f('hello', HELLO, 200, true), false); assert.equal(f('sign', SIGN, 200, true), true);
  const g = once(); for (let i = 0; i < 500; i++) assert.ok(g('hello', HELLO, 200, false)); assert.ok(g('hello', HELLO, 200, true));
  // An older program doesn't tell whether the game is in front: it is said for its time anyway, never for ever.
  const o = once(); n = 0; for (let i = 0; i < 200; i++) if (o('hello', HELLO, 200, undefined)) n++; assert.equal(n, HELLO / 200);
});
test('an older program is offered the new one, and the number offered is the one that is built', () => {
  assert.ok(older('1.1.0', '1.1.1') && older('1.0.9', '1.1.0') && older('1', '1.0.1')); assert.ok(!older('1.1.1', '1.1.1') && !older('1.2.0', '1.1.9') && !older('2', '1.9.9'));
  // Offered only with no match being followed, and not before that is known.
  assert.ok(freshShown('1.4.1', '1.4.2', 'match') && freshShown('1.4.1', '1.4.2', 'game')); assert.ok(!freshShown('1.4.1', '1.4.2', null) && !freshShown('1.4.1', '1.4.2', undefined) && !freshShown('1.4.2', '1.4.2', 'match'));
  // The one being built is the one everybody is told about.
  const built = /<Version>([^<]+)<\/Version>/.exec(readFileSync('windows/LastHit.csproj', 'utf8'))![1]; assert.equal(built, WINDOWS_V);
  // Only that one can be offered, and only after both proofs: the timers and the tips.
  const y = readFileSync('.github/workflows/windows.yml', 'utf8'); assert.match(y, /WINDOWS_V/); assert.match(y, /if: \$\{\{ inputs\.tips \|\| inputs\.trial \|\| inputs\.publish \}\}/);
});
test('in a browser the page of the overlay has the steps and no switch that would seem to work', () => {
  const p = readFileSync('src/overlay/OverPage.tsx', 'utf8'); assert.match(readFileSync('src/zone/Cards.tsx', 'utf8'), /\{host\?\.over \? <Line label=\{z\.over\}/); assert.match(p, /testID="over-steps"/); assert.equal(es.steps.length, 3); assert.equal(en.steps.length, 3); // What was measured on a real Windows (Dec 27 2026): more work for the processor. Fewer FPS could not be shown there, so it isn't said.
  assert.match(es.twice, /dos detectores a la vez/); assert.match(en.twice, /two detectors at once/); for (const x of [es, en]) assert.doesNotMatch(x.twice, /FPS/);
});
test('with a single screen the panel stays behind the game unless they choose otherwise', () => { const o = readFileSync('src/overlay/Over.tsx', 'utf8'); assert.match(o, /isExtended === false/); assert.match(o, /useState\(!ALONE\)/); });
