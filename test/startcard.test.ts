import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { opening, priceOf, type Out } from '../pipeline/opening';
import { planOf } from '../src/coach/coach';
import { plays, type Moment } from '../src/tips/plays';
import type { Notes, Snapshot, StaticData } from '../src/types';

const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json');
const heroes = new Map(facts.heroes.map((h) => [h.id, h])), price = priceOf(facts.items, notes.parts);
const many = (n: number, set: string): Out[] => Array.from({ length: n }, () => ({ set, won: true }));

test('optional starting purchase: next whole set repeated enough in the position, fitting 600; otherwise none', () => {
  const best = 'branches*2,circlet*2,faerie_fire,tango', alt = 'branches*2,circlet,quelling_blade,slippers,tango';
  const o = opening([...many(29, best), ...many(20, alt)], price)!;
  assert.equal(o.alt?.same, 20); assert.ok(o.alt!.gold <= 600); assert.deepEqual(o.alt!.l.map((x) => x[0]), ['branches', 'circlet', 'quelling_blade', 'slippers', 'tango']);
  const thin = opening([...many(29, best), ...many(5, alt)], price)!;
  assert.equal(thin.alt, undefined, 'too few repeats: SIN DATO, not invented');
});

test('level 1 point comes from this position games with its share', () => {
  const pa = heroes.get(44)!;
  const plan = planOf({ snap, hero: pa, pos: 1, us: [], them: [], heroes, items: facts.items, purposes: facts.purposes });
  assert.ok(plan.firstPoint, 'PA pos 1 has a first point');
  assert.ok(plan.firstPoint!.tot >= 15 && plan.firstPoint!.n <= plan.firstPoint!.tot);
  console.log(`PA pos1 first point: ${plan.firstPoint!.a.en} ${plan.firstPoint!.n}/${plan.firstPoint!.tot} = ${Math.round((100 * plan.firstPoint!.n) / plan.firstPoint!.tot)}%`);
});

test('pre-horn tip carries best, optional and level 1 spell for the overlay card', () => {
  const pa = heroes.get(44)!;
  const plan = planOf({ snap, hero: pa, pos: 1, us: [], them: [], heroes, items: facts.items, purposes: facts.purposes });
  assert.ok(plan.g?.start.length);
  const m: Moment = { t: -30, me: pa, pos: 1, foes: [], goods: facts.items, name: (k) => facts.items[k]?.en ?? k, items: [], stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false, data: null, plan, live: null };
  const start = plays(m).find((x) => x.id === 'start')!;
  assert.ok(start.start?.best.length); assert.ok(start.start!.gold <= 600);
  assert.match(start.line[0], /Nivel 1:/); assert.match(start.why[0], /Compra inicial pos\. 1/);
  assert.ok(start.start!.spell && start.start!.spell.pct > 0 && start.start!.spell.pct <= 100);
});
