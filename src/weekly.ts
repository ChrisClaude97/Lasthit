import type { Entry, Previous, Snapshot } from './types';

export type Week = Extract<Entry, { k: 'week' }>;
/** Fewer ranked games than this in either patch and a hero doesn't take part. */
export const WEEK_MIN = 1000;
/** Weeks start on Monday, UTC. */
export const weekOf = (at: number) => Math.floor((at / 86400 - 4) / 7);
export const latestWeek = (log: Entry[]) => log.find((e): e is Week => e.k === 'week') ?? null;

/**
 * Hero of the week: the one whose ranked win rate rose most from the patch before to this one, among those that weren't it yet on this patch.
 * Two separate samples, one per patch, never added. Rises that chance alone could explain don't count.
 */
export function heroOfTheWeek(s: Snapshot, prev: Previous, log: Entry[], now: number): Week | null {
  const last = latestWeek(log), was = prev.ranked;
  if (!was || prev.fills !== s.patch.id || (last?.id === s.patch.id && weekOf(last.at) >= weekOf(now))) return null;
  const done = new Set(log.flatMap((e) => (e.k === 'week' && e.id === s.patch.id ? [e.hero] : [])));
  const rows = Object.entries(s.heroes).flatMap(([id, h]) => {
    const [n, w] = Object.values(h.br).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]), [n0, w0] = was.h[id] ?? [0, 0];
    if (n < WEEK_MIN || n0 < WEEK_MIN || done.has(Number(id))) return [];
    const up = w / n - w0 / n0; return up > 3 * Math.sqrt(0.25 / n + 0.25 / n0) ? [{ hero: Number(id), a: [n0, w0] as [number, number], b: [n, w] as [number, number], up }] : [];
  }).sort((x, y) => y.up - x.up);
  return rows.length ? { at: now, k: 'week', id: s.patch.id, from: prev.patch, hero: rows[0].hero, a: rows[0].a, b: rows[0].b } : null;
}
