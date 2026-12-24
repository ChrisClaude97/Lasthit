/** The heroes to pick, for the draft and for the live panel: one list, so the same draft gives the same heroes in the same order on both screens. */
import { MIN, THIN } from '../config';
import { pickPos } from '../pick';
import { suggest, thin, total, type Suggestion } from '../stats';
import type { Snapshot } from '../types';

export const MOST = 8;
export interface Options { /** The ones to show: enough games first, then small samples, each group from best to worst. */ list: Suggestion[]; /** Every one of them has few games. */ small: boolean; /** Everyone with numbers against this draft, best first. */ all: Suggestion[] }
/** `only`: just these heroes, for "my heroes". */
export function options(snap: Snapshot, foes: number[], mates: number[], pos: number, only?: number[]): Options {
  const rows = suggest(snap, foes, mates, pos, (id) => pickPos(snap, id)?.v ?? null), all = rows.filter((r) => r.known === rows[0].known), mine = only ? all.filter((r) => only.includes(r.id)) : all;
  const good = mine.filter((r) => r.score > 0), first = [...good.filter((r) => !thin(r)), ...good.filter(thin)], rest = mine.filter((r) => r.score <= 0);
  // With fewer than three ahead, the ones that lose the least come after them: an empty list helps nobody.
  const list = (first.length < 3 ? [...first, ...rest].slice(0, 3) : first).slice(0, MOST); return { list, small: list.length > 0 && list.every(thin), all };
}
/** Where the small samples start in the list, when there are others above them. */
export const fewFrom = (list: Suggestion[]) => { const i = list.findIndex(thin); return i > 0 && list.slice(i).every(thin) ? i : -1; };
/** Whoever wins most in that position against anybody. It doesn't look at the draft, and that is why it has many games. */
export function strong(snap: Snapshot, pos: number, taken: number[], most = 5): { id: number; n: number; wr: number }[] {
  return Object.keys(snap.heroes).map(Number).filter((id) => !taken.includes(id) && (!pos || (pickPos(snap, id)?.v.some((p) => p.pos === pos) ?? false)))
    .map((id) => { const x = total(snap.heroes[id].br); return { id, n: x[0], wr: x[0] ? x[1] / x[0] : 0 }; }).filter((x) => x.n >= Math.max(THIN.draft, MIN.bracket) && x.wr > 0.5).sort((a, b) => b.wr - a.wr).slice(0, most);
}
