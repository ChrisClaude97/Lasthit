/**
 * What a list of averages hides about the build of a hero in one position: the pieces it plays with before the big item is finished (Dragon Lance
 * before Hurricane Pike), which big items really go together in one game, and what people started or stopped buying this week.
 */
import { BIG, MIN, MOVE, WEEK } from '../src/config';
import type { Item, RoleBlocks } from '../src/types';

export interface Game { won: boolean; /** When the match started. */ t?: number; /** First purchase of each item, in seconds. */ first: Map<string, number> }
type Items = NonNullable<RoleBlocks['items']>;
/** From this price on a piece is something to play with, and not one more part on the way. */
const PIECE = 1000, /** Bought in this share of the games. */ SHARE = 0.2, /** Carried this many seconds before it becomes something bigger. What is bought together with the rest of the item isn't a step. */ HELD = 180, /** Sets of big items kept. */ SETS = 3, /** Changes of the week kept. */ CHANGES = 6;
/** Aghanim's Blessing is made of a Scepter that was already finished: it doesn't undo it. */
const BLESSING = 'ultimate_scepter_2';
const mid = (l: number[]) => { const x = [...l].sort((a, b) => a - b); return Math.round(x.length % 2 ? x[(x.length - 1) / 2] : (x[x.length / 2 - 1] + x[x.length / 2]) / 2); };

/** The bigger item this one ended in, in one game. */
const ended = (g: Game, k: string, items: Record<string, Item>) => { const t = g.first.get(k)!; let to: string | undefined; for (const [b, at] of g.first) if (b !== BLESSING && at >= t && items[b]?.of.includes(k) && (!to || at < g.first.get(to)!)) to = b; return to; };

export function steps(games: Game[], items: Record<string, Item>, hide: (k: string) => boolean, end?: number): Pick<Items, 'parts' | 'sets' | 'week'> {
  const real = (k: string) => !!items[k] && items[k].k !== 'c' && !hide(k), seen = new Map<string, { n: number; w: number; at: number[]; to: Map<string, number>; gap: number[] }>();
  const ends = games.map((g) => new Map([...g.first.keys()].filter((k) => real(k) && items[k].c >= PIECE).map((k) => [k, ended(g, k, items)])));
  games.forEach((g, i) => { for (const [k, to] of ends[i]) { let e = seen.get(k); if (!e) seen.set(k, (e = { n: 0, w: 0, at: [], to: new Map(), gap: [] })); const t = g.first.get(k)!; e.n++; if (g.won) e.w++; e.at.push(t); if (to) { e.to.set(to, (e.to.get(to) ?? 0) + 1); e.gap.push(g.first.get(to)! - t); } } });
  /** What this hero usually turns into something bigger. In a game that ended before, it isn't a finished item either. */
  const piece = new Set([...seen].filter(([, e]) => e.gap.length >= 0.5 * e.n).map(([k]) => k));
  const parts = [...piece].map((k) => [k, seen.get(k)!] as const).filter(([, e]) => e.n >= Math.max(MIN.item, SHARE * games.length) && mid(e.gap) >= HELD)
    .map(([k, e]) => { const [to, done] = [...e.to].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]; return [k, e.n, e.w, mid(e.at), to, done] as [string, number, number, number, string, number]; }).sort((a, b) => a[3] - b[3]);

  // The first two or three big items finished in each game, in any order: 'Manta and Pike' is the same plan as 'Pike and Manta'.
  const big = games.map((g, i) => [...ends[i]].filter(([k, to]) => items[k].c >= BIG && k !== BLESSING && !to && !piece.has(k)).map(([k]) => [k, g.first.get(k)!] as const).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([k]) => k));
  const together = (size: number): Items['sets'] => {
    const by = new Map<string, number[]>(); let of = 0, w = 0; big.forEach((l, i) => { if (l.length < size) return; of++; if (games[i].won) w++; const key = l.slice(0, size).sort().join(','); const x = by.get(key); if (x) x.push(i); else by.set(key, [i]); });
    const l = [...by].filter(([, x]) => x.length >= MIN.item).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, SETS).map(([key, x]) => ({ n: x.length, w: x.filter((i) => games[i].won).length, k: key.split(',').map((k) => {
      const first = items[k].of.map((p) => [p, x.filter((i) => games[i].first.has(p) && games[i].first.get(p)! <= games[i].first.get(k)!)] as const).filter(([p, y]) => items[p]?.c >= PIECE && y.length >= 0.5 * x.length && mid(y.map((i) => games[i].first.get(k)! - games[i].first.get(p)!)) >= HELD).map(([p, y]) => [p, mid(y.map((i) => games[i].first.get(p)!))] as const).sort((a, b) => a[1] - b[1])[0];
      return [k, mid(x.map((i) => games[i].first.get(k)!)), ...(first ?? [])] as [string, number, string?, number?];
    }).sort((a, b) => a[1] - b[1]) }));
    return l.length ? { size, of, w, l } : undefined;
  };
  const sets = together(3) ?? together(2);

  /** The last WEEK days against the ones before. Only what can't be luck, and a piece isn't told apart from what it becomes. */
  let week: Items['week'];
  if (end && games.length && games.every((g) => g.t)) {
    const from = end - WEEK * 86400, old = games.filter((g) => g.t! < from), now = games.filter((g) => g.t! >= from), has = (l: Game[], k: string) => l.filter((g) => g.first.has(k)); week = { from, a: old.length, b: now.length };
    if (old.length >= MIN.week && now.length >= MIN.week) {
      const moved = [...seen.keys()].flatMap((k) => { const a = has(old, k).length, x = has(now, k), b = x.length, p = (a + b) / games.length, by = b / now.length - a / old.length, off = Math.sqrt(p * (1 - p) * (1 / old.length + 1 / now.length)); return off > 0 && Math.abs(by) >= MOVE.by && Math.abs(by) >= MOVE.sure * off ? [{ k, a, b, w: x.filter((g) => g.won).length, at: mid((b ? x : has(old, k)).map((g) => g.first.get(k)!)), by }] : []; });
      const l = moved.filter((x) => !(piece.has(x.k) && moved.some((y) => items[y.k].of.includes(x.k) && Math.sign(y.by) === Math.sign(x.by)))).sort((x, y) => Math.abs(y.by) - Math.abs(x.by)).slice(0, CHANGES).map((x) => [x.k, x.a, x.b, x.w, x.at] as [string, number, number, number, number]);
      week.l = l;
    }
  }
  return { ...(parts.length ? { parts } : {}), ...(sets ? { sets } : {}), ...(week ? { week } : {}) };
}
