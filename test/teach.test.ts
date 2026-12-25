/** The combo step by step, "what to do" in Lane and Farm, the texts of both languages, the whole talent words, the addresses and the ultimate marked too soon. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { written, shortened } from '../pipeline/words';
import * as clear from '../src/clearText';
import facts from '../src/data/static.json';
import { chain } from '../src/hero/chain';
import { addressOf, asQuery, fromQuery, pageOf, SLUGS } from '../src/nav';
import { EARLY, NO_BKB, tooSoon } from '../src/panel/live';
import { teach } from '../src/teachText';
import type { Hero } from '../src/types';

const heroes = facts.heroes as unknown as Hero[], hero = (n: string) => heroes.find((h) => h.name === n)!, read = (f: string) => readFileSync(f, 'utf8');
const shape = (x: unknown): unknown => (typeof x === 'function' ? `f${x.length}` : Array.isArray(x) ? x.map(shape) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);

test('the combo begins by holding the enemy, puts the damage inside and never runs backwards', () => {
  const axe = chain(hero('Axe'), (a) => (a.key === 'W' ? 0.2 : a.key === 'R' ? 0.08 : 0))!;
  assert.deepEqual(axe.steps.map((x) => x.a.key), ['Q', 'W', 'R']); assert.equal(axe.steps[0].what, 'hold'); assert.ok(axe.out < axe.held && axe.left > 0);
  let some = 0;
  for (const h of heroes) {
    const x = chain(h, () => 0.1); if (!x) continue; some++;
    x.steps.forEach((s, i) => assert.ok(!i || s.at >= x.steps[i - 1].at, `${h.name}: ${s.a.code}`)); assert.equal(new Set(x.steps.map((s) => s.a.code)).size, x.steps.length, h.name);
    assert.ok(x.held >= 0 && x.left >= 0 && x.out >= 0, h.name);
  }
  assert.ok(some > 60, `${some} heroes with a combo`); assert.equal(chain(hero('Invoker'), () => 0.1), null, 'its spells come from orbs: no invented order');
  // A skill that does no damage in real games is not sold as damage.
  assert.ok(!chain(hero('Axe'), () => 0)!.steps.some((s) => s.what === 'damage'));
});

test('talents in Spanish keep no word cut in half', () => {
  assert.equal(written('+8 % de vel. de mov. por Sed de B. activa', ['Sed de Batalla']), '+8 % de velocidad de movimiento por Sed de Batalla activa'); assert.ok(shortened('más vel. de ataque')); assert.ok(!shortened('más velocidad de ataque.'));
  assert.ok(!JSON.stringify(facts.heroes).includes('Sed de B.'));
});

test('the new texts say the same things in both languages', () => { assert.deepEqual(shape(teach.es), shape(teach.en)); assert.deepEqual(shape(clear.es), shape(clear.en)); });

test('every page that can be shared has an address, and the address opens it again', () => {
  const axe = hero('Axe').id;
  for (const p of [{ k: 'hero', id: axe }, { k: 'guides', hero: axe }, { k: 'write', hero: axe }, { k: 'write' }, { k: 'feedback', kind: 'idea' }, { k: 'panel' }] as Parameters<typeof addressOf>[0][]) {
    const at = addressOf(p, heroes); assert.notEqual(at, '/', p!.k); assert.deepEqual(pageOf(at, heroes), p, at);
  }
  assert.equal(SLUGS.length, 11); assert.equal(new Set(SLUGS).size, 11);
  const q = asQuery({ foes: 'axe,pudge', pos: 2, me: '', side: false }); assert.equal(fromQuery(q)('foes'), 'axe,pudge'); assert.equal(fromQuery(q)('pos'), '2'); assert.ok(!q.includes('me=') && !q.includes('side'));
});

test('an ultimate marked before anybody can have it asks first, unless its level is set', () => {
  const m = { zero: 0, held: null, roshan: [], tormentor: [] };
  assert.ok(tooSoon(m, 5, 'ult', 1)); assert.ok(!tooSoon(m, 5, 'ult', EARLY)); assert.ok(tooSoon(m, 5, 'bkb', 1)); assert.ok(!tooSoon(m, 5, 'bkb', NO_BKB)); assert.ok(!tooSoon(m, 5, 'back', 1)); assert.ok(!tooSoon({ ...m, lv: { 5: 1 } }, 5, 'ult', 1));
});

test('nobody is given a position they did not choose', () => {
  assert.ok(!/roles\.length === 1 \? /.test(read('src/store.tsx')), 'the saved role is offered as a chip, never put in by itself');
  for (const f of ['src/screens/Draft.tsx', 'src/panel/Pick.tsx']) assert.ok(read(f).includes('t.tc.draft.ask'), f);
});
