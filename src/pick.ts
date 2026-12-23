import { MIN } from './config';
import { itemPlan, positions, talents, timeline } from './stats';
import type { Hero, HeroData, Item, Lane, RankedHero, Snapshot, Variant, Variants, When } from './types';

/** Whose games: ranked matches of 7,000 MMR or more read whole, or pro ones. A page shows one of the two, never both added. */
export type Side = 'ranked' | 'pro';
type Games = Pick<HeroData, keyof RankedHero & keyof HeroData>;
const byGames = <T extends { n: number }>(r: Record<string, T> | undefined, min: number) => {
  const rows = Object.entries(r ?? {}).filter(([, x]) => x.n >= min).sort((a, b) => b[1].n - a[1].n);
  return rows.length ? rows : null;
};
const source = (snap: Snapshot, id: number, side: Side): Games | undefined => (side === 'ranked' ? snap.heroes[id]?.rk : snap.heroes[id]);
/** Games of a hero on one side. */
export const gamesOf = (snap: Snapshot, id: number, side: Side) => (side === 'ranked' ? snap.heroes[id]?.rk?.n : snap.heroes[id]?.ban?.[1]) ?? 0;
/** The side a hero's page opens with: the ranked one, unless it is too small to say anything and pros played the hero more. */
export const opens = (snap: Snapshot, id: number): Side => { const n = gamesOf(snap, id, 'ranked'); return n < MIN.proGames && gamesOf(snap, id, 'pro') > n ? 'pro' : 'ranked'; };
/** A hero's positions for the lists: from ranked games, else from pro ones, which the list says. */
export function pickPos(snap: Snapshot, id: number): { v: NonNullable<ReturnType<typeof positions>>; side: Side } | null {
  for (const side of ['ranked', 'pro'] as const) { const v = positions(source(snap, id, side) as HeroData | undefined); if (v) return { v, side }; }
  return null;
}

export interface Foe { id: number; n: number; won: number; gold: number }
const foes = (l: Lane | undefined): Foe[] => Object.entries(l?.vs ?? {}).filter(([, v]) => v[0] >= MIN.laneVs)
  .map(([id, v]) => ({ id: Number(id), n: v[0], won: v[1] / v[0], gold: v[2] })).sort((a, b) => b.gold - a.gold);

/** Every block of a hero's page from one side. A block without enough games is null, and the page says how many there are. Nothing fills the gap. */
export function blocks(hero: Hero, snap: Snapshot, items: Record<string, Item>, side: Side = 'ranked') {
  const d = source(snap, hero.id, side), h = d as HeroData | undefined, plan = itemPlan(h, items), builds = (d?.skills ?? []).filter((x) => x.n >= MIN.build && x.order.length >= 9);
  const enough = <T extends { n: number }>(x: T | undefined, min: number) => (x && x.n >= min ? x : null);
  return {
    plan, builds: builds.length ? builds : null, pos: positions(h), steps: plan && timeline(hero, h!, items)!, tal: talents(hero, h),
    lane: byGames(d?.lane, MIN.lane), foes: (pos: string) => foes(d?.lane?.[pos]), farm: byGames(d?.farm, MIN.farm), obj: enough(d?.obj, MIN.farm), sight: enough(d?.sight, MIN.farm), dmg: enough(d?.dmg, MIN.damage),
    wards: [0, 1, 2].map((ph) => { const spots = (d?.sight?.spots ?? []).filter((s) => s[0] === ph); return { n: d?.sight?.all?.[ph] ?? spots.reduce((a, s) => a + s[3], 0), spots }; }),
    /** Games of the hero on this side. */ n: gamesOf(snap, hero.id, side), now: d,
  };
}
export type Blocks = ReturnType<typeof blocks>;
/** What changes with the enemy, from the games of one side, or null when there are too few. Ranked and pro games are never added. */
export function variantsOf(snap: Snapshot, id: number, side: Side = 'ranked'): Variants | null { const d = snap.heroes[id], v = side === 'ranked' ? d?.var : d?.pvar; return v && v.n >= MIN.variants ? v : null; }
/** How far from the usual, in units of chance. Only for putting the clearest first. */
export const power = ([, n, k, u]: When) => (n && u > 0 && u < 1 ? (k - n * u) / Math.sqrt(n * u * (1 - u)) : 0);
export type Cue = { kind: 'first'; id: number; w: When } | { kind: 'order'; at: string; w: When } | { kind: 'item'; id: string; w: When } | { kind: 'tal'; id: number; level: number; w: When };
const best = (x: Variant) => (x.vs ?? []).filter((w) => power(w) > 0).sort((a, b) => power(b) - power(a))[0];
/** The clearest changes of a hero, one line for each choice. */
export function cues(v: Variants, items: Record<string, Item>, max = 4): Cue[] {
  const top = (l: Cue[], n: number) => l.sort((a, b) => power(b.w) - power(a.w)).slice(0, n);
  const first = top(v.first.l.slice(1).flatMap((x) => { const w = best(x); return w ? [{ kind: 'first', id: x.id, w } as Cue] : []; }), 1), order = top(v.order.l.slice(1).flatMap((x) => { const w = best(x); return w ? [{ kind: 'order', at: x.at, w } as Cue] : []; }), 1);
  const goods = top(split(v, items).yes.flatMap((x) => { const w = best(x); return w ? [{ kind: 'item', id: x.id, w } as Cue] : []; }), max - first.length - order.length); return [...first, ...order, ...goods];
}
/** Items that change with the enemy, the clearest first, and the situational ones that don't. A piece of another item on the list isn't told twice. */
export function split(v: Variants, items: Record<string, Item>) {
  const told = v.items.l.filter((x) => x.vs?.length), piece = (x: (typeof told)[number]) => told.some((y) => y !== x && items[y.id]?.of.includes(x.id) && y.k * 2 > x.k), loud = (x: Variant) => Math.max(...x.vs!.map((w) => Math.abs(power(w))));
  const yes = told.filter((x) => !piece(x)).sort((a, b) => loud(b) - loud(a)), no = v.items.l.filter((x) => !x.vs?.length && x.k / v.items.n < 0.6 && (items[x.id]?.k !== 'c' || items[x.id].c >= 500)); return { yes, no };
}
