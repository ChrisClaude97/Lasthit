/**
 * Ranked matches that OpenDota has read whole: every purchase, every skill point, gold by the minute. What a hero's page says of
 * ranked matches is made of the ones of 7,000 MMR or more (pipeline/high.ts). The ones with the heroes we know least about are read first.
 * A few of every other medal are read too, only to say what is normal at each one in the personal summary. They never touch the guide.
 * Nothing about the people who played is kept: no names, no account numbers.
 */
import { gunzipSync, gzipSync } from 'node:zlib';
import type { StaticData } from '../src/types';
import { position, howDied, type Fight } from '../src/stats';
import { DEEP } from '../src/config';
import type { Row } from './aggregate';
import type { ProPlayer } from './fetch';
import { keyed, left, page, sql } from './opendota';
import { disk } from './static';

/** Lane role, gold and experience a minute; gold and last hits at MARKS; denies at 5 and 10, experience at 10; gold by its reason; camps stacked,
 * neutral creeps, damage to towers, towers, Roshans, share of the fights, wards of each kind; damage by its source; "second:x:y,..." of the wards;
 * the second of each death; the player's own medal, 1 to 8, 0 unknown; how each death came (howDied, src/stats.ts). The matches read before the evening of
 * December 23 have no deaths or medal, and the ones before the 24th don't say how they came. */
export type More = [role: number | null, gpm: number | null, xpm: number | null, gold: N[], lh: N[], dn: N[], xp: N, why: Record<string, number>, stacks: N, neutrals: number, td: N, tk: N, rk: N, tp: N, obs: N, sen: N, dmg: Record<string, number>, wards: string, dead?: string, medal?: number, how?: string];
type N = number | null;
export const MARKS = [5, 10, 15, 20, 25, 30];
/** [hero, position, lane, "ability,ability,...", "item:second,...", damage to heroes: physical, magical, pure, the rest]. The matches of the first day, December 23, came without the rest. */
export type Played = [number, number, number, string, string, number, number, number, More?];
/** [match, start, seconds, Radiant won, average rank, ten players: five Radiant, five Dire] */
export type Parsed = [number, number, number, 0 | 1, number, Played[]];
/** A ranked match OpenDota has read whole and we haven't yet: [match, start, average rank, ten heroes]. */
export type Waiting = [number, number, number, number[]];
/** `seen`: the stretches of match numbers already looked through, newest first. */
export interface Reach {
  patch: string; since: number; seen: [number, number][]; n: number; /** Asked for and left out: abandoned, cut short, without purchases. */ out: number;
  /** Requests made on this day (UTC), and how many of them went into looking. */ day: string; asked: number; looked?: number; /** Requests that went into looking for matches of 7,000 MMR or more on this day. */ sought?: number;
  /** Matches that count and have everything in them, of each hero. */ have?: Record<string, number>;
  /** Matches of 7,000 MMR or more that were asked for and left out, so nobody asks again. */ bad?: number[];
  /** Requests made with the key this month (UTC). */ month?: string; spent?: number;
}

const RANKED = 7, ALL_PICK = 22, SHORT = 900, PAGES = 3, /** Matches asked for at the same time. They still start one by one. */ atOnce = () => (keyed() ? 24 : 4), /** Failed answers before it stops. */ patience = () => (keyed() ? 40 : 1), batch = () => (keyed() ? 480 : 60), SKIP = /^(recipe_|tpscroll$)/;
/** Calls left alone for the daily job itself. */
export const RESERVE = 250;
/** Requests a day for looking which matches there are. The rest read them. Tried out with real ones: with fewer the rare heroes run out, with more there is too little left to read. */
export const LOOK = 300;
/** The games of each hero this goes for. A match where every hero has them isn't read. */
export const GOAL = DEEP;
/** Candidates kept for the next day. */
const KEEP = 25_000;

type Raw = { match_id: number; start_time: number; duration: number; radiant_win: boolean; lobby_type: number; game_mode: number; players?: RawPlayer[]; teamfights?: Fight[] | null };
type RawPlayer = { account_id?: number | null; player_slot: number; hero_id: number; lane?: number; lane_role?: number; gold_per_min?: number; leaver_status?: number; ability_upgrades_arr?: number[] | null; purchase_log?: { key: string; time: number }[] | null; damage_inflictor?: Record<string, number> | null } & Partial<Extra>;
interface Extra { xp_per_min: number; gold_t: number[] | null; lh_t: number[] | null; dn_t: number[] | null; xp_t: number[] | null; gold_reasons: Record<string, number> | null; camps_stacked: number | null; killed: Record<string, number> | null; tower_damage: number | null; towers_killed: number | null; roshans_killed: number | null; teamfight_participation: number | null; obs_placed: number | null; sen_placed: number | null; obs_log: { time: number; x: number; y: number }[] | null; deaths_log: { time: number }[] | null; rank_tier: number | null; item_uses: Record<string, number> | null }

/** Damage type of every skill by its code. Attacks are physical. Items and unknown skills are left out. */
export function damageTypes(facts: StaticData) {
  const out = new Map<string, number>([['null', 0]]);
  for (const h of facts.heroes) for (const a of [...h.ab, ...(h.more ?? [])]) if (a.dt) out.set(a.code, a.dt === 'Physical' ? 0 : a.dt === 'Magical' ? 1 : 2);
  return out;
}
const at = (v: number[] | null | undefined, m: number[]) => m.map((i) => v?.[i] ?? null);
const how = (p: RawPlayer, i: number, fights: Fight[]) => howDied(i, p.deaths_log!.map((d) => d.time), p.purchase_log?.find((b) => b.key === 'black_king_bar')?.time, p.item_uses?.black_king_bar ?? 0, fights);
const more = (p: RawPlayer, i: number, fights?: Fight[] | null) => [p.lane_role ?? null, p.gold_per_min ?? null, p.xp_per_min ?? null, at(p.gold_t, MARKS), at(p.lh_t, MARKS), at(p.dn_t, [5, 10]), p.xp_t?.[10] ?? null, p.gold_reasons ?? {}, p.camps_stacked ?? null,
  Object.entries(p.killed ?? {}).reduce((a, [k, v]) => a + (k.startsWith('npc_dota_neutral_') ? v : 0), 0), p.tower_damage ?? null, p.towers_killed ?? null, p.roshans_killed ?? null, p.teamfight_participation == null ? null : Math.round(p.teamfight_participation * 1000) / 1000, p.obs_placed ?? null, p.sen_placed ?? null,
  p.damage_inflictor ?? {}, (p.obs_log ?? []).map((w) => `${w.time}:${Math.round(w.x * 10) / 10}:${Math.round(w.y * 10) / 10}`).join(','), ...(p.deaths_log ? [p.deaths_log.map((d) => d.time).join(','), Math.floor((p.rank_tier ?? 0) / 10), ...(fights ? [how(p, i, fights)] : [])] as [string, number, string?] : [])] as More;
/** What the guide needs from one match, or null if it can't be used. */
export function slim(m: Raw, rank: number, types: Map<string, number>): Parsed | null {
  const all = m.players ?? [];
  if (m.lobby_type !== RANKED || m.game_mode !== ALL_PICK || m.duration < SHORT || all.length !== 10 || all.some((p) => !p.hero_id || !p.purchase_log?.length || !p.ability_upgrades_arr?.length || (p.leaver_status ?? 0) > 1)) return null;
  const team = (r: boolean) => all.filter((p) => p.player_slot < 128 === r), sides = [team(true), team(false)]; if (sides.some((t) => t.length !== 5)) return null;
  return [m.match_id, m.start_time, m.duration, m.radiant_win ? 1 : 0, rank, sides.flatMap((t) => {
    const like = t.map((p) => ({ gpm: p.gold_per_min ?? 0, role: p.lane_role ?? null }) as ProPlayer);
    return t.map((p, i): Played => {
      const first = new Map<string, number>(), dmg = [0, 0, 0];
      for (const b of p.purchase_log!) if (!SKIP.test(b.key)) first.set(b.key, Math.min(first.get(b.key) ?? Infinity, b.time));
      for (const [k, v] of Object.entries(p.damage_inflictor ?? {})) { const x = types.get(k); if (x !== undefined) dmg[x] += v; }
      return [p.hero_id, position(like, like[i]), p.lane ?? 0, p.ability_upgrades_arr!.join(','), [...first].map(([k, t]) => `${k}:${t}`).join(','), dmg[0], dmg[1], dmg[2], more(p, all.indexOf(p), m.teamfights)];
    });
  })];
}
/**
 * False when somebody has spent more by minute 5 than a normal game gives: Desolator at minute 2, for one. Of the first 1,575 matches 54 were like
 * that, 23 of them by Clockwerk, most of them over by minute 17. What they buy and when they win is no guide for anybody, so they count nowhere.
 * Whole matches are far on one side or the other: in the rest nobody reached 3,000, and in these somebody passed 4,500.
 */
const TOO_RICH = 3600; let prices: Record<string, { cost?: number | null; components?: string[] | null }> | null = null;
export const fair = (m: Parsed) => { const all = (prices ??= disk('items') as NonNullable<typeof prices>); return m[5].every((p) => p[4].split(',').reduce((a, x) => { const [k, t] = x.split(':'), i = all[k]; return i && !i.components?.length && Number(t) <= 300 ? a + (i.cost ?? 0) : a; }, 0) < TOO_RICH); };
export const whole = (m: Parsed) => m[5].every((p) => p[8]);
/** The ten players of a match, in the shape the pro matches have. Minutes between two marks stay empty. */
export function players([m, , , rw, , ten]: Parsed): Row[] {
  const line = (v: N[], marks: number[]) => { const o: number[] = []; marks.forEach((k, i) => { if (v[i] != null) o[k] = v[i]!; }); return o; };
  return ten.flatMap(([h, pos, lane, ab, buy, , , , x], i) => {
    if (!x) return []; const [role, gpm, xpm, g, lh, dn, xp, gr, stacks, neutrals, td, tk, rk, tp, obs, sen, dmg, wards, dead, medal, how] = x;
    return [{ m, s: i < 5 ? i : 123 + i, h, lane: lane || null, role, gpm, xpm, nw: null, g: line(g, MARKS), lh: line(lh, MARKS), dn: line(dn, [5, 10]), xp: line([xp], [10]), gr, stacks, neutrals, td, tk, rk, tp, obs, sen, dmg, ab: ab.split(',').map(Number), buy, wards, won: i < 5 === !!rw, pos, ...(dead === undefined ? {} : { dead: dead ? dead.split(',').map(Number) : [], medal, ...(how === undefined ? {} : { how }) }) }];
  });
}
export const pack = (list: unknown[][]) => gzipSync(list.map((m) => JSON.stringify(m)).join('\n'), { level: 9 });
export const unpack = <T = Parsed>(b: Buffer): T[] => gunzipSync(b).toString().split('\n').filter(Boolean).map((x) => JSON.parse(x));

/** Puts a new stretch in its place and joins the ones that touch. */
export function reached(seen: [number, number][], hi: number, lo: number): [number, number][] {
  const out: [number, number][] = [];
  for (const [a, b] of [...seen, [hi, lo] as [number, number]].sort((x, y) => y[0] - x[0])) { const z = out[out.length - 1]; if (z && a >= z[1] - 1) z[1] = Math.min(z[1], b); else out.push([a, b]); }
  return out;
}
type Api = { page: typeof page; sql: typeof sql; left: () => number };
const LIVE: Api = { page, sql, left: () => left };
/**
 * Which ranked matches OpenDota has read whole, from the newest back, jumping over what was already looked through, until `budget`
 * requests are used up or the patch starts. A failed answer throws: what came before it is already in `wait` and in `reach`.
 */
export async function look(reach: Reach, wait: Waiting[], budget: number, api = LIVE) {
  let used = 0, below = Infinity, got = 0; const room = () => used < budget && api.left() > RESERVE;
  const spend = () => { used++; reach.asked++; reach.looked = (reach.looked ?? 0) + 1; };
  while (room()) {
    const ids: number[] = [], top = below; let end = false;
    for (let i = 0; i < PAGES && room(); i++) {
      const hole = reach.seen.find(([a, b]) => below <= a + 1 && below > b); if (hole) { if (ids.length) break; below = hole[1]; }
      spend(); const list = (await api.page<{ match_id: number }[]>(`/parsedMatches${below < Infinity ? `?less_than_match_id=${below}` : ''}`)).map((x) => Number(x.match_id)).filter((x) => x < below);
      if (!list.length) { end = true; break; }
      const stop = reach.seen.find(([a]) => a < below && a >= Math.min(...list)), part = stop ? list.filter((x) => x > stop[0]) : list;
      ids.push(...part); below = stop ? stop[0] + 1 : Math.min(...list); if (stop) break;
    }
    if (ids.length) {
      spend(); const rows = await api.sql<{ m: string; r: number | null; t: number; a: number[]; b: number[] }>(`select match_id m, avg_rank_tier r, start_time t, radiant_team a, dire_team b from public_matches where match_id in (${ids.join(',')}) and lobby_type = ${RANKED} and game_mode = ${ALL_PICK} and duration >= ${SHORT} order by match_id desc`);
      const now = rows.filter((x) => Number(x.t) >= reach.since); if (now.length < rows.length) end = true;
      for (const x of now) wait.push([Number(x.m), Number(x.t), Math.round(Number(x.r ?? 0) * 100) / 100, [...x.a, ...x.b].map(Number)]);
      got += now.length; const high = top < Infinity ? top - 1 : Math.max(...ids); if (below <= high) reach.seen = reached(reach.seen, high, below);
    }
    if (end) break;
  }
  return { got, used };
}
/** The next matches to read: each time the ones whose ten heroes need it most. A hero far from the goal weighs much more than several that are close. */
export function choose(wait: Waiting[], have: Record<string, number>, n: number, heroes: number[], goal = GOAL): Waiting[] {
  const count = new Map(heroes.map((h) => [h, have[h] ?? 0])), weight = (h: number) => Math.max(0, (goal - (count.get(h) ?? goal)) / goal) ** 3; let left = [...wait].sort((a, b) => b[0] - a[0]); const out: Waiting[] = [];
  while (out.length < n && left.length) {
    const need = new Map(heroes.map((h) => [h, weight(h)])), scored = left.map((m, i) => [m[3].reduce((a, h) => a + (need.get(h) ?? 0), 0), i]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]); if (!scored.length) break;
    // With many waiting, a few hundred at once: counting again after each one would take hours.
    const take = new Set(scored.slice(0, Math.min(n - out.length, Math.max(1, Math.min(200, Math.floor(left.length / 100))))).map((x) => x[1])); for (const i of take) { out.push(left[i]); for (const h of left[i][3]) if (count.has(h)) count.set(h, count.get(h)! + 1); } left = left.filter((_, i) => !take.has(i));
  }
  return out;
}
/**
 * Reads matches of `wait` whole, the most needed first, until `budget` requests are used up. `save` gets each batch as it comes,
 * so a job that stops half way loses nothing. A match that could not be asked for stays in `wait`.
 */
export async function collect(reach: Reach, wait: Waiting[], facts: StaticData, budget: number, save: (list: Parsed[], wait: Waiting[]) => void, api = LIVE, end = Infinity, met?: (people: number[]) => void) {
  const types = damageTypes(facts), have = (reach.have ??= {}), todo = choose(wait, have, budget, facts.heroes.map((h) => h.id)); let used = 0, got = 0, fails = 0, fail: unknown = null, out: Parsed[] = []; const AT_ONCE = atOnce(), done = new Set<number>();
  const keep = () => { if (!done.size) return; const rest = wait.filter((x) => !done.has(x[0])); wait.splice(0, wait.length, ...rest); done.clear(); save(out, wait); out = []; };
  for (let i = 0; i < todo.length && !fail && used < budget && api.left() > RESERVE && Date.now() < end; i += AT_ONCE) {
    const part = todo.slice(i, Math.min(i + AT_ONCE, i + budget - used)); used += part.length; reach.asked += part.length;
    const read = await Promise.all(part.map((x) => api.page<Raw>(`/matches/${x[0]}`).then((m) => { met?.((m.players ?? []).map((p) => p.account_id ?? 0).filter(Boolean)); return slim(m, x[2], types) ?? 'no' as const; }, (e) => (/HTTP 404/.test(String(e)) ? 'no' as const : { e }))));
    read.forEach((m, k) => {
      if (m !== 'no' && 'e' in m) { if (++fails >= patience()) fail ??= m.e; return; }
      done.add(part[k][0]); if (m === 'no') { reach.out++; reach.bad?.push(part[k][0]); return; }
      out.push(m); got++; reach.n++; if (fair(m)) for (const p of m[5]) have[p[0]] = (have[p[0]] ?? 0) + 1;
    });
    if (done.size >= batch()) keep();
  }
  keep(); if (fail) throw fail; return { got, used };
}
/** Matches that people let count, by their numbers. They are read like any other, and nothing here says who gave them. `known`: the ones already in the pile. */
export async function given(list: number[], known: Set<number>, reach: Reach, facts: StaticData, since: number, most: number, api = LIVE): Promise<Parsed[]> {
  const types = damageTypes(facts), have = (reach.have ??= {}), out: Parsed[] = [];
  for (const id of [...new Set(list)].filter((x) => !known.has(x)).slice(0, most)) {
    if (api.left() <= RESERVE) break; reach.asked++;
    let m: Raw | null; try { m = await api.page<Raw>(`/matches/${id}`); } catch (e) { if (/HTTP 404/.test(String(e))) continue; break; } // What was read before a failure is kept.
    const ranks = (m?.players ?? []).map((p) => p.rank_tier ?? 0).filter((x) => x > 0);
    // Without most of the medals nobody can say what level it is, and every number here says its level.
    const x = m && m.start_time >= since && ranks.length >= 5 ? slim(m, Math.min(75, Math.round(ranks.reduce((a, b) => a + b, 0) / ranks.length)), types) : null; if (!x || !whole(x)) continue;
    out.push(x); reach.n++; if (fair(x)) for (const p of x[5]) have[p[0]] = (have[p[0]] ?? 0) + 1;
  }
  return out;
}
/** The next matches to read for what is normal at each medal: each time one of the medal with the fewest, the newest first. `have`: how many there are of each. Of 7,000 MMR or more there are plenty in the guide itself. */
export function level(wait: Waiting[], have: Record<number, number>, n: number): Waiting[] {
  const by = new Map<number, Waiting[]>(), count = { ...have }, out: Waiting[] = []; for (const x of [...wait].sort((a, b) => a[0] - b[0])) { const k = Math.floor(x[2] / 10); if (k >= 1 && k <= 7) by.set(k, [...(by.get(k) ?? []), x]); }
  while (out.length < n) { const k = [...by].filter(([, l]) => l.length).map(([m]) => m).sort((a, b) => (count[a] ?? 0) - (count[b] ?? 0) || b - a)[0]; if (!k) break; out.push(by.get(k)!.pop()!); count[k] = (count[k] ?? 0) + 1; }
  return out;
}
/** What stays for tomorrow: the newest ones. */
export const later = (wait: Waiting[]) => [...new Map(wait.map((x) => [x[0], x])).values()].sort((a, b) => b[0] - a[0]).slice(0, KEEP);
