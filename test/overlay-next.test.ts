/** Points 12 and 16 of the owner's list (Dec 31 2026): the floating next item, and the CUIDADO card for a rival missing from the minimap. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { offCenter, TIP } from '../src/tips/card';
import { nextItem, type Moment } from '../src/tips/plays';
import { TIPS } from '../src/tips/set';
import { tipText } from '../src/tips/text';
import { fresh, step, type Scene } from '../src/tips/tips';
import type { Hero, StaticData } from '../src/types';

const stat: StaticData = readJson('src/data/static.json');
const hero = (k: string) => stat.heroes.find((h) => h.key === k)!;
const piece = (k: string, at: number, proofs: unknown[] = []) => ({ k, at, n: 500, share: 0.6, now: 0.6, proofs });
const plan = (core: unknown[], vs: unknown[] = []) => ({ hero: hero('juggernaut'), pos: 1, n: 900, late: [], heroes: new Map(stat.heroes.map((h) => [h.id, h])), g: { n: 900, start: [], gold: 600, early: [], kit: [], core, vs, out: [] } }) as unknown as Moment['plan'];
const moment = (x: Partial<Moment>): Moment => ({ t: 600, me: hero('juggernaut'), pos: 1, foes: [hero('pudge')], goods: stat.items, name: (k: string) => stat.items[k]?.en ?? k, items: [], stats: null, form: null, since: 0, level: null, swing: { us: 0, them: 0 }, died: false, data: null, plan: null, live: null, ...x } as Moment);

test('the floating next item: icon item, normal minute, why against the rival and by how the player is doing', () => {
  const proof = [{ foe: hero('pudge').id, took: 300, n: 500, was: 0.3 }];
  const x = nextItem(moment({ form: 'badly', plan: plan([piece('black_king_bar', 900, proof), piece('manta', 1500)]) }))!;
  assert.equal(x.item, 'black_king_bar'); assert.equal(x.due, 900); assert.equal(x.foe, hero('pudge').id); assert.equal(x.of, 'next');
  assert.match(x.line[0], /Vas mal/); assert.match(x.why[0], /Pudge/); assert.match(x.why[0], /900 partidas/);
  const well = nextItem(moment({ form: 'well', plan: plan([piece('black_king_bar', 900, proof)]) }))!;
  assert.match(well.line[0], /Vas bien/);
  // Already owned: the suggestion moves on; nothing owned and no data: nothing invented.
  assert.equal(nextItem(moment({ items: ['black_king_bar'], plan: plan([piece('black_king_bar', 900), piece('manta', 1500)]) }))!.item, 'manta');
  assert.equal(nextItem(moment({})), null);
  // A written guide gives the item but no normal minute.
  const guide = { mine: true, by: '', items: { start: [], early: ['manta'], core: [], late: [] } } as unknown as Moment['guide'];
  const g = nextItem(moment({ guide }))!; assert.equal(g.item, 'manta'); assert.equal(g.due, undefined); assert.match(g.why[0], /muy pocas partidas/);
});

test('CUIDADO: a missing rival is yellow, with the river marked, the rival and a short action; the map reading is off by default', () => {
  assert.ok(TIPS.off.includes('map'));
  assert.equal(tipText.es.tones.yellow, 'CUIDADO');
  const s: Scene = { me: hero('juggernaut'), pos: 1, foes: ['pudge', 'lina', 'viper', 'tidehunter', 'lich'].map(hero), items: [], taps: [], goods: stat.items, off: [] };
  const run = (gone: (t: number) => Scene['gone'], off: Scene['off'] = []) => { let r = fresh(); const out = []; for (let t = 0; t < 500; t++) { const was = r.last; r = step(r, { ...s, gone: gone(t), off }, t); if (r.last !== was && r.now?.kind === 'map') out.push(r.now); } return out; };
  const [x] = run((t) => (t >= 300 ? [{ id: hero('pudge').id, secs: t - 300 }] : []));
  assert.ok(x); assert.equal(x.tone, 'yellow'); assert.equal(x.zone, 'river'); assert.equal(x.foe, hero('pudge').id);
  assert.ok(x.line[0].length <= 100, x.line[0]); assert.match(x.why[0], /minimapa desde hace/);
  // Off, or no safe reading of the map: no CUIDADO card.
  assert.equal(run((t) => (t >= 300 ? [{ id: hero('pudge').id, secs: t - 300 }] : []), ['map']).length, 0);
  assert.equal(run(() => undefined).length, 0);
});

test('a CUIDADO card is never centred: it goes to the minimap side', () => {
  const W = 1920, w = TIP.w;
  assert.equal(offCenter((W - w) / 2, w, W), TIP.side);
  assert.equal(offCenter((W - w) / 2, w, W, true), W - w - TIP.side);
  assert.equal(offCenter(TIP.side, w, W), TIP.side);
  assert.equal(offCenter(W - w - TIP.side, w, W, true), W - w - TIP.side);
});
