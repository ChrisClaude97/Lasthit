/**
 * What fits inside a hero's own control, with its times. Worked out from Valve's files (cast times, how long each skill holds, range, BKB) and from
 * which skills really deal damage in this hero's games. OpenDota does not say in what order people press their skills, so this is a calculation
 * of LastHit and the screen says so. The rule: first what holds the enemy, then the damage that fits while it is held, from fastest to slowest and with
 * the ultimate last, the next hold just before the first one ends, and what is channeled at the end.
 */
import type { Ability, Effect, Hero } from '../types';
import { skillsOf } from '../stats';

/** The enemy can't walk away from these. */
const HOLDS: Effect[] = ['stun', 'root', 'hex', 'hold', 'taunt', 'fear'];
/** The enemy still moves or still hits: they close the way out, the spells or the attack. */
const CLOSES: Effect[] = ['trap', 'leash', 'silence', 'disarm'];
/** Shorter than this only interrupts. */
const LEAST = 0.5;
/** A skill counts as damage from this share of the hero's real damage. */
const PART = 0.03;
/** They hold somebody, but not to begin: they wait for a hit, need the hero dead or in an egg, or belong to a unit it summons. */
const NOT_FIRST = new Set(['nyx_assassin_spiked_carapace', 'phoenix_supernova', 'dazzle_nothl_projection', 'brewmaster_primal_split', 'visage_summon_familiars', 'beastmaster_summon_raptor', 'puck_phase_shift']);
export interface Step { a: Ability; /** Seconds from the first press. */ at: number; /** Cast time. Null: Valve's file has none. */ cast: number | null; what: 'hold' | 'close' | 'damage' | 'channel'; /** Until when the enemy is held or closed in by it. */ until: number | null; /** It waits for the hold before it to be about to end. */ waits: boolean }
export interface Chain { steps: Step[]; /** Seconds until the last one is out. */ out: number; /** Seconds the enemy is held, one after another. */ held: number; /** Seconds of it left when everything is out. */ left: number; /** At max level. */ mana: number | null; /** These go through BKB. */ through: Ability[]; /** It puts them to sleep: a hit wakes them. */ sleep: Ability | null }

const last = (v: Ability['mc']) => (v == null ? 0 : Number(typeof v === 'string' ? v : v[v.length - 1]) || 0);
const reach = (a: Ability) => a.rng?.at(-1) ?? 0;
const round = (x: number) => Math.round(x * 100) / 100;
/** `share`: how much of the hero's damage comes from a skill, in real games. Null when the hero has nothing to hold or close somebody with, or makes its spells from orbs. */
export function chain(hero: Hero, share: (a: Ability) => number): Chain | null {
  if (hero.more) return null;
  const all = skillsOf(hero).filter((a) => a.t !== 'passive' && !NOT_FIRST.has(a.code)), cast = (a: Ability) => a.cp ?? 0, secs = (a: Ability) => a.ctl?.s.at(-1) ?? 0, is = (l: Effect[]) => (a: Ability) => !!a.ctl && l.includes(a.ctl.e) && secs(a) >= LEAST, hits = (a: Ability) => share(a) >= PART;
  const rest = all.filter((a) => !a.ch), ch = all.filter((a) => a.ch && (is(HOLDS)(a) || hits(a))), key = (a: Ability) => Number(a.key === 'R');
  const holds = rest.filter(is(HOLDS)).sort((a, b) => reach(b) - reach(a) || cast(a) - cast(b)), closes = rest.filter(is(CLOSES)).sort((a, b) => CLOSES.indexOf(a.ctl!.e) - CLOSES.indexOf(b.ctl!.e) || cast(a) - cast(b));
  if (!holds.length && !closes.length && !ch.some(is(HOLDS))) return null;
  const opens = rest.filter((a) => a.inv && hits(a) && !holds.includes(a)), damage = rest.filter((a) => hits(a) && !opens.includes(a) && !holds.includes(a) && !closes.includes(a)).sort((a, b) => key(a) - key(b) || cast(a) - cast(b));
  const steps: Step[] = []; let now = 0, end = 0, held = 0;
  const put = (a: Ability, what: Step['what'], from = now) => {
    const lands = from + cast(a), s = secs(a) >= LEAST ? secs(a) : 0, firm = !!s && HOLDS.includes(a.ctl!.e);
    steps.push({ a, at: round(from), cast: a.cp ?? null, what, until: s ? round(lands + s) : null, waits: round(from) > round(now) });
    if (firm) { held += Math.max(0, lands + s - Math.max(lands, end)); end = Math.max(end, lands + s); } now = lands;
  };
  const more = [...holds], twice = closes.filter((a, i) => closes.findIndex((b) => b.ctl!.e === a.ctl!.e) < i), next = () => { const h = more.shift()!; put(h, 'hold', Math.max(now, end - cast(h))); };
  // Out of invisibility comes the first hit.
  for (const a of opens) put(a, 'damage');
  if (more.length) { const h = more.shift()!; put(h, 'hold'); }
  for (const a of closes) if (!twice.includes(a)) put(a, 'close');
  for (const a of damage) { if (more.length && now + cast(a) > end - cast(more[0])) next(); put(a, 'damage'); }
  while (more.length) next();
  for (const a of twice) put(a, 'close', Math.max(now, steps.find((x) => x.what === 'close' && x.a.ctl!.e === a.ctl!.e)!.until! - cast(a)));
  for (const a of ch.sort((x, y) => key(x) - key(y))) put(a, 'channel', is(HOLDS)(a) && end ? Math.max(now, end - cast(a)) : now);
  const used = steps.map((x) => x.a), mana = used.reduce((n, a) => n + last(a.mc), 0);
  return { steps, out: round(now), held: round(held), left: round(Math.max(0, end - now)), mana: mana || null, through: used.filter((a) => a.bkb), sleep: all.find((a) => a.ctl?.e === 'sleep') ?? null };
}
