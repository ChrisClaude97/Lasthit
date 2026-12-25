import { WINDOW } from '../src/config';
import { drafted, ended, type Ended } from './ending';
import { sql } from './opendota';

/** One player in one pro match, trimmed to what the guide uses. Arrays are per minute from 0. */
export interface ProPlayer {
  m: number; s: number; h: number; lane: number | null; role: number | null; gpm: number | null; xpm: number | null; nw: number | null;
  g: number[] | null; lh: number[] | null; dn: number[] | null; xp: number[] | null;
  gr: Record<string, number> | null; stacks: number | null; neutrals: number | null;
  td: number | null; tk: number | null; rk: number | null; tp: number | null; obs: number | null; sen: number | null; /** Deaths. */ dt?: number | null;
  dmg: Record<string, number> | null; ab: number[] | null;
  /** item:second,... in order of purchase */ buy: string | null;
  /** second:x:y:second it went away,... The last one is missing when the match ended first. */ wards: string | null; /** The same, of sentries. */ sens?: string | null;
  /** The neutral items they crafted: pipeline/neutral.ts. */ neu?: string | null;
  /** How it ended, like the ranked ones: pipeline/ending.ts. */ end?: string | null;
}
export interface ProMatch {
  m: number; rw: boolean; t: number; d: number; tower: null;
  bans: number[] | null; obj: { t: number; k: string; team: number | null }[] | null;
}
/** Seconds the top farmers of a lane spent in one cell until 10:00, all games together. With x -1: how many games. */
export interface Step { role: number; rad: boolean; won: boolean; x: number; y: number; n: number }
export interface Pro { matches: ProMatch[]; players: ProPlayer[]; walks?: Step[]; /** How many matches OpenDota listed. What arrives is compared with this. */ asked?: number }
const PRO_CHUNK = 250;
/** What only serves to say how it ended. */
type Raw = Omit<ProPlayer, 'end'> & Ended & { buffs: { permanent_buff: number }[] | null };
/** `picks`: the ten heroes of each match in the order of its draft. */
function close(list: Raw[], picks: Map<number, number[] | null>): ProPlayer[] {
  const team = new Map<number, number[]>(); for (const p of list) team.set(p.m, [...(team.get(p.m) ?? []), p.h]); const draft = new Map([...team].map(([m, t]) => [m, drafted(picks.get(m)?.map((hero_id, order) => ({ is_pick: true, hero_id, order })), t)]));
  return list.map(({ buffs, kills, deaths, assists, last_hits, item_0, item_1, item_2, item_3, item_4, item_5, ...p }) => {
    const has = (k: number) => (buffs?.some((b) => b.permanent_buff === k) ? 1 : 0), log = (p.buy ?? '').split(',').filter(Boolean).map((x) => { const [key, t] = x.split(':'); return { key, time: Number(t) }; });
    return { ...p, end: ended({ kills, deaths, assists, last_hits, net_worth: p.nw, item_0, item_1, item_2, item_3, item_4, item_5, moonshard: has(1), aghanims_scepter: has(2), aghanims_shard: has(12), purchase_log: log }, draft.get(p.m)!.get(p.h) ?? -1) };
  });
}
/** Only the matches that arrived with their ten players. */
export function whole(p: Pro): Pro {
  const n = new Map<number, number>(); for (const x of p.players) n.set(x.m, (n.get(x.m) ?? 0) + 1);
  const matches = p.matches.filter((m) => n.get(m.m) === 10), ok = new Set(matches.map((m) => m.m));
  return matches.length === p.matches.length && p.players.length === 10 * matches.length ? p : { ...p, matches, players: p.players.filter((x) => ok.has(x.m)) };
}

/** `store` keeps finished chunks, so a long download can stop and go on later. */
export async function fetchPro(patch: string, store?: { get(i: number): Pro | null; set(i: number, p: Pro): void }): Promise<Pro> {
  const ids = (await sql<{ m: string }>(`select match_id m from match_patch where patch = '${patch}' order by match_id`)).map((r) => Number(r.m));
  const out: Pro = { matches: [], players: [], asked: ids.length };
  for (let i = 0; i < ids.length; i += PRO_CHUNK) {
    const kept = store?.get(i);
    if (kept) { out.matches.push(...kept.matches); out.players.push(...kept.players); continue; }
    const part = ids.slice(i, i + PRO_CHUNK), where = `match_id between ${part[0]} and ${part[part.length - 1]}`;
    const known = new Set(part);
    const matches = await sql<ProMatch & { picks: number[] | null }>(`
      select match_id m, radiant_win rw, start_time t, duration d,
        (select array_agg(hero_id) from picks_bans b where b.match_id = matches.match_id and not is_pick) bans,
        (select array_agg(hero_id order by ord) from picks_bans b where b.match_id = matches.match_id and is_pick) picks,
        (select json_agg(json_build_object('t', (o->>'time')::int, 'k', coalesce(nullif(o->>'type', 'building_kill'), o->>'key'), 'team', (o->>'team')::int) order by (o->>'time')::int)
          from unnest(objectives) o where o->>'type' in ('building_kill', 'CHAT_MESSAGE_ROSHAN_KILL', 'CHAT_MESSAGE_MINIBOSS_KILL')) obj
      from matches join match_patch using (match_id) where ${where} and patch = '${patch}'`);
    const players = await sql<Raw>(`
      select match_id m, player_slot s, hero_id h, lane, lane_role "role", gold_per_min gpm, xp_per_min xpm, net_worth nw,
        gold_t[1:31] g, lh_t[1:31] lh, dn_t[1:11] dn, xp_t[1:11] xp, gold_reasons gr, camps_stacked stacks,
        (select coalesce(sum(v::int), 0)::int from json_each_text(killed) e(k, v) where k like 'npc_dota_neutral_%') neutrals,
        tower_damage::int td, towers_killed tk, roshans_killed rk, teamfight_participation tp, observers_placed obs, sen_placed sen, deaths dt,
        damage_inflictor dmg, ability_upgrades_arr ab,
        (select string_agg((p->>'key') || ':' || (p->>'time'), ',') from unnest(purchase_log) p) buy,
        ${log('obs')} wards, ${log('sen')} sens,
        (select string_agg((c->>'time') || ':' || coalesce(c->>'item_neutral', '') || ':' || replace(coalesce(c->>'item_neutral_enhancement', ''), 'enhancement_', ''), ',') from unnest(neutral_item_history) c) neu,
        kills, deaths, assists, last_hits, item_0, item_1, item_2, item_3, item_4, item_5, permanent_buffs buffs
      from player_matches join match_patch using (match_id) where ${where} and patch = '${patch}'`);
    const order = new Map(matches.map((x) => [Number(x.m), x.picks])), got = { matches: matches.map(({ picks: _, ...x }) => ({ ...x, m: Number(x.m) })).filter((x) => known.has(x.m)), players: close(players.map((x) => ({ ...x, m: Number(x.m) })), order).filter((x) => known.has(x.m)) };
    // The database gives no order of its own. The same matches must always give the same file.
    got.matches.sort((a, b) => a.m - b.m); got.players.sort((a, b) => a.m - b.m || a.s - b.s);
    out.matches.push(...got.matches); out.players.push(...got.players);
    // A part that came short is never kept: the next try asks for it again.
    if (whole(got).matches.length === part.length) store?.set(i, got);
  }
  const back = Math.floor(Date.now() / 1000) - WINDOW * 86400;
  // The three of each team with the most gold a minute, by lane. In parts: the database gives up on long questions.
  for (let k = 0; k < 4; k++) out.walks = [...(out.walks ?? []), ...await sql<Step>(`
    with c as (select lane_role "role", player_slot < 128 rad, (player_slot < 128) = radiant_win won, lane_pos p
      from player_matches pm join matches using (match_id) join match_patch using (match_id)
      where patch = '${patch}' and start_time >= ${back} and mod(match_id, 4) = ${k} and lane_role in (1, 2, 3) and lane_pos is not null
        and (select count(*) from player_matches q where q.match_id = pm.match_id and (q.player_slot < 128) = (pm.player_slot < 128) and q.gold_per_min > pm.gold_per_min) < 3)
    select "role", rad, won, e.key::int x, f.key::int y, sum(f.value::int)::int n from c, json_each(p) e, json_each_text(e.value) f group by 1, 2, 3, 4, 5
    union all select "role", rad, won, -1, -1, count(*)::int from c group by 1, 2, 3`)];
  return out;
}
/** A player's wards with the second each one went away, found by its number in the replay. */
const log = (k: 'obs' | 'sen') => `(select string_agg((w->>'time') || ':' || (w->>'x') || ':' || (w->>'y') || ':' || coalesce((select l->>'time' from unnest(${k}_left_log) l where l->>'ehandle' = w->>'ehandle' limit 1), ''), ',') from unnest(${k}_log) w)`;

/** [radiant won, average rank tier or 0, seconds, five radiant heroes, five dire heroes] */
export interface RankedMatch { t: number; rw: boolean; rank: number; d: number; r: number[]; e: number[] }

