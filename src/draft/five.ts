/**
 * Five heroes to pick (three of the person's own and two that win the most in the patch), what the team has and what it lacks, who in front beats
 * it the most, and every position in groups. Counts and official facts only, never a score. No React here: the tests run it.
 */
import { MIN } from '../config';
import { pickPos, wonAt } from '../pick';
import { against, margin, readTeam, suggest, thinRate, total, type Suggestion } from '../stats';
import type { Ability, Hero, Snapshot } from '../types';
import { strong, winners, type Won } from './options';

/** Ranked games of theirs with a hero, in this patch, before we say that they play it well. */
export const OWN = 5;
export interface Own { id: number; n: number; won: number }
/** One line of their own list of games: the hero and whether they won. Lists kept by an earlier LastHit don't have them. */
export interface Line { start_time: number; duration: number; game_mode: number; h?: number; w?: boolean }
/** Their ranked games of the patch by hero, the most played first. Nothing of an earlier patch and nothing cut short. */
export function ownOf(list: Line[], since: number): Own[] {
  const by = new Map<number, Own>();
  for (const x of list) if (x.h && x.w !== undefined && x.start_time >= since && x.game_mode === 22 && x.duration >= 900) { const o = by.get(x.h) ?? { id: x.h, n: 0, won: 0 }; o.n++; if (x.w) o.won++; by.set(x.h, o); }
  return [...by.values()].sort((a, b) => b.n - a.n || b.won - a.won);
}
export interface Five { id: number; /** `own`: they win with it at least half of their games. `fav`: they marked it, and there are not enough games of theirs to say more. `patch`: it wins the most. */ from: 'own' | 'fav' | 'patch'; own?: Own; /** Its games in the position asked for, or in any. */ won?: Won; /** Its points in this draft, when there is one. */ r?: Suggestion }
const rateAt = (snap: Snapshot, id: number, pos: number): Won | undefined => { const x = pos ? wonAt(snap, id, pos) : total(snap.heroes[id]?.br); return x && x[0] >= MIN.bracket ? { id, n: x[0], wr: x[1] / x[0] } : undefined; };
/**
 * Three of theirs and two of the patch. With somebody in the draft, theirs go by their points in it; without anybody, the ones they win with go
 * first. A hero they lose with is never suggested as theirs. The two of the patch never lose points in this draft.
 */
export function five(snap: Snapshot, o: { foes: number[]; mates: number[]; pos: number; own: Own[]; fav: number[] }): { mine: Five[]; patch: Five[] } {
  const taken = new Set([...o.foes, ...o.mates]), draft = new Map(suggest(snap, o.foes, o.mates, 0).map((r) => [r.id, r])), record = new Map(o.own.map((x) => [x.id, x]));
  const plays = (id: number) => !!snap.heroes[id] && !taken.has(id) && (!o.pos || !!pickPos(snap, id)?.v.some((p) => p.pos === o.pos)), some = draft.size > 0;
  const make = (id: number, from: Five['from']): Five => ({ id, from, ...(record.has(id) ? { own: record.get(id) } : {}), won: rateAt(snap, id, o.pos), ...(draft.get(id)?.known ? { r: draft.get(id) } : {}) });
  const good = o.own.filter((x) => x.n >= OWN && x.won * 2 >= x.n && plays(x.id)).map((x) => make(x.id, 'own')), known = new Set(good.map((x) => x.id));
  const marked = o.fav.filter((id) => !known.has(id) && plays(id) && !((record.get(id)?.n ?? 0) >= OWN)).map((id) => make(id, 'fav'));
  /** The lowest win rate their games still allow: 3 of 5 doesn't go before 14 of 20. */
  const sure = (x: Five) => (x.from === 'own' ? x.own!.won / x.own!.n - margin(x.own!.n) : (x.won?.wr ?? 0) - 2), points = (x: Five) => x.r?.score ?? -1;
  const mine = [...good, ...marked].sort((a, b) => (some ? points(b) - points(a) : 0) || sure(b) - sure(a)).slice(0, 3), out = new Set(mine.map((x) => x.id));
  const patch = strong(snap, o.pos, [...taken, ...out], 200).filter((x) => !some || (draft.get(x.id)?.score ?? 0) > 0).slice(0, 2).map((x) => ({ ...make(x.id, 'patch'), won: x }));
  return { mine, patch };
}

/** What a team needs, by the roles Valve gives to every hero in the game. */
export const NEEDS = { stop: 'Disabler', start: 'Initiator', hold: 'Durable', push: 'Pusher' } as const;
export type Need = keyof typeof NEEDS;
const level = (h: Hero, k: Need) => h.roles.find((r) => r[0] === NEEDS[k])?.[1] ?? 0;
export interface Has { k: Need; /** Level 2 or 3 of 3. */ who: number[]; /** Only level 1: a little. */ bit: number[] }
/** What the team has of each thing, what is missing first. `dmg`: three heroes or more, and all of them deal mostly the same type. */
export function teamHas(snap: Snapshot, team: Hero[]): { needs: Has[]; dmg: 'phys' | 'magic' | null; kinds: [number, number] } {
  const needs = (Object.keys(NEEDS) as Need[]).map((k): Has => ({ k, who: team.filter((h) => level(h, k) >= 2).map((h) => h.id), bit: team.filter((h) => level(h, k) === 1).map((h) => h.id) }));
  const kinds = [0, 1].map((i) => team.filter((h) => snap.kinds?.[i].includes(h.id)).length) as [number, number], weight = (x: Has) => (x.who.length ? 2 : x.bit.length ? 1 : 0);
  return { needs: [...needs].sort((a, b) => weight(a) - weight(b)), dmg: team.length >= 3 && kinds[0] === team.length ? 'phys' : team.length >= 3 && kinds[1] === team.length ? 'magic' : null, kinds };
}
/** Who covers it: first among the five suggested, then the best of the draft that has it. Two at most. */
export function covers(k: Need, heroes: Hero[], first: number[], rest: Suggestion[]): number[] {
  const has = (id: number) => { const h = heroes.find((x) => x.id === id); return !!h && level(h, k) >= 2; };
  return [...new Set([...first.filter(has), ...rest.filter((r) => r.score > 0 && has(r.id)).map((r) => r.id)])].slice(0, 2);
}

export interface Danger { id: number; n: number; wr: number; /** Against how many of ours there are games. */ known: number; /** Beyond what chance alone gives. */ clear: boolean; /** The one of ours it beats the most, with its games. */ prey?: { id: number; n: number; wr: number }; /** `team`: against the heroes of ours. `all`: nobody of ours yet, so in all its games. */ by: 'team' | 'all'; /** Its longest control, from the official facts. */ ctl?: Ability }
/** The enemy that beats this team the most. With nobody of ours yet, the one that wins the most in the patch. */
export function dangerOf(snap: Snapshot, foes: Hero[], us: number[]): Danger | null {
  const long = (h: Hero) => readTeam([h]).ctl.map((x) => x.a).filter((a) => a.ctl!.e !== 'push' && a.ctl!.e !== 'pull').sort((a, b) => (b.ctl!.s.at(-1) ?? 0) - (a.ctl!.s.at(-1) ?? 0))[0];
  const rows = foes.flatMap((h): Danger[] => {
    if (!us.length) { const x = total(snap.heroes[h.id]?.br); return x[0] >= MIN.bracket ? [{ id: h.id, n: x[0], wr: x[1] / x[0], known: 0, clear: x[1] / x[0] - margin(x[0]) > 0.5, by: 'all', ctl: long(h) }] : []; }
    const x = against(snap, h.id, us); if (!x) return [];
    const prey = us.flatMap((id) => { const y = against(snap, h.id, [id]); return y ? [{ id, n: y.n, wr: y.wr }] : []; }).sort((a, b) => b.wr - a.wr)[0];
    return [{ id: h.id, n: x.n, wr: x.wr, known: x.known, clear: x.wr - margin(x.n) > 0.5, by: 'team', ...(prey && prey.wr > 0.5 ? { prey } : {}), ctl: long(h) }];
  }).sort((a, b) => b.wr - a.wr);
  return rows[0] ?? null;
}

export const TIERS = ['up', 'even', 'down', 'few'] as const;
export type Tier = (typeof TIERS)[number];
/** Every hero with games in that position, in four groups. `up` and `down`: they win or lose more than chance alone gives, with enough games. `even`: they may be on either side. `few`: a small sample, so no group is claimed. */
export function tiersOf(snap: Snapshot, pos: number): Record<Tier, Won[]> {
  const out: Record<Tier, Won[]> = { up: [], even: [], down: [], few: [] };
  for (const x of winners(snap, pos)) out[thinRate(x.n) ? 'few' : x.wr - margin(x.n) > 0.5 ? 'up' : x.wr + margin(x.n) < 0.5 ? 'down' : 'even'].push(x);
  return out;
}
