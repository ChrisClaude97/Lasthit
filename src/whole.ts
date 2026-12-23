/**
 * The first page of the website needs a small part of the data: names, win rates and positions. The rest (matchups, items,
 * wards, the patch before and Valve's notes) arrives right after, and before any page that uses it. No React here, so tests can run it.
 */
import type { Data, HeroData, Snapshot } from './types';

export const BIG = ['snapshot', 'previous', 'notes'] as const;
export type Big = (typeof BIG)[number];
/** What the front page and the hero search read of each hero. */
const FIRST: (keyof HeroData)[] = ['br', 'pos', 'ban'];
export const isLight = (x: object) => (x as { light?: boolean }).light === true;
export const markOf = (n: Big, x: Data[Big]) => (n === 'snapshot' ? String((x as Snapshot).generatedAt) : (x as { v?: string }).v ?? '');
export const whole = (d: Data) => !BIG.some((n) => isLight(d[n]));
/** A copy with only the first part. Each cut piece keeps its version, so the rest can never be from another day. */
export function lighten(d: Data): Data {
  const heroes = Object.fromEntries(Object.entries(d.snapshot.heroes).map(([id, h]) => [id, Object.fromEntries(FIRST.filter((k) => h[k] !== undefined).map((k) => [k, h[k]])) as unknown as HeroData]));
  // Where a hero has no position in this patch yet, the lists show the one of the patch before, labelled.
  const old = Object.fromEntries(Object.entries(d.previous.heroes).filter(([, h]) => h.pos).map(([id, h]) => [id, { pos: h.pos }])), { game, ...snap } = d.snapshot;
  return { ...d, snapshot: { ...snap, heroes, light: true } as Snapshot, previous: { ...d.previous, heroes: old, ranked: undefined, light: true } as unknown as Data['previous'], notes: { ...d.notes, heroes: {}, items: {}, about: {}, light: true } as Data['notes'] };
}
/** Uses what was already here for every piece that is still cut. */
export function blend(next: Data, had: Data): Data {
  const out = { ...next } as Record<Big, unknown> & Data;
  for (const n of BIG) if (isLight(next[n]) && !isLight(had[n]) && markOf(n, next[n]) === markOf(n, had[n])) (out as Record<Big, unknown>)[n] = had[n];
  return out;
}
/** Brings every missing piece, trying each source in turn. A piece of another version is refused. */
export async function fill(d: Data, sources: ((n: Big) => Promise<unknown>)[]): Promise<Data> {
  const out = { ...d } as Data;
  await Promise.all(BIG.filter((n) => isLight(d[n])).map(async (n) => {
    for (const read of sources) {
      const x = await read(n).catch(() => null) as Data[Big] | null;
      if (x && typeof x === 'object' && !isLight(x) && markOf(n, x) === markOf(n, d[n])) { (out as unknown as Record<Big, unknown>)[n] = x; return; }
    }
    throw new Error(`no ${n}`);
  }));
  return out;
}
