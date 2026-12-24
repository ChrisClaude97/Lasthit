/** The build of a hero as the 7k+ or pro games of LastHit show it, to start a guide from it instead of from a blank page. The author looks at it, changes it and signs it. */
import { MIN } from '../config';
import { emptyBuild, lettersOf, levelsFor, MAX_ITEMS, PHASES, type Build } from '../creators';
import { blocks, opens, type Side } from '../pick';
import type { Hero, Item, Snapshot } from '../types';

export function dataBuild(snap: Snapshot, hero: Hero, items: Record<string, Item>): { build: Build; n: number; side: Side } | null {
  const side = opens(snap, hero.id), b = blocks(hero, snap, items, side), build = emptyBuild(), letter = lettersOf(hero);
  const order = (b.builds?.[0].order ?? []).map((o) => letter(o[1])).join(''); if (order && levelsFor(hero, order)) build.order = order;
  // Only a talent that more than half took, among enough games.
  build.tal = hero.tal.map((pair, i) => { const l = b.tal.find((x) => x.level === 10 + 5 * i); if (!l || l.n < MIN.talentTier) return null; const x = l.sides.find((y) => (y.share ?? 0) > 0.5), at = x ? pair.findIndex((y) => y.id === x.t.id) : -1; return at === 0 || at === 1 ? at : null; });
  if (b.plan) for (const p of PHASES) build.items[p] = b.plan[p].map((x) => x.k).filter((k) => items[k]).slice(0, p === 'late' ? 6 : MAX_ITEMS);
  if (!build.order && !b.plan) return null;
  return { build: { ...build, base: true }, n: b.n, side };
}
