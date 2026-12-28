import { MIN } from './config';
import { itemPlan, positions, rolesOf, talents, timeline } from './stats';
import type { Hero, HeroBlocks, HeroView, Item, Lane, Snapshot, Tally, Variant, Variants, When } from './types';

/** Whose games: ranked matches of 7,000 MMR or more read whole, or pro ones. A page shows one of the two, never both added. */
export type Side = 'ranked' | 'pro';
const byGames = <T extends { n: number }>(r: Record<string, T> | undefined, min: number) => {
  const rows = Object.entries(r ?? {}).filter(([, x]) => x.n >= min).sort((a, b) => b[1].n - a[1].n);
  return rows.length ? rows : null;
};
const source = (snap: Snapshot, id: number, side: Side): HeroBlocks | undefined => (side === 'ranked' ? snap.heroes[id]?.rk : snap.heroes[id]);
/** Games of a hero on one side. */
export const gamesOf = (snap: Snapshot, id: number, side: Side) => (side === 'ranked' ? snap.heroes[id]?.rk?.n : snap.heroes[id]?.ban?.[1]) ?? 0;
/** The side a hero's page opens with: the ranked one, unless it is too small to say anything and pros played the hero more. */
export const opens = (snap: Snapshot, id: number): Side => { const n = gamesOf(snap, id, 'ranked'); return n < MIN.proGames && gamesOf(snap, id, 'pro') > n ? 'pro' : 'ranked'; };
/** A hero's positions for the lists: from ranked games, else from pro ones, which the list says. */
export function pickPos(snap: Snapshot, id: number): { v: NonNullable<ReturnType<typeof positions>>; side: Side } | null {
  for (const side of ['ranked', 'pro'] as const) { const v = positions(source(snap, id, side)); if (v) return { v, side }; }
  return null;
}
/** The positions a hero is really played in on one side, most played first. */
export const rolesIn = (snap: Snapshot, id: number, side: Side = opens(snap, id)) => rolesOf(source(snap, id, side)?.pos);
/** The position a page opens with when nobody chose one: the one the hero is played in most. On a side with too few games to tell, the one of the other side: the page then says what is missing there, and never runs out of a position to name. */
export const mainRole = (snap: Snapshot, id: number, side: Side = opens(snap, id)) => (rolesIn(snap, id, side)[0] ?? rolesIn(snap, id, side === 'pro' ? 'ranked' : 'pro')[0])?.pos ?? 0;
/** Games of a hero in one position, few or many. */
export const gamesAt = (snap: Snapshot, id: number, side: Side, pos: number) => source(snap, id, side)?.pos?.find((r) => r[0] === pos)?.[1] ?? 0;
/** What puts a hero on the list of a position: how many of its games were there, and of how many. The same games the rule counts. */
export function shareAt(snap: Snapshot, id: number, pos: number) {
  const p = pickPos(snap, id), rows = p && source(snap, id, p.side)?.pos; if (!p || !rows) return null;
  const all = rows.reduce((a, r) => a + r[1], 0), n = rows.find((r) => r[0] === pos)?.[1] ?? 0; return { n, all, share: all ? n / all : 0, pro: p.side === 'pro' };
}
/** Games and wins of a hero in one position in 7k+, from the matches read whole: only those say who played where. */
export const wonAt = (snap: Snapshot, id: number, pos: number): Tally | null => { const r = snap.heroes[id]?.rk?.pos?.find((x) => x[0] === pos); return r ? [r[1], r[2]] : null; };
/** Whose are the games of one position: of the heroes often played there, which are the ones a list of that position shows, of the ones that hardly ever go there, and who never went. The three groups make all the heroes. */
export function tagged(snap: Snapshot, pos: number) {
  const out = { all: 0, heroes: 0, theirs: 0, others: 0, never: [] as number[] };
  for (const id of Object.keys(snap.heroes).map(Number)) { const n = wonAt(snap, id, pos)?.[0] ?? 0, on = pickPos(snap, id)?.v.some((x) => x.pos === pos); out.all += n; if (on) { out.heroes++; out.theirs += n; } else if (n) out.others++; else out.never.push(id); }
  return out;
}
/** The first expensive item of a hero in one position: the one it starts with in most games, in how many, and the middle minute. The goals, the summary, the farm page and the comparison all show this one, so they never disagree. */
export interface Big { k: string; /** Games that started with it. */ n: number; /** Games with a first big item. */ of: number; at: number; /** The next one, when nearly as many begin with it. */ also?: [k: string, n: number] }
/** The second item is named too from this share of the games of the first. */
const NEAR = 0.7;
export function firstBig(d: Pick<HeroBlocks, 'big'> | undefined, pos: number, items: Record<string, Item>): Big | null { const b = d?.big?.[String(pos)], l = b && b.n >= MIN.proGames ? b.l.find((x) => items[x[0]]) : undefined; if (!b || !l) return null; const next = b.l.find((x) => x !== l && items[x[0]]); return { k: l[0], n: l[1], of: b.n, at: l[3], ...(next && next[1] >= NEAR * l[1] ? { also: [next[0], next[1]] } : {}) }; }
/** What the games of a role started with, in three parts that add up to all of them: that item, another big one, and none. */
export const bigParts = (b: Pick<Big, 'n' | 'of'>, all: number) => ({ n: b.n, other: b.of - b.n, none: Math.max(0, all - b.of) });
/** What the data has of a hero in one position, and only there. Never what it does in another one. */
export function viewOf(snap: Snapshot, id: number, side: Side, pos: number): HeroView | undefined { const d = source(snap, id, side); if (!d) return undefined; const { by, ...rest } = d; return { ...rest, ...by?.[pos], role: pos }; }

export interface Foe { id: number; n: number; won: number; gold: number }
const foes = (l: Lane | undefined): Foe[] => Object.entries(l?.vs ?? {}).filter(([, v]) => v[0] >= MIN.laneVs)
  .map(([id, v]) => ({ id: Number(id), n: v[0], won: v[1] / v[0], gold: v[2] })).sort((a, b) => b.gold - a.gold);

/** Its lane rivals in one position. */
export const foesAt = (snap: Snapshot, id: number, side: Side, pos: number) => foes(source(snap, id, side)?.lane?.[pos]);

/** Every block of a hero's page from one side and one position. A block without enough games is null, and the page says how many there are. Nothing fills the gap: neither the other side nor another position. */
export function blocks(hero: Hero, snap: Snapshot, items: Record<string, Item>, side: Side = 'ranked', role: number = mainRole(snap, hero.id, side)) {
  const d = viewOf(snap, hero.id, side, role), plan = itemPlan(d, items), here = String(role), only = <T,>(l: [string, T][] | null) => l?.filter(([p]) => p === here), builds = (d?.skills ?? []).filter((x) => x.n >= MIN.build && x.order.length >= 9);
  const enough = <T extends { n: number }>(x: T | undefined, min: number) => (x && x.n >= min ? x : null);
  return {
    plan, big: firstBig(d, role, items), builds: builds.length ? builds : null, pos: positions(d), steps: plan && timeline(d, items)!, tal: talents(hero, d),
    /** Of this position. */ lane: only(byGames(d?.lane, MIN.lane))?.[0]?.[1] ?? null, foes: foes(d?.lane?.[here]), farm: only(byGames(d?.farm, MIN.farm))?.[0]?.[1] ?? null, obj: enough(d?.obj, MIN.farm), sight: enough(d?.sight, MIN.farm), dmg: enough(d?.dmg, MIN.damage),
    wards: [0, 1, 2].map((ph) => { const spots = (d?.sight?.spots ?? []).filter((s) => s[0] === ph); return { n: d?.sight?.all?.[ph] ?? spots.reduce((a, s) => a + s[3], 0), spots }; }),
    /** Games of the hero in this position, on this side. */ n: gamesAt(snap, hero.id, side, role), /** In all its positions. */ all: gamesOf(snap, hero.id, side), role, now: d,
  };
}
export type Blocks = ReturnType<typeof blocks>;
/** What changes with the enemy, from the games of one side in one position, or null when there are too few. Ranked and pro games are never added, and neither are two positions. */
export function variantsOf(snap: Snapshot, id: number, side: Side = 'ranked', role: number = mainRole(snap, id, side)): Variants | null { const v = source(snap, id, side)?.by?.[role]?.var; return v && v.n >= MIN.variants ? v : null; }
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
/** Cheap pieces that only give a few points of something, or a branch: nobody buys them against a rival, they are on their way to something else. The ones with a use of their own (Quelling Blade, Magic Stick, Infused Raindrop, Gem) stay. */
export const PARTS = new Set(['branches', 'circlet', 'gauntlets', 'mantle', 'slippers', 'ring_of_protection', 'ring_of_regen', 'sobi_mask', 'fluffy_hat', 'crown', 'boots', 'gloves', 'belt_of_strength', 'boots_of_elves', 'robe', 'blades_of_attack', 'chainmail', 'ring_of_health', 'void_stone', 'cloak']);
/** Items that change with the enemy, the clearest first, and the situational ones that don't. A piece of another item on the list isn't told twice. */
export function split(v: Variants, items: Record<string, Item>) {
  const told = v.items.l.filter((x) => x.vs?.length && !PARTS.has(x.id)), piece = (x: (typeof told)[number]) => told.some((y) => y !== x && items[y.id]?.of.includes(x.id) && y.k * 2 > x.k), loud = (x: Variant) => Math.max(...x.vs!.map((w) => Math.abs(power(w))));
  const yes = told.filter((x) => !piece(x)).sort((a, b) => loud(b) - loud(a)), no = v.items.l.filter((x) => !x.vs?.length && x.k / v.items.n < 0.6 && (items[x.id]?.k !== 'c' || items[x.id].c >= 500)); return { yes, no };
}
