import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { png } from '../pipeline/png';
import { actOf, clean, EMPTY, give, keyName, PAD, pressed, usedByDota, vk } from '../src/scan/keys';
import { look, mind, next, teams, type Look } from '../src/scan/match';
import { laneOf, move, rivals } from '../src/scan/order';
import { bytes, clockIn, DIGIT, DIGITS, FACE, Grey, heroesIn, mineIn, rows, sideIn, SKILL, type Marks, type Pic, type Seen } from '../src/scan/see';

const HERE = import.meta.dirname, read = (f: string) => JSON.parse(readFileSync(`${HERE}/${f}`, 'utf8')), facts = read('../src/data/static.json'), marks = read('../src/data/marks.json') as Marks;
const id = (k: string) => { const h = facts.heroes.find((x: { key: string }) => x.key === k); assert.ok(h, k); return h.id as number; }, ids = (s: string) => s.split(' ').map(id);
const set = { heroes: marks.heroes, faces: rows(bytes(marks.faces), FACE.w * FACE.h) }, skills = rows(bytes(marks.skills), SKILL.w * SKILL.h), digits = rows(bytes(DIGITS), DIGIT.w * DIGIT.h);
/** What a person reads on Valve's own seven screenshots of the game. Side: only where the green marks of a ready ultimate show. */
const SCREENS: Record<string, { all: string; clock: number; side: 0 | 1 | null; me: string }> = {
  '27b634': { all: 'tiny sniper juggernaut lion chaos_knight jakiro bloodseeker luna kunkka sven', clock: 55, side: null, me: 'tiny' },
  '7ab506': { all: 'zuus jakiro drow_ranger bounty_hunter lich pudge lion viper sand_king juggernaut', clock: 997, side: 1, me: 'pudge' },
  '86d675': { all: 'lion faceless_void drow_ranger bounty_hunter lich tidehunter clinkz viper sand_king juggernaut', clock: 1070, side: 1, me: 'tidehunter' },
  ad8eee: { all: 'faceless_void tidehunter viper necrolyte witch_doctor lion tidehunter drow_ranger dragon_knight sven', clock: 675, side: null, me: 'faceless_void' },
  b33a65: { all: 'lina windrunner viper tidehunter pudge drow_ranger skeleton_king bounty_hunter oracle chaos_knight', clock: 856, side: null, me: 'lina' },
  c91183: { all: 'earthshaker juggernaut viper lich vengefulspirit windrunner drow_ranger tidehunter skeleton_king sven', clock: 40, side: null, me: 'windrunner' },
  f9ebaf: { all: 'juggernaut drow_ranger dragon_knight witch_doctor axe tidehunter lion sniper sven vengefulspirit', clock: 72, side: null, me: 'juggernaut' },
};
/** Valve drew these two again after the pictures were taken. */
const REDRAWN = ids('drow_ranger lina');
/** The two strips of a saved screenshot, on a screen of another height. */
function strip(name: string, H = 1080) {
  const p = png(readFileSync(`${HERE}/screens/${name}.png`)), s = H / 1080, part = (y: number, w: number, h: number): Pic => { const W = Math.round(w * s), T = Math.round(h * s), data = new Uint8Array(W * T * 4); for (let j = 0; j < T; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 4; c++) { const X = Math.min(w - 1, i / s), Y = Math.min(h - 1, j / s), x = Math.floor(X), z = Math.floor(Y), a = X - x, b = Y - z, v = (m: number, n: number) => p.data[((y + Math.min(h - 1, n)) * p.w + Math.min(w - 1, m)) * 4 + c]; data[(j * W + i) * 4 + c] = (v(x, z) * (1 - a) + v(x + 1, z) * a) * (1 - b) + (v(x, z + 1) * (1 - a) + v(x + 1, z + 1) * a) * b; } return { w: W, h: T, data }; };
  const top = part(0, 880, 60), low = part(60, 480, 80); return { pic: top, top: { g: new Grey(top), s, cx: 440 * s, top: 0 }, low: { g: new Grey(low), s, cx: 240 * s, top: -930 * s } };
}
test('every hero has its mark, and every mark is of the size the reader expects', () => {
  // A hero that Valve has just added may still be without a picture: the rest work all the same.
  assert.ok(facts.heroes.filter((h: { id: number }) => !marks.heroes.includes(h.id)).length <= 2);
  assert.equal(set.faces.length, marks.heroes.length * FACE.w * FACE.h); assert.equal(skills.length, marks.owners.length * SKILL.w * SKILL.h); assert.equal(digits.length, 10 * DIGIT.w * DIGIT.h);
  assert.deepEqual(readdirSync(`${HERE}/screens`).sort(), Object.keys(SCREENS).map((k) => `${k}.png`).sort());
});
for (const H of [1080, 1440, 900]) test(`the seven screenshots of Valve on a screen ${H} dots tall: heroes, clock, side and own hero`, () => {
  let right = 0, unsure = 0, mine = 0;
  for (const [name, x] of Object.entries(SCREENS)) {
    const { pic, top, low } = strip(name, H), seen = heroesIn(top, set);
    ids(x.all).forEach((h, i) => { if (!seen[i].id) { unsure++; assert.ok(REDRAWN.includes(h) || seen[i].v < 0.8, `${name} ${i}`); } else { assert.equal(seen[i].id, h, `${name}, place ${i + 1}`); right++; } });
    assert.equal(clockIn(top, digits), x.clock, `clock of ${name}`); assert.equal(sideIn(top, pic), x.side, `side of ${name}`);
    const me = mineIn(low, seen.map((s) => s.id || s.best), marks.owners, skills); if (me) { assert.equal(me.id, id(x.me), name); mine++; }
  }
  assert.ok(right >= 62, `${right} of 70`); assert.equal(right + unsure, 70); assert.ok(mine >= 5, `${mine} of 7`);
});
test('a picture without the game says nothing', () => {
  const w = 880, h = 60, flat = new Uint8Array(w * h * 4).fill(90), noise = Uint8Array.from({ length: w * h * 4 }, (_, i) => (i * 7919 + ((i * i) >> 5)) & 255);
  for (const data of [flat, noise]) { const f = { g: new Grey({ w, h, data }), s: 1, cx: 440, top: 0 }; assert.ok(heroesIn(f, set).every((x) => !x.id)); assert.equal(clockIn(f, digits), null); assert.equal(sideIn(f, { w, h, data }), null); }
});

const seen = (l: number[], v = 0.95): Seen[] => l.map((x) => ({ id: x, v, next: 0.3, best: x || 1, cut: new Float32Array(0) }));
const A = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], at = (s: number, clock: number | null, l = A, more: Partial<Look> = {}): Look => ({ at: s * 1000, seats: seen(l), side: null, mine: null, clock, ...more });
test('a match: heroes at the first look, the clock at the second, your side when it shows', () => {
  let m = look(mind(), at(0, 30)); assert.deepEqual(m.found!.ids, A); assert.equal(m.found!.clock, null); assert.equal(teams(m.found!), null);
  m = look(m, at(3, 33, A, { mine: 7 })); assert.deepEqual(m.found!.clock, { sec: 33, at: 3000, still: false });
  m = look(m, at(6, 36, A, { mine: 7 })); assert.equal(m.found!.me, 7); assert.equal(m.found!.side, 1); assert.deepEqual(teams(m.found!), { foes: [1, 2, 3, 4, 5], mates: [6, 8, 9, 10], me: 7 }); assert.equal(next(m), 20);
});
test('before the horn the clock goes down: it is negative', () => { let m = look(mind(), at(0, 80)); m = look(m, at(3, 77)); assert.equal(m.found!.clock!.sec, -77); assert.equal(m.found!.clock!.still, false); });
test('a panel opened in the middle of a pause still gets the clock, so the keys work', () => {
  let m = mind(); for (const s of [0, 1.5, 3]) m = look(m, at(s, 997)); assert.deepEqual(m.found!.clock, { sec: 997, at: 3000, still: true }); for (const s of [4.5, 6]) m = look(m, at(s, 998 + (s - 4.5) / 1.5)); assert.equal(m.found!.clock!.still, false);
});
test('a paused game stands still, and goes on from there', () => {
  let m = look(look(mind(), at(0, 600)), at(3, 603)); m = look(m, at(23, 605)); m = look(m, at(27, 605)); assert.deepEqual(m.found!.clock, { sec: 605, at: 27000, still: true });
  m = look(m, at(30, 606)); assert.equal(m.found!.clock!.still, true, 'it moved less than the time that passed: not sure yet'); m = look(m, at(32, 608)); assert.equal(m.found!.clock!.still, false);
});
test('a wrong clock alone changes nothing', () => { let m = look(look(mind(), at(0, 600)), at(3, 603)); const was = m.found!.clock; m = look(m, at(23, 163)); assert.deepEqual(m.found!.clock, was); });
test('two looks with three other heroes are another match; one is not', () => {
  let m = look(look(mind(), at(0, 30)), at(3, 33)); const B = [11, 12, 13, 14, 15, 6, 7, 8, 9, 10];
  m = look(m, at(23, 53, B)); assert.deepEqual(m.found!.ids, A); assert.equal(m.found!.match, 1); m = look(m, at(26, 5, B)); assert.deepEqual(m.found!.ids, B); assert.equal(m.found!.match, 2); assert.equal(m.found!.clock, null);
});
test('looking at an enemy for a moment does not make it yours', () => { let m = mind(); for (const [s, x] of [[0, 7], [3, 7], [6, 7], [9, 2], [12, 2]] as const) m = look(m, at(s, s, A, { mine: x })); assert.equal(m.found!.me, 7); });
test('a doubtful portrait waits for a second look, and an unknown one stays a question', () => {
  const l = at(0, 10); l.seats[2] = { ...l.seats[2], v: 0.82 }; l.seats[4] = { ...l.seats[4], id: 0 }; let m = look(mind(), l); assert.deepEqual(m.found!.ids, [1, 2, 0, 4, 0, 6, 7, 8, 9, 10]); m = look(m, { ...l, at: 3000, clock: 13 }); assert.deepEqual(m.found!.ids, [1, 2, 3, 4, 0, 6, 7, 8, 9, 10]);
});
test('menus and the end of the match keep what was found', () => { let m = look(look(mind(), at(0, 30)), at(3, 33)); m = look(m, at(6, null, Array(10).fill(0))); m = look(m, at(9, null, Array(10).fill(0))); assert.deepEqual(m.found!.ids, A); assert.equal(next(m), 5); });

test('rival 1 to 5 by the position they are played in, and a wrong one is put right by hand', () => {
  const snap = read('../src/data/snapshot.json'), foes = ids('crystal_maiden pudge antimage zuus axe'), l = rivals(snap, foes), n = (k: string, x = l) => x.find((y) => y.id === id(k))!.n; assert.deepEqual(l.map((x) => x.n), [1, 2, 3, 4, 5]); assert.equal(n('antimage'), 1); assert.equal(n('zuus'), 2); assert.equal(n('axe'), 3); assert.equal(n('crystal_maiden'), 5);
  const moved = rivals(snap, foes, move(l, id('pudge'), 2)); assert.equal(n('pudge', moved), 2); assert.equal(n('zuus', moved), 4); assert.equal(n('antimage', moved), 1); assert.deepEqual(rivals(snap, foes, {}, true).map((x) => x.id), foes); assert.deepEqual(rivals(snap, [], {}), []); assert.equal(rivals(snap, foes.slice(0, 2)).length, 2);
  const lane = laneOf(snap, id('juggernaut'), ids('lina tidehunter lion lich'), foes); assert.equal(lane.pos, 1); assert.deepEqual(lane.rival.sort(), ids('axe pudge').sort()); assert.deepEqual(laneOf(snap, id('lina'), ids('juggernaut tidehunter lion lich'), foes), { pos: 2, rival: ids('zuus') });
});
test('keys: one key does one thing, and only keys that Windows knows are kept', () => {
  let k = give(EMPTY, '1ult', { code: 'KeyJ' }); k = give(k, '2back', { code: 'KeyJ' }); assert.deepEqual(k.b, { '2back': { code: 'KeyJ' } }); k = give(k, '2bkb', { code: 'KeyJ', ctrl: true }); assert.equal(Object.keys(k.b).length, 2); assert.deepEqual(give(k, '2back', null).b, { '2bkb': { code: 'KeyJ', ctrl: true } });
  assert.deepEqual(clean({ b: { '1ult': { code: 'Numpad1' }, '9ult': { code: 'KeyA' }, '2ult': { code: 'Escape' }, '3ult': 'KeyA', undo: { code: 'F9', alt: 1, x: 2 } }, bar: 1 }), { b: { '1ult': { code: 'Numpad1' }, undo: { code: 'F9', alt: true } }, bar: true });
  for (const x of [null, 4, 'a', [], {}, { b: null }]) assert.deepEqual(clean(x), { b: {} });
});
test('keys: names, numbers of Windows and presses', () => {
  assert.equal(vk('KeyA'), 0x41); assert.equal(vk('Digit7'), 0x37); assert.equal(vk('Numpad1'), 0x61); assert.equal(vk('F9'), 0x78); assert.equal(vk('Escape'), 0); assert.equal(vk('F25'), 0);
  assert.equal(keyName({ code: 'Numpad1', ctrl: true }, 'es'), 'Ctrl + Num 1'); assert.equal(keyName({ code: 'KeyG', shift: true }, 'es'), 'Mayús + G'); assert.equal(keyName({ code: 'Space' }, 'en'), 'Space');
  const e = { ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }; assert.equal(pressed({ ...e, code: 'ControlLeft', ctrlKey: true }), null); assert.deepEqual(pressed({ ...e, code: 'Numpad3', altKey: true }), { code: 'Numpad3', alt: true });
  assert.equal(actOf({ b: PAD }, { code: 'Numpad3', alt: true }), '3back'); assert.equal(actOf({ b: PAD }, { code: 'Numpad3', shift: true }), null); assert.equal(new Set(Object.values(PAD).map((b) => JSON.stringify(b))).size, 18);
  assert.ok(usedByDota({ code: 'KeyQ' })); assert.ok(!usedByDota({ code: 'Numpad1' })); assert.ok(Object.values(PAD).every((b) => !usedByDota(b)));
});
