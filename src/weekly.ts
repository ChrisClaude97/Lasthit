import { trend } from './stats';
import type { Entry, Snapshot } from './types';

export type Week = Extract<Entry, { k: 'week' }> & { cut: string };
/** Weeks start on Monday, UTC. */
export const weekOf = (at: number) => Math.floor((at / 86400 - 4) / 7);
/** Only the ones made from matches of 7,000 MMR or more. */
const isWeek = (e: Entry): e is Week => e.k === 'week' && !!e.cut;
export const latestWeek = (log: Entry[]) => log.find(isWeek) ?? null;

/**
 * Hero of the week: the one whose win rate at 7,000 MMR or more rose most in the last seven days against the days before, among those that
 * weren't it yet on this patch. Two separate samples, never added. Rises that chance alone could explain don't count.
 */
export function heroOfTheWeek(s: Snapshot, log: Entry[], now: number): Week | null {
  const last = latestWeek(log); if (last?.id === s.patch.id && weekOf(last.at) >= weekOf(now)) return null;
  const done = new Set(log.flatMap((e) => (isWeek(e) && e.id === s.patch.id ? [e.hero] : [])));
  const [top] = Object.keys(s.heroes).map(Number).flatMap((hero) => { const tr = done.has(hero) ? null : trend(s, hero); return tr?.sure && tr.delta > 0 ? [{ hero, tr }] : []; }).sort((x, y) => y.tr.delta - x.tr.delta);
  return top ? { at: now, k: 'week', id: s.patch.id, from: top.tr.from, cut: top.tr.cut, hero: top.hero, a: top.tr.a, b: top.tr.b } : null;
}
