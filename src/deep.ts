/** What goes below the first screen of a hero: its latest games, items with and without, inventories. One small file per hero (pipeline/deep.ts), and it only comes when somebody opens a page that shows it. */
import type { Item, Left, RoleBlocks, Tally } from './types';

/** One game: [start, won, seconds, Radiant, kills, deaths, assists, gold a minute, experience a minute, last hits, net worth, what the six slots held, taken already: 1 Scepter 2 Shard 4 Moon Shard, moment of its pick 0-2 or -1]. */
export type Last = [at: number, won: 0 | 1, secs: number, rad: 0 | 1, k: number, d: number, a: number, gpm: number, xpm: number, cs: number, nw: number, bag: string[], extra: number, pick: number];
/** One position of a hero, on one side. Everything is counted from the same games as the rest of its page. */
export interface DeepRole {
  n: number; w: number;
  /** [item, games that bought it, wins], the ones bought by BUYERS or more. `of`: games with a purchase log. */ lift: { of: Tally; l: [string, number, number][] };
  /** Lanes with a clear rival at minute 10: all of them, more than EVEN gold ahead, less than that to either side. */ lane?: [n: number, won: number, even: number];
  /** With Radiant, with Dire. */ side: [Tally, Tally];
  /** Games that say how they ended (since December 25 2026): inventories, picks, starting items and the latest games come from these. */ ends: number;
  /** First, second and last picks of the draft. */ pick: [Tally, Tally, Tally];
  /** What it carried when the match ended, for the matches that ended in each STRETCH: games, wins and [item, games, wins]. */ bag: { n: number; w: number; l: [string, number, number][] }[];
  /** Everything bought before the horn, "branches*2,tango": games and wins of the sets most used, and what those games have in common. `w`: wins of the `n` games. */ start: { n: number; w?: number; l: [string, number, number, Left?][] };
  /** Of the builds with BEST games or more, the one that wins most, when there are at least two to compare. */ best?: NonNullable<RoleBlocks['skills']>[number]; /** Builds with that many games. */ builds: number;
  last: Last[];
}
export interface Deep { id: number; patch: string; at: number; ranked: Record<string, DeepRole>; pro: Record<string, DeepRole> }

/** Minutes where each stretch of the inventories starts. The last one has no end. */
export const STRETCH = [20, 35, 55], /** Buyers from which an item is kept, so the minimum on the screen can go down to here. */ BUYERS = 10, /** Games a skill build needs before anybody says how much it wins. */ BEST = 100;
export interface Lift { k: string; n: number; w: number; wr: number; /** The same without it. */ without: number; share: number; lift: number; off: number; solid: boolean }
export type LiftBy = 'lift' | 'wr' | 'n';
/**
 * How much more it wins with an item than without it. An item everybody buys has nothing to be compared with: both sides need `min` games.
 * `off`: how far the difference can move by chance, 95 of every 100 times. Everything in the tenths of the screen.
 */
export function lifts(x: DeepRole['lift'], min: number, by: LiftBy = 'lift', items?: Record<string, Item>, /** What the plan of the page names: it is played with, piece or not, so it stays. */ named?: Set<string>): { rows: Lift[]; /** Bought by enough, but hardly anybody went without it. */ always: string[]; few: number; /** Pieces the plan doesn't name, each with the item they are a part of that most bought: they aren't in the build, so they aren't ranked either. */ parts: [string, string][] } {
  const [N, W] = x.of, tenth = (v: number) => Math.round(v * 1000) / 1000, rows: Lift[] = [], always: string[] = [], parts: [string, string][] = []; let few = 0;
  for (const [k, n, w] of x.l) {
    const into = items && !named?.has(k) && x.l.filter((y) => y[1] >= 0.5 * n && items[y[0]]?.of.includes(k)).sort((a, b) => b[1] - a[1])[0]; if (into) { parts.push([k, into[0]]); continue; }
    if (n < min) { few++; continue; } if (N - n < min) { always.push(k); continue; }
    const wr = tenth(w / n), without = tenth((W - w) / (N - n)), /* One more win and one more loss on each side: with 20 wins of 20, the plain rule says that there is no luck at all. */ part = (a: number, b: number) => { const p = (a + 1) / (b + 2); return (p * (1 - p)) / (b + 2); }, off = 1.96 * Math.sqrt(part(w, n) + part(W - w, N - n)), lift = tenth(wr - without); rows.push({ k, n, w, wr, without, share: n / N, lift, off, solid: Math.abs(lift) > tenth(off) });
  }
  return { rows: rows.sort((a, b) => b[by] - a[by] || b.n - a.n || a.k.localeCompare(b.k)), always, few, parts };
}
/** "branches*2,tango" as [item, how many]. */
export const startOf = (set: string): [string, number][] => set.split(',').filter(Boolean).map((x) => { const [k, n] = x.split('*'); return [k, Number(n ?? 1)]; });
export type Outcome = '' | 'won' | 'lost';
/** The latest games of one position. `who`: one side or both together, each game still says whose it is. */
export function latest(d: Deep | null, role: number, who: 'ranked' | 'pro' | 'all', how: Outcome): { side: 'ranked' | 'pro'; g: Last }[] {
  const of = (side: 'ranked' | 'pro') => (d?.[side][role]?.last ?? []).map((g) => ({ side, g })), all = who === 'all' ? [...of('ranked'), ...of('pro')] : of(who);
  return all.filter((x) => !how || !!x.g[1] === (how === 'won')).sort((a, b) => b.g[0] - a.g[0]);
}
