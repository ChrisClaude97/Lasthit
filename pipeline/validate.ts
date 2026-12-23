import { fitsLevels, lettersOf, STATS } from '../src/creators';
import { ENOUGH_RANKED, MIN } from '../src/config';
import { SHORTEST } from './aggregate';
import type { HeroData, Previous, Snapshot, StaticData, Tally } from '../src/types';

/** How many things were checked so far. */
export let checks = 0;
type Must = (ok: unknown, text: string) => void;
/** The parts that come from pro matches. `old`: code 0 stands for a talent Valve has replaced since. */
function proParts(hero: StaticData['heroes'][number], h: Omit<HeroData, 'br'>, facts: StaticData, must: Must, old = false) {
  const letter = lettersOf(hero), legal = new Set([STATS, ...hero.ab.map((a) => a.id), ...hero.tal.flat().map((t) => t.id), ...(old ? [0] : [])]);
  for (const b of h.skills ?? []) {
    must(b.n <= b.tot && b.w <= b.n, `${hero.name}: build counts are wrong`);
    must(b.order.length >= SHORTEST, `${hero.name}: build with ${b.order.length} points`);
    must(b.order.every((o, i) => legal.has(o[1]) && (!i || o[0] > b.order[i - 1][0] || (hero.key === 'invoker' && o[0] === b.order[i - 1][0])) && o[2] <= o[3]), `${hero.name}: build has an illegal step`);
    must(fitsLevels(hero, b.order.map((o) => letter(o[1])).join('')), `${hero.name}: nobody can level skills in this order`);
    const ult = b.order.find((o) => o[1] === hero.ab[3].id);
    must(!ult || ult[0] >= (hero.key === 'meepo' ? 3 : 6), `${hero.name}: ultimate too early`);
  }
  for (const e of h.items?.list ?? []) must(e[1] <= h.items!.n && e[2] <= e[1] && e[4] <= e[1] && facts.items[e[0]], `${hero.name}: item ${e[0]} does not add up`);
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
  for (const v of [h.var, h.pvar]) if (v) {
    const skills = new Set([STATS, ...hero.ab.map((a) => a.id)]), fine = (n: number, x: { k: number; w: number; vs?: [unknown, number, number, number][] }) => x.k <= n && x.w <= x.k && (x.vs ?? []).every((w) => w[1] <= n && w[2] <= Math.min(w[1], x.k) && w[3] >= 0 && w[3] <= 1);
    must([v.first, v.order, v.items, ...v.tal].every((b) => b.n <= v.n && b.l.every((x) => fine(b.n, x))), `${hero.name}: a variant has more games than were played`);
    for (const b of [v.first, v.order, ...v.tal]) must(b.l.reduce((a, x) => a + x.k, 0) <= b.n, `${hero.name}: the choices add up to more than all games`);
    must(v.first.l.every((x) => skills.has(x.id)) && v.items.l.every((x) => facts.items[x.id]) && v.tal.every((t, i) => t.l.every((x) => hero.tal[i].some((y) => y.id === x.id))), `${hero.name}: a variant of something that does not exist`);
    must([v.first, v.order, v.items, ...v.tal].every((b) => b.l.every((x) => (x.vs ?? []).every((w) => typeof w[0] !== 'number' || facts.heroes.some((y) => y.id === w[0])))), `${hero.name}: a variant against an unknown hero`);
  }
  for (const sp of h.sight?.spots ?? []) must(sp[1] >= 0 && sp[1] <= 100 && sp[2] >= 0 && sp[2] <= 100, `${hero.name}: ward off the map`);
}

/** Below this many ranked matches nothing is published, whatever else adds up. */
export const LEAST = ENOUGH_RANKED;
/** Pro matches with their ten players, of the ones OpenDota lists. And how much of the last good data a new one of the same patch must have. */
export const COMPLETE = 0.99, KEEP = 0.9;
/**
 * Enough matches to replace what people see now. A short or empty answer from OpenDota can add up perfectly and still be wrong.
 * `had`: the data on the phones, when both are of the same patch. `want`: how many ranked matches were asked for.
 */
export function minimums(s: Snapshot, had: Snapshot | null, want: number, least = LEAST): string[] {
  const bad: string[] = [], must: Must = (ok, text) => { checks++; if (!ok) bad.push(text); }, { ranked, pro } = s.sources;
  must(ranked.matches >= least, `only ${ranked.matches} ranked matches, the minimum is ${least}`);
  if (had && had.patch.id === s.patch.id) {
    const floor = Math.floor(KEEP * Math.min(want, had.sources.ranked.matches)), before = Math.floor(KEEP * had.sources.pro.matches);
    must(ranked.matches >= floor, `${ranked.matches} ranked matches, but the last good data has ${had.sources.ranked.matches}: at least ${floor} are needed`);
    must(pro.matches >= before, `${pro.matches} pro matches, but the last good data has ${had.sources.pro.matches}: at least ${before} are needed`);
  }
  return bad;
}
/** Everything that must add up before a snapshot may replace the last good one. Returns the problems found. */
export function check(s: Snapshot, facts: StaticData): string[] {
  const bad: string[] = [], ids = facts.heroes.map((h) => h.id), sum = (t: Tally[]) => t.reduce<Tally>(([a, b], [n, w]) => [a + n, b + w], [0, 0]);
  const must = (ok: unknown, text: string) => { checks++; if (!ok) bad.push(text); };
  must(s.schema === 2, 'wrong schema');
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
      must((d.pos ?? []).reduce((a, r) => a + r[1], 0) <= n && (d.items?.n ?? 0) <= n && (d.dmg?.n ?? 0) <= n && (d.obj?.n ?? 0) <= n && n <= (s.sources.parsed?.full ?? 0), `${hero.name}: more ranked games than were read`);
    }
    if (h.len) must(sum(h.len.map((x) => [x[1], x[2]] as Tally))[0] === sum(Object.values(h.br))[0], `${hero.name}: match lengths do not add up`);
  }
  const read = s.sources.parsed; if (read) {
    must((read.full ?? 0) <= read.matches && (!read.rank || Object.values(read.rank).reduce((a, x) => a + x, 0) === read.matches), 'the matches read whole do not add up');
    must(Object.values(s.heroes).reduce((a, h) => a + (h.rk?.n ?? 0), 0) === 10 * (read.full ?? 0), 'the ranked games of all heroes are not ten per match read');
    const n = Object.values(s.norms?.ranked ?? {}).map((x) => x.all?.n ?? 0); must(n.reduce((a, b) => a + b, 0) <= 10 * (read.full ?? 0), 'what is normal counts more ranked games than were read');
    const f = Object.values(s.norms?.first ?? {}); must(f.reduce((a, x) => a + x.n, 0) <= 10 * read.matches && f.every((x) => x.at[0] <= x.at[1] && x.at[1] <= x.at[2] && x.l.reduce((a, y) => a + y[1], 0) <= x.n && x.l.every((y) => facts.items[y[0]] && y[1] >= MIN.item && y[2] <= y[3] && y[3] <= y[4])), 'the first expensive items do not add up');
  }
  for (const [k, f] of Object.entries(s.game?.first ?? {})) must(f[1] <= f[2] && f[2] <= f[3] && f[4] <= f[0], `${k}: objective does not add up`);
  return bad;
}

export function checkPrevious(p: Previous, facts: StaticData): string[] {
  const bad: string[] = [], must: Must = (ok, text) => { checks++; if (!ok) bad.push(text); };
  must(p.schema === 1 && p.patch !== p.fills, 'wrong schema or patch');
  must(facts.patch.startsWith(p.fills), `fills ${p.fills}, but the hero facts are from ${facts.patch}`);
  must(Object.values(p.heroes).reduce((a, h) => a + h.n, 0) === 10 * p.source.matches, 'games are not ten per match');
  if (p.ranked) {
    const all = Object.values(p.ranked.h), sum = (i: 0 | 1) => all.reduce((a, x) => a + x[i], 0);
    must(sum(0) === 10 * p.ranked.matches && sum(1) === 5 * p.ranked.matches, 'older ranked games are not ten per match'); must(all.every((x) => x[1] <= x[0]), 'more wins than games on the older patch');
    must(p.ranked.from <= p.ranked.to, 'older ranked dates are upside down');
  }
  for (const [id, h] of Object.entries(p.heroes)) {
    const hero = facts.heroes.find((x) => x.id === Number(id));
    if (!hero) { bad.push(`unknown hero ${id}`); continue; }
    proParts(hero, h, facts, must, true);
    must((h.pos ?? []).reduce((a, r) => a + r[1], 0) <= h.n && (h.items?.n ?? 0) <= h.n && (h.dmg?.n ?? 0) <= h.n, `${hero.name}: more games than played`);
    hero.tal.forEach((t, i) => must(h.chg.tal[10 + 5 * i] !== 'r' || t.every((x) => !h.tal?.[x.id]), `${hero.name}: a replaced talent has numbers`));
  }
  return bad;
}
