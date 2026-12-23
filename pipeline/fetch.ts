import { sql } from './opendota';

/** One player in one pro match, trimmed to what the guide uses. Arrays are per minute from 0. */
export interface ProPlayer {
  m: number; s: number; h: number; lane: number | null; role: number | null; gpm: number | null; xpm: number | null; nw: number | null;
  g: number[] | null; lh: number[] | null; dn: number[] | null; xp: number[] | null;
  gr: Record<string, number> | null; stacks: number | null; neutrals: number | null;
  td: number | null; tk: number | null; rk: number | null; tp: number | null; obs: number | null; sen: number | null; /** Deaths. */ dt?: number | null;
  dmg: Record<string, number> | null; ab: number[] | null;
  /** item:second,... in order of purchase */ buy: string | null;
  /** second:x:y,... */ wards: string | null;
}
export interface ProMatch {
  m: number; rw: boolean; t: number; d: number; tower: null;
  bans: number[] | null; obj: { t: number; k: string; team: number | null }[] | null;
}
export interface Pro { matches: ProMatch[]; players: ProPlayer[]; /** How many matches OpenDota listed. What arrives is compared with this. */ asked?: number }
const PRO_CHUNK = 250;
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
    const matches = await sql<ProMatch>(`
      select match_id m, radiant_win rw, start_time t, duration d,
        (select array_agg(hero_id) from picks_bans b where b.match_id = matches.match_id and not is_pick) bans,
        (select json_agg(json_build_object('t', (o->>'time')::int, 'k', coalesce(nullif(o->>'type', 'building_kill'), o->>'key'), 'team', (o->>'team')::int) order by (o->>'time')::int)
          from unnest(objectives) o where o->>'type' in ('building_kill', 'CHAT_MESSAGE_ROSHAN_KILL', 'CHAT_MESSAGE_MINIBOSS_KILL')) obj
      from matches join match_patch using (match_id) where ${where} and patch = '${patch}'`);
    const players = await sql<ProPlayer>(`
      select match_id m, player_slot s, hero_id h, lane, lane_role "role", gold_per_min gpm, xp_per_min xpm, net_worth nw,
        gold_t[1:31] g, lh_t[1:31] lh, dn_t[1:11] dn, xp_t[1:11] xp, gold_reasons gr, camps_stacked stacks,
        (select coalesce(sum(v::int), 0)::int from json_each_text(killed) e(k, v) where k like 'npc_dota_neutral_%') neutrals,
        tower_damage::int td, towers_killed tk, roshans_killed rk, teamfight_participation tp, observers_placed obs, sen_placed sen, deaths dt,
        damage_inflictor dmg, ability_upgrades_arr ab,
        (select string_agg((p->>'key') || ':' || (p->>'time'), ',') from unnest(purchase_log) p) buy,
        (select string_agg((w->>'time') || ':' || (w->>'x') || ':' || (w->>'y'), ',') from unnest(obs_log) w) wards
      from player_matches join match_patch using (match_id) where ${where} and patch = '${patch}'`);
    const got = { matches: matches.map((x) => ({ ...x, m: Number(x.m) })).filter((x) => known.has(x.m)), players: players.map((x) => ({ ...x, m: Number(x.m) })).filter((x) => known.has(x.m)) };
    // The database gives no order of its own. The same matches must always give the same file.
    got.matches.sort((a, b) => a.m - b.m); got.players.sort((a, b) => a.m - b.m || a.s - b.s);
    out.matches.push(...got.matches); out.players.push(...got.players);
    // A part that came short is never kept: the next try asks for it again.
    if (whole(got).matches.length === part.length) store?.set(i, got);
  }
  return out;
}

/** [radiant won, average rank tier or 0, seconds, five radiant heroes, five dire heroes] */
export interface RankedMatch { t: number; rw: boolean; rank: number; d: number; r: number[]; e: number[] }
const PUBLIC_CHUNK = 100_000, MAX_CHUNKS = 60;

/**
 * The newest `want` ranked matches that started from `since` on and before `until`, newest first.
 * Every answer says how many rows it has. An answer that comes empty or cut short is an error, never a shorter list.
 */
export async function fetchRanked(want: number, since: number, until = Infinity, ask = sql): Promise<RankedMatch[]> {
  const out: RankedMatch[] = [];
  let below = Number((await ask<{ b: string }>('select max(match_id) + 1 b from public_matches'))[0].b);
  // Matches of an older patch: jump to the first one after `until` instead of reading everything since.
  if (until < Date.now() / 1000 - 3 * 86400) {
    let lo = Number((await ask<{ b: string }>('select min(match_id) b from public_matches'))[0].b), hi = below;
    while (hi - lo > 50_000) {
      const mid = Math.floor((lo + hi) / 2), [x] = await ask<{ m: string; t: string }>(`select match_id m, start_time t from public_matches where match_id >= ${mid} order by match_id limit 1`);
      if (x && Number(x.t) < until) lo = Math.max(mid, Number(x.m)); else hi = mid;
    }
    below = hi + 1;
  }
  if (!(below > 0)) throw new Error('OpenDota: the list of ranked matches came empty');
  for (let i = 0; i < MAX_CHUNKS && out.length < want; i++) {
    const [row] = await ask<{ lo: string; n: number; k: number; s: string | null }>(`
      select min(match_id) lo, count(*)::int n, (count(*) filter (where lobby_type = 7))::int k,
        string_agg(concat_ws(' ', start_time, radiant_win::int, coalesce(avg_rank_tier, 0), duration, array_to_string(radiant_team, ','), array_to_string(dire_team, ',')), '|' order by match_id desc) filter (where lobby_type = 7) s
      from (select * from public_matches where match_id < ${below} order by match_id desc limit ${PUBLIC_CHUNK}) t`);
    const lines = row?.s?.split('|') ?? []; let done = false;
    if (!row || lines.length !== row.k) throw new Error(`OpenDota: a part of the ranked matches came cut, ${lines.length} of ${row?.k ?? '?'}`);
    for (const line of lines) {
      const [t, w, rank, d, r, e] = line.split(' ');
      const match = { t: Number(t), rw: w === '1', rank: Number(rank), d: Number(d), r: r.split(',').map(Number), e: e.split(',').map(Number) };
      if (match.t < since) { done = true; continue; }
      if (match.t < until && out.length < want) out.push(match);
    }
    if (done) break;
    // Fewer rows than asked is right only where OpenDota's list really ends.
    if (row.n < PUBLIC_CHUNK) {
      const end = Number((await ask<{ b: string }>('select min(match_id) b from public_matches'))[0]?.b);
      if (!(end > 0) || (row.n ? Number(row.lo) : below) > end) throw new Error(`OpenDota: the ranked matches stopped early, with ${out.length} of ${want}`);
      break;
    }
    below = Number(row.lo);
  }
  return out;
}
