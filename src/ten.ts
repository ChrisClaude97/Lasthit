/**
 * The last ten ranked games of whoever uses the app, next to what is normal in their position and medal. Everything is worked out
 * on their phone out of public matches: nothing of it goes to our server. What they do is compared with players of their own medal and nobody else's.
 * What the guide says (items for that enemy, skill order, talents) is from matches of 7,000 MMR or more and pro ones, and the page says which is which. Ten games are a trend, not the truth, and the page says so.
 */
import { BIG, MIN } from './config';
import { STATS } from './creators';
import { power } from './pick';
import { answers, fell, howDied, phaseOf, position, type Fell, type Fight } from './stats';
import type { HeroData, Norm, Snapshot, StaticData, When } from './types';

/** Games in one summary, and how many new ones bring the next. */
export const TEN = 10;
/** One ranked game of theirs. `dead`: the second of each death. `buy`: [item, second], in order. `foes`: [hero, position]. `how`: how each death came (howDied, src/stats.ts), or null if OpenDota does not say. Missing: read by an earlier LastHit, to be read again. */
export interface Mine { m: number; t: number; d: number; h: number; pos: number; won: boolean; gpm: number; lh10: number | null; dead: number[]; buy: [string, number][]; ab: number[]; obs: number; sen: number; foes: [number, number][]; how?: string | null }

type RawPlayer = { account_id?: number | null; player_slot: number; hero_id: number; gold_per_min?: number | null; lane_role?: number | null; leaver_status?: number | null; lh_t?: number[] | null; deaths_log?: { time: number }[] | null; purchase_log?: { key: string; time: number }[] | null; ability_upgrades_arr?: number[] | null; obs_placed?: number | null; sen_placed?: number | null; item_uses?: Record<string, number> | null };
export interface RawMatch { match_id: number; start_time: number; duration: number; radiant_win: boolean; lobby_type: number; game_mode: number; players?: RawPlayer[]; teamfights?: Fight[] | null }
/** Why a game is not in the summary: OpenDota has not read it whole yet, or it is not one to compare (another mode, cut short, abandoned). */
/** What it needs to know about the game itself. */
export type Facts = Pick<StaticData, 'heroes' | 'items' | 'purposes'>;
export type Not = 'unread' | 'other';
export function readMine(m: RawMatch, account: number, facts: Facts): Mine | Not {
  const all = m.players ?? [], me = all.find((p) => p.account_id === account);
  if (!me || m.lobby_type !== 7 || m.game_mode !== 22 || m.duration < 900 || all.length !== 10 || (me.leaver_status ?? 0) > 1) return 'other';
  if (!me.purchase_log?.length || !me.deaths_log || !me.lh_t?.length) return 'unread';
  const side = (p: RawPlayer) => p.player_slot < 128, team = (r: boolean) => all.filter((p) => side(p) === r), pos = (p: RawPlayer) => { const t = team(side(p)).map((q) => ({ gpm: q.gold_per_min ?? 0, role: q.lane_role ?? null, q })); return position(t, t.find((x) => x.q === p)!); };
  const buy = new Map<string, number>(); for (const b of me.purchase_log) if (facts.items[b.key] && !buy.has(b.key)) buy.set(b.key, b.time);
  const died = me.deaths_log.map((x) => x.time), bkb = facts.purposes.immune[0];
  return { m: m.match_id, t: m.start_time, d: m.duration, h: me.hero_id, pos: pos(me), won: side(me) === m.radiant_win, gpm: me.gold_per_min ?? 0, lh10: me.lh_t[10] ?? null, dead: died, how: m.teamfights ? howDied(all.indexOf(me), died, buy.get(bkb), me.item_uses?.[bkb] ?? 0, m.teamfights) : null, buy: [...buy], ab: me.ability_upgrades_arr ?? [], obs: me.obs_placed ?? 0, sen: me.sen_placed ?? 0, foes: team(!side(me)).map((p) => [p.hero_id, pos(p)]) };
}

const sum = (v: number[]) => v.reduce((a, b) => a + b, 0), mid = (v: number[]) => { const a = [...v].sort((x, y) => x - y), i = (a.length - 1) / 2; return (a[Math.floor(i)] + a[Math.ceil(i)]) / 2; };
/** How far from normal one game is. Half of the players are between -0.67 and 0.67. */
const far = (x: number, [a, b, c]: [number, number, number]) => (c > a ? ((x - b) * 1.349) / (c - a) : 0);
export interface Row { pos: number; n: number; lh10: number; gpm: number; norm?: Norm; pro?: Norm }
/** Their first expensive item in one game. `by`, who it is timed against, always of their medal: players of any hero in that position with the same item, or with any item. Immortals also have the hero itself, in the guide. `usual` is missing while there are not enough. `guide` and `pro`: the median of that hero with that item in the matches of 7,000 MMR or more, and how many they are, and in the pro ones. */
export interface Key { g: Mine; id: string; at: number; by: 'hero' | 'item' | 'any' | 'none'; usual?: [number, number, number]; n: number; guide?: [number, number]; pro?: number }
/** Something the enemies in that game asked for, and whether they bought it. `w`: from the hero's own games. `why`: the enemies with control that Black King Bar blocks, from Valve's data. */
export interface Fit { g: Mine; id: string; had: boolean; w?: When; why?: number[]; /** Of every hundred players of the hero, how many buy it. */ share?: number }
export interface Order { g: Mine; at: string; k: number; n: number; top: string; topK: number }
export interface Took { g: Mine; id: number; level: number; k: number; n: number }
export type Tip = { z: number } & ({ k: 'dead'; ph: number; mine: number; norm: number } | { k: 'bkb'; no: number; had: number; norm: number } | { k: 'lh' | 'gpm'; pos: number; mine: number; norm: number; low: number; n: number } | { k: 'late'; by: number; rows: Key[]; n: number } | { k: 'fit'; rows: Fit[]; n: number } | { k: 'order'; o: Order } | { k: 'wards'; mine: number; norm: number; pos: number });
/** Why they died, as far as OpenDota's record goes. `ph`: each stretch. `all`: the whole game. `n`: games it is known for. `norm`: of every hundred deaths with Black King Bar bought, the ones without using it, among players of their positions, and out of how many. */
export interface Why { ph: [Fell, Fell, Fell]; all: Fell; n: number; norm: { p: number; n: number } | null }
/** Their hero with the worst result, not the one they play most. `gpm`: their median, and the normal one in the position they played it. `dead`: deaths a game with it, and with the others. `same`: others with the very same result. `next`: with only one game of it, the worst one with more. */
export interface Weak { h: number; n: number; won: number; pos: number; gpm: [number, number | null]; dead: [number, number]; same: number[]; next: { h: number; n: number; won: number } | null }
export interface Ten { games: Mine[]; won: number; rows: Row[]; why: Why | null; weak: Weak | null; dead: { mine: number[]; norm: number[] | null; /** How clear the gap of each stretch is: from SURE up they die more than normal, from -SURE down less. */ z: number[]; pro: number | null; n: number; /** Deaths a game in the ones they won and in the ones they lost. */ won: number | null; lost: number | null }; keys: Key[]; fits: Fit[]; orders: Order[]; picks: Took[]; wards: { pos: number; n: number; mine: number[]; norm: number[]; /** Fewer than normal, and not by chance. */ few: boolean[] }[]; tips: Tip[]; good: Tip | null }

/** The normal numbers of a position, only from players with that medal. Without enough of them there are none: another medal never takes their place. */
export const normOf = (snap: Snapshot, pos: number, medal: number): Norm | undefined => { const own = snap.norms?.ranked?.[pos]?.[medal]; return own?.dead ? own : undefined; };
function whyOf(games: Mine[], rows: Row[]): Why | null {
  const l = games.flatMap((g) => (g.how ? [{ g, f: fell(g.how, g.dead) }] : [])); if (!l.length) return null;
  const add = (v: Fell[]): Fell => v.reduce((a, x) => ({ n: a.n + x.n, out: a.out + x.out, had: a.had + x.had, no: a.no + x.no, used: a.used + x.used }), { n: 0, out: 0, had: 0, no: 0, used: 0 });
  const ph = [0, 1, 2].map((i) => add(l.map((x) => x.f[i]))) as Why['ph'], had = l.map((x) => ({ k: add(x.f).had, r: rows.find((r) => r.pos === x.g.pos) })).filter((x) => x.k), use = [...new Set(had.map((x) => x.r))], all = add(ph);
  return { ph, all, n: l.length, norm: use.length && use.every((r) => r?.norm?.bkb) ? { p: sum(had.map((x) => x.k * x.r!.norm!.bkb![1])) / all.had, n: sum(use.map((r) => r!.norm!.bkb![0])) } : null };
}
function weakOf(games: Mine[], rows: Row[]): Weak | null {
  const by = new Map<number, Mine[]>(); for (const g of games) by.set(g.h, [...(by.get(g.h) ?? []), g]); if (by.size < 2) return null;
  const normal = (g: Mine) => rows.find((r) => r.pos === g.pos)?.norm, short = (l: Mine[]) => { const v = l.flatMap((g) => { const n = normal(g); return n ? [far(g.gpm, n.gpm)] : []; }); return v.length ? sum(v) / v.length : 0; };
  // The fewest wins of every game with it. Among equals the one with more defeats, and then the one furthest below the normal gold.
  const list = [...by].map(([h, l]) => ({ h, l, n: l.length, won: l.filter((g) => g.won).length, z: short(l) })).sort((a, b) => a.won / a.n - b.won / b.n || b.n - b.won - (a.n - a.won) || a.z - b.z), x = list[0]; if (x.won === x.n) return null;
  const rest = games.filter((g) => g.h !== x.h), falls = (l: Mine[]) => sum(l.map((g) => g.dead.length)) / l.length, last = x.l[0], more = x.n === 1 ? list.find((y) => y.n > 1 && y.won < y.n) : undefined, one = new Set(x.l.map((g) => g.pos)).size === 1;
  return { h: x.h, n: x.n, won: x.won, pos: one ? last.pos : 0, gpm: [Math.round(mid(x.l.map((g) => g.gpm))), one ? normal(last)?.gpm[1] ?? null : null], dead: [falls(x.l), falls(rest)], same: list.slice(1).filter((y) => y.won === x.won && y.n === x.n).map((y) => y.h), next: more ? { h: more.h, n: more.n, won: more.won } : null };
}
/** What the enemies of one game call for, only among items that players of this hero really buy. */
function fitsOf(g: Mine, d: HeroData | undefined, snap: Snapshot, facts: Facts): Fit[] {
  const has = new Map(g.buy), foes = g.foes.map((f) => f[0]), side = [0, 1].map((k) => foes.filter((f) => snap.kinds?.[k].includes(f)).length), here = (w: When[0]) => (typeof w === 'number' ? foes.includes(w) : w === 'magic' ? side[1] >= 3 : w === 'phys' ? side[0] >= 4 : false);
  const v = d?.var && d.var.n >= MIN.variants ? d.var.items : null, told: Fit[] = (v?.l ?? []).flatMap((x) => { const w = (x.vs ?? []).filter((y) => power(y) > 0 && here(y[0])).sort((a, b) => power(b) - power(a))[0]; return w ? [{ g, id: x.id, had: has.has(x.id), w, share: x.k / v!.n }] : []; });
  const list = d?.rk?.items && d.rk.items.n >= MIN.proGames ? d.rk.items : d?.items && d.items.n >= MIN.proGames ? d.items : null, team = foes.flatMap((id) => facts.heroes.find((h) => h.id === id) ?? []);
  // Black King Bar: only when three enemies or more have control that it blocks, and only on heroes that buy it more often than not.
  const who = [...new Set((answers(team).find((x) => x.purpose === 'immune')?.why ?? []).map((x) => x.h.id))], bkb = facts.purposes.immune[0], e = list?.list.find((x) => x[0] === bkb), share = e && list ? e[1] / list.n : 0;
  return who.length >= 3 && share >= 0.5 && !told.some((x) => x.id === bkb) ? [...told, { g, id: bkb, had: has.has(bkb), why: who, share }] : told;
}
export function ten(list: Mine[], snap: Snapshot, facts: Facts, medal: number): Ten | null {
  const games = [...list].sort((a, b) => b.t - a.t).slice(0, TEN); if (!games.length) return null;
  const data = (g: Mine) => snap.heroes[g.h], at = new Map<number, Mine[]>(); for (const g of games) if (g.pos) at.set(g.pos, [...(at.get(g.pos) ?? []), g]);
  const rows = [...at].sort((a, b) => b[1].length - a[1].length).map(([pos, l]): Row => ({ pos, n: l.length, lh10: Math.round(mid(l.flatMap((g) => g.lh10 ?? []))), gpm: Math.round(mid(l.map((g) => g.gpm))), norm: normOf(snap, pos, medal), pro: snap.norms?.pro[pos] }));
  const norm = (g: Mine) => rows.find((r) => r.pos === g.pos)?.norm, tips: Tip[] = [], known = games.filter((g) => norm(g)?.dead), root = Math.sqrt;

  const mine = [0, 1, 2].map((ph) => sum(games.map((g) => g.dead.filter((s) => phaseOf(s) === ph).length)) / games.length), usual = known.length === games.length ? [0, 1, 2].map((ph) => sum(known.map((g) => norm(g)!.dead![ph + 1])) / known.length) : null, falls = games.flatMap((g) => snap.norms?.pro[g.pos]?.falls ?? []);
  const far3 = mine.map((x, ph) => (usual && usual[ph] > 0 ? ((x - usual[ph]) * root(games.length)) / root(usual[ph]) : 0)); if (usual) usual.forEach((u, ph) => { if (u > 0) tips.push({ k: 'dead', ph, mine: mine[ph], norm: u, z: far3[ph] }); });
  const why = whyOf(games, rows); if (why?.norm && why.all.had >= 5) { const { no, had } = why.all, p = why.norm.p / 100; if (p > 0 && p < 1) tips.push({ k: 'bkb', no, had, norm: why.norm.p, z: (no - had * p) / root(had * p * (1 - p)) }); }
  for (const r of rows) if (r.norm) {
    const l = at.get(r.pos)!, lh = l.flatMap((g) => g.lh10 ?? []), z = (v: number[], q: [number, number, number]) => (-sum(v.map((x) => far(x, q))) / v.length) * root(v.length), low = (v: number[], x: number) => v.filter((y) => y < x).length;
    if (r.pos < 4 && lh.length) tips.push({ k: 'lh', pos: r.pos, mine: r.lh10, norm: r.norm.lh10[1], low: low(lh, r.norm.lh10[1]), n: lh.length, z: z(lh, r.norm.lh10) });
    if (r.pos < 4) tips.push({ k: 'gpm', pos: r.pos, mine: r.gpm, norm: r.norm.gpm[1], low: low(l.map((g) => g.gpm), r.norm.gpm[1]), n: l.length, z: z(l.map((g) => g.gpm), r.norm.gpm) });
    if (r.pos > 3) { const x = sum(l.map((g) => g.obs + g.sen)) / l.length, u = sum(r.norm.wards); if (u > 0) tips.push({ k: 'wards', pos: r.pos, mine: x, norm: u, z: ((u - x) * root(l.length)) / root(u) }); }
  }
  /** The first expensive item of each game, next to the closest group of their medal with enough games. */
  const keys = games.flatMap((g): Key[] => {
    const it = [...g.buy].filter(([k]) => facts.items[k]?.c >= BIG && facts.items[k].k !== 'c').sort((x, y) => x[1] - y[1])[0], first = medal === 8 ? snap.norms?.first?.[g.pos] : snap.norms?.own?.[medal]?.[g.pos]; if (!it) return [];
    const [id, at] = it, find = (l?: [string, number, number, number, number][]) => l?.find((x) => x[0] === id), high = find(data(g)?.rk?.big?.[g.pos]?.l), item = find(first?.l), best = find(data(g)?.big?.[g.pos]?.l), own = medal === 8 ? high : undefined;
    const e = own ?? item, key: Key = { g, id, at, by: own ? 'hero' : item ? 'item' : first ? 'any' : 'none', n: e ? e[1] : first?.n ?? 0, ...(e ? { usual: [e[2], e[3], e[4]] } : first ? { usual: first.at } : {}), ...(high && !own ? { guide: [high[3], high[1]] } : {}), ...(best ? { pro: best[3] } : {}) };
    return key.usual || key.guide || key.pro ? [key] : [];
  });
  // Another item is a reference, not a reason to say that they are late.
  const same = keys.flatMap((x) => (x.usual && x.by !== 'any' ? [{ x, at: x.at, usual: x.usual }] : [])), slow = same.filter((y) => y.at > y.usual[1]).map((y) => y.x); if (same.length >= 3) tips.push({ k: 'late', by: mid(same.map((y) => y.at - y.usual[1])), rows: slow, n: same.length, z: (sum(same.map((y) => far(y.at, y.usual))) / same.length) * root(same.length) });
  const fits = games.flatMap((g) => fitsOf(g, data(g), snap, facts)), missed = fits.filter((x) => !x.had);
  if (missed.length) tips.push({ k: 'fit', rows: missed, n: fits.length, z: (missed.length - sum(fits.map((x) => 1 - (x.w ? x.w[2] / x.w[1] : x.share ?? 0)))) / root(Math.max(1, sum(fits.map((x) => { const p = x.w ? x.w[2] / x.w[1] : x.share ?? 0; return p * (1 - p); })))) });
  const orders = games.flatMap((g): Order[] => {
    const o = data(g)?.var?.order, hero = facts.heroes.find((h) => h.id === g.h), nine = g.ab.slice(0, 9); if (!o || !o.l.length || !hero || nine.length < 9 || !nine.every((a) => a === STATS || hero.ab.some((x) => x.id === a) || hero.tal.flat().some((x) => x.id === a))) return [];
    const mineAt = hero.ab.slice(0, 3).map((a) => nine.filter((x) => x === a.id).length).join(''); return [{ g, at: mineAt, k: o.l.find((x) => x.at === mineAt)?.k ?? 0, n: o.n, top: o.l[0].at, topK: o.l[0].k }];
  });
  // The orders of a hero come from all its positions together, so it is only told in one it is often played in.
  const usualPos = (g: Mine) => { const p = data(g)?.rk?.pos ?? [], n = sum(p.map((r) => r[1])); return n > 0 && (p.find((r) => r[0] === g.pos)?.[1] ?? 0) / n >= 0.4; };
  const odd = orders.filter((o) => o.at !== o.top && usualPos(o.g) && (o.k === 0 || (o.k / o.n < 0.1 && o.topK / o.n >= 0.4))).sort((a, b) => a.k / a.n - b.k / b.n)[0]; if (odd) tips.push({ k: 'order', o: odd, z: 1 });
  const picks = games.flatMap((g): Took[] => {
    const hero = facts.heroes.find((h) => h.id === g.h), tal = data(g)?.rk?.tal; if (!hero || !tal) return [];
    return hero.tal.flatMap((pair, i) => { const took = g.ab.find((a) => pair.some((x) => x.id === a)), n = sum(pair.map((x) => tal[x.id]?.[0] ?? 0)); return took && n >= MIN.talentTier ? [{ g, id: took, level: 10 + 5 * i, k: tal[took]?.[0] ?? 0, n }] : []; });
  });
  const wards = rows.filter((r) => r.pos > 3 && r.norm).map((r) => { const l = at.get(r.pos)!; return { pos: r.pos, n: l.length, mine: [sum(l.map((g) => g.obs)) / l.length, sum(l.map((g) => g.sen)) / l.length], norm: r.norm!.wards, few: [(g: Mine) => g.obs, (g: Mine) => g.sen].map((of, i) => { const u = r.norm!.wards[i]; return u > 0 && ((u - sum(l.map(of)) / l.length) * root(l.length)) / root(u) >= SURE; }) }; });
  const falling = (won: boolean) => { const l = games.filter((g) => g.won === won); return l.length ? sum(l.map((g) => g.dead.length)) / l.length : null; };
  const sorted = [...tips].sort((a, b) => b.z - a.z), sure = sorted.filter((x) => x.z >= SURE), best = sorted[sorted.length - 1];
  return { games, won: games.filter((g) => g.won).length, rows, dead: { mine, norm: usual, z: far3, pro: falls.length === games.length ? sum(falls) / falls.length : null, n: games.length, won: falling(true), lost: falling(false) }, why, weak: weakOf(games, rows), keys, fits, orders, picks, wards,
    tips: (sure.length >= 2 ? sure : sorted.filter((x) => x.z > 0)).slice(0, sure.length >= 2 ? 3 : 2), good: best && best.z <= -SURE ? best : null };
}
/** From here on chance alone seldom explains the gap. Below it the page says it may be chance. */
export const SURE = 1.3;
