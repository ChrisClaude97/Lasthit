/** Neutral items as players really craft them: how the matches bring them, and what a hero's page says of each tier. */
import type { Neu, Notes } from '../src/types';

/** What OpenDota says of each one made: the second, the item and its enchantment. Without an item, the player kept the one from before and only changed the enchantment. */
export interface Craft { time: number; item_neutral?: string | null; item_neutral_enhancement?: string | null }
/**
 * OpenDota's log calls one item by another name than Valve's list. Of 100 pro players of 7.42 whose last one was `guardian_shell` in the log, all 100
 * ended the match with `defiant_shell` (Dec 25 2026), and `defiant_shell` was never once in the log.
 */
const SAME: Record<string, string> = { guardian_shell: 'defiant_shell' };
/** Not made by anybody: what is left of an item after it breaks. */
const LEFT = /_broken$/;
const EXTRA = 'enhancement_';
/** "second:item:enchantment,...". Undefined when nobody asked for it, empty when none was made. */
export const packed = (l: Craft[] | null | undefined) => (l === undefined ? undefined : (l ?? []).map((x) => `${x.time}:${x.item_neutral ?? ''}:${(x.item_neutral_enhancement ?? '').replace(EXTRA, '')}`).join(','));

export type Tiers = NonNullable<Notes['neutral']>['tiers'];
/** Which tier each item is of. */
export const tierOf = (tiers: Tiers) => new Map(tiers.flatMap((t, i) => t.items.map((x) => [x.k, i] as const)));
/** The names of a log that Valve's list doesn't have: a new item, or one more with two names. */
export const unlisted = (text: string, of: Map<string, number>) => text.split(',').map((x) => x.split(':')[1]).filter((k) => k && !LEFT.test(k) && !of.has(SAME[k] ?? k));
/**
 * What one player ended up with in each tier: the item, or '' for who kept the one from before. The tiers come one after another, so one made without
 * an item is of the next tier when its minute has come, and of the same one if not. Made twice, the last one counts.
 */
export function chosen(text: string, tiers: Tiers, of = tierOf(tiers)): ([item: string, extra: string] | undefined)[] {
  const out: ([string, string] | undefined)[] = tiers.map(() => undefined); let next = 0;
  for (const [time, key, extra] of text.split(',').filter(Boolean).map((x) => x.split(':')).sort((a, b) => +a[0] - +b[0])) {
    if (LEFT.test(key)) continue; const k = SAME[key] ?? key, t = k ? of.get(k) : next < tiers.length && Number(time) >= tiers[next].at ? next : next - 1;
    if (t === undefined || t < 0) continue; if (k || !out[t]) out[t] = [k, extra]; else out[t] = [out[t]![0], extra]; next = Math.max(next, t + 1);
  }
  return out;
}
/** Items of a tier a page can show, and enchantments. The rest are only counted. */
const MOST = 5, EXTRAS = 4;
/** One position of a hero. Below `min` games a tier says how many there were and nothing else. */
export function neutralsIn(list: { neu?: string | null; won: boolean }[], tiers: Tiers, min: number): Neu | undefined {
  const of = tierOf(tiers), games = list.filter((p) => p.neu != null); if (!games.length) return undefined;
  const all = games.map((p) => ({ won: p.won, got: chosen(p.neu!, tiers, of) }));
  return { n: games.length, t: tiers.map((t, i) => {
    const made = all.flatMap((p) => (p.got[i] ? [{ won: p.won, k: p.got[i]![0], e: p.got[i]![1] }] : [])), n = made.length; if (n < min) return { n };
    const items = new Map<string, [number, number]>(), extra = new Map<string, number>(); for (const x of made) { const e = items.get(x.k) ?? [0, 0]; e[0]++; if (x.won) e[1]++; items.set(x.k, e); if (x.e) extra.set(x.e, (extra.get(x.e) ?? 0) + 1); }
    const kept = items.get('')?.[0] ?? 0; items.delete('');
    return { n, ...(kept ? { kept } : {}), l: [...items].sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0])).slice(0, MOST).map(([k, [m, w]]) => [k, m, w] as [string, number, number]), /* The log has a few of another tier: they stay in the count, but Valve's list has no words for them here. */ e: [...extra].filter(([k]) => t.extra.some((x) => x.k === EXTRA + k)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, EXTRAS).map(([k, m]) => [EXTRA + k, m] as [string, number]) };
  }) };
}
