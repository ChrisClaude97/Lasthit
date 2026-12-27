/**
 * What a hero really leaves the fountain with: one whole purchase somebody made, which always fits in the gold everybody starts with. The items most
 * bought, taken one by one, don't: half of the players choose one and the other half another, and together they cost more than there is.
 */
import { MIN, START_GOLD } from '../src/config';
import type { Item, Notes, Opening } from '../src/types';

/** Each item with how many of it: "branches*2,tango". */
export const read = (set: string): [string, number][] => set.split(',').filter(Boolean).map((x) => { const [k, q] = x.split('*'); return [k, Number(q ?? 1)]; });
export type Price = (k: string) => number | undefined;
export const priceOf = (items: Record<string, Item>, parts?: Notes['parts']): Price => (k) => items[k]?.c ?? parts?.[k]?.c;
/** What the whole purchase costs. Undefined when the price of something in it isn't known. */
export function cost(set: string, price: Price): number | undefined { let sum = 0; for (const [k, q] of read(set)) { const p = price(k); if (p == null) return undefined; sum += p * q; } return sum; }
/** Nobody leaves with more than the gold there is. The log keeps everything that was bought, also what was sold back a moment later, so a dearer one isn't what they left with. */
export const fits = (set: string, price: Price) => { const g = cost(set, price); return g !== undefined && g > 0 && g <= START_GOLD; };

/** A finished item is logged next to the pieces it was made of: with a Magic Wand come its stick and its two branches. They are the wand, and their gold isn't paid twice. Pieces that only fill part of it were bought apart. */
export function net(set: string, items: Record<string, Item>): string {
  const m = new Map(read(set)); for (const [k, q] of [...m]) for (let i = 0; i < q; i++) {
    const need = new Map<string, number>(); for (const c of items[k]?.of ?? []) need.set(c, (need.get(c) ?? 0) + 1);
    if (need.size && [...need].every(([c, x]) => (m.get(c) ?? 0) >= x)) for (const [c, x] of need) { const left = m.get(c)! - x; if (left) m.set(c, left); else m.delete(c); }
  }
  return [...m].map(([k, q]) => (q > 1 ? `${k}*${q}` : k)).join(',');
}

/** `sets`: the whole starting purchase of each game, already without the pieces of what is finished. The one most repeated and, when none is repeated enough, the real one that shares most gold with the rest. */
export function opening(sets: string[], price: Price): Opening | undefined {
  const all = sets.filter(Boolean), ok = all.filter((s) => fits(s, price)); if (all.length < MIN.build || !ok.length) return undefined;
  const times = new Map<string, number>(); for (const s of ok) times.set(s, (times.get(s) ?? 0) + 1);
  const list = [...times].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); let [set, same] = list[0]; const top = same >= MIN.build;
  if (!top) {
    // How many games leave with that many of it, or more.
    const has = new Map<string, number>(); for (const s of ok) for (const [k, q] of read(s)) for (let i = 1; i <= q; i++) has.set(`${k}*${i}`, (has.get(`${k}*${i}`) ?? 0) + 1);
    const like = (s: string) => read(s).reduce((a, [k, q]) => { for (let i = 1; i <= q; i++) a += price(k)! * has.get(`${k}*${i}`)!; return a; }, 0), twice = list.filter((x) => x[1] > 1);
    [set, same] = (twice.length ? twice : list).map((x) => [x, like(x[0])] as const).sort((a, b) => b[1] - a[1] || b[0][1] - a[0][1] || a[0][0].localeCompare(b[0][0]))[0][0];
  }
  return { n: all.length, same, ...(top ? { top: 1 as const } : {}), gold: cost(set, price)!, l: read(set).map(([k, q]) => [k, q, all.filter((s) => read(s).some((x) => x[0] === k)).length]) };
}
