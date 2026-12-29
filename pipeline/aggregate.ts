import { sights, walks } from './sights';
import type { Farm, GameData, HeroData, Lane, Norm, Norms, Notes, RoleBlocks, Spot, StaticData, Sum, Tally } from '../src/types';
import { BIG, MIN } from '../src/config';
import { phaseOf, position, fell, rolesOf } from '../src/stats';
import { checked } from '../src/timings';
import { fitsLevels, lettersOf, levelsFor, pointsOf, STATS } from '../src/creators';
import type { Pro, ProMatch, ProPlayer, RankedMatch } from './fetch';
import { readEnd } from './ending';
import { neutralsIn, type Tiers } from './neutral';
import { opening, outs, priceOf } from './opening';
import { steps } from './steps';

/** What the game says of heroes and items. `parts`: the prices of the small pieces, which have no page of their own. */
export type Facts = StaticData & { parts?: Notes['parts'] };

/** Skills the game logs under their second form. Same skill, same points. */
export const SAME_SKILL: Record<string, string> = {
  kez_falcon_rush: 'kez_echo_slash', kez_talon_toss: 'kez_grappling_claw', kez_shodo_sai: 'kez_kazurai_katana', kez_ravens_veil: 'kez_raptor_dance',
  tiny_toss_tree: 'tiny_tree_grab', dark_willow_bedlam: 'dark_willow_terrorize', phoenix_launch_fire_spirit: 'phoenix_fire_spirits',
  morphling_morph_str: 'morphling_morph_agi', wisp_tether_break: 'wisp_tether', troll_warlord_whirling_axes_melee: 'troll_warlord_whirling_axes_ranged',
  alchemist_unstable_concoction_throw: 'alchemist_unstable_concoction', kunkka_return: 'kunkka_x_marks_the_spot',
  nevermore_shadowraze2: 'nevermore_shadowraze1', nevermore_shadowraze3: 'nevermore_shadowraze1',
};
/** The same skill under its two numbers. */
export function sameSkills(abilityIds: Record<string, string>) {
  const code = new Map(Object.entries(abilityIds).map(([id, k]) => [k, Number(id)]));
  return new Map(Object.entries(SAME_SKILL).flatMap(([from, to]) => { const a = code.get(from), b = code.get(to); return a !== undefined && b !== undefined ? [[a, b] as const] : []; }));
}
/** Lone Druid's bear has talents of its own. The log mixes them with his, but they cost him no point. */
const BEAR = /^special_bonus_(unique_lone_druid_spirit_bear_|(movement_speed_15|magic_resistance_10|hp_500|attack_damage_30)$)/;
export const bearOf = (abilityIds: Record<string, string>) => new Set(Object.entries(abilityIds).filter(([, k]) => BEAR.test(k)).map(([id]) => Number(id)));
/** An order shorter than this says too little to be called a build. */
export const SHORTEST = 9;
/** Position 1 meets 3 in the lane, 2 meets 2, 4 meets 5. */
const RIVAL = [0, 3, 2, 1, 5, 4];
/** OpenDota's gold log codes. What the log leaves out is the passive gold every hero gets. */
const GOLD: Record<string, string> = { 11: 'building', 12: 'hero', 13: 'lane', 14: 'neutral', 15: 'roshan', 17: 'bounty', 20: 'ward' };
const NOT_INCOME = new Set(['0', '1', '2', '5', '6']);
const HIDDEN_ITEMS = new Set(['ward_dispenser', 'tpscroll']);
export const LENGTHS = [0, 25, 35, 45, 55];
const KEEP = { min: 5, itemShare: MIN.itemShare, laneVs: 4 };

export const quantile = (v: number[], p: number) => {
  const a = [...v].sort((x, y) => x - y), k = (a.length - 1) * p, i = Math.floor(k);
  return a[i] + (a[Math.ceil(k)] - a[i]) * (k - i);
};
const median = (v: number[]) => Math.round(quantile(v, 0.5));
const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
const round = (x: number, d = 2) => Number(x.toFixed(d));
const has = (v: (number | null | undefined)[]) => v.filter((x): x is number => x != null);
const add = (o: Record<string, Tally>, k: string | number, won: boolean) => { const t = (o[k] ??= [0, 0]); t[0]++; if (won) t[1]++; };
const group = <T, K>(rows: T[], key: (r: T) => K) => {
  const m = new Map<K, T[]>();
  for (const r of rows) { const k = key(r), g = m.get(k); if (g) g.push(r); else m.set(k, [r]); }
  return m;
};

// ---------- ranked matches

export const usable = (m: RankedMatch, known: Set<number>) => {
  const all = [...m.r, ...m.e];
  return m.r.length === 5 && m.e.length === 5 && new Set(all).size === 10 && all.every((h) => known.has(h));
};
export function ranked(matches: RankedMatch[], ids: number[]) {
  const at = new Map(ids.map((id, i) => [id, i])), n = ids.length;
  const grid = () => [new Int32Array(n * n), new Int32Array(n * n)] as const;
  const vs = grid(), al = grid(), heroes: Record<number, HeroData> = Object.fromEntries(ids.map((id) => [id, { br: {} }]));
  const len = ids.map(() => LENGTHS.map(() => [0, 0] as Tally)), days: Record<string, Record<string, Tally>> = {};
  for (const m of matches) {
    const br = Math.floor(m.rank / 10), slot = LENGTHS.findLastIndex((x) => m.d >= x * 60);
    const day = (days[new Date(m.t * 1000).toISOString().slice(0, 10)] ??= {});
    for (const [team, foes, won] of [[m.r, m.e, m.rw], [m.e, m.r, !m.rw]] as const) for (const id of team) {
      const i = at.get(id)!, l = len[i][slot];
      add(heroes[id].br, br, won); add(day, id, won); l[0]++; if (won) l[1]++;
      for (const f of foes) { const k = i * n + at.get(f)!; vs[0][k]++; if (won) vs[1][k]++; }
      for (const f of team) if (f !== id) { const k = i * n + at.get(f)!; al[0][k]++; if (won) al[1][k]++; }
    }
  }
  const row = (g: readonly [Int32Array, Int32Array], i: number) =>
    Object.fromEntries(ids.map((id, j) => [id, [g[0][i * n + j], g[1][i * n + j]] as Tally]).filter(([, t]) => (t as Tally)[0] > 0));
  ids.forEach((id, i) => {
    heroes[id].vs = row(vs, i); heroes[id].al = row(al, i);
    heroes[id].len = LENGTHS.map((from, j) => [from, ...len[i][j]]);
  });
  return { heroes, days };
}

// ---------- pro matches

/** `dead`: the second of each death. `medal`: the player's own, 1 to 8. `how`: howDied (src/stats.ts). Only ranked matches read whole have them. */
export type Row = ProPlayer & { won: boolean; pos: number; dead?: number[]; medal?: number; how?: string };
const spread = (rows: [value: number, weight: number][], ps: number[]) => {
  const v = [...rows].sort((a, b) => a[0] - b[0]), all = v.reduce((a, r) => a + r[1], 0); let sum = 0, i = 0;
  return ps.map((p) => { while (i < v.length - 1 && sum + v[i][1] < p * all) sum += v[i++][1]; return v[i][0]; });
};
/**
 * What is normal in each position for a group of players: last hits at 10, gold a minute, deaths and wards.
 * Some matches were read for their rare heroes, so each game weighs what its hero is really picked by those players (`picks`). Without it every game weighs the same.
 */
export function norms(all: Row[], picks?: Record<string, number>): Record<string, Norm> {
  const seen = new Map<number, number>(); for (const p of all) seen.set(p.h, (seen.get(p.h) ?? 0) + 1);
  const weigh = (p: Row) => (picks ? (picks[p.h] ?? 0) / seen.get(p.h)! : 1), ok = all.filter((p) => p.pos && p.lh?.[10] != null && p.gpm && weigh(p) > 0);
  const one = (g: Row[]): Norm | null => {
    if (g.length < MIN.norm) return null;
    const of = (read: (p: Row) => number) => spread(g.map((p) => [read(p), weigh(p)]), [0.25, 0.5, 0.75]).map(Math.round) as Norm['gpm'], died = g.filter((p) => p.dead), dies = g.filter((p) => p.dead || p.dt != null);
    const mean = (l: Row[], read: (p: Row) => number) => Math.round((100 * l.reduce((a, p) => a + read(p) * weigh(p), 0)) / l.reduce((a, p) => a + weigh(p), 0)) / 100;
    const bkb = g.flatMap((p) => { if (p.how === undefined) return []; const l = fell(p.how, p.dead!), had = l.reduce((a, x) => a + x.had, 0); return had ? [[had, l.reduce((a, x) => a + x.no, 0), weigh(p)]] : []; }), had = bkb.reduce((a, x) => a + x[0], 0), told = g.filter((p) => p.how !== undefined && p.dead);
    // How a whole game ends. The damage to heroes is what each source of damage did, added up: it is the same number the game shows.
    const ends = g.flatMap((p) => { if (!p.end || p.td == null) return []; const e = readEnd(p.end); return [{ w: weigh(p), d: e.d, ka: e.k + e.a, cs: e.cs, hd: Object.values(p.dmg ?? {}).reduce((a, x) => a + x, 0), td: p.td }]; }), sum = (k: Sum): [number, number] => { const w = ends.reduce((a, x) => a + x.w, 0), u = ends.reduce((a, x) => a + x[k] * x.w, 0) / w, r = (x: number) => Math.round(x * 10) / 10; return [r(u), r(Math.sqrt(ends.reduce((a, x) => a + (x[k] - u) ** 2 * x.w, 0) / w))]; };
    const from = (a: number, b: number) => { const l = g.filter((p) => p.lh![a] != null && p.lh![b] != null); return l.length >= MIN.norm ? spread(l.map((p) => [p.lh![b] - p.lh![a], weigh(p)]), [0.25, 0.5, 0.75]).map(Math.round) as Norm['gpm'] : null; }, farm = [from(10, 20), from(20, 30)] as Norm['farm'];
    return { n: g.length, lh10: of((p) => p.lh![10]), gpm: of((p) => p.gpm!), wards: [mean(g, (p) => p.obs ?? 0), mean(g, (p) => p.sen ?? 0)],
      ...(dies.length >= MIN.norm ? { falls: mean(dies, (p) => p.dead?.length ?? p.dt!) } : {}),
      ...(died.length >= MIN.norm ? { dead: [died.length, ...[0, 1, 2].map((ph) => mean(died, (p) => p.dead!.filter((s) => phaseOf(s) === ph).length))] as Norm['dead'] } : {}),
      ...(farm!.some(Boolean) ? { farm } : {}), ...(told.length >= MIN.norm ? { out: mean(told, (p) => fell(p.how!, p.dead!).reduce((a, x) => a + x.out, 0)) } : {}),
      ...(ends.length >= MIN.norm ? { all: { n: ends.length, d: sum('d'), ka: sum('ka'), cs: sum('cs'), hd: sum('hd'), td: sum('td') } } : {}),
      ...(had >= MIN.bkb ? { bkb: [had, Math.round((1000 * bkb.reduce((a, x) => a + x[1] * x[2], 0)) / bkb.reduce((a, x) => a + x[0] * x[2], 0)) / 10] as Norm['bkb'] } : {}) };
  };
  return Object.fromEntries([1, 2, 3, 4, 5].flatMap((pos) => { const x = one(ok.filter((p) => p.pos === pos)); return x ? [[pos, x]] : []; }));
}
export function rows(pro: Pro): Row[] {
  const matches = new Map(pro.matches.map((m) => [m.m, m])), /** Matches whose log has neutral items. In the rest it is missing for the ten of them, and nobody can say what they made. */ told = new Set(pro.players.filter((p) => p.neu).map((p) => p.m));
  return [...group(pro.players, (p) => `${p.m}${p.s < 128 ? 'r' : 'd'}`).values()].flatMap((team) =>
    team.map((p) => ({ ...p, neu: told.has(p.m) ? p.neu ?? '' : null, won: matches.get(p.m)!.rw === p.s < 128, pos: position(team, p) })));
}

interface Learned { p: Row; won: boolean; ab: number[] }
/** The skill points of each game, without talents, of the games that got to nine. */
export function learned(list: Row[], hero: StaticData['heroes'][number], same: Map<number, number>, extra: Set<number>): Learned[] {
  const legal = new Set([...hero.ab.map((a) => a.id), STATS]), tal = new Set([0, ...hero.tal.flat().map((t) => t.id)]);
  const own = (ab: number[]) => (hero.key === 'lone_druid' ? ab.filter((a) => legal.has(a) || !extra.has(a)) : ab).filter((a) => !tal.has(a));
  return list.filter((p) => p.ab).map((p) => ({ p, won: p.won, ab: own(p.ab!).map((a) => same.get(a) ?? a) })).filter((g) => g.ab.length >= 9);
}
/** Orders of the first nine points kept for each position, how many builds they can end in, and games against one enemy before they are counted apart: a page adds up several enemies. */
const ORDERS = 8, BUILDS = 3, FACED = MIN.faced;
/** The first nine points as people really take them, and how often each order is used against each enemy. Only the ones that go on as one of the builds of the page. */
function orders(games: Learned[], hero: StaticData['heroes'][number], builds: NonNullable<RoleBlocks['skills']>, match: Map<number, Row[]>): RoleBlocks['orders'] {
  const letter = lettersOf(hero), nine = (ab: number[]) => ab.slice(0, 9).map(letter).join(''), sum = (o: string) => [...o].sort().join(''), ends = new Map(builds.map((b, i) => [sum(nine(b.order.map((x) => x[1]))), i + 1])), seen = new Map<string, [number, number]>(), of = games.map((g) => nine(g.ab));
  games.forEach((g, i) => { const t = seen.get(of[i]) ?? [0, 0]; t[0]++; if (g.won) t[1]++; seen.set(of[i], t); });
  const l = [...seen].filter(([o, t]) => t[0] >= KEEP.min && ends.has(sum(o)) && !o.includes('?') && fitsLevels(hero, o)).sort((a, b) => b[1][0] - a[1][0]).slice(0, ORDERS).map(([o, [n, w]]) => [o, n, w] as [string, number, number]);
  const vs = new Map<number, number[]>();
  games.forEach((g, i) => { for (const q of match.get(g.p.m)!) if (q.s < 128 !== g.p.s < 128) { let v = vs.get(q.h); if (!v) vs.set(q.h, (v = Array(builds.length + 1).fill(0))); v[0]++; const k = ends.get(sum(of[i])); if (k) v[k]++; } });
  return builds.length ? { n: games.length, l, vs: Object.fromEntries([...vs].filter(([, v]) => v[0] >= FACED)) } : undefined;
}
export function skills(games: Learned[], hero: StaticData['heroes'][number], keep = BUILDS) {
  const slots = pointsOf(hero).length, main = hero.ab.map((a) => a.id), letter = lettersOf(hero), legal = new Set([...main, STATS]);
  const points = (ab: number[], id: number) => ab.reduce((a, x) => a + (x === id ? 1 : 0), 0);
  const most = new Map(main.map((id) => [id, Math.max(0, ...games.map((g) => points(g.ab, id)))]));
  /** A build is how many points each basic skill has at level 9. */
  const builds = [...group(games, (g) => main.slice(0, 3).map((id) => points(g.ab.slice(0, 9), id)).join('/')).values()].sort((a, b) => b.length - a.length);
  return builds.slice(0, keep).filter((g) => g.length >= KEEP.min).map((g) => {
    const aligned = g.filter((x) => fitsLevels(hero, x.ab.slice(0, slots).map(letter).join('')));
    const seen = Array.from({ length: slots }, (_, i) => {
      const c = new Map<number, number>();
      for (const x of aligned) if (x.ab[i] != null) c.set(x.ab[i], (c.get(x.ab[i]) ?? 0) + 1);
      return c;
    });
    const enough = (i: number) => { const got = [...seen[i].values()].reduce((a, b) => a + b, 0); return got >= 15 || (got >= 3 && got >= g.length * 0.2); };
    const short = seen.findIndex((_, i) => !enough(i)), depth = short < 0 ? slots : short;
    if (depth < SHORTEST) return null;
    const ok = (order: number[]) => fitsLevels(hero, order.map(letter).join('')) && order.every((id, i) => legal.has(id)
      && points(order.slice(0, i + 1), id) <= (most.get(id) ?? 1));
    const favorite = seen.slice(0, depth).map((c) => [...c].sort((a, b) => b[1] - a[1])[0][0]);
    /** Favorites level by level can add up to something nobody can do. Then show the real game closest to the rest. */
    const closest = () => {
      const score = (ab: number[]) => ab.slice(0, depth).reduce((a, id, i) => a + (seen[i].get(id) ?? 0), 0);
      return aligned.map((x) => x.ab.slice(0, depth)).filter(ok).sort((a, b) => score(b) - score(a))[0];
    };
    const order = ok(favorite) ? favorite : closest();
    if (!order) return null;
    const level = levelsFor(hero, order.map(letter).join(''))!;
    return {
      n: g.length, w: g.filter((x) => x.won).length, tot: games.length,
      order: order.map((id, i) => [level[i], id, seen[i].get(id) ?? 0, [...seen[i].values()].reduce((a, b) => a + b, 0)] as [number, number, number, number]),
    };
  }).filter((b) => b !== null);
}

export const firsts = (buy: string) => { const first = new Map<string, number>(); for (const x of buy.split(',')) { const [k, t] = x.split(':'); first.set(k, Math.min(first.get(k) ?? Infinity, Number(t))); } return first; };
function bought(list: Row[], { heroes, items, purposes, parts }: Facts, match: Map<number, Row[]>, start?: Map<number, number>, end?: number) {
  const games = list.filter((p) => p.buy), out: Record<string, { n: number; w: number; at: number[]; start: number }> = {};
  for (const p of games) {
    for (const [k, t] of firsts(p.buy!)) {
      if (!items[k] || HIDDEN_ITEMS.has(k)) continue;
      const e = (out[k] ??= { n: 0, w: 0, at: [], start: 0 });
      e.n++; if (p.won) e.w++; if (t <= 0) e.start++; e.at.push(t);
    }
  }
  /** A piece bought late because something bigger is made of it. No page shows it, unless it does something on its own. */
  const does = new Set(Object.values(purposes).flat()), whole = Object.entries(out), piece = (k: string, e: (typeof out)[string]) => !does.has(k) && e.start < 0.1 * games.length && median(e.at) > 720 && whole.some(([b, t]) => items[b].of.includes(k) && t.n >= 0.5 * e.n);
  const step = steps(games.map((p) => ({ won: p.won, t: start?.get(p.m), first: firsts(p.buy!) })), items, (k) => HIDDEN_ITEMS.has(k), end), begun = new Map<string, number>(); for (const p of games) { const x = opener(p.buy!, items); if (x) begun.set(x[0], (begun.get(x[0]) ?? 0) + 1); }
  /** The big item most games begin with is named on top of the page: it stays in the list even if something bigger is made of it, unless it is told as a step already. */
  const lead = [...begun].sort((a, b) => b[1] - a[1])[0]?.[0], told = step.parts?.some((x) => x[0] === lead);
  return {
    n: games.length, w: games.filter((p) => p.won).length,
    list: whole.filter(([k, e]) => e.n >= Math.max(3, KEEP.itemShare * games.length) && ((k === lead && !told) || !piece(k, e))).sort((a, b) => b[1].n - a[1].n)
      .map(([k, e]) => [k, e.n, e.w, median(e.at), e.start] as [string, number, number, number, number]),
    ...step, ...((open) => (open ? { open } : {}))(opening(outs(list, match, items, new Map(heroes.map((h) => [h.id, h.melee]))), priceOf(items, parts))),
  };
}

/** The first expensive item of a game and the second it came. What matters is when the first one is ready: the same item bought third says nothing about it. */
const opener = (buy: string, items: StaticData['items']) => [...firsts(buy)].filter(([k]) => items[k]?.c >= BIG && items[k].k !== 'c').sort((a, b) => a[1] - b[1])[0] as [string, number] | undefined;
/** The first expensive item of a hero in each position. Only the ones that enough games started with. */
function bigs(list: Row[], items: StaticData['items']): NonNullable<HeroData['big']> {
  return Object.fromEntries([...group(list.filter((p) => p.pos && p.buy), (p) => p.pos)].flatMap(([pos, g]) => {
    const got = g.flatMap((p) => { const x = opener(p.buy!, items); return x ? [x] : []; }), l = [...group(got, (x) => x[0])].filter(([, v]) => v.length >= MIN.item).sort((a, b) => b[1].length - a[1].length).slice(0, 10)
      .map(([k, v]) => [k, v.length, ...[0.25, 0.5, 0.75].map((q) => Math.round(quantile(v.map((x) => x[1]), q)))] as [string, number, number, number, number]);
    return l.length ? [[pos, { n: got.length, l }]] : [];
  }));
}
/** The same with every hero together, for the heroes that still have too few games. Each game weighs what its hero is really picked, as in `norms`. */
export function openers(list: { h: number; pos: number; buy: string | null }[], items: StaticData['items'], picks?: Record<string, number>): NonNullable<Norms['first']> {
  const seen = new Map<number, number>(); for (const p of list) seen.set(p.h, (seen.get(p.h) ?? 0) + 1);
  const got = list.flatMap((p) => { const x = p.pos && p.buy ? opener(p.buy, items) : undefined, w = picks ? (picks[p.h] ?? 0) / seen.get(p.h)! : 1; return x && w > 0 ? [{ pos: p.pos, k: x[0], t: x[1], w }] : []; });
  const at = (g: typeof got) => spread(g.map((x) => [x.t, x.w]), [0.25, 0.5, 0.75]).map(Math.round) as [number, number, number];
  return Object.fromEntries([...group(got, (x) => x.pos)].filter(([, g]) => g.length >= MIN.norm).map(([pos, g]) => [pos, { n: g.length, at: at(g), l: [...group(g, (x) => x.k)].filter(([, v]) => v.length >= MIN.item).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => [k, v.length, ...at(v)] as [string, number, number, number, number]) }]));
}

/** Each game with one clear rival in the lane at minute 10, and how much more gold and experience than them it had. */
export const duels = (list: Row[], match: Map<number, Row[]>) => list.flatMap((p) => {
    if (!p.pos || p.g?.[10] == null || p.xp?.[10] == null) return [];
    const met = match.get(p.m)!.filter((q) => q.s < 128 !== p.s < 128 && q.pos === RIVAL[p.pos] && q.lane === p.lane && q.g?.[10] != null && q.xp?.[10] != null);
    return met.length === 1 ? [{ p, q: met[0], gold: p.g[10] - met[0].g![10], xp: p.xp[10] - met[0].xp![10] }] : [];
});
function lanes(list: Row[], match: Map<number, Row[]>): Record<string, Lane> {
  return Object.fromEntries([...group(duels(list, match), (d) => d.p.pos)].filter(([, g]) => g.length >= KEEP.min).map(([pos, g]) => [pos, {
    n: g.length, won: g.filter((d) => d.gold > 0).length,
    lh: [median(has(g.map((d) => d.p.lh?.[5]))), median(has(g.map((d) => d.p.lh?.[10])))],
    dn: [median(has(g.map((d) => d.p.dn?.[5]))), median(has(g.map((d) => d.p.dn?.[10])))],
    gold10: median(g.map((d) => d.p.g![10])), xp10: median(g.map((d) => d.p.xp![10])),
    vs: Object.fromEntries([...group(g, (d) => d.q.h)].filter(([, v]) => v.length >= KEEP.laneVs)
      .map(([id, v]) => [id, [v.length, v.filter((d) => d.gold > 0).length, Math.round(mean(v.map((d) => d.gold))), Math.round(mean(v.map((d) => d.xp)))]])),
  } satisfies Lane]));
}

function farm(list: Row[], length: Map<number, number>): Record<string, Farm> {
  const marks = [5, 10, 15, 20, 25, 30];
  return Object.fromEntries([...group(list.filter((p) => p.pos && p.g && p.lh && p.gpm && p.gr), (p) => p.pos)].filter(([, g]) => g.length >= KEEP.min).map(([pos, g]) => {
    /** Fewer games reach each later minute. When that alone makes the median fall, leave the mark out. */
    const at = (key: 'lh' | 'g') => {
      let top = 0;
      return marks.map((m) => {
        const v = has(g.map((p) => p[key]![m])), x = v.length >= Math.max(KEEP.min, g.length * 0.6) ? median(v) : null;
        if (x === null || x < top) return null;
        return (top = x);
      });
    };
    const src: Record<string, number> = {};
    let all = 0;
    for (const p of g) {
      const income = (p.gpm! * length.get(p.m)!) / 60;
      let logged = 0;
      for (const [code, v] of Object.entries(p.gr!)) if (!NOT_INCOME.has(code)) { src[GOLD[code] ?? 'other'] = (src[GOLD[code] ?? 'other'] ?? 0) + v; logged += v; }
      src.passive = (src.passive ?? 0) + Math.max(0, income - logged);
      all += Math.max(income, logged);
    }
    return [pos, {
      n: g.length, lh: at('lh'), gold: at('g'), gpm: median(has(g.map((p) => p.gpm))), xpm: median(has(g.map((p) => p.xpm))),
      stacks: round(mean(has(g.map((p) => p.stacks))), 1), neutrals: median(has(g.map((p) => p.neutrals))),
      src: Object.fromEntries(Object.entries(src).map(([k, v]) => [k, round(v / all, 4)])),
    } satisfies Farm];
  }));
}

/**
 * Ward logs use map cells of 128 units around a center at 128. Everything a hero can reach fits within 70 cells of it.
 * Dots are averaged inside 3% squares.
 */
export function spots(wards: { t: number; x: number; y: number }[], keep = Infinity): Spot[] {
  const to = (v: number) => Math.min(100, Math.max(0, 50 + ((v - 128) / 140) * 100));
  const cells = group(wards.map((w) => ({ ph: w.t < 600 ? 0 : w.t < 1500 ? 1 : 2, x: to(w.x), y: to(w.y) })), (w) => `${w.ph}|${Math.floor(w.x / 3)}|${Math.floor(w.y / 3)}`);
  const all = [...cells.values()].map((g) => [g[0].ph, round(mean(g.map((w) => w.x)), 1), round(mean(g.map((w) => w.y)), 1), g.length] as Spot).sort((a, b) => b[3] - a[3]);
  return [0, 1, 2].flatMap((ph) => all.filter((s) => s[0] === ph).slice(0, keep));
}
const wardsOf = (p: ProPlayer) => (p.wards ?? '').split(',').filter(Boolean).map((w) => { const [t, x, y] = w.split(':').map(Number); return { t, x, y }; });

function sight(list: Row[]) {
  const games = list.filter((p) => p.obs != null && p.sen != null), firsts = games.map((p) => wardsOf(p).map((w) => w.t)).filter((t) => t.length).map((t) => Math.min(...t));
  return { n: games.length, obs: round(mean(games.map((p) => p.obs!)), 1), sen: round(mean(games.map((p) => p.sen!)), 1), first: firsts.length >= KEEP.min ? median(firsts) : null, spots: spots(games.flatMap(wardsOf)) };
}

function damage(list: Row[], hero: StaticData['heroes'][number], items: StaticData['items'], code: Map<string, number>) {
  const games = list.filter((p) => p.dmg), main = new Set([...hero.ab, ...(hero.more ?? [])].map((a) => a.id)), sum: Record<string, number> = {};
  for (const p of games) for (const [k, v] of Object.entries(p.dmg!)) {
    const id = code.get(SAME_SKILL[k] ?? k);
    const key = k === 'null' ? 'attack' : id !== undefined && main.has(id) ? String(id) : items[k] ? k : 'other';
    sum[key] = (sum[key] ?? 0) + v;
  }
  const all = Object.values(sum).reduce((a, b) => a + b, 0);
  const by = Object.entries(sum).map(([k, v]) => [k, round(v / all, 4)] as [string, number]);
  const big = by.filter(([k, v]) => v >= 0.01 && k !== 'other').sort((a, b) => b[1] - a[1]);
  return { n: games.length, by: [...big, ['other', round(Math.max(0, 1 - big.reduce((a, x) => a + x[1], 0)), 4)] as [string, number]] };
}

/** Which team made it happen: 2 Radiant, 3 Dire. A building falls to the other side. */
const takenBy = (k: string, team: number | null) => (team === 2 || team === 3 ? team : k.includes('badguys') ? 2 : k.includes('goodguys') ? 3 : 0);
export function objectives(matches: ProMatch[]): GameData['first'] {
  const nth = (test: (k: string) => boolean, i = 0) => {
    const hits = matches.flatMap((m) => { const o = (m.obj ?? []).filter((x) => test(x.k))[i]; const by = o && takenBy(o.k, o.team); return by ? [{ t: o.t, won: (by === 2) === m.rw }] : []; });
    const t = hits.map((h) => h.t);
    return [hits.length, ...[0.25, 0.5, 0.75].map((p) => Math.round(quantile(t, p))), hits.filter((h) => h.won).length] as [number, number, number, number, number];
  };
  const roshan = (k: string) => k === 'CHAT_MESSAGE_ROSHAN_KILL';
  const all = { tower: nth((k) => k.includes('_tower')), roshan: nth(roshan), roshan2: nth(roshan, 1), tormentor: nth((k) => k === 'CHAT_MESSAGE_MINIBOSS_KILL'), barracks: nth((k) => k.includes('_rax_')) };
  // On the first day of a patch some of these haven't happened in any match yet.
  return Object.fromEntries(Object.entries(all).filter(([, x]) => x[0] > 0));
}

/** How many times it dies in a game, and in the ones it wins. Pro games only say how many times. */
function falls(list: Row[]): Pick<RoleBlocks, 'fall'> {
  const l = list.filter((p) => p.dead || p.dt != null), won = l.filter((p) => p.won), sum = (g: Row[]) => g.reduce((a, p) => a + (p.dead?.length ?? p.dt!), 0); return l.length ? { fall: [l.length, sum(l), won.length, sum(won)] } : {};
}
/** Upgrades of one match that OpenDota keeps. Invoker spends one in his orbs at every level, so in six of every ten of his games the list ends before his last talents. */
export const FULL = 25;
/** Everything a page says of a hero in one position, from its games in that position. */
function role(list: Row[], hero: StaticData['heroes'][number], facts: Facts, code: Map<string, number>, same: Map<number, number>, bear: Set<number>, match: Map<number, Row[]>, tiers?: Tiers, start?: Map<number, number>, end?: number): RoleBlocks {
  const tal: Record<string, Tally> = {}, games = learned(list, hero, same, bear), builds = skills(games, hero);
  // The first of the two is the choice. In a long game the other one comes too, from level 27 on, and says nothing about it.
  for (const p of list) for (const pair of hero.tal) { const a = p.ab?.find((x) => pair.some((t) => t.id === x)); if (a) add(tal, a, p.won); }
  const full = list.filter((p) => (p.ab?.length ?? 0) >= FULL), blind = (i: number) => full.filter((p) => !p.ab!.some((x) => hero.tal[i].some((t) => t.id === x))).length, cut: [number, number] = [blind(2), blind(3)];
  const o = orders(games, hero, builds, match), neu = tiers?.length ? neutralsIn(list, tiers, MIN.neutral) : undefined;
  return {
    n: list.length, w: list.filter((p) => p.won).length, items: bought(list, facts, match, start, end), skills: builds, ...(o ? { orders: o } : {}), tal, ...(cut[1] ? { cut } : {}), ...falls(list),
    obj: { n: list.length, tower: Math.round(mean(has(list.map((p) => p.td)))), towers: round(mean(has(list.map((p) => p.tk)))), rosh: round(mean(has(list.map((p) => p.rk)))), fights: round(mean(has(list.map((p) => p.tp)))) },
    sight: sight(list), dmg: damage(list, hero, facts.items, code), ...(neu ? { neu } : {}),
  };
}
/** Everything a hero's page says, from the games in `all`: one source at a time, pro or ranked, never both. */
export function perHero(all: Row[], length: Map<number, number>, facts: Facts, abilityIds: Record<string, string>, tiers?: Tiers, /** When each match started. */ start?: Map<number, number>) {
  const end = start?.size ? [...start.values()].reduce((a, b) => Math.max(a, b), 0) : undefined, code = new Map(Object.entries(abilityIds).map(([id, k]) => [k, Number(id)]));
  const same = sameSkills(abilityIds);
  const bear = bearOf(abilityIds);
  const byHero = group(all, (p) => p.h), byMatch = group(all, (p) => p.m);
  const heroes: Record<number, Partial<HeroData>> = {};
  for (const hero of facts.heroes) {
    const list = byHero.get(hero.id) ?? [], played = group(list.filter((p) => p.pos), (p) => p.pos), pos = [...played].map(([k, g]) => [k, g.length, g.filter((p) => p.won).length] as [number, number, number]).sort((a, b) => a[0] - b[0]);
    heroes[hero.id] = {
      pos,
      ...(list.length ? {
        lane: lanes(list, byMatch), farm: farm(list, length), big: bigs(list, facts.items),
        by: Object.fromEntries(rolesOf(pos).filter((r) => r.n >= MIN.role).map((r) => [r.pos, role(played.get(r.pos)!, hero, facts, code, same, bear, byMatch, tiers, start, end)])),
      } : {}),
    };
  }
  return heroes;
}
export function pros(pro: Pro, facts: Facts, abilityIds: Record<string, string>, tiers?: Tiers) {
  const all = rows(pro), heroes = perHero(all, new Map(pro.matches.map((m) => [m.m, m.d])), facts, abilityIds, tiers, new Map(pro.matches.map((m) => [m.m, m.t]))), games = group(all, (p) => p.h);
  for (const hero of facts.heroes) heroes[hero.id].ban = [pro.matches.filter((m) => m.bans?.includes(hero.id)).length, games.get(hero.id)?.length ?? 0];
  const wards = (radiant: boolean) => all.filter((p) => p.s < 128 === radiant).flatMap(wardsOf);
  const r = wards(true), d = wards(false);
  return { heroes, game: { n: pro.matches.length, first: objectives(pro.matches), wards: { r: spots(r), d: spots(d), n: r.length + d.length }, rules: checked(pro.matches), ...sights(all, pro.matches.length), ...(pro.walks?.length ? { walks: walks(pro.walks) } : {}) } satisfies GameData };
}
