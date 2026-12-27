import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { png } from '../pipeline/png';
import { BLIND, look, mind, next, OVER, sameMatch, watchEnd, type Look, type Sight } from '../src/scan/match';
import { bytes, clockIn, DIGIT, DIGITS, Grey, rows, type Seen } from '../src/scan/see';
import { en, es } from '../src/scan/text';
import { forgotten, GOOD_FOR, LATEST, UNANSWERED, unsure } from '../src/timings';

const A = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], seats = (ids: number[]) => ids.map((id) => ({ id, v: 0.95 }) as Seen);
const at = (s: number, clock: number | null, ids = A): Look => ({ at: s * 1000, seats: seats(ids), side: 0, mine: null, clock });
/** Looks every `every` seconds from `from` to `to`; gives the second at which the match was called over, or null. */
const run = (w: ReturnType<typeof watchEnd>, from: number, to: number, s: Sight, every = 5) => { for (let t = from; t <= to; t += every) if (w.take(t * 1000, s)) return t; return null; };

test('a match of 38 minutes: never over while its bar is there, over one minute after it goes', () => {
  const w = watchEnd(); assert.equal(run(w, 0, 38 * 60, 'there'), null);
  const gone = 38 * 60 + 5, over = run(w, gone, gone + 600, 'else'); assert.equal(over, gone + OVER / 1000);
});
test('a flash, a menu or a look at another window for less than a minute does not end it', () => {
  const w = watchEnd(); run(w, 0, 60, 'there'); assert.equal(run(w, 65, 115, 'else'), null); assert.equal(run(w, 120, 120, 'there'), null); assert.equal(run(w, 125, 180, 'else'), null);
});
test('without any picture (the game minimised or closed) it waits three minutes, and one late look alone decides nothing', () => {
  const w = watchEnd(); run(w, 0, 60, 'there'); assert.equal(run(w, 65, 400, 'none'), 65 + BLIND / 1000);
  const x = watchEnd(); x.take(0, 'there'); assert.equal(x.take(3_600_000, 'none'), false); assert.equal(x.take(7_200_000, 'none'), false);
});
test('the same match comes back: its clock went on or stood still. A clock that went back is another match', () => {
  const was = { sec: 1200, at: 0 }; assert.ok(sameMatch(was, { sec: 1290, at: 90_000 })); assert.ok(sameMatch(was, { sec: 1203, at: 90_000 }), 'a pause'); assert.ok(!sameMatch(was, { sec: -60, at: 300_000 })); assert.ok(!sameMatch(was, { sec: 30, at: 600_000 })); assert.ok(!sameMatch(was, { sec: 2400, at: 60_000 }));
});
test('the clock that stops at the end counts as stopped, and the first look without the bar brings the next one soon', () => {
  let m = look(look(mind(), at(0, 2300)), at(3, 2303)); assert.equal(m.found!.clock!.still, false); m = look(m, at(8, 2304)); m = look(m, at(13, 2304)); assert.equal(m.found!.clock!.still, true);
  let n = look(look(mind(), at(0, 2300)), at(3, 2303)); n = look(n, at(8, null, Array(10).fill(0))); assert.equal(next(n), 5);
});
test('a clock started by hand asks at minute 55, a yes is good for a while, and without an answer it ends by itself', () => {
  assert.ok(!unsure({}, LATEST - 1)); assert.ok(unsure({}, LATEST)); const yes = { sure: LATEST + 60 }; assert.ok(!unsure(yes, LATEST + 61)); assert.ok(unsure(yes, LATEST + 60 + GOOD_FOR));
  assert.ok(!forgotten({}, LATEST + UNANSWERED - 1)); assert.ok(forgotten({}, LATEST + UNANSWERED)); assert.ok(!unsure({ sure: 900 }, 1800), 'a mark early in the match asks nothing');
  assert.ok(unsure({ asks: 1500 }, 1500), 'they stopped sharing in the middle of a match'); assert.ok(forgotten({ asks: 1500 }, 1500 + UNANSWERED));
});
test('every warning looks at the screen first, and nothing sounds from memory', () => {
  const timer = readFileSync('src/timer.tsx', 'utf8'), scan = readFileSync('src/scan/scan.tsx', 'utf8');
  assert.match(timer, /if \(gate\.current\) gate\.current\(\(\) => warn\(text, pieces\)\); else warn\(text, pieces\);/); assert.match(timer, /if \(!gate\.current && unsure\(match, to\)\)/);
  // A person's "it goes on" also runs out: nobody is warned for hours because of one tap.
  assert.match(scan, /trust\.current = Date\.now\(\) \+ GOOD_FOR \* 1000; reopen\(\);/); assert.match(scan, /Date\.now\(\) > trust\.current && !ended\.current/); assert.match(timer, /text === sent\.current\.text && Date\.now\(\) - sent\.current\.at < 8000/);
  assert.match(scan, /waiting\.current\.push\(\{ sound, until: Date\.now\(\) \+ 5000 \}\); wake\.current\(\);/); assert.match(scan, /saw\(playing\(l\) \? 'there' : black \? 'none' : 'else'/);
});
test('the words of the end, in both languages', () => { for (const x of [es, en]) { for (const y of [x.hush, x.over.t, x.over.note, x.over.on, x.over.done, x.ask.t, x.ask.note, x.ask.yes, x.ask.no]) assert.ok(y.length > 4 && !/[—–!]/.test(y), y); assert.match(x.note, /termina|ends/); } });
test('the clock of the screen: every digit in two places for a short clock, and minute 12 is never read as minute 2', () => {
  const digits = rows(bytes(DIGITS), DIGIT.w * DIGIT.h), file = (f: string) => png(readFileSync(`test/screens/${f}.png`)), S = 1.5;
  /** One digit of a real 7.42 picture: its place counts from the middle of the bar, in dots of a 1080 screen. */
  const from: Record<string, [string, number]> = { 0: ['radiant-late', 15.5], 1: ['dire-dead', -15], 2: ['radiant-dead', 6.5], 3: ['dire-dead', 6.5], 4: ['dire-dead', 15], 5: ['radiant-light', 15], 6: ['dire-dead', -6.5], 7: ['radiant-special', -6.5], 8: ['radiant-late', -6.5], 9: ['radiant-light', -6.5] };
  const w = 880, h = 60, pics = new Map(Object.values(from).map(([f]) => [f, file(f)])), grab = (d: string, x: number, y: number) => { const [f, at] = from[d], p = pics.get(f)!, n = p.data.length / p.w / p.h, X = (440 + at + x) / S - 0.33, Y = y / S - 0.33, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, v = (m: number, q: number) => p.data[(q * p.w + m) * n + 1]; return v(i, j) * (1 - a) * (1 - b) + v(i + 1, j) * a * (1 - b) + v(i, j + 1) * (1 - a) * b + v(i + 1, j + 1) * a * b; };
  const screen = (t: string, at: number[]) => { const data = new Uint8Array(w * h * 4).fill(38); [...t.replace(':', '')].forEach((d, i) => { for (let y = 22; y < 40; y++) for (let x = -4; x <= 4; x++) { const k = (y * w + Math.round(440 + at[i]) + x) * 4, v = grab(d, x, y); data[k] = data[k + 1] = data[k + 2] = v; } }); return { g: new Grey({ w, h, data }), s: 1, cx: 440, top: 0 }; };
  const LONG = [-15, -6.5, 7, 15.5], SHORT = [[-11, 2, 11], [-9, 5, 14]], tell = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; let read = 0, all = 0;
  const ask = (v: number, at: number[]) => { const r = clockIn(screen(tell(v), at), digits); all++; if (r === v) read++; else assert.equal(r, null, `${tell(v)} read as ${r === null ? null : tell(r)}`); };
  for (let v = 600; v < 3600; v += 37) ask(v, LONG); for (const m of [11, 12, 18, 19]) for (let v = m * 60 + 10; v < m * 60 + 40; v += 3) for (const by of [-2, -1, 1]) ask(v, LONG.map((x) => x + by)); for (const at of SHORT) for (let v = 3; v < 600; v += 23) ask(v, at);
  // The digits come from pictures 720 dots tall made bigger: a few are too blurred to read, and then it says nothing.
  assert.ok(read >= all * 0.8, `${read} of ${all} read`);
});
