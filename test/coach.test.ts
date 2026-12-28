/** What to do now, the next purchases and the alerts of each kind: a whole match is played with the guide's own numbers. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { coach, LINES, now, planOf, reason, stageAt, type Cue, type Plan } from '../src/coach/coach';
import { against, CHEAP, has, inside, KEEP, LATE, nextBuys, pieces, queue, SAVE } from '../src/coach/shop';
import { coachText } from '../src/coach/text';
import { lift } from '../src/build';
import { kindsOn, KEYS, turned } from '../src/panel/live';
import { gamesAt, mainRole, opens } from '../src/pick';
import { seats } from '../src/plan';
import { GAP, placeIn } from '../src/tips/gap';
import { tidyTips, TIPS } from '../src/tips/set';
import { CALM, fresh, step, type Scene, type Tip } from '../src/tips/tips';
import type { Hero, Notes, Snapshot, StaticData } from '../src/types';

const stat: StaticData = readJson('src/data/static.json'), snap: Snapshot = readJson('src/data/snapshot.json'), items = stat.items, heroes = new Map(stat.heroes.map((h) => [h.id, h])), id = (k: string) => stat.heroes.find((h) => h.key === k)!.id;
const plan = (me: Hero, pos: number, foes: number[], mates: number[] = [], rival?: number[]): Plan => planOf({ snap, hero: me, pos, us: seats(snap, [me.id, ...mates], { [me.id]: pos }), them: seats(snap, foes), rival, heroes, items, purposes: stat.purposes });
const NONE = { match: { roshan: [], tormentor: [] }, got: [] as string[], knows: false };
/** Five enemies for each hero, always the same ones, and never the hero itself. */
const five = (h: Hero, i: number) => { const l = stat.heroes.filter((x) => x.id !== h.id); return [0, 1, 2, 3, 4].map((k) => l[(i * 7 + k * 23) % l.length].id).filter((x, j, a) => a.indexOf(x) === j); };
const ALL = stat.heroes.map((h, i) => ({ h, p: plan(h, mainRole(snap, h.id, opens(snap, h.id)), five(h, i)) }));
const numbers = (x: string) => [...x.matchAll(/\d+(?:[.,:]\d+)*/g)].map((m) => m[0].replace(/[.,](\d{3})\b/g, '$1').replace(',', '.'));

test('the 128 heroes: every minute has at most three lines, in both languages with the same numbers, and none is about gold or level the game does not tell', () => {
  let said = 0; for (const { h, p } of ALL) for (let t = -60; t <= 3000; t += 60) {
    const l = coach(p, NONE, t), top = now(l); assert.ok(top.length <= LINES); assert.equal(new Set(top.map((x) => x.k)).size, top.length, `${h.key} ${t}`); said += top.length;
    for (const x of l) { for (const y of [x.line, x.why]) { assert.ok(y[0] && y[1]); assert.doesNotMatch(y.join(' '), /undefined|NaN|null|\{|Infinity/, `${h.key} ${t} ${y[0]}`); if (x.k !== 'unseen') assert.deepEqual(numbers(y[0]).sort(), numbers(y[1]).sort(), `${h.key} ${y.join(' / ')}`); } assert.doesNotMatch(x.line[0], /\b(wards?|carry|creeps?|farmear|stack|build|tip)\b/i, x.line[0]); assert.doesNotMatch(x.line.join(' '), /tu oro|your gold|tu nivel|your level/i); }
  }
  assert.ok(said > 10_000, String(said));
});
test('a line that comes from games says how many, and with too few games of the role nothing of the role is said', () => {
  const rule = new Set(['map', 'used']); for (const { h, p } of ALL) for (let t = -60; t <= 2700; t += 90) for (const x of coach(p, NONE, t)) if (!rule.has(x.k) && x.k !== 'goal') assert.match(x.why[1], /\d[\d,]* games|\(\d[\d,]* games/, `${h.key} ${x.id}: ${x.why[1]}`);
  // A role with fewer games than the minimum: only the map and what the player marks.
  const [me, at] = stat.heroes.flatMap((h) => [1, 2, 3, 4, 5].map((q) => [h, q] as const)).find(([h, q]) => { const n = gamesAt(snap, h.id, opens(snap, h.id), q); return n > 0 && n < 30; })!, few = planOf({ snap, hero: me, pos: at, us: [], them: seats(snap, five(me, 3)), heroes, items, purposes: stat.purposes }); assert.ok(few.n < 30, String(few.n)); assert.deepEqual(few.aims, []); assert.equal(few.hits, null); assert.deepEqual(few.lanes, []);
  for (let t = -60; t <= 2700; t += 30) for (const x of coach(few, NONE, t)) assert.ok(['map', 'spike', 'start', 'buy', 'goal', 'block'].includes(x.k), x.k);
});
test('it follows the role and the minute: last hits for cores, sight and stacks for supports, and the stage changes at 10:00 and 25:00', () => {
  const kinds = (p: Plan, a: number, b: number) => { const s = new Set<string>(); for (let t = a; t < b; t += 30) for (const x of coach(p, NONE, t)) s.add(x.k); return s; };
  const foes = ['pudge', 'invoker', 'axe', 'juggernaut', 'lion'].map(id), core = kinds(plan(heroes.get(id('sven'))!, 1, foes), -60, 1500), sup = kinds(plan(heroes.get(id('crystal_maiden'))!, 5, foes), -60, 1500);
  assert.ok(core.has('hits') && core.has('buy')); assert.ok(!core.has('ward') && !core.has('stack')); assert.ok(sup.has('ward') && sup.has('stack')); assert.ok(!sup.has('hits'));
  assert.deepEqual([stageAt(599), stageAt(600), stageAt(1499), stageAt(1500)], [0, 1, 1, 2]);
  // The mark of last hits is always the next one.
  const p = plan(heroes.get(id('sven'))!, 1, foes); for (const [t, m] of [[0, 5], [299, 5], [300, 10], [899, 15]] as const) assert.equal(coach(p, NONE, t).find((x) => x.k === 'hits')?.id, `hits:${m}`);
});
test('an enemy without their ultimate is said only after the player marks it, until the soonest it can be back, and never after', () => {
  const me = heroes.get(id('sven'))!, foe = heroes.get(id('magnataur'))!, p = plan(me, 1, [foe.id, ...['pudge', 'invoker', 'axe', 'lion'].map(id)]); assert.ok(!coach(p, NONE, 900).some((x) => x.k === 'used'));
  const m = { roshan: [], tormentor: [], taps: [{ id: foe.id, k: 'ult' as const, at: 900 }] }, at = (t: number) => coach(p, { ...NONE, match: m }, t).find((x) => x.k === 'used'), x = at(902)!; assert.ok(x); assert.equal(x.foe, foe.id); assert.match(x.line[1], /has no Reverse Polarity until \d+:\d\d/); assert.match(x.why[0], /Tú lo marcaste al 15:00/); assert.ok(x.quiet, 'over the game it is already on the row of timers');
  const [, mi, s] = /until (\d+):(\d\d)/.exec(x.line[1])!, back = +mi * 60 + +s; assert.ok(at(back - 11)); assert.equal(at(back), undefined); assert.equal(at(back + 60), undefined);
});
test('nothing it says is about something nobody can see: not who is missing, not their gold, items or skills that were not marked', () => {
  for (const { p } of ALL.slice(0, 40)) for (let t = 0; t < 2700; t += 45) for (const x of coach(p, NONE, t)) { assert.notEqual(x.k, 'used'); assert.doesNotMatch(x.line.join(' '), /no aparece|is missing|está en|is at |sin ulti|has no /i, x.line.join(' ')); if (x.k === 'spike') { assert.match(x.line[0], /suele tener/); assert.match(x.line[1], /usually/); } }
});
test('purchases: in the order they are bought, never one the player has or one that is already inside of another they have', () => {
  let seen = 0; for (const { h, p } of ALL) { if (!p.g) continue; const q = queue(p.g, items); assert.deepEqual(q.map((x) => x.at), [...q.map((x) => x.at)].sort((a, b) => a - b), h.key); assert.ok(q.filter((x) => items[x.k].of.includes('boots') && items[x.k].c < 2000).length <= 1, `${h.key}: one pair of boots`);
    const got: string[] = []; for (let i = 0; i < 30; i++) { const l = nextBuys(p.g, items, got, 600, got.length > 0); assert.ok(l.length <= 3); if (!l.length) break; for (const b of l) { assert.ok(!has(got, b.x.k, items), `${h.key} ${b.x.k}`); assert.ok(b.cost === items[b.x.k].c && b.cost > 0); } got.push(l[0].x.k); seen++; } assert.ok(got.length < 30, h.key); }
  assert.ok(seen > 600, String(seen)); assert.ok(inside('dragon_lance', 'hurricane_pike', items)); assert.ok(has(['hurricane_pike'], 'dragon_lance', items)); assert.ok(!has(['dragon_lance'], 'hurricane_pike', items));
});
test('against other enemies the list is another, with whose item it is and how many games say so', () => {
  let moved = 0, proofs = 0; for (const [i, { h, p }] of ALL.entries()) { if (!p.g) continue; const b = plan(h, p.pos, five(h, i + 40)); const key = (x: Plan) => nextBuys(x.g!, items, [], 0, false, 9).map((y) => y.x.k).join() + against(x.g!, items).map((y) => y.k).join(); if (key(p) !== key(b)) moved++; for (const x of against(p.g, items)) if (x.proofs.some((y) => lift(y) > 0)) { proofs++; for (const y of x.proofs) assert.ok(y.n >= 30, `${h.key} ${x.k} ${y.n}`); } }
  assert.ok(moved > 60, `${moved} of 128 change`); assert.ok(proofs > 30, String(proofs));
});
test('what is long past its minute is not offered while nobody says what the player has, and is remembered when they do', () => {
  const p = ALL.find((x) => x.h.key === 'sven')!.p, g = p.g!, big = queue(g, items).find((x) => items[x.k].c >= SAVE)!, on = (t: number, knows: boolean) => nextBuys(g, items, knows ? ['tango'] : [], t, knows, 9).some((x) => x.x.k === big.k);
  assert.ok(on(big.at + LATE, false)); assert.ok(!on(big.at + LATE + 1, false)); assert.ok(on(big.at + LATE + 1, true)); assert.ok(on(big.at + KEEP, true)); assert.ok(!on(big.at + KEEP + 1, true)); assert.ok(CHEAP < KEEP);
  const l = coach(p, { ...NONE, got: ['tango'], knows: true }, big.at + 200).find((x) => x.k === 'buy'); if (l?.item === big.k) assert.match(l.line[0], /^Te falta/);
});
test('after the usual list come the big items of the late game, said as what only some games have', () => {
  let some = 0; for (const { h, p } of ALL) { if (!p.g) continue; const l = nextBuys(p.g, items, [], 2700, false, 3, p.late); for (const b of l.filter((x) => x.some)) { some++; assert.ok(b.cost >= SAVE && b.x.n >= 20, `${h.key} ${b.x.k}`); assert.match(reason(b, 'es', () => ''), /no en todas/); } assert.ok(!nextBuys(p.g, items, [], 1200, false, 3, p.late).some((x) => x.some)); } assert.ok(some > 200, String(some));
});
test('the pieces of an item add up to its price', () => {
  for (const [k, x] of Object.entries(items)) { const p = pieces(k, items); if (!x.of.length) { assert.equal(p, null); continue; } if (p) assert.equal(p.l.reduce((a, y) => a + y.q * y.c, 0) + p.recipe, x.c, k); }
  // On the page the small parts have their price too: no item that is made of parts is shown without them.
  const notes: Notes = readJson('src/data/notes.json'), price = (y: string) => items[y]?.c ?? notes.parts?.[y]?.c; let made = 0; for (const { p } of ALL) for (const x of [...(p.g ? [...queue(p.g, items), ...against(p.g, items)] : []), ...p.late]) { if (!items[x.k].of.length) continue; const q = pieces(x.k, items, price); assert.ok(q, x.k); assert.ok(q.recipe >= 0, `${x.k} ${q.recipe}`); made++; } assert.ok(made > 500, String(made));
  assert.deepEqual(pieces('magic_wand', items)!.l.find((x) => x.k === 'branches')!.q, 2);
});
test('over the game: what to do now waits until nothing has been said for 3 minutes, goes last, and only comes out for whoever turns it on', () => {
  const tip = (x: Cue): Tip => ({ id: `coach:${x.id}`, kind: 'coach', tone: 'green', foe: x.foe ?? 0, line: x.line, why: x.why }), h = heroes.get(id('sven'))!, foes = ['axe', 'juggernaut', 'lion', 'sniper', 'viper'].map(id), p = plan(h, 1, foes);
  const play = (off: Scene['off'], taps: Scene['taps'] = []) => { let r = fresh(); const out: { at: number; kind: string; id: string }[] = []; for (let t = -30; t < 2400; t++) { const was = r.now?.at; r = step(r, { me: h, pos: 1, foes: foes.map((x) => heroes.get(x)!), items: null, taps: taps.filter((x) => x.at <= t), goods: items, off, coach: coach(p, NONE, t).filter((x) => !x.quiet).map(tip) }, t); if (r.now && r.now.at !== was) out.push({ at: t, kind: r.now.kind, id: r.now.id }); } return out; };
  const l = play([]), c = l.filter((x) => x.kind === 'coach'); assert.ok(c.length >= 4 && c.length <= 14, String(c.length)); for (const x of c) { const i = l.indexOf(x); if (i) assert.ok(x.at - l[i - 1].at >= CALM, x.id); } assert.equal(new Set(c.map((x) => x.id)).size, c.length, 'each line once'); for (const off of [['coach'], TIPS.off] as const) assert.equal(play([...off]).filter((x) => x.kind === 'coach').length, 0);
});
test('the purchases over the game fit in the gap beside the gold on the usual screens, and are not drawn where they would cover something', () => {
  for (const [w, h] of [[1920, 1080], [2560, 1440], [3840, 2160], [2560, 1080], [3440, 1440]]) { const z = placeIn(w, h, 'right', 3)!, u = h / 1080; assert.ok(z && !z.small, `${w}x${h}`); assert.ok(z.x >= w / 2 + GAP.core * u - 1 && z.x + z.w * u <= w - GAP.edge * u + 1 && z.y + z.h * u <= h, `${w}x${h}`); const l = placeIn(w, h, 'left', 3)!; assert.ok(l.x >= GAP.edge * u - 1 && l.x + l.w * u <= w / 2 - GAP.core * u + 1); }
  assert.equal(placeIn(1920, 1200, 'right', 3)?.small ?? null, placeIn(1920, 1200, 'right', 3) ? true : null); assert.equal(placeIn(1280, 1024, 'right', 3), null); assert.equal(placeIn(1920, 1080, 'off', 3), null); assert.equal(placeIn(1920, 1080, 'right', 0), null);
  assert.deepEqual(tidyTips({ v: 2, on: true, off: [], shop: 'left' }), { v: 2, on: true, off: [], shop: 'left' }); assert.deepEqual(tidyTips({ v: 2, on: true, off: [], shop: 'top' }), { v: 2, on: true, off: [] }); assert.equal(tidyTips({ shop: 'off' }).shop, 'off');
});
test('ultimates, BKBs and buybacks turn off one by one, and whoever had the three off keeps them off', () => {
  assert.deepEqual(kindsOn({ foes: true }), KEYS); assert.deepEqual(kindsOn({ foes: false }), []); const a = turned({ foes: true }, 'bkb', false); assert.deepEqual(kindsOn(a), ['ult', 'back']); assert.deepEqual(kindsOn(turned(a, 'bkb', true)), KEYS); const b = turned({ foes: false }, 'back', true); assert.deepEqual(kindsOn(b), ['back']); assert.equal(turned(b, 'back', false).foes, false);
  const t = readFileSync('src/timer.tsx', 'utf8'); assert.match(t, /mine\.includes\(x\.tap\.k\)/); const p = readFileSync('src/screens/Panel.tsx', 'utf8'); assert.match(p, /KEYS\.map\(\(k\) => <Line key=\{k\} label=\{t\.pn\.foesOn\[k\]\}/);
});
test('while the numbers of the role are on their way it says that it is loading, never that there is nothing to do; on a phone the first line is over the enemies', () => {
  const u = readFileSync('src/coach/use.ts', 'utf8'), n = readFileSync('src/coach/Now.tsx', 'utf8'), p = readFileSync('src/screens/Panel.tsx', 'utf8'); assert.match(u, /if \(!hero \|\| !full\) return null/); assert.match(u, /needAll\(\)/); assert.ok(n.indexOf('if (me && !full)') > 0 && n.indexOf('if (me && !full)') < n.indexOf('w.quiet')); assert.match(p, /<><First \/>\{Game\}<\/>/);
  // Eight tabs in a narrow window: two rows, not glued to each other.
  assert.match(p, /two = !useWide\(\) && list\.length > 6/); assert.equal(CALM, 180); assert.match(readFileSync('src/tips/text.ts', 'utf8'), /3 minutos[\s\S]*3 minutes/);
});
test('the texts of the panel are the same in both languages and say that gold and level are not known', () => {
  assert.deepEqual(Object.keys(coachText.es), Object.keys(coachText.en)); assert.match(coachText.es.who('1', 'a', 'b', 'c'), /No sabemos tu oro ni tu nivel/); assert.match(coachText.en.who('1', 'a', 'b', 'c'), /We don't know your gold or your level/); assert.match(coachText.es.few('a', 'b', '1', 30), /^SIN DATO/);
  const all = Object.values(coachText.es).filter((x) => typeof x === 'string').join(' '); assert.doesNotMatch(all, /\b(wards?|carry|creeps?|build|tip|MMR)\b|[—–!]/i);
});
