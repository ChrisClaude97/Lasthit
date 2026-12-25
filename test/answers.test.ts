/** Which items answer which skills. The owner saw Lotus Orb and Linken's Sphere against Shockwave, which goes in a line and can't be blocked: every hero and every skill is checked here against Valve's files. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ANYONE, WALL } from '../pipeline/control';
import { disk } from '../pipeline/static';
import { unblocked } from '../pipeline/teach';
import { adds, doing } from '../src/addText';
import factsJson from '../src/data/static.json';
import notesJson from '../src/data/notes.json';
import { strings } from '../src/i18n';
import { answers, skillsOf } from '../src/stats';
import type { Hero, Notes, Purpose, StaticData } from '../src/types';

const facts = factsJson as unknown as StaticData, notes = notesJson as unknown as Notes, valve = disk('abilities') as Record<string, any>, list = (v: unknown) => (v == null ? [] : ([] as unknown[]).concat(v).map(String));
const hero = (name: string) => facts.heroes.find((h) => h.name === name)!, why = (h: Hero, p: Purpose) => (answers([h]).find((x) => x.purpose === p)?.why ?? []).map((x) => x.a);
/** What each hero's skills are said to be answered by. */
const all = (p: Purpose) => facts.heroes.flatMap((h) => why(h, p).map((a) => ({ h, a, v: valve[a.code] }))), told = (code: string) => { const d = notes.teach!.h; for (const h of Object.values(d)) if (h.s[code]) return JSON.stringify(h.s[code]); return ''; };
/** Valve's notes of 7.42a, in its own words: "Does not trigger spell block", "is not blocked by Linken's Sphere". */
const NEVER = ['lina_dragon_slave', 'lion_impale', 'mirana_starfall', 'earthshaker_fissure', 'sandking_burrowstrike', 'death_prophet_carrion_swarm', 'dragon_knight_breathe_fire', 'jakiro_dual_breath', 'spectre_spectral_dagger', 'nyx_assassin_impale', 'troll_warlord_whirling_axes_ranged'];

test('Linken\'s Sphere and Lotus Orb: only against skills aimed at one unit, in the 128 heroes', () => {
  assert.equal(facts.heroes.length, 128); const l = all('reflect'); assert.ok(l.length > 45, String(l.length));
  for (const { h, a, v } of l) {
    const b = list(v.behavior), id = `${h.name}: ${a.en}`; assert.ok(b.includes('Unit Target'), id); assert.ok(!b.includes('Point Target'), `${id} can be aimed at the ground, so it isn't blocked`); assert.ok(!b.includes('Attack Modifier'), `${id} comes with an attack, so it isn't blocked`);
    assert.ok(!list(v.target_type).includes('Tree'), id); assert.ok(list(v.target_team).some((x) => x === 'Enemy' || x === 'Both') || ANYONE.includes(a.code), `${id} isn't thrown at an enemy`); assert.ok(!NEVER.includes(a.code), id);
  }
  // The photo of the owner: Shockwave out, Charge of Darkness, Nether Strike and Frostbite in.
  assert.deepEqual(why(hero('Magnus'), 'reflect'), []); assert.deepEqual(why(hero('Spirit Breaker'), 'reflect').map((a) => a.code).sort(), ['spirit_breaker_charge_of_darkness', 'spirit_breaker_nether_strike']); assert.deepEqual(why(hero('Crystal Maiden'), 'reflect').map((a) => a.code), ['crystal_maiden_frostbite']);
  assert.deepEqual(why(hero('Lion'), 'reflect').map((a) => a.code), ['lion_voodoo']); assert.deepEqual(why(hero('Zeus'), 'reflect'), []); assert.deepEqual(why(hero('Doom'), 'reflect').map((a) => a.code), ['doom_bringer_doom']);
  // Any skill aimed at a unit and at the ground, in every hero, is left out even if it holds nobody.
  for (const h of facts.heroes) for (const a of skillsOf(h)) if (a.aim) assert.ok(!list(valve[a.code].behavior).includes('Point Target') && !NEVER.includes(a.code), `${h.name}: ${a.en}`);
});
test('if Valve writes one day that a skill isn\'t blocked, the build says so', () => {
  assert.deepEqual(unblocked(facts.heroes, new Map()), []); assert.deepEqual(unblocked(facts.heroes, new Map([['dota_tooltip_ability_lion_voodoo_note1', 'Does not trigger spell block or spell reflect.'], ['dota_tooltip_ability_lion_impale_note1', 'Does not trigger spell block or spell reflect.']])), ['lion_voodoo']);
});
test('dispels: only what leaves the items in your hands, that Valve lets a basic dispel take off and that lasts', () => {
  const l = all('dispel'); assert.ok(l.length > 20, String(l.length));
  for (const { h, a, v } of l) { const id = `${h.name}: ${a.en}`; assert.ok(['silence', 'root', 'disarm'].includes(a.ctl!.e), `${id}: with ${a.ctl!.e} no item can be used`); assert.equal(v.dispellable, 'Yes', id); assert.ok(a.ctl!.s.at(-1)! >= 1, id); }
  const s = all('strongDispel'); assert.ok(s.length > 30, String(s.length));
  for (const { h, a, v } of s) { const id = `${h.name}: ${a.en}`; assert.match(String(v.dispellable), /strong/i, id); assert.ok(!['push', 'trap'].includes(a.ctl!.e) && a.ctl!.s.at(-1)! >= 1, id); }
});
test('Black King Bar: only what Valve says it stops, and never a barrier', () => {
  const l = all('immune'); assert.ok(l.length > 100, String(l.length)); for (const { h, a, v } of l) { /* An empty list is what the source writes for SPELL_IMMUNITY_ALLIES_YES_ENEMIES_NO. */ assert.ok(v.bkbpierce === 'No' || (Array.isArray(v.bkbpierce) && !v.bkbpierce.length), `${h.name}: ${a.en}`); assert.ok(!WALL.includes(a.code), a.code); }
  assert.ok(!why(hero('Tusk'), 'immune').some((a) => a.code === 'tusk_ice_shards')); assert.ok(why(hero('Disruptor'), 'immune').some((a) => a.code === 'disruptor_kinetic_field'));
});
test('True Sight and evasion: Valve\'s text of that skill says it', () => {
  for (const { h, a } of all('sight')) { assert.match(told(a.code), /invisib|out of visibility/i, `${h.name}: ${a.en}`); assert.doesNotMatch(told(a.code), /immune to detection|cannot be detected by True Sight/i, a.en); }
  for (const { h, a, v } of all('pierce')) assert.match(told(a.code) + v.desc, /eva(sion|ding|de)/i, `${h.name}: ${a.en}`);
  assert.ok(!all('sight').some((x) => x.h.name === 'Slark' || x.h.name === 'Techies'), 'Shadow Dance and the mines can\'t be seen with True Sight');
});
test('each reason explains itself in both languages, and Linken\'s Sphere and Lotus Orb say what each one does', () => {
  const used = new Set(facts.heroes.flatMap((h) => answers([h]).map((x) => x.purpose))); assert.equal(used.size, 6);
  for (const lang of ['es', 'en'] as const) {
    const t = strings[lang], r = adds[lang].reply; for (const p of used) assert.ok(r.why[p]!.length > 20 && facts.purposes[p].length, `${lang} ${p}`);
    for (const k of facts.purposes.reflect) assert.ok(r.each[k]!.length > 20, k); assert.notEqual(doing(t as never, 'reflect', 'sphere'), doing(t as never, 'reflect', 'lotus_orb')); assert.equal(doing(t as never, 'dispel', 'lotus_orb'), t.does.dispel);
  }
  const src = ['src/i18n.ts', 'src/addText.ts', 'src/screens/Draft.tsx'].map((f) => readFileSync(f, 'utf8')).join(''); assert.ok(!/Bloquea o refleja/.test(src)); assert.match(src, /t\.au\.reply\.each\[k\]/);
});
