import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { quality, statOnly } from '../src/tips/quality';
import { plays, type Cand, type Moment } from '../src/tips/plays';
import type { StaticData } from '../src/types';

const stat: StaticData = readJson('src/data/static.json');
const cand = (id: string, p: number, line: [string, string]): Cand => ({ id, kind: 'item', p, foe: 0, tone: 'green', line, why: line });

test('stat-only tips are rejected, actionable tips rank first', () => {
  assert.ok(statOnly(['El 23 % lo usa así', '23% do it']));
  assert.ok(statOnly(['Ahorra para BKB: lo compra 40 %, lo normal es 20 %', 'Save for BKB: 40% buy it, normally 20%']));
  const out = quality([
    cand('stat', 90, ['El 23 % lo usa así', '23% do it']),
    cand('plain', 50, ['Nivel 10: toma X', 'Level 10: take X']),
    cand('act', 50, ['Toma la torre ahora', 'Take the tower now']),
  ]);
  assert.deepEqual(out.map((x) => x.id), ['plain', 'act']);
  assert.ok(out[1].p > out[0].p, 'actionable boosted');
});

test('Invoker mid gets Sun Strike lane tips, not statistics', () => {
  const me = stat.heroes.find((h) => h.key === 'invoker')!;
  const m = (t: number, pos: number): Moment => ({
    t, me, pos, foes: [], goods: stat.items, name: (k) => stat.items[k]?.en ?? k, items: [],
    stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false,
    data: null, plan: null, live: null,
  });
  const early = plays(m(120, 2)).find((x) => x.id === 'invoker:sun:ranged');
  assert.ok(early && /Sun Strike/.test(early.line[0]) && /mago/.test(early.line[0]));
  const sides = plays(m(600, 2)).find((x) => x.id === 'invoker:sun:sides');
  assert.ok(sides && /laterales/.test(sides.line[0]));
  assert.equal(plays(m(120, 1)).find((x) => x.id.startsWith('invoker:')), undefined, 'only mid');
  for (const x of [...plays(m(120, 2)), ...plays(m(600, 2))]) assert.ok(!statOnly(x.line), x.line[0]);
});

test('Zeus tips adapt to role: support harasses, mid farms, Raindrops pop order', () => {
  const me = stat.heroes.find((h) => h.key === 'zuus')!;
  const foe = stat.heroes.find((h) => h.key === 'sven')!;
  const m = (t: number, pos: number): Moment => ({
    t, me, pos, foes: [foe], goods: stat.items, name: (k) => stat.items[k]?.en ?? k, items: [],
    stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false,
    data: null, plan: null, live: null,
  });
  const sup = plays(m(180, 5));
  assert.ok(sup.find((x) => x.id === 'zeus:sup:arc')?.line[0].includes('Arc Lightning'));
  assert.ok(sup.find((x) => x.id === 'zeus:sup:mana'));
  assert.equal(sup.find((x) => x.id === 'zeus:mid:farm'), undefined, 'support does not farm');
  const mid = plays(m(180, 2));
  assert.ok(mid.find((x) => x.id === 'zeus:mid:farm')?.line[0].includes('jungla'));
  assert.equal(mid.find((x) => x.id === 'zeus:sup:arc'), undefined, 'mid does not harass-build');
  assert.ok(mid.find((x) => x.id === 'zeus:raindrops')?.line[0].includes('Raindrops'));
  for (const x of [...sup, ...mid]) assert.ok(!statOnly(x.line), x.line[0]);
});
