import { MIN } from './config';
import { itemPlan, positions, talents, timeline } from './stats';
import type { Hero, HeroData, Item, Lane, OldHero, Previous, RankedHero, Snapshot, Source, Variant, Variants, When } from './types';

/** Whose games: ranked matches read whole, or pro ones. A page shows one of the two, never both added. It opens with `ranked`. */
export type Side = 'ranked' | 'pro';
/** One block of numbers, taken whole from one patch. Two patches are never added or averaged. */
export interface Picked<T> { v: T; old: boolean }
/** The one rule: the current patch if it has enough games, else the patch before, else nothing. */
export function first<T, D>(now: D | undefined, before: D | undefined, read: (d: D) => T | null | undefined | false): Picked<T> | null {
  const a = now && read(now);
  if (a) return { v: a, old: false };
  const b = before && read(before);
  return b ? { v: b, old: true } : null;
}
export const before = (prev: Previous | null, snap: Snapshot, id: number): OldHero | undefined =>
  (prev && prev.fills === snap.patch.id && prev.patch !== snap.patch.id ? prev.heroes[id] : undefined);

type Pro = Pick<HeroData, keyof OldHero & keyof HeroData>;
const byGames = <T extends { n: number }>(r: Record<string, T> | undefined, min: number) => {
  const rows = Object.entries(r ?? {}).filter(([, x]) => x.n >= min).sort((a, b) => b[1].n - a[1].n);
  return rows.length ? rows : null;
};
/** The games a page may use for one side. Ranked: only the current patch. The patch before is a gap filler of the pro side alone, always labelled. */
const source = (snap: Snapshot, prev: Previous | null, id: number, side: Side): [now: Pro | undefined, was: OldHero | undefined] => (side === 'ranked' ? [snap.heroes[id]?.rk, undefined] : [snap.heroes[id], before(prev, snap, id)]);
/** A hero's positions for the lists: from ranked games, else from pro ones, which the list says. Never from the patch before. */
export function pickPos(snap: Snapshot, id: number): { v: NonNullable<ReturnType<typeof positions>>; side: Side } | null {
  for (const side of ['ranked', 'pro'] as const) { const v = positions(source(snap, null, id, side)[0] as HeroData | undefined); if (v) return { v, side }; }
  return null;
}
/** Out of every ten ranked matches read, how many have the most common average rank. OpenDota's average stops at Divine 5, so 7 also holds the Immortal ones. */
export function level(p: (Source & { rank?: Record<string, number> }) | undefined): { of10: number; medal: number } | null {
  const [top] = Object.entries(p?.rank ?? {}).filter(([k]) => k !== '0').sort((a, b) => b[1] - a[1]); if (!top || !p?.matches) return null;
  const of10 = Math.round((10 * top[1]) / p.matches); return of10 > 0 && of10 < 10 ? { of10, medal: Number(top[0]) } : null;
}

export interface Foe { id: number; n: number; won: number; gold: number }
const foes = (l: Lane | undefined): Foe[] => Object.entries(l?.vs ?? {}).filter(([, v]) => v[0] >= MIN.laneVs)
  .map(([id, v]) => ({ id: Number(id), n: v[0], won: v[1] / v[0], gold: v[2] })).sort((a, b) => b.gold - a.gold);

export function blocks(hero: Hero, snap: Snapshot, prev: Previous | null, items: Record<string, Item>, side: Side = 'ranked') {
  const [now, was] = source(snap, prev, hero.id, side);
  const pick = <T,>(read: (d: Pro) => T | null | undefined | false) => first<T, Pro>(now, was, read);
  const plan = pick((d) => itemPlan(d as HeroData, items)), nowTal = talents(hero, now as HeroData | undefined), oldTal = talents(hero, was as HeroData | undefined);
  const wards = (d?: Pro) => [0, 1, 2].map((ph) => d?.sight?.all?.[ph] ?? (d?.sight?.spots ?? []).reduce((a, s) => a + (s[0] === ph ? s[3] : 0), 0));
  const count = [wards(now), wards(was)];
  return {
    plan,
    builds: pick((d) => { const b = (d.skills ?? []).filter((x) => x.n >= MIN.build && x.order.length >= 9); return b.length ? b : null; }),
    pos: pick((d) => positions(d as HeroData)),
    steps: plan && { v: timeline(hero, (plan.old ? was : now) as HeroData, items)!, old: plan.old },
    /** Talent levels are picked one by one. A level where Valve replaced a talent never shows older games. */
    tal: nowTal.map((t, i) => (t.n >= MIN.talentTier || oldTal[i].n < MIN.talentTier ? { v: t, old: false } : { v: oldTal[i], old: true })),
    lane: pick((d) => byGames(d.lane, MIN.lane)),
    /** Rivals with enough games now, and the ones only the older patch covers. Two lists, never merged. */
    foes: (pos: string) => {
      const a = foes(now?.lane?.[pos]), known = new Set(a.map((f) => f.id));
      return { now: a, old: foes(was?.lane?.[pos]).filter((f) => !known.has(f.id)) };
    },
    farm: pick((d) => byGames(d.farm, MIN.farm)),
    obj: pick((d) => d.obj && d.obj.n >= MIN.farm && d.obj),
    sight: pick((d) => d.sight && d.sight.n >= MIN.farm && d.sight),
    wards: [0, 1, 2].map((ph) => {
      const old = count[0][ph] < MIN.wards && count[1][ph] >= MIN.wards, d = old ? was : now;
      return { v: { n: count[old ? 1 : 0][ph], spots: (d?.sight?.spots ?? []).filter((s) => s[0] === ph) }, old };
    }),
    dmg: pick((d) => d.dmg && d.dmg.n >= MIN.damage && d.dmg),
    /** Games of the hero on this side and patch. */ n: side === 'ranked' ? (now as RankedHero | undefined)?.n ?? 0 : snap.heroes[hero.id]?.ban?.[1] ?? 0,
    now, was,
  };
}
/** The same block of two heroes from the same patch: the current one if both have it, else the one before if both do. Null: they can't be put side by side. */
export function together<T>(a: Hero, b: Hero, snap: Snapshot, prev: Previous | null, side: Side, read: (d: Pro) => T | null | undefined | false): { a: T; b: T; old: boolean } | null {
  for (const old of [false, true]) { const [x, y] = [a, b].map((h) => { const d = source(snap, prev, h.id, side)[old ? 1 : 0]; return d && read(d); }); if (x && y) return { a: x, b: y, old }; }
  return null;
}
export const lanesOf = (d: Pro) => byGames(d.lane, MIN.lane), planOf = (items: Record<string, Item>) => (d: Pro) => itemPlan(d as HeroData, items);
/** One sample of variants. Each is shown alone: ranked and pro games, and the two patches, are never added. */
export interface Sample { who: Side; old: boolean; patch: string; v: Variants }
/** The samples of one side with enough games, the one the page opens with first: ranked ones of this patch, or pro ones of this patch and then of the one before. */
export function samples(snap: Snapshot, prev: Previous | null, id: number, side: Side = 'ranked'): Sample[] {
  const d = snap.heroes[id], was = before(prev, snap, id)?.var, all: (Sample | false | undefined)[] = side === 'ranked' ? [d?.var && { who: 'ranked', old: false, patch: snap.patch.id, v: d.var }]
    : [d?.pvar && { who: 'pro', old: false, patch: snap.patch.id, v: d.pvar }, was && { who: 'pro', old: true, patch: prev!.patch, v: was }];
  return all.filter((x): x is Sample => !!x && x.v.n >= MIN.variants);
}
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
export type Blocks = ReturnType<typeof blocks>;
/** Which hero tabs show anything from the older patch, in tab order. */
export function oldTabs(b: Blocks): boolean[] {
  const lane = b.lane?.v[0][0], foe = b.lane ? b.lane.v.some(([p]) => b.foes(p).old.length) : false;
  const plan = !!b.plan?.old, tal = b.tal.some((t) => t.old);
  return [plan || !!b.builds?.old || !!b.pos?.old, !!b.builds?.old || tal, plan, false, !!b.dmg?.old, !!lane && (!!b.lane?.old || foe), plan || !!b.farm?.old, !!b.obj?.old || !!b.sight?.old || b.wards.some((w) => w.old), false, false];
}
