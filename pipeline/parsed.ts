/**
 * Ranked matches that OpenDota has read whole: every purchase and every skill point. They are what the variants are made of
 * ("against Phantom Assassin they buy it more"), because the list of ranked matches only knows heroes and winners.
 * Nothing about the people who played is kept: no names, no account numbers.
 */
import { gunzipSync, gzipSync } from 'node:zlib';
import type { StaticData } from '../src/types';
import { position } from './aggregate';
import type { ProPlayer } from './fetch';
import { left, page, sql } from './opendota';

/** [hero, position, lane, "ability,ability,...", "item:second,...", damage to heroes: physical, magical, pure] */
export type Played = [number, number, number, string, string, number, number, number];
/** [match, start, seconds, Radiant won, average rank, ten players: five Radiant, five Dire] */
export type Parsed = [number, number, number, 0 | 1, number, Played[]];
/** `seen`: the stretches of match numbers already read, newest first. */
export interface Reach { patch: string; since: number; seen: [number, number][]; n: number; /** Asked for and left out: abandoned, cut short, without purchases. */ out: number; /** Requests made on this day (UTC). */ day: string; asked: number }

const RANKED = 7, ALL_PICK = 22, SHORT = 900, BATCH = 5, /** Matches asked for at the same time. They still start one by one. */ AT_ONCE = 4, SKIP = /^(recipe_|ward_|tpscroll$)/;
/** Calls left alone for the daily job itself. */
export const RESERVE = 250;

type Raw = { match_id: number; start_time: number; duration: number; radiant_win: boolean; lobby_type: number; game_mode: number; players?: RawPlayer[] };
type RawPlayer = { player_slot: number; hero_id: number; lane?: number; lane_role?: number; gold_per_min?: number; leaver_status?: number; ability_upgrades_arr?: number[] | null; purchase_log?: { key: string; time: number }[] | null; damage_inflictor?: Record<string, number> | null };

/** Damage type of every skill by its code. Attacks are physical. Items and unknown skills are left out. */
export function damageTypes(facts: StaticData) {
  const out = new Map<string, number>([['null', 0]]);
  for (const h of facts.heroes) for (const a of [...h.ab, ...(h.more ?? [])]) if (a.dt) out.set(a.code, a.dt === 'Physical' ? 0 : a.dt === 'Magical' ? 1 : 2);
  return out;
}
/** What the variants need from one match, or null if it can't be used. */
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
      return [p.hero_id, position(like, like[i]), p.lane ?? 0, p.ability_upgrades_arr!.join(','), [...first].map(([k, t]) => `${k}:${t}`).join(','), dmg[0], dmg[1], dmg[2]];
    });
  })];
}
export const pack = (list: Parsed[]) => gzipSync(list.map((m) => JSON.stringify(m)).join('\n'), { level: 9 });
export const unpack = (b: Buffer): Parsed[] => gunzipSync(b).toString().split('\n').filter(Boolean).map((x) => JSON.parse(x));

/** Puts a new stretch in its place and joins the ones that touch. */
export function reached(seen: [number, number][], hi: number, lo: number): [number, number][] {
  const out: [number, number][] = [];
  for (const [a, b] of [...seen, [hi, lo] as [number, number]].sort((x, y) => y[0] - x[0])) { const z = out[out.length - 1]; if (z && a >= z[1] - 1) z[1] = Math.min(z[1], b); else out.push([a, b]); }
  return out;
}
/**
 * Reads matches from the newest back, jumping over what is already read, until `budget` requests are used up or the patch starts.
 * `save` gets each batch as it comes, so a job that stops half way loses nothing.
 */
export async function collect(reach: Reach, facts: StaticData, budget: number, save: (list: Parsed[], reach: Reach, used: number) => void, api = { page, sql, left: () => left }) {
  const types = damageTypes(facts); let used = 0, below = Infinity, got = 0; const room = () => used < budget && api.left() > RESERVE;
  while (room()) {
    const ids: number[] = [], top = below; let end = false;
    for (let i = 0; i < BATCH && room(); i++) {
      const hole = reach.seen.find(([a, b]) => below <= a + 1 && below > b); if (hole) { if (ids.length) break; below = hole[1]; }
      used++; const list = (await api.page<{ match_id: number }[]>(`/parsedMatches${below < Infinity ? `?less_than_match_id=${below}` : ''}`)).map((x) => Number(x.match_id)).filter((x) => x < below);
      if (!list.length) { end = true; break; }
      const stop = reach.seen.find(([a]) => a < below && a >= Math.min(...list)), part = stop ? list.filter((x) => x > stop[0]) : list;
      ids.push(...part); below = stop ? stop[0] + 1 : Math.min(...list); if (stop) break;
    }
    if (ids.length) {
      used++; const rows = await api.sql<{ m: string; r: number | null; t: number }>(`select match_id m, avg_rank_tier r, start_time t from public_matches where match_id in (${ids.join(',')}) and lobby_type = ${RANKED} and game_mode = ${ALL_PICK} and duration >= ${SHORT} order by match_id desc`);
      const out: Parsed[] = []; let low = below, old = false, fail: unknown = null;
      const now = rows.filter((x) => Number(x.t) >= reach.since); if (now.length < rows.length) old = true;
      for (let i = 0; i < now.length && !fail; i += AT_ONCE) {
        const part = now.slice(i, i + AT_ONCE); if (!room()) { low = Number(part[0].m) + 1; break; }
        used += part.length;
        const read = await Promise.all(part.map((x) => api.page<Raw>(`/matches/${x.m}`).then((m) => slim(m, Number(x.r ?? 0), types) ?? 'no' as const, (e) => (/HTTP 404/.test(String(e)) ? 'no' as const : { e }))));
        read.forEach((m, k) => { if (m === 'no') reach.out++; else if ('e' in m) { if (!fail) { fail = m.e; low = Number(part[k].m) + 1; } } else out.push(m); });
      }
      const high = top < Infinity ? top - 1 : Math.max(...ids); if (low <= high) reach.seen = reached(reach.seen, high, low);
      got += out.length; reach.n += out.length; save(out, reach, used); below = low; if (fail) throw fail; if (old) end = true;
    }
    if (end) break;
  }
  return { got, used };
}
