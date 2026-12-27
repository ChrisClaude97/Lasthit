import { CAMPS, LIFE, place } from '../src/map/places';
import { lettersOf, levelsFor, STATS } from '../src/creators';
import { ENOUGH_RANKED, FLOOR, MIN, START_GOLD, WINDOW } from '../src/config';
import { SHORTEST } from './aggregate';
import { rolesOf } from '../src/stats';
import type { First, HeroBlocks, Snapshot, StaticData, Tally, Post } from '../src/types';

/** How many things were checked so far. */
export let checks = 0;
type Must = (ok: unknown, text: string) => void;
/** What a page says of a hero, from ranked games or from pro ones: each of its positions on its own, and what goes by position already. */
function proParts(hero: StaticData['heroes'][number], h: HeroBlocks, facts: StaticData, must: Must) {
  const letter = lettersOf(hero), legal = new Set([STATS, ...hero.ab.map((a) => a.id)]), real = new Map(rolesOf(h.pos).map((r) => [String(r.pos), r]));
  for (const [pos, d] of Object.entries(h.by ?? {})) {
    const r = real.get(pos), name = `${hero.name} as ${pos}`;
    must(r && r.n === d.n && r.w === d.w && d.n >= MIN.role, `${name}: ${d.n} games, but ${r?.n ?? 0} were played there`);
    must([d.items?.n, d.obj?.n, d.sight?.n, d.dmg?.n, d.orders?.n].every((x) => (x ?? 0) <= d.n), `${name}: a block has more games than its position`);
    if (d.orders) {
      must(d.orders.l.reduce((a, x) => a + x[1], 0) <= d.orders.n && d.orders.l.every(([o, n, w]) => w <= n && o.length === 9 && levelsFor(hero, o)), `${name}: an order of nine points does not add up`);
      must(Object.values(d.orders.vs).every((v) => v.length > (d.skills?.length ?? 0) && v[0] <= d.orders!.n && v.slice(1).reduce((a, x) => a + x, 0) <= v[0]), `${name}: orders against an enemy do not add up`);
    }
    for (const b of d.skills ?? []) {
      must(b.n <= b.tot && b.w <= b.n, `${hero.name}: build counts are wrong`);
      must(b.order.length >= SHORTEST, `${hero.name}: build with ${b.order.length} points`);
      must(b.order.every((o, i) => legal.has(o[1]) && o[2] <= o[3]), `${hero.name}: build has an illegal step`);
      must(levelsFor(hero, b.order.map((o) => letter(o[1])).join(''))?.every((l, i) => l === b.order[i][0]), `${hero.name}: nobody can level skills in this order`);
      const ult = b.order.find((o) => o[1] === hero.ab[3].id);
      must(!ult || ult[0] >= (hero.key === 'meepo' ? 3 : 6), `${hero.name}: ultimate too early`);
    }
    for (const e of d.items?.list ?? []) must(e[1] <= d.items!.n && e[2] <= e[1] && e[4] <= e[1] && facts.items[e[0]], `${name}: item ${e[0]} does not add up`);
    for (const e of d.items?.parts ?? []) must(e[1] <= d.items!.n && e[2] <= e[1] && e[5] <= e[1] && facts.items[e[4]]?.of.includes(e[0]), `${name}: piece ${e[0]} does not add up`);
    const sets = d.items?.sets, week = d.items?.week; if (sets) must(sets.of <= d.items!.n && sets.l.length > 0 && sets.l.reduce((a, x) => a + x.n, 0) <= sets.of && sets.l.every((x) => x.n >= MIN.item && x.w <= x.n && x.k.length === sets.size && x.k.every((k) => facts.items[k[0]] && (!k[2] || facts.items[k[0]].of.includes(k[2])))), `${name}: the items that go together do not add up`);
    if (d.fall) must(d.fall[0] <= d.n && d.fall[2] <= d.fall[0] && d.fall[3] <= d.fall[1], `${name}: the deaths do not add up`);
    const open = d.items?.open; if (open) must(open.same > 0 && open.same <= open.n && open.n <= d.n && !!open.top === open.same >= MIN.build && open.gold > 0 && open.gold <= START_GOLD && open.l.length > 0 && open.l.every((x) => x[1] > 0 && x[2] >= open.same && x[2] <= open.n) && open.l.reduce((a, x) => a + (facts.items[x[0]]?.c ?? 0) * x[1], 0) <= open.gold, `${name}: the starting items do not fit the starting gold`);
    if (week) must(week.a + week.b === d.items!.n && (week.l ?? []).every((x) => facts.items[x[0]] && x[1] <= week.a && x[2] <= week.b && x[3] <= x[2]), `${name}: the week does not add up`);
    for (const pair of hero.tal) must(pair.reduce((a, t) => a + (d.tal?.[t.id]?.[0] ?? 0), 0) <= d.n, `${name}: more talents chosen than games`);
    for (const sp of d.sight?.spots ?? []) must(sp[1] >= 0 && sp[1] <= 100 && sp[2] >= 0 && sp[2] <= 100, `${name}: ward off the map`);
    if (d.neu) must(d.neu.n <= d.n && d.neu.t.every((t) => t.n <= d.neu!.n && !!t.l === t.n >= MIN.neutral && (t.kept ?? 0) + (t.l ?? []).reduce((a, x) => a + x[1], 0) <= t.n && (t.l ?? []).every((x) => x[2] <= x[1]) && (t.e ?? []).every((x) => x[1] <= t.n)), `${name}: neutral items do not add up`);
    const v = d.var; if (v) {
      const skills = new Set([STATS, ...hero.ab.map((a) => a.id)]), fine = (n: number, x: { k: number; w: number; vs?: [unknown, number, number, number][] }) => x.k <= n && x.w <= x.k && (x.vs ?? []).every((w) => w[1] <= n && w[2] <= Math.min(w[1], x.k) && w[3] >= 0 && w[3] <= 1);
      must([v.first, v.order, v.items, ...v.tal].every((b) => b.n <= v.n && b.l.every((x) => fine(b.n, x))), `${name}: a variant has more games than were played`);
      for (const b of [v.first, v.order, ...v.tal]) must(b.l.reduce((a, x) => a + x.k, 0) <= b.n, `${name}: the choices add up to more than all games`);
      must(v.first.l.every((x) => skills.has(x.id)) && v.items.l.every((x) => facts.items[x.id] && x.vs?.length) && v.tal.every((t, i) => t.l.every((x) => hero.tal[i].some((y) => y.id === x.id))), `${name}: a variant of something that does not exist`);
      must([v.first, v.order, v.items, ...v.tal].every((b) => b.l.every((x) => (x.vs ?? []).every((w) => typeof w[0] !== 'number' || facts.heroes.some((y) => y.id === w[0])))), `${name}: a variant against an unknown hero`);
    }
  }
  for (const l of Object.values(h.lane ?? {})) {
    must(l.won <= l.n && l.lh[0] <= l.lh[1], `${hero.name}: lane does not add up`);
    for (const v of Object.values(l.vs)) must(v[1] <= v[0], `${hero.name}: lane matchup does not add up`);
  }
  for (const b of Object.values(h.big ?? {})) must(b.l.every(([k, n]) => n <= b.n && facts.items[k]), `${hero.name}: an expensive item does not add up`);
  for (const f of Object.values(h.farm ?? {})) {
    const lh = f.lh.filter((x) => x !== null) as number[], share = Object.values(f.src).reduce((a, b) => a + b, 0);
    must(lh.every((x, i) => !i || x >= lh[i - 1]), `${hero.name}: last hits go down over time`);
    must(Math.abs(share - 1) < 0.02, `${hero.name}: gold sources add up to ${share}`);
  }
}

/** Below this many ranked matches nothing is published, whatever else adds up. */
export const LEAST = ENOUGH_RANKED;
/** Pro matches with their ten players, of the ones OpenDota lists. And how much of the last good data a new one of the same patch must have. */
export const COMPLETE = 0.99, KEEP = 0.9;
/**
 * Enough matches to replace what people see now. A short or empty list can add up perfectly and still be wrong.
 * `had`: the data on the phones, when both are of the same patch and made of the same kind of matches. Old matches leave the window every day, so each day since asks for a bit less.
 */
export function minimums(s: Snapshot, had: Snapshot | null, least = LEAST): string[] {
  const bad: string[] = [], must: Must = (ok, text) => { checks++; if (!ok) bad.push(text); }, { ranked, pro } = s.sources, oldest = s.generatedAt - (WINDOW + 1) * 86400;
  must(s.base === FLOOR, `made of matches of ${s.base ?? 'any'} MMR, not of ${FLOOR} or more`);
  must(ranked.matches >= least, `only ${ranked.matches} ranked matches of ${FLOOR} MMR or more, the minimum is ${least}`);
  must([ranked, pro, s.sources.parsed].every((x) => !x?.matches || (x.from >= oldest && x.from >= s.patch.since - 86400)), `matches older than ${WINDOW} days, or of another patch`);
  if (had && had.patch.id === s.patch.id && had.base === s.base) {
    const keep = Math.max(0, KEEP - (3 * Math.max(0, s.generatedAt - had.generatedAt)) / 86400 / WINDOW);
    for (const k of ['ranked', 'pro', 'parsed'] as const) { const now = s.sources[k]?.matches ?? 0, before = had.sources[k]?.matches ?? 0, floor = Math.floor(keep * before); must(now >= floor, `${now} ${k} matches, but the last good data has ${before}: at least ${floor} are needed`); }
  }
  return bad;
}
/** Everything that must add up before a snapshot may replace the last good one. Returns the problems found. */
export function check(s: Snapshot, facts: StaticData): string[] {
  const bad: string[] = [], ids = facts.heroes.map((h) => h.id), sum = (t: Tally[]) => t.reduce<Tally>(([a, b], [n, w]) => [a + n, b + w], [0, 0]);
  const must = (ok: unknown, text: string) => { checks++; if (!ok) bad.push(text); };
  must(s.schema === 3, 'wrong schema');
  must(ids.every((id) => s.heroes[id]), 'a hero is missing');
  const [n, w] = sum(Object.values(s.heroes).flatMap((h) => Object.values(h.br)));
  must(n === 10 * s.sources.ranked.matches, `picks ${n} are not ten per match`);
  must(w === 5 * s.sources.ranked.matches, `wins ${w} are not five per match`);
  const tally = (t: Tally | undefined, text: string) => must(!t || (t[1] >= 0 && t[1] <= t[0]), text);
  for (const [id, h] of Object.entries(s.heroes)) {
    const hero = facts.heroes.find((x) => x.id === Number(id));
    if (!hero) { bad.push(`unknown hero ${id}`); continue; }
    for (const kind of ['vs', 'al'] as const) for (const [o, t] of Object.entries(h[kind] ?? {})) {
      tally(t, `${hero.name} ${kind} ${o}: more wins than games`);
      const back = s.heroes[o]?.[kind]?.[id];
      if (back) must(back[0] === t[0] && back[1] === (kind === 'vs' ? t[0] - t[1] : t[1]), `${hero.name} ${kind} ${o} does not match its mirror`);
    }
    proParts(hero, h, facts, must);
    if (h.rk) {
      const { n, ...d } = h.rk; proParts(hero, d, facts, must);
      must((d.pos ?? []).reduce((a, r) => a + r[1], 0) <= n && n <= (s.sources.parsed?.full ?? 0), `${hero.name}: more ranked games than were read`);
      // A position with enough games always has its page. Without it the screen would say that there is no data.
      must(rolesOf(d.pos).every((r) => r.n < MIN.role || d.by?.[r.pos]), `${hero.name}: a position it is played in has no page`);
    }
    if (h.len) must(sum(h.len.map((x) => [x[1], x[2]] as Tally))[0] === sum(Object.values(h.br))[0], `${hero.name}: match lengths do not add up`);
  }
  const read = s.sources.parsed; if (read) {
    must((read.full ?? 0) <= read.matches && read.matches <= s.sources.ranked.matches * 1.02 + 5, 'the matches read whole do not add up');
    must(Object.values(s.heroes).reduce((a, h) => a + (h.rk?.n ?? 0), 0) === 10 * (read.full ?? 0), 'the ranked games of all heroes are not ten per match read');
    const n = Object.values(s.norms?.ranked ?? {}), sum = (k: string) => n.reduce((a, x) => a + (x[k]?.n ?? 0), 0); must(sum('8') <= 10 * (read.full ?? 0) && ['1', '2', '3', '4', '5', '6', '7'].reduce((a, k) => a + sum(k), 0) <= 10 * (s.sources.normal?.matches ?? 0), 'what is normal counts more ranked games than were read');
    for (const [f, most] of [[s.norms?.first ?? {}, 10 * read.matches], ...Object.values(s.norms?.own ?? {}).map((x) => [x, 10 * (s.sources.normal?.matches ?? 0)])].map(([x, n]) => [Object.values(x as Record<string, First>), n] as [First[], number])) must(f.reduce((a, x) => a + x.n, 0) <= most && f.every((x) => x.at[0] <= x.at[1] && x.at[1] <= x.at[2] && x.l.reduce((a, y) => a + y[1], 0) <= x.n && x.l.every((y) => facts.items[y[0]] && y[1] >= MIN.item && y[2] <= y[3] && y[3] <= y[4])), 'the first expensive items do not add up');
  }
  for (const hero of facts.heroes) for (const [who, t] of Object.entries(s.heroes[hero.id]?.turn ?? {})) {
    must((who === 'magic' || who === 'phys' || s.heroes[who]) && t.n >= MIN.against, `${hero.name} against ${who}: too few games`);
    must((t.s ?? []).every(([i, l, now, usual]) => i >= 0 && i <= 2 && now >= 0 && now <= l && usual >= 0 && usual <= l) && (t.i ?? []).every(([k, n, u]) => facts.items[k] && n <= t.n && u >= 0 && u <= 1) && (t.t ?? []).every(([id, k, n, u]) => hero.tal.flat().some((x) => x.id === id) && k <= n && n <= t.n && u >= 0 && u <= 1), `${hero.name} against ${who}: a change does not add up`);
  }
  for (const [pos, by] of Object.entries(s.swaps ?? {})) for (const [who, x] of Object.entries(by)) {
    must((who === 'magic' || who === 'phys' || s.heroes[who]) && x.n >= MIN.swap && x.n <= 2 * (read?.matches ?? 0), `position ${pos} against ${who}: the games do not add up`);
    must(x.l.every(([k, took, usual]) => facts.items[k] && took <= x.n && usual >= 0 && usual <= 1), `position ${pos} against ${who}: an item does not add up`);
  }
  const map = s.game; if (map?.vision && map.blocks) {
    const off = (p: Post) => { const [x, y] = place(p[0], p[1]); return !(x >= -1 && x <= 101 && y >= -1 && y <= 101); };
    for (const side of ['r', 'd'] as const) {
      for (const [k, life] of [['obs', LIFE.obs], ['sen', LIFE.sen]] as const) for (const z of map.vision[side][k].flat()) must(z.l.reduce((a, p) => a + p[2], 0) <= z.n && z.l.every((p) => !off(p) && (p[4] === null || (p[4] >= 0 && p[4] <= life + 2)) && (p[5] === undefined || (p[6]! >= 0 && p[6]! <= p[5] && p[5] <= p[2]))), `map: ${side} ${k} does not add up`);
      for (const b of map.blocks[side]) must(b[2] <= map.blocks.n && b[3].length > 0 && !b[3].some(off) && b[1] in CAMPS[b[0]], `map: block ${side} ${b[0]} ${b[1]} does not add up`);
      for (const w of Object.values(map.walks?.[side] ?? {})) must([w.won, w.lost].every((v) => Math.abs(v[0] + v[1] + v[2] - 1) < 0.001) && w.sec <= 780 && w.n[0] + w.n[1] <= map.n * 1.05 + 5, `map: walks of ${side} do not add up`);
    }
    must(map.vision.n === map.n && map.blocks.n === map.n, 'map: not the same pro matches');
  }
  for (const [k, f] of Object.entries(s.game?.first ?? {})) must(f[1] <= f[2] && f[2] <= f[3] && f[4] <= f[0], `${k}: objective does not add up`);
  return bad;
}
