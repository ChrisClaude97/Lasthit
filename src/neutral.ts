/** Neutral items on the pages: the tiers of the patch and what one position of a hero crafts in each. No React here, so tests can read it. */
import type { Blocks } from './pick';
import type { Notes, Say } from './types';

export type Tier = NonNullable<Notes['neutral']>['tiers'][number];
const NONE: Tier[] = [];
export const tiersOf = (notes: Notes): Tier[] => notes.neutral?.tiers ?? NONE;
/** `n`: games that crafted in this tier. `l`: the ones they chose, most first, or null when the games are too few. `kept`: games that stayed with the item of the tier before. */
export interface Crafted { tier: number; at: number; n: number; l: { k: string; n: number; w: number }[] | null; e: { k: string; n: number }[]; kept: number }
/** Null: nobody has counted this position yet. An item that isn't in today's tier is left out. */
export function craftedBy(b: Pick<Blocks, 'now'>, tiers: Tier[]): { n: number; t: Crafted[] } | null {
  const x = b.now?.neu; if (!x || !x.n) return null;
  return { n: x.n, t: tiers.map((t, i) => { const y = x.t[i], l = y?.l?.filter(([k]) => t.items.some((g) => g.k === k)).map(([k, n, w]) => ({ k, n, w })); return { tier: i + 1, at: t.at, n: y?.n ?? 0, l: l?.length ? l : null, e: (y?.e ?? []).filter(([k]) => t.extra.some((g) => g.k === k)).map(([k, n]) => ({ k, n })), kept: y?.kept ?? 0 }; }) };
}
/** The name and the text of a neutral item in today's patch. */
export const neutralOf = (tiers: Tier[], k: string): { n: Say; d?: Say; tier: number } | undefined => { for (const [i, t] of tiers.entries()) { const g = t.items.find((x) => x.k === k); if (g) return { n: g.n, d: g.d, tier: i + 1 }; } return undefined; };
/** One line: Valve writes some of them in several. */
export const flat = (s: string) => s.replace(/\n+/g, ' ');
