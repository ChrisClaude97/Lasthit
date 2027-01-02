/**
 * What a hero really leaves the fountain with: one whole purchase somebody made, which always fits in the gold everybody starts with. The items most
 * bought, taken one by one, don't: half of the players choose one and the other half another, and together they cost more than there is.
 */
import { MIN, START_GOLD } from '../src/config';
import { USUAL, vsRest } from '../src/stats';
import type { Item, Left, Notes, Opening } from '../src/types';
import type { Row } from './aggregate';
import { readEnd } from './ending';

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

/** Seconds after the horn that still belong to the start: what comes in them is what the start is for. */
const SOON = 180, /** Of every hundred of those games, how many have to buy the same next. */ NEXT = 0.4;
/** One game: the whole purchase, already without the pieces of what is finished. `then`: what came in the first minutes and the second it did. `mate`: somebody else of the lane left with a Tango. `lane`: who was in front, two ranged heroes, one of each or two melee ones (0, 1, 2), or nobody can say (-1). */
export interface Out { set: string; won: boolean; then?: [string, number][]; mate?: boolean; lane?: number }
/** The games of a list that say everything their hero bought before the horn. */
export function outs(list: Row[], match: Map<number, Row[]>, items: Record<string, Item>, melee: Map<number, boolean>): Out[] {
  return list.flatMap((p) => {
    const set = p.end ? net(readEnd(p.end).start, items) : ''; if (!set) return [];
    const all = match.get(p.m) ?? [], here = (q: Row) => !!p.lane && q.lane === p.lane, mine = (q: Row) => q.s < 128 === p.s < 128, near = all.filter((q) => !mine(q) && here(q)), far = near.filter((q) => !melee.get(q.h)).length;
    return [{ set, won: p.won, then: (p.buy ?? '').split(',').flatMap((x) => { const i = x.lastIndexOf(':'), t = Number(x.slice(i + 1)), k = x.slice(0, i); return t > 0 && t <= SOON && items[k] ? [[k, t] as [string, number]] : []; }),
      mate: all.some((q) => q !== p && mine(q) && here(q) && !!q.end && read(readEnd(q.end).start).some((x) => x[0] === 'tango')), lane: !near.length || near.length > 2 ? -1 : far === near.length ? 0 : far ? 1 : 2 }];
  });
}
/** What the games with one purchase have in common, out of all of them. */
export function left(set: string, all: Out[]): Left {
  const own = all.filter((x) => x.set === set), had = new Set(read(set).map((x) => x[0])), next = new Map<string, number[]>();
  for (const x of own) for (const [k, t] of new Map([...(x.then ?? [])].sort((a, b) => b[1] - a[1]))) if (!had.has(k)) { const l = next.get(k); if (l) l.push(t); else next.set(k, [t]); }
  const mid = (l: number[]) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor((a.length - 1) / 2)]; };
  return { w: own.filter((x) => x.won).length, then: [...next].filter(([, l]) => l.length >= NEXT * own.length).map(([k, l]) => [k, l.length, mid(l)] as [string, number, number]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, 3),
    mate: own.filter((x) => x.mate).length, lane: [0, 1, 2].map((k) => [all.filter((x) => x.lane === k).length, own.filter((x) => x.lane === k).length] as [number, number]) };
}

/** What has to be true of a start before it goes out. It lives next to what makes it: written apart, one changed without the other and a whole day of data was thrown away for nothing (Dec 28). */
export const soundStart = (o: Opening, games: number, price: Price): boolean => {
  const often = (n: number) => n >= MIN.build && n / o.n >= USUAL;
  const setOk = (same: number, gold: number, l: Opening['l']) => same >= MIN.build && same <= o.n && gold > 0 && gold <= START_GOLD && l.length > 0 && l.every((x) => x[1] > 0 && x[2] >= same && x[2] <= o.n) && l.reduce((a, x) => a + (price(x[0]) ?? 0) * x[1], 0) <= gold;
  return o.same > 0 && o.same <= o.n && o.n <= games && (o.top ? (o.over ? o.over[0] : o.same) >= MIN.build : !often(o.same)) && o.gold > 0 && o.gold <= START_GOLD && o.l.length > 0
    && o.l.every((x) => x[1] > 0 && x[2] >= o.same && x[2] <= o.n) && o.l.reduce((a, x) => a + (price(x[0]) ?? 0) * x[1], 0) <= o.gold && (!o.alt || setOk(o.alt.same, o.alt.gold, o.alt.l));
};

/** Another purchase nearly as common can go first when the most repeated one wins clearly less than the rest: at least this much of its games. */
const NEAR = 0.75;
/**
 * The whole starting purchase that goes on the page. When half of the games or more leave with exactly the same, that one. Nearly nobody does: the most repeated one is eight
 * of every hundred, and shown as the plan it tells to copy what ninety two don't do. Then it is the real one that shares most gold with what the rest buy, with the share of each item.
 */
export function opening(list: Out[], price: Price): Opening | undefined {
  const all = list.filter((x) => x.set), ok = all.filter((x) => fits(x.set, price)); if (all.length < MIN.build || !ok.length) return undefined;
  const times = new Map<string, number>(), wins = new Map<string, number>(), won = all.filter((x) => x.won).length; for (const x of ok) { times.set(x.set, (times.get(x.set) ?? 0) + 1); if (x.won) wins.set(x.set, (wins.get(x.set) ?? 0) + 1); }
  const sets = [...times].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); let [set, same] = sets[0], over: Opening['over']; const top = same >= MIN.build && same / all.length >= USUAL, bad = ([s, n]: [string, number]) => { const x = vsRest(n, wins.get(s) ?? 0, all.length, won); return n >= MIN.item && x.solid && x.lift < 0; };
  if (top) {
    const other = bad(sets[0]) ? sets.slice(1).find((x) => x[1] >= MIN.item && x[1] >= NEAR * same && !bad(x)) : undefined; if (other) { over = [same, wins.get(set) ?? 0]; [set, same] = other; }
  } else {
    // How many games leave with that many of it, or more.
    const has = new Map<string, number>(); for (const { set: s } of ok) for (const [k, q] of read(s)) for (let i = 1; i <= q; i++) has.set(`${k}*${i}`, (has.get(`${k}*${i}`) ?? 0) + 1);
    const like = (s: string) => read(s).reduce((a, [k, q]) => { for (let i = 1; i <= q; i++) a += price(k)! * has.get(`${k}*${i}`)!; return a; }, 0), fair = sets.filter((x) => !bad(x)), twice = fair.filter((x) => x[1] > 1);
    [set, same] = (twice.length ? twice : fair.length ? fair : sets).map((x) => [x, like(x[0])] as const).sort((a, b) => b[1] - a[1] || b[0][1] - a[0][1] || a[0][0].localeCompare(b[0][0]))[0][0];
  }
  const rows = (s: string) => read(s).map(([k, q]) => [k, q, all.filter((x) => read(x.set).some((y) => y[0] === k)).length] as [string, number, number]);
  // Optional: the next whole purchase repeated by enough games in this same position, fitting the same starting gold. None repeated enough: no alt (SIN DATO on screen).
  const altSet = sets.find(([s, n]) => s !== set && n >= MIN.build && !bad([s, n]));
  return { n: all.length, same, ...(top ? { top: 1 as const } : {}), gold: cost(set, price)!, l: rows(set), ...(altSet ? { alt: { same: altSet[1], gold: cost(altSet[0], price)!, l: rows(altSet[0]) } } : {}), won, is: left(set, all), ...(over ? { over } : {}) };
}
