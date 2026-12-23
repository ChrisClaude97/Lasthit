import { MIN } from './config';
import { itemPlan, positions, talents, timeline } from './stats';
import type { Hero, HeroData, Item, Lane, OldHero, Previous, Snapshot } from './types';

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
export const pickPos = (snap: Snapshot, prev: Previous | null, id: number) => first<NonNullable<ReturnType<typeof positions>>, Pro>(snap.heroes[id], before(prev, snap, id), (d) => positions(d as HeroData));

export interface Foe { id: number; n: number; won: number; gold: number }
const foes = (l: Lane | undefined): Foe[] => Object.entries(l?.vs ?? {}).filter(([, v]) => v[0] >= MIN.laneVs)
  .map(([id, v]) => ({ id: Number(id), n: v[0], won: v[1] / v[0], gold: v[2] })).sort((a, b) => b.gold - a.gold);

export function blocks(hero: Hero, snap: Snapshot, prev: Previous | null, items: Record<string, Item>) {
  const now: Pro | undefined = snap.heroes[hero.id], was = before(prev, snap, hero.id);
  const pick = <T,>(read: (d: Pro) => T | null | undefined | false) => first<T, Pro>(now, was, read);
  const plan = pick((d) => itemPlan(d as HeroData, items)), nowTal = talents(hero, now as HeroData | undefined), oldTal = talents(hero, was as HeroData | undefined);
  const wards = (d?: Pro) => [0, 1, 2].map((ph) => d?.sight?.all?.[ph] ?? (d?.sight?.spots ?? []).reduce((a, s) => a + (s[0] === ph ? s[3] : 0), 0));
  const count = [wards(now), wards(was)];
  return {
    plan,
    builds: pick((d) => { const b = (d.skills ?? []).filter((x) => x.n >= MIN.build && x.order.length >= 9); return b.length ? b : null; }),
    pos: pickPos(snap, prev, hero.id),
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
    was,
  };
}
/** The same block of two heroes from the same patch: the current one if both have it, else the one before if both do. Null: they can't be put side by side. */
export function together<T>(a: Hero, b: Hero, snap: Snapshot, prev: Previous | null, read: (d: Pro) => T | null | undefined | false): { a: T; b: T; old: boolean } | null {
  for (const old of [false, true]) { const [x, y] = [a, b].map((h) => { const d: Pro | undefined = old ? before(prev, snap, h.id) : snap.heroes[h.id]; return d && read(d); }); if (x && y) return { a: x, b: y, old }; }
  return null;
}
export const lanesOf = (d: Pro) => byGames(d.lane, MIN.lane), planOf = (items: Record<string, Item>) => (d: Pro) => itemPlan(d as HeroData, items);
export type Blocks = ReturnType<typeof blocks>;
/** Which hero tabs show anything from the older patch, in tab order. */
export function oldTabs(b: Blocks): boolean[] {
  const lane = b.lane?.v[0][0], foe = b.lane ? b.lane.v.some(([p]) => b.foes(p).old.length) : false;
  const plan = !!b.plan?.old, tal = b.tal.some((t) => t.old);
  return [plan || !!b.builds?.old || !!b.pos?.old, !!b.builds?.old || tal, plan, !!b.dmg?.old, !!lane && (!!b.lane?.old || foe), plan || !!b.farm?.old, !!b.obj?.old || !!b.sight?.old || b.wards.some((w) => w.old), false, false];
}
