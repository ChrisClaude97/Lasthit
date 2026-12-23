import type { HeroData, Snapshot, Source, StaticData } from '../src/types';
import { pros, ranked, usable } from './aggregate';
import type { Pro, RankedMatch } from './fetch';
import type { Parsed } from './parsed';
import { every, fromParsed, fromPro, prune } from './variants';

/** The variants of the pro games of a patch are worth keeping from here on. */
const PRO_VARIANTS = 100;
/** The newest ones are enough, and the job has to fit in memory. */
export const PILE = 30_000;

/** A calendar day (UTC) goes into the trend once we hold this many of its ranked matches. */
const FULL_DAY = 100_000;
const span = (t: number[], matches: number): Source => ({ matches, from: t.reduce((a, b) => Math.min(a, b), Infinity), to: t.reduce((a, b) => Math.max(a, b), 0) });
const games = (h: Record<string, [number, number]>) => Object.values(h).reduce((a, t) => a + t[0], 0) / 10;

/** `pile`: ranked matches read whole. Without it (null) the variants of `had`, the data on the phones, stay as they are. */
export function assemble(o: { pile?: Parsed[] | null; had?: Snapshot; pro: Pro; matches: RankedMatch[]; facts: StaticData; abilityIds: Record<string, string>; patch: Snapshot['patch']; history: Snapshot['history']; now: number }): Snapshot {
  const ids = o.facts.heroes.map((h) => h.id), known = new Set(ids), good = o.matches.filter((m) => usable(m, known));
  const r = ranked(good, ids), p = pros(o.pro, o.facts, o.abilityIds);
  const days = new Map(o.history.filter((d) => d.patch === o.patch.id).map((d) => [d.day, d]));
  for (const [day, h] of Object.entries(r.days)) {
    if (games(h) >= FULL_DAY && games(h) > games(days.get(day)?.h ?? {})) days.set(day, { day, patch: o.patch.id, h });
  }
  const pile = (o.pile ?? []).filter((m) => m[1] >= o.patch.since).sort((a, b) => b[1] - a[1]).slice(0, PILE), mine = o.had?.patch.id === o.patch.id ? o.had : undefined;
  const seen = pile.length ? every(fromParsed(pile, o.facts), o.facts, o.abilityIds) : null, best = every(fromPro(o.pro, o.facts), o.facts, o.abilityIds);
  const parsed = seen ? span(pile.map((m) => m[1]), pile.length) : mine?.sources.parsed;
  const extra = (id: number) => { const old = mine?.heroes[id]?.var, v = seen ? seen[id] : old && prune(old, o.facts.heroes.find((h) => h.id === Number(id))!, o.facts, new Set()), b = best[id]; return { ...(v ? { var: v } : {}), ...(b && b.n >= PRO_VARIANTS ? { pvar: b } : {}) }; };
  return {
    schema: 2, patch: o.patch, generatedAt: o.now,
    sources: { ranked: span(good.map((m) => m.t), good.length), pro: span(o.pro.matches.map((m) => m.t), o.pro.matches.length), ...(parsed ? { parsed } : {}) },
    history: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-60),
    heroes: Object.fromEntries(ids.map((id) => [id, { ...r.heroes[id], ...p.heroes[id], ...extra(id) } as HeroData])),
    game: p.game,
  };
}
