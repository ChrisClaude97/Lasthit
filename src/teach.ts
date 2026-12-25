/** What Valve's files say of a hero, ready for the screens. No React here, so tests can run it. */
import { MIN } from './config';
import { power, variantsOf, type Blocks, type Side } from './pick';
import { num } from './ui-text';
import type { Hero, HeroTeach, Item, Lang, Notes, NumberRow, Snapshot, Upgrade, When } from './types';

export const UPS = [['shard', 'aghanims_shard'], ['scepter', 'ultimate_scepter']] as const;
export type Up = (typeof UPS)[number][0];
/** Only of the patch the numbers are from: "7.42a" belongs to 7.42. Text of another one is never shown. */
export const teachOf = (notes: Notes, hero: Hero, patch: string): HeroTeach | null => (notes.teach && notes.teach.v.replace(/[a-z]+$/, '') === patch.replace(/[a-z]+$/, '') ? notes.teach.h[hero.id] ?? null : null);
/** The files write every number with a dot and never part the thousands. */
export const local = (v: string, lang: Lang) => (lang === 'es' ? v.replace(/(\d)\.(?=\d)/g, '$1,').replace(/(\d)%/g, '$1\u00a0%') : v).replace(/(^|[^\d.,])(\d{4,})(?!\d)/g, (_, a: string, n: string) => a + num(Number(n), lang));
/** What a player asks first goes first: how much it hits, how often, what it costs and from how far. */
const FIRST = [/^(?!.*(radius|duration|reduction)).*damage/i, /^cooldown$/i, /^(mana|health cost)$/i, /^cast range$/i];
export function sorted(x: NumberRow[] = []): NumberRow[] { const at = (r: NumberRow) => { const i = FIRST.findIndex((f) => f.test(r[0])); return i < 0 ? FIRST.length : i; }; return x.map((r, i) => ({ r, i })).sort((a, b) => at(a.r) - at(b.r) || a.i - b.i).map((y) => y.r); }

/** How often this position buys it, when, and how it goes. Nothing is filled in: `rare` is bought too little to be in the data, `none` has too few games. */
export type Bought = { kind: 'yes'; k: number; n: number; w: number; at: number; enough: boolean } | { kind: 'rare'; n: number } | { kind: 'none' };
export function bought(b: Pick<Blocks, 'now'>, key: string): Bought {
  const src = b.now?.items; if (!src || src.n < MIN.proGames) return { kind: 'none' };
  const e = src.list.find((x) => x[0] === key); return e ? { kind: 'yes', k: e[1], n: src.n, w: e[2], at: e[3], enough: e[1] >= MIN.item } : { kind: 'rare', n: src.n };
}
/** One enemy that clearly changes the purchase. `all`: counted over every position of the hero, because in this one alone nothing is clear against them. */
export interface Shifted { w: When; all: boolean }
/**
 * The enemies an upgrade is bought clearly more or less against, strongest first. First the hero in this position; an enemy missing there can still be clear in all its positions,
 * and then it is said. Never from other heroes: the same item does something else on each one. `foes`: only these.
 * `met`: enemies with enough games to be compared. `why` there is nothing: `same`, compared and nothing clear; `rare`, bought too little to compare; `soon`, these numbers were made before anybody compared it; `few`, the hero has too few games.
 */
export function aghsVs(snap: Snapshot, hero: number, side: Side, pos: number, up: Up, foes?: number[]): { met: number; l: Shifted[]; why: 'same' | 'rare' | 'few' | 'soon' } {
  const key = UPS.find((u) => u[0] === up)![1], v = variantsOf(snap, hero, side, pos), ask = (f: When[0]) => !foes || (typeof f === 'number' ? foes.includes(f) : false);
  const own = (v?.items.l.find((x) => x.id === key)?.vs ?? []).filter((w) => ask(w[0])).map((w): Shifted => ({ w, all: false }));
  const wide = side !== 'ranked' ? [] : Object.entries(snap.heroes[hero]?.turn ?? {}).flatMap(([f, x]): Shifted[] => { const foe = (/^\d+$/.test(f) ? Number(f) : f) as When[0], i = x.i?.find((y) => y[0] === key); return i && ask(foe) && !own.some((o) => o.w[0] === foe) ? [{ w: [foe, x.n, i[1], i[2]], all: true }] : []; });
  return { met: v?.met[1] ?? 0, l: [...own, ...wide].sort((a, b) => power(b.w) - power(a.w)), why: !v ? 'few' : v.items.same?.includes(key) || v.items.l.some((x) => x.id === key) ? 'same' : v.items.same ? 'rare' : 'soon' };
}
/** Invoker's upgrades come in three choices. Everybody else gets all of theirs. */
export function choices(list: Upgrade[]): { pick: number; l: Upgrade[] }[] { const out = new Map<number, Upgrade[]>(); for (const u of list) out.set(u.pick ?? 0, [...(out.get(u.pick ?? 0) ?? []), u]); return [...out].map(([pick, l]) => ({ pick, l })); }
/** The name of the skill an upgrade is about. */
export const skillOf = (hero: Hero, c: string) => hero.ab.find((a) => a.code === c) ?? hero.more?.find((a) => a.code === c);
export const costOf = (items: Record<string, Item>, key: string) => items[key]?.c ?? 0;
