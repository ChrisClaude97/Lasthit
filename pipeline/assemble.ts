import { MIN } from '../src/config';
import { STATS } from '../src/creators';
import type { Hero, HeroData, RankedHero, Snapshot, Source, StaticData } from '../src/types';
import { norms, openers, perHero, pros, ranked, rows, usable } from './aggregate';
import type { Pro, RankedMatch } from './fetch';
import { fair, players, whole, type Parsed } from './parsed';
import { every, fromParsed, fromPro, kinds, prune } from './variants';

/** The variants of the pro games of a patch are worth keeping from here on. */
const PRO_VARIANTS = 100;
/** The newest ones are enough, and the job has to fit in memory. */
export const PILE = 30_000;

/** A calendar day (UTC) goes into the trend once we hold this many of its ranked matches. */
const FULL_DAY = 100_000;
const span = (t: number[], matches: number): Source => ({ matches, from: t.reduce((a, b) => Math.min(a, b), Infinity), to: t.reduce((a, b) => Math.max(a, b), 0) });
const games = (h: Record<string, [number, number]>) => Object.values(h).reduce((a, t) => a + t[0], 0) / 10;

/** Ward spots of each phase that a page draws. The busiest are enough; how many wards there were in all is kept apart. */
const SPOTS = 40;
/** Every hero's blocks from the ranked matches read whole. What is below its minimum on every page stays out, so the file stays small. */
export function rankedBlocks(list: Parsed[], facts: StaticData, abilityIds: Record<string, string>): Record<string, RankedHero> {
  const all = list.flatMap(players), n = new Map<number, number>(), got = perHero(all, new Map(list.map((m) => [m[0], m[2]])), facts, abilityIds); for (const p of all) n.set(p.h, (n.get(p.h) ?? 0) + 1);
  const big = <T extends { n: number }>(r: Record<string, T> | undefined, min: number) => Object.fromEntries(Object.entries(r ?? {}).filter(([, x]) => x.n >= min));
  return Object.fromEntries(facts.heroes.filter((h) => n.has(h.id)).map((h) => {
    const d = got[h.id], seen = [0, 1, 2].map((ph) => d.sight!.spots.filter((s) => s[0] === ph));
    return [h.id, { n: n.get(h.id)!, pos: d.pos, items: d.items, skills: d.skills?.filter((b) => b.n >= MIN.build), tal: d.tal,
      lane: Object.fromEntries(Object.entries(big(d.lane, MIN.lane)).map(([p, l]) => [p, { ...l, vs: Object.fromEntries(Object.entries(l.vs).filter(([, v]) => v[0] >= MIN.laneVs)) }])), farm: big(d.farm, MIN.farm), big: d.big,
      obj: d.obj, dmg: d.dmg, sight: { ...d.sight!, spots: seen.flatMap((s) => s.slice(0, SPOTS)), all: seen.map((s) => s.reduce((a, x) => a + x[3], 0)) } }];
  }));
}
/** Without the matches at hand the blocks of last time stay, less what Valve has taken away since. */
function stay(d: RankedHero, h: Hero, facts: StaticData): RankedHero {
  const tal = new Set(h.tal.flat().map((t) => t.id)), legal = new Set([STATS, ...h.ab.map((a) => a.id), ...tal]);
  return { ...d, skills: d.skills?.filter((b) => b.order.every((o) => legal.has(o[1]))), tal: Object.fromEntries(Object.entries(d.tal ?? {}).filter(([id]) => tal.has(Number(id)))), ...(d.items ? { items: { ...d.items, list: d.items.list.filter((e) => facts.items[e[0]]) } } : {}), ...(d.big ? { big: Object.fromEntries(Object.entries(d.big).map(([p, b]) => [p, { ...b, l: b.l.filter((x) => facts.items[x[0]]) }])) } : {}) };
}
/** `pile`: ranked matches read whole. Without it (null) the ranked blocks and variants of `had`, the data on the phones, stay as they are. */
export function assemble(o: { pile?: Parsed[] | null; had?: Snapshot; pro: Pro; matches: RankedMatch[]; facts: StaticData; abilityIds: Record<string, string>; patch: Snapshot['patch']; history: Snapshot['history']; now: number }): Snapshot {
  const ids = o.facts.heroes.map((h) => h.id), known = new Set(ids), good = o.matches.filter((m) => usable(m, known));
  const r = ranked(good, ids), p = pros(o.pro, o.facts, o.abilityIds);
  const days = new Map(o.history.filter((d) => d.patch === o.patch.id).map((d) => [d.day, d]));
  for (const [day, h] of Object.entries(r.days)) {
    if (games(h) >= FULL_DAY && games(h) > games(days.get(day)?.h ?? {})) days.set(day, { day, patch: o.patch.id, h });
  }
  const all = (o.pile ?? []).filter((m) => m[1] >= o.patch.since).sort((a, b) => b[1] - a[1]).slice(0, PILE), pile = all.filter((m) => fair(m)), mine = o.had?.patch.id === o.patch.id ? o.had : undefined;
  const plays = pile.length ? fromParsed(pile, o.facts) : null, seen = plays && every(plays, o.facts, o.abilityIds), sort = plays && [...kinds(plays)].sort((a, b) => a[0] - b[0]), kind = sort ? [0, 1].map((k) => sort.filter((x) => x[1] === k).map((x) => x[0])) as [number[], number[]] : mine?.kinds, best = every(fromPro(o.pro, o.facts), o.facts, o.abilityIds);
  const full = pile.filter(whole), rk = full.length ? rankedBlocks(full, o.facts, o.abilityIds) : null, medals: Record<string, number> = {}; for (const m of pile) { const k = Math.floor(m[4] / 10); medals[k] = (medals[k] ?? 0) + 1; }
  const parsed = seen ? { ...span(pile.map((m) => m[1]), pile.length), full: full.length, rank: medals, ...(all.length > pile.length ? { odd: all.length - pile.length } : {}) } : mine?.sources.parsed;
  const picks = Object.fromEntries(ids.map((id) => [id, Object.values(r.heroes[id].br).reduce((a, t) => a + t[0], 0)])), normal = full.length ? norms(full.flatMap(players), good.length ? picks : undefined) : mine?.norms?.ranked,
    first = pile.length ? openers(pile.flatMap((m) => m[5].map((p) => ({ h: p[0], pos: p[1], buy: p[4] }))), o.facts.items, good.length ? picks : undefined) : mine?.norms?.first;
  const extra = (id: number) => { const old = mine?.heroes[id]?.var, hero = o.facts.heroes.find((h) => h.id === Number(id))!, v = seen ? seen[id] : old && prune(old, hero, o.facts, new Set()), b = best[id], had = mine?.heroes[id]?.rk, k = seen ? rk?.[id] : had && stay(had, hero, o.facts); return { ...(k ? { rk: k } : {}), ...(v ? { var: v } : {}), ...(b && b.n >= PRO_VARIANTS ? { pvar: b } : {}) }; };
  return {
    schema: 2, patch: o.patch, generatedAt: o.now,
    sources: { ranked: span(good.map((m) => m.t), good.length), pro: span(o.pro.matches.map((m) => m.t), o.pro.matches.length), ...(parsed ? { parsed } : {}) },
    history: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-60),
    heroes: Object.fromEntries(ids.map((id) => [id, { ...r.heroes[id], ...p.heroes[id], ...extra(id) } as HeroData])),
    game: p.game, ...(kind ? { kinds: kind } : {}), norms: { ...(first ? { first } : {}), ...(normal ? { ranked: normal } : {}), pro: Object.fromEntries(Object.entries(norms(rows(o.pro))).flatMap(([k, x]) => (x.all ? [[k, x.all]] : []))) },
  };
}
