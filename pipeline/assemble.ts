import type { HeroData, Snapshot, Source, StaticData } from '../src/types';
import { pros, ranked, usable } from './aggregate';
import type { Pro, RankedMatch } from './fetch';

/** A calendar day (UTC) goes into the trend once we hold this many of its ranked matches. */
const FULL_DAY = 100_000;
const span = (t: number[], matches: number): Source => ({ matches, from: t.reduce((a, b) => Math.min(a, b), Infinity), to: t.reduce((a, b) => Math.max(a, b), 0) });
const games = (h: Record<string, [number, number]>) => Object.values(h).reduce((a, t) => a + t[0], 0) / 10;

export function assemble(o: { pro: Pro; matches: RankedMatch[]; facts: StaticData; abilityIds: Record<string, string>; patch: Snapshot['patch']; history: Snapshot['history']; now: number }): Snapshot {
  const ids = o.facts.heroes.map((h) => h.id), known = new Set(ids), good = o.matches.filter((m) => usable(m, known));
  const r = ranked(good, ids), p = pros(o.pro, o.facts, o.abilityIds);
  const days = new Map(o.history.filter((d) => d.patch === o.patch.id).map((d) => [d.day, d]));
  for (const [day, h] of Object.entries(r.days)) {
    if (games(h) >= FULL_DAY && games(h) > games(days.get(day)?.h ?? {})) days.set(day, { day, patch: o.patch.id, h });
  }
  return {
    schema: 2, patch: o.patch, generatedAt: o.now,
    sources: { ranked: span(good.map((m) => m.t), good.length), pro: span(o.pro.matches.map((m) => m.t), o.pro.matches.length) },
    history: [...days.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-60),
    heroes: Object.fromEntries(ids.map((id) => [id, { ...r.heroes[id], ...p.heroes[id] } as HeroData])),
    game: p.game,
  };
}
