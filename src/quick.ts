/**
 * What the first screen of a hero answers: its first big item in each position, its three worst rivals and its three best allies. The website
 * carries it with the names (whole.ts), so the page answers before the rest of the numbers comes. Made with the same functions as the rest
 * of the page, so both say the same. No React here, so tests can run it.
 */
import { THIN } from './config';
import { firstBig, foesAt, type Big, type Side } from './pick';
import { beyond, edges, leaning, margin, met, type Edge } from './stats';
import type { Item, Snapshot } from './types';

/** [hero, games, share won, points above what both heroes predict]. */
export type Tie = [id: number, n: number, wr: number, lift: number];
export interface Quick { big: Partial<Record<Side, Record<string, [k: string, n: number, of: number, at: number, also?: string, alsoN?: number]>>>; vs: Tie[]; al: Tie[]; /** With nobody at the minimum, the most games it has with one of them. */ most: [vs: number, al: number]; /** When no rival or no ally has enough games yet: the lanes of each position, the worst and the best ones for it. */ lane?: Record<string, { bad: LaneTie[]; good: LaneTie[] }> }
/** [hero, games, gold ahead at minute 10]. */
export type LaneTie = [id: number, n: number, gold: number];
export const SHOWN = 3;
const fine = (v: number) => Number(v.toFixed(5)), tie = (e: Edge): Tie => [e.id, e.n, fine(e.wr), fine(e.lift)];
/** The clear ones are chosen first, and then all of them go in the order of the points on the screen. */
const inOrder = (l: Tie[], up: boolean) => [...l].sort((a, b) => (up ? b[3] - a[3] : a[3] - b[3])), three = (l: Edge[], up: boolean) => { const x = leaning(l, up, SHOWN); return inOrder([...x.rows, ...x.maybe].map(tie), up); };
/** The lanes with enough games in each position, from the most gold behind and from the most ahead. */
const lanesOf = (snap: Snapshot, id: number) => Object.fromEntries([1, 2, 3, 4, 5].flatMap((p) => { const l = foesAt(snap, id, 'ranked', p).filter((x) => x.n >= THIN.lane).map((x): LaneTie => [x.id, x.n, x.gold]); return l.length ? [[p, { bad: l.filter((x) => x[2] < 0).reverse().slice(0, SHOWN), good: l.filter((x) => x[2] > 0).slice(0, SHOWN) }]] : []; })) as NonNullable<Quick['lane']>;
export function quickOf(snap: Snapshot, id: number, items: Record<string, Item>): Quick {
  const h = snap.heroes[id], bigs = (d: Parameters<typeof firstBig>[0]) => Object.fromEntries([1, 2, 3, 4, 5].flatMap((p) => { const b = firstBig(d, p, items); return b ? [[p, [b.k, b.n, b.of, b.at, ...(b.also ?? [])]]] : []; })) as Record<string, [string, number, number, number, string?, number?]>;
  const others = Object.keys(snap.heroes).map(Number).filter((x) => x !== id), most = (k: 'vs' | 'al') => others.reduce((a, x) => Math.max(a, met(snap, id, x, k)), 0);
  const vs = three(edges(snap, id, 'vs'), false), al = three(edges(snap, id, 'al'), true), lane = vs.length && al.length ? {} : lanesOf(snap, id);
  return { big: { ranked: bigs(h?.rk), pro: bigs(h) }, vs, al, most: [most('vs'), most('al')], ...(Object.keys(lane).length ? { lane } : {}) };
}
/** The one that came with the names, or a fresh one from the whole data. */
export const quick = (snap: Snapshot, id: number, items: Record<string, Item>): Quick => { const q = snap.heroes[id]?.q; return q ? { ...q, vs: inOrder(q.vs, false), al: inOrder(q.al, true) } : quickOf(snap, id, items); };
export const bigOf = (q: Quick, side: Side, pos: number): Big | null => { const b = q.big[side]?.[pos]; return b ? { k: b[0], n: b[1], of: b[2], at: b[3], ...(b[4] && b[5] ? { also: [b[4], b[5]] as [string, number] } : {}) } : null; };
export const solidTie = ([, n, , lift]: Tie) => beyond(lift, margin(n));

/** Every pair of heroes once, in the order of `ids`: [games, wins of the first] as enemies and as allies. A tenth of the whole data, and all that picking a hero needs. */
export interface Pairs { at: number; ids: number[]; vs: number[]; al: number[] }
export function pairsOf(s: Snapshot): Pairs {
  const ids = Object.keys(s.heroes).map(Number).sort((a, b) => a - b), out: Pairs = { at: s.generatedAt, ids, vs: [], al: [] };
  for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) for (const k of ['vs', 'al'] as const) { const t = s.heroes[a][k]?.[b]; out[k].push(t?.[0] ?? 0, t?.[1] ?? 0); }
  return out;
}
/** The first part of the data with its pairs in place, seen from both heroes. Still light: the rest is on its way. */
export function withPairs(s: Snapshot, p: Pairs): Snapshot {
  if (p.at !== s.generatedAt) return s; const heroes = Object.fromEntries(Object.entries(s.heroes).map(([id, h]) => [id, { ...h, vs: {}, al: {} } as typeof h])); let i = 0;
  for (const [x, a] of p.ids.entries()) for (const b of p.ids.slice(x + 1)) { for (const k of ['vs', 'al'] as const) { const n = p[k][i], w = p[k][i + 1]; if (n) { heroes[a][k]![b] = [n, w]; heroes[b][k]![a] = [n, k === 'vs' ? n - w : w]; } } i += 2; }
  return { ...s, heroes, pairs: true };
}
