import { trend, type Trend } from './stats';
import type { Entry, Snapshot } from './types';

export type Week = Extract<Entry, { k: 'week' }> & { cut: string };
/** Weeks start on Monday, UTC. */
export const weekOf = (at: number) => Math.floor((at / 86400 - 4) / 7);
/** Only the ones made from matches of 7,000 MMR or more. */
const isWeek = (e: Entry): e is Week => e.k === 'week' && !!e.cut;
export const latestWeek = (log: Entry[]) => log.find(isWeek) ?? null;
/**
 * The hero of the week as it goes on the front page, with the numbers of today: the last seven days of the data against the days before in the same
 * sample. The log only says who was chosen on Monday. Its numbers are of that day, so a few days later they would be of a week that is over and of
 * days that are no longer in the sample. When the one chosen isn't clearly going up any more, the clearest rise of today takes its place.
 */
export function weekNow(s: Snapshot, log: Entry[]): { hero: number; tr: Trend } | null {
  const up = (hero: number) => { const tr = trend(s, hero); return tr?.solid && tr.delta > 0 ? { hero, tr } : null; }, w = latestWeek(log), own = w?.id === s.patch.id ? up(w.hero) : null; if (own) return own;
  return Object.keys(s.heroes).map(Number).flatMap((hero) => up(hero) ?? []).sort((a, b) => b.tr.delta - b.tr.off - (a.tr.delta - a.tr.off))[0] ?? null;
}

/**
 * Hero of the week: the one whose win rate at 7,000 MMR or more rose most in the last seven days against the days before, among those that
 * weren't it yet on this patch. Two separate samples, never added. Rises that chance alone could explain don't count.
 */
export function heroOfTheWeek(s: Snapshot, log: Entry[], now: number): Week | null {
  const last = latestWeek(log); if (last?.id === s.patch.id && weekOf(last.at) >= weekOf(now)) return null;
  const done = new Set(log.flatMap((e) => (isWeek(e) && e.id === s.patch.id ? [e.hero] : [])));
  const [top] = Object.keys(s.heroes).map(Number).flatMap((hero) => { const tr = done.has(hero) ? null : trend(s, hero); return tr?.sure && tr.delta > 0 ? [{ hero, tr }] : []; }).sort((x, y) => y.tr.delta - x.tr.delta);
  return top ? { at: now, k: 'week', id: s.patch.id, from: top.tr.from, cut: top.tr.cut, to: top.tr.to, hero: top.hero, a: top.tr.a, b: top.tr.b } : null;
}
