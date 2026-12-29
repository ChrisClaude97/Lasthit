/** Their last ten ranked games next to players of their medal in the same positions: five numbers a game, and which one to work on. No React here, so tests can run it. */
import type { Norm, Snapshot, Sum } from '../types';
import { latest, posOf, type Kept } from './games';

export const SUMS: Sum[] = ['d', 'ka', 'cs', 'hd', 'td'];
/** Games needed before a mean says anything. */
export const LEAST = 3;
/** One game of the list. `pos` 0: not known. `e` is missing when OpenDota doesn't say how it ended. */
export interface Row { m: number; t: number; d: number; h: number; won: boolean; pos: number; read: boolean; e?: [k: number, d: number, a: number, cs: number, hd: number, td: number] }
/** `mine` and `usual`: a game, on average. `v`: 1 better than their medal, -1 worse, 0 as usual, null when it can't be said. `n`: their games in it. */
export interface Mean { k: Sum; n: number; v: 1 | 0 | -1 | null; z: number; mine?: number; usual?: number }
export interface Lately { rows: Row[]; won: number; /** The position they played most, and in how many. */ most: [pos: number, n: number] | null; means: Mean[]; /** Games of their medal behind the comparison. */ base: number; /** The number to work on first, or the one that goes best. */ first: Mean | null }

const read = (k: Sum, e: NonNullable<Row['e']>) => (k === 'd' ? e[1] : k === 'ka' ? e[0] + e[2] : k === 'cs' ? e[3] : k === 'hd' ? e[4] : e[5]);
export function lately(kept: Kept, snap: Snapshot, since: number): Lately {
  const rows = latest(kept, since).map((x): Row => ({ m: x.match_id, t: x.start_time, d: x.duration, h: x.h!, won: x.w!, pos: posOf(kept, x.match_id), read: x.version != null, ...(x.e ? { e: x.e } : {}) }));
  const norm = (pos: number): Norm['all'] => snap.norms?.ranked?.[pos]?.[kept.medal]?.all, seen = new Set<number>(), n = new Map<number, number>(); for (const x of rows) if (x.pos) n.set(x.pos, (n.get(x.pos) ?? 0) + 1);
  const means = SUMS.map((k): Mean => {
    // A support is not told off for leaving the last hits.
    const l = rows.filter((x) => x.e && x.pos && !(k === 'cs' && x.pos > 3)), mine = l.length ? l.reduce((a, x) => a + read(k, x.e!), 0) / l.length : undefined, own = l.map((x) => norm(x.pos)); if (l.length < LEAST || own.some((x) => !x)) return { k, n: l.length, v: null, z: 0, ...(mine === undefined ? {} : { mine }) };
    l.forEach((x) => seen.add(x.pos)); const usual = own.reduce((a, x) => a + x![k][0], 0) / l.length, sd = Math.sqrt(own.reduce((a, x) => a + x![k][1] ** 2, 0)) / l.length, z = sd ? ((mine! - usual) / sd) * (k === 'd' ? -1 : 1) : 0;
    return { k, n: l.length, mine: mine!, usual, z, v: z >= 1 ? 1 : z <= -1 ? -1 : 0 };
  });
  const said = means.filter((x) => x.v !== null).sort((a, b) => a.z - b.z), top = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? null;
  return { rows, won: rows.filter((x) => x.won).length, most: top, means, base: [...seen].reduce((a, p) => a + norm(p)!.n, 0), first: said[0]?.v === -1 ? said[0] : said.filter((x) => x.v === 1).pop() ?? null };
}
