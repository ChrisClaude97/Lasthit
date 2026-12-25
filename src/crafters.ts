/** Which heroes craft a neutral item the most. No React here, so tests can read it. */
import { MIN } from './config';
import type { Tier } from './neutral';
import { rolesIn } from './pick';
import type { Hero, Snapshot } from './types';

/** `k` of the `n` games of 7k+ that crafted in its tier, in one position. */
export interface Crafter { id: number; pos: number; k: number; n: number }
/** The clearest first. Only positions with enough games in that tier. The daily job keeps the first five items of each tier, so a hero that takes it less often isn't here, and the page says so. */
export function crafters(snap: Snapshot, heroes: Hero[], tiers: Tier[], item: string, most = 6): Crafter[] {
  const at = tiers.findIndex((t) => t.items.some((g) => g.k === item)); if (at < 0) return [];
  return heroes.flatMap((h) => rolesIn(snap, h.id, 'ranked').flatMap(({ pos }) => { const t = snap.heroes[h.id]?.rk?.by?.[pos]?.neu?.t[at], row = t?.l?.find(([k]) => k === item); return t && row && t.n >= MIN.neutral ? [{ id: h.id, pos, k: row[1], n: t.n }] : []; }))
    .sort((a, b) => b.k / b.n - a.k / a.n || b.n - a.n).slice(0, most);
}
