import assert from 'node:assert/strict';
import { CARD_KEYS } from '../src/zone/text';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { doorText } from '../src/doorText';
import { byLead, warned } from '../src/lines';
import { lap } from '../src/map/routes';
import { rolesIn, viewOf } from '../src/pick';
import { itemPlan, timeline } from '../src/stats';
import { leadOf, STACK_LEAD, THINGS, warnings } from '../src/timings';
import type { Snapshot, StaticData } from '../src/types';

/** The owner's 14 points of Dec 28, seen on Sven, Bex, Crystal Maiden, Beastmaster and Clockwerk: the cause of each one, for every hero. */
const snap: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), read = (f: string) => readFileSync(f, 'utf8');
const plans = Object.keys(snap.heroes).map(Number).flatMap((id) => (['ranked', 'pro'] as const).flatMap((side) => rolesIn(snap, id, side).flatMap((r) => { const v = viewOf(snap, id, side, r.pos), p = itemPlan(v, facts.items); return p ? [{ at: `${id} ${side} ${r.pos}`, v, p }] : []; })));

test('4. the first big item of a role is always in its plan by the minute', () => {
  assert.ok(plans.length > 300, String(plans.length));
  for (const { at, v, p } of plans) if (p.lead) assert.ok(timeline(v, facts.items)!.some((x) => x.k === p.lead), `${at}: ${p.lead} is missing`);
});
test('4. the first big item stays in the plan on both sides of minute 12, bought by few or a piece of a bigger one', () => {
  // Clockwerk in the middle, Dec 29: Kaya, 29 of 49 first big items, went from minute 11 to 12 and fell out of the plan because Kaya and Sange is built from it.
  let seen = 0; for (const { at, v, p } of plans) if (p.lead) for (const min of [700, 740]) {
    const twist = JSON.parse(JSON.stringify(v)); const walk = (o: any) => { if (Array.isArray(o)) { if (o.length > 3 && o[0] === p.lead && typeof o[3] === 'number' && o[3] > 60) o[3] = min; else o.forEach(walk); } else if (o && typeof o === 'object') for (const [k, x] of Object.entries(o)) if (k !== 'big') walk(x); }; walk(twist);
    const q = itemPlan(twist, facts.items); if (q?.lead !== p.lead) continue; seen++; assert.ok(timeline(twist, facts.items)!.some((x) => x.k === p.lead), `${at}: ${p.lead} at ${min}`);
  }
  assert.ok(seen > 400, String(seen));
});
test('4. boots that changed places this week: the plan names the new ones and says why, with both counts', () => {
  for (const { at, v, p } of plans) if (p.turn) {
    assert.ok(p.turn.now[0] > p.turn.now[1] && p.turn.all[0] < p.turn.all[1], at); const l = timeline(v, facts.items)!.map((x) => x.k);
    assert.ok(l.includes(p.turn.up) && !l.includes(p.turn.down), `${at}: ${l.join()}`);
  }
  assert.match(read('src/hero/Overview.tsx'), /<Turn hero=\{hero\} \/>/);
});
test('10. the panel has no tabs: its first page has the six cards (owner, Dec 29 2026), and what is not on the map yet is not green', () => {
  const p = read('src/screens/Panel.tsx'); assert.doesNotMatch(p, /<Tabs |TABS/); assert.deepEqual(CARD_KEYS, ['picks', 'build', 'foes', 'neutral', 'alerts', 'you']); for (const k of ['draft', 'lane', 'buy', 'farm']) assert.ok(p.includes(`'${k}'`), k);
  const g = read('src/panel/Game.tsx'); assert.match(g, /not: \{ bg: c\.card, ink: c\.dim/); assert.ok(!g.includes('`away||'));
  // A paused clock never says that it goes on.
  assert.match(read('src/scan/Auto.tsx'), /match\.held !== null \? k\.offHeld/); for (const w of [/el reloj está en pausa/, /the clock is paused/]) assert.match(read('src/scan/text.ts'), w);
});
test('11. camps are warned 15 seconds before at most, and the rest when the person chose', () => {
  assert.equal(STACK_LEAD, 15); assert.deepEqual([10, 15, 30, 60].map((n) => leadOf('stack', n)), [10, 15, 15, 15]); assert.equal(leadOf('power', 60), 60);
  const m = { roshan: [], tormentor: [] }, said: [number, string, number][] = []; for (let t = 0; t < 600; t++) for (const [n, l] of byLead(warnings(m, t, t + 1, 60, THINGS), 60)) { for (const x of l) said.push([t + 1, x.k, n]); assert.ok(warned(l, n).every((x) => x.startsWith(`${n}/`))); }
  const camps = said.filter((x) => x[1] === 'stack'); assert.ok(camps.length === 4 && camps.every((x) => x[0] % 60 === 45 && x[2] === 15), JSON.stringify(camps)); assert.ok(said.some((x) => x[1] === 'power' && x[0] === 300 && x[2] === 60));
});
test('11. trying the voice answers in 4 seconds or less, and says so when it did not sound', () => {
  const v = read('src/voice.ts'), n = Number(/ANSWER = (\d+)/.exec(v)![1]); assert.ok(n <= 4000); assert.match(read('src/zone/Cards.tsx'), /setHeard\('none'\); \}, ANSWER\)/);
  for (const l of ['es', 'en'] as const) assert.ok(JSON.stringify(doorText[l], (_, x) => (typeof x === 'function' ? String(x) : x)).includes(l === 'es' ? 'este navegador no deja salir sonido' : "this browser isn't letting any sound out"));
});
test('12. a page that says farm route lists its camps', () => {
  for (const s of ['r', 'd'] as const) { assert.equal(lap(s, false).filter((x) => x.camp).length, 5); assert.equal(lap(s, true).filter((x) => x.camp).length, 3); }
  for (const f of ['src/hero/Farm.tsx', 'src/panel/Lane.tsx']) assert.match(read(f), /<Lap \/>/); assert.ok(!/route: '(Ruta de farmeo|Farm route)'/.test(read('src/panelText.ts')));
});
test('13 and 14. what publishing and connecting Steam take is said before, not after', () => {
  const w = read('src/creators/text.ts'); assert.equal((w.match(/desde el tercer día de tu cuenta|from the third day of your account/g) ?? []).length, 2); assert.match(read('src/creators/Write.tsx'), /t\.cr\.videosWhen/); assert.match(read('server/app.ts'), /body: \[LEAST\.body, 6000\]/);
  const s = read('src/screens/Summary.tsx'); assert.match(s, /<Before free \/>/); assert.match(s, /<Before \/>/); assert.equal((read('src/tenText.ts').match(/need: \(p.*Expose Public Match Data/g) ?? []).length, 2);
});
