/**
 * What to buy next in this match. Pure: the build of this hero in this position, already moved by the five enemies in front (src/build.ts), less what the player has.
 * What they have comes from their own taps or, in the program for Windows, from their own six slots on the screen. The game doesn't tell their gold, so nothing here talks about it.
 */
import { lift, type Goods, type Piece } from '../build';
import type { Item } from '../types';

type All = Record<string, Item>;
/** Seconds: how long after its usual minute an item is still offered while nobody said what they have, and how long when they did, cheap and big. */
export const LATE = 240, CHEAP = 480, KEEP = 900;
/** From this second the list goes on with the items of the late game. */
export const END = 1620;
/** From here up an item is a purchase to save for. */
export const SAVE = 1000;
/** One that is bought only against these enemies shows this long before its usual minute. */
const AHEAD = 480;
/** Whether `k` ends up inside of `into`: Dragon Lance in Hurricane Pike, Boots of Speed in Guardian Greaves. */
export const inside = (k: string, into: string, items: All): boolean => (items[into]?.of ?? []).some((x) => x === k || inside(k, x, items));
/** Has it, or something bigger made with it. */
export const has = (got: string[], k: string, items: All) => got.some((x) => x === k || inside(k, x, items));
/** The boots one of which everybody buys: with one of them the others are no longer a purchase. Boots of Travel come after any of them. */
const boots = (k: string, items: All) => !!items[k]?.of.includes('boots') && items[k].c < 2000;

export interface Buy { x: Piece; cost: number; /** It isn't in the usual build: it is here because of these enemies. */ vs?: true; /** Of the late game, bought in some games only. */ some?: true }
/** The build in the order it is bought, without what they have. Of two boots, the ones more people buy, and of two that changed places this week, the ones of this week. */
export function queue(g: Goods, items: All, got: string[] = []): Piece[] {
  const l = [...g.early, ...g.core].filter((x, i, all) => items[x.k] && all.findIndex((y) => y.k === x.k) === i).sort((a, b) => a.at - b.at), pair = l.filter((x) => boots(x.k, items)).sort((a, b) => Number(b.k === g.turn) - Number(a.k === g.turn) || b.now - a.now)[0], shod = got.some((k) => boots(k, items) || inside('boots', k, items));
  return l.filter((x) => !has(got, x.k, items) && !(boots(x.k, items) && (shod || x !== pair)));
}
/** Right against these enemies and not in the usual build: the clearest proof first. */
export const against = (g: Goods, items: All, got: string[] = []): Piece[] => g.vs.filter((x) => items[x.k] && !has(got, x.k, items)).sort((a, b) => proven(b) - proven(a) || b.now - a.now);
const proven = (x: Piece) => x.proofs.reduce((a, p) => a + lift(p), 0);
/** `t`: the clock of the match. `knows`: somebody said what the player has, their taps or their own slots. Without that, what is long past its minute is taken as decided and isn't offered. */
export function nextBuys(g: Goods, items: All, got: string[], t: number, knows: boolean, most = 3, late: Piece[] = []): Buy[] {
  const still = (x: Piece) => t - x.at <= (!knows ? LATE : items[x.k].c >= SAVE ? KEEP : CHEAP), l = queue(g, items, got).filter(still), vs = against(g, items, got).find((x) => x.at - t <= AHEAD && still(x) && !l.slice(0, most).some((y) => y.k === x.k || inside(x.k, y.k, items)));
  const of = (x: Piece): Buy => ({ x, cost: items[x.k].c }), out: Buy[] = [...l.slice(0, vs ? most - 1 : most).map(of), ...(vs ? [{ ...of(vs), vs: true as const }] : [])];
  // When the usual list runs out, what is bought in the late game, the most usual first. There is no minute for those: they are bought when the game gets there.
  if (t >= END) for (const x of late) if (out.length < most && !has(got, x.k, items) && !out.some((y) => y.x.k === x.k || inside(x.k, y.x.k, items) || inside(y.x.k, x.k, items))) out.push({ ...of(x), some: true });
  return out;
}
/** The pieces it is made of, each with its price, and what the recipe costs. Nothing for what is bought in one go. */
export function pieces(k: string, items: All, price: (k: string) => number | undefined = (x) => items[x]?.c): { l: { k: string; q: number; c: number }[]; recipe: number } | null {
  const x = items[k]; if (!x?.of.length) return null; const l: { k: string; q: number; c: number }[] = []; for (const y of x.of) { const c = price(y); if (c === undefined) return null; const old = l.find((z) => z.k === y); if (old) old.q++; else l.push({ k: y, q: 1, c }); }
  return { l, recipe: x.c - l.reduce((a, y) => a + y.q * y.c, 0) };
}
