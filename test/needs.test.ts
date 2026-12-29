/** What the slots lack against these rivals. The owner's case: Zeus in front, no Magic Stick, and the tip was the range of his second skill (Dec 28 2026). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import factsJson from '../src/data/static.json';
import notesJson from '../src/data/notes.json';
import { CUT, DROPS, FAST, fastOf, HITS, keeps, needs, STICK, STICKS, WAND, type Asked } from '../src/tips/needs';
import { fresh, step, type Run, type Scene } from '../src/tips/tips';
import { answers } from '../src/stats';
import type { Hero, StaticData } from '../src/types';

const facts = factsJson as unknown as StaticData, notes = notesJson as any, hero = (k: string) => facts.heroes.find((h) => h.key === k) as Hero, five = (...l: string[]) => l.map(hero), zeus = five('zuus', 'sven', 'axe', 'juggernaut', 'crystal_maiden');
const ask = (x: Partial<Asked>) => needs({ t: 60, pos: 1, foes: zeus, rival: [], items: ['tango', 'branches'], gold: 600, goods: facts.items, name: (k) => facts.items[k].en, ...x }), ids = (x: Partial<Asked>) => ask(x).map((y) => y.id);

test('Zeus in front and no Magic Stick: buy it, with what his skill gives; with a stick, a wand or something made of it, nothing', () => {
  const x = ask({}).find((y) => y.id === 'need:stick')!; assert.equal(x.line[0], 'Compra Magic Stick (200): carga con cada Arc Lightning de Zeus (vuelve en 1,6 s)'); assert.equal(x.item, 'magic_stick'); assert.match(x.why[0], /15 de vida y 15 de maná.*hasta 10 cargas.*6 casillas/);
  assert.equal(ask({ t: WAND }).find((y) => y.id === 'need:stick')!.item, 'magic_wand'); assert.equal(ask({ t: WAND, gold: 250 }).find((y) => y.id === 'need:stick')!.item, 'magic_stick');
  for (const k of ['magic_stick', 'magic_wand', 'holy_locket']) assert.ok(!ids({ items: [k] }).includes('need:stick'), k);
  assert.ok(!ids({ t: STICKS[1] + 1 }).includes('need:stick')); assert.ok(!ids({ foes: five('sven', 'axe', 'juggernaut', 'pudge', 'lion') }).includes('need:stick'));
  // Without having read the slots nothing is said to be missing.
  assert.deepEqual(ask({ items: null }), []);
});
test('in a whole match the stick against Zeus comes out early, and no line is only a fact about how far a skill reaches', () => {
  const play = (items: string[]) => { let r: Run = fresh(); const out: string[] = []; const s: Scene = { me: hero('juggernaut'), pos: 1, foes: five('zuus', 'sven', 'axe', 'sniper', 'crystal_maiden'), rival: [], items, taps: [], goods: facts.items, off: ['map'] }; for (let t = -60; t < 1500; t++) { const was = r.last; r = step(r, s, t); if (r.last !== was && r.now) out.push(`${t} ${r.now.id} ${r.now.line[0]}`); } return out; };
  const l = play(['tango']), at = l.find((x) => x.includes('need:stick')); assert.ok(at && Number(at.split(' ')[0]) <= 240, l.join('\n')); assert.ok(!play(['magic_wand']).some((x) => x.includes('need:stick'))); assert.ok(!l.some((x) => /llega a \d+: no camines/.test(x)));
});
test('the skills of the two lists are what the lines say of them, by the game\'s own file', () => {
  const by = new Map(facts.heroes.flatMap((h) => h.ab.map((a) => [a.code, a] as const))), told = new Map(Object.values(notes.teach.h as Record<string, any>).flatMap((h) => Object.entries(h.s as Record<string, any>)));
  for (const c of FAST) { const a = by.get(c)!; assert.ok(a, c); const cd = Number(Array.isArray(a.cd) ? a.cd[0] : a.cd); assert.ok(a.key !== 'R' && a.t !== 'passive' && cd > 0.5 && cd <= 10, `${c} ${cd}`); }
  for (const c of HITS) { const a = by.get(c)!; assert.ok(a && a.key !== 'R', c); assert.equal(a.dt, 'Magical', c); const top = Math.max(...told.get(c).x.filter((r: string[]) => /damage$/i.test(r[0])).map((r: string[]) => Number(r[2].split(' / ')[1] ?? r[2].split(' / ')[0]))); assert.ok(top > STICK.over, `${c} ${top}`); }
  assert.equal(new Set(HITS).size, HITS.length); assert.equal(fastOf(hero('zuus'))!.code, 'zuus_arc_lightning');
});
test('the numbers of the three cheap items are the ones of the game', () => {
  const text = (k: string) => `${notes.about[k].en} ${notes.gear[k].r.en}`; for (const k of ['magic_stick', 'magic_wand'] as const) { assert.match(text(k), new RegExp(`restores ${STICK.each} health and mana per charge`)); assert.match(text(k), new RegExp(`Max ${STICK[k]} charges.*within ${STICK.range} range`)); }
  assert.match(text('infused_raindrop'), new RegExp(`block ${STICK.drop} magic damage from damage instances over ${STICK.over} damage.*Comes with ${STICK.times} charges`)); assert.equal(notes.gear.infused_raindrop.from, DROPS[0]);
});
test('raindrops against magical hits, and something to see whoever goes invisible, each only when it is missing', () => {
  assert.ok(ids({ t: 200 }).includes('need:drops')); assert.ok(!ids({ t: 100 }).includes('need:drops')); assert.ok(!ids({ t: 200, items: ['infused_raindrop'] }).includes('need:drops'));
  const riki = five('bounty_hunter', 'sven', 'axe', 'juggernaut', 'tidehunter'); assert.ok(ids({ foes: riki, pos: 5, t: 300 }).includes('need:see')); assert.ok(!ids({ foes: riki, pos: 1, t: 300 }).includes('need:see')); assert.ok(ids({ foes: riki, pos: 1, t: 1300 }).includes('need:see'));
  for (const k of ['dust', 'ward_sentry', 'ward_dispenser', 'gem']) assert.ok(!ids({ foes: riki, pos: 5, t: 300, items: [k] }).includes('need:see'), k); assert.ok(!ids({ pos: 5, t: 300 }).includes('need:see'));
  // Whoever hides with the ultimate, not before they can have it.
  const ult = facts.heroes.find((h) => answers([h]).some((x) => x.purpose === 'sight' && x.why.every((y) => y.a.key === 'R'))); if (ult) { const l = [ult, ...five('sven', 'axe', 'juggernaut', 'tidehunter')]; assert.ok(!ids({ foes: l, pos: 5, t: 300 }).includes('need:see')); assert.ok(ids({ foes: l, pos: 5, t: 500 }).includes('need:see')); }
});
test('every line fits, says the same in both languages, and what is farmed is compared with no medal', () => {
  for (const h of facts.heroes) for (const [pos, t] of [[1, 60], [5, 300], [3, 300], [4, 600], [1, 1300]]) for (const x of needs({ t, pos, foes: [h, ...five('skywrath_mage', 'nyx_assassin')], rival: [h.id], items: [], gold: null, goods: facts.items, name: (k) => facts.items[k].en })) for (const [i, y] of x.line.entries()) { assert.ok(y.length <= 100, `${y.length}: ${y}`); assert.doesNotMatch(`${y} ${x.why[i]}`, /undefined|NaN|null|\{|—|–|!/); assert.ok(x.why[i].length > 30); }
  const src = readFileSync('src/tips/plays.ts', 'utf8'), farm = src.split('\n').filter((l) => l.includes("add('hits'")).join('\n'); assert.ok(farm.includes('la meta al')); assert.doesNotMatch(farm, /7k|medalla|medal\b/);
});
test('what to keep for whom: a stun for what they channel, and the ultimate a Black King Bar does not stop, each by the game\'s file', () => {
  for (const c of CUT) assert.ok(facts.heroes.some((h) => h.ab.some((a) => a.code === c && a.ch)), c);
  const of = (me: string, pos: number, l: string[], items: string[] | null = []) => keeps({ t: 1300, me: hero(me), pos, foes: five(...l), items, goods: facts.items, name: (k) => (k === 'black_king_bar' ? 'BKB' : facts.items[k].en) });
  assert.match(of('sven', 1, ['enigma']).map((x) => x.line[0]).join(' / '), /Guarda Storm Hammer para Enigma: corta Black Hole.*BKB no para Black Hole de Enigma: entra cuando/); assert.match(of('sven', 1, ['legion_commander'])[0].line[0], /BKB no para Duel de Legion Commander, Linken's Sphere sí/); assert.doesNotMatch(of('sven', 1, ['legion_commander'], ['sphere'])[0].line[0], /Linken/);
  assert.ok(!of('sven', 5, ['legion_commander']).length); assert.ok(!of('drow_ranger', 5, ['enigma']).length);
  for (const h of facts.heroes) for (const x of keeps({ t: 1300, me: hero('sven'), pos: 1, foes: [h], items: [], goods: facts.items, name: (k) => facts.items[k].en })) { const a = h.ab.find((y) => y.code === x.skill)!; assert.ok(x.id.startsWith('cut') ? a.ch : a.bkb === true, x.line[0]); if (x.item) assert.ok(a.aim, x.line[0]); for (const y of x.line) assert.ok(y.length <= 100, `${y.length} ${y}`); }
});
