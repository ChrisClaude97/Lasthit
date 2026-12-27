/** The build of a hero as the 7k+ or pro games of LastHit show it, to start a guide from it instead of from a blank page. The author looks at it, changes it and signs it. */
import { MIN } from '../config';
import { AGHS, emptyBuild, lettersOf, levelsFor, MAX_ITEMS, MAX_NEU, PHASES, readNeu, type AghsSay, type Build } from '../creators';
import { craftedBy, type Tier } from '../neutral';
import { blocks, mainRole, opens, rolesIn, type Side } from '../pick';
import { LATE, type Plan } from '../stats';
import { bought, UPS } from '../teach';
import type { Hero, Item, Snapshot } from '../types';

/** `pos`: the position of the guide. 0, nobody chose yet: the one the hero is played in most. A position without enough games has nothing to bring, and nothing from another one comes instead. */
export function dataBuild(snap: Snapshot, hero: Hero, items: Record<string, Item>, pos = 0, tiers: Tier[] = []): { build: Build; n: number; side: Side; pos: number } | null {
  const side = opens(snap, hero.id), role = pos || mainRole(snap, hero.id, side); if (!rolesIn(snap, hero.id, side).some((r) => r.pos === role)) return null;
  const b = blocks(hero, snap, items, side, role), build = emptyBuild(), letter = lettersOf(hero);
  const order = (b.builds?.[0].order ?? []).map((o) => letter(o[1])).join(''); if (order && levelsFor(hero, order)) build.order = order;
  // Only a talent that more than half took, among enough games.
  build.tal = hero.tal.map((pair, i) => { const l = b.tal.find((x) => x.level === 10 + 5 * i); if (!l || l.n < MIN.talentTier) return null; const x = l.sides.find((y) => (y.share ?? 0) > 0.5), at = x ? pair.findIndex((y) => y.id === x.t.id) : -1; return at === 0 || at === 1 ? at : null; });
  if (b.plan) { const from = { /* Two branches are two: the author sees what it really costs. */ start: b.plan.start.flatMap((x) => Array.from({ length: x.q }, () => x)), early: withKit(b.plan, b.plan.start.map((x) => x.k).slice(0, MAX_ITEMS)), core: coreOf(b.plan), late: [...often(b.plan.tail).slice(0, MOST_LATE)].sort((x, y) => x.at - y.at) }; for (const p of PHASES) build.items[p] = from[p].map((x) => x.k).filter((k) => items[k]).slice(0, MAX_ITEMS); }
  // Half of the games or more is "almost always". The author says why, or changes it.
  const aghs: AghsSay = {}; for (const k of AGHS) { const x = bought(b, UPS.find((u) => u[0] === k)![1]); if (x.kind !== 'none') aghs[k] = { buy: x.kind === 'rare' ? 'no' : x.k * 2 >= x.n ? 'yes' : 'some', why: '' }; } if (Object.keys(aghs).length) build.aghs = aghs;
  const neu = readNeu(craftedBy(b, tiers)?.t.map((x) => ({ l: (x.l ?? []).slice(0, MAX_NEU).map((g) => g.k), why: '' }))); if (neu) build.neu = neu;
  if (!build.order && !b.plan) return null;
  return { build: { ...build, base: true }, n: b.n, side, pos: role };
}
/** How many late items a guide begins with: the ones bought most. The author adds the rest. */
const MOST_LATE = 6;
/** The middle of the game without what the page of the hero shows under "Late game": no item is in two boxes. */
export const coreOf = (p: Plan) => p.core.filter((x) => x.at <= LATE);
export const often = <T extends { n: number }>(l: T[]) => [...l].sort((a, b) => b.n - a.n);
/** The first minutes with what is carried for the team: a support without its wards isn't one. `start`: what the guide already begins with. */
export const withKit = (p: NonNullable<ReturnType<typeof blocks>['plan']>, start = p.start.map((x) => x.k)) => [...p.kit.filter((x) => !start.includes(x.k)), ...p.early];
