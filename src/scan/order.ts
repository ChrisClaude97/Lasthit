/** Which rival is number 1 to 5: by the position they are most played in, or as they stand at the top of the game. */
import { seats } from '../plan';
import type { Snapshot } from '../types';

export interface Rival { /** 1 to 5: the number its keys carry. */ n: number; id: number }
export function rivals(snap: Snapshot, foes: number[], seat: Record<number, number> = {}, bar = false): Rival[] {
  if (bar) return foes.map((id, i) => ({ n: i + 1, id }));
  // What they put right counts first. Two in the same place would leave no answer, so only the first of them does.
  const fixed: Record<number, number> = {}, used = new Set<number>(); for (const id of foes) { const p = seat[id]; if (p && !used.has(p)) { fixed[id] = p; used.add(p); } }
  const l = seats(snap, foes, fixed), taken = new Set(l.map((x) => x.pos).filter(Boolean)), free = [1, 2, 3, 4, 5].filter((p) => !taken.has(p));
  return l.map((x) => ({ n: x.pos || free.shift()!, id: x.id })).sort((a, b) => a.n - b.n);
}
/** Puts a rival in another position. Whoever was there takes its old one. */
export function move(list: Rival[], id: number, n: number): Record<number, number> { const old = list.find((x) => x.id === id)?.n; return Object.fromEntries(list.map((x) => [x.id, x.id === id ? n : x.n === n && old ? old : x.n])); }
/** Your position in your own team, and who usually stands in front: the safe lane meets the hard one, the middle meets the middle. */
export function laneOf(snap: Snapshot, me: number, mates: number[], foes: number[], seat: Record<number, number> = {}): { pos: number; rival: number[] } {
  const pos = rivals(snap, [me, ...mates]).find((x) => x.id === me)?.n ?? 0, front = pos === 2 ? [2] : pos === 1 || pos === 5 ? [3, 4] : [1, 5]; return { pos, rival: rivals(snap, foes, seat).filter((x) => front.includes(x.n)).map((x) => x.id) };
}
