/**
 * Builds the hero, ability, talent and item facts.
 * Names come from pipeline/valve-base.json; mechanics come from dotaconstants, which mirrors the game files.
 * Every mapped field is checked: a claim Valve no longer supports is dropped and reported, never shown.
 */
import type { StaticData } from '../src/types';
import { removedItems, type Base, type Dc } from './base';
import { aimed, ANYONE, CONTROL, EVASION, INVISIBLE, PURPOSE, WALL } from './control';
import { readJson, stamp, writeJson } from './files';
import { renamed, shortened, written } from './words';
/** Where the game's files say nothing, this source writes the word "undefined". */
const known = (v: string | string[] | undefined) => (v === undefined || v === 'undefined' ? null : v);

const list = (v: unknown): string[] => (v == null ? [] : ([] as unknown[]).concat(v).map(String));
/** Valve repeats a value per level when it never changes: keep one. */
const levels = (v: unknown): number[] | undefined => {
  const n = list(v).map((x) => Number(x.replace(/[%+]/g, '')));
  if (!n.length || n.some(Number.isNaN) || n.every((x) => x === 0)) return undefined;
  return n.every((x) => x === n[0]) ? [n[0]] : n;
};
/** What Valve says about spell immunity of these is whether an ally with it can receive them (SPELL_IMMUNITY_ALLIES_…, with nothing about enemies). On the page it would read as going through the enemy's BKB. */
const OF_ALLIES = new Set(['abaddon_aphotic_shield', 'invoker_alacrity', 'life_stealer_infest', 'marci_bodyguard', 'witch_doctor_voodoo_restoration']);
export const disk: Dc = (file) => readJson(`node_modules/dotaconstants/build/${file}.json`);
export const versionOf = (dc: Dc) => Object.keys(dc('patchnotes')).at(-1)!.replace('_', '.');

/** Valve lists nine values for Invoker's spells, and an orb goes up to level 8. */
const ORB_LEVELS = 8;
/** Innate skills Valve never drew. The game shows one shared innate icon for them. */
const UNDRAWN = new Set(['enigma_event_horizon', 'antimage_persectur', 'juggernaut_bladeform', 'batrider_smoldering_resin', 'lycan_pack_hunter', 'naga_siren_eelskin', 'puck_puckish', 'abyssal_underlord_raid_boss', 'silencer_brain_drain', 'slardar_seaborn_sentinel', 'weaver_threads_of_fate', 'viper_predator']);
const words = (x: string) => ` ${x.toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim()} `;
/** The skill a talent names when it isn't one of the four main ones: Invoker's Tornado, an innate skill, one that Aghanim's gives. */
function side(h: any, en: string, abilities: Record<string, any>): string | null {
  if (h.ab.some((a: any) => words(en).includes(words(a.en)))) return null;
  const k = Object.keys(abilities).filter((k) => k.startsWith(`${h.key}_`) && !k.endsWith('_unit') && abilities[k].dname && abilities[k].img && words(en).includes(words(abilities[k].dname)))
    .sort((a, b) => abilities[b].dname.length - abilities[a].dname.length || a.length - b.length)[0];
  return k ? (UNDRAWN.has(k) ? 'innate' : k) : null;
}

/** `stop`: the facts can't be used. `dropped`: single claims left out because the game files no longer back them. */
export function facts(base: Base, dc: Dc): { facts: StaticData; stop: string[]; dropped: string[] } {
  const abilities = dc('abilities'), ids = dc('ability_ids'), itemFacts = dc('items'), notes = dc('patchnotes'), stop: string[] = [], dropped: string[] = [];
  const seen = new Set<string>();
  /** What the game files say about one skill. */
  const skill = (h: any) => (a: any) => {
    const code = ids[a.id], x = abilities[code];
    if (!x) { stop.push(`${h.key}: ability ${a.id} is gone`); return a; }
    if (x.dname?.trim() !== a.en.trim()) stop.push(`${h.key}: ${a.en} is now called ${x.dname}; its Spanish name needs an update`);
    seen.add(code);
    const field = (key: string) => x.attrib?.find((t: any) => t.key === key)?.value;
    const kind = list(x.behavior);
    const out: any = { ...a, code, cd: known(x.cd), mc: known(x.mc) };
    out.t = kind.includes('Passive') ? 'passive' : kind.includes('Unit Target') ? 'unit' : kind.includes('Point Target') ? 'point' : 'none';
    if (list(x.target_team).includes('Enemy')) out.foe = true;
    if (kind.includes('Channeled')) out.ch = true;
    if (aimed(code, kind, list(x.target_team), list(x.target_type))) out.aim = true;
    if (ANYONE.includes(code) && !/enem/i.test(x.desc)) { delete out.aim; dropped.push(`${code}: text no longer says it is thrown at an enemy`); }
    if (x.is_innate) out.own = true;
    if (x.dmg_type) out.dt = x.dmg_type;
    if (x.bkbpierce && !OF_ALLIES.has(code)) out.bkb = x.bkbpierce === 'Yes';
    if (x.dispellable) out.dis = x.dispellable === 'Yes' ? 'y' : x.dispellable === 'No' ? 'n' : 's';
    const range = levels(field('abilitycastrange')), point = levels(field('abilitycastpoint'));
    if (range && range[0] > 0) out.rng = range;
    if (point) out.cp = point[0];
    const rule = CONTROL[code];
    if (rule) {
      const own = rule[3] ? abilities[rule[3]]?.attrib?.find((t: any) => t.key === rule[1])?.value : rule[1] ? field(rule[1]) : undefined;
      // A summoned unit's skill has one level more than its ultimate: that one needs Aghanim's Scepter.
      const time = rule[1] === null ? [] : levels(own)?.slice(0, a.orbs ? ORB_LEVELS : rule[3] ? 3 : undefined);
      if (time) out.ctl = { e: rule[0], s: time, ...(rule[2] ? { max: true } : {}), ...(WALL.includes(code) ? { wall: true } : {}) };
      else dropped.push(`${code}: field ${rule[1]} is empty or gone`);
    }
    if (INVISIBLE.includes(code)) {
      if (/invisib|out of visibility/i.test(x.desc)) out.inv = true; else dropped.push(`${code}: text no longer mentions invisibility`);
    }
    if (EVASION.includes(code)) {
      if (/evasion|evade/i.test(x.desc + JSON.stringify(x.attrib))) out.eva = true; else dropped.push(`${code}: text no longer mentions evasion`);
    }
    return out;
  };
  const old = new Set(Object.values<any>(notes).flatMap((n) => Object.keys(n.heroes ?? {})));
  const heroes = base.heroes.map((h: any) => ({
    ...h, ...(old.has(h.key) ? {} : { fresh: true }), ab: h.ab.map(skill(h)), ...(h.more ? { more: h.more.map(skill(h)) } : {}),
    tal: h.tal.map((tier: any[]) => tier.map((t) => { if (!ids[t.id]) stop.push(`${h.key}: talent ${t.id} is gone`); const icon = side(h, t.en, abilities); const es = renamed(h.key, written(t.es, [...h.ab, ...(h.more ?? [])].map((a: any) => a.es))).replace(/\.$/, ''); if (shortened(es)) dropped.push(`${h.key}: talent "${es}" has a word cut short; add it to pipeline/words.ts`); return { ...t, es, code: ids[t.id], ...(icon ? { icon } : {}) }; })),
  }));
  for (const code of [...Object.keys(CONTROL), ...INVISIBLE, ...EVASION]) if (!seen.has(code)) dropped.push(`${code}: not among the heroes' abilities`);

  const { removed } = removedItems(notes);
  const items = { ...base.items };
  for (const [key, it] of Object.entries<any>(items)) {
    const x = itemFacts[key];
    if (!x) stop.push(`item ${key} is gone`);
    else if (removed.has(key)) stop.push(`item ${key} was removed in ${removed.get(key)}`);
    else items[key] = { ...it, c: x.cost, ...(x.cd ? { cd: x.cd } : {}) };
  }
  const purposes: Record<string, string[]> = {};
  for (const [name, p] of Object.entries(PURPOSE)) {
    purposes[name] = p.items.filter((key) => {
      const text = JSON.stringify([itemFacts[key]?.abilities, itemFacts[key]?.attrib]);
      const ok = !!items[key] && p.test.test(text);
      if (!ok) dropped.push(`item ${key}: Valve's text no longer supports "${name}"`);
      return ok;
    });
  }
  return { facts: { patch: versionOf(dc), heroes, items, purposes } as unknown as StaticData, stop, dropped };
}

if (process.argv[1]?.endsWith('static.ts')) {
  const r = facts(readJson('pipeline/valve-base.json'), disk);
  if (r.stop.length || r.dropped.length) { console.error([...r.stop, ...r.dropped].join('\n')); process.exit(1); }
  // The numbers say which copy of these facts they go with, so both change together.
  const made = stamp(r.facts); writeJson('src/data/static.json', made); writeJson('src/data/snapshot.json', { ...readJson('src/data/snapshot.json'), set: { static: made.v } });
  console.log(`static.json: patch ${r.facts.patch}, ${r.facts.heroes.length} heroes, ${Object.keys(r.facts.items).length} items, ${Object.keys(CONTROL).length} control effects`);
}
