import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Step } from '../pipeline/fetch';
import { posts, sights, walks } from '../pipeline/sights';
import { check } from '../pipeline/validate';
import { away, campAt, CAMPS, fromSpot, groundOf, MARKS, near, place, zoneOf, type Camp, type Dot, type Side } from '../src/map/places';
import { lap } from '../src/map/routes';
import { maps } from '../src/map/text';
import type { Snapshot, StaticData } from '../src/types';

const cell = ([x, y]: Dot): [number, number] => [(x - 50) / 0.73712 + 128, 127.75 - (y - 50) / 0.73712], inside = ([x, y]: Dot) => x >= 0 && x <= 100 && y >= 0 && y <= 100;

test('places sit on the picture: the middle of the map, both bases, camps and landmarks on their own side', () => {
  assert.deepEqual(place(128, 127.75), [50, 50]); assert.deepEqual(fromSpot(50, 50).map(Math.round), [50, 50]);
  const [x, y] = place(80, 80); assert.ok(x < 50 && y > 50, 'Radiant is at the bottom left');
  for (const side of ['r', 'd'] as const) for (const [k, p] of Object.entries(CAMPS[side])) {
    assert.ok(inside(p), `${side} ${k}`); assert.equal(campAt(p)?.camp, k); assert.equal(campAt(p)?.side, side); const [cx, cy] = cell(p); assert.notEqual(zoneOf(cx, cy, side === 'r'), 2, `${side} ${k} is on the enemy half`);
  }
  for (const [, p] of MARKS) assert.ok(inside(p));
  for (const [m, p] of MARKS) if (m === 'roshan' || m === 'power') assert.equal(groundOf(p), null, `${m} is in the river`);
  // The camps beside the safe lanes are each side's own ground, and so is the lane beside them: the border is no straight diagonal.
  for (const k of ['small', 'large'] as const) assert.deepEqual([groundOf(CAMPS.r[k]), groundOf(CAMPS.d[k])], ['r', 'd'], k); assert.equal(groundOf([87, 78]), 'r'); assert.equal(groundOf([13, 22]), 'd'); assert.equal(groundOf([87, 60]), 'd'); assert.equal(groundOf([13, 40]), 'r');
  assert.deepEqual([zoneOf(100, 100, true), zoneOf(128, 128, true), zoneOf(150, 150, true), zoneOf(100, 100, false), zoneOf(150, 150, false)], [0, 1, 2, 2, 0]);
  for (const [i] of Array(400).entries()) { const n = near([(i % 20) * 5, Math.floor(i / 20) * 5]); assert.ok('mark' in n || 'camp' in n || n.lane); }
});

const at = (side: Side, camp: Camp, dx = 0) => { const [x, y] = cell(CAMPS[side][camp]); return `${Math.round(x) + dx}:${Math.round(y)}`; };
test('wards are counted by moment and part of the map, with the middle second and how long they lasted', () => {
  const p = (m: number, s: number, wards: string[], sens: string[]) => ({ m, s, wards: wards.join(','), sens: sens.join(',') }), all = Array.from({ length: 10 }, (_, m) => [
    p(m, 0, [`${300 + m}:90:90:${660 + m}`, '-60:128:128', '2400:160:160:2500'], [`${40 + m}:${at('d', 'small')}:${100 + m}`]), p(m, 130, [`700:160:160`], [`20:${at('d', 'small', 1)}:440`, `200:${at('d', 'small')}`])]).flat();
  const { vision: v, blocks: b } = sights(all, 10); assert.ok(v && b);
  assert.deepEqual(v.r.obs[1].map((z) => z.n), [10, 0, 0]); assert.deepEqual(v.r.obs[1][0].l, [[90, 90, 10, 304, 360, 10, 10]], 'and how many of them we know the end of, and how many lasted that long');
  assert.deepEqual(v.r.obs[0][1].l[0], [128, 128, 10, -60, null, 0, 0], 'no end known, so none is said'); assert.equal(v.r.obs[4][2].l[0][4], 100); assert.equal(v.d.obs[2][0].n, 10, 'the same place is Dire’s own half');
  assert.deepEqual(b.r.map((x) => [x[0], x[1], x[2]]), [['d', 'small', 10]]); assert.equal(b.r[0][3][0][3], 44); assert.equal(b.d[0][3][0][2], 10, 'a sentry after the first creeps is no early block');
  assert.deepEqual(sights([p(1, 0, ['1:90:90'], [])], 1), {}, 'without sentries nothing is written');
});
test('two spots are clearly apart, and a place used a few times is not a spot', () => {
  const w = (n: number, x: number, y: number) => Array.from({ length: n }, (_, m) => ({ m, t: 10, x, y, life: null }));
  assert.deepEqual(posts([...w(20, 100, 100), ...w(9, 104, 100), ...w(12, 120, 100), ...w(7, 150, 150)]).map((p) => [p[0], p[2]]), [[100, 20], [120, 12]]);
});
test('where farmers stand: shares of the time of winners and losers', () => {
  const s = (won: boolean, x: number, y: number, n: number): Step => ({ rad: true, role: 1, won, x, y, n } as Step), w = walks([s(true, -1, -1, 2), s(false, -1, -1, 2), s(true, 90, 90, 300), s(true, 160, 160, 100), s(false, 90, 90, 400)]).r[1];
  assert.deepEqual([w.n, w.sec, w.won, w.lost], [[2, 2], 200, [0.75, 0, 0.25], [1, 0, 0]]); assert.deepEqual(walks([s(true, -1, -1, 2)]).r, {});
});

test('routes: start and end in a wave, defensive camps are your own and aggressive ones are theirs', () => {
  for (const side of ['r', 'd'] as const) for (const deep of [false, true]) {
    const l = lap(side, deep), camps = l.filter((x) => x.camp), name = `${side} ${deep}`; assert.ok(l[0].wave && l[l.length - 1].wave && l.every((x) => inside(x.at)), name);
    assert.ok(camps.length >= 3 && camps.every((x) => (x.side === side) === !deep), name);
    for (let i = 1; i < l.length; i++) assert.ok(away(l[i].at, l[i - 1].at) < 26, `${name}: step ${i} is too long`);
    for (const x of l) { const z = zoneOf(...cell(x.at), side === 'r'); assert.ok(deep ? z >= 1 : z <= 1, `${name}: ${x.wave ?? x.camp} is on the wrong half`); }
  }
});
test('map words: both languages say the same things, and every place has a name', () => {
  const shape = (v: unknown): unknown => (typeof v === 'function' ? 'f' : Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v);
  assert.deepEqual(shape(maps.es), shape(maps.en));
  for (const w of Object.values(maps)) { for (const k of Object.keys(CAMPS.r) as Camp[]) assert.ok(w.camps[k]); for (const [m] of MARKS) assert.ok(w.marks[m]); assert.doesNotMatch(JSON.stringify(w), /—|–|!/); }
  assert.equal(maps.es.at('15:52'), 'sobre el 15:52'); assert.equal(maps.es.at(maps.es.before(17)), '17 s antes del 0:00');
});
test('the published map adds up, and a broken one is not let through', () => {
  const snap: Snapshot = JSON.parse(readFileSync('src/data/snapshot.json', 'utf8')), facts: StaticData = JSON.parse(readFileSync('src/data/static.json', 'utf8')), v = snap.game?.vision; if (!v || !snap.game?.blocks) return;
  assert.equal(v.n, snap.game.n); for (const s of ['r', 'd'] as const) { assert.equal(v[s].obs.length, 5); assert.equal(v[s].sen.length, 5); assert.ok(snap.game.blocks[s].length); }
  const bad = structuredClone(snap); bad.game!.blocks!.r[0][2] = snap.game.n + 1; assert.ok(check(bad, facts).some((x) => x.startsWith('map:')));
});
