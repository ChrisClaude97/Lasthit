/** The heroes to pick, for the draft and for the live panel: one list, so the same draft gives the same heroes in the same order on both screens. */
import { MIN } from '../config';
import { pickPos, wonAt } from '../pick';
import { suggest, thin, thinRate, total, type Suggestion } from '../stats';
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
/** As it goes on the screen: the ones with enough games keep their order and the small samples go by name, because an order between them would be chance. */
export const shown = (list: Suggestion[], name: (id: number) => string) => [...list.filter((r) => !thin(r)), ...list.filter(thin).sort((a, b) => name(a.id).localeCompare(name(b.id)))];
/** Where the small samples start in the list, when there are others above them. */
export const fewFrom = (list: Suggestion[]) => { const i = list.findIndex(thin); return i > 0 && list.slice(i).every(thin) ? i : -1; };
/**
 * Whoever wins most against anybody. With a position, only its games in that position count, never the ones of another: change the position and the list and its numbers change.
 * The ones with enough games go first, as in the other list. It doesn't look at the draft.
 */
export const strong = (snap: Snapshot, pos: number, taken: number[], most = 5): Won[] => winners(snap, pos).filter((x) => x.wr > 0.5 && !taken.includes(x.id)).slice(0, most);
export interface Won { id: number; n: number; wr: number }
/** Every hero with enough games for a win rate in that position (0: in any), the ones that win most first and the small samples after the rest. The list of heroes and the draft use this order. */
export function winners(snap: Snapshot, pos: number): Won[] {
  const rows = Object.keys(snap.heroes).map(Number).flatMap((id) => { const x = pos ? wonAt(snap, id, pos) : total(snap.heroes[id].br); return x && x[0] >= MIN.bracket ? [{ id, n: x[0], wr: x[1] / x[0] }] : []; }).sort((a, b) => b.wr - a.wr);
  return [...rows.filter((x) => !thinRate(x.n)), ...rows.filter((x) => thinRate(x.n))];
}
