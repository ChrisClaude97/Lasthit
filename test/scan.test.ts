import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { png } from '../pipeline/png';
import { actOf, clean, EMPTY, give, keyName, PAD, pressed, usedByDota, vk } from '../src/scan/keys';
import { calm, ENOUGH, look, mind, next, QUICK, teams, type Look } from '../src/scan/match';
import { laneOf, move, rivals } from '../src/scan/order';
import { blank, bytes, clockIn, clockIs, DIGIT, DIGITS, FACE, fitted, Grey, heroesIn, mineIn, rows, search, sideIn, SKILL, type Marks, type Pic, type Seen } from '../src/scan/see';
import { es, en } from '../src/scan/text';

const HERE = import.meta.dirname, read = (f: string) => JSON.parse(readFileSync(`${HERE}/${f}`, 'utf8')), facts = read('../src/data/static.json'), marks = read('../src/data/marks.json') as Marks;
const id = (k: string) => { const h = facts.heroes.find((x: { key: string }) => x.key === k); assert.ok(h, k); return h.id as number; }, ids = (s: string) => s.split(' ').map(id);
const set = { heroes: marks.heroes, faces: rows(bytes(marks.faces), FACE.w * FACE.h) }, skills = rows(bytes(marks.skills), SKILL.w * SKILL.h), digits = rows(bytes(DIGITS), DIGIT.w * DIGIT.h);
/** What a person reads on eight pictures of 7.42 games, made Dec 24 2026: five of somebody playing and three replays. ?: a special portrait. Side: only where the game shows it. */
const SCREENS: Record<string, { all: string; clock: number; side: 0 | 1 | null; me: string }> = {
  'radiant-late': { all: 'tiny naga_siren dazzle windrunner lycan winter_wyvern leshrac furion chaos_knight riki', clock: 1720, side: 0, me: '' },
  'dire-dead': { all: 'void_spirit ancient_apparition earthshaker windrunner magnataur marci lycan pangolier chen sven', clock: 994, side: 1, me: 'lycan' },
  'radiant-dead': { all: 'void_spirit nyx_assassin sand_king brewmaster ancient_apparition phantom_lancer beastmaster primal_beast ? ringmaster', clock: 1164, side: 0, me: 'sand_king' },
  'radiant-light': { all: 'ursa arc_warden tusk tinker magnataur tiny silencer ringmaster invoker doom_bringer', clock: 1745, side: 0, me: '' },
  'radiant-special': { all: '? bex void_spirit techies earthshaker primal_beast enigma ? gyrocopter ancient_apparition', clock: 1067, side: 0, me: 'void_spirit' },
  'replay-start': { all: 'necrolyte windrunner wisp luna visage warlock earth_spirit bex ? omniknight', clock: 5, side: null, me: 'bex' },
  'replay-ten': { all: 'rubick huskar grimstroke antimage legion_commander gyrocopter undying life_stealer lone_druid sand_king', clock: 623, side: null, me: 'lone_druid' },
  'replay-short': { all: 'witch_doctor invoker winter_wyvern riki nyx_assassin shadow_shaman ? void_spirit sand_king spirit_breaker', clock: 552, side: null, me: '' },
};
/** The two strips of a saved picture: the bar, and the skills under it. They were 720 dots tall: here, 1080. */
function saved(name: string): Pic {
  const p = png(readFileSync(`${HERE}/screens/${name}.png`)), w = 880, h = 140, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const low = y >= 60, X = Math.min(low ? 319 : p.w - 1, Math.max(0, (x + 0.5) / 1.5 - (low ? 0.5 : 0.83))), Y = low ? 40 + Math.min(52, Math.max(0, (y - 60 + 0.5) / 1.5 - 0.5)) : Math.min(39, Math.max(0, (y + 0.5) / 1.5 - 0.5)), i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, i2 = Math.min(p.w - 1, i + 1), j2 = Math.min(low ? 92 : 39, j + 1); for (let c = 0; c < 4; c++) { const q = (u: number, v: number) => p.data[(v * p.w + u) * 4 + c]; data[(y * w + x) * 4 + c] = Math.round((q(i, j) * (1 - a) + q(i2, j) * a) * (1 - b) + (q(i, j2) * (1 - a) + q(i2, j2) * a) * b); } }
  return { w, h, data };
}
/** The same, on a screen of another height. */
function strip(name: string, H = 1080) {
  const p = saved(name), s = H / 1080, part = (y: number, w: number, h: number): Pic => { const W = Math.round(w * s), T = Math.round(h * s), data = new Uint8Array(W * T * 4); for (let j = 0; j < T; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 4; c++) { const X = Math.min(w - 1, i / s), Y = Math.min(h - 1, j / s), x = Math.floor(X), z = Math.floor(Y), a = X - x, b = Y - z, v = (m: number, n: number) => p.data[((y + Math.min(h - 1, n)) * p.w + Math.min(w - 1, m)) * 4 + c]; data[(j * W + i) * 4 + c] = (v(x, z) * (1 - a) + v(x + 1, z) * a) * (1 - b) + (v(x, z + 1) * (1 - a) + v(x + 1, z + 1) * a) * b; } return { w: W, h: T, data }; };
  const top = part(0, 880, 60), low = part(60, 480, 80); return { pic: top, top: { g: new Grey(top), s, cx: 440 * s, top: 0 }, low: { g: new Grey(low), s, cx: 240 * s, top: -930 * s } };
}
test('every hero has its mark, and every mark is of the size the reader expects', () => {
  // A hero that Valve has just added may still be without a picture: the rest work all the same.
  assert.ok(facts.heroes.filter((h: { id: number }) => !marks.heroes.includes(h.id)).length <= 2);
  assert.equal(set.faces.length, marks.heroes.length * FACE.w * FACE.h); assert.equal(skills.length, marks.owners.length * SKILL.w * SKILL.h); assert.equal(digits.length, 10 * DIGIT.w * DIGIT.h);
  assert.deepEqual(readdirSync(`${HERE}/screens`).sort(), Object.keys(SCREENS).map((k) => `${k}.png`).sort());
});
const names = (s: string) => s.split(' ').map((k) => (k === '?' ? 0 : id(k)));
for (const H of [1080, 1440, 900]) test(`eight pictures of 7.42 games on a screen ${H} dots tall: heroes, clock, side and own hero`, () => {
  let right = 0, mine = 0, blind = 0, wrong = 0; const all = Object.values(SCREENS).flatMap((x) => names(x.all)).filter(Boolean).length;
  for (const [name, x] of Object.entries(SCREENS)) {
    const { pic, top, low } = strip(name, H), seen = heroesIn(top, set);
    names(x.all).forEach((h, i) => { if (seen[i].id) { assert.equal(seen[i].id, h, `${name}, place ${i + 1}`); right++; } });
    const clock = clockIn(top, digits); assert.ok(clock === x.clock || clock === null, `clock of ${name}: ${clock}`); if (clock === null) blind++; assert.equal(sideIn(top, pic), x.side, `side of ${name}`);
    // The one that is counted is recognized even when it can't be read, and another time isn't taken for it.
    assert.ok(clockIs(top, digits, x.clock), `the clock of ${name} is not recognized`); wrong += [2, 5, 13, 60, 300].filter((d) => clockIs(top, digits, x.clock + d)).length;
    const me = mineIn(low, seen.map((s) => s.id || s.best), marks.owners, skills); if (me && x.me) { assert.equal(me.id, id(x.me), name); mine++; }
  }
  assert.ok(right >= all - 2, `${right} of ${all}`); assert.ok(mine >= 4, `${mine} of 5`); assert.ok(blind <= (H < 1080 ? 1 : 0), `${blind} clocks not read`); assert.ok(wrong <= 2, `${wrong} of 40 wrong times taken for the right one`);
});
test('a portrait with the name of the player over it is still known', () => {
  const { pic } = strip('radiant-late'), data = Uint8Array.from(pic.data); for (let y = 21; y < 33; y++) for (let x = 0; x < pic.w; x++) if ((x * 7 + y * 3) % 11 < 5 && (x < 350 || x > 540)) data.fill(235, (y * pic.w + x) * 4, (y * pic.w + x) * 4 + 3);
  const l = heroesIn({ g: new Grey({ ...pic, data }), s: 1, cx: 440, top: 0 }, set); names(SCREENS['radiant-late'].all).forEach((h, i) => assert.ok(!l[i].id || l[i].id === h, `place ${i + 1}`)); assert.ok(l.filter((x) => x.id).length >= 7, `${l.filter((x) => x.id).length} of 10`);
});
test('a picture without the game says nothing', () => {
  const w = 880, h = 60, flat = new Uint8Array(w * h * 4).fill(90), noise = Uint8Array.from({ length: w * h * 4 }, (_, i) => (i * 7919 + ((i * i) >> 5)) & 255);
  for (const data of [flat, noise]) { const f = { g: new Grey({ w, h, data }), s: 1, cx: 440, top: 0 }; assert.ok(heroesIn(f, set).every((x) => !x.id)); assert.equal(clockIn(f, digits), null); assert.equal(sideIn(f, { w, h, data }), null); }
});

/** The bar of a screenshot drawn at another size, lower and a little to a side, in the piece the panel looks at. */
function moved(name: string, size: number, down: number, side: number): Pic {
  const p = saved(name), w = 1000, h = 90, data = new Uint8Array(w * h * 4).fill(60);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x - 500 - side) / size + 440, Y = (y - down) / size; if (X < 0 || Y < 0 || X >= 879 || Y >= 59) continue; const i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, q = (u: number, v: number, c: number) => p.data[(v * p.w + u) * 4 + c]; for (let c = 0; c < 3; c++) data[(y * w + x) * 4 + c] = (q(i, j, c) * (1 - a) + q(i + 1, j, c) * a) * (1 - b) + (q(i, j + 1, c) * (1 - a) + q(i + 1, j + 1, c) * a) * b; }
  return { w, h, data };
}
// Dec 24 2026: with Dota 2 in a window with its title, the panel looked for the match forever.
for (const [what, size, down] of [['a window of 1920 by 1080 with its title', 1080 / 1111, 30], ['a window of 1280 by 720 with its title', 720 / 751, 44.5], ['a screen of 16 by 10', 0.9, 0], ['a screen of 4 by 3', 0.75, 0], ['a bigger bar', 1.1, 0]] as const) test(`the bar is found in ${what}`, async () => {
  for (const [name, k] of [['dire-dead', 0], ['replay-start', 2]] as const) {
    const p = moved(name, size, down, k), f = { g: new Grey(p), s: 1, cx: 500, top: 0 }, fit = await search(f, set, digits); assert.ok(fit, name); const at = fitted(f, fit), l = heroesIn(at, set);
    names(SCREENS[name].all).forEach((h, i) => assert.ok(!l[i].id || l[i].id === h, `${name}, place ${i + 1}`)); assert.ok(l.filter((x) => x.id).length >= 8, name); const clock = clockIn(at, digits); assert.ok(clock === SCREENS[name].clock || (size < 0.8 && clock === null), `${name}: ${clock}`);
  }
});
test('a page that isn\'t the game is never taken for a match, and a black picture is told apart', async () => {
  const w = 1000, h = 90, f = (data: Uint8Array) => ({ g: new Grey({ w, h, data }), s: 1, cx: 500, top: 0 }), black = f(new Uint8Array(w * h * 4)), lines = f(Uint8Array.from({ length: w * h * 4 }, (_, i) => { const x = (i >> 2) % w, y = Math.floor((i >> 2) / w); return x % 90 < 60 && y % 20 < 9 ? (x * 37 + y * 91) & 255 : 20; }));
  assert.ok(blank(black)); assert.ok(!blank(lines)); assert.equal(await search(lines, set, digits), null);
});
test('every way of not seeing the game has its own words, in both languages', () => { for (const x of [es, en]) { const l = [...Object.values(x.no), ...Object.values(x.why)]; assert.equal(l.length, 7); assert.equal(new Set(l).size, 7); assert.ok(l.every((y) => y.length > 30)); } });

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
test('a portrait of a special skin does not keep the whole bar being read for ever: after a minute it is calm, and it still learns the hero later', () => {
  // The owner's own match, Dec 27 2026: nine of ten and no side, because their Pudge wears another face.
  const nine = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10]; let m = mind(), s = 0; for (let i = 0; i < ENOUGH; i++, s += 4) { m = look(m, at(s, 30 + s, nine)); assert.equal(calm(m), false); }
  assert.equal(next(m), 4); m = look(m, at(s, 30 + s, nine)); assert.equal(calm(m), true); assert.equal(next(m), 20); assert.equal(m.found!.ids[0], 0); m = look(m, at(s + 20, 50 + s)); assert.deepEqual(m.found!.ids, A); assert.equal(calm(m), true, 'only the side is missing'); m = look(m, at(s + 40, 70 + s, A, { mine: 7 })); m = look(m, at(s + 60, 90 + s, A, { mine: 7 })); m = look(m, at(s + 80, 110 + s, A, { mine: 7 })); assert.equal(m.found!.side, 1); assert.equal(m.short, 0);
});
test('fewer than six heroes need the clock too', () => {
  const two = [1, 0, 0, 0, 0, 6, 0, 0, 0, 0]; assert.equal(look(mind(), at(0, null, two)).found, null); let m = look(mind(), at(0, 30, two)); m = look(m, at(3, 33, two, { mine: 1 })); m = look(m, at(6, 36, two, { mine: 1 })); assert.deepEqual(teams(m.found!), { foes: [6], mates: [], me: 1 });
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
  assert.equal(actOf({ b: PAD }, { code: 'Numpad3', alt: true }), '3back'); assert.equal(actOf({ b: PAD }, { code: 'Numpad3', shift: true }), null); assert.equal(new Set(Object.values(PAD).map((b) => JSON.stringify(b))).size, 19);
  assert.ok(usedByDota({ code: 'KeyQ' })); assert.ok(!usedByDota({ code: 'Numpad1' })); assert.ok(Object.values(PAD).every((b) => !usedByDota(b)));
});

test('the clock here is the one of the game to a fraction of a second, and a pause does not break it', () => {
  const seats = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, v: 0.95, next: 0, best: i + 1, cut: new Float32Array(0) })), off: number[] = [];
  for (let g = 0; g < 60; g++) {
    // The game's second changes at any point, and the looks never fall at the same point of it.
    const zero = -600_000 - g * 137.3; let m = mind(), at = 0;
    for (let i = 1; i < 14; i++) { const real = (at - zero) / 1000; m = look(m, { at, clock: Math.floor(real), seats, side: 0, mine: 1 }); const k = m.found?.clock; if (i > 6) { assert.ok(k && !k.still); off.push(Math.abs(k.sec + (k.slack ?? 1) / 2 + (at - k.at) / 1000 - real)); } at += (QUICK - ((i * 0.618) % 1)) * 1000; }
  }
  assert.ok(Math.max(...off) < 0.35, `at most ${Math.max(...off).toFixed(2)} s`);
  // Thirty seconds of pause: told, and right again two looks after it.
  let m = mind(); const game = (t: number) => (t < 30_000 ? 600.4 + t / 1000 : t < 60_000 ? 630.4 : 570.4 + t / 1000); let still = 0, last = 9;
  for (let at = 0, i = 1; at < 75_000; at += Math.min(QUICK - ((i++ * 0.618) % 1), next(m)) * 1000) { m = look(m, { at, clock: Math.floor(game(at)), seats, side: 0, mine: 1 }); const k = m.found?.clock; if (k?.still) still++; else if (k) last = Math.abs(k.sec + (k.slack ?? 1) / 2 + (at - k.at) / 1000 - game(at)); }
  assert.ok(still > 5); assert.ok(last < 0.35, `${last}`);
});
