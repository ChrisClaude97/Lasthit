import { FLOOR, MIN } from '../src/config';
import type { HeroData, Notes, RankedHero, RoleBlocks, Snapshot, Source, StaticData, Variants } from '../src/types';
import { norms, openers, perHero, pros, ranked, rows, usable, type Facts } from './aggregate';
import type { Pro, RankedMatch } from './fetch';
import type { Tiers } from './neutral';
import type { Rates } from './medals';
import { fair, players, whole, type Parsed } from './parsed';
import { every, fromParsed, fromPro, kinds, swaps, turns } from './variants';

/** The newest ones are enough, and the job has to fit in memory. */
export const PILE = 40_000;

/** A calendar day (UTC) goes into the trend with this many of its matches. */
const FULL_DAY = 1000;
const span = (t: number[], matches: number): Source => ({ matches, from: t.length ? t.reduce((a, b) => Math.min(a, b), Infinity) : 0, to: t.reduce((a, b) => Math.max(a, b), 0) });
const games = (h: Record<string, [number, number]>) => Object.values(h).reduce((a, t) => a + t[0], 0) / 10;

/** Ward spots of each phase that a page draws, for whoever places wards and for the rest. The busiest are enough; how many wards there were in all is kept apart. */
const SPOTS = [24, 8], /** Wards a game from which somebody is one of the ones who place them. */ PLACES = 2;
/** What the pages can show of one position, with what changes against each enemy. What is below its minimum stays out, so the file stays small. */
function trim(d: RoleBlocks, v: Variants | undefined): RoleBlocks {
  const seen = [0, 1, 2].map((ph) => d.sight!.spots.filter((s) => s[0] === ph)), keep = SPOTS[d.sight!.obs >= PLACES ? 0 : 1];
  return { ...d, skills: d.skills?.filter((b) => b.n >= MIN.build), sight: { ...d.sight!, spots: seen.flatMap((s) => s.slice(0, keep)), all: seen.map((s) => s.reduce((a, x) => a + x[3], 0)) }, ...(v && v.n >= MIN.variants ? { var: v } : {}) };
}
export const roles = (by: HeroData['by'], v: Record<string, Variants> | undefined) => (by ? { by: Object.fromEntries(Object.entries(by).map(([pos, d]) => [pos, trim(d, v?.[pos])])) } : {});
/** Every hero's blocks from the ranked matches read whole. */
export function rankedBlocks(list: Parsed[], facts: Facts, abilityIds: Record<string, string>, vary: ReturnType<typeof every> = {}, tiers?: Tiers): Record<string, RankedHero> {
  const all = list.flatMap(players), n = new Map<number, number>(), got = perHero(all, new Map(list.map((m) => [m[0], m[2]])), facts, abilityIds, tiers, new Map(list.map((m) => [m[0], m[1]]))); for (const p of all) n.set(p.h, (n.get(p.h) ?? 0) + 1);
  const big = <T extends { n: number }>(r: Record<string, T> | undefined, min: number) => Object.fromEntries(Object.entries(r ?? {}).filter(([, x]) => x.n >= min));
  return Object.fromEntries(facts.heroes.filter((h) => n.has(h.id)).map((h) => {
    const d = got[h.id];
    return [h.id, { n: n.get(h.id)!, pos: d.pos, ...roles(d.by, vary[h.id]),
      lane: Object.fromEntries(Object.entries(big(d.lane, MIN.lane)).map(([p, l]) => [p, { ...l, vs: Object.fromEntries(Object.entries(l.vs).filter(([, v]) => v[0] >= MIN.laneVs)) }])), farm: big(d.farm, MIN.farm), big: d.big }];
  }));
}
/**
 * `matches`: every ranked match of 7,000 MMR or more the reader knows, for win rates, counters and allies. `pile`: the ones of them read whole, for every
 * other ranked block. `normal`: matches of any medal read whole, only for what is normal at each medal in the personal summary: they never touch a hero's page.
 * `rates`: how often each hero is picked at each medal.
 * All of them, and the pro ones, are of this patch and of the last WINDOW days. A hero without enough of them has no numbers, and the page says so.
 */
export function assemble(o: { pile: Parsed[]; normal?: Parsed[] | null; rates?: Rates | null; pro: Pro; matches: RankedMatch[]; facts: StaticData; abilityIds: Record<string, string>; patch: Snapshot['patch']; now: number; /** Valve's tiers of neutral items in this patch. Without them nothing is said of those. */ neutral?: Notes['neutral']; /** Prices of the small pieces, for what a starting purchase costs. */ parts?: Notes['parts'] }): Snapshot {
  const priced: Facts = { ...o.facts, parts: o.parts };
  const ids = o.facts.heroes.map((h) => h.id), known = new Set(ids), good = o.matches.filter((m) => usable(m, known));
  const r = ranked(good, ids), tiers = o.neutral?.tiers, p = pros(o.pro, priced, o.abilityIds, tiers), days = Object.entries(r.days).filter(([, h]) => games(h) >= FULL_DAY).map(([day, h]) => ({ day, patch: o.patch.id, h }));
  const all = [...o.pile].sort((a, b) => b[1] - a[1]).slice(0, PILE), pile = all.filter((m) => fair(m)), full = pile.filter(whole), low = (o.normal ?? []).filter((m) => fair(m) && whole(m));
  const plays = fromParsed(pile, o.facts), seen = full.length ? every(full.length === pile.length ? plays : fromParsed(full, o.facts), o.facts, o.abilityIds) : {}, sort = [...kinds(plays)].sort((a, b) => a[0] - b[0]), best = every(fromPro(o.pro, o.facts), o.facts, o.abilityIds);
  const turn = plays.length ? turns(plays, o.facts, o.abilityIds) : {}, rk = full.length ? rankedBlocks(full, priced, o.abilityIds, seen, tiers) : {}, picks = Object.fromEntries(ids.map((id) => [id, Object.values(r.heroes[id].br).reduce((a, t) => a + t[0], 0)]));
  // Each medal on its own, and only with players of that medal. Immortal is the guide's own matches.
  const some = low.flatMap(players), by = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((k) => { const g = some.filter((p) => p.medal === k); return [k, { norm: norms(g, o.rates?.[k]), first: openers(g, o.facts.items, o.rates?.[k]) }]; })), top = norms(full.flatMap(players), picks), first = openers(pile.flatMap((m) => m[5].map((x) => ({ h: x[0], pos: x[1], buy: x[4] }))), o.facts.items, picks);
  const normal = Object.fromEntries([1, 2, 3, 4, 5].map((pos) => [pos, Object.fromEntries([...Object.entries(by).map(([k, x]) => [k, x.norm[pos]] as const), ['8', top[pos]] as const].filter(([, x]) => x))])), own = Object.fromEntries(Object.entries(by).flatMap(([k, x]) => (Object.keys(x.first).length ? [[k, x.first]] : [])));
  return {
    schema: 3, base: FLOOR, patch: o.patch, generatedAt: o.now,
    sources: { ranked: span(good.map((m) => m.t), good.length), pro: span(o.pro.matches.map((m) => m.t), o.pro.matches.length), parsed: { ...span(pile.map((m) => m[1]), pile.length), full: full.length, ...(all.length > pile.length ? { odd: all.length - pile.length } : {}) }, ...(low.length ? { normal: span(low.map((m) => m[1]), low.length) } : {}) },
    history: days.sort((a, b) => a.day.localeCompare(b.day)),
    heroes: Object.fromEntries(ids.map((id) => [id, { ...r.heroes[id], ...p.heroes[id], ...roles(p.heroes[id].by, best[id]), ...(rk[id] ? { rk: rk[id] } : {}), ...(Object.keys(turn[id] ?? {}).length ? { turn: turn[id] } : {}) } as HeroData])),
    ...(plays.length ? { swaps: swaps(plays) } : {}),
    game: p.game, kinds: [0, 1].map((k) => sort.filter((x) => x[1] === k).map((x) => x[0])) as [number[], number[]], norms: { first, own, ranked: normal, pro: norms(rows(o.pro)) },
  };
}
