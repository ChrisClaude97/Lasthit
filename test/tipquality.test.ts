import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { goldClaim, quality, statOnly } from '../src/tips/quality';
import { NONE } from '../src/tips/form';
import { plays, type Cand, type Moment } from '../src/tips/plays';
import type { StaticData } from '../src/types';

const stat: StaticData = readJson('src/data/static.json');
const parts = readJson('src/data/notes.json').parts;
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

test('gold amounts missing or owned are never stated: courier and backpack are not seen', () => {
  // Owner, Dec 30 2026: told he lacked 68 gold for an item already on his courier.
  assert.ok(goldClaim(['Te faltan 68 de oro para Black King Bar: farmea un poco más', 'You need 68 more gold for Black King Bar: farm a bit more']));
  assert.ok(goldClaim(['Tienes 4.050 de oro: compra Black King Bar ahora', 'You have 4,050 gold: buy Black King Bar now']));
  assert.ok(goldClaim(['Guarda 1.200 de oro para recomprar', 'Keep 1,200 gold for buyback']));
  assert.ok(!goldClaim(['Compra Infused Raindrop (300): quita daño mágico', 'Buy Infused Raindrop (300): it takes magic damage off']), 'item prices are game data');
  assert.ok(!goldClaim(['Tienes oro sin gastar: compra antes de pelear', 'You have gold unspent: buy before you fight']));
  const out = quality([cand('gold', 90, ['Te faltan 68 de oro para BKB', 'You need 68 more gold for BKB']), cand('time', 50, ['Hacia el 20:00 deberías tener BKB', 'By 20:00 you should have BKB up'])]);
  assert.deepEqual(out.map((x) => x.id), ['time']);
  // The near-item tip itself: 68 short of BKB becomes timing wording, no amount.
  const me = stat.heroes.find((h) => h.key === 'sven')!;
  const piece = { k: 'black_king_bar', at: 1200, n: 500, share: 0.5, now: 0.5, proofs: [] };
  const plan = { g: { n: 1000, start: [], gold: 0, early: [], kit: [], core: [piece], vs: [], out: [] }, aims: [], heroes: new Map(), items: {}, late: [] };
  const m: Moment = {
    t: 1100, me, pos: 1, foes: [], goods: stat.items, name: (k) => stat.items[k]?.en ?? k, items: [],
    stats: { ...NONE, gold: stat.items.black_king_bar.c - 68 }, form: null, since: 0, level: null,
    swing: { us: 0, them: 0 }, died: false, data: null, plan: plan as unknown as Moment['plan'], live: null, parts,
  };
  const near = plays(m).find((x) => x.id === 'near:black_king_bar');
  assert.ok(near, 'near tip still fires');
  assert.match(near.line[0], /20:00/);
  for (const x of plays(m)) assert.ok(!goldClaim(x.line), x.line[0]);
  // Late idle/buyback reminders carry no amount either.
  const late = plays({ ...m, t: 2200, plan: null, stats: { ...NONE, gold: 5000 } });
  for (const x of late) assert.ok(!goldClaim(x.line), x.line[0]);
});

test('Invoker gank combos adapt to the target: Meteor held still, Cold Snap + Sun Strike for elusive', () => {
  const me = stat.heroes.find((h) => h.key === 'invoker')!;
  const m = (t: number, pos: number): Moment => ({
    t, me, pos, foes: [], goods: stat.items, name: (k) => stat.items[k]?.en ?? k, items: [],
    stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false,
    data: null, plan: null, live: null,
  });
  const meteor = plays(m(600, 2)).find((x) => x.id === 'invoker:combo:meteor');
  assert.ok(meteor && /Tornado/.test(meteor.line[0]) && /Chaos Meteor/.test(meteor.line[0]) && /aturdido/.test(meteor.line[0]));
  const elusive = plays(m(900, 2)).find((x) => x.id === 'invoker:combo:elusive');
  assert.ok(elusive && /escapa/.test(elusive.line[0]) && /Cold Snap/.test(elusive.line[0]) && /Sun Strike/.test(elusive.line[0]) && /sin Meteor/.test(elusive.line[0]));
  assert.equal(plays(m(600, 1)).find((x) => x.id.startsWith('invoker:combo')), undefined, 'only mid');
  for (const x of [...plays(m(600, 2)), ...plays(m(900, 2))]) assert.ok(!statOnly(x.line) && !goldClaim(x.line), x.line[0]);
});

test('Invoker vs Juggernaut: pure-damage combo, never Meteor into Bladestorm', () => {
  const me = stat.heroes.find((h) => h.key === 'invoker')!;
  const jugg = stat.heroes.find((h) => h.key === 'juggernaut')!;
  const m: Moment = {
    t: 900, me, pos: 2, foes: [jugg], goods: stat.items, name: (k) => stat.items[k]?.en ?? k, items: [],
    stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false,
    data: null, plan: null, live: null,
  };
  const vs = plays(m).find((x) => x.id === 'invoker:vs:juggernaut');
  assert.ok(vs && /Tornado/.test(vs.line[0]) && /Cold Snap/.test(vs.line[0]) && /Sun Strike/.test(vs.line[0]) && /sin Meteor/.test(vs.line[0]));
  assert.match(vs.why[0], /Bladestorm/);
  assert.match(vs.why[0], /daño puro/);
  assert.equal(plays(m).find((x) => x.id === 'invoker:combo:meteor'), undefined, 'no Meteor tip against Juggernaut');
});

test('enemy item timing warns, never commands fighting: the hero may need farm', () => {
  const me = stat.heroes.find((h) => h.key === 'sven')!;
  const axe = stat.heroes.find((h) => h.key === 'axe')!;
  const plan = { aims: [], heroes: new Map([[axe.id, axe]]), items: {}, late: [], theirs: [{ foe: axe.id, item: 'blade_mail', at: 900, n: 500 }], guard: [{ foe: axe.id, at: 1500, n: 400, of: 1000 }] };
  const m: Moment = {
    t: 700, me, pos: 1, foes: [axe], goods: stat.items, name: (k) => stat.items[k]?.en ?? k, items: [],
    stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false,
    data: null, plan: plan as unknown as Moment['plan'], live: null,
  };
  const spike = plays(m).find((x) => x.id === `spike:${axe.id}`);
  assert.ok(spike && /^Cuidado con Axe: hacia el 15:00 suele tener/.test(spike.line[0]), spike?.line[0]);
  for (const x of plays(m)) assert.doesNotMatch(x.line[0], /^Pelea antes/, x.line[0]);
  const guard = plays({ ...m, t: 1300 }).find((x) => x.id === `guard:${axe.id}`);
  assert.ok(guard && /Cuidado con Axe/.test(guard.line[0]) && /BKB/.test(guard.line[0]), guard?.line[0]);
});

test('invisibility item timing suggests Dust, said as usual minute, not as seen', () => {
  const me = stat.heroes.find((h) => h.key === 'sven')!;
  const axe = stat.heroes.find((h) => h.key === 'axe')!;
  const plan = { aims: [], heroes: new Map([[axe.id, axe]]), items: {}, late: [], theirs: [{ foe: axe.id, item: 'invis_sword', at: 900, n: 500 }], guard: [] };
  const m: Moment = {
    t: 700, me, pos: 1, foes: [axe], goods: stat.items, name: (k) => stat.items[k]?.en ?? k, items: [],
    stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false,
    data: null, plan: plan as unknown as Moment['plan'], live: null,
  };
  const dust = plays(m).find((x) => x.id === `dust:${axe.id}`);
  assert.ok(dust && /Dust/.test(dust.line[0]) && /suele tener Shadow Blade/.test(dust.line[0]), dust?.line[0]);
  assert.match(dust.why[0], /No vemos si ya lo tiene/);
  assert.match(dust.why[0], /Sentry/);
  assert.equal(plays({ ...m, items: ['dust'] }).find((x) => x.id === `dust:${axe.id}`), undefined, 'already carries true sight');
});
