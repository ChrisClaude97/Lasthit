/**
 * One small file per hero with what its page shows below the first screen: src/data/deep/<hero>.json. They come from the same matches as the
 * snapshot and are made with it, but the app only downloads the one of the hero somebody opens.
 */
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { MIN } from '../src/config';
import { BEST, BUYERS, STRETCH, type Deep, type DeepRole, type Last } from '../src/deep';
import { EVEN, rolesOf } from '../src/stats';
import type { Notes, StaticData, Tally } from '../src/types';
import { bearOf, duels, firsts, learned, rows, sameSkills, skills, type Row } from './aggregate';
import { phaseOfPick, readEnd, type End } from './ending';
import type { Pro } from './fetch';
import { path, writeJson } from './files';
import { fits, left, outs, priceOf, type Price } from './opening';
import { fair, players, whole, type Parsed } from './parsed';
import { PILE } from './assemble';

export const DEEP_DIR = 'src/data/deep';
const /** Latest games kept of each position. */ LAST = 20, /** Items of an inventory. */ BAG = 6, /** Sets of starting items. */ SETS = 4, /** Skill builds looked at. */ BUILDS = 8;
const tally = (l: { won: boolean }[]): Tally => [l.length, l.filter((x) => x.won).length];
const group = <T, K>(rows: T[], key: (r: T) => K) => { const m = new Map<K, T[]>(); for (const r of rows) { const k = key(r), g = m.get(k); if (g) g.push(r); else m.set(k, [r]); } return m; };
/** Finished items, and what costs like one. Pieces and what is spent don't say what somebody played with. */
const real = (items: StaticData['items'], k: string) => !!items[k] && items[k].k !== 'c' && (items[k].k === 'i' || items[k].c >= 1000);
interface Of { facts: StaticData; /** Price of an item or of a small piece. */ price: Price; /** Valve's number of each item. */ code: Record<string, string>; same: Map<number, number>; bear: Set<number>; length: Map<number, number>; start: Map<number, number>; byMatch: Map<number, Row[]>; melee: Map<number, boolean>; pro: boolean }

export function deepRole(list: Row[], hero: StaticData['heroes'][number], o: Of): DeepRole {
  const { items } = o.facts, logs = list.filter((p) => p.buy), seen = new Map<string, [number, number]>();
  for (const p of logs) for (const k of firsts(p.buy!).keys()) if (real(items, k)) { const t = seen.get(k) ?? [0, 0]; t[0]++; if (p.won) t[1]++; seen.set(k, t); }
  const ends = list.flatMap((p) => (p.end ? [{ p, won: p.won, e: readEnd(p.end), secs: o.length.get(p.m)! }] : [])), at = (e: End) => phaseOfPick(e.pick, o.pro), /* Pieces, what Roshan drops: everything it carried, with the five levels of Dagon as one item. */ names = (e: End) => e.bag.map((x) => o.code[x]?.replace(/^dagon_\d$/, 'dagon')).filter((k) => k && !k.startsWith('recipe_'));
  const held = (e: End) => new Set([...names(e).filter((k) => items[k] && items[k].k !== 'c'), ...(e.extra & 1 ? ['ultimate_scepter'] : [])]);
  const count = (l: { won: boolean; k: Iterable<string> }[]) => { const m = new Map<string, [number, number]>(); for (const x of l) for (const k of x.k) { const t = m.get(k) ?? [0, 0]; t[0]++; if (x.won) t[1]++; m.set(k, t); } return [...m].sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0])).map(([k, [n, w]]) => [k, n, w] as [string, number, number]); };
  const lane = duels(list, o.byMatch), games = learned(list, hero, o.same, o.bear), builds = skills(games, hero, BUILDS).filter((b) => b.n >= BEST), sets = outs(list, o.byMatch, items, o.melee);
  return {
    n: list.length, w: tally(list)[1],
    lift: { of: tally(logs), l: [...seen].filter(([, t]) => t[0] >= BUYERS).sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0])).map(([k, [n, w]]) => [k, n, w]) },
    ...(lane.length ? { lane: [lane.length, lane.filter((d) => d.gold > EVEN).length, lane.filter((d) => Math.abs(d.gold) <= EVEN).length] as [number, number, number] } : {}),
    side: [tally(list.filter((p) => p.s < 128)), tally(list.filter((p) => p.s >= 128))],
    ends: ends.length, pick: [0, 1, 2].map((k) => tally(ends.filter((x) => at(x.e) === k))) as DeepRole['pick'],
    bag: STRETCH.map((from, i) => { const g = ends.filter((x) => x.secs >= from * 60 && x.secs < (STRETCH[i + 1] ?? Infinity) * 60), [n, w] = tally(g); return { n, w, l: n >= MIN.item ? count(g.map((x) => ({ won: x.won, k: held(x.e) }))).slice(0, BAG) : [] }; }),
    start: { n: sets.length, w: tally(sets)[1], /* Only what can be bought with the gold there is. */ l: count(sets.map((x) => ({ won: x.won, k: [x.set] })).filter((x) => fits(x.k[0], o.price))).slice(0, SETS).map(([set, n, w]) => [set, n, w, left(set, sets)]) },
    ...(builds.length > 1 ? { best: [...builds].sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n)[0] } : {}), builds: builds.length,
    last: ends.filter((x) => x.p.gpm != null && x.p.xpm != null).sort((a, b) => o.start.get(b.p.m)! - o.start.get(a.p.m)! || b.p.m - a.p.m).slice(0, LAST)
      .map(({ p, e, secs }): Last => [o.start.get(p.m)!, p.won ? 1 : 0, secs, p.s < 128 ? 1 : 0, e.k, e.d, e.a, p.gpm!, p.xpm!, e.cs, e.nw, names(e), e.extra, at(e)]),
  };
}
/** Every hero, from the matches the snapshot was made of. The positions are the ones that have a guide. */
export function deeps(o: { pile: Parsed[]; pro: Pro; facts: StaticData; parts?: Notes['parts']; abilityIds: Record<string, string>; itemIds: Record<string, string>; patch: string; now: number }): Record<string, Deep> {
  const same = sameSkills(o.abilityIds), bear = bearOf(o.abilityIds), made = (all: Row[], length: Map<number, number>, start: Map<number, number>, pro: boolean) => {
    const of: Of = { facts: o.facts, price: priceOf(o.facts.items, o.parts), code: o.itemIds, same, bear, length, start, byMatch: group(all, (p) => p.m), melee: new Map(o.facts.heroes.map((h) => [h.id, h.melee])), pro }, by = group(all, (p) => p.h);
    return (hero: StaticData['heroes'][number]) => { const roles = group((by.get(hero.id) ?? []).filter((p) => p.pos), (p) => p.pos), pos = [...roles].map(([k, g]) => [k, ...tally(g)] as [number, number, number]); return Object.fromEntries(rolesOf(pos).filter((r) => r.n >= MIN.role).map((r) => [r.pos, deepRole(roles.get(r.pos)!, hero, of)])); };
  };
  const full = [...o.pile].sort((a, b) => b[1] - a[1]).slice(0, PILE).filter((m) => fair(m) && whole(m)), ranked = made(full.flatMap(players), new Map(full.map((m) => [m[0], m[2]])), new Map(full.map((m) => [m[0], m[1]])), false), pro = made(rows(o.pro), new Map(o.pro.matches.map((m) => [m.m, m.d])), new Map(o.pro.matches.map((m) => [m.m, m.t])), true);
  return Object.fromEntries(o.facts.heroes.map((h) => [h.id, { id: h.id, patch: o.patch, at: o.now, ranked: ranked(h), pro: pro(h) }]));
}
/** Writes all of them and takes away the one of a hero that is gone. */
export function saveDeep(all: Record<string, Deep>) {
  mkdirSync(path(DEEP_DIR), { recursive: true }); if (existsSync(path(DEEP_DIR))) for (const f of readdirSync(path(DEEP_DIR))) if (!all[f.replace('.json', '')]) rmSync(`${path(DEEP_DIR)}/${f}`);
  for (const [id, d] of Object.entries(all)) writeJson(`${DEEP_DIR}/${id}.json`, d);
}
