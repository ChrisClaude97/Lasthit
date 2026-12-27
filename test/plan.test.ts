import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { far, nearest, steps } from '../src/near';
import { farmers, gamePlan, heroPlan, reach, seats } from '../src/plan';
import { drafts } from '../src/draftText';
import type { Notes, Snapshot, StaticData } from '../src/types';
const PARTS = (JSON.parse(readFileSync('src/data/notes.json', 'utf8')) as Notes).parts;

const snap: Snapshot = JSON.parse(readFileSync('src/data/snapshot.json', 'utf8')), facts: StaticData = JSON.parse(readFileSync('src/data/static.json', 'utf8'));
const id = (name: string) => facts.heroes.find((h) => h.name === name)!.id, hero = (name: string) => facts.heroes.find((h) => h.name === name)!, names = (q: string) => nearest(q, facts.heroes, (h) => [h.name]).map((h) => h.name);

test('a name with mistakes finds its hero, and another word finds nobody', () => {
  assert.equal(steps('abc', 'acb'), 1); assert.equal(steps('', 'ab'), 2); assert.equal(steps('same', 'same'), 0);
  for (const [q, h] of [['cristal', 'Crystal Maiden'], ['jugernaut', 'Juggernaut'], ['invoquer', 'Invoker'], ['antimaje', 'Anti-Mage'], ['maiden', 'Crystal Maiden'], ['phantom asasin', 'Phantom Assassin'], ['pugde', 'Pudge'], ['rubik', 'Rubick']] as const) assert.ok(names(q).includes(h), `${q}: ${names(q)}`);
  // Three letters: the owner's own case, and only names that start the same or have the same letters.
  for (const [q, h] of [['aex', 'Axe'], ['xae', 'Axe'], ['puk', 'Puck'], ['svn', 'Sven'], ['kze', 'Kez'], ['jgu', 'Juggernaut']] as const) assert.deepEqual(names(q), [h], q);
  assert.deepEqual(names('lyna'), ['Lina', 'Luna']);
  for (const q of ['zzzz', 'qwerty', 'xx', '...', 'hola que tal']) assert.deepEqual(names(q), [], q);
  assert.equal(far('ab', 'Abaddon'), Infinity, 'two letters are too few to guess');
});

test('five heroes get five positions, the ones they are really played in', () => {
  const team = ['Crystal Maiden', 'Anti-Mage', 'Storm Spirit', 'Tidehunter', 'Rubick'].map(id), s = seats(snap, team);
  assert.deepEqual(s.map((x) => x.id), team); assert.deepEqual([...s.map((x) => x.pos)].sort(), [1, 2, 3, 4, 5]); assert.deepEqual(s.map((x) => x.pos), s.map((x) => x.spot)); assert.equal(s[0].pos, 5); assert.equal(s[1].pos, 1); assert.equal(s[2].pos, 2); assert.equal(s[3].pos, 3);
  // What somebody chose for their own hero goes first.
  const own = seats(snap, team, { [id('Rubick')]: 5 }); assert.equal(own[4].pos, 5); assert.equal(new Set(own.map((x) => x.pos)).size, 5); assert.deepEqual(seats(snap, []), []);
});

test('the length of the match: one team gains what the other loses', () => {
  const a = ['Medusa', 'Centaur Warrunner'].map(id), b = ['Broodmother', 'Lycan'].map(id), x = reach(snap, a, b)!, y = reach(snap, b, a)!;
  assert.ok(Math.abs(x.late + y.late) < 1e-9); assert.ok(x.late > x.off && x.off > 0); x.by.forEach((v, i) => assert.ok(Math.abs(v + y.by[i]) < 1e-9)); assert.equal(x.heroes, 4); assert.equal(reach(snap, a, []), null); assert.equal(reach(snap, [999], b), null);
  const s = (l: number[]) => seats(snap, l); assert.equal(gamePlan(snap, s(a), s(b), facts.items)!.goal, 'late'); assert.equal(gamePlan(snap, s(b), s(a), facts.items)!.goal, 'early'); assert.equal(gamePlan(snap, s(a), [], facts.items), null);
});

test('against a hero that lives off the jungle: block its camps and move before its first big item, with its real numbers', () => {
  const us = seats(snap, ['Juggernaut', 'Puck', 'Mars', 'Lion', 'Crystal Maiden'].map(id)), them = seats(snap, ['Anti-Mage', 'Storm Spirit', 'Tidehunter', 'Rubick', 'Witch Doctor'].map(id)), g = gamePlan(snap, us, them, facts.items)!;
  assert.equal(g.goal, 'early'); const am = snap.heroes[id('Anti-Mage')].rk!, block = g.todo.find((x) => x.k === 'block')!, item = g.todo.find((x) => x.k === 'item')!;
  assert.equal(block.foe, id('Anti-Mage')); assert.equal(block.v, am.farm![1].src.neutral); assert.equal(block.n, am.farm![1].n); assert.deepEqual([item.item, item.at, item.n], [am.big![1].l[0][0], am.big![1].l[0][3], am.big![1].l[0][1]]);
  for (const x of g.todo) { if (x.id) assert.ok(us.some((y) => y.id === x.id), `${x.k} talks about our hero`); if (x.foe) assert.ok(them.some((y) => y.id === x.foe), `${x.k} talks about theirs`); }
  assert.ok(farmers(snap, them, facts.items).every((x) => x.pos <= 3)); assert.equal(new Set(g.todo.map((x) => x.k)).size, g.todo.length, 'no step twice');
});

test('every hero has a plan that says only what its games say', () => {
  const foes = ['Anti-Mage', 'Storm Spirit', 'Tidehunter', 'Rubick', 'Witch Doctor'].map(hero);
  for (const h of facts.heroes) {
    const pos = seats(snap, [h.id])[0].pos, p = heroPlan(snap, h, pos, foes, facts.items, facts.purposes), ids = foes.map((x) => x.id);
    assert.ok(p.real && p.goods && p.learned, h.name); assert.ok(p.duels.every((x) => ids.includes(x.id) && x.e.n > 0)); assert.ok(p.learned.shifts.every((x) => ids.includes(x.foe) && x.n >= 30)); assert.ok(p.tal.every((x) => x.n >= 30 && (typeof x.foe !== 'number' || ids.includes(x.foe))));
    for (const x of [...p.goods.start, ...p.goods.early, ...p.goods.kit, ...p.goods.core, ...p.goods.vs, ...p.goods.out]) { assert.ok(facts.items[x.k] ?? PARTS?.[x.k], x.k); assert.ok(x.n <= p.goods.n && x.now > 0 && x.now < 1.001, `${h.name} ${x.k}`); for (const y of x.proofs) assert.ok(y.n >= 30 && y.took <= y.n && (typeof y.foe !== 'number' || ids.includes(y.foe)), `${h.name} ${x.k}`); }
  }
});

test('the plan is written in both languages, with the same pieces', () => {
  const shape = (x: unknown): unknown => (typeof x === 'function' ? `f${x.length}` : Array.isArray(x) ? x.map(shape) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
  assert.deepEqual(shape(drafts.es), shape(drafts.en));
});
