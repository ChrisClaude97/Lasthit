/** Points 12 and 16 to 21 of the owner's list of December 28, 2026: what the overlay says, by position, and what to pick. */
import { zoneText } from '../src/zone/text';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { png } from '../pipeline/png';
import { medalOf, pickNow } from '../src/draft/now';
import { chips, forPos, notIn, SHOWS, START, cells, tidy, usual, type World } from '../src/overlay/cells';
import { held, hold, HALVES, picksIn, type Pick } from '../src/scan/picks';
import { TIP_HANDS } from '../src/scan/keys';
import { bytes, FACE, rows, type Marks, type Pic } from '../src/scan/see';
import { SCROLL, scrollIn } from '../src/tips/read';
import { plays, type Moment } from '../src/tips/plays';
import { somePick, tidyTips, TIPS, turnTip } from '../src/tips/set';
import { tipText } from '../src/tips/text';
import { runeAt } from '../src/tips/tips';
import { glyphs, type Match } from '../src/timings';
import { margin, pair } from '../src/stats';
import type { Hero, Snapshot, StaticData } from '../src/types';

const HERE = import.meta.dirname, src = (f: string) => readFileSync(`${HERE}/../${f}`, 'utf8'), stat: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), marks: Marks = readJson('src/data/marks.json');
const byId = new Map<number, Hero>(stat.heroes.map((h) => [h.id, h])), id = (k: string) => stat.heroes.find((h) => h.key === k)!.id, cut = (p: Pic, x: number, y: number, w: number, h: number): Pic => { const data = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) data.set(p.data.subarray(((y + j) * p.w + x) * 4, ((y + j) * p.w + x + w) * 4), j * w * 4); return { w, h, data }; };

test('the enemy fortification: two uses, and each one is back six minutes after it was spent', () => {
  assert.deepEqual(glyphs([], 600), { left: 2, back: null }); const one = glyphs([600], 700); assert.equal(one.left, 1); assert.equal(one.back, 960); assert.equal(glyphs([600], 961).left, 2); assert.equal(glyphs([600, 620], 700).left, 0);
});
test('each position starts with what is useful to it, and whoever has chosen keeps their choice', () => {
  const two = usual(2), one = usual(1), five = usual(5); assert.ok(two.show.includes('power') && !two.show.includes('lotus')); assert.ok(one.show.includes('lotus') && !one.show.includes('power') && one.till!.lotus === 20); assert.ok(five.show.includes('sky') && !five.show.includes('power'));
  for (const p of [0, 1, 2, 3, 4, 5]) for (const k of ['roshan', 'tormentor', 'aegis', 'glyph', 'ult', 'bkb'] as const) assert.ok(usual(p).show.includes(k), `${p} ${k}`);
  assert.deepEqual(forPos(START, 4).show, usual(4).show); const old = tidy({ show: ['ult'] }); assert.equal(old.own, true); assert.deepEqual(forPos(old, 4).show, ['aegis', 'glyph', 'ult'].sort((a, b) => SHOWS.indexOf(a as never) - SHOWS.indexOf(b as never)));
  // Somebody who had the nine of before had not chosen: they get the new ones of their position.
  assert.equal(tidy({ show: ['power', 'water', 'bounty', 'wisdom', 'roshan', 'tormentor', 'ult', 'bkb', 'back'] }).own, undefined); assert.deepEqual(tidy(JSON.parse(JSON.stringify(tidy({ till: { sky: 10 }, show: ['sky'], own: true, fade: 60, before: 30 })))), { ...START, show: ['sky'], till: { sky: 10 }, own: true, fade: 60, before: 30 });
});
test('the chips under the portraits are what was marked of each hero, and go out of the row', () => {
  const w = { heroes: new Map(), rival: [11, 12] } as unknown as World, bar = [1, 2, 3, 4, 5, 11, 12, 13, 14, 15], m = { roshan: [600], tormentor: [], glyph: [], holder: { n: 1, id: 12 }, taps: [] } as unknown as Match, list = chips(m, 610, START, w, bar); assert.deepEqual(list.map((x) => [x.i, x.list.map((y) => y.id)]), [[6, ['aegis']]]); assert.equal(list[0].list[0].left, 290);
  const row = cells(m, 610, { ...START, all: true }, w).list; assert.ok(row.some((x) => x.id === 'aegis')); assert.ok(!notIn(row, list).some((x) => x.id === 'aegis')); assert.equal(notIn(row, list).length, row.length - 1);
});
test('the rune the middle may have gone for: only around its minute, from 2:00 to 20:00', () => { for (const [t, at] of [[100, 120], [355, 360], [390, 360], [90, null], [420, null], [1195, 1200], [1320, null], [2, null]] as const) assert.equal(runeAt(t), at, String(t)); });
test('the place of the teleport scroll in twelve pictures of real matches: six with it and six without', () => { const p = png(readFileSync(`${HERE}/bags/scrolls.png`)); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) assert.equal(scrollIn(cut(p, i * SCROLL.w, r * SCROLL.h, SCROLL.w, SCROLL.h)), r === 0, `${r} ${i}`); });
test('the reminders: no scroll only once it was seen empty for a while, and never before the lane starts', () => {
  const m = (x: Partial<Moment>): Moment => ({ t: 600, me: byId.get(id('sven'))!, pos: 1, foes: [], goods: stat.items, name: (k: string) => k, items: [], stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false, data: null, plan: null, live: null, ...x } as Moment), has = (x: Partial<Moment>) => plays(m(x)).some((c) => c.id === 'tp');
  assert.ok(has({ tp: 60 })); assert.ok(!has({ tp: 20 })); assert.ok(!has({ tp: 60, t: 100 })); assert.ok(!has({})); for (const c of plays(m({ tp: 60 }))) if (c.id === 'tp') { assert.equal(c.kind, 'remind'); assert.match(c.line[0], /100 de oro/); }
});

const set = { heroes: marks.heroes, faces: rows(bytes(marks.faces), FACE.w * FACE.h) }, pic = png(readFileSync(`${HERE}/picks/bar.png`)), half = (i: number) => cut(pic, 0, i * HALVES[0].h, HALVES[0].w, HALVES[0].h);
test('the heroes taken are read from a real picture of the screen where they are chosen, and empty places stay empty', () => {
  const l = picksIn([half(0), half(1)], set)!; assert.deepEqual(l.map((x) => x.id), [0, 0, 0, 0, 0, ...['axe', 'tinker', 'doom_bringer', 'bane', 'shadow_shaman'].map(id)]); assert.ok(l.slice(5).every((x) => x.taken) && l.slice(0, 5).every((x) => !x.taken));
  assert.deepEqual(picksIn([half(2), half(3)], set)!.map((x) => x.id), Array(10).fill(0)); assert.equal(picksIn([half(1), half(0)], set), null); assert.equal(picksIn([null, half(1)], set), null);
  const dark = { ...half(0), data: new Uint8Array(half(0).data.length) }; assert.equal(picksIn([dark, dark], set), null);
});
test('a hero counts when two looks in a row saw it taken, and one that is only being looked at never does', () => {
  const see = (a: number, taken: boolean): Pick[] => Array.from({ length: 10 }, (_, i) => ({ id: i === 5 ? a : 0, v: 1, next: 0, best: a, taken })); let h = held(); h = hold(h, see(2, true)); assert.equal(h.ids[5], 0); h = hold(h, see(2, true)); assert.equal(h.ids[5], 2); h = hold(h, see(0, true)); assert.equal(h.ids[5], 2); h = hold(hold(held(), see(2, false)), see(2, false)); assert.equal(h.ids[5], 0);
});
test('what to pick: five at most, none already taken, each reason is a number of the guide, and what to avoid really loses', () => {
  const foes = ['axe', 'tinker', 'bane'].map(id), mates = ['sven', 'crystal_maiden'].map(id), stats = stat.heroes.map((h) => ({ id: h.id, '5_pick': 1000 + h.id, '5_win': 500 })), medal = medalOf(stats, 5)!; assert.equal(medalOf(stats, null), null); assert.equal(medalOf([{ id: 1, '8_pick': 0, '8_win': 0 }], 8), null);
  for (const pos of [0, 1, 2, 3, 4, 5]) {
    const o = { foes, mates, pos, own: [{ id: id('lion'), n: 6, won: 4 }], fav: [id('juggernaut'), id('pudge')], medal } as never, x = pickNow(snap, byId, o); assert.ok(x.list.length > 0 && x.list.length <= 5, String(pos)); assert.equal(new Set(x.list.map((c) => c.id)).size, x.list.length);
    for (const c of x.list) { assert.ok(![...foes, ...mates].includes(c.id)); if (c.vs) { const e = pair(snap, c.id, c.vs.id, 'vs')!; assert.deepEqual([e.n, e.wr], [c.vs.n, c.vs.wr]); assert.ok(e.wr > 0.5 && foes.includes(c.vs.id)); } if (c.al) assert.ok(mates.includes(c.al.id) && pair(snap, c.id, c.al.id, 'al')!.wr === c.al.wr); assert.equal(c.medal![0], 1000 + c.id); }
    for (const b of x.avoid) { assert.ok(foes.includes(b.by) && b.wr + margin(b.n) < 0.5 && !x.list.some((c) => c.id === b.id)); } assert.ok(x.danger && foes.includes(x.danger.id));
  }
  assert.equal(pickNow(snap, byId, { foes: [], mates: [], pos: 1, own: [], fav: [], medal: null }).danger, null);
});
test('the card for the picks says it was not tried in a real match, can be turned off, and only looks at the bar everybody sees', () => {
  assert.match(zoneText.es.untested, /sin probar en una clasificatoria real/); assert.match(zoneText.en.untested, /hasn't been tried in a real ranked match/); assert.equal(somePick(tidyTips({ v: 3, on: true, off: [], picks: false })), false); assert.equal(somePick(tidyTips({ v: 3, on: true, off: [], picks: true })), true); assert.equal(somePick(turnTip(turnTip(TIPS, 'pick', false), 'ban', false)), false); assert.ok(TIP_HANDS.includes('side'));
  for (const p of HALVES) assert.ok(p.y === 0 && p.h < 80, 'the names under the portraits are not copied'); assert.match(src('src/tips/Picks.tsx'), /state !== 'on'/); assert.doesNotMatch(src('src/tips/Picks.tsx'), /players\/|recentMatches/);
});
