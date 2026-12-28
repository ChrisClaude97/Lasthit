/**
 * One ranked game of whoever uses the app, read out of OpenDota's record of it, and what the guide knows about its hero. Everything is worked out
 * on their device out of public matches: nothing of it goes to our server. What they do is compared with players of their own medal and nobody else's (src/me/match.ts).
 * What the guide says (items for that enemy, skill order, talents) is from matches of 7,000 MMR or more and pro ones, and the page says which is which.
 */
import { BIG, MIN } from './config';
import { STATS } from './creators';
import { power, viewOf, type Side } from './pick';
import { answers, howDied, position, type Fight } from './stats';
import type { Norm, Snapshot, StaticData, When } from './types';

/** Games in each block of the general summary. */
export const TEN = 10;
/** One ranked game of theirs. `dead`: the second of each death. `buy`: [item, second], in order. `foes`: [hero, position]. `how`: how each death came (howDied, src/stats.ts), or null if OpenDota does not say. `lh`: last hits at 20 and 30, null when the game ended before. `fights`: the team fights of the match, or null without that record. */
export interface Mine { m: number; t: number; d: number; h: number; pos: number; won: boolean; gpm: number; lh10: number | null; dead: number[]; buy: [string, number][]; ab: number[]; obs: number; sen: number; foes: [number, number][]; how: string | null; lh: [number | null, number | null]; fights: Clash[] | null }
/** A team fight of the match: second it starts and ends, deaths of their team, of the enemy, their own, and whether they did anything in it. */
export type Clash = [start: number, end: number, ours: number, theirs: number, mine: number, there: 0 | 1];

type RawPlayer = { account_id?: number | null; player_slot: number; hero_id: number; gold_per_min?: number | null; lane_role?: number | null; leaver_status?: number | null; lh_t?: number[] | null; deaths_log?: { time: number }[] | null; purchase_log?: { key: string; time: number }[] | null; ability_upgrades_arr?: number[] | null; obs_placed?: number | null; sen_placed?: number | null; item_uses?: Record<string, number> | null };
export interface RawMatch { match_id: number; start_time: number; duration: number; radiant_win: boolean; lobby_type: number; game_mode: number; players?: RawPlayer[]; teamfights?: Fight[] | null }
/** What it needs to know about the game itself. */
export type Facts = Pick<StaticData, 'heroes' | 'items' | 'purposes'>;
/** Why a game is not in the summary: OpenDota has not read it whole yet, or it is not one to compare (another mode, cut short, abandoned). */
export type Not = 'unread' | 'other';
const clash = (f: Fight, all: RawPlayer[], me: RawPlayer): Clash => {
  const own = me.player_slot < 128, fell = (mine: boolean) => all.reduce((a, p, i) => a + ((p.player_slot < 128 === own) === mine ? f.players[i]?.deaths ?? 0 : 0), 0), x = f.players[all.indexOf(me)];
  return [f.start, f.end, fell(true), fell(false), x?.deaths ?? 0, (x?.deaths ?? 0) + (x?.damage ?? 0) + (x?.healing ?? 0) > 0 ? 1 : 0];
};
export function readMine(m: RawMatch, account: number, facts: Facts): Mine | Not {
  const all = m.players ?? [], me = all.find((p) => p.account_id === account);
  if (!me || m.lobby_type !== 7 || m.game_mode !== 22 || m.duration < 900 || all.length !== 10 || (me.leaver_status ?? 0) > 1) return 'other';
  if (!me.purchase_log?.length || !me.deaths_log || !me.lh_t?.length) return 'unread';
  const side = (p: RawPlayer) => p.player_slot < 128, team = (r: boolean) => all.filter((p) => side(p) === r), pos = (p: RawPlayer) => { const t = team(side(p)).map((q) => ({ gpm: q.gold_per_min ?? 0, role: q.lane_role ?? null, q })); return position(t, t.find((x) => x.q === p)!); };
  const buy = new Map<string, number>(); for (const b of me.purchase_log) if (facts.items[b.key] && !buy.has(b.key)) buy.set(b.key, b.time);
  const died = me.deaths_log.map((x) => x.time), bkb = facts.purposes.immune[0];
  return { m: m.match_id, t: m.start_time, d: m.duration, h: me.hero_id, pos: pos(me), won: side(me) === m.radiant_win, gpm: me.gold_per_min ?? 0, lh10: me.lh_t[10] ?? null, dead: died, how: m.teamfights ? howDied(all.indexOf(me), died, buy.get(bkb), me.item_uses?.[bkb] ?? 0, m.teamfights) : null, lh: [me.lh_t[20] ?? null, me.lh_t[30] ?? null], fights: m.teamfights ? m.teamfights.map((f) => clash(f, all, me)) : null, buy: [...buy], ab: me.ability_upgrades_arr ?? [], obs: me.obs_placed ?? 0, sen: me.sen_placed ?? 0, foes: team(!side(me)).map((p) => [p.hero_id, pos(p)]) };
}

/** The normal numbers of a position, only from players with that medal. Without enough of them there are none: another medal never takes their place. */
export const normOf = (snap: Snapshot, pos: number, medal: number): Norm | undefined => { const own = snap.norms?.ranked?.[pos]?.[medal]; return own?.dead ? own : undefined; };
/** An item to save for: 2,000 gold or more, and neither a piece nor something that is spent. */
export const big = (k: string, items: Facts['items']) => items[k]?.c >= BIG && items[k].k !== 'c';
/** Their first expensive item in one game. `by`, who it is timed against, always of their medal: players of any hero in that position with the same item, or with any item. Immortals also have the hero itself, in the guide. `usual` is missing while there are not enough. */
export interface Key { id: string; at: number; by: 'hero' | 'item' | 'any' | 'none'; usual?: [number, number, number]; n: number }
export function keyOf(g: Mine, snap: Snapshot, facts: Facts, medal: number): Key | null {
  const it = g.buy.filter(([k]) => big(k, facts.items)).sort((x, y) => x[1] - y[1])[0], first = medal === 8 ? snap.norms?.first?.[g.pos] : snap.norms?.own?.[medal]?.[g.pos]; if (!it) return null;
  const [id, at] = it, find = (l?: [string, number, number, number, number][]) => l?.find((x) => x[0] === id), item = find(first?.l), own = medal === 8 ? find(snap.heroes[g.h]?.rk?.big?.[g.pos]?.l) : undefined, e = own ?? item;
  return { id, at, by: own ? 'hero' : item ? 'item' : first ? 'any' : 'none', n: e ? e[1] : first?.n ?? 0, ...(e ? { usual: [e[2], e[3], e[4]] } : first ? { usual: first.at } : {}) };
}
/** Something the enemies in that game asked for, and whether they bought it. `w`: from the hero's own games. `why`: the enemies with control that Black King Bar blocks, from Valve's data. */
export interface Fit { g: Mine; id: string; had: boolean; w?: When; why?: number[]; /** Of every hundred players of the hero, how many buy it. */ share?: number }
/** What the enemies of one game call for, only among items that players of this hero really buy. */
/** The games of the same hero in the same position, never of another one. */
const role = (snap: Snapshot, g: Mine, side: Side = 'ranked') => (g.pos ? viewOf(snap, g.h, side, g.pos) : null);
export function fitsOf(g: Mine, snap: Snapshot, facts: Facts): Fit[] {
  const has = new Map(g.buy), foes = g.foes.map((f) => f[0]), side = [0, 1].map((k) => foes.filter((f) => snap.kinds?.[k].includes(f)).length), here = (w: When[0]) => (typeof w === 'number' ? foes.includes(w) : w === 'magic' ? side[1] >= 3 : w === 'phys' ? side[0] >= 4 : false);
  const d = role(snap, g), pro = role(snap, g, 'pro'), v = d?.var && d.var.n >= MIN.variants ? d.var.items : null, told: Fit[] = (v?.l ?? []).flatMap((x) => { const w = (x.vs ?? []).filter((y) => power(y) > 0 && here(y[0])).sort((a, b) => power(b) - power(a))[0]; return w ? [{ g, id: x.id, had: has.has(x.id), w, share: x.k / v!.n }] : []; });
  const list = d?.items && d.items.n >= MIN.proGames ? d.items : pro?.items && pro.items.n >= MIN.proGames ? pro.items : null, team = foes.flatMap((id) => facts.heroes.find((h) => h.id === id) ?? []);
  // Black King Bar: only when three enemies or more have control that it blocks, and only on heroes that buy it more often than not.
  const who = [...new Set((answers(team).find((x) => x.purpose === 'immune')?.why ?? []).map((x) => x.h.id))], bkb = facts.purposes.immune[0], e = list?.list.find((x) => x[0] === bkb), share = e && list ? e[1] / list.n : 0;
  return who.length >= 3 && share >= 0.5 && !told.some((x) => x.id === bkb) ? [...told, { g, id: bkb, had: has.has(bkb), why: who, share }] : told;
}
/** Points in Q, W and E at level nine. `k`: how many of the `n` games of the guide do the same. `top`: the most usual. */
export interface Order { at: string; k: number; n: number; top: string; topK: number }
export function orderOf(g: Mine, snap: Snapshot, facts: Facts): Order | null {
  const o = role(snap, g)?.var?.order, hero = facts.heroes.find((h) => h.id === g.h), nine = g.ab.slice(0, 9); if (!o || !o.l.length || !hero || nine.length < 9 || !nine.every((a) => a === STATS || hero.ab.some((x) => x.id === a) || hero.tal.flat().some((x) => x.id === a))) return null;
  const at = hero.ab.slice(0, 3).map((a) => nine.filter((x) => x === a.id).length).join(''); return { at, k: o.l.find((x) => x.at === at)?.k ?? 0, n: o.n, top: o.l[0].at, topK: o.l[0].k };
}
export interface Took { id: number; level: number; k: number; n: number }
export function picksOf(g: Mine, snap: Snapshot, facts: Facts): Took[] {
  const hero = facts.heroes.find((h) => h.id === g.h), tal = role(snap, g)?.tal; if (!hero || !tal) return [];
  return hero.tal.flatMap((pair, i) => { const took = g.ab.find((a) => pair.some((x) => x.id === a)), n = pair.reduce((a, x) => a + (tal[x.id]?.[0] ?? 0), 0); return took && n >= MIN.talentTier ? [{ id: took, level: 10 + 5 * i, k: tal[took]?.[0] ?? 0, n }] : []; });
}
